# cps-form-frontend

CPS-FORM 平台群的**前端代码镜像仓库**：按平台拆分目录，源码抽取自宿主前端工程 `cps-vue-group/apps/avic-form`，
路径与宿主保持一致，可直接落回对应位置使用。

> 配套后端仓库：[cps-form-backend](https://github.com/Tiger-9175/cps-form-backend)

## 六个平台

| 目录 | 平台 | 宿主路径 | 文件数 |
|---|---|---|---|
| `01-数据治理平台/` | 数据治理（元数据、建模、标准、质量、血缘、资产目录、主数据 MDM、调度） | `apps/avic-form/src/project/pages/avicit/form/dataGovernance/` | 304 |
| `02-成果共享平台/` | 成果共享（成果查询、种类/字段配置、驾驶舱、数据同步、开放接口） | `.../form/resultShare/` | 45 |
| `03-智能体市场/` | 智能体中心（市场、我的智能体、平台内对话、用量看板） | `.../form/agentMarket/` | 18 |
| `04-ChatBI/` | 智能问数·旧版（自然语言问数、看板、指标字典、Bad Case、金句回归） | `.../form/chatbi/` | 50 |
| `05-智能问数Next/` | 智能问数 Next（语义层、受控 NL2SQL、版本审批、SQL 诊断） | `.../form/chatbi-next/` | 6 |
| `06-数据标注平台/` | 数据标注（任务广场、标注工作台、质检、结算、运营看板） | `.../form/annotation/` | 26 |

## 目录结构

```text
<平台>/
└── apps/avic-form/src/project/pages/avicit/form/<模块>/
    ├── index/        模块入口与模块内路由
    ├── views/        页面
    ├── components/   组件（标注器、图表、弹窗等）
    ├── data/         接口封装（axios）
    ├── config/       menuConfig.js（模块内菜单）
    ├── utils/        请求、SSE、格式化等
    ├── mock/         本地模拟数据（部分平台）
    └── styles/       模块样式
```

各平台目录内部保留原始相对路径，**直接复制回宿主工程对应位置**即可。

## 技术栈

- Vue 2.x + Ant Design Vue 1.x，按宿主框架的按需加载方式注册
- axios 统一封装（`utils/request.js`），SSE 流式（智能体对话、旧版问数）
- 微前端（wujie）运行，弹层统一挂载策略见各模块 `getPopupContainer`

## 说明

- 仅含各平台**页面与接口封装**，不含 monorepo 脚手架（`packages/`、`vite_config/`、`package.json`）与宿主框架，
  **不能独立运行**，需在完整 `cps-vue-group` 工程中使用。
- 菜单入口在平台 `config/menuConfig.js`；门户一级/二级菜单由后端与数据库脚本（`CPS5ALL.APP_MENU`）提供。
- 智能问数 Next 的页面为 `chatbi-next`，后端接口前缀 `/api/chatbi-next`（随主应用 :11004，无需独立端口）。

## 更新方式

改动仍在宿主工程 `cps-vue-group` 中提交，随后按相同路径镜像同步到本仓库对应平台目录（删除的文件同步删除）。
