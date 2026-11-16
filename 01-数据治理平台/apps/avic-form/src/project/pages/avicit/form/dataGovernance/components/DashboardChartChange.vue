<!--
  仪表盘变更趋势图表组件
  功能：
    1. 展示近30天的数据库变更趋势柱状图
    2. 包含变更总数、已确认、待确认三个数据系列
    3. 点击柱子可跳转到变更日志页面
    4. 支持窗口大小自适应
--><template>
  <!-- 图表卡片容器 -->
  <div class="chart-card">
    <div class="chart-card-title">变更趋势（近30天）</div>
    <!-- ECharts 图表容器 -->
    <div ref="chartEl" class="chart-container"></div>
    <!-- 空态提示：无数据时不展示空图表 -->
    <div v-if="!data || !data.length" class="chart-empty">
      <a-icon type="bar-chart" class="empty-icon" />
      <span class="empty-text">暂无变更数据</span>
    </div>
  </div>
</template>
<script>
// echarts 全量引入：CDN 仅部署全量 echarts.js，按需子路径(echarts/core 等)会命中 alias 被替换成不存在的地址
import * as echarts from 'echarts'

export default {
  name: 'DashboardChartChange',
  /**
   * 组件属性
   * @param {Array} data - 图表数据数组，每项包含weekLabel、changeCount、confirmedCount、pendingCount、weekStart、weekEnd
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
     * 渲染柱状图
     * 初始化ECharts实例并配置选项，点击柱子跳转到变更日志页面
     * @returns {void} 无返回值
     */
    renderChart() {
      if (!this.$refs.chartEl) return
      if (!this.chart) {
        this.chart = echarts.init(this.$refs.chartEl)
        // 2026-08-31 对照菜单修补：变更管理组已从菜单隐藏，
        // 移除点击跳转（原目标 'changes' 已不可达），图表保留纯展示
      }
      const weeks = this.data.map(d => d.weekLabel)
      this.chart.setOption({
        tooltip: { trigger: 'axis' },
        legend: { data: ['变更总数', '已确认', '待确认'], bottom: 0 },
        grid: { left: 40, right: 20, top: 20, bottom: 40 },
        xAxis: { type: 'category', data: weeks },
        yAxis: { type: 'value' },
        series: [
          { name: '变更总数', type: 'bar', data: this.data.map(d => d.changeCount), itemStyle: { color: '#2563EB' } },
          { name: '已确认', type: 'bar', data: this.data.map(d => d.confirmedCount), itemStyle: { color: '#059669' } },
          { name: '待确认', type: 'bar', data: this.data.map(d => d.pendingCount), itemStyle: { color: '#F59E0B' } }
        ]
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
