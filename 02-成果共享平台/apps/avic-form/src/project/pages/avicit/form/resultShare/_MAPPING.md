# resultShare 前端迁移 · 源↔目标落位映射清单（T03-C）

> 源（只读）：`E:\CPS_FORM\前端\result-share-web\src`
> 目标：`apps/avic-form/src/project/pages/avicit/form/resultShare`

> 生成时间：2026-09-25T02:59:13

## 1. 迁移文件（37）

| # | 源（src/…） | 目标（resultShare/…） | 处置 |
|---|---|---|---|
| 1 | `components/AttachmentPreviewDrawer.vue` | `components/AttachmentPreviewDrawer.vue` | 原样复制 |
| 2 | `components/AttachmentSlot.vue` | `components/AttachmentSlot.vue` | 原样复制 |
| 3 | `components/CategoryTree.vue` | `components/CategoryTree.vue` | 原样复制 |
| 4 | `components/DynamicFieldControl.vue` | `components/DynamicFieldControl.vue` | 原样复制 |
| 5 | `components/DynamicFormDrawer.vue` | `components/DynamicFormDrawer.vue` | 原样复制 |
| 6 | `components/DynamicListTable.vue` | `components/DynamicListTable.vue` | 原样复制 |
| 7 | `components/FieldConfigDrawer.vue` | `components/FieldConfigDrawer.vue` | 原样复制 |
| 8 | `components/FilterBar.vue` | `components/FilterBar.vue` | 原样复制 |
| 9 | `components/SvgIcon.vue` | `components/SvgIcon.vue` | 原样复制（改造点14：SvgIcon 局部注册由壳承担） |
| 10 | `config/aggregateFields.js` | `config/aggregateFields.js` | 原样复制 |
| 11 | `config/menuConfig.js` | `config/menuConfig.js` | 原样复制 |
| 12 | `data/resultAttachmentService.js` | `data/resultAttachmentService.js` | 原样复制 |
| 13 | `data/resultCategoryService.js` | `data/resultCategoryService.js` | 原样复制 |
| 14 | `data/resultDictService.js` | `data/resultDictService.js` | 原样复制 |
| 15 | `data/resultFieldDefService.js` | `data/resultFieldDefService.js` | 原样复制 |
| 16 | `data/resultRecordService.js` | `data/resultRecordService.js` | 原样复制 |
| 17 | `mock/config.js` | `mock/config.js` | 原样复制 |
| 18 | `store/categoryStore.js` | `store/categoryStore.js` | 原样复制 |
| 19 | `store/tabStore.js` | `store/tabStore.js` | 原样复制 |
| 20 | `styles/variables.less` | `styles/variables.less` | 原样复制 |
| 21 | `utils/cacheUtils.js` | `utils/cacheUtils.js` | 原样复制 |
| 22 | `utils/fieldType.js` | `utils/fieldType.js` | 原样复制 |
| 23 | `utils/pageResult.js` | `utils/pageResult.js` | 原样复制 |
| 24 | `utils/vue2-compat.js` | `utils/vue2-compat.js` | 原样复制 |
| 25 | `views/ResultAdminListView.vue` | `views/ResultAdminListView.vue` | 原样复制 |
| 26 | `views/ResultCategoryView.vue` | `views/ResultCategoryView.vue` | 原样复制 |
| 27 | `views/ResultDetailView.vue` | `views/ResultDetailView.vue` | 原样复制 |
| 28 | `views/ResultDictView.vue` | `views/ResultDictView.vue` | 原样复制 |
| 29 | `views/ResultFieldConfigView.vue` | `views/ResultFieldConfigView.vue` | 原样复制 |
| 30 | `views/ResultHomeView.vue` | `views/ResultHomeView.vue` | 原样复制 |
| 31 | `views/ResultListView.vue` | `views/ResultListView.vue` | 原样复制 |
| 32 | `views/ResultLogView.vue` | `views/ResultLogView.vue` | 原样复制 |
| 33 | `utils/request.js` | `utils/request.js` | ★改造：别名重写（`@` 前缀 mock/config）+ baseURL 保持 `/api/form`（R-1）+ 保留 `X-User-Id`/`X-Platform` |
| 34 | `utils/platformContext.js` | `utils/platformContext.js` | ★改造：localStorage 键 `rs-platform` → `rs:platform`（改造点12） |
| 35 | `styles/common.less` | `styles/common.less` | ★改造：整体被 `.rs-scope{}` 包裹（改造点9） |
| 36 | `styles/layout.less` | `styles/layout.less` | ★改造：整体被 `.rs-scope{}` 包裹；根选择器改 `&.result-share-index`；删去注释中的 iframe 嵌套判定措辞（改造点9） |
| 37 | `views/ResultIndex.vue` | `index/ResultIndex.vue` | ★改造：壳（恒 embed / $route 监听 / path→menu 反解 / rs-scope 类 / 局部注册 SvgIcon / 最先 import vue2-compat / 新增 style 引入 common+layout / 8 处同级视图引用 `./ResultXxx.vue` → `../views/ResultXxx.vue`） |

**合计：37 个文件**（一致：40 源文件 − 3 排除 = 37）。

## 2. 排除项及理由（3）

| 源（src/…） | 处置 | 理由 |
|---|---|---|
| `App.vue` | 不迁移 | 由 avic 主工程 App.vue 接管渲染，子系统入口废弃（V1 §7 改造点5） |
| `main.js` | 不迁移 | 由 avic main.js 接管 Vue/antd/pinia 初始化（V1 §7 改造点5/8） |
| `router/index.js` | 不迁移 | 弃用自建路由，改由 avic dynamicRoute 命中壳（V1 §7 改造点5；含内网子路径 base 计算与硬编码路径残留） |

## 3. 其它说明

- 本目录下新增 `_MAPPING.md` 为**元数据文件**（非迁移源文件），故目录文件总数 = 37（迁移）+ 1（元数据）= 38。
- 未迁移 `.vue.js` 伴生文件：RS 源工程无此类文件（实测 0）。
- 未新增/修改任何 avic-form 架构文件；未新增任何第三方依赖。
- `views/ResultIndex.vue` 在源工程中同时存在于 `views/`；迁移后仅保留于 `index/ResultIndex.vue`（移动），`views/` 下只剩 8 个 `.vue`。
- ★P0 修正（任务 #19）：壳由 `views/` 移至 `index/` 后，8 处 `import('./ResultXxx.vue')` 同级相对引用失效，已改为 `import('../views/ResultXxx.vue')`（壳内相对引用解析率 = 100%）。
