/**
 * 数据标注平台 V2 菜单配置（唯一菜单源）。
 *
 * path 与门户 MENU_URL=/dp<去连字符 path> 对应：
 *   /dpdatasets -> datasets，/dpmytasks -> my-tasks。
 */
export const menuGroups = [
  {
    key: 'work',
    title: '工作台',
    icon: 'appstore',
    platform: 'business',
    items: [
      { path: 'my-tasks', title: '我的任务', icon: 'profile', component: 'MyTasksView', subtitle: '待领取、待标注、驳回与已提交' },
      { path: 'workbench', title: '标注工作台', icon: 'edit', component: 'WorkbenchView', subtitle: '按题型渲染标注器、草稿、提交与规范' },
      { path: 'wallet', title: '我的积分', icon: 'wallet', component: 'WalletView', subtitle: '积分余额、流水与结算记录' },
      { path: 'guide', title: '使用手册', icon: 'read', component: 'GuideView', subtitle: '平台使用手册、角色指引与常用 SOP 流程' }
    ]
  },
  {
    key: 'produce',
    title: '数据生产',
    icon: 'database',
    platform: 'admin',
    items: [
      { path: 'datasets', title: '数据集', icon: 'database', component: 'DatasetView', subtitle: '数据集、版本、样本、导入与去重' },
      { path: 'templates', title: '模板与规范', icon: 'file-text', component: 'SpecView', subtitle: '模板、标签集、标注规范版本' },
      { path: 'tasks', title: '任务管理', icon: 'project', component: 'TaskView', subtitle: '任务发布、配额、复核模式与进度' },
      { path: 'qc', title: '质检中心', icon: 'audit', component: 'QcView', subtitle: '待质检、并排对照、一致性与仲裁' }
    ]
  },
  {
    key: 'product',
    title: '数据产品',
    icon: 'cloud-upload',
    platform: 'admin',
    items: [
      { path: 'releases', title: '发布物', icon: 'cloud-upload', component: 'ReleaseView', subtitle: 'TRAINING / KNOWLEDGE / EVAL 三类发布物' },
      { path: 'eval', title: '评测集', icon: 'experiment', component: 'EvalView', subtitle: '评测集、目标、自动跑分与基线对比' },
      { path: 'kb', title: '知识包', icon: 'folder-open', component: 'PackageView', subtitle: 'chunk、元数据、ACL 与知识库推送' },
      { path: 'training', title: '训练包', icon: 'bar-chart', component: 'PackageView', subtitle: 'SFT / DPO / QA 数据包与 token 估算' }
    ]
  },
  {
    key: 'ops',
    title: '运营治理',
    icon: 'control',
    platform: 'admin',
    items: [
      { path: 'dashboard', title: '运营看板', icon: 'dashboard', component: 'DashboardView', subtitle: '任务、样本、质检、成本与消费方指标' },
      { path: 'feedback', title: '反馈中心', icon: 'message', component: 'FeedbackView', subtitle: 'badcase 自动回流、聚类、转补标/转评测' },
      { path: 'lineage', title: '数据血缘', icon: 'apartment', component: 'LineageView', subtitle: 'item → release → eval → model 追溯' }
    ]
  }
]

export function allItems() {
  return menuGroups.reduce((acc, group) => acc.concat(group.items || []), [])
}

export default { menuGroups, allItems }
