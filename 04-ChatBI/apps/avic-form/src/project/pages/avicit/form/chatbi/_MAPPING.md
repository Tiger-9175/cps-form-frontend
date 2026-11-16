# ChatBI（智能问数）迁移台账

> 源工程：`E:\ChatBi`　目标：`avic-form` + `cps-form`
> 方案：`E:\CPS_FORM\整体迁移方案\38-ChatBI子平台并入方案.md`（v1.1，2026-11-05 决策已锁定）
> 规则：只迁「主链路 + 6 个管理页」；NL2SQL / AI 建模 / 数据源 / 语义关系不迁。

## 一、前端文件对照

| 源（`chatbi-frontend/src`） | 目标（本目录下） | 动作 |
|---|---|---|
| `components/ChatView.vue` | `components/ChatView.vue` | 删身份弹窗；`navigate` 事件 |
| `components/UserMessage.vue` | `components/UserMessage.vue` | 原样 |
| `components/AssistantMessage.vue` | `components/AssistantMessage.vue` | 原样 |
| `components/ChartView.vue` | `components/ChartView.vue` | 原样 |
| `components/MetricAdmin.vue` | `components/MetricAdmin.vue` | 接口改 `data/chatbiMetricService.js` |
| `components/SuggestionAdmin.vue` | `components/SuggestionAdmin.vue` | 接口改 |
| `components/RelationAdmin.vue` | — | 不迁 |
| `components/SchemaPanel.vue` | — | 不迁（无引用） |
| `views/portal/ChatPage.vue` | `views/ChatPage.vue` | 薄壳 |
| `views/portal/BoardPage.vue` | `views/BoardPage.vue` | `router-link` → `navigate` |
| `views/admin/OverviewPage.vue` | `views/OverviewPage.vue` | 去 `$router.push`；治理卡片改语义资产 |
| `views/admin/AuditPage.vue` | `views/AuditPage.vue` | 分页信封 |
| `views/admin/MetricPage.vue` | `views/MetricPage.vue` | 薄壳 |
| `views/admin/SuggestionPage.vue` | `views/SuggestionPage.vue` | 薄壳 |
| `views/admin/BoardAdminPage.vue` | — | **已删除**（运营管理不再提供「看板管理」，仅保留业务端「我的看板」） |
| `views/admin/SettingPage.vue` | `views/SettingPage.vue` | 去 LLM 字段 |
| `views/admin/TableGovernPage.vue` | — | 不迁 |
| `views/admin/DatasourcePage.vue` | — | 不迁 |
| `views/admin/RelationPage.vue` | — | 不迁 |
| `layouts/*` | — | 由壳替代 |
| `router/index.js`、`main.js`、`App.vue` | — | 宿主接管，不迁 |
| `api/chat.js` | `data/chatbiChatService.js` + `utils/sse.js` | 拆分 |
| `api/admin.js` | `data/chatbiAdminService.js` | fetch → request.js |
| `api/board.js` | `data/chatbiBoardService.js` | fetch → request.js |
| `api/modeling.js` | `data/chatbiMetaService.js` | 仅留指标/预设问法 |
| `stores/chat.js` | `store/chat.js` | store id 与 storage key 加前缀；扩展为多会话（历史侧栏） |
| `styles/global.css` | `styles/variables.less` + `styles/common.less` | 全部 scope 到 `.cb-scope` |

新增文件：`index/ChatBiIndex.vue`、`config/menuConfig.js`、`utils/{request,userContext,sse}.js`、`mock/config.js`；
对话界面参考智能体市场单智能体对话新增 `components/{ConversationSidebar,ChatMessage,ChatComposer}.vue`（左侧历史会话 + 消息行 + 输入区）。

## 二、后端文件对照

| 源（`chatbi-backend/src/main/java/com/chatbi`） | 目标（`avicit.form.chatbi`） |
|---|---|
| `controller/ChatController` | `rest/ChatBiChatController` |
| `controller/BoardController` | `rest/ChatBiBoardController` |
| `controller/AuditController` | `rest/ChatBiAuditController` |
| `controller/OverviewController` | `rest/ChatBiOverviewController` |
| `controller/SettingController` | `rest/ChatBiSettingController` |
| `controller/SemanticController` | `rest/ChatBiMetricController` + `rest/ChatBiSuggestionController` |
| `controller/SchemaController` | 合并进 `ChatBiChatController#/summary` |
| `controller/MockMetricController` | `rest/ChatBiMetricDataController`（DB-backed 正式指标数据服务，已替代 mock） |
| `controller/ModelingController`、`DatasourceController` | 不迁 |
| `service/ChatService` | `service/ChatBiChatService` |
| `service/SemanticRouter` | `service/ChatBiSemanticRouter` |
| `service/ApiExecutor` | `service/ChatBiApiExecutor` |
| `service/ResultAnalyzer` | `service/ChatBiResultAnalyzer` |
| `service/ChartAdvisor` | `service/ChatBiChartAdvisor` |
| `service/SchemaService` | `service/ChatBiSemanticCacheService`（只加载指标/API/预设问法） |
| `service/SemanticAdminService` | `service/ChatBiMetricService` + `ChatBiSuggestionService` |
| `service/BoardService` | `service/ChatBiBoardService`（owner 隔离） |
| `service/AuditService` | `service/ChatBiAuditService` |
| `service/SettingService` | `service/ChatBiSettingService`（含大模型参数，Key 加密） |
| `service/ModelingService`、`DatasourceService`、`SqlExecutor` | 不迁 |
| `llm/*`、`security/SqlGuard` | 原 LLM/NL2SQL 不迁；新增 `ChatBiLlmClient`、`ChatBiLlmRouter`、`ChatBiTableAnalyzer`（只做指标兜底/宽表计划） |
| `mapper/*`（注解） | `dao/*Dao.java` + 同包 `*.xml` |
| `model/*` | `entity/*` + `dto/*` |

