/**
 * 端角色上下文：business / admin。
 * 壳在切换端别时写入，request.js 依此下发 X-Platform 头；
 * 不同步的后果是后端 RequestContext 一律按 business 处理，管理端写操作被拒。
 */
let platform = 'business'

export function setPlatform(value) {
  platform = value === 'admin' ? 'admin' : 'business'
}

export function getPlatform() {
  return platform
}

export function isAdminPlatform() {
  return platform === 'admin'
}
