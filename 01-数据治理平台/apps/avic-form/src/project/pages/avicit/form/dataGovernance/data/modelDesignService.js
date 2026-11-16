/**
 * 数据建模平台服务
 *
 * V5.2 阶段2 - 对接后端 ModelDesignController API
 * Mock 模式：从 mock/data.js 的 modelDesignList 派生数据
 */

// [迁移] 移除未使用的 Node 内置 querystring 依赖（avic 无此包，源码中 qs 从未被使用）
import { get, post, put, del } from '../utils/request'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'
import * as mockData from '@projectPages/avicit/form/dataGovernance/mock/data'

// ============ Mock 模式 ============

let mockModelsCache = null
let mockNextId = 100
let mockVersionsStore = {} // { modelId: [versions] }

function getMockModels() {
  if (mockModelsCache !== null) return mockModelsCache
  mockModelsCache = (mockData.modelDesignList || []).map(m => ({ ...m }))
  return mockModelsCache
}

function resetMock() {
  mockModelsCache = mockData.modelDesignList
    ? mockData.modelDesignList.map(m => {
        const clone = JSON.parse(JSON.stringify(m))
        clone.tables = (clone.tables || []).map(t => {
          const tc = { ...t }
          tc.fields = (tc.fields || []).map(f => ({ ...f }))
          return tc
        })
        return clone
      })
    : []
}

