/**
 * 文档管理统一数据服务
 *
 * 核心职责：作为文档的上传、检索、下载、统计的唯一数据来源
 *
 * 统一原则：
 *   - 文档 CRUD 统一通过 /document 接口
 *   - 统计通过 /document/stats 接口
 *   - 文件下载通过 /document/{id}/file 接口（浏览器直下）
 *
 * 缓存策略：
 *   - Mock 模式下通过本地缓存增删改
 *   - 生产模式不做客户端缓存（需要实时性）
 */

import { get, post, del } from '../utils/request'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'
import * as mockData from '@projectPages/avicit/form/dataGovernance/mock/data'
import { normalizePage } from '../utils/pageResult'

/** Mock 模式下的本地文档缓存（基于 mockData.documents 的可变副本） */
let mockDocumentsCache = null

/**
 * 初始化或获取 Mock 文档缓存
 * @returns {Array<Object>} 文档列表
 */
function getMockCache() {
  if (!mockDocumentsCache) {
    mockDocumentsCache = (mockData.documents || []).map(d => ({ ...d }))
  }
  return mockDocumentsCache
}

export default {
  // ==================== 文档 CRUD ====================

  /**
   * 分页查询文档列表（支持关键词、分类、状态过滤）
   * @param {string} [keyword=''] - 搜索关键词（匹配文档标题）
   * @param {string} [category=''] - 分类过滤
   * @param {string} [status=''] - 状态过滤
   * @param {number} [pageNum=1] - 页码
   * @param {number} [pageSize=20] - 每页条数
   * @returns {Promise<Object>} { data: [], total: number }
   */
  async list(keyword = '', category = '', status = '', pageNum = 1, pageSize = 20) {
    if (USE_MOCK_DATA) {
      let docs = getMockCache()

      // 关键词过滤（匹配 title）
      if (keyword) {
        const kw = keyword.toLowerCase()
        docs = docs.filter(d => d.title && d.title.toLowerCase().includes(kw))
      }

      // 分类过滤
      if (category) {
        docs = docs.filter(d => d.category === category)
      }

      // 状态过滤
      if (status) {
        docs = docs.filter(d => d.status === status)
      }

      const total = docs.length
      const start = (pageNum - 1) * pageSize
      const paged = docs.slice(start, start + pageSize)

      return { data: paged, total }
    }

    const res = await get('/document/list', {
      keyword,
      category: category || undefined,
      status: status || undefined,
      pageNum,
      pageSize
    })
    if (res.success !== false && res.success !== 0) {
      return normalizePage(res)
    }
    return { data: [], total: 0 }
  },

  /**
   * 根据 ID 获取文档详情
   * @param {string|number} id - 文档 ID
   * @returns {Promise<Object|null>} 文档详情
   */
  async getById(id) {
    if (USE_MOCK_DATA) {
      const docs = getMockCache()
      const doc = docs.find(d => d.id === id || d.id === Number(id))
      return doc || null
    }

    const res = await get(`/document/${id}`)
    return res.data || null
  },

  /**
   * 上传文档（创建新文档）
   * @param {File} file - 文件对象
   * @param {Object} [meta={}] - 元数据 { fileName, fileType, category, description, relatedTable, tags }
   * @returns {Promise<Object>} 创建结果
   */
  async upload(file, meta = {}) {
    if (USE_MOCK_DATA) {
      const docs = getMockCache()
      const maxId = docs.length > 0 ? Math.max(...docs.map(d => d.id || 0)) : 0
      const now = new Date().toISOString().replace('T', ' ').substring(0, 19)
      const newDoc = {
        id: maxId + 1,
        fileName: meta.fileName || file.name,
        fileType: meta.fileType || (file.name.split('.').pop() || '').toUpperCase(),
        fileSize: file.size > 1024 * 1024 ? (file.size / (1024 * 1024)).toFixed(1) + 'MB' : (file.size / 1024).toFixed(0) + 'KB',
        filePath: '/documents/' + (meta.category || 'standard').toLowerCase() + '/' + file.name,
        category: meta.category,
        description: meta.description,
        tags: meta.tags || [],
        status: 'PUBLISHED',
        downloadCount: 0,
        createTime: now,
        updateTime: now
      }
      docs.push(newDoc)
      return { success: true, data: newDoc }
    }

    const formData = new FormData()
    formData.append('file', file)
    formData.append('docName', meta.fileName || file.name)
    formData.append('docType', meta.fileType || (file.name.split('.').pop() || '').toUpperCase())
    if (meta.category) formData.append('category', meta.category)
    if (meta.description) formData.append('description', meta.description)
    if (meta.relatedTable) formData.append('relatedTable', meta.relatedTable)
    return await post('/document/upload', formData)
  },

  /**
   * 删除文档
   * @param {string|number} id - 文档 ID
   * @returns {Promise<Object>} 删除结果
   */
  async delete(id) {
    if (USE_MOCK_DATA) {
      const docs = getMockCache()
      const idx = docs.findIndex(d => d.id === id || d.id === Number(id))
      if (idx !== -1) {
        docs.splice(idx, 1)
        return { success: true }
      }
      return { success: false, message: '文档不存在' }
    }

    const res = await del(`/document/${id}`)
    return res
  },

  // ==================== 统计 ====================

  /**
   * 获取文档统计信息（按分类统计数量）
   * @returns {Promise<Object>} { total: number, byCategory: Record<string, number> }
   */
  async getStats() {
    if (USE_MOCK_DATA) {
      const docs = getMockCache()
      const byCategory = {}
      docs.forEach(d => {
        const cat = d.category || '未分类'
        byCategory[cat] = (byCategory[cat] || 0) + 1
      })
      return { total: docs.length, byCategory }
    }

    const res = await get('/document/stats')
    return res.data || { total: 0, byCategory: {} }
  }
}
