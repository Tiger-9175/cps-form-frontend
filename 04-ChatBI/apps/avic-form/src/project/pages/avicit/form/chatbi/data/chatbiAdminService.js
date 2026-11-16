/** 管理端接口：审计 / 概览 / 设置 */
import { get, post, put } from '../utils/request'

export async function fetchAuditList(params) {
  const res = await get('/chatbi-audit/page', params)
  return { list: res.data || [], total: res.total || 0 }
}

export async function fetchAuditStats() {
  const res = await get('/chatbi-audit/stats')
  return res.data || {}
}

export async function fetchOverview() {
  const res = await get('/chatbi-overview')
  return res.data || {}
}

export async function ackOpsAlert(code) {
  return post(`/chatbi-overview/alerts/${encodeURIComponent(code)}/ack`, {})
}

export async function silenceOpsAlert(code, minutes) {
  return post(`/chatbi-overview/alerts/${encodeURIComponent(code)}/silence`, { minutes: minutes || 60 })
}

export async function fetchSettings() {
  const res = await get('/chatbi-setting')
  return res.data || {}
}

export async function saveSettings(settings) {
  const res = await put('/chatbi-setting', settings)
  return res.data || {}
}

/** 大模型连通性测试（后端发一条最小请求） */
export async function testLlm() {
  const res = await post('/chatbi-setting/llm/test')
  return res.data || {}
}

/** 大模型用量统计（当前用户） */
export async function fetchLlmUsage(days, limit) {
  const res = await get('/chatbi-llm-usage/stats', { days: days || 7, limit: limit || 20 })
  return res.data || {}
}
