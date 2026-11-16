import { get, post, del } from '../utils/request'

const BASE = '/document'

export default {
  list(params) {
    return get(`${BASE}/list`, params)
  },
  getById(id) {
    return get(`${BASE}/${id}`)
  },
  upload(formData) {
    return post(`${BASE}/upload`, formData)
  },
  delete(id) {
    return del(`${BASE}/${id}`)
  },
  async getVersions(docId) {
    const res = await get(`${BASE}/${docId}`)
    return { data: (res.data && res.data.versions) || [] }
  },
  uploadVersion(docId, formData) {
    return post(`${BASE}/${docId}/version`, formData)
  },
  saveTags(docId, tags) {
    return post(`${BASE}/${docId}/tags`, tags)
  }
}
