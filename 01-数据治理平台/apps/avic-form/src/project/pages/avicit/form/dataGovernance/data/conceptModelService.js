/**
 * 概念模型前端数据服务
 *
 * 三层建模体系第一层 — 概念模型管理
 * 提供概念模型、概念实体、实体关系的 CRUD 和派生逻辑模型功能
 *
 * @author Data_Governance Team
 * @since 2026-08-12
 */
import { get, post, put, del } from '../utils/request'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'
import { normalizePage } from '../utils/pageResult'

// ==================== Mock 数据 ====================

const MOCK_CONCEPT_MODELS = [
  {
    id: 1, modelName: '飞行域概念模型', subjectArea: '飞行域',
    businessDomainId: 1, businessDomainName: '飞行运营域',
    description: '覆盖航班、航段、机场等核心飞行业务实体的概念模型',
    status: 'PUBLISHED', createBy: 'admin', createTime: '2026-08-01 10:00:00', updateTime: '2026-08-01 10:00:00',
    entities: [
      { id: 1, modelId: 1, entityName: '航班', entityCode: 'FLIGHT', businessTermName: '航班', description: '一个航班班次', sortOrder: 1, createBy: 'admin', createTime: '2026-08-01 10:00:00' },
      { id: 2, modelId: 1, entityName: '航段', entityCode: 'FLIGHT_SEGMENT', businessTermName: '航段', description: '航班中的一个航段', sortOrder: 2, createBy: 'admin', createTime: '2026-08-01 10:00:00' },
      { id: 3, modelId: 1, entityName: '机场', entityCode: 'AIRPORT', businessTermName: '机场', description: '起降机场', sortOrder: 3, createBy: 'admin', createTime: '2026-08-01 10:00:00' },
      { id: 4, modelId: 1, entityName: '机型', entityCode: 'AIRCRAFT', businessTermName: '机型', description: '执飞机型', sortOrder: 4, createBy: 'admin', createTime: '2026-08-01 10:00:00' }
    ],
    relations: [
      { id: 1, modelId: 1, sourceEntityId: 1, sourceEntityName: '航班', targetEntityId: 2, targetEntityName: '航段', relationType: 'ONE_TO_MANY', relationName: '包含航段', cardinality: '1:N', description: '一个航班包含多个航段', createBy: 'admin', createTime: '2026-08-01 10:00:00' },
      { id: 2, modelId: 1, sourceEntityId: 2, sourceEntityName: '航段', targetEntityId: 3, targetEntityName: '机场', relationType: 'MANY_TO_MANY', relationName: '起降机场', cardinality: 'M:N', description: '航段涉及出发和到达机场', createBy: 'admin', createTime: '2026-08-01 10:00:00' },
      { id: 3, modelId: 1, sourceEntityId: 1, sourceEntityName: '航班', targetEntityId: 4, targetEntityName: '机型', relationType: 'ONE_TO_ONE', relationName: '执飞机型', cardinality: '1:1', description: '一个航班对应一个执飞机型', createBy: 'admin', createTime: '2026-08-01 10:00:00' }
    ]
  },
  {
    id: 2, modelName: '客舱服务概念模型', subjectArea: '客舱域',
    businessDomainId: 2, businessDomainName: '客舱服务域',
    description: '旅客、订单、 seat 等客舱服务业务实体',
    status: 'DRAFT', createBy: 'admin', createTime: '2026-08-05 14:00:00', updateTime: '2026-08-05 14:00:00',
    entities: [
      { id: 5, modelId: 2, entityName: '旅客', entityCode: 'PASSENGER', businessTermName: '旅客', description: '乘机旅客', sortOrder: 1, createBy: 'admin', createTime: '2026-08-05 14:00:00' },
      { id: 6, modelId: 2, entityName: '订单', entityCode: 'ORDER', businessTermName: '订单', description: '购票订单', sortOrder: 2, createBy: 'admin', createTime: '2026-08-05 14:00:00' },
      { id: 7, modelId: 2, entityName: '座位', entityCode: 'SEAT', businessTermName: '座位', description: '客舱座位', sortOrder: 3, createBy: 'admin', createTime: '2026-08-05 14:00:00' }
    ],
    relations: [
      { id: 4, modelId: 2, sourceEntityId: 6, sourceEntityName: '订单', targetEntityId: 5, targetEntityName: '旅客', relationType: 'ONE_TO_ONE', relationName: '关联旅客', cardinality: '1:1', description: '一个订单对应一个旅客', createBy: 'admin', createTime: '2026-08-05 14:00:00' },
      { id: 5, modelId: 2, sourceEntityId: 5, sourceEntityName: '旅客', targetEntityId: 7, targetEntityName: '座位', relationType: 'ONE_TO_ONE', relationName: '分配座位', cardinality: '1:1', description: '一个旅客分配一个座位', createBy: 'admin', createTime: '2026-08-05 14:00:00' }
    ]
  }
]

let mockIdCounter = 100

// ==================== Service 方法 ====================

