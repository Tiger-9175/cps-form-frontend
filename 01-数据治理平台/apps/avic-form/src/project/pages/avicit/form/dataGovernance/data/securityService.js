/**
 * 数据安全增强 — 统一数据服务
 *
 * 核心职责：为 13 张安全数据表提供 CRUD 和业务操作的统一入口
 *
 * 统一原则：
 *   - 所有安全实体通过 /api/form/ + kebab-case 实体名 接口
 *   - Mock 模式下通过本地缓存增删改
 *   - 生产模式不做客户端缓存（需要实时性）
 */

import { get, post, put, del } from '../utils/request'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'
import * as mockData from '@projectPages/avicit/form/dataGovernance/mock/data'
import { normalizePage } from '../utils/pageResult'

// ==================== 本地缓存工具 ====================

const caches = {}

function getCache(key, source) {
  if (!caches[key]) {
    caches[key] = (source || []).map(d => ({ ...d }))
  }
  return caches[key]
}

function nextId(cache) {
  return cache.length > 0 ? Math.max(...cache.map(d => d.id || 0)) + 1 : 1
}

function now() {
  return new Date().toISOString().replace('T', ' ').substring(0, 19)
}

// ==================== 通用 CRUD 工厂 ====================

function makeCrud(entity, baseUrl, sourceKey) {
  const source = mockData[sourceKey] || []

  return {
    /**
     * 分页查询列表
     */
    async list(keyword = '', status = '', pageNum = 1, pageSize = 20) {
      if (USE_MOCK_DATA) {
        let list = getCache(entity, source)
        if (keyword) {
          const kw = keyword.toLowerCase()
          list = list.filter(d => (d.name || '').toLowerCase().includes(kw))
        }
        if (status) {
          list = list.filter(d => d.status === status)
        }
        const total = list.length
        const start = (pageNum - 1) * pageSize
        return { data: list.slice(start, start + pageSize), total }
      }
      const res = await get(`${baseUrl}/page`, { keyword, status: status || undefined, pageNum, pageSize })
      return normalizePage(res)
    },

    /**
     * 根据 ID 获取详情
     */
    async getById(id) {
      if (USE_MOCK_DATA) {
        const list = getCache(entity, source)
        return list.find(d => d.id === id || d.id === Number(id)) || null
      }
      const res = await get(`${baseUrl}/${id}`)
      return res.data || null
    },

    /**
     * 创建
     */
    async create(record) {
      if (USE_MOCK_DATA) {
        const list = getCache(entity, source)
        const newRecord = { id: nextId(list), ...record, createTime: now(), updateTime: now() }
        list.push(newRecord)
        return { success: true, data: newRecord }
      }
      const res = await post(baseUrl, record)
      return res
    },

    /**
     * 更新
     */
    async update(id, record) {
      if (USE_MOCK_DATA) {
        const list = getCache(entity, source)
        const idx = list.findIndex(d => d.id === id || d.id === Number(id))
        if (idx !== -1) {
          list[idx] = { ...list[idx], ...record, updateTime: now() }
          return { success: true, data: list[idx] }
        }
        return { success: false, message: '记录不存在' }
      }
      // 后端 Controller 统一为根路径 PUT（body 携带 id），
      // 原 /xxx/{id} 路径在后端无路由（404/500），此处对齐后端契约
      const res = await put(baseUrl, { ...record, id })
      return res
    },

    /**
     * 删除
     */
    async del(id) {
      if (USE_MOCK_DATA) {
        const list = getCache(entity, source)
        const idx = list.findIndex(d => d.id === id || d.id === Number(id))
        if (idx !== -1) {
          list.splice(idx, 1)
          return { success: true }
        }
        return { success: false, message: '记录不存在' }
      }
      const res = await del(`${baseUrl}/${id}`)
      return res
    }
  }
}

// ==================== 13 个实体服务 ====================

/**
 * 1. DynamicMaskRule — 动态脱敏规则
 */
const DynamicMaskRule = makeCrud('DynamicMaskRule', '/dynamic-mask-rule', 'dynamicMaskRules')

/**
 * 2. DynamicMaskLog — 脱敏执行日志
 */
const DynamicMaskLog = {
  ...makeCrud('DynamicMaskLog', '/dynamic-mask-log', 'dynamicMaskLogs'),

  /** 按规则 ID 查询脱敏日志 */
  async getByRuleId(ruleId, pageNum = 1, pageSize = 20) {
    if (USE_MOCK_DATA) {
      const list = getCache('DynamicMaskLog', mockData.dynamicMaskLogs || [])
      const filtered = list.filter(d => d.ruleId === ruleId || d.ruleId === Number(ruleId))
      const total = filtered.length
      const start = (pageNum - 1) * pageSize
      return { data: filtered.slice(start, start + pageSize), total }
    }
    const res = await get(`/dynamic-mask-log/by-rule/${ruleId}`, { pageNum, pageSize })
    return normalizePage(res)
  },

  /** 按时间范围查询脱敏日志 */
  async getByTimeRange(startTime, endTime, pageNum = 1, pageSize = 20) {
    if (USE_MOCK_DATA) {
      const list = getCache('DynamicMaskLog', mockData.dynamicMaskLogs || [])
      const filtered = list.filter(d => d.executeTime >= startTime && d.executeTime <= endTime)
      const total = filtered.length
      const start = (pageNum - 1) * pageSize
      return { data: filtered.slice(start, start + pageSize), total }
    }
    const res = await get('/dynamic-mask-log/by-time', { startTime, endTime, pageNum, pageSize })
    return normalizePage(res)
  }
}

