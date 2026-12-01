/**
 * SSE（Server-Sent Events）流式请求客户端
 *
 * 为什么不用浏览器原生 EventSource：
 *   EventSource 只支持 GET、且不能自定义请求头 —— 而对话接口需要 POST 传问题、
 *   还需要带 X-User-Id / X-User-Name / X-Access-Token 等平台身份头。
 *   因此改用 fetch + ReadableStream 手动解析 SSE 帧。
 *
 * 约定：
 *   · 后端事件格式为 `data: {json}\n\n`（见 AgentChatController#chat）；
 *   · 本模块只负责「按帧解析 + 回调」，事件语义由调用方解释；
 *   · 支持 AbortController 中断（用户点「停止生成」）。
 */

import Vue from 'vue'
import { getPlatform } from './platformContext'
import { currentUserId, currentUserName } from './userContext'

/** 与 axios 实例保持一致的接口前缀（见 utils/request.js 的 baseURL） */
const BASE_URL = '/api/form'

/** 组装平台身份头（与 request.js 拦截器同一口径，中文须 encodeURIComponent） */
function buildHeaders() {
  const headers = {
    'Content-Type': 'application/json;charset=UTF-8',
    Accept: 'text/event-stream'
  }
  const uid = currentUserId()
  if (uid) {
    headers['X-User-Id'] = encodeURIComponent(uid)
    headers['userId'] = encodeURIComponent(uid)
  }
  const uname = currentUserName()
  if (uname) {
    headers['X-User-Name'] = encodeURIComponent(uname)
  }
  try {
    const sdk = Vue && Vue.prototype && Vue.prototype.$sdk
    if (sdk && typeof sdk.getToken === 'function') {
      const token = sdk.getToken()
      if (token) headers['X-Access-Token'] = token
    }
  } catch (e) {
    /* 非平台环境忽略 */
  }
  headers['X-Platform'] = getPlatform()
  return headers
}

/** 从一段 SSE 原始报文里取出 data 负载 */
function extractData(raw) {
  const lines = String(raw || '').split('\n')
  const parts = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line.indexOf('data:') === 0) {
      parts.push(line.slice(5).replace(/^\s/, ''))
    }
  }
  return parts.join('\n')
}

/**
 * 发起流式 POST 请求。
 *
 * @param {string} path 相对 /api/form 的路径，如 `/agent-chat/conversations/1/chat`
 * @param {Object} body 请求体（会被 JSON.stringify）
 * @param {Object} options
 * @param {Function} options.onEvent 每解析出一帧调用一次，入参为已 JSON.parse 的对象
 * @param {AbortSignal} options.signal 外部中断信号
 * @returns {{ promise: Promise<void>, abort: Function }}
 */
