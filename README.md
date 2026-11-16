# cps-form-frontend

CPS-FORM 四平台**前端代码**（按平台分目录），由宿主前端工程 `cps-vue-group` 的 `apps/avic-form` 按平台抽取而成。

## 目录

| 目录 | 平台 | 页面路径 |
|---|---|---|
| `01-数据治理平台/` | 数据治理平台 | `apps/avic-form/src/project/pages/avicit/form/dataGovernance/` |
| `02-成果共享平台/` | 成果共享平台 | `apps/avic-form/src/project/pages/avicit/form/resultShare/` |
| `03-智能体市场/` | 智能体市场 | `apps/avic-form/src/project/pages/avicit/form/agentMarket/` |
| `04-ChatBI/` | ChatBI 智能问数平台 | `apps/avic-form/src/project/pages/avicit/form/chatbi/` |

各平台目录内部保留原始相对路径，可直接复制回宿主工程对应位置。

## 说明

- 仅含四平台页面与接口封装（`views/`、`components/`、`data/`、`config/`），**不含** monorepo 脚手架（`packages/`、`vite_config/`、`package.json` 等）与宿主框架，因此不能独立运行，需在完整 `cps-vue-group` 工程中使用。
- 菜单入口在平台 `config/menuConfig.js` 中维护，门户菜单数据由后端与数据库脚本提供。

## 更新方式

改动仍在宿主工程 `cps-vue-group` 中提交，随后按相同路径同步到本仓库对应平台目录。
