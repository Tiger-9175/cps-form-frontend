/**
 * 当前登录用户上下文（智能体市场统一入口）
 *
 * 背景：收藏 / 评价 / 注册都需要记录「真实用户 ID」。此前各页面各写一套
 * （$sdk.getUserInfo() → localStorage.userId → 'anonymous'），而 localStorage.userId
 * 在整个工程内**没有任何写入方**，属于死路径 —— 一旦 SDK 侧拿不到就必然落 anonymous，
 * 且唯一索引 (AGENT_ID, USER_ID) 会把所有匿名用户挤在同一条记录上，数据不可信。
 *
 * 本模块把取值收敛为一处，按可信度依次尝试：
 *   1. $sdk.getUserInfo()          —— 门户标准来源（sessionStorage AVIC_SDK:USER_INFO）
 *   2. 微前端 props.permissions.userInfo / props.userInfo —— wujie 子应用由宿主注入
 *   3. vuex getter userInfo        —— SDK 写入 store 的副本
 *   4. ensureCurrentUser()         —— 以上都取不到时，向平台 /api/appsys/user/loginfo 兜底拉取
 *
 * 取不到就返回 null（**不再伪造 anonymous**），由调用方决定是否提示用户重新登录。
 */

import Vue from 'vue'
import axios from 'axios'

/** 兼容旧部署写入的用户键（仅作最后兜底，本工程内无写入方） */
const LS_USER_ID = 'userId'
const LS_USER_NAME = 'userName'

let cachedUser = null
let pendingPromise = null
/**
 * 服务端校准得到的用户，优先级最高。
 * 由 syncCurrentUserFromServer() 写入（依据平台 /api/appsys/user/loginfo）。
 */
let serverUser = null

/** 把任意来源的用户对象规整为 { userId, userName, deptId, source } */
function pickUser(info, source) {
  if (!info || typeof info !== 'object') return null
  // ChatBI 的 USER_ID 必须与门户登录账号一致（如 hjh12136），不能取内部主键 id（如 28636）。
  // 否则会话归属、菜单权限、审计都会按内部 ID 记录，切账号/查会话时会对不上。
  const loginId = info.loginName || info.loginCode || info.account
    || info.userCode || info.username || info.loginId
  const userId = loginId || info.userId || info.id || info.realname
  if (userId === undefined || userId === null || userId === '') return null
  const userName = info.userName || info.realname || info.name || info.nickName || info.username || info.loginName
  return {
    userId: String(userId),
    userName: String(userName || userId),
    deptId: info.deptId !== undefined && info.deptId !== null ? String(info.deptId) : '',
    source: source
  }
}

/** 门户标准来源：$sdk.getUserInfo()（同步读 sessionStorage） */
function sdkInfo() {
  try {
    const vm = Vue
    if (!vm || !vm.prototype) return null
    const sdk = vm.prototype.$sdk
    if (sdk && typeof sdk.getUserInfo === 'function') {
      const u = pickUser(sdk.getUserInfo(), 'sdk')
      if (u) return u
    }
    if (typeof vm.prototype.$getUserInfo === 'function') {
      const u = pickUser(vm.prototype.$getUserInfo(), 'sdk')
      if (u) return u
    }
  } catch (e) {
    // 平台 SDK 不可用（单测 / 非平台环境）时静默降级
  }
  return null
}

/** 微前端：宿主通过 wujie props 注入（注意用户信息在 permissions 下一层） */
function wujieInfo() {
  try {
    if (typeof window === 'undefined' || !window.__POWERED_BY_WUJIE__) return null
    const props = window.$wujie && window.$wujie.props
    if (!props) return null
    const cand = props.userInfo || (props.permissions && props.permissions.userInfo)
    return pickUser(cand, 'wujie')
  } catch (e) {
    return null
  }
}

/** vuex：$sdk.getVuex().getters.userInfo */
function vuexInfo() {
  try {
    const sdk = Vue && Vue.prototype && Vue.prototype.$sdk
    if (sdk && typeof sdk.getVuex === 'function') {
      const store = sdk.getVuex()
      if (store && store.getters && store.getters.userInfo) {
        return pickUser(store.getters.userInfo, 'vuex')
      }
    }
  } catch (e) {
    return null
  }
  return null
}

/**
 * 是否允许用 localStorage 里的 userId 兜底。
 * ★ 默认关闭：该值由外部写入、不随登录账号切换而更新，
 *   一旦命中，不同账号会共用同一个 userId（收藏串号）。
 *   宁可识别不到（后端返回明确错误），也不能识别成别人。
 */
const ALLOW_STORAGE_FALLBACK = false

/** 旧部署遗留：localStorage（默认不启用，见 ALLOW_STORAGE_FALLBACK） */
function storageInfo() {
  try {
    const uid = localStorage.getItem(LS_USER_ID)
    if (!uid) return null
    return {
      userId: String(uid),
      userName: String(localStorage.getItem(LS_USER_NAME) || uid),
      deptId: '',
      source: 'storage'
    }
  } catch (e) {
    return null
  }
}

