/**
 * 数注云台菜单配置（唯一菜单源）
 *
 * ★ path 即深链 menu 参数，与门户 APP_MENU.MENU_URL 一一对应：
 *   业务端：/antaskmarket、/anmytasks、/anworkspace、/anwallet
 *   管理端：/andashboard、/antaskmanage、/antemplate、/andataset、/anqc、/ansettlement
 *   （见 数据库/annotation-cloud/03-portal-menu.sql）
 */

export const businessMenuGroups = [
  {
    key: 'task-collab',
    title: '任务协作',
    groupIcon: 'appstore',
    items: [
      { path: 'task-market', title: '任务广场', icon: 'appstore', component: 'TaskMarketView' },
      { path: 'my-tasks', title: '我的任务', icon: 'profile', component: 'MyTasksView' },
      { path: 'workspace', title: '标注工作台', icon: 'edit', component: 'WorkspaceView' },
      { path: 'wallet', title: '我的积分', icon: 'wallet', component: 'WalletView' }
    ]
  }
]

export const adminMenuGroups = [
  {
    key: 'task-ops',
    title: '任务运营',
    groupIcon: 'project',
    items: [
      { path: 'dashboard', title: '运营看板', icon: 'dashboard', component: 'DashboardView' },
      { path: 'task-manage', title: '任务管理', icon: 'project', component: 'TaskManageView' },
      { path: 'template', title: '模板管理', icon: 'file-text', component: 'TemplateView' },
      { path: 'dataset', title: '数据集管理', icon: 'database', component: 'DatasetView' },
      { path: 'release', title: '数据集发布', icon: 'cloud-upload', component: 'ReleaseView' },
      { path: 'catalog', title: '资产目录', icon: 'folder-open', component: 'CatalogView' }
    ]
  },
  {
    key: 'quality',
    title: '质量与结算',
    groupIcon: 'audit',
    items: [
      { path: 'qc', title: '质检中心', icon: 'audit', component: 'QcView' },
      { path: 'eval-set', title: '评测集', icon: 'experiment', component: 'EvalView' },
      { path: 'feedback', title: '反馈中心', icon: 'message', component: 'FeedbackView' },
      { path: 'settlement', title: '结算中心', icon: 'account-book', component: 'SettlementView' }
    ]
  }
]

export default { businessMenuGroups, adminMenuGroups }
