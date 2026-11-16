/**
 * 平台菜单配置（唯一菜单源）
 *
 * ★ path 即深链 menu 参数值，与门户 APP_MENU.OFF_SITE_REDIRECT 一一对应
 *   （见 成果信息共享查询平台/sql/04-portal-menu.sql）：
 *     业务端：result-home / result-list
 *     管理端：admin-category / admin-field / admin-result / admin-dict
 *   hidden 项不挂门户菜单，仅壳内可达。
 */

/** 业务端（成果共享 / 服务门户）菜单分组配置 */
export const businessMenuGroups = [
  {
    key: 'achievement',
    title: '成果共享',
    groupIcon: 'folder',
    items: [
      { path: 'result-home', title: '成果概览', icon: 'dashboard', component: 'ResultHomeView' },
      { path: 'result-list', title: '成果列表', icon: 'unordered-list', component: 'ResultListView' },
      // 详情不挂菜单，作为「列表 → 详情」的承载
      { path: 'result-detail', title: '成果详情', icon: 'file-search', component: 'ResultDetailView', hidden: true }
    ]
  }
]

/** 管理端（成果管理 / 治理工作台）菜单分组配置 */
export const adminMenuGroups = [
  {
    key: 'achievement-admin',
    title: '成果管理',
    groupIcon: 'gold',
    items: [
      { path: 'admin-cockpit', title: '驾驶舱', icon: 'dashboard', component: 'ResultCockpitView' },
      { path: 'admin-category', title: '成果种类维护', icon: 'apartment', component: 'ResultCategoryView' },
      { path: 'admin-field', title: '字段配置', icon: 'setting', component: 'ResultFieldConfigView' },
      { path: 'admin-result', title: '成果维护', icon: 'database', component: 'ResultAdminListView' },
      { path: 'admin-dict', title: '字典管理', icon: 'book', component: 'ResultDictView' },
      { path: 'admin-log', title: '操作日志', icon: 'history', component: 'ResultLogView' }
    ]
  }
]

export default { adminMenuGroups, businessMenuGroups }
