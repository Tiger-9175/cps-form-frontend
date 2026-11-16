import request from '@projectPages/avicit/form/dataGovernance/utils/request'

// ===== 质量门禁规则（已有功能） =====
export function getWarehouseRules() { return request.get('/quality/rules') }
export function saveWarehouseRule(data) { return request.post('/quality/rules', data) }
export function updateWarehouseRule(id, data) { return request.put(`/quality/rules/${id}`, data) }
export function deleteWarehouseRule(id) { return request.delete(`/quality/rules/${id}`) }

// ===== 检查规则面板（CheckRulesPanel，V3.1 补全：与门禁规则同一后端资源） =====
// 注意：getRules 需解包为数组（CheckRulesPanel/IssuesView 直接赋给 ruleList 数组），
// 而 getWarehouseRules 返回 ApiResponse 对象（驾驶舱读取 res.data），两者契约不同。
export function getRules() {
  return getWarehouseRules().then(res => (res && res.data) || [])
}
export function addRule(data) { return saveWarehouseRule(data) }
export function updateRule(id, data) { return updateWarehouseRule(id, data) }
export function deleteRule(id) { return deleteWarehouseRule(id) }
// 启停切换：后端有独立 toggle 端点（QualityRuleUpdateRequest.ruleName 为 @NotNull，不能复用 update）
export function toggleRule(id, body) { return request.put(`/quality/rules/${id}/toggle`, body) }
// 【S1】配置一致性校验：返回两个差集（条目声明了没规则 / 规则启用但无声明），驱动健康度提示条
export function getRulesConsistency() { return request.get('/quality/rules/consistency') }

// ===== 数据画像 =====
export function getProfilingTasks(params) { return request.get('/profiling-task/page', params) }
export function getAllProfilingTasks() { return request.get('/profiling-task/list') }
export function getProfilingTaskById(id) { return request.get(`/profiling-task/${id}`) }
export function createProfilingTask(data) { return request.post('/profiling-task', data) }
export function deleteProfilingTask(id) { return request.delete(`/profiling-task/${id}`) }
// P1 建设（2026-08-31）：真实画像分析（后端执行列级统计，返回 {task, columns}）
// 注意：request.get(url, params, config)，params 必须平铺，不能嵌套在 {params:{}} 里
export function runProfiling(tableName, tablespace) {
  return request.get('/profiling-task/run', { tableName, tablespace }, { timeout: 60000 })
}

export function getProfilingColumnResults(taskId) { return request.get('/profiling-column-result/list', { taskId }) }

// ===== 质量驾驶舱（P1 建设 2026-08-31：补齐后端已有接口的封装） =====
export function getStats() { return request.get('/quality/issues/stats') }
export function getCheckTasks(params) { return request.get('/quality/issues/check-tasks', params) }

// ===== 问题族与状态机（P0-7 / P0-8 新增，对齐后端 QualityIssueController） =====
// 问题族：按"问题类型@所属库"聚合，把万级明细收敛为个位数族，供问题族视图使用
export function getIssueFamilies() { return request.get('/quality/issues/families') }
// 重算问题族归属（刷新 ISSUE_GROUP_ID / AFFECTED_COUNT / FIX_MODE），建议每次检查后调用
export function refreshIssueFamilies() { return request.post('/quality/issues/refresh-families') }
// 状态机定义（含状态中文名与流转表），供前端渲染状态选择器，避免前后端字典不一致
export function getStatusMachine() { return request.get('/quality/issues/status-machine') }
// 数据质量分（拍板定案：按问题族加权扣分；返回总分/等级/各族扣分明细，含 algorithm 说明）
export function getQualityScore() { return request.get('/quality/issues/score') }
// 运营指标（B3）：质量维度覆盖 / 整改自动化占比 / 检查任务成功率
export function getOperationMetrics() { return request.get('/quality/issues/operation-metrics') }

