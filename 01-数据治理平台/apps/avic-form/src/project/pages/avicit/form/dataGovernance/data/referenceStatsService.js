/**
 * 参考数据统计分析数据服务
 *
 * 核心职责：对接后端 /reference-stats* 接口（ReferenceStatsController），
 * 覆盖数据标准菜单「参考数据管理 - 统计分析」。
 */

import { get } from '../utils/request'

const URL = '/reference-stats'

export default {
  /**
   * 查询统计分析概览
   * @returns {Promise<Object>} { stats, domainStats, topRefList, unrefDictList }
   */
  async getOverview() {
    const res = await get(URL + '/overview')
    return (res && res.data) || {}
  }
}
