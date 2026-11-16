import request from '@projectPages/avicit/form/dataGovernance/utils/request'

// ===== 数据源管理 =====
export function getDataSourceConfigs(params) { return request.get('/data-source-config/page', { params }) }
export function getAllDataSourceConfigs() { return request.get('/data-source-config/list') }
export function getDataSourceConfigById(id) { return request.get(`/data-source-config/${id}`) }
export function createDataSourceConfig(data) { return request.post('/data-source-config', data) }
export function updateDataSourceConfig(data) { return request.put('/data-source-config', data) }
export function deleteDataSourceConfig(id) { return request.delete(`/data-source-config/${id}`) }
export function testDataSourceConnection(id) { return request.post(`/data-source-config/test-connection/${id}`) }
export function getDataSourceTypes() { return request.get('/data-source-config/types') }

// ===== ETL管道管理 =====
export function getEtlPipelines(params) { return request.get('/etl-pipeline/page', { params }) }
export function getEtlPipelineById(id) { return request.get(`/etl-pipeline/${id}`) }
export function createEtlPipeline(data) { return request.post('/etl-pipeline', data) }
export function updateEtlPipeline(data) { return request.put('/etl-pipeline', data) }
export function deleteEtlPipeline(id) { return request.delete(`/etl-pipeline/${id}`) }
export function startEtlPipeline(id) { return request.post(`/etl-pipeline/${id}/start`) }
export function stopEtlPipeline(id) { return request.post(`/etl-pipeline/${id}/stop`) }
export function executeEtlPipeline(id) { return request.post(`/etl-pipeline/${id}/execute`) }
export function getEtlExecutionLogs(pipelineId, params) { return request.get(`/etl-pipeline/${pipelineId}/logs`, { params }) }
