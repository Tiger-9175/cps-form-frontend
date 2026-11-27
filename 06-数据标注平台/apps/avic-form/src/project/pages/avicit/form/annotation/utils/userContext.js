/**
 * 当前用户上下文。
 *
 * 门户内（avic-form）：按可信度依次取
 *   1) Vue.prototype.$sdk.getUserInfo()（门户标准来源）
 *   2) window.$wujie.props.userInfo（微前端注入）
 *   3) $sdk.getVuex().getters.userInfo（SDK 写入 store 的副本）
 * 独立运行：读取 localStorage 演示身份（默认李工）。
 *
 * 后端只认 X-User-Id；本模块返回原始值，由 request.js 统一 encodeURIComponent。
 * 门户内取不到身份时返回空值（不下发头），由后端返回明确错误，避免误记到 anonymous。
 */

import Vue from 'vue'

const USER_KEY = 'an_user_id'

/** 演示账号表：仅独立运行时用于下拉切换 */
export const DEMO_USERS = [
  { id: 'u_zhang', name: '张工', role: '标注员' },
  { id: 'u_li', name: '李工', role: '标注员' },
  { id: 'admin', name: '平台管理员', role: '管理员 / 质检' }
]

const NAME_MAP = DEMO_USERS.reduce((acc, u) => {
  acc[u.id] = u.name
  return acc
}, {})

export function isStandalone() {
  return typeof window !== 'undefined' && window.__AN_STANDALONE__ === true
}

function pick(info) {
  if (!info || typeof info !== 'object') return null
  const id = info.id || info.userId || info.username || info.loginName || info.userCode || info.realname
  if (id === undefined || id === null || id === '') return null
  const name = info.realname || info.userName || info.name || info.nickName || info.username || String(id)
  return { id: String(id), name: String(name) }
}

function fromSdk() {
  try {
    const sdk = Vue && Vue.prototype && Vue.prototype.$sdk
    if (!sdk) return null
    if (typeof sdk.getUserInfo === 'function') {
      const user = pick(sdk.getUserInfo())
      if (user) return user
    }
    if (typeof Vue.prototype.$getUserInfo === 'function') {
      const user = pick(Vue.prototype.$getUserInfo())
      if (user) return user
    }
  } catch (e) {
    // 非门户环境，忽略
  }
  return null
}

function fromWujie() {
  try {
    if (typeof window === 'undefined' || !window.__POWERED_BY_WUJIE__) return null
    const props = window.$wujie && window.$wujie.props
    if (!props) return null
    return pick(props.userInfo || (props.permissions && props.permissions.userInfo))
  } catch (e) {
    return null
  }
}

function fromVuex() {
  try {
    const sdk = Vue && Vue.prototype && Vue.prototype.$sdk
    if (!sdk || typeof sdk.getVuex !== 'function') return null
    const store = sdk.getVuex()
    return pick(store && store.getters && store.getters.userInfo)
  } catch (e) {
    return null
  }
}

function portalUser() {
  return fromSdk() || fromWujie() || fromVuex() || null
}

export function getUserId() {
  const user = portalUser()
  if (user) return user.id
  if (isStandalone()) return localStorage.getItem(USER_KEY) || 'u_li'
  return null
}

export function getUserName() {
  const user = portalUser()
  if (user) return user.name
  if (isStandalone()) {
    const id = getUserId()
    return NAME_MAP[id] || id
  }
  return null
}

export function setUserId(id) {
  localStorage.setItem(USER_KEY, id)
}

export function isAdminUser() {
  return getUserId() === 'admin'
}
