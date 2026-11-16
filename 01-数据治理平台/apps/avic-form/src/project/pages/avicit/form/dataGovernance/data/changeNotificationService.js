/**
 * 变更通知 — 前端数据服务
 *
 * V3.8.0 新增: 变更通知列表、未读数量、标为已读、全部标为已读
 *
 * @author Data_Governance Team
 * @since 2026-07-25
 */

import { get, put } from '../utils/request'

const BASE = '/change-notification'

/** 分页获取变更通知列表 */
export function getNotifications(params = {}) {
  return get(`${BASE}/list`, params)
}

/** 获取未读数量 */
export function getUnreadCount(userName) {
  return get(`${BASE}/unread-count`, { userName })
}

/** 标记已读 */
export function markRead(id) {
  return put(`${BASE}/${id}/read`)
}

/** 全部标为已读 */
export function markAllRead(userName) {
  return put(`${BASE}/read-all`, null, { params: { userName } })
}
