import { get, post, put, del } from '../utils/request'

export async function fetchSubscriptions() {
  const res = await get('/chatbi-subscription/list')
  return res.data || []
}

export async function createSubscription(question, name, frequency) {
  const res = await post('/chatbi-subscription', {
    question,
    name: name || question,
    frequency: frequency || 'DAILY'
  })
  return res.data || {}
}

export async function setSubscriptionEnabled(id, enabled) {
  return put(`/chatbi-subscription/${id}/enabled`, { enabled })
}

export async function runSubscription(id) {
  const res = await post(`/chatbi-subscription/${id}/run`, {})
  return res.data || {}
}

export async function deleteSubscription(id) {
  return del(`/chatbi-subscription/${id}`)
}
