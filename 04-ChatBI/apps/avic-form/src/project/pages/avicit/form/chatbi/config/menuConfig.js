/**
 * 智能问数菜单配置（壳内唯一菜单源）
 *
 * path 与门户 APP_MENU.MENU_URL 一一对应（MENU_URL 不带连字符）：
 *   /cbchat → chat      /cbboard → board
 *   /cboverview → overview   /cbaudit → audit
 *   /cbmetrics → metrics     /cbsuggestions → suggestions
 *   /cbsetting → setting
 */
export const businessMenuGroups = [
  {
    key: 'query',
    title: '智能问数',
    groupIcon: 'thunderbolt',
    items: [
      { path: 'chat', title: '智能问数', icon: 'message', component: 'ChatPage' },
      { path: 'board', title: '我的看板', icon: 'dashboard', component: 'BoardPage' },
      { path: 'subscriptions', title: '我的订阅', icon: 'clock-circle', component: 'SubscriptionPage' },
      { path: 'share', title: '分享结果', icon: 'share-alt', component: 'SharePage', hidden: true },
      { path: 'boardshare', title: '分享看板', icon: 'share-alt', component: 'BoardSharePage', hidden: true }
    ]
  }
]

export const adminMenuGroups = [
  {
    key: 'ops',
    title: '运营',
    groupIcon: 'line-chart',
    items: [
      { path: 'overview', title: '平台概览', icon: 'dashboard', component: 'OverviewPage' },
      { path: 'audit', title: '问答审计', icon: 'audit', component: 'AuditPage' }
    ]
  },
  {
    key: 'semantic',
    title: '语义资产',
    groupIcon: 'database',
    items: [
      { path: 'metrics', title: '指标字典', icon: 'table', component: 'MetricPage' },
      { path: 'suggestions', title: '预设问法', icon: 'edit', component: 'SuggestionPage' },
      { path: 'learning', title: '未命中治理', icon: 'bulb', component: 'LearningPage' },
      { path: 'contracts', title: '数据源契约', icon: 'api', component: 'SourceContractPage' }
    ]
  },
  {
    key: 'manage',
    title: '平台管理',
    groupIcon: 'setting',
    items: [
      { path: 'alerts', title: '阈值告警', icon: 'alert', component: 'AlertPage' },
      { path: 'badcases', title: 'Bad Case', icon: 'warning', component: 'BadCasePage' },
      { path: 'candidates', title: '点赞候选', icon: 'like', component: 'CandidatePage' },
      { path: 'goldencases', title: '金句管理', icon: 'bulb', component: 'GoldenCasePage' },
      { path: 'benchmark', title: 'Benchmark', icon: 'experiment', component: 'BenchmarkPage' },
      { path: 'setting', title: '系统设置', icon: 'setting', component: 'SettingPage' }
    ]
  }
]

export default { adminMenuGroups, businessMenuGroups }
