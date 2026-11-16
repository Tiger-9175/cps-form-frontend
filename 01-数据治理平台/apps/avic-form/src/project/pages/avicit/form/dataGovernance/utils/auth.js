/**
 * 认证 Token 工具模块
 * - 本项目不设独立登录页，Token 由宿主（eform）在嵌入/访问时注入
 * - 注入通道优先级：URL query(?token=&expiresIn=) > localStorage
 */

const TOKEN_KEY = 'dg_token'
const EXPIRES_KEY = 'dg_token_expires_at'

/** 读取本地 Token */
function getToken() {
  return localStorage.getItem(TOKEN_KEY)
}

/** 保存 Token，可选写入过期时间（expiresIn 单位：秒） */
function setToken(token, expiresIn) {
  localStorage.setItem(TOKEN_KEY, token)
  if (expiresIn) {
    localStorage.setItem(EXPIRES_KEY, String(Date.now() + expiresIn * 1000))
  } else {
    localStorage.removeItem(EXPIRES_KEY)
  }
}

/** 清除本地 Token */
function removeToken() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(EXPIRES_KEY)
}

/** 判断本地 Token 是否已过期（无过期时间视为未过期） */
function isTokenExpired() {
  const t = localStorage.getItem(EXPIRES_KEY)
  return !!t && Date.now() > Number(t)
}

/**
 * 从宿主环境探测 Token：
 * 1) URL query ?token=xxx（一次性，读取后清理 URL，避免明文泄漏）
 * 2) localStorage（宿主预置的可复用 Token）
 * 返回探测到的 Token，无则返回 ''
 */
function detectHostToken() {
  const params = new URLSearchParams(window.location.search)
  const queryToken = params.get('token')
  if (queryToken) {
    setToken(queryToken, params.get('expiresIn'))
    params.delete('token')
    params.delete('expiresIn')
    const qs = params.toString()
    const newUrl = window.location.pathname + (qs ? '?' + qs : '')
    window.history.replaceState({}, '', newUrl)
    return queryToken
  }
  return getToken() || ''
}

export { getToken, setToken, removeToken, isTokenExpired, detectHostToken }
export default { getToken, setToken, removeToken, isTokenExpired, detectHostToken }