/**
 * 质量预警 — 前端数据服务
 *
 * V3.8.0 新增: 质量预警列表、详情、统计、确认
 *
 * @author Data_Governance Team
 * @since 2026-07-25
 */

import { get, put } from '../utils/request'

const BASE = '/quality-alert'

/** 分页获取质量预警列表 */
export function getAlertList(params = {}) {
  return get(`${BASE}/list`, params)
}

/** 获取预警详情 */
export function getAlertDetail(id) {
  return get(`${BASE}/${id}`)
}

/** 获取预警统计 */
export function getAlertStats() {
  return get(`${BASE}/stats`)
}

/** 确认预警 */
export function acknowledgeAlert(id) {
  return put(`${BASE}/${id}/acknowledge`)
}
