/**
 * 数据标注协作分发平台 · 前端数据服务
 * 与后端 /api/form/annotation/** 一一对应。
 */
import { get, post, put, del, upload, uploadDatasetFiles } from '../utils/request'

export default {
  // ---------------- 模板 ----------------
  templatePage(params) {
    return get('/template/page', params)
  },
  templateList(params) {
    return get('/template/list', params)
  },
  templateDetail(id) {
    return get(`/template/${id}`)
  },
  templateCreate(data) {
    return post('/template', data)
  },
  templateUpdate(id, data) {
    return put(`/template/${id}`, data)
  },
  templatePublish(id) {
    return post(`/template/${id}/publish`)
  },
  templateOffline(id) {
    return post(`/template/${id}/offline`)
  },
  templateRemove(id) {
    return del(`/template/${id}`)
  },

  // ---------------- 数据集 ----------------
  datasetPage(params) {
    return get('/dataset/page', params)
  },
  datasetList(params) {
    return get('/dataset/list', params)
  },
  datasetDetail(id) {
    return get(`/dataset/${id}`)
  },
  datasetCreate(data) {
    return post('/dataset', data)
  },
  datasetUpdate(id, data) {
    return put(`/dataset/${id}`, data)
  },
  datasetRemove(id) {
    return del(`/dataset/${id}`)
  },
  datasetItems(id, params) {
    return get(`/dataset/${id}/items`, params)
  },
  datasetItemAddText(id, contents) {
    return post(`/dataset/${id}/items/text`, { contents })
  },
  datasetItemUpload(id, files) {
    return uploadDatasetFiles(id, files)
  },
  datasetItemRemove(itemId) {
    return del(`/dataset/item/${itemId}`)
  },

  // ---------------- 任务 ----------------
  taskMarket(params) {
    return get('/task/market', params)
  },
  taskPage(params) {
    return get('/task/page', params)
  },
  taskMy() {
    return get('/task/my')
  },
  taskDetail(id) {
    return get(`/task/${id}`)
  },
  taskCreate(data) {
    return post('/task', data)
  },
  taskUpdate(id, data) {
    return put(`/task/${id}`, data)
  },
  taskPublish(id) {
    return post(`/task/${id}/publish`)
  },
  taskClose(id) {
    return post(`/task/${id}/close`)
  },
  taskClaim(id, count) {
    return post(`/task/${id}/claim`, { count: count || 1 })
  },
  taskItems(id, params) {
    return get(`/task/${id}/items`, params)
  },
  taskAccept(id) {
    return post(`/task/${id}/accept`)
  },

  // ---------------- 标注作业 ----------------
  workNext() {
    return get('/work/next')
  },
  workItem(itemId) {
    return get(`/work/item/${itemId}`)
  },
  workSaveDraft(itemId, draftJson) {
    return post(`/work/item/${itemId}/draft`, { draftJson })
  },
  workSubmit(itemId, resultJson) {
    return post(`/work/item/${itemId}/submit`, { resultJson })
  },
  workMyItems(params) {
    return get('/work/my-items', params)
  },

  // ---------------- 质检 ----------------
  qcPending(params) {
    return get('/qc/pending', params)
  },
  qcStats() {
    return get('/qc/stats')
  },
  qcItem(itemId) {
    return get(`/qc/item/${itemId}`)
  },
  qcRecords(itemId) {
    return get(`/qc/item/${itemId}/records`)
  },
  qcReview(itemId, data) {
    return post(`/qc/item/${itemId}/review`, data)
  },

  // ---------------- 积分 / 结算 ----------------
  walletAccount() {
    return get('/wallet/account')
  },
  walletLogs(params) {
    return get('/wallet/logs', params)
  },
  walletSettlements(params) {
    return get('/wallet/settlements', params)
  },
  settlementPage(params) {
    return get('/settlement/page', params)
  },
  settlementDetail(id) {
    return get(`/settlement/${id}`)
  },
  settlementGenerate(data) {
    return post('/settlement/generate', data)
  },
  settlementPay(id) {
    return post(`/settlement/${id}/pay`)
  },

  // ---------------- 统计 ----------------
  statsOverview() {
    return get('/stats/overview')
  },
  statsTrend(days) {
    return get('/stats/trend', { days: days || 14 })
  },
  statsTypeDistribution() {
    return get('/stats/type-distribution')
  },
  statsTopAnnotators(limit) {
    return get('/stats/top-annotators', { limit: limit || 5 })
  },
  statsTaskStatus() {
    return get('/stats/task-status')
  },

  // ---------------- 文件 ----------------
  upload
}
