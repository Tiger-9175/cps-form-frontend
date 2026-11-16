/**
 * 数据源开关（与数据治理前端同构）
 *
 * 生产 / 联调环境必须为 false —— 为 true 时 request.js 会静默 reject 所有请求。
 */

const USE_MOCK_DATA = false

export { USE_MOCK_DATA }
