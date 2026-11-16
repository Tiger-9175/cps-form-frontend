import request from '@projectPages/avicit/form/dataGovernance/utils/request'

// ===== 数据产权登记 =====
export function getDataPropertyRights(params) { return request.get('/data-property-right/page', { params }) }
export function getAllDataPropertyRights() { return request.get('/data-property-right/list') }
export function getDataPropertyRightById(id) { return request.get(`/data-property-right/${id}`) }
export function createDataPropertyRight(data) { return request.post('/data-property-right', data) }
export function updateDataPropertyRight(data) { return request.put('/data-property-right', data) }
export function deleteDataPropertyRight(id) { return request.delete(`/data-property-right/${id}`) }
export function getRightsByObject(type, objectId) { return request.get('/data-property-right/list', { params: { dataObjectType: type, dataObjectId: objectId } }) }
export function getRightsByHolder(holder) { return request.get('/data-property-right/list', { params: { rightHolder: holder } }) }
export function getPropertyRightLogs(rightId) { return request.get('/data-property-right-log/list', { params: { rightId } }) }

// ===== 数据价值评估 =====
export function getValueAssessments(params) { return request.get('/data-value-assessment/page', { params }) }
export function getValueAssessmentById(id) { return request.get(`/data-value-assessment/${id}`) }
export function triggerValueAssessment(data) { return request.post('/data-value-assessment', data) }
export function getValueHistory(objectType, objectId) { return request.get('/data-value-assessment/list', { params: { dataObjectType: objectType, dataObjectId: objectId } }) }

// ===== 资产运营 =====
export function getAssetOverview() { return request.get('/data-value-assessment/list') }
export function getHotRanking(top) { return request.get('/data-value-assessment/list', { params: { top: top || 10 } }) }
