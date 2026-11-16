<!--
  CockpitChart —— 驾驶舱通用图表容器（ECharts 5.3.2 薄封装）
  ★ 只负责 init / setOption / resize / dispose / 点击事件上抛，
    具体 option 由调用方构建，避免每种图都写一个组件。
  ★ 卸载时 dispose，防止多页切换后内存泄漏与 "getBoundingClientRect" 报错。
-->
<template>
  <div class="cockpit-chart" :style="{ height }">
    <div v-show="!empty" ref="chartRef" class="chart-canvas"></div>
    <div v-if="empty" class="chart-empty">
      <a-empty :description="emptyText" />
    </div>
  </div>
</template>

<script>
import * as echarts from 'echarts'

export default {
  name: 'CockpitChart',
  props: {
    /** ECharts option；为空时显示空态 */
    option: { type: Object, default: null },
    /** 容器高度 */
    height: { type: String, default: '260px' },
    /** 是否无数据 */
    empty: { type: Boolean, default: false },
    emptyText: { type: String, default: '暂无数据' }
  },
  data() {
    return { chart: null, resizeObserver: null }
  },
  watch: {
    option: {
      deep: true,
      handler() {
        this.renderChart()
      }
    },
    empty() {
      this.$nextTick(() => {
        if (!this.empty) this.renderChart()
      })
    }
  },
  mounted() {
    this.initChart()
  },
  beforeUnmount() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect()
      this.resizeObserver = null
    }
    if (this.chart) {
      this.chart.dispose()
      this.chart = null
    }
  },
  methods: {
    initChart() {
      const el = this.$refs.chartRef
      if (!el) return
      this.chart = echarts.init(el)
      this.chart.on('click', params => this.$emit('item-click', params))
      this.renderChart()
      if (typeof ResizeObserver !== 'undefined') {
        this.resizeObserver = new ResizeObserver(() => {
          if (this.chart) this.chart.resize()
        })
        this.resizeObserver.observe(el)
      }
    },
    renderChart() {
      if (!this.chart || !this.option) return
      // notMerge = true：换数据时清掉上一份 series，避免残影
      this.chart.setOption(this.option, true)
    }
  }
}
</script>

<style scoped lang="less">
@import '../styles/variables.less';

.cockpit-chart {
  position: relative;
  width: 100%;

  .chart-canvas {
    width: 100%;
    height: 100%;
  }

  .chart-empty {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
  }
}
</style>
