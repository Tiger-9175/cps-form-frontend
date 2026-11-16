# dataGovernance 服务层 + 共享基座 落位映射清单（T03-A）

> 生成脚本：`E:\CPS_FORM\.workbuddy\run\fe_migrate_dg_base.py`（幂等，可重跑）
> 源（只读）：`E:\CPS_FORM\前端\data-governance-web\src`
> 目标根：`src/project/pages/avicit/form/`（下表列相对 `<DG>` 即 `dataGovernance/` 的路径）

## 1. 逐文件对照（源 `src/…` → 目标 `<DG>/…`）

| # | 源路径 | 目标路径 |
|---|---|---|
| 1 | `utils/antd-prompt.js` | `dataGovernance/utils/antd-prompt.js` |
| 2 | `utils/auth.js` | `dataGovernance/utils/auth.js` |
| 3 | `utils/cacheUtils.js` | `dataGovernance/utils/cacheUtils.js` |
| 4 | `utils/chart-colors.js` | `dataGovernance/utils/chart-colors.js` |
| 5 | `utils/chartResizeMixin.js` | `dataGovernance/utils/chartResizeMixin.js` |
| 6 | `utils/fieldAnchor.js` | `dataGovernance/utils/fieldAnchor.js` |
| 7 | `utils/graph-config.js` | `dataGovernance/utils/graph-config.js` |
| 8 | `utils/lineage-algorithm.js` | `dataGovernance/utils/lineage-algorithm.js` |
| 9 | `utils/pageResult.js` | `dataGovernance/utils/pageResult.js` |
| 10 | `utils/request.js` | `dataGovernance/utils/request.js` |
| 11 | `utils/status-visual.js` | `dataGovernance/utils/status-visual.js` |
| 12 | `utils/vue2-compat.js` | `dataGovernance/utils/vue2-compat.js` |
| 13 | `data/aiService.js` | `dataGovernance/data/aiService.js` |
| 14 | `data/alertRuleService.js` | `dataGovernance/data/alertRuleService.js` |
| 15 | `data/apiManagementService.js` | `dataGovernance/data/apiManagementService.js` |
| 16 | `data/apiMarketService.js` | `dataGovernance/data/apiMarketService.js` |
| 17 | `data/assetCategoryService.js` | `dataGovernance/data/assetCategoryService.js` |
| 18 | `data/assetService.js` | `dataGovernance/data/assetService.js` |
| 19 | `data/auditService.js` | `dataGovernance/data/auditService.js` |
| 20 | `data/businessDomainService.js` | `dataGovernance/data/businessDomainService.js` |
| 21 | `data/businessTagService.js` | `dataGovernance/data/businessTagService.js` |
| 22 | `data/businessTermService.js` | `dataGovernance/data/businessTermService.js` |
| 23 | `data/catalogService.js` | `dataGovernance/data/catalogService.js` |
| 24 | `data/changeNotificationService.js` | `dataGovernance/data/changeNotificationService.js` |
| 25 | `data/classificationService.js` | `dataGovernance/data/classificationService.js` |
| 26 | `data/columnLineageService.js` | `dataGovernance/data/columnLineageService.js` |
| 27 | `data/conceptModelService.js` | `dataGovernance/data/conceptModelService.js` |
| 28 | `data/dataElementMappingService.js` | `dataGovernance/data/dataElementMappingService.js` |
| 29 | `data/dataElementService.js` | `dataGovernance/data/dataElementService.js` |
| 30 | `data/documentService.js` | `dataGovernance/data/documentService.js` |
| 31 | `data/etlService.js` | `dataGovernance/data/etlService.js` |
| 32 | `data/governanceCalendarService.js` | `dataGovernance/data/governanceCalendarService.js` |
| 33 | `data/governanceScoreService.js` | `dataGovernance/data/governanceScoreService.js` |
| 34 | `data/inspectionService.js` | `dataGovernance/data/inspectionService.js` |
| 35 | `data/labelDictService.js` | `dataGovernance/data/labelDictService.js` |
| 36 | `data/lineageService.js` | `dataGovernance/data/lineageService.js` |
| 37 | `data/logicalModelService.js` | `dataGovernance/data/logicalModelService.js` |
| 38 | `data/mdmService.js` | `dataGovernance/data/mdmService.js` |
| 39 | `data/modelDesignService.js` | `dataGovernance/data/modelDesignService.js` |
| 40 | `data/monitorItemService.js` | `dataGovernance/data/monitorItemService.js` |
| 41 | `data/monitorRuleService.js` | `dataGovernance/data/monitorRuleService.js` |
| 42 | `data/monitorScopeService.js` | `dataGovernance/data/monitorScopeService.js` |
| 43 | `data/monitorService.js` | `dataGovernance/data/monitorService.js` |
| 44 | `data/nl2sqlService.js` | `dataGovernance/data/nl2sqlService.js` |
| 45 | `data/notificationService.js` | `dataGovernance/data/notificationService.js` |
| 46 | `data/pageGuides.js` | `dataGovernance/data/pageGuides.js` |
| 47 | `data/permService.js` | `dataGovernance/data/permService.js` |
| 48 | `data/profileMetricService.js` | `dataGovernance/data/profileMetricService.js` |
| 49 | `data/qualityAlertService.js` | `dataGovernance/data/qualityAlertService.js` |
| 50 | `data/qualityFixService.js` | `dataGovernance/data/qualityFixService.js` |
| 51 | `data/qualityService.js` | `dataGovernance/data/qualityService.js` |
| 52 | `data/qualityTaskService.js` | `dataGovernance/data/qualityTaskService.js` |
| 53 | `data/queryHistoryService.js` | `dataGovernance/data/queryHistoryService.js` |
| 54 | `data/referenceDataService.js` | `dataGovernance/data/referenceDataService.js` |
| 55 | `data/referenceMappingService.js` | `dataGovernance/data/referenceMappingService.js` |
| 56 | `data/referenceStatsService.js` | `dataGovernance/data/referenceStatsService.js` |
| 57 | `data/relationService.js` | `dataGovernance/data/relationService.js` |
| 58 | `data/samplingService.js` | `dataGovernance/data/samplingService.js` |
| 59 | `data/schemaService.js` | `dataGovernance/data/schemaService.js` |
| 60 | `data/securityOverviewService.js` | `dataGovernance/data/securityOverviewService.js` |
| 61 | `data/securityService.js` | `dataGovernance/data/securityService.js` |
| 62 | `data/standardService.js` | `dataGovernance/data/standardService.js` |
| 63 | `data/standardTypes.js` | `dataGovernance/data/standardTypes.js` |
| 64 | `data/subscriptionService.js` | `dataGovernance/data/subscriptionService.js` |
| 65 | `data/systemSettingsService.js` | `dataGovernance/data/systemSettingsService.js` |
| 66 | `data/tableMetaService.js` | `dataGovernance/data/tableMetaService.js` |
| 67 | `data/usageStatsService.js` | `dataGovernance/data/usageStatsService.js` |
| 68 | `data/warehouseLineageService.js` | `dataGovernance/data/warehouseLineageService.js` |
| 69 | `data/warehouseService.js` | `dataGovernance/data/warehouseService.js` |
| 70 | `config/menuConfig.js` | `dataGovernance/config/menuConfig.js` |
| 71 | `store/tabStore.js` | `dataGovernance/store/tabStore.js` |
| 72 | `services/documentService.js` | `dataGovernance/services/documentService.js` |
| 73 | `shims/xe-utils-ctor.js` | `dataGovernance/shims/xe-utils-ctor.js` |
| 74 | `types/api-contract.d.ts` | `dataGovernance/types/api-contract.d.ts` |
| 75 | `types/data-governance.d.ts` | `dataGovernance/types/dataGovernance.d.ts` |
| 76 | `mock/config.js` | `dataGovernance/mock/config.js` |
| 77 | `mock/data-raw.js` | `dataGovernance/mock/data-raw.js` |
| 78 | `mock/data.js` | `dataGovernance/mock/data.js` |
| 79 | `mock/fieldAnchorMockData.js` | `dataGovernance/mock/fieldAnchorMockData.js` |
| 80 | `mock/index.js` | `dataGovernance/mock/index.js` |
| 81 | `mock/mdmMockData.js` | `dataGovernance/mock/mdmMockData.js` |
| 82 | `styles/common.less` | `dataGovernance/styles/common.less` |
| 83 | `styles/layout.less` | `dataGovernance/styles/layout.less` |
| 84 | `styles/variables.less` | `dataGovernance/styles/variables.less` |

