/**
 * 数仓分层架构统一数据服务
 *
 * 核心职责：作为数仓分层规范配置、流向规则管理、SQL流向校验的唯一数据来源
 */

import { get, post, put, del } from '../utils/request'

const API_URL = '/warehouse/'

export default {
  // ====== Phase A：分层规范配置 ======

  /**
   * 获取所有分层配置
   */
  async getLayers() {
    const res = await get(API_URL + 'layers')
    return res.data || []
  },

  /**
   * 获取单层配置
   */
  async getLayerByCode(code) {
    const res = await get(API_URL + 'layers/' + code)
    return res.data || {}
  },

  /**
   * 新增分层配置
   */
  async createLayer(data) {
    return await post(API_URL + 'layers', data)
  },

  /**
   * 更新分层配置
   */
  async updateLayer(id, data) {
    return await put(API_URL + 'layers/' + id, data)
  },

  /**
   * 删除分层配置
   */
  async deleteLayer(id) {
    return await del(API_URL + 'layers/' + id)
  },

  /**
   * 校验表名是否符合分层规范
   */
  async validateTableName(tableName, layerCode) {
    const res = await post(API_URL + 'validate/name?tableName=' + encodeURIComponent(tableName) + '&layerCode=' + layerCode)
    return res.data || {}
  },

  // ====== Phase B：流向规则管理 + SQL校验 ======

  /**
   * 获取所有流向规则
   */
  async getFlowRules() {
    const res = await get(API_URL + 'flow-rules')
    return res.data || []
  },

  /**
   * 新增流向规则
   */
  async createFlowRule(data) {
    return await post(API_URL + 'flow-rules', data)
  },

  /**
   * 更新流向规则
   */
  async updateFlowRule(id, data) {
    return await put(API_URL + 'flow-rules/' + id, data)
  },

  /**
   * 删除流向规则
   */
  async deleteFlowRule(id) {
    return await del(API_URL + 'flow-rules/' + id)
  },

  /**
   * 校验SQL的分层流向
   * @param {string} sql - 待校验的SQL语句
   * @returns {Promise<Object>} 校验结果
   */
  async validateFlow(sql) {
    const res = await post(API_URL + 'validate/flow', { sql })
    return res.data || {}
  },

  // ====== Phase C：质量门禁规则管理 + 质量校验执行 ======

  /**
   * 获取质量门禁规则列表
   * @param {string} [layerCode] - 可选，按分层过滤
   * @returns {Promise<Array>} 规则列表
   */
  async getQualityRules(layerCode) {
    const url = layerCode
      ? API_URL + 'quality-rules?layerCode=' + layerCode
      : API_URL + 'quality-rules'
    const res = await get(url)
    return res.data || []
  },

  /**
   * 新增质量门禁规则
   */
  async createQualityRule(data) {
    return await post(API_URL + 'quality-rules', data)
  },

  /**
   * 更新质量门禁规则
   */
  async updateQualityRule(id, data) {
    return await put(API_URL + 'quality-rules/' + id, data)
  },

  /**
   * 删除质量门禁规则
   */
  async deleteQualityRule(id) {
    return await del(API_URL + 'quality-rules/' + id)
  },

  /**
   * 执行质量门禁检查
   * @param {string} tableName - 待校验表名
   * @returns {Promise<Object>} 门禁检查结果
   */
  async executeQualityCheck(tableName) {
    const res = await post(API_URL + 'quality/check', { tableName })
    return res.data || {}
  }
}

