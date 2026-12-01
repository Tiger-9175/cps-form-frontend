/**
 * HTTP 请求封装模块（V2.0 优化版）
 * - 请求去重：相同 GET 请求避免重复发送
 * - 请求取消：支持 AbortController 取消进行中的请求
 * - 超时分级：轻量5s、普通15s、重量60s、发现300s
 */

import axios from 'axios'
import Vue from 'vue'
import { message } from 'ant-design-vue'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/agentMarket/mock/config'
import { getPlatform } from './platformContext'
import { currentUserId, currentUserName, getCurrentUser } from './userContext'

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
  DISCOVER: 300000, // 自动发现
  // 不设上限：智能体对话。大模型（尤其内网自建模型）的生成耗时不可预估，
  // 按固定毫秒数掐断只会把「答得慢」误报成「网络异常」，且答案其实已生成。
  // 交互结束由用户在界面上「停止生成」主动中断。
  NONE: 0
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
 * 统一走 userContext：$sdk.getUserInfo() → 微前端 props → vuex → localStorage。
 * ★ 不再回退 'anonymous'：识别不了就返回空串（不下发该头），由后端返回明确错误。
 *   原因：收藏表 UK(AGENT_ID, USER_ID) 会把所有匿名用户挤在同一条记录上，
 *   评价也会记成 anonymous，数据不可信且无法收敛。
 * 返回值交由调用方统一做 encodeURIComponent（后端 AuthFilter 会解码还原）。
 */
function resolveUserId() {
  return currentUserId()
}

/**
 * 解析当前操作人姓名（X-User-Name 数据来源）。
 * 由后端据此落库 USER_NAME，避免此前「姓名由前端请求体随意传」的冒名风险。
 */
function resolveUserName() {
  return currentUserName()
}

/**
 * 请求拦截器
 */
service.interceptors.request.use(
  config => {
    // 操作人标识统一 URL 编码：HTTP 头按规范只允许 ISO-8859-1，
    // 中文用户名（如「黄俊虎」）直接写入会乱码或被浏览器拒绝。
    // 后端 AuthFilter.OperatorHeaderWrapper 会统一解码还原，无需各处处理。
    var uid = resolveUserId()
    // 识别不到当前登录用户时不下发该头：后端返回「无法识别当前登录用户」的明确错误，
    // 而不是静默记成 anonymous（收藏 / 评价都必须按真实用户归档）。
    if (uid) {
      config.headers['X-User-Id'] = encodeURIComponent(uid)
    }
    var uname = resolveUserName()
    if (uname) {
      config.headers['X-User-Name'] = encodeURIComponent(uname)
    }
    // 诊断日志：排查「两个账号共用收藏清单」时，用它确认每次请求带的是谁的 id
    try {
      var dbg = getCurrentUser()
      console.log('[AgentMarket][user]', (config.method || '').toUpperCase(), config.url,
        '| uid=' + uid, '| name=' + uname, '| source=' + (dbg && dbg.source))
    } catch (e) { /* 忽略 */ }
    // 携带门户登录凭证（平台标准头）：X-Access-Token 是平台签发登录后 JWT，
    // ThreadContextHelper / TokenFilter 据此在服务端解析真实用户；userId 是平台内部
    // 服务间传递操作人的标准头。此前这两个都没带，后端只能盲信前端算出的 X-User-Id，
    // 一旦本地身份取错就无法察觉。带上后后端具备「按凭证校验身份」的条件。
    try {
      var sdk = Vue && Vue.prototype && Vue.prototype.$sdk
      if (sdk && typeof sdk.getToken === 'function') {
        var token = sdk.getToken()
        if (token) config.headers['X-Access-Token'] = token
      }
    } catch (e) { /* 忽略 */ }
    if (uid) config.headers['userId'] = encodeURIComponent(uid)
    // 端角色：后端 RequestContext 依 X-Platform 判定 admin / business，
    // 决定注册 / 编辑 / 删除 / 发布 / 下架等写操作是否放行。
    // 不下发 → 后端一律按 business 处理 → 管理端写操作被拒「该操作仅限管理端执行」。
    config.headers['X-Platform'] = getPlatform()
    return config
  },
  error => Promise.reject(error)
)

/**
 * 响应拦截器
 */
service.interceptors.response.use(
  response => {
    const res = response.data
    if (res.success === false || res.success === 0) {
      message.error(res.message || '请求失败')
      return Promise.reject(res)
    }
    return res
  },
  error => {
    if (axios.isCancel(error)) {
      // 请求被取消，静默处理
      return Promise.reject(error)
    }
    const status = error.response && error.response.status
    const data = error.response && error.response.data
    let msg
    if (status === 404) {
      msg = (data && data.message) || '接口不存在（404）'
    } else if (status >= 500) {
      msg = (data && data.message) || '服务异常，请稍后重试'
    } else if (status === 400) {
      msg = (data && data.message) || '请求参数有误'
    } else if (error.code === 'ECONNABORTED' || /timeout of \d+ms exceeded/i.test(error.message || '')) {
      // axios 原始文案形如「timeout of 150000ms exceeded」，对使用者无意义
      msg = '请求超时：服务端处理时间较长，请稍后重试'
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
  var cfg = config || {}
  // 不限时长的长请求（智能体对话）绕过并发池直接发出。
  // 并发池只有 6 个名额，一个几十秒到数分钟的对话就长期占用 1 个，
  // 几个用户同时对话会把列表/详情等普通请求全部堵在队列里 —— 表现为整页卡死。
  if (cfg.timeout === TIMEOUT.NONE || cfg.skipSlot) {
    var direct = Object.assign({}, cfg)
    delete direct.skipSlot
    return service.post(url, data, direct)
  }
  return withSlot(() => service.post(url, data, cfg))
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

// default export：供 `import request from '@projectPages/avicit/form/agentMarket/utils/request'` 使用
export default { get, post, put, delete: del }

// 全局 Vue 错误兜底（与 main.js 兼容）
// 【迁移·⑦】进入 avic 平台后：仅当宿主尚未安装对应 handler 时才安装，
//           让位给宿主平台自身的全局错误/告警处理，避免与宿主 handler 抢位。
if (!Vue.config.errorHandler) {
  var prevErrorHandler = Vue.config.errorHandler
  Vue.config.errorHandler = function(err, instance, lifecycleHook) {
    if (err && err.__mockMode) return
    if (err && err.message && err.message.includes('getBoundingClientRect')) return
    console.error('[AgentMarket Error]', err, lifecycleHook)
    if (prevErrorHandler && prevErrorHandler !== Vue.config.errorHandler) {
      try { prevErrorHandler.call(this, err, instance, lifecycleHook) } catch(e) {}
    }
  }
}
if (!Vue.config.warnHandler) {
  var prevWarnHandler = Vue.config.warnHandler
  Vue.config.warnHandler = function(msg, instance, trace) {
    if (msg.indexOf('Duplicate named routes') !== -1) return
    console.warn('[AgentMarket Warn]', msg, trace)
  }
}
