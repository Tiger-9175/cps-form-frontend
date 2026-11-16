import { get, post } from '../utils/request'

export async function fetchUnmatched(days) {
  const res = await get('/chatbi-learning/unmatched', { days: days || 7, limit: 100 })
  return res.data || []
}

export async function addLearningAlias(metricCode, alias) {
  return post('/chatbi-learning/alias', { metricCode, alias })
}
