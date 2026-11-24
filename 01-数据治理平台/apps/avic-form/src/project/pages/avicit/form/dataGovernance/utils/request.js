/**
 * HTTP 请求封装模块（V2.0 优化版）
 * - 请求去重：相同 GET 请求避免重复发送
 * - 请求取消：支持 AbortController 取消进行中的请求
 * - 超时分级：轻量5s、普通15s、重量60s、发现300s
 */

import axios from 'axios'
import Vue from 'vue'
import { message } from 'ant-design-vue'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'

/**
 * Mock 模式拦截：USE_MOCK_DATA=true 时所有 HTTP 请求静默失败，
 * 页面应通过 loadStaticData 加载静态数据，不发真实网络请求。
 * 返回的 rejected promise 会被页面 .catch 静默吞掉，不触发 message.error。
 */
var MOCK_ERROR = (function() {
  var e = new Error('mock mode: request skipped')
  e.__mockMode = true
  return e
})()

function mockReject() {
  return Promise.reject(MOCK_ERROR)
}

/**
 * 超时配置分级
 */
const TIMEOUT = {
  LIGHT: 5000,   // 轻量查询（仪表盘统计、规则列表）
  NORMAL: 15000,  // 普通查询（分页列表、详情）
  HEAVY: 60000,   // 重量操作（全量构建、质量检查）
  DISCOVER: 300000 // 自动发现
}

/** GET 请求去重缓存：key = method:url:paramsJSON，value = pending Promise */
const pendingRequests = new Map()

/** 生成请求去重的 key */
function requestKey(method, url, params) {
  try {
    return `${method}:${url}:${JSON.stringify(params)}`
  } catch {
    return `${method}:${url}:${Date.now()}`
  }
}

/**
 * 创建 axios 实例
 */
const service = axios.create({
  baseURL: '/api/form',
  timeout: TIMEOUT.NORMAL
})

/**
 * 解析当前操作人标识（X-User-Id 数据来源）
 * 迁移进 avic-form 后：优先取平台登录用户信息（Vue.prototype.$sdk.getUserInfo()），
 * 取不到时回退到宿主的 localStorage.userId（保持与旧独立工程一致的行为）。
 * 返回值交由调用方统一做 encodeURIComponent（后端 AuthFilter 会解码还原）。
 */
function resolveUserId() {
  try {
    var sdk = Vue && Vue.prototype && Vue.prototype.$sdk
    if (sdk && typeof sdk.getUserInfo === 'function') {
      var info = sdk.getUserInfo()
      if (info) {
        var uid = info.id || info.userId || info.username || info.realname
        if (uid !== undefined && uid !== null && uid !== '') {
          return String(uid)
        }
      }
    }
  } catch (e) {
    // 平台接口不可用（如单测/非平台环境）时静默回退
  }
  return localStorage.getItem('userId') || 'anonymous'
}

/**
 * 请求拦截器
 */
service.interceptors.request.use(
  config => {
    // 操作人标识统一 URL 编码：HTTP 头按规范只允许 ISO-8859-1，
    // 中文用户名（如「黄俊虎」）直接写入会乱码或被浏览器拒绝。
    // 后端 AuthFilter.OperatorHeaderWrapper 会统一解码还原，无需各处处理。
    config.headers['X-User-Id'] = encodeURIComponent(resolveUserId())
    return config
  },
  error => Promise.reject(error)
)

/**
 * 响应拦截器
 */
/**
 * 从 axios 超时错误里提取超时秒数。
 *
 * <p>优先解析 message（"timeout of 60000ms exceeded"），
 * 解析不到再读 config.timeout —— 因为取消/中断类错误可能没有 message。</p>
 *
 * @param {Object} error axios error
 * @returns {number} 秒数；无法判断返回 0
 */
function parseTimeoutSeconds(error) {
  const m = /timeout of (\d+)\s*ms/i.exec((error && error.message) || '')
  if (m) return Math.round(Number(m[1]) / 1000)
  const t = error && error.config && error.config.timeout
  return t ? Math.round(t / 1000) : 0
}

