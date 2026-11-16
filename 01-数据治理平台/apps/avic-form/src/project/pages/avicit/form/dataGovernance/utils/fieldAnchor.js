/**
 * 统一字段锚点工具
 *
 * 核心职责：定义物理字段的唯一身份锚点约定，供术语映射 / 数据元映射 / 参考数据 / 下游治理规则
 * 共用同一套字段身份键，避免各模块重复维护字段信息。
 *
 * 约定：
 *   - anchorKey     = `${tableName}.${columnName}`（逻辑唯一键，跨表空间全局唯一）
 *   - qualifiedKey  = `${tablespace}::${tableName}.${columnName}`（含表空间的物理唯一键）
 *
 * @since 2026-08-13
 */

/**
 * 生成字段锚点键（逻辑唯一）
 * @param {string} tableName - 表名
 * @param {string} columnName - 字段名（columnName / fieldName 语义统一为 columnName）
 * @returns {string} 形如 `CUSTOMER_INFO.customer_name`
 */
export function buildAnchorKey(tableName, columnName) {
  return (tableName || '') + '.' + (columnName || '')
}

/**
 * 生成含表空间的限定锚点键（物理唯一）
 * @param {string} tablespace - 表空间名
 * @param {string} tableName - 表名
 * @param {string} columnName - 字段名
 * @returns {string} 形如 `CORE_DATA::CUSTOMER_INFO.customer_name`
 */
export function buildQualifiedKey(tablespace, tableName, columnName) {
  return (tablespace || '') + '::' + buildAnchorKey(tableName, columnName)
}

/**
 * 解析锚点键
 * @param {string} anchorKey - 形如 `CUSTOMER_INFO.customer_name`
 * @returns {{ tableName: string, columnName: string }}
 */
export function parseAnchorKey(anchorKey) {
  var str = anchorKey || ''
  var idx = str.indexOf('.')
  if (idx < 0) {
    return { tableName: str, columnName: '' }
  }
  return {
    tableName: str.substring(0, idx),
    columnName: str.substring(idx + 1)
  }
}

export default {
  buildAnchorKey,
  buildQualifiedKey,
  parseAnchorKey
}
