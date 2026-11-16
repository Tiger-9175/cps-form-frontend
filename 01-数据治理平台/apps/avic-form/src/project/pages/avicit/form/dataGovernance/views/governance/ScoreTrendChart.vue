<template>
  <a-card title="评分历史趋势" size="small" class="chart-full-card">
    <div ref="chartRef" class="chart-full"></div>
  </a-card>
</template>

<script>
import * as echarts from 'echarts'

export default {
  name: 'ScoreTrendChart',
  props: {
    trendData: { type: Array, default: () => [] }
  },
  data() {
    return { chart: null, resizeObserver: null }
  },
  watch: {
    trendData: { deep: true, handler: 'renderChart' }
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
      if (!this.chart || !this.trendData.length) return
      const dates = this.trendData.map(d => d.date)
      const scores = this.trendData.map(d => d.totalScore)

      this.chart.setOption({
        tooltip: { trigger: 'axis' },
        grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
        xAxis: { type: 'category', data: dates, boundaryGap: false },
        yAxis: { type: 'value', min: 0, max: 100 },
        series: [{
          type: 'line',
          data: scores,
          smooth: true,
          lineStyle: { color: '#2563EB', width: 2 },
          areaStyle: { color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(37, 99, 235, 0.4)' },
            { offset: 1, color: 'rgba(37, 99, 235, 0.05)' }
          ])},
          markLine: {
            silent: true,
            data: [{ yAxis: 70, lineStyle: { color: '#F59E0B', type: 'dashed' } }]
          }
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
