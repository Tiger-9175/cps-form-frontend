/**
 * ECharts 图表 resize 防抖 mixin
 * 替代各视图中的 window.addEventListener('resize', ...) 直调 chart.resize()
 * 解决频繁窗口缩放时的性能问题
 */
export default {
  data() {
    return { __resizeTimer: null }
  },
  methods: {
    /**
     * 对单个图表实例执行防抖 resize
     * @param {Object} chart - echarts 实例
     */
    debouncedResizeSingle(chart) {
      if (!chart || chart.isDisposed()) return
      clearTimeout(this.__resizeTimer)
      this.__resizeTimer = setTimeout(() => {
        if (chart && !chart.isDisposed()) {
          chart.resize()
        }
      }, 200)
    },
    /**
     * 对多个图表实例批量执行防抖 resize
     * @param {Array<Object>} charts - echarts 实例数组
     */
    debouncedResizeAll(charts) {
      clearTimeout(this.__resizeTimer)
      this.__resizeTimer = setTimeout(() => {
        charts.forEach(chart => {
          if (chart && !chart.isDisposed()) {
            const el = chart.getDom()
            if (el && el.offsetParent !== null) chart.resize()
          }
        })
      }, 200)
    }
  },
  beforeDestroy() {
    clearTimeout(this.__resizeTimer)
  }
}
