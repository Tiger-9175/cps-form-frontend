import { get, post, put, del, upload, uploadDatasetFiles } from './dpRequest'

export default {
  health() {
    return get('/health')
  },
  config() {
    return get('/config')
  },
  dashboardOverview(params) {
    return get('/dashboard/overview', params)
  },

  datasetPage(params) {
    return get('/datasets', params)
  },
  datasetDetail(id) {
    return get(`/datasets/${id}`)
  },
  datasetCreate(data) {
    return post('/datasets', data)
  },
  datasetUpdate(id, data) {
    return put(`/datasets/${id}`, data)
  },
  datasetDisable(id) {
    return del(`/datasets/${id}`)
  },

  datasetVersions(id) {
    return get(`/datasets/${id}/versions`)
  },
  datasetVersionCreate(id, data) {
    return post(`/datasets/${id}/versions`, data || {})
  },
  datasetVersionFreeze(id, versionId) {
    return post(`/datasets/${id}/versions/${versionId}/freeze`)
  },
  datasetVersionItems(id, versionId, params) {
    return get(`/datasets/${id}/versions/${versionId}/items`, params)
  },

  datasetItems(id, params) {
    return get(`/datasets/${id}/items`, params)
  },
  datasetAddText(id, contents) {
    return post(`/datasets/${id}/items/text`, { contents })
  },
  datasetUpload(id, files) {
    return uploadDatasetFiles(id, files)
  },
  datasetItemDelete(itemId) {
    return del(`/datasets/items/${itemId}`)
  },

  labelSetPage(params) {
    return get('/label-sets', params)
  },
  labelSetDetail(id) {
    return get(`/label-sets/${id}`)
  },
  labelSetCreate(data) {
    return post('/label-sets', data)
  },
  labelSetUpdate(id, data) {
    return put(`/label-sets/${id}`, data)
  },
  labelSetPublish(id) {
    return post(`/label-sets/${id}/publish`)
  },
  labelSetOffline(id) {
    return post(`/label-sets/${id}/offline`)
  },
  labelAdd(labelSetId, data) {
    return post(`/label-sets/${labelSetId}/labels`, data)
  },
  labelUpdate(labelId, data) {
    return put(`/labels/${labelId}`, data)
  },
  labelDelete(labelId) {
    return del(`/labels/${labelId}`)
  },

  templatePage(params) {
    return get('/templates', params)
  },
  templateDetail(id) {
    return get(`/templates/${id}`)
  },
  templateCreate(data) {
    return post('/templates', data)
  },
  templateUpdate(id, data) {
    return put(`/templates/${id}`, data)
  },
  templatePublish(id) {
    return post(`/templates/${id}/publish`)
  },
  templateOffline(id) {
    return post(`/templates/${id}/offline`)
  },
  guidelineCreate(templateId, data) {
    return post(`/templates/${templateId}/guidelines`, data)
  },
  guidelines(templateId) {
    return get(`/templates/${templateId}/guidelines`)
  },
  guidelineUpdate(id, data) {
    return put(`/guidelines/${id}`, data)
  },
  guidelinePublish(id) {
    return post(`/guidelines/${id}/publish`)
  },
  guidelineOffline(id) {
    return post(`/guidelines/${id}/offline`)
  },

  taskPage(params) {
    return get('/tasks', params)
  },
  taskTypeSummary(params) {
    return get('/tasks/type-summary', params)
  },
  taskDetail(id) {
    return get(`/tasks/${id}`)
  },
  taskCreate(data) {
    return post('/tasks', data)
  },
  taskPublish(id) {
    return post(`/tasks/${id}/publish`)
  },
  taskClose(id) {
    return post(`/tasks/${id}/close`)
  },
  taskWorkItems(id, params) {
    return get(`/tasks/${id}/work-items`, params)
  },

  poolWorkItems(params) {
    return get('/work-items/pool', params)
  },
  poolWorkItemsSummary(params) {
    return get('/work-items/pool/summary', params)
  },
  myWorkItems(params) {
    return get('/work-items/mine', params)
  },
  myWorkItemsSummary(params) {
    return get('/work-items/mine/summary', params)
  },
  claimWorkItem(id) {
    return post(`/work-items/${id}/claim`)
  },
  saveDraft(id, draftJson) {
    return put(`/work-items/${id}/draft`, { draftJson })
  },
  submitWorkItem(id, resultJson) {
    return post(`/work-items/${id}/submit`, { resultJson })
  },
  workItemSubmissions(id) {
    return get(`/work-items/${id}/submissions`)
  },
  workItemEvents(id) {
    return get(`/work-items/${id}/events`)
  },

  qcPending(params) {
    return get('/qc/pending', params)
  },
  qcPendingSummary(params) {
    return get('/qc/pending/summary', params)
  },
  qcReview(id, data) {
    return post(`/qc/work-items/${id}/review`, data)
  },
  qcAccept(id) {
    return post(`/qc/work-items/${id}/accept`)
  },

  releasePage(params) {
    return get('/releases', params)
  },
  releaseDetail(id) {
    return get(`/releases/${id}`)
  },
  releaseCreate(data) {
    return post('/releases', data)
  },
  releasePublish(id) {
    return post(`/releases/${id}/publish`)
  },
  releaseDeprecate(id) {
    return post(`/releases/${id}/deprecate`)
  },
  releaseItems(id, params) {
    return get(`/releases/${id}/items`, params)
  },
  releaseExports(id) {
    return get(`/releases/${id}/exports`)
  },
  releaseExport(id, format) {
    return post(`/releases/${id}/export?format=${encodeURIComponent(format || 'JSONL')}`)
  },

  evalSetPage(params) {
    return get('/eval-sets', params)
  },
  evalSetDetail(id) {
    return get(`/eval-sets/${id}`)
  },
  evalSetCreate(data) {
    return post('/eval-sets', data)
  },
  evalSetPublish(id) {
    return post(`/eval-sets/${id}/publish`)
  },

  kbPackagePage(params) {
    return get('/packages/kb', params)
  },
  kbPackageCreate(data) {
    return post('/packages/kb', data)
  },
  trainingPackagePage(params) {
    return get('/packages/training', params)
  },
  trainingPackageCreate(data) {
    return post('/packages/training', data)
  },

  feedbackPage(params) {
    return get('/feedback', params)
  },
  feedbackDetail(id) {
    return get(`/feedback/${id}`)
  },
  feedbackCreate(data) {
    return post('/feedback', data)
  },
  feedbackUpdate(id, data) {
    return put(`/feedback/${id}`, data)
  },
  feedbackTriage(id, data) {
    return post(`/feedback/${id}/triage`, data)
  },
  feedbackFix(id) {
    return post(`/feedback/${id}/fix`)
  },
  feedbackClose(id) {
    return post(`/feedback/${id}/close`)
  },
  feedbackClusters() {
    return get('/feedback/clusters')
  },
  feedbackClusterCreate(data) {
    return post('/feedback/clusters', data)
  },

  lineagePage(params) {
    return get('/lineage', params)
  },
  auditPage(params) {
    return get('/audit', params)
  },

  workbenchSchema(id) {
    return get(`/work-items/${id}/schema`)
  },
  workItemPeers(id) {
    return get(`/work-items/${id}/peers`)
  },
  arbitrate(id, data) {
    return post(`/qc/work-items/${id}/arbitrate`, data)
  },

  myPointAccount() {
    return get('/points/mine')
  },
  myPointLogs(params) {
    return get('/points/logs', params)
  },
  settlementPage(params) {
    return get('/settlements', params)
  },
  settlementCreate(data) {
    return post('/settlements', data || {})
  },
  settlementPay(id) {
    return post(`/settlements/${id}/pay`)
  },
  settlementItems(id) {
    return get(`/settlements/${id}/items`)
  },

  evalTargets() {
    return get('/eval-targets')
  },
  evalTargetCreate(data) {
    return post('/eval-targets', data)
  },
  evalSetRuns(id) {
    return get(`/eval-sets/${id}/runs`)
  },
  evalRunCreate(id, data) {
    return post(`/eval-sets/${id}/runs`, data || {})
  },
  evalRunResults(id) {
    return get(`/eval-runs/${id}/results`)
  },
  kbSync(id, data) {
    return post(`/packages/kb/${id}/sync`, data || {})
  },
  kbSyncs(id) {
    return get(`/packages/kb/${id}/syncs`)
  },

  upload
}
