import { get, post, put, del } from '../utils/request'
import { cacheGet, invalidateCache } from '../utils/cacheUtils'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'

const STORE = 'classification'
const TTL = 5 * 60 * 1000

// Mock 分级数据（与 mock/data.js sourceClassificationGrades 保持一致）
const MOCK_GRADES = [
  { id: 1, gradeCode: 'PUBLIC', gradeName: '公开', gradeLevel: 0, riskDesc: '可对外公开的数据，泄露无风险', color: '#10B981', sortOrder: 1 },
  { id: 2, gradeCode: 'INTERNAL', gradeName: '内部', gradeLevel: 1, riskDesc: '企业内部可共享的数据，泄露造成轻微影响', color: '#3B82F6', sortOrder: 2 },
  { id: 3, gradeCode: 'SECRET', gradeName: '秘密', gradeLevel: 2, riskDesc: '仅限授权人员访问，泄露损害企业利益', color: '#F59E0B', sortOrder: 3 },
  { id: 4, gradeCode: 'CONFIDENTIAL', gradeName: '机密', gradeLevel: 3, riskDesc: '核心敏感数据，泄露严重损害企业利益', color: '#EF4444', sortOrder: 4 },
  { id: 5, gradeCode: 'TOP_SECRET', gradeName: '绝密', gradeLevel: 4, riskDesc: '最高级管控数据，泄露造成特别严重损害', color: '#8B0000', sortOrder: 5 }
]

export default {

  // ============ 分级定义 ============

  async getGradeList() {
    return cacheGet(STORE, 'gradeList', async () => {
      if (USE_MOCK_DATA) {
        return MOCK_GRADES
      }
      const res = await get('/classification-grade')
      return res.data || []
    }, TTL)
  },

  async getGradeById(id) {
    const res = await get('/classification-grade/' + id)
    return res.data || {}
  },

  async getGradeByCode(code) {
    const res = await get('/classification-grade/code/' + code)
    return res.data || {}
  },

  async createGrade(data) {
    const result = await post('/classification-grade', data)
    invalidateCache(STORE)
    return result
  },

  async updateGrade(id, data) {
    const result = await put('/classification-grade/' + id, data)
    invalidateCache(STORE)
    return result
  },

  async deleteGrade(id) {
    const result = await del('/classification-grade/' + id)
    invalidateCache(STORE)
    return result
  },

  // ============ 识别规则 ============

  async getRuleList() {
    return cacheGet(STORE, 'ruleList', async () => {
      const res = await get('/classification-rule')
      return res.data || []
    }, TTL)
  },

  async getEnabledRules() {
    const res = await get('/classification-rule/enabled')
    return res.data || []
  },

  async getRuleById(id) {
    const res = await get('/classification-rule/' + id)
    return res.data || {}
  },

  async createRule(data) {
    const result = await post('/classification-rule', data)
    invalidateCache(STORE)
    return result
  },

  async updateRule(id, data) {
    const result = await put('/classification-rule/' + id, data)
    invalidateCache(STORE)
    return result
  },

  async deleteRule(id) {
    const result = await del('/classification-rule/' + id)
    invalidateCache(STORE)
    return result
  },

  async toggleRule(id) {
    const result = await put('/classification-rule/' + id + '/toggle')
    invalidateCache(STORE)
    return result
  },

  // ============ 扫描任务 ============

  async getScanTaskList() {
    const res = await get('/classification-scan/tasks')
    return res.data || []
  },

  async getScanTaskById(id) {
    const res = await get('/classification-scan/tasks/' + id)
    return res.data || {}
  },

  async getScanTaskStatus(id) {
    const res = await get('/classification-scan/tasks/' + id + '/status')
    return res.data || {}
  },

  async createScanTask(data) {
    const result = await post('/classification-scan/tasks', data)
    invalidateCache(STORE)
    return result
  },

  async executeScanTask(id) {
    const result = await post('/classification-scan/tasks/' + id + '/execute')
    return result
  },

  async deleteScanTask(id) {
    const result = await del('/classification-scan/tasks/' + id)
    invalidateCache(STORE)
    return result
  },

  // ============ 扫描结果 ============

  async getScanResults(taskId) {
    const res = await get('/classification-scan/results', { taskId })
    return res.data || []
  },

  async getScanResultsByStatus(taskId, confirmStatus) {
    const res = await get('/classification-scan/results/filter', { taskId, confirmStatus })
    return res.data || []
  },

  async getScanResultById(id) {
    const res = await get('/classification-scan/results/' + id)
    return res.data || {}
  },

  async confirmResult(id, data) {
    const result = await put('/classification-scan/results/' + id + '/confirm', data)
    invalidateCache(STORE)
    return result
  },

  async batchConfirm(data) {
    const result = await put('/classification-scan/results/batch-confirm', data)
    invalidateCache(STORE)
    return result
  },

  // ============ 审计日志 ============

  async getAuditLogList() {
    const res = await get('/classification-audit')
    return res.data || []
  },

  async getAuditLogByTarget(targetType, targetId) {
    const res = await get('/classification-audit/target', { targetType, targetId })
    return res.data || []
  },

  async getAuditLogByTable(tableName) {
    const res = await get('/classification-audit/table/' + tableName)
    return res.data || []
  },

  async getAuditLogByRange(startTime, endTime) {
    const res = await get('/classification-audit/range', { startTime, endTime })
    return res.data || []
  }
}
