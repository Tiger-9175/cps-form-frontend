import axios from 'axios'
import {
  currentUserId,
  currentUserName,
  currentDeptId,
  ensureCurrentUser,
  syncCurrentUserFromServer
} from '../../chatbi/utils/userContext'

/** 新平台 API 前缀；已并入 cps-form 宿主，由 vite proxy 转发到 11004。 */
const client = axios.create({
  baseURL: '/api/chatbi-next',
  timeout: 90000
})

client.interceptors.request.use(async config => {
  // 首屏 SDK / wujie props 可能尚未就绪，先异步保障一次身份。
  let uid = currentUserId()
  if (!uid) {
    // 平台登录信息在 responseBody.userInfo；使用带 X-Access-Token 的校准接口。
    const user = await syncCurrentUserFromServer()
    uid = (user && user.userId) || currentUserId()
  }
  if (!uid) {
    const user = await ensureCurrentUser()
    uid = (user && user.userId) || currentUserId()
  }
  if (uid) config.headers['X-User-Id'] = encodeURIComponent(uid)
  try {
    const token = sessionStorage.getItem('CHATBI_NEXT_TOKEN')
    if (token) config.headers['X-Chatbi-Token'] = token
  } catch (e) { /* ignore */ }
  const uname = currentUserName()
  if (uname) config.headers['X-User-Name'] = encodeURIComponent(uname)
  const dept = currentDeptId()
  if (dept) config.headers['X-Dept-Id'] = encodeURIComponent(dept)
  return config
})

export async function fetchNextHealth() {
  const { data } = await client.get('/health')
  return data
}

export async function fetchNextDatasets() {
  const { data } = await client.get('/semantic/datasets')
  return data || []
}

export async function askNext(question, sessionId, engine = 'auto') {
  const { data } = await client.post('/ask', { question, sessionId, engine })
  return data
}

export async function validateNextSql(sql) {
  const { data } = await client.post('/sql/validate', { sql })
  return data
}

export async function createNextDataset(payload) {
  const { data } = await client.post('/semantic/datasets', payload)
  return data
}

export async function updateNextDataset(code, payload) {
  const { data } = await client.put(`/semantic/datasets/${encodeURIComponent(code)}`, payload)
  return data
}

export async function deleteNextDataset(code) {
  const { data } = await client.delete(`/semantic/datasets/${encodeURIComponent(code)}`)
  return data
}

export async function fetchSchemaTables(keyword) {
  const { data } = await client.get('/semantic/schema/tables', { params: { keyword } })
  return data || []
}

export async function fetchSchemaColumns(table, schema = 'LCQD') {
  const { data } = await client.get('/semantic/schema/columns', { params: { table, schema } })
  return data || []
}

export async function fetchRelations() {
  const { data } = await client.get('/semantic/relations')
  return data || []
}

export async function createRelation(payload) {
  const { data } = await client.post('/semantic/relations', payload)
  return data
}

export async function updateRelation(id, payload) {
  const { data } = await client.put(`/semantic/relations/${encodeURIComponent(id)}`, payload)
  return data
}

export async function deleteRelationById(id) {
  const { data } = await client.delete(`/semantic/relations/${encodeURIComponent(id)}`)
  return data
}

export async function deleteRelation(payload) {
  const { data } = await client.delete('/semantic/relations', { data: payload })
  return data
}

export async function fetchSemanticVersions() {
  const { data } = await client.get('/semantic/versions')
  return data || []
}

export async function submitSemanticDraft(note) {
  const { data } = await client.post('/semantic/versions/submit', { note })
  return data
}

export async function approveSemanticVersion(id) {
  const { data } = await client.post(`/semantic/versions/${encodeURIComponent(id)}/approve`)
  return data
}

export async function publishSemanticVersion(id) {
  const { data } = await client.post(`/semantic/versions/${encodeURIComponent(id)}/publish`)
  return data
}

export async function fetchSemanticDiff(id) {
  const { data } = await client.get(`/semantic/versions/${encodeURIComponent(id)}/diff`)
  return data
}

export async function fetchAuditFields(limit = 100) {
  const { data } = await client.get('/audit/fields', { params: { limit } })
  return data || []
}

export async function publishSemanticModel(note) {
  const { data } = await client.post('/semantic/versions/publish', { note })
  return data
}

export async function rollbackSemanticVersion(id) {
  const { data } = await client.post(`/semantic/versions/${encodeURIComponent(id)}/rollback`, {})
  return data
}

export default {
  fetchNextHealth,
  fetchNextDatasets,
  askNext,
  validateNextSql,
  createNextDataset,
  updateNextDataset,
  deleteNextDataset,
  fetchSchemaTables,
  fetchSchemaColumns,
  fetchRelations,
  createRelation,
  updateRelation,
  deleteRelation,
  deleteRelationById,
  fetchSemanticVersions,
  submitSemanticDraft,
  approveSemanticVersion,
  publishSemanticVersion,
  fetchSemanticDiff,
  fetchAuditFields,
  publishSemanticModel,
  rollbackSemanticVersion
}