/**
 * 同步获取当前用户；取不到返回 null（不伪造身份）。
 *
 * ★ 不缓存同步来源的结果：门户切换登录账号后，若不整页刷新，
 *   缓存会让页面继续按【上一个用户】的身份渲染与提交，
 *   表现为「A 的收藏出现在 B 的列表里」。SDK / wujie / vuex / localStorage
 *   都是同步读取（sessionStorage 级开销），每次实时解析可彻底避免串号。
 *   仅异步兜底（/api/appsys/user/loginfo）的结果写缓存，避免重复发请求。
 */
export function getCurrentUser() {
  // 服务端已校准过：以服务端为准（本地快照可能停留在上一个账号）
  if (serverUser) return serverUser
  const u = sdkInfo() || wujieInfo() || vuexInfo() || (ALLOW_STORAGE_FALLBACK ? storageInfo() : null)
  if (u) {
    cachedUser = u
    return u
  }
  // 同步渠道都拿不到时，才沿用异步兜底的结果
  return cachedUser
}

/** 当前用户 ID（未识别返回空串） */
export function currentUserId() {
  const u = getCurrentUser()
  return u ? u.userId : ''
}

/** 当前用户姓名（未识别返回空串） */
export function currentUserName() {
  const u = getCurrentUser()
  return u ? u.userName : ''
}

/** 当前用户部门 ID（未识别返回空串） */
export function currentDeptId() {
  const u = getCurrentUser()
  return u ? (u.deptId || '') : ''
}

/** 作废缓存，下次读取重新解析 */
export function refreshCurrentUser() {
  cachedUser = null
  return getCurrentUser()
}

/**
 * 异步保障：同步渠道都拿不到时，向平台拉取登录信息（/api/appsys/user/loginfo）。
 * 用于首屏时序竞争（SDK 尚未装载完就发请求）的场景。
 * @returns {Promise<Object|null>}
 */
export function ensureCurrentUser() {
  if (getCurrentUser()) return Promise.resolve(getCurrentUser())
  if (pendingPromise) return pendingPromise
  pendingPromise = axios
    .get('/api/appsys/user/loginfo', { params: { _t: Date.now() } })
    .then(res => {
      const data = res && res.data
      const payload = data && (data.result || data.data || data.userInfo || data)
      const u = pickUser(payload, 'api')
      if (u) cachedUser = u
      return getCurrentUser()
    })
    .catch(() => null)
    .then(u => {
      pendingPromise = null
      return u
    })
  return pendingPromise
}

/**
 * 用服务端登录信息校准当前用户（**优先级最高**）。
 *
 * 为什么需要它：$sdk.getUserInfo() 与微前端 props 都是「子应用挂载时的快照」，
 * 门户切换账号后若子应用未重新挂载，取到的仍是上一个账号；localStorage 同理。
 * 而 /api/appsys/user/loginfo 由服务端依据当前会话返回真实登录用户，
 * 因此进入市场页时先校准一次，可彻底避免两个账号共用同一身份（收藏串号）。
 *
 * @returns {Promise<Object|null>}
 */
export function syncCurrentUserFromServer() {
  // 登录凭证：门户 SDK 持有的 X-Access-Token（平台 TokenFilter 据此解析真实用户）
  var token = ''
  try {
    var sdk = Vue && Vue.prototype && Vue.prototype.$sdk
    if (sdk && typeof sdk.getToken === 'function') token = sdk.getToken() || ''
  } catch (e) { /* 忽略 */ }
  return axios
    .get('/api/appsys/user/getUserPermissions/v1', {
      params: { _t: Date.now() },
      headers: token ? { 'X-Access-Token': token } : {}
    })
    .then(res => {
      const data = res && res.data
      // 平台返回 { responseBody: { userInfo: {id,loginName,name,deptId...}, roleCodeList:[...] }, retCode }
      const payload = data && (data.responseBody || data.result || data.data)
      const cand = payload && (payload.userInfo || payload.user || payload)
      const u = pickUser(cand, 'server')
      // ★ 一致性防线：门户退出登录后 token 可能残留（复用旧 token 调平台接口，
      //   平台会解析出【上一个账号】）。此时服务端结果与刚写入的本地登录态冲突，
      //   必须以本地（当前真实登录人）为准，绝不能用旧 token 用户覆盖 ——
      //   否则收藏/评价全部记到上一个账号名下（串号）。
      const local = sdkInfo() || wujieInfo() || vuexInfo()
      if (u && local && local.userId !== u.userId) {
        console.warn('[AgentMarket][user] 服务端校准与本地登录不一致（疑为旧 token），已忽略：'
          + 'server=' + u.userId + '/' + u.userName
          + ', local=' + local.userId + '/' + local.userName)
        // 同时作废此前缓存的校准结果，否则旧的 serverUser 会继续压住本地登录人
        serverUser = null
        return getCurrentUser()
      }
      console.log('[AgentMarket][user] 服务端校准', '| token=' + (token ? '有' : '无'),
        '| retCode=' + (data && data.retCode), '| 识别=' + (u ? u.userId + '/' + u.userName : '失败'))
      if (u) {
        serverUser = u
        cachedUser = u
      }
      return getCurrentUser()
    })
    .catch(err => {
      console.log('[AgentMarket][user] 服务端校准失败（回退本地身份）：', err && err.message)
      return getCurrentUser()
    })
}

export default {
  getCurrentUser,
  currentUserId,
  currentUserName,
  currentDeptId,
  refreshCurrentUser,
  ensureCurrentUser,
  syncCurrentUserFromServer
}
