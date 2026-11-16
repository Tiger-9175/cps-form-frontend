/**
 * 预警规则 — 前端数据服务
 *
 * V3.9.0 新增: 预警规则 CRUD + 测试
 *
 * @author Data_Governance Team
 * @since 2026-07-25
 */

import { get, post, put, del } from '../utils/request'

const BASE = '/alert-rules'

/** 规则列表 */
export function getRules(params = {}) {
  return get(`${BASE}`, params)
}

/** 创建规则 */
export function createRule(data) {
  return post(`${BASE}`, data)
}

/** 更新规则 */
export function updateRule(id, data) {
  return put(`${BASE}/${id}`, data)
}

/** 删除规则 */
export function deleteRule(id) {
  return del(`${BASE}/${id}`)
}

/** 测试规则 */
export function testRule(id) {
  return post(`${BASE}/${id}/test`)
}
