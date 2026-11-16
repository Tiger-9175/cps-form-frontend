<template>
  <a-card title="维度得分对比" size="small" class="chart-full-card">
    <div ref="chartRef" class="chart-full"></div>
  </a-card>
</template>

<script>
import * as echarts from 'echarts'

export default {
  name: 'ScoreDimBarChart',
  props: {
    dimensions: { type: Array, default: () => [] }
  },
  data() {
    return { chart: null, resizeObserver: null }
  },
  watch: {
    dimensions: { deep: true, handler: 'renderChart' }
  },
  mounted() {
    if (this.$refs.chartRef) {
      this.chart = echarts.init(this.$refs.chartRef)
      this.renderChart()
      this.resizeObserver = new ResizeObserver(() => {
        if (this.chart) this.chart.resize()
      })
      this.resizeObserver.observe(this.$refs.chartRef)
    }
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
    renderChart() {
      if (!this.chart || !this.dimensions.length) return
      const names = this.dimensions.map(d => d.name)
      const scores = this.dimensions.map(d => d.score ?? 0)

      this.chart.setOption({
        tooltip: { trigger: 'axis' },
        grid: { left: '3%', right: '8%', bottom: '15%', containLabel: true },
        xAxis: { type: 'category', data: names, axisLabel: { rotate: 15, fontSize: 10 } },
        yAxis: { type: 'value', min: 0, max: 100 },
        series: [{
          type: 'bar',
          data: scores.map(v => ({ value: v, itemStyle: { color: v >= 70 ? '#059669' : v >= 60 ? '#F59E0B' : '#EF4444' } })),
          barWidth: '50%'
        }]
      }, true)
    }
  }
}
</script>

<style scoped lang="less">
@import '../../styles/variables.less';
.chart-full-card {
  display: flex;
  flex-direction: column;
  height: 100%;
}
.chart-full-card ::v-deep .ant-card-body {
  flex: 1;
  overflow: hidden;
}
.chart-full {
  width: 100%;
  height: 100%;
}
</style>
