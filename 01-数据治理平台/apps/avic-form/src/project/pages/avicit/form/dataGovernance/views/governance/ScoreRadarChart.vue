<template>
  <a-card title="八维雷达图" size="small" class="chart-full-card">
    <div ref="chartRef" class="chart-full"></div>
  </a-card>
</template>

<script>
import * as echarts from 'echarts'

export default {
  name: 'ScoreRadarChart',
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
      const indicators = this.dimensions.map(d => ({
        name: d.name, max: 100
      }))
      const data = this.dimensions.map(d => d.score ?? 0)

      this.chart.setOption({
        tooltip: {},
        radar: {
          indicator: indicators,
          center: ['50%', '55%'],
          radius: '75%'
        },
        series: [{
          type: 'radar',
          data: [{ value: data, name: '当前得分', areaStyle: { color: 'rgba(37, 99, 235, 0.2)' } }],
          lineStyle: { color: '#2563EB' },
          itemStyle: { color: '#2563EB' }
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
