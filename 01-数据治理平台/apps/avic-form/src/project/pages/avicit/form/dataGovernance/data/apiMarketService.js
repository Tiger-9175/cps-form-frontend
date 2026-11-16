/**
 * API 市场前端数据服务 — V4.0 新增
 * 提供公开 API 市场浏览、详情查询和 Key 管理功能
 */
import { get, post } from '../utils/request'

export default {
  /** API 市场列表（公开） */
  listPublished(params) {
    return get('/api-market/list', params)
  },

  /** API 详情（含代码片段） */
  getDetail(id) {
    return get(`/api-market/detail/${id}`)
  },

  /** 申请 API Key */
  applyKey(data) {
    return post('/api-key/apply', data)
  },

  /** 我的 Key 列表 */
  getMyKeys(applicantId) {
    return get('/api-key/my-keys', { applicantId })
  },

  /** 暂定 Key */
  suspendKey(keyId) {
    return post('/api-key/suspend', { keyId })
  },

  /** 吊销 Key */
  revokeKey(keyId) {
    return post('/api-key/revoke', { keyId })
  },

  /** 使用说明书 */
  getDoc(keyId) {
    return get(`/api-key/doc/${keyId}`)
  }
}
