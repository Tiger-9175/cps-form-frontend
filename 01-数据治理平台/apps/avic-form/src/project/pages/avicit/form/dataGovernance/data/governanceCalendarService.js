/**
 * 治理日历 — 前端数据服务
 *
 * V3.8.0 新增: 治理事件查询、即将执行事件、创建/删除事件
 *
 * @author Data_Governance Team
 * @since 2026-07-25
 */

import { get, post, del } from '../utils/request'

const BASE = '/governance-calendar'

/** 获取指定月份的治理事件 */
export function getEvents(params = {}) {
  return get(`${BASE}/events`, params)
}

/** 获取即将执行的待办事件 */
export function getUpcoming(days = 7) {
  return get(`${BASE}/events/upcoming`, { days })
}

/** 创建治理事件 */
export function createEvent(data) {
  return post(`${BASE}/events`, data)
}

/** 删除治理事件 */
export function deleteEvent(id) {
  return del(`${BASE}/events/${id}`)
}
