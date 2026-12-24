// 门户页卡复用已配置的菜单，标题、权限和页签都由门户路由处理。
export function isPortalPath(path) {
  return path.length <= 500 && /^\/[^/?#]/.test(path) && !/[\s\\]/.test(path)
}

export async function openAgentPortalTab(router, agent, message) {
  const path = (agent.agentUrl || '').trim()
  if (!isPortalPath(path)) {
    message.warning('请填写门户菜单路径，例如 /caidan')
    return false
  }
  try {
    const route = await router.push(path)
    return !!(route && route.matched && route.matched.length)
  } catch (err) {
    if (err.name !== 'NavigationDuplicated' && err.name !== 'NavigationRedirected') {
      message.warning('门户菜单打开失败，请核对菜单路径和访问权限')
    }
    return false
  }
}