/**
 * 3. RowAccessPolicy — 行级访问策略
 */
const RowAccessPolicy = makeCrud('RowAccessPolicy', '/row-access-policy', 'rowAccessPolicies')

/**
 * 4. ColumnAccessPolicy — 列级访问策略
 */
const ColumnAccessPolicy = {
  ...makeCrud('ColumnAccessPolicy', '/column-access-policy', 'columnAccessPolicies'),

  /** 按表名查询列级策略 */
  async getByTable(tableName, pageNum = 1, pageSize = 20) {
    if (USE_MOCK_DATA) {
      const list = getCache('ColumnAccessPolicy', mockData.columnAccessPolicies || [])
      const filtered = list.filter(d => d.tableName === tableName)
      const total = filtered.length
      const start = (pageNum - 1) * pageSize
      return { data: filtered.slice(start, start + pageSize), total }
    }
    const res = await get('/column-access-policy/by-table', { tableName, pageNum, pageSize })
    return normalizePage(res)
  }
}

/**
 * 5. DataWatermark — 数据水印
 */
const DataWatermark = makeCrud('DataWatermark', '/data-watermark', 'dataWatermarks')

/**
 * 6. WatermarkTraceLog — 水印溯源日志
 */
const WatermarkTraceLog = {
  ...makeCrud('WatermarkTraceLog', '/watermark-trace-log', 'watermarkTraceLogs'),

  /** 按水印 ID 查询溯源日志 */
  async getByWatermarkId(watermarkId, pageNum = 1, pageSize = 20) {
    if (USE_MOCK_DATA) {
      const list = getCache('WatermarkTraceLog', mockData.watermarkTraceLogs || [])
      const filtered = list.filter(d => d.watermarkId === watermarkId || d.watermarkId === Number(watermarkId))
      const total = filtered.length
      const start = (pageNum - 1) * pageSize
      return { data: filtered.slice(start, start + pageSize), total }
    }
    const res = await get(`/watermark-trace-log/by-watermark/${watermarkId}`, { pageNum, pageSize })
    return normalizePage(res)
  },

  /** 溯源查询 */
  async trace(markContent) {
    if (USE_MOCK_DATA) {
      const list = getCache('WatermarkTraceLog', mockData.watermarkTraceLogs || [])
      const result = list.find(d => d.markContent === markContent)
      return { success: !!result, data: result || null }
    }
    const res = await post('/watermark-trace-log/trace', { markContent })
    return res
  }
}

/**
 * 7. BehaviorBaseline — 行为基线
 */
const BehaviorBaseline = makeCrud('BehaviorBaseline', '/behavior-baseline', 'behaviorBaselines')

/**
 * 8. AnomalyEvent — 异常事件
 */
const AnomalyEvent = {
  ...makeCrud('AnomalyEvent', '/anomaly-event', 'anomalyEvents'),

  /** 按严重程度过滤 */
  async getBySeverity(severity, pageNum = 1, pageSize = 20) {
    if (USE_MOCK_DATA) {
      const list = getCache('AnomalyEvent', mockData.anomalyEvents || [])
      const filtered = list.filter(d => d.severity === severity)
      const total = filtered.length
      const start = (pageNum - 1) * pageSize
      return { data: filtered.slice(start, start + pageSize), total }
    }
    const res = await get('/anomaly-event/by-severity', { severity, pageNum, pageSize })
    return normalizePage(res)
  },

  /** 异常事件统计 */
  async getStats() {
    if (USE_MOCK_DATA) {
      const list = getCache('AnomalyEvent', mockData.anomalyEvents || [])
      const byType = {}
      list.forEach(d => { byType[d.eventType] = (byType[d.eventType] || 0) + 1 })
      const bySeverity = {}
      list.forEach(d => { bySeverity[d.severity] = (bySeverity[d.severity] || 0) + 1 })
      return { total: list.length, byType, bySeverity }
    }
    const res = await get('/anomaly-event/stats')
    return res.data || { total: 0, byType: {}, bySeverity: {} }
  }
}

/**
 * 9. AnomalyAlertRule — 异常告警规则
 */
const AnomalyAlertRule = makeCrud('AnomalyAlertRule', '/anomaly-alert-rule', 'anomalyAlertRules')

/**
 * 10. SensitiveDiscoveryTask — 敏感数据发现任务
 */