/**
 * 按超时时长生成用户可读的提示语。
 *
 * <p>刻意区分档位：短超时多为网络抖动（重试即可），
 * 长超时通常是数据量过大（应缩小范围），提示要有可执行的建议。</p>
 *
 * @param {number} seconds 超时秒数
 * @returns {string} 提示文案
 */
function buildTimeoutMessage(seconds) {
  if (!seconds) return '请求超时，请稍后重试。'
  if (seconds <= 5) {
    return '数据加载超时（' + seconds + ' 秒），请稍后重试。'
  }
  if (seconds <= 15) {
    return '数据加载超时（' + seconds + ' 秒）。请稍后重试；若持续出现，可缩小查询范围。'
  }
  if (seconds <= 60) {
    return '数据量较大，加载超过 ' + seconds + ' 秒已中止。建议缩小查询范围（如按表空间、时间筛选）后重试。'
  }
  return '查询执行超过 ' + Math.round(seconds / 60) + ' 分钟已中止。该操作耗时较长，请稍后重试或联系管理员。'
}

service.interceptors.response.use(
  response => {
    const res = response.data
    // ① 业务失败：{ success: false }
    if (res.success === false || res.success === 0) {
      message.error(res.message || '请求失败')
      return Promise.reject(res)
    }
    // ② 后端异常响应：{ retCode: "500", errorDesc: "..." }（无 success 字段）
    //    全局异常处理器返回的不是统一的 ApiResponse 结构，而是 retCode/errorDesc。
    //    只判断 success 会把这类响应当成成功 → 出现「提示保存成功、实际没保存」。
    //    2026-11-12：元数据工作台「编辑标签」保存即因此静默失败（底层是 ORA-00904）。
    if (res && res.retCode !== undefined && res.retCode !== null
        && String(res.retCode) !== '200' && String(res.retCode) !== '0') {
      const msg = res.errorDesc || res.message || ('请求失败（' + res.retCode + '）')
      message.error(msg)
      return Promise.reject({ ...res, success: false, message: msg })
    }
    return res
  },
  error => {
    if (axios.isCancel(error)) {
      // 请求被取消，静默处理
      return Promise.reject(error)
    }

    // ③ 超时 / 网络中断（axios 无 response）
    //    超时的原始 message 是 "timeout of 60000ms exceeded"，
    //    直接弹给用户会被误解为程序 BUG。这里转成可读提示，
    //    并按超时时长给出不同的处置建议；原始信息保留到 rawMessage 与控制台。
    const isTimeout = error.code === 'ECONNABORTED' || /timeout of \d+\s*ms/i.test(error.message || '')
    const isNetwork = !error.response && /network\s*error/i.test(error.message || '')
    if (isTimeout || isNetwork) {
      const seconds = parseTimeoutSeconds(error)
      const msg = isTimeout ? buildTimeoutMessage(seconds) : '网络连接异常，请检查网络后重试。'
      if (error.message) error.rawMessage = error.message
      error.message = msg
      console.warn(
        '[请求超时] url=%s, timeout=%ss, 原始信息=%s',
        (error.config && error.config.url) || '-',
        seconds || '-',
        error.rawMessage || '-'
      )
      // 5 秒展示时长：提示偏长，默认 3 秒看不清
      message.error(msg, 5)
      return Promise.reject(error)
    }

    const status = error.response && error.response.status
    const data = error.response && error.response.data
    let msg
    if (status === 404) {
      msg = (data && data.message) || '接口不存在（404）'
    } else if (status === 504) {
      msg = '服务响应超时，请稍后重试。'
    } else if (status >= 500) {
      msg = (data && data.message) || '服务异常，请稍后重试'
    } else if (status === 400) {
      msg = (data && data.message) || '请求参数有误'
    } else {
      msg = (data && data.message) || error.message || '网络错误'
    }
    message.error(msg)
    return Promise.reject(error)
  }
)

