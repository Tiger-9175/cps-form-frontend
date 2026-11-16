/**
 * 成果概览 / 驾驶舱数据服务
 * 接口契约：/result-cockpit/{snapshot|refresh|export}
 *
 * ★ 后端一次返回整页（8 个区块 + 最近更新 + 采集健康），前端不再按区块拆请求。
 * ★ `toModel` 把「扁平行数组」整理成图表/卡片直接可用的结构，
 *   业务端概览（F1）与管理端驾驶舱（F2）共用，避免两套转换逻辑漂移。
 */
import { get, post } from '../utils/request'

const API_URL = '/result-cockpit/'

/** 视角常量 */
export const PERSPECTIVE = {
  BUSINESS: 'BUSINESS',
  ADMIN: 'ADMIN'
}

/** KPI 指标码 → 展示配置（顺序即展示顺序） */
export const KPI_META = [
  { code: 'TOTAL', label: '成果总量', unit: '条', tone: 'blue' },
  { code: 'NEW_YEAR', label: '本年新增', unit: '条', tone: 'cyan' },
  { code: 'CAT_CNT', label: '覆盖类型', unit: '个', tone: 'purple' },
  { code: 'ORG_CNT', label: '覆盖单位', unit: '个', tone: 'green' },
  { code: 'ATT_CNT', label: '附件材料', unit: '份', tone: 'amber' },
  { code: 'PENDING_PUB', label: '待发布', unit: '条', tone: 'red', adminOnly: true },
  { code: 'PENDING_FILL', label: '待完善', unit: '条', tone: 'amber', adminOnly: true }
]

/** 关键字段码 → 中文名 */
export const QUALITY_LABELS = {
  RESULT_CODE: '成果编号',
  RESULT_NAME: '成果名称',
  YEAR_NO: '年度',
  OWNER_USER: '负责人',
  OWNER_ORG: '主承单位'
}

/** 图表统一调色板（与设计令牌同源） */
export const CHART_COLORS = [
  '#2563EB', '#06B6D4', '#8B5CF6', '#F59E0B',
  '#059669', '#EF4444', '#0EA5E9', '#EC4899',
  '#14B8A6', '#F97316'
]

/** 单位 / 负责人为空的占位标记（与后端 SQL 一致） */
const NULL_MARK = '#NA'

