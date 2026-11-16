/**
 * 系统设置 — 前端数据服务
 *
 * V3.9.0 新增: 调度管理、系统配置、入口配置
 *
 * @author Data_Governance Team
 * @since 2026-07-25
 */

import { get, put, post } from '../utils/request'

const BASE = '/system'

/** 获取调度任务列表 */
export function getSchedules() {
  return get(`${BASE}/schedules`)
}

/** 启停调度 */
export function updateSchedule(jobName, enabled) {
  return put(`${BASE}/schedules/${jobName}`, { enabled })
}

/** 手动触发调度 */
export function triggerJob(jobName) {
  return post(`${BASE}/schedules/${jobName}/trigger`)
}

/** 获取系统配置 */
export function getConfig() {
  return get(`${BASE}/config`)
}

/** 更新系统配置 */
export function updateConfig(data) {
  return put(`${BASE}/config`, data)
}

/** 获取入口配置 */
export function getEntries() {
  return get(`${BASE}/entries`)
}

/** 更新入口配置 */
export function updateEntries(data) {
  return put(`${BASE}/entries`, data)
}