## 2. 目录计数（实测，脚本产出）

| 子目录 | 文件数 |
|---|---|
| `utils/` | 12 |
| `data/` | 57 |
| `config/` | 1 |
| `store/` | 1 |
| `services/` | 1 |
| `shims/` | 1 |
| `types/` | 2 |
| `mock/` | 6 |
| `styles/` | 3 |
| **合计** | **84** |

## 3. 排除项及排除理由

| 排除项 | 理由 |
|---|---|
| `App.vue` | 启动根组件，由 avic 接管，不迁移（V1 §7-5） |
| `App.vue.js` | .vue 伴生 codegen 产物，零引用，不迁移（V1 §9） |
| `main.js` | 启动入口，由 avic 接管，不迁移（V1 §7-5） |
| `router/index.js` | 自建路由，弃用，不迁移（V1 §7-5） |
| `components/**` | 共享组件，属另一位工程师范围，本脚本不落位 |
| `views/**` | 功能页（187 .vue + 180 .vue.js + 1 .bak-embed），属另一位工程师范围 |
| `views/DbMonitorIndex.vue.bak-embed` | 备份文件，不迁移 |
| `**/*.vue.js` | 所有 codegen 惰性伴生文件，全仓零引用，不迁移（V1 §9） |

## 4. 必做改造落实情况（逐条）

