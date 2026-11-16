/**
 * vxe-table@3.0.0 Webpack bundle 中 require("xe-utils/ctor") 仅获得裸类（无 browse 等方法）
 * Vite 的 AMD→ESM 转换后 browse 丢失，导致 ctor_amd_xe_utils_default.a.browse 报错
 * 此 shim 将 /ctor 子路径重定向到完整 xe-utils 包
 */
const XEUtils = require('xe-utils')
module.exports = XEUtils
