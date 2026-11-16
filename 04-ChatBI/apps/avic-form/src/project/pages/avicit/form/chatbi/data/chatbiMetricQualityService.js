import { get, post } from '../utils/request'

export async function fetchMetricQuality(metricName) {
  const res = await get(`/chatbi-metric-quality/${encodeURIComponent(metricName)}`)
  return res.data || {}
}

export async function checkMetricQuality(metricName) {
  const res = await post(`/chatbi-metric-quality/${encodeURIComponent(metricName)}/check`, {})
  return res.data || {}
}
