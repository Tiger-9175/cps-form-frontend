/**
 * 业务标签统一数据服务
 *
 * 核心职责：作为业务标签字典的唯一数据来源
 * 供 BusinessTagView（管理端）、TableMetaManageView（打标端）、AssetClassificationView（批量打标）共享使用
 */

import { get, post, put, del } from '../utils/request'
import { cacheGet, invalidateCache } from '../utils/cacheUtils'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'

const API_URL = '/business-tag/'
const STORE = 'businessTag'
const TTL = 5 * 60 * 1000 // 5分钟TTL

/**
 * 业务标签 Mock 数据（与 mock/data.js sourceAssetTags 保持一致）
 */
const MOCK_TAGS = [
  { id: 1, tagName: '核心资产', tagCode: 'TAG_CORE', tagType: 'BUSINESS', tagColor: 'red', description: '标识企业核心业务资产，高价值高敏感', sortOrder: 1, status: 'ACTIVE' },
  { id: 2, tagName: '重要资产', tagCode: 'TAG_IMPORTANT', tagType: 'BUSINESS', tagColor: 'orange', description: '重要业务资产，需重点关注', sortOrder: 2, status: 'ACTIVE' },
  { id: 3, tagName: '一般资产', tagCode: 'TAG_NORMAL', tagType: 'BUSINESS', tagColor: 'geekblue', description: '一般业务资产，常规管理', sortOrder: 3, status: 'ACTIVE' },
  { id: 4, tagName: '共享资产', tagCode: 'TAG_SHARED', tagType: 'BUSINESS', tagColor: 'blue', description: '可跨部门共享使用的资产', sortOrder: 4, status: 'ACTIVE' },
  { id: 5, tagName: '敏感数据', tagCode: 'TAG_SENSITIVE', tagType: 'SECURITY', tagColor: 'red', description: '包含敏感信息的资产，需脱敏处理', sortOrder: 5, status: 'ACTIVE' },
  { id: 6, tagName: '机密数据', tagCode: 'TAG_CONFIDENTIAL', tagType: 'SECURITY', tagColor: 'red', description: '机密级别数据，需严格控制访问', sortOrder: 6, status: 'ACTIVE' },
  { id: 7, tagName: '需审计', tagCode: 'TAG_AUDIT', tagType: 'SECURITY', tagColor: 'orange', description: '所有访问需记录审计日志', sortOrder: 7, status: 'ACTIVE' },
  { id: 8, tagName: '高频访问', tagCode: 'TAG_HOT', tagType: 'TECHNICAL', tagColor: 'green', description: '访问频次高的资产，需性能优化', sortOrder: 8, status: 'ACTIVE' },
  { id: 9, tagName: '大批量', tagCode: 'TAG_LARGE', tagType: 'TECHNICAL', tagColor: 'blue', description: '数据量大的资产，需分区管理', sortOrder: 9, status: 'ACTIVE' },
  { id: 10, tagName: '实时更新', tagCode: 'TAG_REALTIME', tagType: 'TECHNICAL', tagColor: 'green', description: '数据实时更新的资产', sortOrder: 10, status: 'ACTIVE' },
  { id: 11, tagName: '批量更新', tagCode: 'TAG_BATCH', tagType: 'TECHNICAL', tagColor: 'geekblue', description: '按批次定期更新的资产', sortOrder: 11, status: 'ACTIVE' },
  { id: 12, tagName: '待治理', tagCode: 'TAG_PENDING', tagType: 'BUSINESS', tagColor: 'orange', description: '元数据不完整，待治理完善', sortOrder: 12, status: 'ACTIVE' },
  { id: 13, tagName: '已归档', tagCode: 'TAG_ARCHIVED', tagType: 'TECHNICAL', tagColor: 'geekblue', description: '历史归档资产，仅查询使用', sortOrder: 13, status: 'ACTIVE' }
]

let _mockMaxId = 13

export default {
  /**
   * 获取业务标签列表（扁平，用于下拉选择和管理列表）
   */
  async getList() {
    return cacheGet(STORE, 'list', async () => {
      if (USE_MOCK_DATA) {
        return [...MOCK_TAGS]
      }
      const res = await get(API_URL + 'list')
      return res.data || []
    }, TTL)
  },

  /**
   * 获取业务标签详情
   */
  async getDetail(id) {
    if (USE_MOCK_DATA) {
      const tag = MOCK_TAGS.find(t => t.id === id)
      return tag || null
    }
    const res = await get(API_URL + id)
    return res.data || null
  },

  /**
   * 创建业务标签
   */
  async create(data) {
    if (USE_MOCK_DATA) {
      _mockMaxId++
      const newTag = { id: _mockMaxId, ...data, status: 'ACTIVE' }
      MOCK_TAGS.push(newTag)
      invalidateCache(STORE, 'list')
      return newTag
    }
    const res = await post(API_URL, data)
    invalidateCache(STORE, 'list')
    return res.data
  },

  /**
   * 更新业务标签
   */
  async update(data) {
    if (USE_MOCK_DATA) {
      const idx = MOCK_TAGS.findIndex(t => t.id === data.id)
      if (idx !== -1) {
        MOCK_TAGS[idx] = { ...MOCK_TAGS[idx], ...data }
      }
      invalidateCache(STORE, 'list')
      return MOCK_TAGS[idx]
    }
    const res = await put(API_URL + data.id, data)
    invalidateCache(STORE, 'list')
    return res.data
  },

  /**
   * 删除业务标签
   */
  async delete(id) {
    if (USE_MOCK_DATA) {
      const idx = MOCK_TAGS.findIndex(t => t.id === id)
      if (idx !== -1) {
        MOCK_TAGS[idx].status = 'INACTIVE'
      }
      invalidateCache(STORE, 'list')
      return true
    }
    await del(API_URL + id)
    invalidateCache(STORE, 'list')
    return true
  }
}