## 二（补）、P0 服务端会话（2026-11-06）

| 文件 | 说明 |
|---|---|
| `V1.0_005_chatbi_conversation.sql` | `CHATBI_CONVERSATION` / `CHATBI_MESSAGE` / `CHATBI_FEEDBACK` + 序列/索引 |
| `service/ChatBiConversationService` | 会话 ensure/create/list/rename/delete/clear、消息落库、反馈 |
| `rest/ChatBiConversationController` | `/api/form/chatbi-conversation/*` |
| `dao/ChatBiConversationDao` + XML | 按 USER_ID 查会话（含消息数） |
| `dao/ChatBiMessageDao` + XML | 消息读写（`SEQ_CHATBI_MESSAGE`、结果 JSON 快照） |
| `dao/ChatBiFeedbackDao` + XML | 回答反馈（消息+用户幂等） |
| `data/chatbiConversationService.js` | 前端会话/消息/反馈接口 |

`ChatBiAskResult` 新增 `messageId/conversationId/apiEndpoint/dataAsOf/dataOwner/analysisScope/planNote`，结果卡片据此展示“来源/取数时间/口径/分析计划”。

## 三、接口前缀

`/api/form/chatbi-chat`、`-conversation`、`-board`、`-metric`、`-metric-data`、`-suggestion`、`-audit`、`-overview`、`-setting`。`-mock` 已删除；指标数据统一走 `-metric-data`（DB-backed）。

P0/P1/P2 新增子路径：

| 前缀 | 子路径 | 用途 |
|---|---|---|
| `chatbi-chat` | `/ask`、`/ask/stream`、`/cancel`、`/summarize`、`/clear` | 问答/流式/停止/结论摘要/清上下文 |
| `chatbi-conversation` | `/list`、`/{id}/messages`、`/{id}/messages/{messageId}`、`/feedback` | 会话/消息/回退/反馈 |
| `chatbi-metric` | `/test` | 指标接口探活 |
| `chatbi-metric` | `/versions`、`/versions/{id}/approve`、`/reject`、`/rollback` | 指标版本/审批 |
| `chatbi-llm-usage` | `/stats?days=&limit=` | LLM token/成本统计 |
| `chatbi-alert` | `/list`、`/events`、`POST /`、`DELETE /{id}` | 阈值告警规则/事件 |
| `chatbi-audit` | `/page?userId=&deptId=&startTime=&endTime=` | 审计多维筛选 |

## 四、排除清单

- NL2SQL：`Nl2SqlService` / `LlmNl2SqlService` / `DemoNl2SqlService` / `SqlGuard` / `SqlExecutor` / `Nl2SqlConfig` / `OpenAiClient`。
- AI 建模：`ModelingController` / `ModelingService` / `ModelingMapper` / `SemDraft` / `TableMeta` / `ColumnMeta` / `TableRelation`。
- 数据源：`DatasourceController` / `DatasourceService` / `DatasourceMapper` / `DatasourceMeta` / `CHATBI_DATASOURCE`。
- 语义关系：`RelationAdmin.vue` / `RelationPage.vue` / `CHATBI_SEM_RELATION`。
- 演示表：`PROD_*` 三张。

## 五、实施状态（2026-11-05）

- 前端 8 个页面 + 6 个组件 + 4 个 data 服务 + 4 个 utils + 1 个壳，均已落位；23 个模块经 dev server 编译全部 200。
- 后端 `avicit.form.chatbi` 已编译打包，容器启动成功；问数（同步/SSE）、二次分析、同环比、看板隔离、审计、模拟指标接口均已实测通过。
- 数据库脚本已在本地 Oracle 执行：7 表 / 4 序列 / 3 指标 / 1 API / 4 预设问法 / 菜单 1+2+8。
- 待办：前端视觉回归、真实指标平台接入、正式交付包与压测。详见 `整体迁移方案/38-ChatBI子平台并入方案.md` §11。
