import request from '@projectPages/avicit/form/dataGovernance/utils/request'

// ===== 整改闭环（P2 新增，对齐后端 QualityFixController /api/form/quality-fix） =====
// 承载四级整改模式的落地能力：
//   L0 自动整改（autoTriage）→ L1 脚本待审（scripts）→ L2 工单派发（orders）
//   L3 仅告警（不在本模块，属告警订阅）
// 所有写操作均带 X-User-Id（request 拦截器统一注入），用于流转日志留痕。

// ===== 概览 =====

/** 整改闭环概览：脚本/工单的分状态统计与超期数 */
export function getFixOverview() {
  return request.get('/quality-fix/overview')
}

// ===== 责任人映射（派单兜底：库 owner → 部门/责任人） =====

/** 库责任映射清单 */
export function listOwnerDeptMaps(params) {
  return request.get('/quality-fix/owner-map', params)
}

/**
 * 保存库责任映射（部门/责任人/联系方式）
 * @param {Number} id 映射记录 ID
 * @param {Object} body { deptName, assignee, contact, enabled, remark }
 */
export function saveOwnerDeptMap(id, body) {
  return request.put(`/quality-fix/owner-map/${id}`, body)
}

// ===== L0 自动整改（仅治理平台自身字段，不触碰业务数据） =====

/** 自动定级：对 OPEN 问题族回填责任人并推进至已定级 */
export function autoTriage() {
  return request.post('/quality-fix/auto-triage')
}

// ===== L1 整改脚本 =====

/**
 * 按问题生成整改脚本
 * @param {Object} body { issueIds: [1,2,3] }
 */
export function generateScripts(body) {
  return request.post('/quality-fix/scripts/generate', body || {})
}

/**
 * 按问题族一键生成整改脚本（C2）
 * @param {Object} body { familyKey: 'ORPHAN_TABLE@CPS_MDS' }
 */
export function generateScriptsByFamily(body) {
  return request.post('/quality-fix/families/generate-scripts', body || {})
}

/**
 * 按问题族一键派发整改工单（C2）
 * @param {Object} body { familyKey: '...', dueDays: 15 }
 */
export function createOrdersByFamily(body) {
  return request.post('/quality-fix/families/create-orders', body || {})
}

/**
 * 脚本 Oracle 语法预校验（C3）
 * @param {Number} id 脚本 ID
 */
export function validateScript(id) {
  return request.post(`/quality-fix/scripts/${id}/validate`)
}

/** 分页查询整改脚本 */
export function pageScripts(params) {
  return request.get('/quality-fix/scripts/page', params)
}

/**
 * 审批脚本
 * @param {Number} id 脚本 ID
 * @param {Object} body { approved: Boolean, remark: String }
 */
export function approveScript(id, body) {
  return request.put(`/quality-fix/scripts/${id}/approve`, body)
}

/** 执行已审批脚本（后端仅允许 CREATE INDEX 白名单且无占位符） */
export function executeScript(id) {
  return request.post(`/quality-fix/scripts/${id}/execute`)
}

// ===== L2 整改工单 =====

/**
 * 派发整改工单
 * @param {Object} body { issueIds: [1,2,3], dueDays: 15 }
 */
export function createOrders(body) {
  return request.post('/quality-fix/orders', body || {})
}

/** 分页查询整改工单 */
export function pageOrders(params) {
  return request.get('/quality-fix/orders/page', params)
}

/**
 * 回填整改反馈（工单进入待复检）
 * @param {Number} id 工单 ID
 * @param {Object} body { feedback: String }
 */
export function feedbackOrder(id, body) {
  return request.put(`/quality-fix/orders/${id}/feedback`, body)
}

/** 复检工单（复用检查引擎判定问题是否仍存在） */
export function recheckOrder(id, body) {
  return request.post(`/quality-fix/orders/${id}/recheck`, body || {})
}

// ===== 整改时间线 =====

/** 查询问题的整改流转时间线 */
export function getIssueTimeline(issueId, params) {
  return request.get(`/quality-fix/issues/${issueId}/timeline`, params)
}

export default {
  getFixOverview,
  listOwnerDeptMaps,
  saveOwnerDeptMap,
  autoTriage,
  generateScripts,
  pageScripts,
  approveScript,
  executeScript,
  createOrders,
  // C2/C3 新增：问题族一键整改 + 脚本语法预校验（原先只有具名导出，此处补齐）
  generateScriptsByFamily,
  createOrdersByFamily,
  validateScript,
  pageOrders,
  feedbackOrder,
  recheckOrder,
  getIssueTimeline
}
