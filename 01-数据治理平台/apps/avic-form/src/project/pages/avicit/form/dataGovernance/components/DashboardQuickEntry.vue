<!--
  仪表盘快捷入口组件
  功能：
    1. 展示四个快捷入口卡片：变更日志、质量问题、人工审查、关系发现
    2. 每个卡片显示图标、标签和待处理数量徽标
    3. 点击卡片跳转到对应功能页面
--><template>
  <!-- 快捷入口卡片行容器 -->
  <div class="quick-entry-row">
    <!-- 快捷入口卡片，根据 entries 数组循环渲染 -->
    <div v-for="entry in entries" :key="entry.key" class="quick-entry-card" :class="'entry-' + entry.color" @click="navigateTo(entry.route)">
      <div class="entry-icon"><a-icon :type="entry.icon" /></div>
      <div class="entry-info">
        <div class="entry-label">{{ entry.label }}</div>
        <!-- 待处理数量徽标，数量大于0时显示 -->
        <a-badge v-if="entry.count > 0" :count="entry.count" :overflow-count="99" />
      </div>
    </div>
  </div>
</template>
<script>
export default {
  name: 'DashboardQuickEntry',
  /**
   * 组件属性
   * @param {Object} badgeCounts - 各模块待处理数量对象，包含changes、issues、review、relationDiscovery
   */
  props: { badgeCounts: { type: Object, default: () => {} } },
  /**
   * 计算属性：快捷入口列表
   * 根据 badgeCounts 生成四个快捷入口的配置数据
   */
  computed: {
    entries() {
      const bc = this.badgeCounts || {}
      // 2026-08-31 对照菜单删减：移除"变更日志"入口（变更管理组已从菜单隐藏，跳转目标不存在）
      // 2026-11-07「数据工作台」下线后，其 6 个快捷入口迁移至此（业务看板随之下线，不再保留）
      return [
        { key: 'issues', label: '质量问题', icon: 'warning', color: 'blue', route: '/db-monitor/issues', count: bc.issues || 0 },
        { key: 'review', label: '人工审查', icon: 'audit', color: 'orange', route: '/db-monitor/review', count: bc.review || 0 },
        { key: 'discovery', label: '关系发现', icon: 'deployment-unit', color: 'purple', route: '/db-monitor/relation-discovery', count: bc.relationDiscovery || 0 },
        // ---- 原「数据工作台」入口（route 直接使用菜单 path）----
        { key: 'asset', label: '资产目录', icon: 'folder', color: 'green', route: 'asset-overview' },
        { key: 'query', label: '智能查数', icon: 'search', color: 'cyan', route: 'smart-query' },
        { key: 'apply', label: '申请数据', icon: 'key', color: 'gold', route: 'perm-apply' },
        { key: 'requirement', label: '提需求', icon: 'form', color: 'geekblue', route: 'data-requirement' },
        { key: 'favorites', label: '我的查询方案', icon: 'star', color: 'magenta', route: 'favorites' }
      ]
    }
  },
  methods: {
    /**
     * 跳转到指定路由
     * @param {string} route - 目标路由路径（格式：/db-monitor/xxx）
     * @returns {void} 无返回值
     */
    navigateTo(route) {
      if (!route) return
      const pathMap = {
        // '/db-monitor/changes' → 'changes' 已于 2026-09-01 移除：变更管理组菜单整组 hidden，
        //   且后端 DashboardService 的变更动态已改跳 /db-monitor/lineage-analysis，此映射不可达
        //   （与 DashboardTimeline.vue 的处理保持一致）
        '/db-monitor/issues': 'quality-govern',
        '/db-monitor/review': 'relation-manage',
        '/db-monitor/relation-discovery': 'relation-manage',
        '/db-monitor/relation-config': 'relation-manage',
        '/db-monitor/review-history': 'relation-manage',
        '/db-monitor/schema': 'meta-workspace',
        '/db-monitor/check-rules': 'quality-rule',
        // 2026-09-11 清理：抽样日志已下线，历史入口降级到质量总览
        '/db-monitor/sampling-log': 'quality-monitor',
        '/db-monitor/dashboard': 'dashboard',
        // 2026-11-07：原「数据工作台」入口直接使用菜单 path，此处透传
        'asset-overview': 'asset-overview',
        'smart-query': 'smart-query',
        'perm-apply': 'perm-apply',
        'data-requirement': 'data-requirement',
        'favorites': 'favorites'
      }
      const cleanPath = route.split('?')[0]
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
.quick-entry-row { display: flex; gap: 16px; margin-bottom: 16px; }
.quick-entry-card { flex: 1; background: #fff; border-radius: @card-radius; border: 1px solid @border-color; padding: 16px; display: flex; align-items: center; gap: 12px; cursor: pointer; transition: all @animation-duration @animation-ease; box-shadow: @shadow-1; &:hover { box-shadow: @shadow-2; transform: translateY(-2px); } }
.entry-icon { width: 36px; height: 36px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 18px; color: #fff; }
.entry-blue .entry-icon { background: #4361EE; }
.entry-red .entry-icon { background: #EF4444; }
.entry-orange .entry-icon { background: #F59E0B; }
.entry-purple .entry-icon { background: #8B5CF6; }
.entry-info { display: flex; align-items: center; gap: 8px; }
.entry-label { font-size: 14px; font-weight: 600; color: @text-color; }
</style>
