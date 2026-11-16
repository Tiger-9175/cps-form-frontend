/** 阈值告警规则与事件 */
import { get, post, del } from '../utils/request'

export async function fetchAlertRules() {
  const res = await get('/chatbi-alert/list')
  return res.data || []
}

export async function saveAlertRule(rule) {
  const res = await post('/chatbi-alert', rule)
  return res.data || {}
}

export async function deleteAlertRule(id) {
  return del(`/chatbi-alert/${id}`)
}

export async function fetchAlertEvents(limit) {
  const res = await get('/chatbi-alert/events', { limit: limit || 50 })
  return res.data || []
}