export default {

  // ====== 概念模型 CRUD ======

  /** 分页查询概念模型列表 */
  async list(params = {}) {
    if (USE_MOCK_DATA) {
      let list = MOCK_CONCEPT_MODELS.map(m => ({ ...m }))
      if (params.keyword) {
        const kw = params.keyword.toLowerCase()
        list = list.filter(m => m.modelName.toLowerCase().includes(kw))
      }
      if (params.subjectArea) {
        list = list.filter(m => m.subjectArea === params.subjectArea)
      }
      if (params.status) {
        list = list.filter(m => m.status === params.status)
      }
      return { data: list, total: list.length }
    }
    const res = await get('/concept-model/page', params)
    return normalizePage(res)
  },

  /** 获取概念模型详情（含实体和关系） */
  async getDetail(id) {
    if (USE_MOCK_DATA) {
      const model = MOCK_CONCEPT_MODELS.find(m => m.id === Number(id))
      return model ? JSON.parse(JSON.stringify(model)) : null
    }
    const res = await get(`/concept-model/${id}`)
    return res.data || null
  },

  /** 创建概念模型 */
  async create(data) {
    if (USE_MOCK_DATA) {
      const newModel = {
        ...data,
        id: ++mockIdCounter,
        status: 'DRAFT',
        entities: [],
        relations: [],
        createBy: data.createBy || 'admin',
        createTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
        updateTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
      }
      MOCK_CONCEPT_MODELS.unshift(newModel)
      return { success: true, data: newModel }
    }
    const res = await post('/concept-model', data)
    return res
  },

  /** 更新概念模型 */
  async update(data) {
    if (USE_MOCK_DATA) {
      const idx = MOCK_CONCEPT_MODELS.findIndex(m => m.id === data.id)
      if (idx !== -1) {
        MOCK_CONCEPT_MODELS[idx] = { ...MOCK_CONCEPT_MODELS[idx], ...data, updateTime: new Date().toISOString().replace('T', ' ').substring(0, 19) }
        return { success: true }
      }
      return { success: false, message: '模型不存在' }
    }
    const res = await put('/concept-model', data)
    return res
  },

  /** 删除概念模型 */
  async remove(id) {
    if (USE_MOCK_DATA) {
      const idx = MOCK_CONCEPT_MODELS.findIndex(m => m.id === Number(id))
      if (idx !== -1) {
        MOCK_CONCEPT_MODELS.splice(idx, 1)
        return { success: true }
      }
      return { success: false, message: '模型不存在' }
    }
    const res = await del(`/concept-model/${id}`)
    return res
  },

  // ====== 概念实体 CRUD ======

  /** 新增实体 */
  async createEntity(modelId, data) {
    if (USE_MOCK_DATA) {
      const model = MOCK_CONCEPT_MODELS.find(m => m.id === Number(modelId))
      if (!model) return { success: false, message: '模型不存在' }
      const newEntity = {
        ...data,
        id: ++mockIdCounter,
        modelId: Number(modelId),
        sortOrder: data.sortOrder || (model.entities.length + 1),
        createBy: 'admin',
        createTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
      }
      model.entities.push(newEntity)
      return { success: true, data: newEntity }
    }
    // 生产模式：实体管理通过模型更新接口
    return post('/concept-model/entities', { modelId, ...data })
  },

  /** 更新实体 */
  async updateEntity(modelId, data) {
    if (USE_MOCK_DATA) {
      const model = MOCK_CONCEPT_MODELS.find(m => m.id === Number(modelId))
      if (!model) return { success: false, message: '模型不存在' }
      const idx = model.entities.findIndex(e => e.id === data.id)
      if (idx !== -1) {
        model.entities[idx] = { ...model.entities[idx], ...data }
        return { success: true }
      }
      return { success: false, message: '实体不存在' }
    }
    return put('/concept-model/entities', { modelId, ...data })
  },

  /** 删除实体 */
  async removeEntity(modelId, entityId) {
    if (USE_MOCK_DATA) {
      const model = MOCK_CONCEPT_MODELS.find(m => m.id === Number(modelId))
      if (!model) return { success: false, message: '模型不存在' }
      model.entities = model.entities.filter(e => e.id !== Number(entityId))
      // 同时删除关联的关系
      model.relations = model.relations.filter(r => r.sourceEntityId !== Number(entityId) && r.targetEntityId !== Number(entityId))
      return { success: true }
    }
    return del(`/concept-model/entities/${entityId}`)
  },

  // ====== 实体关系 CRUD ======

  /** 新增关系 */
  async createRelation(modelId, data) {
    if (USE_MOCK_DATA) {
      const model = MOCK_CONCEPT_MODELS.find(m => m.id === Number(modelId))
      if (!model) return { success: false, message: '模型不存在' }
      const newRelation = {
        ...data,
        id: ++mockIdCounter,
        modelId: Number(modelId),
        createBy: 'admin',
        createTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
      }
      model.relations.push(newRelation)
      return { success: true, data: newRelation }
    }
    return post('/concept-model/relations', { modelId, ...data })
  },

  /** 更新关系 */
  async updateRelation(modelId, data) {
    if (USE_MOCK_DATA) {
      const model = MOCK_CONCEPT_MODELS.find(m => m.id === Number(modelId))
      if (!model) return { success: false, message: '模型不存在' }
      const idx = model.relations.findIndex(r => r.id === data.id)
      if (idx !== -1) {
        model.relations[idx] = { ...model.relations[idx], ...data }
        return { success: true }
      }
      return { success: false, message: '关系不存在' }
    }
    return put('/concept-model/relations', { modelId, ...data })
  },

  /** 删除关系 */
  async removeRelation(modelId, relationId) {
    if (USE_MOCK_DATA) {
      const model = MOCK_CONCEPT_MODELS.find(m => m.id === Number(modelId))
      if (!model) return { success: false, message: '模型不存在' }
      model.relations = model.relations.filter(r => r.id !== Number(relationId))
      return { success: true }
    }
    return del(`/concept-model/relations/${relationId}`)
  },

  // ====== 派生逻辑模型 ======

  /** 派生为逻辑模型 */
  async deriveToLogical(conceptModelId, logicalModelName, layerCode, createdBy = 'admin') {
    if (USE_MOCK_DATA) {
      return { success: true, data: { id: ++mockIdCounter }, message: 'Mock 派生成功' }
    }
    const res = await post(`/concept-model/${conceptModelId}/derive-to-logical`, null, {
      params: { logicalModelName, layerCode, createdBy }
    })
    return res
  }
}
