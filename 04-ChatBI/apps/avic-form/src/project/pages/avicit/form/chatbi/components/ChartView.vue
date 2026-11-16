<template>
  <div class="chart-wrap">
    <div ref="chart" class="chart-container" :class="{ drillable }"></div>
    <div v-if="drillable" class="drill-hint">点击柱子可下钻查看细分</div>
  </div>
</template>

<script>
import * as echarts from 'echarts'

/** 大数压缩显示：50.7万 / 1.2亿，小数尾零自动去掉 */
export function formatCompact(v) {
  if (typeof v !== 'number' || !isFinite(v)) return v
  const abs = Math.abs(v)
  if (abs >= 1e8) return +(v / 1e8).toFixed(2) + '亿'
  if (abs >= 1e4) return +(v / 1e4).toFixed(2) + '万'
  return v.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
}

/** 全局统一图表配色(品牌 indigo 系 + 对比点缀色) */
const PALETTE = ['#6366f1', '#a78bfa', '#2dd4bf', '#fbbf24', '#fb7185', '#67e8f9', '#bef264']

export default {
  name: 'ChartView',
  props: {
    type: { type: String, required: true },
    columns: { type: Array, default: () => [] },
    rows: { type: Array, default: () => [] },
    /** 是否可下钻(父组件判断维度是否有下一级) */
    drillable: { type: Boolean, default: false }
  },
  data() {
    return {
      chart: null,
      resizeHandler: null
    }
  },
  computed: {
    categories() {
      return this.rows.map(r => r[0])
    },
    values() {
      return this.rows.map(r => r[1])
    },
    option() {
      const t = this.type
      const valueName = this.columns.length > 1 ? this.columns[1] : '数值'
      const categoryName = this.columns.length > 0 ? this.columns[0] : '维度'

      if (t === 'pie') {
        return {
          color: PALETTE,
          tooltip: { trigger: 'item', formatter: p => `${p.name}: ${formatCompact(p.value)} (${p.percent}%)` },
          legend: { bottom: 0, type: 'scroll' },
          series: [
            {
              type: 'pie',
              radius: ['38%', '66%'],
              center: ['50%', '46%'],
              data: this.rows.map(r => ({ name: String(r[0]), value: r[1] })),
              label: { formatter: '{b}' }
            }
          ]
        }
      }

      if (t === 'heatmap') {
        return this.heatmapOption()
      }

      const isLine = t === 'line'
      return {
        tooltip: {
          trigger: 'axis',
          valueFormatter: v => (typeof v === 'number' ? v.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) : v)
        },
        grid: { left: 56, right: 24, top: 30, bottom: 48 },
        xAxis: {
          type: 'category',
          name: categoryName,
          data: this.categories,
          axisLabel: { rotate: this.categories.length > 8 ? 35 : 0, fontSize: 11, color: '#8b8fa3' },
          axisLine: { lineStyle: { color: '#e4e6ef' } }
        },
        yAxis: {
          type: 'value',
          name: valueName,
          axisLabel: {
            fontSize: 11,
            color: '#8b8fa3',
            formatter: v => formatCompact(v)
          },
          splitLine: { lineStyle: { color: '#eef0f6' } }
        },
        series: [
          {
            type: isLine ? 'line' : 'bar',
            smooth: true,
            data: this.values,
            itemStyle: {
              color: '#6366f1',
              borderRadius: isLine ? 0 : [5, 5, 0, 0]
            },
            lineStyle: { width: 2.5, color: '#6366f1' },
            areaStyle: isLine ? {
              color: {
                type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                colorStops: [
                  { offset: 0, color: 'rgba(99,102,241,0.18)' },
                  { offset: 1, color: 'rgba(99,102,241,0)' }
                ]
              }
            } : undefined,
            barMaxWidth: 36,
            cursor: 'pointer',
            label: {
              show: !isLine && this.categories.length <= 10,
              position: 'top',
              fontSize: 11,
              color: '#6b7080',
              formatter: ({ value }) => formatCompact(value)
            }
          }
        ]
      }
    },
    heatmapOption() {
      // 热力图约定：第一列 X、第二列 Y、第三列数值；不足三列时退化为空图
      if (this.columns.length < 3 || !this.rows.length) {
        return { series: [] }
      }
      const xs = [...new Set(this.rows.map(r => String(r[0])))]
      const ys = [...new Set(this.rows.map(r => String(r[1])))]
      const data = this.rows.map(r => [
        xs.indexOf(String(r[0])),
        ys.indexOf(String(r[1])),
        typeof r[2] === 'number' ? r[2] : 0
      ])
      const values = data.map(d => d[2])
      return {
        tooltip: {
          position: 'top',
          formatter: p => `${xs[p.data[0]]} · ${ys[p.data[1]]}: ${formatCompact(p.data[2])}`
        },
        grid: { left: 70, right: 24, top: 24, bottom: 66 },
        xAxis: {
          type: 'category',
          data: xs,
          splitArea: { show: true },
          axisLabel: { fontSize: 11, color: '#8b8fa3' }
        },
        yAxis: {
          type: 'category',
          data: ys,
          splitArea: { show: true },
          axisLabel: { fontSize: 11, color: '#8b8fa3' }
        },
        visualMap: {
          min: Math.min(...values),
          max: Math.max(...values),
          calculable: true,
          orient: 'horizontal',
          left: 'center',
          bottom: 8,
          inRange: { color: ['#eef2ff', '#a5b4fc', '#6366f1', '#4338ca'] }
        },
        series: [{
          type: 'heatmap',
          data,
          label: { show: xs.length * ys.length <= 30, fontSize: 10, formatter: p => formatCompact(p.data[2]) },
          emphasis: { itemStyle: { shadowBlur: 8, shadowColor: 'rgba(0,0,0,0.2)' } }
        }]
      }
    }
  },
  methods: {
    /** 导出当前图表为 PNG（供结果卡片“导出图片”使用） */
    exportImage(filename) {
      if (!this.chart) return false
      const url = this.chart.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: '#fff' })
      const a = document.createElement('a')
      a.href = url
      a.download = (filename || '图表') + '.png'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      return true
    }
  },
  mounted() {
    this.chart = echarts.init(this.$refs.chart)
    this.chart.setOption(this.option)
    this.chart.on('click', params => {
      if (params.componentType === 'series' && params.name != null) {
        this.$emit('item-click', { name: String(params.name), value: params.value })
      }
    })
    this.resizeHandler = () => this.chart && this.chart.resize()
    window.addEventListener('resize', this.resizeHandler)
  },
  watch: {
    option: {
      handler() {
        if (this.chart) {
          this.chart.setOption(this.option, true)
        }
      }
    }
  },
  beforeDestroy() {
    if (this.resizeHandler) {
      window.removeEventListener('resize', this.resizeHandler)
    }
    if (this.chart) {
      this.chart.dispose()
      this.chart = null
    }
  }
}
</script>

<style scoped>
.chart-wrap {
  position: relative;
}

.chart-container {
  width: 100%;
  height: 340px;
}

.chart-container.drillable {
  cursor: pointer;
}

.drill-hint {
  position: absolute;
  top: 0;
  right: 4px;
  font-size: 11px;
  color: #94a3b8;
}
</style>
