<!--
  仪表盘问题类型分布图表组件
  功能：
    1. 展示数据库质量问题类型的分布饼图
    2. 使用环形图展示各问题类型占比
    3. 点击饼图扇区可跳转到对应问题列表页面
    4. 支持窗口大小自适应
--><template>
  <!-- 图表卡片容器 -->
  <div class="chart-card">
    <div class="chart-card-title">问题类型分布</div>
    <!-- ECharts 图表容器 -->
    <div ref="chartEl" class="chart-container"></div>
    <!-- 空态提示：无数据时不展示空图表 -->
    <div v-if="!data || !data.length" class="chart-empty">
      <a-icon type="pie-chart" class="empty-icon" />
      <span class="empty-text">暂无问题数据</span>
    </div>
  </div>
</template>
<script>
// echarts 全量引入：CDN 仅部署全量 echarts.js，按需子路径(echarts/core 等)会命中 alias 被替换成不存在的地址
import * as echarts from 'echarts'

export default {
  name: 'DashboardChartIssue',
  /**
   * 组件属性
   * @param {Array} data - 图表数据数组，每项包含typeName、count、color、type
   */
  props: { data: { type: Array, default: () => [] } },
  data() {
    return {
      chart: null  // ECharts 实例对象
    }
  },
  /**
   * 组件挂载时执行：初始化图表并监听窗口大小变化
   */
  mounted() {
    this.renderChart()
    this.handleResize = () => {
      if (this.chart) {
        const el = this.chart.getDom()
        if (el && el.offsetParent !== null) this.chart.resize()
      }
    }
    window.addEventListener('resize', this.handleResize)
  },
  /**
   * 监听器：data 变化时重新渲染图表
   */
  watch: { data() { this.renderChart() } },
  /**
   * 组件销毁前执行：销毁图表实例并移除窗口监听
   */
  beforeDestroy() {
    if (this.chart) this.chart.dispose()
    window.removeEventListener('resize', this.handleResize)
  },
  methods: {
    /**
     * 渲染饼图
     * 初始化ECharts实例并配置环形图选项，点击扇区跳转到问题列表页面
     * @returns {void} 无返回值
     */
    renderChart() {
      if (!this.$refs.chartEl) return
      if (!this.chart) {
        this.chart = echarts.init(this.$refs.chartEl)
        this.chart.on('click', (params) => {
          const item = this.data.find(d => d.typeName === params.name)
          if (item) {
            this.$emit('navigate', {
              path: 'quality-govern',
              params: { activeTab: 'issues' }
            })
          }
        })
      }
      this.chart.setOption({
        tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
        legend: { bottom: 0 },
        series: [{
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: true,
          label: { show: true, formatter: '{b}\n{d}%' },
          data: this.data.map(d => ({ name: d.typeName, value: d.count, itemStyle: { color: d.color } }))
        }]
      })
    }
  }
}
</script>
<style lang="less" scoped>
@import '../styles/variables.less';
.chart-card { position: relative; background: #fff; border-radius: @card-radius; border: 1px solid @border-color; padding: 16px; box-shadow: @shadow-1; }
.chart-card-title { font-size: 14px; font-weight: 600; color: @text-color; margin-bottom: 8px; }
.chart-container { height: 280px; }
.chart-empty {
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 16px;
  height: 280px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: @bg-color;
  border-radius: @card-radius;
  pointer-events: none;
  .empty-icon { font-size: 36px; color: #d9d9d9; }
  .empty-text { font-size: 13px; color: @text-color-muted; }
}
</style>
