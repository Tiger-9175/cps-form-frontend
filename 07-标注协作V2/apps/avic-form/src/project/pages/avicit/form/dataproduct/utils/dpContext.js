/**
 * 数据标注平台 V2 身份上下文。
 *
 * 与宿主门户保持同一约定：X-User-Id / X-User-Name 由门户注入，业务端/管理端由 X-Platform 区分。
 * 不依赖旧 annotation 模块的 utils，保持新模块独立。
 */
import Vue from 'vue'

let platform = 'business'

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

function portalUser() {
  return fromSdk() || fromWujie() || null
}

export function isStandalone() {
  return typeof window !== 'undefined' && window.__DP_STANDALONE__ === true
}

export function getUserId() {
  const user = portalUser()
  if (user) return user.id
  if (isStandalone()) return localStorage.getItem('dp_user_id') || 'admin'
  return null
}

export function getUserName() {
  const user = portalUser()
  if (user) return user.name
  if (isStandalone()) return localStorage.getItem('dp_user_name') || '管理员'
  return null
}

export function setPlatform(value) {
  platform = value === 'admin' ? 'admin' : 'business'
}

export function getPlatform() {
  return platform
}
