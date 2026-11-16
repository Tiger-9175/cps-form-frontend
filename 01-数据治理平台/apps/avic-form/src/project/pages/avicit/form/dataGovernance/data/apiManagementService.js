/**
 * API 管理服务 — ServiceMonitorView 专用
 *
 * V3.8.0 修正: 端点路径从 /api-management/* 改为 /api-config/*，
 * 对接后端 DataApiConfigController。
 *
 * @author Data_Governance Team
 * @since 2026-07-23
 */

import { get, post, put } from '../utils/request'

const BASE = '/api-config'

/**
 * 分页查询 API 列表
 * 复用 DataApiConfigController (后端数据服务统一入口)
 * @param {Object} params - { pageNum, pageSize, keyword }
 * @returns {Promise<{data: Array, total: number}>}
 */
export function getApiList(params = {}) {
  return get(`${BASE}/page`, params)
}

/**
 * 获取 API 调用统计
 * @returns {Promise<Object>}
 */
export function getApiStats() {
  return get(`${BASE}/stats`)
}

/**
 * 创建/更新 API 配置
 * @param {Object} data
 * @returns {Promise<Object>}
 */
export function saveApiConfig(data) {
  return post(BASE, data)
}

/**
 * 切换 API 状态
 * @param {string|number} id
 * @param {string} status
 * @returns {Promise<Object>}
 */
export function toggleApiStatus(id, status) {
  return put(`${BASE}/${id}/status`, { status })
}

/**
 * 获取废弃候选列表
 * @returns {Promise<Object>}
 */
export function getDeprecationCandidates() {
  return get(`${BASE}/deprecation-candidates`)
}

/**
 * 测试 API 端点
 * @param {string|number} id
 * @param {Object} params
 * @returns {Promise<Object>}
 */
export function testApi(id, params) {
  return post(`${BASE}/${id}/test`, params)
}
