/**
 * 驾驶舱图表配置构建器（业务端「成果概览」与管理端「成果监控」共用）
 *
 * 抽出来的目的：两张页面的趋势图 / 类型环形 / 年度柱 / 排名条必须长得一样，
 * 否则同一份数据在两处视觉口径会漂移。
 */
import { CHART_COLORS } from '../data/resultCockpitService'

const AXIS_LINE = '#E2E8F0'
const SPLIT_LINE = '#F1F5F9'
const LABEL = '#64748B'
const LABEL_MUTED = '#94A3B8'

/**
 * 月度趋势：当月新增（面积线）+ 累计（虚线，右轴）
 *
 * @param {Array} trend [{ month, add, cum }]
 * @returns {Object|null} ECharts option
 */
export function buildTrendOption(trend) {
  if (!trend || !trend.length) return null
  return {
    tooltip: { trigger: 'axis' },
    legend: {
      data: ['当月新增', '累计'],
      right: 8,
      top: 0,
      itemWidth: 12,
      textStyle: { fontSize: 11, color: '#475569' }
    },
    grid: { left: 8, right: 12, top: 36, bottom: 8, containLabel: true },
    xAxis: {
      type: 'category',
      data: trend.map(t => t.month),
      boundaryGap: false,
      axisLine: { lineStyle: { color: AXIS_LINE } },
      axisTick: { show: false },
      axisLabel: { fontSize: 11, color: LABEL }
    },
    yAxis: [
      {
        type: 'value',
        name: '新增',
        nameTextStyle: { fontSize: 10, color: LABEL_MUTED },
        splitLine: { lineStyle: { color: SPLIT_LINE } },
        axisLabel: { fontSize: 11, color: LABEL_MUTED }
      },
      {
        type: 'value',
        name: '累计',
        nameTextStyle: { fontSize: 10, color: LABEL_MUTED },
        splitLine: { show: false },
        axisLabel: { fontSize: 11, color: LABEL_MUTED }
      }
    ],
    series: [
      {
        name: '当月新增',
        type: 'line',
        smooth: true,
        data: trend.map(t => t.add),
        lineStyle: { color: '#2563EB', width: 2 },
        itemStyle: { color: '#2563EB' },
        areaStyle: {
          color: {
            type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(37, 99, 235, 0.35)' },
              { offset: 1, color: 'rgba(37, 99, 235, 0.04)' }
            ]
          }
        }
      },
      {
        name: '累计',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        data: trend.map(t => t.cum),
        lineStyle: { color: '#8B5CF6', width: 2, type: 'dashed' },
        itemStyle: { color: '#8B5CF6' }
      }
    ]
  }
}

/**
 * 类型分布环形图（点击扇区可下钻，data 里带 id）
 *
 * @param {Array} category [{ id, name, value }]
 * @returns {Object|null}
 */
export function buildCategoryOption(category) {
  if (!category || !category.length) return null
  return {
    color: CHART_COLORS,
    tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 条（{d}%）' },
    legend: {
      type: 'scroll',
      orient: 'vertical',
      right: 4,
      top: 10,
      bottom: 10,
      itemWidth: 10,
      itemHeight: 10,
      textStyle: { fontSize: 11, color: '#475569' }
    },
    series: [{
      type: 'pie',
      radius: ['46%', '70%'],
      center: ['32%', '50%'],
      avoidLabelOverlap: true,
      itemStyle: { borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      data: category.map(c => ({ name: c.name, value: c.value, id: c.id }))
    }]
  }
}

/**
 * 年度分布柱状图
 *
 * @param {Array} year [{ label, value }]
 * @returns {Object|null}
 */
export function buildYearOption(year) {
  if (!year || !year.length) return null
  return {
    grid: { left: 8, right: 12, top: 20, bottom: 8, containLabel: true },
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data: year.map(y => y.label),
      axisLine: { lineStyle: { color: AXIS_LINE } },
      axisTick: { show: false },
      axisLabel: { fontSize: 11, color: LABEL }
    },
    yAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: SPLIT_LINE } },
      axisLabel: { fontSize: 11, color: LABEL_MUTED }
    },
    series: [{
      type: 'bar',
      barMaxWidth: 28,
      data: year.map(y => y.value),
      itemStyle: { color: '#2563EB', borderRadius: [4, 4, 0, 0] }
    }]
  }
}

/**
 * 横向排名条（主承单位 TopN / 负责人 TopN）
 *
 * @param {Array} rows [{ label, value }]
 * @param {Object} opts { color, maxLabel }
 * @returns {Object|null}
 */
export function buildRankOption(rows, opts) {
  if (!rows || !rows.length) return null
  const o = opts || {}
  // 横向条形图从下往上画，倒序后最大值在顶部
  const sorted = rows.slice().sort((a, b) => a.value - b.value)
  return {
    grid: { left: 8, right: 44, top: 8, bottom: 8, containLabel: true },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: {
      type: 'value',
      splitLine: { lineStyle: { color: SPLIT_LINE } },
      axisLabel: { fontSize: 10, color: LABEL_MUTED }
    },
    yAxis: {
      type: 'category',
      // ★ data 保留完整名称：点击钻取要用真实值，截断只在 axisLabel 里做。
      //   若在 data 里截断，params.name 会带 "…"，传给后端就筛不到数据。
      data: sorted.map(r => r.label),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        fontSize: 11,
        color: LABEL,
        formatter: v => truncate(v, o.maxLabel || 10)
      }
    },
    series: [{
      type: 'bar',
      barMaxWidth: 14,
      data: sorted.map(r => r.value),
      itemStyle: { color: o.color || '#2563EB', borderRadius: [0, 3, 3, 0] },
      label: {
        show: true,
        position: 'right',
        fontSize: 10,
        color: LABEL_MUTED
      }
    }]
  }
}

function truncate(s, n) {
  const t = s == null ? '' : String(s)
  return t.length > n ? t.slice(0, n) + '…' : t
}

export default {
  buildTrendOption,
  buildCategoryOption,
  buildYearOption,
  buildRankOption
}