export function streamPost(path, body, options) {
  const opts = options || {}
  const onEvent = typeof opts.onEvent === 'function' ? opts.onEvent : function () {}

  const controller = new AbortController()
  // 外部 signal 与内部 controller 联动，保证调用方既能主动 abort，也能被组件销毁时中断
  if (opts.signal) {
    if (opts.signal.aborted) controller.abort()
    else opts.signal.addEventListener('abort', function () { controller.abort() })
  }

  const url = BASE_URL + path
  // 首包超时：默认 0 = 不限制。
  // 原先固定 30 秒，会把「大模型首字延迟较长」误判成「网关不支持流式」，
  // 前端随即降级到阻塞接口，又在另一层撞上超时 —— 两次误报叠在一起，很难定位。
  // 确有网关缓冲问题时，调用方可显式传 options.firstByteTimeout（毫秒）开启保护。
  const firstByteTimeout = typeof opts.firstByteTimeout === 'number' ? opts.firstByteTimeout : 0
  let firstByteTimedOut = false
  let timer = null
  if (firstByteTimeout > 0) {
    timer = setTimeout(function () {
      firstByteTimedOut = true
      try { controller.abort() } catch (e) { /* 忽略 */ }
    }, firstByteTimeout)
  }

  const promise = fetch(url, {
    method: 'POST',
    headers: buildHeaders(),
    body: JSON.stringify(body || {}),
    // 身份走请求头（X-User-Id / X-Access-Token），不依赖 Cookie。
    // 用 include 会在「跨域 + Access-Control-Allow-Origin: *」时被浏览器直接拦截，
    // 表现为 Failed to fetch 且 F12 里没有任何响应体。
    credentials: 'same-origin',
    signal: controller.signal
  }).then(function (res) {
    clearTimeout(timer)
    if (!res.ok) {
      // 后端在未识别用户等场景仍返回 SSE，但网关/异常路径可能是普通错误体
      return res.text().then(function (text) {
        let msg = '请求失败（HTTP ' + res.status + '）'
        try {
          const json = JSON.parse(text)
          if (json && json.message) msg = json.message
        } catch (e) {
          if (text) msg = text.slice(0, 200)
        }
        throw new Error(msg)
      })
    }

    // 网关把 SSE 当普通响应处理时会返回 HTML/JSON（如 502 页面、登录页），
    // 此时必须先报「不是流式响应」，否则前端只会一直等待、没有任何提示
    const contentType = (res.headers.get('content-type') || '').toLowerCase()
    if (contentType && contentType.indexOf('text/event-stream') < 0) {
      return res.text().then(function (text) {
        console.warn('[SSE] 非流式响应', url, contentType, text.slice(0, 300))
        throw new Error(
          '服务端返回的不是流式响应（Content-Type: ' + contentType + '），' +
          '请检查网关是否正确转发 /api/form 并关闭了缓冲'
        )
      })
    }

    // 兼容不支持流式读取的环境：一次性读完再按帧派发
    if (!res.body || typeof res.body.getReader !== 'function') {
      return res.text().then(function (text) {
        dispatchFrames(text, onEvent)
      })
    }

    const reader = res.body.getReader()
    const decoder = new TextDecoder('utf-8')
    let buffer = ''

    function pump() {
      return reader.read().then(function (chunk) {
        if (chunk.done) {
          // 收尾：可能残留最后一帧（无结尾空行）
          buffer = buffer.replace(/\r\n/g, '\n')
          if (buffer.trim()) dispatchFrames(buffer, onEvent)
          return
        }
        buffer += decoder.decode(chunk.value, { stream: true })
        buffer = buffer.replace(/\r\n/g, '\n')

        let idx
        while ((idx = buffer.indexOf('\n\n')) >= 0) {
          const raw = buffer.slice(0, idx)
          buffer = buffer.slice(idx + 2)
          dispatchFrame(raw, onEvent)
        }
        return pump()
      })
    }
    return pump()
  }).catch(function (err) {
    clearTimeout(timer)
    if (err && err.name === 'AbortError') {
      if (firstByteTimedOut) {
        throw new Error(
          '连接超时：' + Math.round(firstByteTimeout / 1000) + ' 秒内未收到服务端响应。' +
          '请检查内网网关是否支持流式（nginx 需 proxy_buffering off、proxy_read_timeout 加大）'
        )
      }
      throw err
    }
    console.warn('[SSE] 请求失败', url, err)
    if (err instanceof TypeError) {
      // fetch 在「预检失败 / 连接被拒 / TLS 错误 / 被浏览器拦截」时统一抛 TypeError: Failed to fetch
      throw new Error(
        '网络请求未到达服务：可能跨域被拦截、/api/form 未转发或后端不可达（详见控制台 Network）'
      )
    }
    throw err
  })

  return {
    promise: promise,
    abort: function () {
      try { controller.abort() } catch (e) { /* 忽略 */ }
    }
  }
}

/** 解析并派发单帧 */
function dispatchFrame(raw, onEvent) {
  const data = extractData(raw).trim()
  if (!data || data === '[DONE]') return
  let json
  try {
    json = JSON.parse(data)
  } catch (e) {
    return
  }
  onEvent(json)
}

/** 非流式兜底：把整段文本按帧切分派发 */
function dispatchFrames(text, onEvent) {
  const normalized = String(text || '').replace(/\r\n/g, '\n')
  const frames = normalized.split('\n\n')
  for (let i = 0; i < frames.length; i++) {
    if (frames[i].trim()) dispatchFrame(frames[i], onEvent)
  }
}

export default { streamPost }
