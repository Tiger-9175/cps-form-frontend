import { get, post, put, del } from '../utils/request'

const BASE = '/mdm'

export const mdmService = {
  // ==================== 域管理 ====================

  async getDomains(keyword = '') {
    const res = await get('/' + 'mdm/domains', { keyword })
    return res.data || []
  },

  async getDomainDetail(id) {
    const res = await get('/' + 'mdm/domains/' + id)
    return res.data || {}
  },

  async createDomain(data) {
    const res = await post('/' + 'mdm/domains', data)
    return res
  },

  async updateDomain(id, data) {
    const res = await put('/' + 'mdm/domains/' + id, data)
    return res
  },

  async deleteDomain(id) {
    const res = await del('/' + 'mdm/domains/' + id)
    return res
  },

  // ==================== 属性定义 ====================

  async getAttributes(domainId) {
    const res = await get('/' + 'mdm/domains/' + domainId + '/attributes')
    return res.data || []
  },

  async createAttribute(domainId, data) {
    const res = await post('/' + 'mdm/domains/' + domainId + '/attributes', data)
    return res
  },

  async updateAttribute(id, data) {
    const res = await put('/' + 'mdm/attributes/' + id, data)
    return res
  },

  async deleteAttribute(id) {
    const res = await del('/' + 'mdm/attributes/' + id)
    return res
  },

  // 根据关联元数据表自动导入字段到属性定义
  async importAttributes(domainId, metaTableId) {
    const res = await post('/' + 'mdm/domains/' + domainId + '/import-attributes', { metaTableId })
    return res
  },

  // ==================== 编码规则 ====================

  async getCodeRule(domainId) {
    const res = await get('/' + 'mdm/domains/' + domainId + '/code-rule')
    return res.data || null
  },

  async createCodeRule(domainId, data) {
    const res = await post('/' + 'mdm/domains/' + domainId + '/code-rule', data)
    return res
  },

  async updateCodeRule(id, data) {
    const res = await put('/' + 'mdm/code-rules/' + id, data)
    return res
  },

  async previewCode(params) {
    const res = await post('/' + 'mdm/code-rules/preview', params)
    return res.data || ''
  },

  // ==================== 记录管理 ====================

  async getRecords(params = {}) {
    const res = await get('/' + 'mdm/records', {
      domainId: params.domainId || '',
      keyword: params.keyword || '',
      status: params.status || ''
    })
    return {
      data: res.data || [],
      total: (res.data || []).length
    }
  },

  async getRecordDetail(id) {
    const res = await get('/' + 'mdm/records/' + id)
    return res.data || {}
  },

  async createRecord(data) {
    const res = await post('/' + 'mdm/records', data)
    return res
  },

  async updateRecord(id, data) {
    const res = await put('/' + 'mdm/records/' + id, data)
    return res
  },

  async deleteRecord(id) {
    const res = await del('/' + 'mdm/records/' + id)
    return res
  },

  async changeRecordStatus(id, status) {
    const res = await put('/' + 'mdm/records/' + id + '/status?status=' + status)
    return res
  },

  // ==================== 批量导入 / 导出 ====================

  async batchImportRecords(domainId, rows, operator = 'admin') {
    const res = await post('/' + 'mdm/records/batch-import', { domainId, rows, operator })
    return res.data || { totalRows: 0, successCount: 0, skippedCount: 0, failedCount: 0, failedList: [] }
  },

  async exportRecords(domainId, params = {}) {
    let url = '/' + 'mdm/records/export?domainId=' + domainId
    if (params.keyword) url += '&keyword=' + encodeURIComponent(params.keyword)
    if (params.status) url += '&status=' + params.status
    url += '&format=' + (params.format || 'json')
    const res = await get(url)
    return res.data || { format: 'json', records: [], rowCount: 0, fileName: '' }
  },

  // ==================== 重复识别 ====================

  async findDuplicates(recordId) {
    const res = await post('/' + 'mdm/records/' + recordId + '/find-duplicates')
    return res.data || { hasDuplicates: false, exactMatches: [], fuzzyMatches: [], customMatches: [] }
  },

  // ==================== 合并 ====================

  async mergeRecords(params) {
    const res = await post('/' + 'mdm/records/merge', params)
    return res
  },

  async getMergeHistory(recordId) {
    const res = await get('/' + 'mdm/records/' + recordId + '/merge-history')
    return res.data || []
  },

  // ==================== 版本历史 ====================

  async getVersionHistory(recordId) {
    const res = await get('/' + 'mdm/records/' + recordId + '/versions')
    return res.data || []
  },

  async rollbackToVersion(recordId, targetVersion) {
    const res = await post('/' + 'mdm/records/' + recordId + '/rollback?targetVersion=' + targetVersion)
    return res
  },

  // ==================== 分发 ====================

  async distributeRecord(recordId, action = 'UPDATE') {
    const res = await post('/' + 'mdm/records/' + recordId + '/distribute?action=' + action)
    return res
  },

  async testDistConnection(configId) {
    const res = await post('/' + 'mdm/dist-configs/' + configId + '/test')
    return res.data || {}
  },

  // ==================== 仪表盘 ====================

  async getDashboardSummary() {
    const res = await get('/' + 'mdm/dashboard/summary')
    return res.data || { totalDomains: 0, totalRecords: 0, totalGolden: 0, domainStats: [] }
  },

  // ==================== 分发配置 ====================

  async getDistConfigs(domainId) {
    const res = await get('/' + 'mdm/dist-configs?domainId=' + domainId)
    return res.data || []
  },

  async createDistConfig(data) {
    const res = await post('/' + 'mdm/dist-configs', data)
    return res
  },

  async updateDistConfig(id, data) {
    const res = await put('/' + 'mdm/dist-configs/' + id, data)
    return res
  },

  async deleteDistConfig(id) {
    const res = await del('/' + 'mdm/dist-configs/' + id)
    return res
  },

  async testDistConnection(id) {
    const res = await post('/' + 'mdm/dist-configs/' + id + '/test')
    return res.data || {}
  },

  // ==================== 分发日志 ====================

  async getDistLogs(configId, recordId) {
    let url = '/' + 'mdm/dist-logs?'
    if (configId) url += 'configId=' + configId + '&'
    if (recordId) url += 'recordId=' + recordId + '&'
    const res = await get(url)
    return res.data || []
  },

  async retryDistLog(id) {
    const res = await post('/' + 'mdm/dist-logs/' + id + '/retry')
    return res
  },

  // ==================== 匹配规则 ====================

  async getMatchRules(domainId) {
    const res = await get('/' + 'mdm/match-rules' + (domainId ? '?domainId=' + domainId : ''))
    return res.data || []
  },

  async createMatchRule(data) {
    const res = await post('/' + 'mdm/match-rules', data)
    return res
  },

  async updateMatchRule(id, data) {
    const res = await put('/' + 'mdm/match-rules/' + id, data)
    return res
  },

  async deleteMatchRule(id) {
    const res = await del('/' + 'mdm/match-rules/' + id)
    return res
  },

  // ==================== 源视图（数据接入层）====================

  async getSourceView(domainId) {
    const res = await get('/' + 'mdm/domains/' + domainId + '/source-view')
    return res.data || null
  },

  async createSourceView(data) {
    const res = await post('/' + 'mdm/source-views', data)
    return res
  },

  async updateSourceView(id, data) {
    const res = await put('/' + 'mdm/source-views/' + id, data)
    return res
  },

  async deleteSourceView(id) {
    const res = await del('/' + 'mdm/source-views/' + id)
    return res
  },

  async previewSourceView(sql, limit = 10) {
    const res = await post('/' + 'mdm/source-views/preview', { sql, limit })
    return res.data || { columns: [], rows: [], rowCount: 0, costMs: 0 }
  },

  async getFieldMappings(sourceViewId) {
    const res = await get('/' + 'mdm/source-views/' + sourceViewId + '/field-mappings')
    return res.data || []
  },

  async saveFieldMappings(sourceViewId, mappings) {
    const res = await post('/' + 'mdm/source-views/' + sourceViewId + '/field-mappings', mappings)
    return res
  },

  /**
   * 执行采集。
   *
   * 2026-12-01：不再传 operator。
   * 原先默认参数是 'admin'，导致同步日志的操作人恒为 admin、与实际登录用户无关，
   * 审计上完全失真。操作人属于审计字段，应由后端从登录上下文（MDC / X-User-Id）
   * 获取，前端传值既不可信也无必要。
   */
  async executeLoad(sourceViewId) {
    const res = await post('/' + 'mdm/source-views/' + sourceViewId + '/execute', {})
    return res.data || { totalRows: 0, insertedRows: 0, failedRows: 0, status: 'UNKNOWN' }
  },

  async getSyncLogs(sourceViewId) {
    const res = await get('/' + 'mdm/source-views/' + sourceViewId + '/sync-logs')
    return res.data || []
  }
}