| 改造点 | 位置 | 落实 |
|---|---|---|
| 别名重写 `@/` → `@projectPages/avicit/form/dataGovernance/` | 本范围内全部 `.js/.ts` | 已改（脚本全局替换，含注释内提及） |
| R-1 baseURL 保持 `/api/form` | `utils/request.js` | 已保持（脚本断言） |
| X-User-Id 来源优先 avic 用户信息 | `utils/request.js` | 已改：`resolveUserId()`（`$sdk.getUserInfo()` → 回退 `localStorage.userId`） |
| querystring 去除 | `data/modelDesignService.js`、`data/warehouseLineageService.js` | 已改：删除未使用的 `import qs from 'querystring'`（0 新增依赖） |
| 样式 scope 化 | `styles/common.less`、`styles/layout.less` | 已改：`.dg-scope{}` 包裹、`html/body/#app/:root` 裸顶层选择器改写 |
| `variables.less` 原样迁 | `styles/variables.less` | 已迁（纯变量） |
| `USE_MOCK_DATA=false` | `mock/config.js` | 已保持 false |
| 不新建 pinia | `store/tabStore.js` | 无需改动（实际基于 `Vue.observable`，非 pinia，天然无多实例问题） |
| localStorage 平台前缀 | `utils/auth.js` | 源码已用 `dg_` 前缀（`dg_token`/`dg_token_expires_at`），已满足隔离意图 |

## 5. 交接项（Handover / 遗留风险）

| 编号 | 现象 | 影响面 | 推荐处置 | 责任方 | 状态 |
|---|---|---|---|---|---|
| H-⑥ | `styles/common.less` 依规格整体 `.dg-scope{}` scope 化后，原作用于 body 挂载的 antd 1.x 弹层样式（`a-modal`/`a-drawer`/`a-message`/`a-notification`，挂到 `document.body`，位于 `.dg-scope` 之外）不再命中 | DG 平台内弹层/抽屉/消息的品牌外观回退为 antd 默认 | 首轮联调**先接受 antd 默认样式**，不放开全局样式；若最终确需品牌弹层外观，在弹层调用点用 `getContainer` 把弹层挂进 `.dg-scope`；**切勿**把 `common.less` 弹层规则抽成全局导入（会把 DG 样式泄漏进宿主平台，代价更大） | 壳/视图工程师（T03） | 待评估 |
| H-⑦ | `utils/request.js` 在模块求值时会**无条件**安装全局 `Vue.config.errorHandler`/`warnHandler`（`[OracleTrac *]` 前缀），与宿主平台 handler 抢位 | avic 全局 Vue 错误/告警处理可能被顶替 | **已修复**：改为仅当 `Vue.config.errorHandler`/`Vue.config.warnHandler` 为空时才安装，让位给宿主 handler（`import Vue` 已上移至顶部） | T03-A（本层） | 已修复 |