/** 请求去重包装器：相同 GET 请求并发时复用同一个 Promise */
function dedupRequest(configFactory) {
  let controller = null
  return function(url, params, config = {}) {
    const { dedup = true, timeout, ...restConfig } = config
    if (!dedup) {
      return configFactory(url, params, { ...restConfig, timeout })
    }

    const key = requestKey(restConfig.method || 'get', url, params)
    if (pendingRequests.has(key)) {
      return pendingRequests.get(key)
    }

    if (timeout !== undefined) {
      restConfig.timeout = timeout
    }

    const promise = configFactory(url, params, restConfig)
    pendingRequests.set(key, promise)
    promise.finally(() => {
      if (pendingRequests.get(key) === promise) {
        pendingRequests.delete(key)
      }
    })
    return promise
  }
}

// ============ 全局并发池 ============
// 浏览器对同域名 HTTP/1.1 默认并发约 6 个，超出即排队。
// 这里在应用层做同样的限流，避免批量加载场景（如首屏 Promise.all
// 数百个请求）把后端连接池打爆，导致大量请求排队触发前端超时。
const MAX_CONCURRENT_REQUESTS = 6
let activeRequestCount = 0
const requestWaitQueue = []

/** 占用一个并发名额；满额则进入等待队列 */
function acquireSlot() {
  return new Promise(resolve => {
    if (activeRequestCount < MAX_CONCURRENT_REQUESTS) {
      activeRequestCount++
      resolve()
    } else {
      requestWaitQueue.push(resolve)
    }
  })
}

/** 释放并发名额；队列有等待者则直接移交（不减少计数） */
function releaseSlot() {
  const next = requestWaitQueue.shift()
  if (next) {
    next()
  } else {
    activeRequestCount--
  }
}

/** 在并发池内执行请求 */
function withSlot(fn) {
  return acquireSlot().then(fn).finally(releaseSlot)
}

/** 去重后的 GET：同 URL+参数的并发请求复用同一个 Promise（避免 /schema/tree 等同参请求被重复发出） */
const dedupedGet = dedupRequest((url, params, cfg) =>
  withSlot(() => service.get(url, { params, ...cfg }))
)

export function get(url, params, config) {
  if (USE_MOCK_DATA) return mockReject()
  return dedupedGet(url, params, config)
}

export function post(url, data, config) {
  if (USE_MOCK_DATA) return mockReject()
  return withSlot(() => service.post(url, data, config))
}

export function put(url, data) {
  if (USE_MOCK_DATA) return mockReject()
  return withSlot(() => service.put(url, data))
}

export function del(url, params) {
  if (USE_MOCK_DATA) return mockReject()
  return withSlot(() => service.delete(url, { params }))
}

// 公开去重功能供 data service 层使用
export { dedupRequest, pendingRequests, TIMEOUT }

// default export：供 `import request from '@projectPages/avicit/form/dataGovernance/utils/request'` 使用
export default { get, post, put, delete: del }

// 全局 Vue 错误兜底（与 main.js 兼容）
// 【迁移·⑦】进入 avic 平台后：仅当宿主尚未安装对应 handler 时才安装，
//           让位给宿主平台自身的全局错误/告警处理，避免与宿主 handler 抢位。
if (!Vue.config.errorHandler) {
  var prevErrorHandler = Vue.config.errorHandler
  Vue.config.errorHandler = function(err, instance, lifecycleHook) {
    if (err && err.__mockMode) return
    if (err && err.message && err.message.includes('getBoundingClientRect')) return
    console.error('[OracleTrac Error]', err, lifecycleHook)
    if (prevErrorHandler && prevErrorHandler !== Vue.config.errorHandler) {
      try { prevErrorHandler.call(this, err, instance, lifecycleHook) } catch(e) {}
    }
  }
}
if (!Vue.config.warnHandler) {
  var prevWarnHandler = Vue.config.warnHandler
  Vue.config.warnHandler = function(msg, instance, trace) {
    if (msg.indexOf('Duplicate named routes') !== -1) return
    console.warn('[OracleTrac Warn]', msg, trace)
  }
}
