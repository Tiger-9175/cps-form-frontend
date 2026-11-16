/**
 * 治理运营前端数据服务（统一版）
 *
 * 核心职责：治理评分、权重配置、智能诊断、归因分析的统一数据来源
 * 供 GovernanceScoreDashboard、DiagnoseView 共享使用
 *
 * 合并自 governanceService.js + governanceScoreService.js
 *
 * @author Data_Governance Team
 * @since 2026-07-24
 */
import { get, post, put } from '../utils/request'

const API = '/governance-score'

export default {

  // ========== 治理评分 ==========

  /** 获取评分总览 */
  async getSummary(params = {}) {
    const res = await get(`${API}/summary`, params)
    return res.data || null
  },

  /** 组织排名 */
  async getRanking(params = {}) {
    const res = await get(`${API}/ranking`, params)
    return res.data || { rankings: [], avgScore: 0 }
  },

  /** 评分趋势 */
  async getTrend(params = {}) {
    const res = await get(`${API}/trend`, params)
    return res.data || { trend: [] }
  },

  /**
   * 维度明细
   * 兼容两种调用方式：
   *   - getDimensionDetail(snapshotId)  — 旧 governanceScoreService 风格
   *   - getDimensionDetail({ snapshotId }) — 旧 governanceService 风格
   */
  async getDimensionDetail(snapshotIdOrParams) {
    const params = typeof snapshotIdOrParams === 'object'
      ? snapshotIdOrParams
      : { snapshotId: snapshotIdOrParams }
    const res = await get(`${API}/dimension-detail`, params)
    return res.data || []
  },

  /**
   * 手动触发评分计算
   * 兼容两种调用方式：
   *   - triggerCalculate(params) — 旧 governanceScoreService 风格（params 作为 query）
   *   - calculate(params) — 旧 governanceService 风格（params 作为 body）
   * 为保持行为一致，统一使用 query 方式传参
   */
  async triggerCalculate(params = {}) {
    const res = await post(`${API}/calculate`, null, { params })
    return res
  },

  /** calculate 别名（兼容旧 governanceService 调用） */
  calculate(params = {}) {
    return this.triggerCalculate(params)
  },

  /**
   * 获取改进建议列表
   * 兼容无参和有参调用
   */
  async getImprovements(params = {}) {
    const res = await get(`${API}/improvements`, params)
    return res.data || []
  },

  /** 更新改进建议 */
  async updateImprovement(id, data) {
    const res = await put(`${API}/improvements/${id}`, data)
    return res
  },

  /** 获取组织树 */
  async getOrgTree() {
    const res = await get(`${API}/org-tree`)
    return res.data?.orgTree || []
  },

  // ========== 权重配置 ==========

  /** 获取权重配置 */
  async getWeightConfig() {
    const res = await get(`${API}/weight-config`)
    return res.data || { weights: {}, totalWeight: 0 }
  },

  /** 更新权重配置 */
  async updateWeightConfig(weights) {
    const res = await put(`${API}/weight-config`, weights)
    return res.data || {}
  },

  // ========== 智能诊断 ==========

  /**
   * 治理智能诊断
   * 兼容两种调用方式：
   *   - getDiagnose({ orgCode, orgLevel }) — 旧 governanceService 风格（对象传参）
   *   - diagnose(orgCode, orgLevel) — 旧 governanceScoreService 风格（分离传参）
   */
  async getDiagnose(params) {
    const query = params || {}
    const res = await get(`${API}/diagnose`, query)
    return res.data || {}
  },

  /** diagnose 别名（兼容旧 governanceScoreService 调用） */
  diagnose(orgCode, orgLevel) {
    return this.getDiagnose({ orgCode, orgLevel })
  },

  // ========== 归因分析 ==========

  /**
   * 归因分析（指定维度深钻）
   * 兼容两种调用方式：
   *   - getRootCause({ orgCode, dimCode, orgLevel }) — 旧 governanceService 风格（对象传参）
   *   - getRootCause(orgCode, dimCode, orgLevel) — 旧 governanceScoreService 风格（分离传参）
   */
  async getRootCause(orgCodeOrParams, dimCode, orgLevel) {
    const params = typeof orgCodeOrParams === 'object'
      ? orgCodeOrParams
      : { orgCode: orgCodeOrParams, dimCode, orgLevel }
    const res = await get(`${API}/root-cause`, params)
    return res.data || {}
  }
}
