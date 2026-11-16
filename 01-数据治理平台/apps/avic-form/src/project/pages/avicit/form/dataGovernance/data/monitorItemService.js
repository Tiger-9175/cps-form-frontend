import request from '@projectPages/avicit/form/dataGovernance/utils/request'

// ===== 监控条目（P1-1 ~ P1-3 新增，对齐后端 MonitorItemController） =====
// 监控条目是「检查任务」的唯一范围来源，实现"检查严格按监控配置执行"。
// 依据来源两类：STANDARD_FIELD（绑定标准条目的字段）/ ORPHAN_TABLE（孤立表）

/** 标准驱动清单：绑定了标准条目的字段 */
export function listStandardFields() {
  return request.get('/monitor-item/standard-fields')
}

/** 孤表清单：无关系配置 ∪ 无真实外键 */
export function listOrphanTables() {
  return request.get('/monitor-item/orphan-tables')
}

/**
 * 依据清单生成监控条目（幂等：已存在跳过）
 * @param {Object} body { sourceType: 'STANDARD_FIELD'|'ORPHAN_TABLE'|空, reset: Boolean }
 */
export function generateItems(body) {
  return request.post('/monitor-item/generate', body || {})
}

/** 分页查询监控条目 */
export function pageItems(params) {
  return request.get('/monitor-item/page', params)
}

/** 条目概览（按来源分组的条目数与启用数） */
export function getItemSummary() {
  return request.get('/monitor-item/summary')
}

/** 检查范围预览（P1-5）：启用条目覆盖的表数与样例，口径与检查引擎一致 */
export function getScopePreview() {
  return request.get('/monitor-item/scope-preview')
}

/** 启用/停用条目 */
export function updateItemStatus(id, status) {
  return request.put(`/monitor-item/${id}/status?status=${encodeURIComponent(status)}`)
}

/** 删除条目 */
export function deleteItem(id) {
  return request.delete(`/monitor-item/${id}`)
}

export default {
  listStandardFields,
  listOrphanTables,
  generateItems,
  pageItems,
  getItemSummary,
  getScopePreview,
  updateItemStatus,
  deleteItem
}
