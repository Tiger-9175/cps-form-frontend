/**
 * 检查任务接口封装
 *
 * 对应后端 QualityCheckTaskController（/api/form/quality/check-tasks）。
 */
import request from '@projectPages/avicit/form/dataGovernance/utils/request'

const API = '/quality/check-tasks'

/**
 * 分页查询检查任务
 * @param {Object} params { pageNum, pageSize }
 */
export function getCheckTasks(params) {
  return request.get(API + '/page', params)
}
