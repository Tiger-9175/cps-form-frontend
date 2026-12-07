/**
 * 智能体超市接口（我的那 10 张卡）。
 *
 * 超市和原智能体目录都走 cps-form。超市接口使用 /v1 后缀，
 * 此客户端负责读取超市接口的 ResponseMsg 并转成卡片数据。
 *
 * <p>身份怎么过去：超市用平台的 {@code ThreadContextHelper} 取当前登录人，
 * 所以必须带 {@code X-Access-Token}（门户 SDK 签发）。不带的后果是签不出票、
 * 接口返回「登录状态已失效」。</p>
 *
 * 门户与独立运行的 avic-form 都通过同源的 /api/form/ 代理访问 cps-form。
 */

import axios from 'axios'
import Vue from 'vue'

/** 留空表示通过当前站点的代理访问 cps-form。 */
const SUPERMARKET_BASE = ''
const MARKET_API = '/api/form/agent-market'

/** 超时：签票要等一次 HMAC + IdP 探测，给足 15 秒；容量接口要快 */
const TIMEOUT_LAUNCH = 15000
const TIMEOUT_LIST = 10000

const http = axios.create({
  baseURL: SUPERMARKET_BASE,
  timeout: TIMEOUT_LIST
})

http.interceptors.request.use(config => {
  try {
    const sdk = Vue && Vue.prototype && Vue.prototype.$sdk
    if (sdk && typeof sdk.getToken === 'function') {
      const token = sdk.getToken()
      if (token) config.headers['X-Access-Token'] = token
    }
  } catch (e) {
    /* 拿不到 token 就按未登录处理，由后端返回明确错误 */
  }
  return config
})

/**
 * 解包平台的 ResponseMsg：真实数据在 responseBody / result / data 里，
 * 平台版本之间有差异，逐层探测；都没有就直接用原值。
 */
function unwrap (res) {
  let cur = res && res.data !== undefined ? res.data : res
  for (let i = 0; i < 3; i++) {
    if (cur && typeof cur === 'object' && !Array.isArray(cur)) {
      if (cur.success === false) {
        const msg = cur.errorDesc || cur.message || '接口调用失败'
        const err = new Error(msg)
        err.isBusiness = true
        throw err
      }
      if (cur.responseBody !== undefined) { cur = cur.responseBody; continue }
      if (cur.result !== undefined) { cur = cur.result; continue }
      if (cur.data !== undefined) { cur = cur.data; continue }
    }
    break
  }
  return cur
}

/** 取错误文案：平台把原因放在 errorDesc，axios 包装后可能在多处 */
export function pickError (e) {
  if (!e) return ''
  if (e.isBusiness && e.message) return e.message
  const res = e.response && e.response.data
  if (res) {
    if (typeof res === 'string' && res.trim()) return res.trim()
    if (res.errorDesc) return res.errorDesc
    if (res.message) return res.message
  }
  return e.message || ''
}

async function getList (path) {
  const res = await http.get(MARKET_API + path)
  const body = unwrap(res)
  return Array.isArray(body) ? body : []
}

/** 超市目录，含 mode: sso / direct / login。 */
export function listSupermarket () {
  return getList('/list/v1')
}

/** 运行状态：可用 / 较忙 / 已满 / 离线 + 排队与预计等待 */
export function listCapacity () {
  return getList('/capacity/v1')
}

/**
 * 启动：返回 { action: 'open' | 'begin', url, launchId, clientId }。
 *
 * <p>action=open 直接跳 url；action=begin 是严格模式（需要回跳页配合），
 * 本站只支持 open——遇到 begin 按「模式不匹配」报错，避免跳到一半没人接。</p>
 */
export async function launchSupermarket (code) {
  const res = await http.post(MARKET_API + '/launch/v1', { code }, { timeout: TIMEOUT_LAUNCH })
  return unwrap(res) || {}
}

export default { listSupermarket, listCapacity, launchSupermarket, pickError }
