/**
 * 质量巡检报告 — 前端数据服务
 *
 * V3.9.0 新增: 生成巡检报告（AI辅助）、历史列表、详情、导出
 *
 * @author Data_Governance Team
 * @since 2026-07-25
 */

import { get, post } from '../utils/request'

const BASE = '/inspection'

/** 生成巡检报告 */
export function generateReport(data) {
  return post(`${BASE}/generate`, data)
}

/** 历史报告列表 */
export function getReports(params = {}) {
  return get(`${BASE}/reports`, params)
}

/** 报告详情 */
export function getReportDetail(id) {
  return get(`${BASE}/reports/${id}`)
}

/** 导出报告 */
export function exportReport(id) {
  return get(`${BASE}/reports/${id}/export`)
}
