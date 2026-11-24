import { get, post, del } from '../utils/request'

export async function fetchSourceContracts(sourceType) {
  const res = await get('/chatbi-source-contract/list', sourceType ? { sourceType } : {})
  return res.data || []
}

export async function saveSourceContract(contract) {
  const res = await post('/chatbi-source-contract', contract)
  return res.data || {}
}

export async function deleteSourceContract(id) {
  return del(`/chatbi-source-contract/${id}`)
}

export async function syncSourceContracts() {
  const res = await post('/chatbi-source-contract/sync', {})
  return res.data || {}
}

export async function validateSourceContract(id) {
  const res = await post(`/chatbi-source-contract/${id}/validate`, {})
  return res.data || {}
}

export async function fetchSourceDataset(id) {
  const res = await get(`/chatbi-source-contract/${id}/dataset`)
  return res.data || {}
}

export async function fetchMetricCapabilities() {
  const res = await get('/chatbi-source-contract/capabilities')
  return res.data || []
}

export async function fetchTrustCoverage() {
  const res = await get('/chatbi-trust/coverage')
  return res.data || {}
}

export async function runApiContractTest(contractId) {
  const res = await post(`/chatbi-api-contract-test/${contractId}/run`, {})
  return res.data || {}
}

export async function fetchApiContractLatest(sourceRef) {
  const res = await get('/chatbi-api-contract-test/latest', { sourceRef })
  return res.data || null
}
