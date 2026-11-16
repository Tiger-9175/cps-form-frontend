<!--
  仪表盘最近动态时间线组件
  功能：
    1. 展示最近的系统活动动态时间线
    2. 支持多种动态类型：关系发现、变更、问题、审查
    3. 不同类型显示不同颜色和图标
    4. 点击动态项可跳转到对应页面
--><template>
  <!-- 时间线卡片容器 -->
  <div class="timeline-card">
    <div class="timeline-title">最近动态</div>
    <!-- 时间线组件，根据 activities 数组循环渲染 -->
    <a-timeline v-if="activities && activities.length">
      <a-timeline-item v-for="act in activities" :key="act.id" :color="timelineColor(act.type)">
        <!-- 动态项，点击跳转到对应页面 -->
        <div class="activity-item" @click="navigateTo(act.routePath)">
          <span class="activity-type">
            <a-icon :type="activityIcon(act.type)" :style="{ color: activityColor(act.type), marginRight: '4px' }" />
            {{ act.typeLabel }}
          </span>
          <span class="activity-desc">{{ act.description }}</span>
          <span class="activity-time">{{ act.time }}</span>
        </div>
      </a-timeline-item>
    </a-timeline>
    <!-- 空态提示：暂无最近动态 -->
    <a-empty v-else description="暂无最近动态" :image-style="{ height: '48px' }" />
  </div>
</template>
<script>
export default {
  name: 'DashboardTimeline',
  /**
   * 组件属性
   * @param {Array} activities - 动态活动列表数组，每项包含id、type、typeLabel、description、time、routePath
   */
  props: { activities: { type: Array, default: () => [] } },
  methods: {
    /**
     * 获取时间线点的颜色
     * @param {string} type - 动态类型（discovery/change/issue/review）
     * @returns {string} 颜色值
     */
    timelineColor(type) { return { discovery: 'blue', change: 'green', issue: 'red', review: 'orange' }[type] || 'gray' },
    /**
     * 获取动态类型对应的图标名称
     * @param {string} type - 动态类型（discovery/change/issue/review）
     * @returns {string} 图标名称
     */
    activityIcon(type) {
      return { discovery: 'deployment-unit', change: 'reload', issue: 'warning', review: 'audit' }[type] || 'info-circle'
    },
    /**
     * 获取动态类型对应的颜色值
     * @param {string} type - 动态类型（discovery/change/issue/review）
     * @returns {string} 颜色值
     */
    activityColor(type) {
      return { discovery: '#4361EE', change: '#10B981', issue: '#EF4444', review: '#F59E0B' }[type] || '#8c8c8c'
    },
    /**
     * 跳转到指定路径
     * @param {string} path - 目标路由路径（格式：/db-monitor/xxx）
     * @returns {void} 无返回值
     */
    navigateTo(path) {
      if (!path) return
      const pathMap = {
        // '/db-monitor/changes' 已移除：变更管理组从菜单隐藏（2026-08-31 对照菜单修补）
        '/db-monitor/issues': 'quality-govern',
        '/db-monitor/schema': 'meta-workspace',
        '/db-monitor/relation-discovery': 'relation-manage',
        '/db-monitor/relation-config': 'relation-manage',
        '/db-monitor/review': 'relation-manage',
        '/db-monitor/review-history': 'relation-manage',
        '/db-monitor/check-rules': 'quality-rule',
        // 2026-09-11 清理：抽样日志已下线，历史入口降级到质量总览
        '/db-monitor/sampling-log': 'quality-monitor',
        '/db-monitor/dataflow-map': 'lineage-analysis',
        '/db-monitor/lineage-analysis': 'lineage-analysis',
        '/db-monitor/dashboard': 'dashboard'
      }
      const cleanPath = path.split('?')[0]
      const target = pathMap[cleanPath]
      if (target) {
        if (typeof target === 'string') {
          this.$emit('navigate', { path: target })
        } else {
          this.$emit('navigate', { path: target.path, params: target.params })
        }
      }
    }
  }
}
</script>
<style lang="less" scoped>
@import '../styles/variables.less';
.timeline-card { background: #fff; border-radius: @card-radius; border: 1px solid @border-color; padding: 16px; box-shadow: @shadow-1; margin-bottom: 16px; }
.timeline-title { font-size: 14px; font-weight: 600; color: @text-color; margin-bottom: 12px; }
.activity-item { cursor: pointer; &:hover { color: @primary-color; } }
.activity-type { font-weight: 600; margin-right: 8px; }
.activity-desc { color: @text-color-secondary; }
.activity-time { font-size: 12px; color: @text-color-muted; margin-left: 8px; }
</style>
