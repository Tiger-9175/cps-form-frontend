/**
 * 逻辑模型前端数据服务
 *
 * 三层建模体系第二层 — 逻辑模型管理
 * 提供逻辑模型、逻辑表、逻辑字段、逻辑关系、逻辑标签的 CRUD 和派生物理模型功能
 *
 * @author Data_Governance Team
 * @since 2026-08-12
 */
import { get, post, put, del } from '../utils/request'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'
import { normalizePage } from '../utils/pageResult'

// ==================== Mock 数据 ====================

const MOCK_LOGICAL_MODELS = [
  {
    id: 1, modelName: '飞行域逻辑模型_DWD', conceptModelId: 1, conceptModelName: '飞行域概念模型',
    layerCode: 'DWD', businessDomainId: 1, businessDomainName: '飞行运营域',
    assetCategoryCode: 'STRUCT_FLIGHT', assetCategoryName: '飞行结构数据',
    ownerUser: '张航', description: '飞行域 DWD 明细层逻辑模型，由概念模型派生',
    status: 'PUBLISHED', normalizationLevel: '3NF',
    createBy: 'admin', createTime: '2026-08-02 10:00:00', updateTime: '2026-08-02 10:00:00',
    tables: [
      {
        id: 1, modelId: 1, sourceEntityId: 1, sourceEntityName: '航班',
        tableName: 'dwd_flight', tableAlias: '航班明细表', description: '航班维度明细',
        sortOrder: 1, createBy: 'admin', createTime: '2026-08-02 10:00:00',
        fields: [
          { id: 1, tableId: 1, fieldName: 'flight_id', fieldAlias: '航班ID', abstractType: 'STRING', fieldLength: 32, isPrimaryKey: 1, isForeignKey: 0, isNullable: 0, businessRule: '', description: '主键', anchorKey: 'FLIGHT_RECORD.RECORD_ID', sortOrder: 1 },
          { id: 2, tableId: 1, fieldName: 'flight_no', fieldAlias: '航班号', abstractType: 'STRING', fieldLength: 10, isPrimaryKey: 0, isForeignKey: 0, isNullable: 0, businessRule: '格式：CA####', description: '航班号', anchorKey: 'FLIGHT_RECORD.FLIGHT_NO', sortOrder: 2 },
          { id: 3, tableId: 1, fieldName: 'aircraft_id', fieldAlias: '机型ID', abstractType: 'INTEGER', fieldLength: 10, isPrimaryKey: 0, isForeignKey: 1, isNullable: 0, businessRule: '', description: '关联机型', sortOrder: 3 },
          { id: 4, tableId: 1, fieldName: 'flight_date', fieldAlias: '航班日期', abstractType: 'DATE', isPrimaryKey: 0, isForeignKey: 0, isNullable: 0, businessRule: '', description: '执飞日期', sortOrder: 4 },
          { id: 5, tableId: 1, fieldName: 'status', fieldAlias: '状态', abstractType: 'STRING', fieldLength: 20, isPrimaryKey: 0, isForeignKey: 0, isNullable: 1, businessRule: 'SCHEDULED/DEPARTED/ARRIVED/CANCELLED', description: '航班状态', sortOrder: 5 }
        ],
        tags: [
          { id: 1, tableId: 1, tagType: 'BUSINESS', tagCode: 'TAG_CORE', tagName: '核心资产', tagColor: 'red', sortOrder: 1 },
          { id: 2, tableId: 1, tagType: 'TECHNICAL', tagCode: 'TAG_HOT', tagName: '高频访问', tagColor: 'green', sortOrder: 2 }
        ]
      },
      {
        id: 2, modelId: 1, sourceEntityId: 2, sourceEntityName: '航段',
        tableName: 'dwd_flight_segment', tableAlias: '航段明细表', description: '航班航段明细',
        sortOrder: 2, createBy: 'admin', createTime: '2026-08-02 10:00:00',
        fields: [
          { id: 6, tableId: 2, fieldName: 'segment_id', fieldAlias: '航段ID', abstractType: 'STRING', fieldLength: 32, isPrimaryKey: 1, isForeignKey: 0, isNullable: 0, description: '主键', sortOrder: 1 },
          { id: 7, tableId: 2, fieldName: 'flight_id', fieldAlias: '航班ID', abstractType: 'STRING', fieldLength: 32, isPrimaryKey: 0, isForeignKey: 1, isNullable: 0, description: '关联航班', sortOrder: 2 },
          { id: 8, tableId: 2, fieldName: 'seq_no', fieldAlias: '航段序号', abstractType: 'INTEGER', fieldLength: 2, isPrimaryKey: 0, isForeignKey: 0, isNullable: 0, description: '航段顺序', sortOrder: 3 },
          { id: 9, tableId: 2, fieldName: 'dep_airport', fieldAlias: '出发机场', abstractType: 'STRING', fieldLength: 5, isPrimaryKey: 0, isForeignKey: 1, isNullable: 0, description: 'IATA机场码', sortOrder: 4 },
          { id: 10, tableId: 2, fieldName: 'arr_airport', fieldAlias: '到达机场', abstractType: 'STRING', fieldLength: 5, isPrimaryKey: 0, isForeignKey: 1, isNullable: 0, description: 'IATA机场码', sortOrder: 5 }
        ],
        tags: [
          { id: 3, tableId: 2, tagType: 'BUSINESS', tagCode: 'TAG_IMPORTANT', tagName: '重要资产', tagColor: 'orange', sortOrder: 1 }
        ]
      }
    ],
    relations: [
      { id: 1, modelId: 1, sourceTableId: 2, sourceTableName: 'dwd_flight_segment', sourceFieldId: 7, sourceFieldName: 'flight_id', targetTableId: 1, targetTableName: 'dwd_flight', targetFieldId: 1, targetFieldName: 'flight_id', relationType: 'FOREIGN_KEY', relationName: '航段关联航班', description: '' }
    ]
  }
]