const SensitiveDiscoveryTask = {
  ...makeCrud('SensitiveDiscoveryTask', '/sensitive-discovery-task', 'sensitiveDiscoveryTasks'),

  /** 启动发现任务 */
  async start(id) {
    if (USE_MOCK_DATA) {
      const list = getCache('SensitiveDiscoveryTask', mockData.sensitiveDiscoveryTasks || [])
      const task = list.find(d => d.id === id || d.id === Number(id))
      if (task) {
        task.status = 'RUNNING'
        task.updateTime = now()
        return { success: true, data: task }
      }
      return { success: false, message: '任务不存在' }
    }
    const res = await post(`/sensitive-discovery-task/${id}/start`)
    return res
  },

  /** 停止发现任务 */
  async stop(id) {
    if (USE_MOCK_DATA) {
      const list = getCache('SensitiveDiscoveryTask', mockData.sensitiveDiscoveryTasks || [])
      const task = list.find(d => d.id === id || d.id === Number(id))
      if (task) {
        task.status = 'STOPPED'
        task.updateTime = now()
        return { success: true, data: task }
      }
      return { success: false, message: '任务不存在' }
    }
    const res = await post(`/sensitive-discovery-task/${id}/stop`)
    return res
  }
}

/**
 * 11. SensitiveDiscoveryResult — 敏感数据发现结果
 */
const SensitiveDiscoveryResult = {
  ...makeCrud('SensitiveDiscoveryResult', '/sensitive-discovery-result', 'sensitiveDiscoveryResults'),

  /** 按任务 ID 查询结果 */
  async getByTaskId(taskId, pageNum = 1, pageSize = 20) {
    if (USE_MOCK_DATA) {
      const list = getCache('SensitiveDiscoveryResult', mockData.sensitiveDiscoveryResults || [])
      const filtered = list.filter(d => d.taskId === taskId || d.taskId === Number(taskId))
      const total = filtered.length
      const start = (pageNum - 1) * pageSize
      return { data: filtered.slice(start, start + pageSize), total }
    }
    const res = await get(`/sensitive-discovery-result/by-task/${taskId}`, { pageNum, pageSize })
    return normalizePage(res)
  },

  /** 按敏感类型统计 */
  async getStats() {
    if (USE_MOCK_DATA) {
      const list = getCache('SensitiveDiscoveryResult', mockData.sensitiveDiscoveryResults || [])
      const byType = {}
      list.forEach(d => { byType[d.sensitiveType] = (byType[d.sensitiveType] || 0) + 1 })
      return { total: list.length, byType }
    }
    const res = await get('/sensitive-discovery-result/stats')
    return res.data || { total: 0, byType: {} }
  }
}

/**
 * 12. ComplianceRequirement — 合规要求
 */
const ComplianceRequirement = makeCrud('ComplianceRequirement', '/compliance-requirement', 'complianceRequirements')

/**
 * 13. ComplianceItemMapping — 合规项映射
 */
const ComplianceItemMapping = {
  ...makeCrud('ComplianceItemMapping', '/compliance-item-mapping', 'complianceItemMappings'),

  /** 按合规要求 ID 查询映射 */
  async getByRequirementId(requirementId, pageNum = 1, pageSize = 20) {
    if (USE_MOCK_DATA) {
      const list = getCache('ComplianceItemMapping', mockData.complianceItemMappings || [])
      const filtered = list.filter(d => d.requirementId === requirementId || d.requirementId === Number(requirementId))
      const total = filtered.length
      const start = (pageNum - 1) * pageSize
      return { data: filtered.slice(start, start + pageSize), total }
    }
    const res = await get(`/compliance-item-mapping/by-requirement/${requirementId}`, { pageNum, pageSize })
    return normalizePage(res)
  },

  /** 批量映射 */
  async batchMap(mappings) {
    if (USE_MOCK_DATA) {
      const list = getCache('ComplianceItemMapping', mockData.complianceItemMappings || [])
      const created = mappings.map((m, i) => ({
        id: nextId(list) + i,
        ...m,
        createTime: now(),
        updateTime: now()
      }))
      list.push(...created)
      return { success: true, data: created }
    }
    const res = await post('/compliance-item-mapping/batch', mappings)
    return res
  }
}

// ==================== 统一导出 ====================

export {
  DynamicMaskRule,
  DynamicMaskLog,
  RowAccessPolicy,
  ColumnAccessPolicy,
  DataWatermark,
  WatermarkTraceLog,
  BehaviorBaseline,
  AnomalyEvent,
  AnomalyAlertRule,
  SensitiveDiscoveryTask,
  SensitiveDiscoveryResult,
  ComplianceRequirement,
  ComplianceItemMapping
}

export default {
  DynamicMaskRule,
  DynamicMaskLog,
  RowAccessPolicy,
  ColumnAccessPolicy,
  DataWatermark,
  WatermarkTraceLog,
  BehaviorBaseline,
  AnomalyEvent,
  AnomalyAlertRule,
  SensitiveDiscoveryTask,
  SensitiveDiscoveryResult,
  ComplianceRequirement,
  ComplianceItemMapping
}
