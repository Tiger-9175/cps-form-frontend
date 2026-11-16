/**
 * 资产目录统一数据服务
 *
 * 核心职责：资产目录 / 资产盘点等页面访问「业务对象」的唯一入口，
 * 避免各页面自行拼 url、各自处理响应结构。
 *
 * 说明：请求层（utils/request）返回的是 ApiResponse 整体（{success,data,total,...}），
 * 本服务统一取出 data，页面只消费业务数据。
 */
import { get } from '../utils/request'
import { normalizePage } from '../utils/pageResult'

const CATALOG_URL = '/business-object/catalog'
const DETAIL_URL = '/business-object/'
const STATS_URL = '/business-object/stats'
const SEARCH_URL = '/business-object/search'

/** 目录一次取全的上限（服务端分页改造前，超过该数量会被截断） */
// 资产目录一次性拉取上限（前端本地筛选 + 本地分页，故必须一次拉全量）
// 2026-11-13：从 500 提到 1000 —— P0 同步后资产数从 0 涨到 616，
// 原上限 500 会让第 501 条之后永远显示不出来（页面 total 也只有 500）。
// 后端 PageSizeLimitAspect 的 pageSize 上限同步从 200 提到 1000（可用
// datagov.page.max-size 覆盖），两边必须一致，否则仍会被后端截断。
// ★ 若资产数超过 1000，应把本页改为服务端分页，而不是继续放大上限。
const CATALOG_MAX_SIZE = 1000

export default {
  /**
   * 资产目录列表（业务端）
   * @param {Object} [params] - domainId / level / tagId / keyword / pageNum / pageSize
   * @returns {Promise<Array>} 业务对象列表
   */
  async getCatalog(params = {}) {
    const res = await get(CATALOG_URL, { pageNum: 1, pageSize: CATALOG_MAX_SIZE, ...params })
    return (res && res.data) || []
  },

  /**
   * 资产详情（含标签、关联物理表、关联 API、权属摘要）
   * @param {number|string} id - 业务对象ID
   * @returns {Promise<Object|null>} 详情对象
   */
  async getDetail(id) {
    const res = await get(DETAIL_URL + id)
    return (res && res.data) || null
  },

  /**
   * 统一资产搜索（服务端多字段匹配：名称/编码/定义/场景/标签名/关联表名）
   *
   * @param {Object} params - keyword / domainId / assetLevel / status / pageNum / pageSize
   * @returns {Promise<{data: Array, total: number, pageNum: number, pageSize: number}>}
   */
  async searchAssets(params = {}) {
    const res = await get(SEARCH_URL, { pageNum: 1, pageSize: 20, ...params })
    return normalizePage(res)
  },

  /**
   * 资产 360（质量 / 安全 / 血缘 / 使用 四维摘要）
   *
   * @param {number|string} id - 业务对象ID
   * @returns {Promise<Object|null>} { qualitySummary, securitySummary, lineageSummary, usageStats, ... }
   */
  async getAsset360(id) {
    const res = await get(DETAIL_URL + id + '/asset-360')
    return (res && res.data) || null
  },

  /**
   * 资产统计概览（目录/盘点统计卡片）
   * @returns {Promise<Object>} totalCount/publishedCount/coreCount/importantCount/normalCount/claimedCount/pendingCount
   */
  async getStats() {
    const res = await get(STATS_URL)
    return (res && res.data) || {}
  }
}