export default {
  /**
   * 读取整页驾驶舱数据（首次访问后端会自动生成快照）
   * @param {string} perspective BUSINESS | ADMIN
   */
  async snapshot(perspective) {
    const res = await get(API_URL + 'snapshot', { perspective: perspective || PERSPECTIVE.BUSINESS })
    return res.data || null
  },

  /**
   * 手动刷新快照（仅管理员）
   * @param {string} perspective
   */
  async refresh(perspective) {
    const res = await post(API_URL + 'refresh?perspective=' + encodeURIComponent(perspective || PERSPECTIVE.BUSINESS))
    return res.data || null
  },

  /**
   * 导出驾驶舱工作簿（xlsx 流）
   * @param {string} perspective
   */
  async exportXlsx(perspective) {
    const p = perspective || PERSPECTIVE.BUSINESS
    const res = await get(API_URL + 'export', { perspective: p }, { responseType: 'blob', timeout: 60000 })
    const blob = res instanceof Blob ? res : res.data
    // 后端整体拒绝（无权限等）时返回 JSON blob，识别后转为可提示错误
    if (blob && blob.type && blob.type.indexOf('json') !== -1) {
      let msg = '导出失败'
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
    a.download = '成果概览-' + (p === PERSPECTIVE.ADMIN ? '管理端' : '业务端') + '.xlsx'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    window.URL.revokeObjectURL(url)
    return true
  },

  /**
   * 后端整页响应 → 前端视图模型。
   *
   * @param {Object} data /snapshot 返回的 data
   * @returns {Object} { snapshotNo, statTime, stale, kpi, kpiList, category, year, trend, quality, sourceMix, recent }
   */
  toModel(data) {
    const d = data || {}
    const blocks = d.blocks || {}

    // ---- KPI ----
    const kpi = {}
    ;(blocks.KPI || []).forEach(row => {
      kpi[row.metricCode] = toNumber(row.metricValueNum)
    })

    // ---- 类型分布（按数量倒序，末级 + 本级直属）----
    const category = (blocks.DIST_CATEGORY || [])
      .map(row => ({
        id: row.dimKey,
        name: row.dimLabel || row.dimKey,
        value: toNumber(row.metricValueNum),
        kind: row.extAttr === 'SELF' ? 'SELF' : 'LEAF'
      }))
      .sort((a, b) => b.value - a.value)

    // ---- 年度分布（按年度升序）----
    const year = (blocks.DIST_YEAR || [])
      .map(row => ({ label: row.dimKey, value: toNumber(row.metricValueNum) }))
      .sort((a, b) => String(a.label).localeCompare(String(b.label)))

    // ---- 月度趋势（月份 → 新增/累计）----
    const monthMap = {}
    ;(blocks.TREND || []).forEach(row => {
      const m = row.dimKey
      if (!monthMap[m]) monthMap[m] = { month: m, add: 0, cum: 0 }
      if (row.metricCode === 'TOTAL') monthMap[m].add = toNumber(row.metricValueNum)
      if (row.metricCode === 'CUM') monthMap[m].cum = toNumber(row.metricValueNum)
    })
    const trend = Object.keys(monthMap).sort().map(k => monthMap[k])

    // ---- 数据完整度 ----
    const total = kpi.TOTAL || 0
    const quality = (blocks.QUALITY || []).map(row => {
      const filled = toNumber(row.metricValueNum)
      return {
        key: row.dimKey,
        label: QUALITY_LABELS[row.dimKey] || row.dimKey,
        filled,
        total,
        rate: total > 0 ? Math.round((filled / total) * 1000) / 10 : 0
      }
    })

    // ---- 来源构成 ----
    const sourceMix = (blocks.SOURCE_MIX || []).map(row => ({
      key: row.dimKey,
      label: row.dimKey === 'MANUAL' ? '人工录入' : (row.dimKey === 'SYNC' ? '数据采集' : row.dimKey),
      value: toNumber(row.metricValueNum)
    }))

    // ---- 主承单位 / 负责人 TopN（管理端驾驶舱用）----
    const toRank = list => (list || [])
      .map(row => ({ label: translateNull(row.dimLabel || row.dimKey), value: toNumber(row.metricValueNum) }))
      .sort((a, b) => b.value - a.value)
    const org = toRank(blocks.DIST_ORG)
    const owner = toRank(blocks.DIST_OWNER)

    // ---- 最近更新 ----
    const recent = (d.recent || []).map(item => ({
      id: item.id,
      resultCode: item.resultCode || '',
      resultName: item.resultName || '(未命名)',
      categoryId: item.categoryId,
      categoryName: item.categoryName || '',
      ownerOrg: translateNull(item.ownerOrg),
      ownerUser: translateNull(item.ownerUser),
      status: item.status || '',
      updateTime: item.updateTime || ''
    }))

    return {
      perspective: d.perspective || PERSPECTIVE.BUSINESS,
      snapshotNo: d.snapshotNo || '',
      statTime: d.statTime || '',
      ageHours: d.ageHours,
      stale: !!d.stale,
      kpi,
      kpiList: buildKpiList(kpi, d.perspective),
      category,
      year,
      trend,
      org,
      owner,
      quality,
      sourceMix,
      recent,
      syncHealth: d.syncHealth || null
    }
  }
}

/** 按 KPI_META 顺序组装卡片（管理视角才含待发布/待完善） */
function buildKpiList(kpi, perspective) {
  const isAdmin = perspective === PERSPECTIVE.ADMIN
  return KPI_META
    .filter(m => isAdmin || !m.adminOnly)
    .map(m => ({
      code: m.code,
      label: m.label,
      unit: m.unit,
      tone: m.tone,
      value: kpi[m.code] == null ? 0 : kpi[m.code]
    }))
}

function toNumber(v) {
  if (v === null || v === undefined || v === '') return 0
  const n = Number(v)
  return isNaN(n) ? 0 : n
}

function translateNull(v) {
  if (!v) return ''
  return v === NULL_MARK ? '未填写' : v
}
