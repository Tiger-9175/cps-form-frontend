/**
 * 成果记录数据服务（动态列表 / 检索 / 详情 / CRUD / 回收站 / 导出 / 操作日志）
 * 接口契约：架构设计 §7.1 #20-29、#41-42；响应结构见 §7.2
 */
import { get, post, put, del, postBlob, postForm } from '../utils/request'
import { normalizePage } from '../utils/pageResult'

const RECORD_URL = '/result-record/'
const QUERY_URL = '/result-query/'
const LOG_URL = '/result-operation-log/'

export default {
  /**
   * ★ 动态列表（核心接口）
   * payload: { categoryId, filters:[{fieldKey,op,values}], keyword, pageNum, pageSize, sortField, sortOrder }
   * 返回: { rows: [...], total } —— 行结构见契约 §7.2（含 valuesMap / attachCount）
   */
  async query(payload) {
    const res = await post(QUERY_URL + 'page', this._toBackendQuery(payload))
    const { data, total } = normalizePage(res)
    return { rows: data, total }
  },

  /** 跨类关键词检索 */
  async search(payload) {
    const res = await post(QUERY_URL + 'search', this._toBackendQuery(payload))
    const { data, total } = normalizePage(res)
    return { rows: data, total }
  },

  /** 「全部成果」聚合列表（公共列） */
  async aggregate(payload) {
    const res = await post(QUERY_URL + 'aggregate', this._toBackendQuery(payload))
    const { data, total } = normalizePage(res)
    return { rows: data, total }
  },

  /** 某分类某字段的去重值（供筛选下拉） */
  async fieldValues(categoryId, fieldKey) {
    const res = await get(QUERY_URL + 'field-values', { categoryId, fieldKey })
    return res.data || []
  },

  /** 详情：字段定义 + 各字段值 + 附件分组（后端返回 Map） */
  async getDetail(id) {
    const res = await get(RECORD_URL + id)
    return res.data || {}
  },

  /** 新增成果（写主表冗余列 + EAV + 重算 SEARCH_TEXT） */
  async createRecord(data) {
    const res = await post(RECORD_URL, data)
    return res.data || {}
  },

  /** 编辑成果 */
  async updateRecord(id, data) {
    const res = await put(RECORD_URL + id, data)
    return res
  },

  /** 软删除（DEL_FLAG=1） */
  async removeRecord(id) {
    return del(RECORD_URL + id)
  },

  /** 回收站恢复 */
  async restore(id) {
    return put(RECORD_URL + id + '/restore')
  },

  /** 回收站列表 */
  async recycle(params) {
    const res = await get(RECORD_URL + 'recycle', params)
    const { data, total } = normalizePage(res)
    return { rows: data, total }
  },

  /**
   * 状态流转：草稿 → 发布 / 已发布 → 下架 / 回到草稿
   * @param {number|string} id 成果主键
   * @param {string} status DRAFT | PUBLISHED | UNPUBLISHED
   */
  async changeStatus(id, status) {
    const res = await post(RECORD_URL + id + '/status', { status })
    return res
  },

  /**
   * 批量状态流转（勾选 → 批量发布）
   * @param {Array} ids 成果主键集合（上限 500）
   * @param {string} status DRAFT | PUBLISHED | UNPUBLISHED
   */
  async batchChangeStatus(ids, status) {
    const res = await post(RECORD_URL + 'batch-status', { ids: ids || [], status })
    return res
  },

  /** 导出（P1-04，xlsx 流） */
  async exportRecords(payload) {
    const res = await postBlob(RECORD_URL + 'export', this._toBackendQuery(payload), { timeout: 60000 })
    const blob = res instanceof Blob ? res : res.data
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = '成果数据.xlsx'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
    return true
  },

  /**
   * 下载导入模板（09 设计 §2，T-R1，xlsx 流）
   * 列 = 当前分类字段配置（动态），文件名由后端 Content-Disposition 携带分类名
   */
  async downloadImportTemplate(categoryId) {
    const res = await get(RECORD_URL + 'import-template', { categoryId }, { responseType: 'blob', timeout: 60000 })
    const blob = res instanceof Blob ? res : res.data
    // 后端整体拒绝（分类不存在/无字段等）经平台包装返回 JSON blob，识别并转为可提示错误
    if (blob && blob.type && blob.type.indexOf('json') !== -1) {
      let msg = '模板下载失败'
      try {
        const j = JSON.parse(await blob.text())
        msg = j.errorDesc || j.message || msg
      } catch (e) { /* 保持默认文案 */ }
      const err = new Error(msg)
      err.__rsBiz = true
      throw err
    }
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = '成果导入模板.xlsx'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
    return true
  },

  /**
   * 批量导入（09 设计 §3，T-R2，multipart）
   * formData: file(xlsx) + categoryId；返回 { total, success, fail, errors[], createdIds[] }
   */
  async importRecords(formData) {
    const res = await postForm(RECORD_URL + 'import', formData, { timeout: 120000 })
    // 整体拒绝（表头不符/超 500 行等）经平台包装为 { retCode:'500', errorDesc }，
    // request.js 拦截器只识别 success:false，这里显式判错并抛出（视图层按 __rsBiz 提示）
    if (res && res.retCode != null && String(res.retCode) !== '200' && !res.data) {
      const err = new Error(res.errorDesc || res.message || '导入失败')
      err.__rsBiz = true
      throw err
    }
    return (res && res.data) || {}
  },

  /** 操作日志（P1-06） */
  async operationLogs(params) {
    const res = await get(LOG_URL + 'page', params)
    const { data, total } = normalizePage(res)
    return { rows: data, total }
  },

  /** 前端查询条件 → 后端 ResultQueryRequest */
  _toBackendQuery(p) {
    const q = p || {}
    return {
      categoryId: q.categoryId != null && q.categoryId !== '' ? q.categoryId : null,
      keyword: q.keyword || null,
      filters: Array.isArray(q.filters) ? q.filters.filter(f => f && f.fieldKey && f.op && (f.values || []).length) : [],
      sortField: q.sortField || null,
      sortOrder: q.sortOrder || null,
      status: q.status || null,
      includeDeleted: q.includeDeleted || null,
      pageNum: q.pageNum || 1,
      pageSize: q.pageSize || 20
    }
  }
}
