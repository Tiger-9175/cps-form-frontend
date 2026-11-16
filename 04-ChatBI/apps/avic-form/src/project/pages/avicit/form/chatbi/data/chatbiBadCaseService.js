import { get, post, put } from '../utils/request'

/** 管理端 Bad Case：最近“不对”反馈 + 对应问题/回答 */
export async function fetchBadCases(limit = 100) {
  const res = await get('/chatbi-conversation/feedback/bad-cases', { limit })
  return res.data || []
}

export async function fetchUpCases(limit = 100) {
  const res = await get('/chatbi-conversation/feedback/up-cases', { limit })
  return res.data || []
}

export async function resolveBadCase(id) {
  const res = await post(`/chatbi-conversation/feedback/${id}/resolve`)
  return res.data
}

export async function convertBadCaseToGolden(id) {
  const res = await post(`/chatbi-conversation/feedback/${id}/golden`)
  return res.data || {}
}

export async function fetchGoldenCases(limit = 200) {
  const res = await get('/chatbi-conversation/feedback/golden-cases', { limit })
  return res.data || []
}

export async function fetchGoldenRunStats() {
  const res = await get('/chatbi-conversation/feedback/golden-cases/stats')
  return res.data || {}
}

export async function fetchBadCaseStats() {
  const res = await get('/chatbi-conversation/feedback/stats')
  return res.data || {}
}

export async function triageBadCase(id, data) {
  const res = await post(`/chatbi-conversation/feedback/${id}/triage`, data)
  return res.data
}

export async function updateGoldenCase(id, data) {
  const res = await put(`/chatbi-conversation/feedback/golden-cases/${id}`, data)
  return res.data || {}
}
