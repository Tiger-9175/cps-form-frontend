/**
 * 平台菜单配置
 * 从 DbMonitorIndex.vue 中提取，便于维护和扩展
 * V4.0.0：航枢品牌升级，模块对标 DataArts Studio
 */

/** 管理端（治理工作台）菜单分组配置 */
export const adminMenuGroups = [
  // ===== 数据总览 =====
  {
    key: 'data-overview',
    title: '数据总览',
    groupIcon: 'dashboard',
    items: [
      { path: 'dashboard', title: '仪表盘总览', icon: 'dashboard', component: 'DashboardView' },
      // 以下三项暂时隐藏（hidden）— 需要时移除 hidden 即可恢复
      { path: 'governance-score', title: '治理评分', icon: 'trophy', component: 'GovernanceScoreDashboard' },
      { path: 'table-growth', title: '数据量趋势', icon: 'trend-up', component: 'TableGrowthView', hidden: true },
      { path: 'audit-report', title: '合规报告', icon: 'file-text', component: 'AuditReportView' },
      { path: 'sop-center', title: 'SOP操作流程', icon: 'sop-flow', component: 'SopCenterView' },
      { path: 'platform-architecture', title: '平台架构图', icon: 'apartment', component: 'PlatformArchitectureView' }
    ]
  },
  // 2026-09-11 质量模块重构：栏目定案为 6 个
  // 质量总览 / 监控配置 / 检查任务 / 质量问题 / 整改中心 / 数据画像
  // 说明：既有 4 个栏目的 path 保持不变（门户 off_site_redirect 的 menu 参数与其一一对应），
  //       仅调整标题；新增「检查任务」「整改中心」两个栏目。
  {
    key: 'data-quality',
    title: '数据质量',
    groupIcon: 'warning',
    items: [
      { path: 'quality-monitor', title: '质量总览', icon: 'dashboard', component: 'QualityMonitorContainer' },
      { path: 'quality-rule', title: '监控配置', icon: 'apartment', component: 'QualityRuleContainer' },
      { path: 'quality-task', title: '检查任务', icon: 'monitor', component: 'QualityTaskContainer' },
      { path: 'quality-govern', title: '质量问题', icon: 'safety', component: 'QualityGovernContainer' },
      { path: 'quality-fix', title: '整改中心', icon: 'tool', component: 'QualityFixContainer' },
      { path: 'data-profiling', title: '数据画像', icon: 'profile', component: 'DataProfilingContainer' },
      // 2026-11-07 补：质量闭环缺失环节（预警）与执行明细（原为孤儿页面，无入口）
      { path: 'quality-alert-rule', title: '预警规则', icon: 'alert', component: 'AlertRuleConfigView' },
      { path: 'quality-sampling-log', title: '抽样日志', icon: 'history', component: 'SamplingLogView' }
      // 2026-11-09 M2：派生规则 / 数仓规则 与「检查规则」同源（都打 /quality/rules），
      //                收敛为「监控配置」容器内的页签，不再单列菜单，避免同一规则三处维护
    ]
  },
  {
    key: 'data-security',
    title: '数据安全',
    groupIcon: 'safety-certificate',
    items: [
      { path: 'security-overview', title: '安全总览', icon: 'dashboard', component: 'SecurityOverviewContainer' },
      { path: 'security-governance', title: '安全治理', icon: 'tag', component: 'SecurityGovernanceContainer' },
      { path: 'security-policy', title: '安全策略', icon: 'control', component: 'SecurityPolicyContainer' }
    ]
  },
  {
    key: 'data-service',
    title: '数据服务',
    groupIcon: 'api',
    // 整个分组暂时隐藏（hidden）— 需要时移除 hidden 即可恢复
    items: [
      { path: 'api-builder', title: 'API 构建器', icon: 'api-builder', component: 'ApiBuilderView', hidden: true },
      { path: 'api-management', title: 'API 管理中心', icon: 'api-manage', component: 'ApiManagementView', hidden: true },
      { path: 'service-monitor', title: '服务监控', icon: 'service-monitor', component: 'ServiceMonitorView', hidden: true }
    ]
  },
  // ===== P1 合并/重构模块 =====
  {
    key: 'metadata',
    title: '元数据管理',
    groupIcon: 'database',
    items: [
      { path: 'meta-workspace', title: '元数据工作台', icon: 'dashboard', component: 'MetaWorkspaceContainer' },
      { path: 'meta-config', title: '配置与字典', icon: 'setting', component: 'MetaConfigCenter' }
    ]
  },
  // ===== 数据建模 =====
  {
    key: 'data-modeling',
    title: '数据建模',
    groupIcon: 'model-design',
    items: [
      { path: 'concept-model', title: '概念建模', icon: 'apartment', component: 'ConceptModelDesigner' },
      { path: 'logical-model', title: '逻辑建模', icon: 'build', component: 'LogicalModelDesigner' },
      { path: 'model-design', title: '物理建模', icon: 'model-design', component: 'ModelDesignerView' },
      // 以下两项暂时隐藏（hidden）— 需要时移除 hidden 即可恢复
      { path: 'ddl-generator', title: 'DDL草稿本', icon: 'edit', component: 'DdlGeneratorPanel', hidden: true },
      { path: 'schema-reverse', title: 'Schema逆向', icon: 'sync', component: 'SchemaReverseView', hidden: true }
    ]
  },
  // ===== 主数据管理（独立治理域，与元数据管理平级） =====
  {
    key: 'mdm',
    title: '主数据管理',
    groupIcon: 'database',
    items: [
      { path: 'mdm-cockpit', title: '主数据驾驶舱', icon: 'bar-chart', component: 'MdmCockpit' },
      { path: 'mdm-records', title: '主数据记录', icon: 'table', component: 'MdmRecordManage' },
      { path: 'mdm-source-views', title: '数据采集', icon: 'import', component: 'MdmSourceViewManage' },
      { path: 'mdm-distribution', title: '主数据分发', icon: 'share-alt', component: 'MdmDistributionManage' },
      { path: 'mdm-dashboard', title: '主数据管理', icon: 'database', component: 'MdmDashboard' }
    ]
  },
  // V5.3：血缘与关系模块精简 — 7 个子视图合并为 2 个 Container（血缘分析 / 关系管理）
  {
    key: 'lineage',
    title: '血缘与关系',
    groupIcon: 'apartment',
    items: [
      { path: 'lineage-analysis', title: '血缘分析', icon: 'share-alt', component: 'LineageAnalysisContainer' },
      { path: 'relation-manage', title: '关系管理', icon: 'cluster', component: 'RelationManageContainer' }
    ]
  },
  // V5.4：数据标准模块增强 — 新增业务术语/数据元/参考数据/指标数据管理
  {
    key: 'data-standard',
    title: '数据标准',
    groupIcon: 'book',
    items: [
      { path: 'standard-manage', title: '标准管理', icon: 'folder', component: 'StandardManageContainer' },
      { path: 'standard-apply', title: '标准应用', icon: 'link', component: 'StandardApplyContainer' },
      { path: 'terminology-management', title: '业务术语管理', icon: 'tags', component: 'TerminologyManagementContainer' },
      { path: 'data-element', title: '数据元管理', icon: 'field-number', component: 'DataElementContainer' },
      { path: 'reference-data', title: '参考数据管理', icon: 'table', component: 'ReferenceDataContainer' },
      // 暂时隐藏（hidden）— 需要时移除 hidden 即可恢复
      { path: 'indicator-management', title: '指标数据管理', icon: 'radar', component: 'IndicatorManagementContainer', hidden: true }
    ]
  },
  // ===== P2 扩展模块 =====
  {
    key: 'change',
    title: '变更管理',
    groupIcon: 'sync',
    // 2026-11-07 上线：变更日志 + 影响分析（补齐「变化影响」闭环，与血缘分析配套）
    items: [
      { path: 'changes', title: '变更日志', icon: 'reload', component: 'ChangeLogView' },
      // structure-monitor 已废弃(V5.3)：功能已合并到 ChangeLogView 的「监控规则」和「检查任务」Tab
      { path: 'impact-analysis', title: '影响分析', icon: 'thunderbolt', component: 'ImpactAnalysisView' }
    ]
  },
  {
    key: 'governance',
    title: '治理运营',
    groupIcon: 'trophy',
    items: [
      // 暂时隐藏（hidden）— 需要时移除 hidden 即可恢复
      { path: 'diagnose', title: '智能诊断', icon: 'stethoscope', component: 'DiagnoseView', hidden: true },
      { path: 'governance-calendar', title: '治理日历', icon: 'calendar', component: 'GovernanceCalendarView' }
    ]
  },
  // V5.3：非结构化数据治理 — 文档管理
  {
    key: 'document',
    title: '文档管理',
    groupIcon: 'file-text',
    items: [
      { path: 'document-manage', title: '文档管理', icon: 'file-text', component: 'DocumentManageView' }
    ]
  },
  // ===== P3 愿景 =====
  // V5.3：资产目录模块精简 — 9 个子视图合并为 3 个 Container（资产总览 / 资产治理 / 资产运营）
  {
    key: 'asset-catalog',
    title: '资产目录',
    groupIcon: 'folder',
    items: [
      { path: 'asset-overview', title: '资产总览', icon: 'folder', component: 'AssetOverviewContainer' },
      { path: 'asset-governance', title: '资产治理', icon: 'tag', component: 'AssetGovernanceContainer' },
      { path: 'asset-operations', title: '资产运营', icon: 'bar-chart', component: 'AssetOperationsContainer' },
      // 2026-11-07 补：资产检索（原为孤儿页面，800+ 资产只能翻页查找）
      { path: 'asset-search', title: '资产检索', icon: 'search', component: 'AssetSearchView' }
    ]
  },
  {
    key: 'data-integration',
    title: '数据集成',
    groupIcon: 'sync',
    // 2026-08-31 恢复可见：DataSourceConfigView/EtlPipelineView 已接通真实 Oracle 接口，功能可用
    items: [
      { path: 'datasource-config', title: '数据源管理', icon: 'database', component: 'DataSourceConfigView' },
      { path: 'etl-pipeline', title: 'ETL管道管理', icon: 'deployment-unit', component: 'EtlPipelineView' }
    ]
  },
  {
    key: 'system-settings',
    title: '系统设置',
    groupIcon: 'setting',
    // 2026-11-07 上线：调度任务的启停与立即执行已真实生效（SchedulerControlService）
    items: [
      { path: 'system-settings', title: '系统设置', icon: 'setting', component: 'SystemSettingsView' }
    ]
  }
]

/**
 * 业务端（服务门户）菜单分组配置
 *
 * 2026-11-07：**业务端整体暂缓建设** —— 数据工作台、业务看板、数据资产目录、智能问答、
 * 权限申请等 6 个业务侧模块全部下线，平台选择页不再提供服务门户入口。
 * 业务侧页面文件保留（TableDetailView / SmartQueryView / DataPermApply 等），后期重启时
 * 在此补充分组并恢复 DbMonitorIndex 的平台卡片即可。
 */
export const businessMenuGroups = []
