/**
 * 质量监控范围-受控库清单接口封装
 *
 * 对应后端 MonitorScopeController（/api/form/monitor-scope）。
 * 该清单是质量检查、元数据工作台、治理评分等模块 owner 过滤条件的唯一取值来源，
 * 新增库只需在此登记一次即可全局生效。
 */
import request from '@projectPages/avicit/form/dataGovernance/utils/request'

const API = '/monitor-scope'

/**
 * 查询受控清单
 * @param {string} [status] 状态筛选：DISCOVERED/ENABLED/DISABLED，不传表示全部
 */
export function listScopes(status) {
  return request.get(API + '/list', status ? { status } : {})
}

/** 查询当前已启用（生效）的库清单 */
export function getEnabledScopes() {
  return request.get(API + '/enabled')
}

/** 自动发现候选库（仅登记为“待确认”，不自动启用） */
export function discoverCandidates() {
  return request.post(API + '/discover')
}

/**
 * 确认纳入监控范围
 * @param {number} id 清单项主键
 * @param {string} [remark] 备注
 */
export function confirmScope(id, remark) {
  return request.post(`${API}/${id}/confirm`, null, { params: { remark } })
}

/**
 * 排除监控范围
 * @param {number} id 清单项主键
 * @param {string} [remark] 备注
 */
export function disableScope(id, remark) {
  return request.post(`${API}/${id}/disable`, null, { params: { remark } })
}

/**
 * 刷新清单项的对象数
 * @param {number} id 清单项主键
 */
export function refreshTableCount(id) {
  return request.post(`${API}/${id}/refresh`)
}
