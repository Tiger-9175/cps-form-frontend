/** 语义资产接口：指标字典 / 预设问法 */
import { get, post, del, TIMEOUT } from '../utils/request'

export async function fetchMetrics() {
  const res = await get('/chatbi-metric/list')
  return res.data || []
}

export async function fetchMetricSemantic(metricCode) {
  const res = await get(`/chatbi-metric/semantic/${encodeURIComponent(metricCode)}`)
  return res.data || {}
}

export async function fetchMetricSemanticConflicts(metricCode) {
  const res = await get(`/chatbi-metric/semantic/${encodeURIComponent(metricCode)}/conflicts`)
  return res.data || { conflicts: [] }
}

export async function addMetricAlias(metricCode, alias, source) {
  return post('/chatbi-metric/semantic/alias', { metricCode, alias, source })
}

export async function deleteMetricAlias(metricCode, id) {
  return del(`/chatbi-metric/semantic/alias/${id}?metricCode=${encodeURIComponent(metricCode)}`)
}

export async function addMetricPhrase(metricCode, question, intent, expectedOperator) {
  return post('/chatbi-metric/semantic/phrase', { metricCode, question, intent, expectedOperator })
}

export async function deleteMetricPhrase(metricCode, id) {
  return del(`/chatbi-metric/semantic/phrase/${id}?metricCode=${encodeURIComponent(metricCode)}`)
}

export async function addMetricNegative(metricCode, question, reason) {
  return post('/chatbi-metric/semantic/negative', { metricCode, question, reason })
}

export async function deleteMetricNegative(metricCode, id) {
  return del(`/chatbi-metric/semantic/negative/${id}?metricCode=${encodeURIComponent(metricCode)}`)
}

export async function saveMetricField(metricCode, field) {
  return post('/chatbi-metric/semantic/field', { metricCode, ...field })
}

export async function deleteMetricField(metricCode, id) {
  return del(`/chatbi-metric/semantic/field/${id}?metricCode=${encodeURIComponent(metricCode)}`)
}

export async function addMetricValue(metricCode, fieldName, value, aliases) {
  return post('/chatbi-metric/semantic/value', { metricCode, fieldName, value, aliases })
}

export async function deleteMetricValue(metricCode, id) {
  return del(`/chatbi-metric/semantic/value/${id}?metricCode=${encodeURIComponent(metricCode)}`)
}

export async function saveMetric(metric) {
  // 管理端保存即提交审批；审批通过前不修改线上指标
  const res = await post('/chatbi-metric', metric)
  return res.data || {}
}

export async function fetchPendingMetricVersions() {
  const res = await get('/chatbi-metric/pending')
  return res.data || []
}

export async function fetchMetricVersions(metricName) {
  const res = await get('/chatbi-metric/versions', { metricName })
  return res.data || []
}

export async function approveMetricVersion(id) {
  const res = await post(`/chatbi-metric/versions/${id}/approve`, {})
  return res.data || {}
}

export async function rejectMetricVersion(id, comment) {
  const res = await post(`/chatbi-metric/versions/${id}/reject`, { comment })
  return res.data || {}
}

export async function rollbackMetricVersion(id) {
  const res = await post(`/chatbi-metric/versions/${id}/rollback`, {})
  return res.data || {}
}

export async function deleteMetric(metricName) {
  return del(`/chatbi-metric/${encodeURIComponent(metricName)}`)
}

export async function previewFields(endpoint) {
  const res = await post('/chatbi-metric/preview-fields', { endpoint })
  return res.data || { fields: [], sampleRows: [] }
}

/** SQL 模板试运行（只取前 20 行）；大表聚合较慢，客户端超时需大于后端 60s 试运行上限 */
export async function previewSql(sql, datasource) {
  const res = await post('/chatbi-metric/sql/preview', { sql, datasource }, { timeout: TIMEOUT.HEAVY + 15000 })
  return res.data || { columns: [], rows: [], rowCount: 0, elapsedMs: 0 }
}

/** 指标接口探活：真实调用一次 ENDPOINT，返回耗时/列/行数 */
export async function testMetric(metricName) {
  const res = await post('/chatbi-metric/test', { metricName })
  return res.data || {}
}

export async function fetchSuggestions(position, enabledOnly) {
  const res = await get('/chatbi-suggestion/list', { position, enabledOnly })
  return res.data || []
}

export async function saveSuggestion(suggestion) {
  return post('/chatbi-suggestion', suggestion)
}

export async function deleteSuggestion(id) {
  return del(`/chatbi-suggestion/${id}`)
}
