/**
 * 字段/行级权限管理 — 前端数据服务
 * 
 * V3.4.0 新增：
 *   - 权限申请提交/查询
 *   - 脱敏策略 CRUD
 * 
 * @author Data_Governance Team
 * @since 2026-07-23
 */

import { get, post, put, del } from '../utils/request'

const BASE = {
  PERM_REQUEST: '/data-perm-request',
  MASK_POLICY: '/data-mask-policy'
}

// ==================== 权限申请 ====================

/** 提交权限申请 */
export function submitPermRequest(data) {
  return post(BASE.PERM_REQUEST, data)
}

/** 查询我的申请 */
export function getMyRequests(applicant) {
  return get(`${BASE.PERM_REQUEST}/my`, { applicant })
}

/** 查询所有申请（管理端） */
export function getAllRequests() {
  return get(BASE.PERM_REQUEST)
}

/** 根据ID查询 */
export function getRequestById(id) {
  return get(`${BASE.PERM_REQUEST}/${id}`)
}

/** 审批回写（由外部流程引擎调用） */
export function reviewRequest(id, status, reviewer, comment) {
  return put(`${BASE.PERM_REQUEST}/review/${id}`, null, {
    params: { status, reviewer, comment }
  })
}

// ==================== 脱敏策略 ====================

/** 查询所有脱敏策略 */
export function getMaskPolicies() {
  return get(BASE.MASK_POLICY)
}

/** 根据ID查询策略 */
export function getMaskPolicyById(id) {
  return get(`${BASE.MASK_POLICY}/${id}`)
}

/** 新增策略 */
export function createMaskPolicy(data) {
  return post(BASE.MASK_POLICY, data)
}

/** 更新策略 */
export function updateMaskPolicy(id, data) {
  return put(`${BASE.MASK_POLICY}/${id}`, data)
}

/** 删除策略 */
export function deleteMaskPolicy(id) {
  return del(`${BASE.MASK_POLICY}/${id}`)
}

/**
 * 查询我的权限列表
 * @param {string} userName - 用户名
 * @returns {Promise<Object>} { data: [...], total: N }
 */
export function getMyPermissions(userName) {
  return get(`${BASE.PERM_REQUEST}/my-permissions`, { userName })
}

// ==================== 默认导出（兼容 default import） ====================
export default {
  submitPermRequest,
  getMyRequests,
  getAllRequests,
  getRequestById,
  reviewRequest,
  getMaskPolicies,
  getMaskPolicyById,
  createMaskPolicy,
  updateMaskPolicy,
  deleteMaskPolicy,
  getMyPermissions
}
