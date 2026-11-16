/**
 * 航枢（HangShu）- 数据源配置
 * 
 * 控制全局数据来源：静态演示数据 / 生产后端API
 * 
 * 切换方式：
 *   - 开发/演示环境：USE_MOCK_DATA = true   （使用 src/mock/data.js 静态数据）
 *   - 内网部署环境：USE_MOCK_DATA = false  （使用 src/data/*.js 真实API）
 * 
 * 内网部署时只需将此处改为 false 即可一键切换全站数据源，
 * 无需修改任何页面代码。
 */

const USE_MOCK_DATA = false

export { USE_MOCK_DATA }
