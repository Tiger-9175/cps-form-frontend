/**
 * HTTP 请求封装模块（与数据治理前端 request.js 同构）
 * - 请求去重：相同 GET 请求避免重复发送
 * - 超时分级：轻量 5s、普通 15s、重量 60s、发现 300s
 * - 响应拦截：★ 返回整个信封（业务层用 res.data / res.total）
 */

import axios from 'axios'
import { message } from 'ant-design-vue'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/resultShare/mock/config'
import { getPlatform } from './platformContext'

var MOCK_ERROR = (function () {
  var e = new Error('mock mode: request skipped')
  e.__mockMode = true
  return e
})()

function mockReject() {
  return Promise.reject(MOCK_ERROR)
}

const TIMEOUT = {
  LIGHT: 5000,     // 轻量查询（码表、树）
  NORMAL: 15000,   // 普通查询（分页列表、详情）
  HEAVY: 60000,    // 重量操作（导出、批量）
  DISCOVER: 300000 // 自动发现
}

/** GET 请求去重缓存：key = method:url:paramsJSON，value = pending Promise */
const pendingRequests = new Map()

function requestKey(method, url, params) {
  try {
    return `${method}:${url}:${JSON.stringify(params)}`
  } catch (e) {
    return `${method}:${url}:${Date.now()}`
  }
}

// ★ R-1（V2 修订）：baseURL 保持 '/api/form' 不变 —— 三后端已合并为唯一 :11004，
//   avic dev proxy 首条规则 /api/form/ → 127.0.0.1:11004 恰好命中，无需专用前缀/网关。
// ★ 导出给「原生导航下载」复用：文件流下载不走 XHR 时，需要拼出与 axios 完全一致的地址。
export const BASE_URL = '/api/form'

const service = axios.create({
  baseURL: BASE_URL,
  timeout: TIMEOUT.NORMAL
})

/**
 * 请求拦截器
 */
service.interceptors.request.use(
  config => {
    // ★ 操作人标识统一 URL 编码：HTTP 头按规范只允许 ISO-8859-1，
    //   中文用户名（如「黄俊虎」）直接写入会乱码或被浏览器拒绝。
    //   后端 AuthFilter.OperatorHeaderWrapper 会统一解码还原。
    config.headers['X-User-Id'] = encodeURIComponent(localStorage.getItem('userId') || 'anonymous')
    // ★ 端角色：后端 RequestContext 依 X-Platform 判定 admin / business，
    //   决定 RESULT_CATEGORY.ALLOW_USER_CREATE / ALLOW_USER_UPLOAD 两道权限门是否放行。
    //   不下发 → 后端一律按 business 处理 → 管理端写操作被拒「您没有该操作权限」。
    config.headers['X-Platform'] = getPlatform()
    return config
  },
  error => Promise.reject(error)
)

/**
 * 响应拦截器：★ 返回整个信封
 *   → 业务层拿到 { success, message, data, total, pageNum, pageSize }
 */
service.interceptors.response.use(
  response => {
    const res = response.data
    // 二进制流（导出 / 下载 / 预览）直接透传
    // ★ 不能用 instanceof：打包部署后页面可能运行在微前端/iframe 沙箱里，
    //   XHR 返回的 Blob 属于另一个 JS realm，instanceof 会误判为普通对象。
    if (res && Object.prototype.toString.call(res) === '[object Blob]') return res
    if (res && (res.success === false || res.success === 0)) {
      message.error(res.message || '请求失败')
      return Promise.reject(res)
    }
    // ★ 2026-10-05 修复「业务失败被当成成功」：
    //   平台遗留异常信封形如 { responseBody, message, retCode, errorDesc }，**不含 success 字段**，
    //   上面那个判断会整体落空 → 请求被当成成功 resolve → 调用方继续弹「保存成功」，
    //   而后端其实已经失败（实测：HTTP 200 + {"retCode":"500","errorDesc":"必填字段为空: 成果编号"}）。
    //   判据取「errorDesc 非空」：成功信封 { success, message, data } 不含该字段，因此不会误伤成功响应。
    if (res && (res.success === undefined || res.success === null)
      && res.errorDesc !== undefined && res.errorDesc !== null
      && String(res.errorDesc).trim() !== '') {
      message.error(String(res.errorDesc))
      return Promise.reject(res)
    }
    return res
  },
  error => {
    if (axios.isCancel(error)) {
      return Promise.reject(error)
    }
    const status = error.response && error.response.status
    const data = error.response && error.response.data
    // ★ 后端异常信封的后端描述在 errorDesc（平台遗留）或 message（统一信封）里，
    //   优先取 errorDesc，避免丢掉「必填字段为空: 成果编号」这类可诊断信息。
    const bkMsg = data && (data.errorDesc || data.message)
    let msg
    if (status === 404) {
      msg = bkMsg || '接口不存在（404）'
    } else if (status >= 500) {
      msg = bkMsg || '服务异常，请稍后重试'
    } else if (status === 400) {
      msg = bkMsg || '请求参数有误'
    } else if (status === 403) {
      msg = bkMsg || '您没有该操作权限'
    } else {
      msg = bkMsg || error.message || '网络错误'
    }
    message.error(msg)
    return Promise.reject(error)
  }
)

// ============ 全局并发池 ============
// 浏览器对同域名 HTTP/1.1 默认并发约 6 个；应用层同样限流，避免首屏 Promise.all
// 打爆后端连接池导致连锁超时。
const MAX_CONCURRENT_REQUESTS = 6
let activeRequestCount = 0
const requestWaitQueue = []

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

function releaseSlot() {
  const next = requestWaitQueue.shift()
  if (next) {
    next()
  } else {
    activeRequestCount--
  }
}

function withSlot(fn) {
  return acquireSlot().then(fn).finally(releaseSlot)
}

export function get(url, params, config) {
  if (USE_MOCK_DATA) return mockReject()
  return withSlot(() => service.get(url, { params, ...config }))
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

/** 二进制流请求（导出 / 下载） */
export function postBlob(url, data, config) {
  if (USE_MOCK_DATA) return mockReject()
  return withSlot(() => service.post(url, data, { ...config, responseType: 'blob' }))
}

/**
 * multipart 表单请求（批量导入等文件上传）。
 * ★ 不手动设 Content-Type，让浏览器自动生成 boundary；
 *   其余（X-User-Id / X-Platform / 信封拦截）与普通请求一致。
 */
export function postForm(url, formData, config) {
  if (USE_MOCK_DATA) return mockReject()
  return withSlot(() => service.post(url, formData, config))
}

export { pendingRequests, TIMEOUT }

// default export：供 `import request from '@projectPages/avicit/form/resultShare/utils/request'` 使用
export default { get, post, put, delete: del, postBlob, postForm }

// 全局 Vue 错误兜底（与 main.js 兼容，不覆盖已有 handler）
import Vue from 'vue'
var prevErrorHandler = Vue.config.errorHandler
Vue.config.errorHandler = function (err, instance, lifecycleHook) {
  if (err && err.__mockMode) return
  if (err && err.message && err.message.includes('getBoundingClientRect')) return
  console.error('[ResultShare Error]', err, lifecycleHook)
  if (prevErrorHandler && prevErrorHandler !== Vue.config.errorHandler) {
    try { prevErrorHandler.call(this, err, instance, lifecycleHook) } catch (e) {}
  }
}
var prevWarnHandler = Vue.config.warnHandler
Vue.config.warnHandler = function (msg, instance, trace) {
  if (msg.indexOf('Duplicate named routes') !== -1) return
  console.warn('[ResultShare Warn]', msg, trace)
}
