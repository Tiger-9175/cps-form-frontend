/**
 * 查询历史 — 前端数据服务
 *
 * V3.8.0 新增: 查询历史列表、删除单条、清空所有
 *
 * @author Data_Governance Team
 * @since 2026-07-25
 */

import { get, del } from '../utils/request'

const BASE = '/query-history'

/** 分页获取查询历史 */
export function getHistoryList(params = {}) {
  return get(`${BASE}/list`, params)
}

/** 删除单条记录 */
export function deleteHistory(id) {
  return del(`${BASE}/${id}`)
}

/** 清空所有历史 */
export function clearHistory(userName) {
  return del(`${BASE}/clear`, { params: { userName } })
}
