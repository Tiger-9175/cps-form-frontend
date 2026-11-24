import { get, post, del } from '../utils/request'

export async function fetchBenchmarkCases(category) {
  const res = await get('/chatbi-benchmark/list', category ? { category } : {})
  return res.data || []
}

export async function seedBenchmarkGoldens() {
  const res = await post('/chatbi-benchmark/seed-goldens', {})
  return res.data || {}
}

export async function runBenchmark(category, limit) {
  const res = await post(`/chatbi-benchmark/run?category=${encodeURIComponent(category || '')}&limit=${limit || 100}`, {})
  return res.data || {}
}

export async function fetchBenchmarkRuns(batchId, limit) {
  const res = await get('/chatbi-benchmark/runs', { batchId, limit: limit || 100 })
  return res.data || []
}

export async function deleteBenchmarkCase(id) {
  return del(`/chatbi-benchmark/case/${id}`)
}