// ===== 质量问题列表 / 状态变更（V3.1 补全，对齐后端 QualityIssueController） =====
export function getIssuesPage(params) { return request.get('/quality/issues', params) }
// 通用状态变更：status=OPEN|FIXED|IGNORED
export function resolveIssue(id, body) {
  const status = (body && body.status) || 'FIXED'
  return request.put(`/quality/issues/status/${id}?status=${encodeURIComponent(status)}`)
}
// 批量状态变更：{ ids: [], status: 'FIXED' }
export function batchResolve(body) { return request.post('/quality/issues/batch-status', body) }
// 验证问题修复
export function verifyFix(id) { return request.post(`/quality/issues/verify-fix/${id}`) }
// 执行质量检查：前端传 ruleConfig，后端 DTO 字段为 ruleTypes，这里做兼容映射
// V3.1 异步化：后端提交后立即返回 {taskId,status:'RUNNING'}，前端凭 taskId 轮询 getCheckTask
// 60s 超时兜底（HEAVY），正常异步提交秒回，仅线程池打满走 CallerRuns 同步兜底时需要
export function check(data) {
  const payload = { ...data }
  if (payload.ruleConfig !== undefined && payload.ruleTypes === undefined) {
    payload.ruleTypes = payload.ruleConfig
    delete payload.ruleConfig
  }
  return request.post('/quality/issues/check', payload, { timeout: 60000 })
}
// 查询单个检查任务状态（异步检查轮询用）
export function getCheckTask(taskId) {
  return request.get(`/quality/issues/check-tasks/${taskId}`)
}

// ===== 忽略/抑制规则（P1-8 扩充：列表 / 启停 / 按 ID 删除） =====
// 注意：listIgnoreRules 返回全部（含停用），供管理页面；检查引擎只消费 ENABLED=1 的规则
export function listIgnoreRules() {
  return request.get('/quality/ignore-rule').then(res => (res && res.data) || [])
}
// 启停：停用后规则保留在库中但不参与检查抑制（便于"临时关闭观察影响"）
export function toggleIgnoreRule(id, enabled) {
  return request.put(`/quality/ignore-rule/${id}/toggle?enabled=${enabled}`)
}
export function deleteIgnoreRuleById(id) {
  return request.delete(`/quality/ignore-rule/${id}`)
}

// ===== 检查任务（P1-7：终止） =====
// 终止为规则粒度：引擎在每条规则前检查终止标记，可能有秒级延迟
export function cancelCheckTask(taskId) {
  return request.post(`/quality/issues/check-tasks/${taskId}/cancel`)
}

// ===== 忽略规则（对齐后端 QualityIgnoreController /api/form/quality/ignore-rule） =====
export function addIgnoreRule(data) {
  const payload = { ...data }
  // 后端 DTO 字段为 reason，前端传 ignoreReason，做兼容映射
  if (payload.ignoreReason !== undefined && payload.reason === undefined) {
    payload.reason = payload.ignoreReason
    delete payload.ignoreReason
  }
  return request.post('/quality/ignore-rule', payload)
}
export function deleteIgnoreRule(tableName, columnName, issueType) {
  return request.delete('/quality/ignore-rule', { tableName, columnName, issueType })
}

// ===== 根因分析 =====
export function getQualityIssueRcas(params) { return request.get('/quality-issue-rca/page', params) }
export function getQualityIssueRcaById(id) { return request.get(`/quality-issue-rca/${id}`) }
export function triggerRca(issueId, ruleId, tableName) { return request.post('/quality-issue-rca', { issueId, ruleId, tableName }) }
export function confirmRca(id, status) { return request.put('/quality-issue-rca', { id, status }) }

// ===== SPC控制图（P1 建设 2026-08-31：指向新增的 recalc / list-by-rule 端点） =====
export function getSpcResults(ruleId, days) { return request.get('/quality-spc-result/list-by-rule', { ruleId, days }) }
export function recalculateSpc(ruleId, days) { return request.post('/quality-spc-result/recalc', null, { params: { ruleId, days } }) }

// default export：供 `import qualityService from '...'` 使用
// V3.1 补全：getRules/getIssuesPage/resolveIssue/batchResolve/verifyFix/check/addIgnoreRule/deleteIgnoreRule/runProfiling
export default {
  getWarehouseRules, saveWarehouseRule, updateWarehouseRule, deleteWarehouseRule,
  getRules, addRule, updateRule, deleteRule, toggleRule, getRulesConsistency,
  getProfilingTasks, getAllProfilingTasks, getProfilingTaskById, createProfilingTask, deleteProfilingTask,
  runProfiling, startProfiling: runProfiling,
  getProfilingColumnResults,
  getStats, getCheckTasks, getCheckTask,
  getIssueFamilies, refreshIssueFamilies, getStatusMachine,
  // B2/B3 新增：质量分与运营指标（原先只有具名导出，用 default 导入的看板取不到 → 已补齐）
  getQualityScore, getOperationMetrics,
  getIssuesPage, resolveIssue, batchResolve, verifyFix, check,
  addIgnoreRule, deleteIgnoreRule, listIgnoreRules, toggleIgnoreRule, deleteIgnoreRuleById,
  cancelCheckTask,
  getQualityIssueRcas, getQualityIssueRcaById, triggerRca, confirmRca,
  getSpcResults, recalculateSpc
}
