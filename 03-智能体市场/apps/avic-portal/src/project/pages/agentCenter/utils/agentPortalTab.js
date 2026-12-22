import AgentTabFrame from '../views/AgentTabFrame.vue'

/**
 * 以门户页卡方式打开智能体。
 *
 * 与「智能体市场」「智能体中心管理」打开后在顶部页签栏出现页卡一致：
 * 在 layout 路由下动态注册一个仅属于该智能体的子路由（唯一 name / path / meta.title），
 * 再通过 router.push 进入。门户 LayoutMixin 监听 $route 后自动把该页加入页签栏，
 * 页签标题取路由 meta.title（智能体名称），关闭页签后再次打开会复用同一路由定义。
 *
 * @param {object} router  Vue Router 实例
 * @param {object} agent   智能体记录（需 id、agentName、agentUrl）
 * @param {object} message antd message（用于缺地址时提示）
 * @returns {boolean} 是否成功发起打开
 */
export function openAgentPortalTab(router, agent, message) {
  if (!router || !agent) return false
  const url = String(agent.agentUrl || '').trim()
  if (!url) {
    if (message) message.warning('该智能体未配置访问地址，请联系管理员补充')
    return false
  }
  const rawId = String(agent.id != null ? agent.id : (agent.agentCode || ''))
  if (!rawId) {
    if (message) message.warning('缺少智能体标识，无法打开页卡')
    return false
  }
  const routeName = 'AgentPortalTab_' + rawId

  if (!router.__agentPortalTabRoutes) {
    router.__agentPortalTabRoutes = Object.create(null)
  }
  let meta = router.__agentPortalTabRoutes[routeName]
  if (!meta) {
    meta = {
      title: agent.agentName || '智能体',
      componentName: routeName,
      agentId: rawId,
      agentUrl: url,
      menuType: '1'
    }
    // 使用具名包装组件，name 与页签 name 一致，保证 keep-alive 能按页签缓存 iframe 状态
    const PortalAgentTab = {
      name: routeName,
      render(h) {
        return h(AgentTabFrame)
      }
    }
    router.addRoute('layout', {
      path: '/agent-tab/' + encodeURIComponent(rawId),
      name: routeName,
      component: PortalAgentTab,
      meta
    })
    router.__agentPortalTabRoutes[routeName] = meta
  } else {
    // 同一会话内编辑了智能体名称或地址时，刷新路由 meta（页签已存在则保持原标题）
    meta.title = agent.agentName || meta.title
    meta.agentUrl = url
  }

  const currentName = router.currentRoute && router.currentRoute.name
  if (currentName !== routeName) {
    const result = router.push({ name: routeName })
    if (result && typeof result.catch === 'function') {
      result.catch(function () { /* 路由守卫取消或重复导航，忽略 */ })
    }
  }
  return true
}
