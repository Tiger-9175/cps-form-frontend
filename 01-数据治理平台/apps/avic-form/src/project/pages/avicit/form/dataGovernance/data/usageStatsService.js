/**
 * 用量统计 — 前端数据服务
 *
 * V3.8.0 新增: 用量概览、调用记录、配额信息
 *
 * @author Data_Governance Team
 * @since 2026-07-25
 */

import { get } from '../utils/request'

const BASE = '/usage-stats'

/** 获取用量概览 */
export function getOverview(params = {}) {
  return get(`${BASE}/overview`, params)
}

/** 获取调用记录列表 */
export function getRecords(params = {}) {
  return get(`${BASE}/records`, params)
}

/** 获取配额信息 */
export function getQuota(userId) {
  return get(`${BASE}/quota/${userId}`)
}