export default {
  // ====== 模型 CRUD ======

  async list(keyword, layerCode, status) {
    if (USE_MOCK_DATA) return getMockModels()
    const params = {}
    if (keyword) params.keyword = keyword
    if (layerCode) params.layerCode = layerCode
    if (status) params.status = status
    const res = await get('/model/list', params)
    return res.data || []
  },

  async getById(id) {
    if (USE_MOCK_DATA) {
      const found = getMockModels().find(m => m.id === id)
      if (!found) return null
      const clone = JSON.parse(JSON.stringify(found))
      // Phase 5 方向4：为物理字段补齐 anchorKey 默认值，保证 Vue 2 响应式绑定
      ;(clone.tables || []).forEach(t => {
        (t.fields || []).forEach(f => {
          if (f.anchorKey === undefined) f.anchorKey = ''
        })
      })
      return clone
    }
    const res = await get(`/model/${id}`)
    return res.data || null
  },

  async create(model, createdBy) {
    if (USE_MOCK_DATA) {
      const m = { ...model, id: ++mockNextId, status: 'DRAFT', currentVersion: 0, tables: [], createTime: new Date().toISOString() }
      getMockModels().unshift(m)
      return m
    }
    const res = await post(`/model?createdBy=${encodeURIComponent(createdBy || 'admin')}`, model)
    return res.data
  },

  async update(id, model) {
    if (USE_MOCK_DATA) {
      const idx = getMockModels().findIndex(m => m.id === id)
      if (idx >= 0) {
        Object.assign(getMockModels()[idx], model)
        getMockModels()[idx].status = 'DRAFT'
      }
      return true
    }
    await put(`/model/${id}`, model)
  },

  async delete(id) {
    if (USE_MOCK_DATA) {
      mockModelsCache = getMockModels().filter(m => m.id !== id)
      return true
    }
    await del(`/model/${id}`)
  },

  // ====== 表/字段 ======

  async getTables(modelId) {
    if (USE_MOCK_DATA) {
      const model = getMockModels().find(m => m.id === modelId)
      return model ? (model.tables || []) : []
    }
    const res = await get(`/model/${modelId}/tables`)
    return res.data || []
  },

  async addTable(modelId, table) {
    if (USE_MOCK_DATA) {
      const model = getMockModels().find(m => m.id === modelId)
      if (model) {
        const t = { ...table, id: ++mockNextId, modelId, fields: [] }
        if (!model.tables) model.tables = []
        model.tables.push(t)
        model.status = 'DRAFT'
        return t
      }
    }
    const res = await post(`/model/${modelId}/tables`, table)
    return res.data
  },

  async updateTable(tableId, table) {
    if (USE_MOCK_DATA) return true
    await put(`/model/tables/${tableId}`, table)
  },

  async deleteTable(tableId, modelId) {
    if (USE_MOCK_DATA) {
      const model = getMockModels().find(m => m.id === modelId)
      if (model) {
        model.status = 'DRAFT'
        if (model.tables) model.tables = model.tables.filter(t => t.id !== tableId)
      }
      return true
    }
    await del(`/model/tables/${tableId}`)
  },

  async saveFields(tableId, fields) {
    if (USE_MOCK_DATA) {
      for (const model of getMockModels()) {
        for (const t of (model.tables || [])) {
          if (t.id === tableId) {
            t.fields = fields.map((f, i) => ({ ...f, id: f.id || ++mockNextId, tableId, sortOrder: i + 1 }))
            model.status = 'DRAFT'
            return t.fields
          }
        }
      }
      return []
    }
    const res = await put(`/model/tables/${tableId}/fields`, fields)
    return res.data || []
  },

  async addField(tableId, field) {
    if (USE_MOCK_DATA) {
      const f = { ...field, id: ++mockNextId, tableId }
      for (const model of getMockModels()) {
        for (const t of (model.tables || [])) {
          if (t.id === tableId) {
            if (!t.fields) t.fields = []
            t.fields.push(f)
            return f
          }
        }
      }
    }
    const res = await post(`/model/tables/${tableId}/fields`, field)
    return res.data
  },

  async deleteField(fieldId, tableId) {
    if (USE_MOCK_DATA) {
      for (const model of getMockModels()) {
        for (const t of (model.tables || [])) {
          if (t.id === tableId && t.fields) {
            t.fields = t.fields.filter(f => f.id !== fieldId)
            return true
          }
        }
      }
    }
    await del(`/model/fields/${fieldId}`)
  },

  // ====== 标签体系（继承自逻辑模型，只读展示） ======

  async getTags(tableId) {
    if (USE_MOCK_DATA) return []
    const res = await get(`/model/tables/${tableId}/tags`)
    return res.data || []
  },

  // ====== 校验 ======

  async validate(modelId) {
    if (USE_MOCK_DATA) return []
    const res = await get(`/model/${modelId}/validate`)
    return res.data || []
  },

  async validateFlow(modelId) {
    if (USE_MOCK_DATA) return []
    const res = await get(`/model/${modelId}/validate-flow`)
    return res.data || []
  },

  // ====== DDL & 发布 ======

  async generateDDL(modelId) {
    if (USE_MOCK_DATA) {
      const model = getMockModels().find(m => m.id === modelId)
      if (!model) return ''
      let ddl = `-- 模型: ${model.modelName} (${model.layerCode})\n`
      for (const t of (model.tables || [])) {
        ddl += `\nCREATE TABLE ${t.tableName} (\n`
        const pkCols = []
        for (let i = 0; i < (t.fields || []).length; i++) {
          const f = t.fields[i]
          let type = f.fieldType
          if (f.fieldLength) type += `(${f.fieldLength})`
          ddl += `    ${f.fieldName} ${type}`
          if (!f.isNullable) ddl += ' NOT NULL'
          ddl += f.fieldComment ? ` -- ${f.fieldComment}` : ''
          ddl += '\n'
          if (f.isPk) pkCols.push(f.fieldName)
        }
        if (pkCols.length) ddl += `    ,CONSTRAINT PK_${t.tableName} PRIMARY KEY (${pkCols.join(', ')})\n`
        ddl += ');\n'
      }
      return ddl
    }
    const res = await get(`/model/${modelId}/ddl`)
    return (res.data && res.data.ddl) || ''
  },

  async publish(modelId, changeDesc, createdBy) {
    if (USE_MOCK_DATA) {
      const model = getMockModels().find(m => m.id === modelId)
      if (model) {
        model.status = 'PUBLISHED'
        model.currentVersion = (model.currentVersion || 0) + 1
        // Mock 版本快照
        if (!mockVersionsStore[modelId]) mockVersionsStore[modelId] = []
        mockVersionsStore[modelId].push({
          id: model.currentVersion * 100 + modelId,
          modelId,
          versionNo: model.currentVersion,
          changeDesc: changeDesc || '',
          snapshot: JSON.stringify(model, null, 2),
          ddl: generateMockDDL(model),
          createdBy: createdBy || 'admin',
          createTime: new Date().toISOString()
        })
      }
      return { success: true, message: 'Mock 发布成功', versionNo: model ? model.currentVersion : 1 }
    }
    const res = await post(`/model/${modelId}/publish`, { changeDesc, createdBy: createdBy || 'admin' })
    return res.data || { success: false }
  },

  async getVersions(modelId) {
    if (USE_MOCK_DATA) {
      return (mockVersionsStore[modelId] || []).slice().reverse()
    }
    const res = await get(`/model/${modelId}/versions`)
    return res.data || []
  },

  async getVersionDDL(versionId) {
    if (USE_MOCK_DATA) {
      for (const vs of Object.values(mockVersionsStore)) {
        const v = vs.find(x => x.id === versionId)
        if (v) return v.ddl || ''
      }
      return ''
    }
    const res = await get(`/model/versions/${versionId}/ddl`)
    return (res.data && res.data.ddl) || ''
  },

  // ====== Mock DDL 生成 ======
}

function generateMockDDL(model) {
  let ddl = `-- 模型: ${model.modelName} (${model.layerCode})\n`
  for (const t of (model.tables || [])) {
    ddl += `\nCREATE TABLE ${t.tableName} (\n`
    const pkCols = []
    for (let i = 0; i < (t.fields || []).length; i++) {
      const f = t.fields[i]
      let type = f.fieldType
      if (f.fieldLength) type += `(${f.fieldLength})`
      ddl += `    ${f.fieldName} ${type}`
      if (!f.isNullable) ddl += ' NOT NULL'
      ddl += f.fieldComment ? ` -- ${f.fieldComment}` : ''
      ddl += i < (t.fields || []).length - 1 ? ',\n' : '\n'
    }
    if (pkCols.length) ddl += `    ,CONSTRAINT PK_${t.tableName} PRIMARY KEY (${pkCols.join(', ')})\n`
    ddl += ');\n'
  }
  return ddl
}
