<!--
  数据流向图组件
  功能：
    1. 使用 ECharts Graph 图表展示数据表关系图
    2. 支持节点点击事件，向外抛出 node-click 事件
    3. 支持边悬停事件，向外抛出 edge-hover 事件
    4. 支持窗口大小自适应
    5. 使用 optionVersion 触发图表更新，避免 Vue 2 响应式代理干扰
--><template>
  <!-- ECharts 图表容器 -->
  <div ref="chartEl" class="dataflow-graph-chart"></div>
</template>
<script>
// echarts 全量引入：vite 的 alias「echarts」是前缀匹配，
// 会把 echarts / echarts/core / echarts/charts 等统一替换成 CDN 地址
// (如 https://cdn.changhe.com/v12/deps/echarts.js)。
// CDN 上只部署了全量 echarts.js，没有 core/charts/components/renderers 等按需子路径；
// 若用按需引入，会被替换成 echarts.js/core 这类不存在的地址，触发 404 + CORS。
// 因此这里必须用全量引入（命中 CDN 的 echarts.js，正常加载）。
import * as echarts from 'echarts'
import { deepClonePlain } from '../utils/graph-config'

export default {
  name: 'DataFlowGraph',
  /**
   * 组件属性
   * @param {Object} option - ECharts 图表配置选项对象
   * @param {Number} optionVersion - 图表配置版本号（原始值，用于触发更新，避免Object的deep watch问题）
   */
  props: {
    option: { type: Object, default: () => ({}) },
    optionVersion: { type: Number, default: 0 }
  },
  data() {
    return {
      chart: null,  // ECharts 实例对象
      initTimer: null,
      _roamDegrade: false,
      _roamRestoreTimer: null,
      _roamApply: null,
      _roamRestore: null,
      _onContainerMouseDown: null,
      _onContainerMouseUp: null,
      _onContainerMouseLeave: null,
      _onContainerWheel: null
    }
  },
  /**
   * 组件挂载时执行：初始化图表并监听窗口大小变化
   */
  mounted() {
    // 延迟初始化，确保父容器布局完成（keep-alive 切换后 DOM 尺寸可能还未稳定）
    this.initTimer = setTimeout(() => {
      this.initChart()
    }, 100)
    this.handleResize = () => {
      if (this.chart) {
        const el = this.chart.getDom()
        if (el && el.offsetParent !== null) this.chart.resize()
      }
    }
    window.addEventListener('resize', this.handleResize)
  },
  /**
   * 组件更新时执行：若图表未初始化且容器已就绪，补初始化
   */
  updated() {
    if (!this.chart && this.$refs.chartEl) {
      this.initChart()
    }
  },
  /**
   * 监听器：optionVersion 变化时更新图表
   * 使用 Number 原始值触发更新，避免 Vue 2 + Pinia 下 Object 的 deep watch 不可靠问题
   */
  watch: {
    optionVersion() {
      if (this.chart && this.option && Object.keys(this.option).length > 0) {
        // preserveFunctions=true：保留 tooltip.formatter/edge label 等函数，避免 JSON 深拷贝丢弃它们
        const plainOption = deepClonePlain(this.option, true)
        this.$nextTick(() => {
          this.chart.setOption(plainOption, true)
          this.chart.resize()
        })
      }
    }
  },
  /**
   * 组件销毁前执行：销毁图表实例并移除窗口监听
   */
  beforeDestroy() {
    clearTimeout(this._roamRestoreTimer)
    this.chart && this.chart.off && this.chart.off('roam')
    this.chart && this.chart.off && this.chart.off('finished')
    try {
      const dom = this.chart && this.chart.getDom()
      if (dom) {
        dom.removeEventListener('mousedown', this._onContainerMouseDown)
        dom.removeEventListener('mouseup', this._onContainerMouseUp)
        dom.removeEventListener('mouseleave', this._onContainerMouseLeave)
        dom.removeEventListener('wheel', this._onContainerWheel)
      }
    } catch (e) {}
    if (this.chart) {
      this.chart.dispose()
      this.chart = null
    }
    window.removeEventListener('resize', this.handleResize)
  },
  methods: {
    /**
     * 初始化图表
     * 创建 ECharts 实例，设置初始配置，注册点击和悬停事件
     * @returns {void} 无返回值
     */
    initChart() {
      if (!this.$refs.chartEl) return
      const el = this.$refs.chartEl
      const rect = el.getBoundingClientRect()
      // 若容器尺寸为0，延迟重试（常见于 keep-alive 切换后父容器尚未完成布局）
      if (rect.width === 0 || rect.height === 0) {
        if (this.initTimer) clearTimeout(this.initTimer)
        this.initTimer = setTimeout(() => this.initChart(), 150)
        return
      }
      if (this.chart) {
        this.chart.dispose()
      }
      this.chart = echarts.init(el)
      if (this.option && Object.keys(this.option).length > 0) {
        // preserveFunctions=true：保留 tooltip.formatter/edge label 等函数，避免 JSON 深拷贝丢弃它们
        const plainOption = deepClonePlain(this.option, true)
        this.chart.setOption(plainOption)
        this.$nextTick(() => {
          if (this.chart) this.chart.resize()
        })
      }
      // 注册节点点击事件
      this.chart.on('click', (params) => {
        if (params.dataType === 'node') {
          this.$emit('node-click', {
            name: params.data.name,
            category: params.data.category,
            tablespace: params.data.tablespace,
            isOrphan: params.data.isOrphan
          })
        }
      })
      // 注册边悬停事件
      this.chart.on('mouseover', (params) => {
        if (params.dataType === 'edge') {
          this.$emit('edge-hover', {
            source: params.data.source,
            target: params.data.target,
            parentColumn: params.data.parentColumn,
            childColumn: params.data.childColumn,
            crossSpace: params.data.crossSpace
          })
        }
      })
      // 新增：双击群虚节点 → 向外发射 group-toggle（用于展开/折叠聚类群）
      this.chart.on('dblclick', (params) => {
        if (params.dataType === 'node' && params.data && params.data.isGroup) {
          this.$emit('group-toggle', (params.data.groupKey || ''), 'dblclick')
        }
      })
      // 新增：漫游期临时降级（拖拽/缩放时临时关 label & 阴影，结束后 220ms 恢复完整 option），提升大图拖拽流畅度
      this._roamDegrade = false
      this._roamRestoreTimer = null
      this._roamApply = () => {
        if (this._roamDegrade || !this.chart) return
        this._roamDegrade = true
        // 必须 merge（false）而非 notMerge(true)：不完整 series 若 notMerge 会连带清空 data/categories，导致整图在任意一次点击/滚动时消失
        try { this.chart.setOption({ series: [ { lineStyle: { shadowBlur: 0, opacity: 0.35 }, itemStyle: { shadowBlur: 0 } } ] }, false) } catch (e) {}
      }
      this._roamRestore = () => {
        if (!this.chart) return
        clearTimeout(this._roamRestoreTimer)
        this._roamRestoreTimer = setTimeout(() => {
          this._roamDegrade = false
          // 真正恢复：把当前完整 option（含 per-node label/阴影/样式）重新灌回，避免 style 被降级后遗留
          try {
            if (this.chart && this.option && Object.keys(this.option).length) {
              this.chart.setOption(deepClonePlain(this.option, true), false)
            }
          } catch (e) {}
          this.$emit('roam-ended')
        }, 220)
      }
      // 绑定 echarts 内置 roam + 画布级鼠标事件（不用 finished：恢复阶段重绘会再次触发 finished 形成循环）
      this.chart.on('roam', this._roamApply)
      const dom = this.chart.getDom()
      if (dom) {
        this._onContainerMouseDown = () => { this._roamApply && this._roamApply() }
        this._onContainerMouseUp = () => { this._roamRestore && this._roamRestore() }
        this._onContainerMouseLeave = () => { this._roamRestore && this._roamRestore() }
        this._onContainerWheel = () => { this._roamApply && this._roamApply() }
        dom.addEventListener('mousedown', this._onContainerMouseDown)
        dom.addEventListener('mouseup', this._onContainerMouseUp)
        dom.addEventListener('mouseleave', this._onContainerMouseLeave)
        dom.addEventListener('wheel', this._onContainerWheel, { passive: true })
      }
    }
  }
}
</script>
<style lang="less" scoped>
.dataflow-graph-chart {
  width: 100%;
  height: 100%;
  min-height: 300px;
}
</style>