let mockIdCounter = 100

// 抽象类型定义
export const ABSTRACT_TYPES = [
  { value: 'STRING', label: 'STRING — 字符串', oracleType: 'VARCHAR2', defaultLength: 255 },
  { value: 'TEXT', label: 'TEXT — 大文本', oracleType: 'CLOB', defaultLength: null },
  { value: 'INTEGER', label: 'INTEGER — 整数', oracleType: 'NUMBER', defaultLength: 10 },
  { value: 'DECIMAL', label: 'DECIMAL — 小数', oracleType: 'NUMBER', defaultLength: 15, defaultScale: 2 },
  { value: 'BOOLEAN', label: 'BOOLEAN — 布尔', oracleType: 'NUMBER', defaultLength: 1 },
  { value: 'DATE', label: 'DATE — 日期', oracleType: 'DATE', defaultLength: null },
  { value: 'TIMESTAMP', label: 'TIMESTAMP — 时间戳', oracleType: 'TIMESTAMP', defaultLength: null },
  { value: 'BINARY', label: 'BINARY — 二进制', oracleType: 'BLOB', defaultLength: null }
]

// ==================== Service 方法 ====================

export default {

  // ====== 逻辑模型 CRUD ======

  /** 分页查询逻辑模型列表 */
  async list(params = {}) {
    if (USE_MOCK_DATA) {
      let list = MOCK_LOGICAL_MODELS.map(m => ({ ...m, tables: undefined, relations: undefined }))
      if (params.keyword) {
        const kw = params.keyword.toLowerCase()
        list = list.filter(m => m.modelName.toLowerCase().includes(kw))
      }
      if (params.layerCode) {
        list = list.filter(m => m.layerCode === params.layerCode)
      }
      if (params.conceptModelId) {
        list = list.filter(m => m.conceptModelId === Number(params.conceptModelId))
      }
      return { data: list, total: list.length }
    }
    const res = await get('/logical-model/page', params)
    return normalizePage(res)
  },

  /** 获取逻辑模型详情（含表、字段、关系、标签） */
  async getDetail(id) {
    if (USE_MOCK_DATA) {
      const model = MOCK_LOGICAL_MODELS.find(m => m.id === Number(id))
      if (!model) return null
      const clone = JSON.parse(JSON.stringify(model))
      // Phase 5 方向4：为每个字段补齐 anchorKey 默认值，保证 Vue 2 响应式绑定
      ;(clone.tables || []).forEach(t => {
        (t.fields || []).forEach(f => {
          if (f.anchorKey === undefined) f.anchorKey = ''
        })
      })
      return clone
    }
    const res = await get(`/logical-model/${id}`)
    return res.data || null
  },

  /** 创建逻辑模型 */
  async create(data) {
    if (USE_MOCK_DATA) {
      const newModel = {
        ...data,
        id: ++mockIdCounter,
        status: 'DRAFT',
        normalizationLevel: '3NF',
        tables: [],
        relations: [],
        createBy: data.createBy || 'admin',
        createTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
        updateTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
      }
      MOCK_LOGICAL_MODELS.unshift(newModel)
      return { success: true, data: newModel }
    }
    const res = await post('/logical-model', data)
    return res
  },

  /** 更新逻辑模型 */
  async update(data) {
    if (USE_MOCK_DATA) {
      const idx = MOCK_LOGICAL_MODELS.findIndex(m => m.id === data.id)
      if (idx !== -1) {
        MOCK_LOGICAL_MODELS[idx] = { ...MOCK_LOGICAL_MODELS[idx], ...data, updateTime: new Date().toISOString().replace('T', ' ').substring(0, 19) }
        return { success: true }
      }
      return { success: false, message: '模型不存在' }
    }
    const res = await put('/logical-model', data)
    return res
  },

  /** 删除逻辑模型 */
  async remove(id) {
    if (USE_MOCK_DATA) {
      const idx = MOCK_LOGICAL_MODELS.findIndex(m => m.id === Number(id))
      if (idx !== -1) {
        MOCK_LOGICAL_MODELS.splice(idx, 1)
        return { success: true }
      }
      return { success: false, message: '模型不存在' }
    }
    const res = await del(`/logical-model/${id}`)
    return res
  },

  // ====== 逻辑表 CRUD ======

  /** 新增逻辑表 */
  async createTable(modelId, data) {
    if (USE_MOCK_DATA) {
      const model = MOCK_LOGICAL_MODELS.find(m => m.id === Number(modelId))
      if (!model) return { success: false, message: '模型不存在' }
      const newTable = {
        ...data,
        id: ++mockIdCounter,
        modelId: Number(modelId),
        sortOrder: data.sortOrder || ((model.tables || []).length + 1),
        fields: [],
        tags: [],
        createBy: 'admin',
        createTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
      }
      if (!model.tables) model.tables = []
      model.tables.push(newTable)
      return { success: true, data: newTable }
    }
    return post('/logical-model/tables', { modelId, ...data })
  },

  /** 更新逻辑表 */
  async updateTable(modelId, data) {
    if (USE_MOCK_DATA) {
      const model = MOCK_LOGICAL_MODELS.find(m => m.id === Number(modelId))
      if (!model) return { success: false, message: '模型不存在' }
      const idx = (model.tables || []).findIndex(t => t.id === data.id)
      if (idx !== -1) {
        model.tables[idx] = { ...model.tables[idx], ...data }
        return { success: true }
      }
      return { success: false, message: '表不存在' }
    }
    return put('/logical-model/tables', { modelId, ...data })
  },

  /** 删除逻辑表 */
  async removeTable(modelId, tableId) {
    if (USE_MOCK_DATA) {
      const model = MOCK_LOGICAL_MODELS.find(m => m.id === Number(modelId))
      if (!model) return { success: false, message: '模型不存在' }
      model.tables = (model.tables || []).filter(t => t.id !== Number(tableId))
      return { success: true }
    }
    return del(`/logical-model/tables/${tableId}`)
  },

  // ====== 逻辑字段 CRUD ======

  /** 保存表的全部字段（批量覆盖） */
  async saveFields(modelId, tableId, fields) {
    if (USE_MOCK_DATA) {
      const model = MOCK_LOGICAL_MODELS.find(m => m.id === Number(modelId))
      if (!model) return { success: false, message: '模型不存在' }
      const table = (model.tables || []).find(t => t.id === Number(tableId))
      if (!table) return { success: false, message: '表不存在' }
      table.fields = fields.map((f, i) => ({
        ...f,
        id: f.id || ++mockIdCounter,
        tableId: Number(tableId),
        sortOrder: i + 1
      }))
      return { success: true, data: table.fields }
    }
    return put(`/logical-model/tables/${tableId}/fields`, fields)
  },

  // ====== 逻辑标签 CRUD ======

  /** 保存表的全部标签（批量覆盖） */
  async saveTags(modelId, tableId, tags) {
    if (USE_MOCK_DATA) {
      const model = MOCK_LOGICAL_MODELS.find(m => m.id === Number(modelId))
      if (!model) return { success: false, message: '模型不存在' }
      const table = (model.tables || []).find(t => t.id === Number(tableId))
      if (!table) return { success: false, message: '表不存在' }
      table.tags = tags.map((t, i) => ({
        ...t,
        id: t.id || ++mockIdCounter,
        tableId: Number(tableId),
        sortOrder: i + 1
      }))
      return { success: true, data: table.tags }
    }
    return put(`/logical-model/tables/${tableId}/tags`, tags)
  },

  // ====== 派生物理模型 ======

  /** 派生为物理模型 */
  async deriveToPhysical(logicalModelId, physicalModelName, createdBy = 'admin') {
    if (USE_MOCK_DATA) {
      return { success: true, data: { id: ++mockIdCounter }, message: 'Mock 派生成功' }
    }
    const res = await post(`/logical-model/${logicalModelId}/derive-to-physical`, null, {
      params: { physicalModelName, createdBy }
    })
    return res
  }
}
