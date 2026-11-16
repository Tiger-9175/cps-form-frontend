/**
 * 智能体中心平台菜单配置（唯一菜单源）
 *
 * ★ path 即深链 menu 参数值，与门户 APP_MENU.OFF_SITE_REDIRECT 一一对应
 *   （见 docker/oracle/init/62-post-restore-agent-menu.sql）：
 *     业务端：agent-market（智能体市场）
 *     管理端：my-agents（我的智能体）
 *   hidden 项不挂门户菜单，仅壳内可达。
 *
 * 结构对齐成果共享平台（resultShare/config/menuConfig.js）：
 *   业务端 = 智能体市场（发现 / 试用 / 订阅智能体）
 *   管理端 = 我的智能体（新建 / 编辑 / 发布 / 下架智能体）
 */

/** 业务端（智能体市场 / 服务门户）菜单分组配置 */
export const businessMenuGroups = [
  {
    key: 'agent-market',
    title: '智能体市场',
    groupIcon: 'robot',
    items: [
      { path: 'agent-market', title: '智能体市场', icon: 'thunderbolt', component: 'AgentMarketView' }
    ]
  }
]

/** 管理端（智能体中心管理 / 维护工作台）菜单分组配置 */
export const adminMenuGroups = [
  {
    key: 'my-agents',
    title: '智能体中心管理',
    groupIcon: 'user',
    items: [
      { path: 'my-agents', title: '智能体中心管理', icon: 'user', component: 'MyAgentsView' },
      // 独立子菜单：用量看板（全宽页面，避免挤在抽屉里）
      // icon 与门户 APP_MENU.MENU_ICON 保持一致：'data' 是门户 AvicIcon 已验证可渲染的取值
      { path: 'usage-dashboard', title: '用量看板', icon: 'data', component: 'UsageDashboard' }
    ]
  }
]

export default { adminMenuGroups, businessMenuGroups }
