/**
 * 抽样检查统一数据服务
 *
 * 核心职责：作为抽样检查日志查询的唯一数据来源
 * 供 SamplingLogPanel 组件使用
 */

import { get } from '../utils/request'

export default {
  /**
   * 获取抽样检查日志列表
   * @returns {Promise<Array<Object>>} 日志列表
   */
  async getLogs() {
    const res = await get('/sampling/logs')
    return res.data || []
  }
}
