<!--
  数据流向图统计面板组件
  功能：
    1. 展示关系图的统计数据：总节点数、总边数、跨空间边数、孤立节点数
    2. 各项统计数据以卡片形式展示
    3. 鼠标悬停时有阴影和上移动画效果
--><template>
  <!-- 统计面板容器 -->
  <div class="dataflow-stats-panel">
    <!-- 总节点数统计 -->
    <div class="stat-item">
      <div class="stat-value">{{ totalNodes }}</div>
      <div class="stat-label">总节点数</div>
    </div>
    <!-- 总边数统计 -->
    <div class="stat-item">
      <div class="stat-value">{{ totalEdges }}</div>
      <div class="stat-label">总边数</div>
    </div>
    <!-- 跨空间边数统计（红色显示） -->
    <div class="stat-item">
      <div class="stat-value" style="color: #ff4d4f;">{{ crossSpaceEdges }}</div>
      <div class="stat-label">跨空间边数</div>
    </div>
    <!-- 孤立节点数统计（紫色显示） -->
    <div class="stat-item">
      <div class="stat-value" style="color: #722ed1;">{{ orphanNodes }}</div>
      <div class="stat-label">孤立节点数</div>
    </div>
    <div class="stat-item">
      <div class="stat-value" :style="{ color: tierBadgeColor }">{{ tierLabelText }}</div>
      <div class="stat-label">当前档位（B）</div>
    </div>
    <div class="stat-item">
      <div class="stat-value" :style="{ color: capacityUsed > 90 ? '#ff4d4f' : '#1890ff' }">{{ capacityText }}</div>
      <div class="stat-label">
        可见真实节点（上限 150）
        <a-progress :percent="capacityUsed" :show-info="false" :stroke-color="tierBadgeColor" style="margin-top:4px;" size="small" />
      </div>
    </div>
    <div class="stats-actions" v-if="allowExpandAll || allowCollapseAll">
      <a-button size="small" type="link" :disabled="!allowCollapseAll" title="收起所有已展开群，回到纯聚类视图" @click="$emit('panel-action', 'collapse-all')">
        <a-icon type="shrink" /> 折叠全部
      </a-button>
      <a-button size="small" type="link" :disabled="!allowExpandAll" title="仅当展开后总节点 ≤ 150 可用" @click="$emit('panel-action', 'expand-all')">
        <a-icon type="arrows-alt" /> 一键展开
      </a-button>
    </div>
  </div>
</template>
<script>
export default {
  name: 'DataFlowStatsPanel',
  /**
   * 组件属性
   * @param {Array} nodes - 节点数组
   * @param {Array} edges - 边数组
   */
  props: {
    nodes: { type: Array, default: () => [] },
    edges: { type: Array, default: () => [] },
    clusterStats: { type: Object, default: () => ({ tier:1, tierLabel:'精美档', groupCount:0, expandedGroupCount:0, visibleRealNodeCount:0, limit:150, capacityUsedPct:0 }) },
    allowExpandAll:   { type: Boolean, default: false },
    allowCollapseAll: { type: Boolean, default: false }
  },
  /**
   * 计算属性
   * - totalNodes：总节点数
   * - totalEdges：总边数
   * - crossSpaceEdges：跨空间边数
   * - orphanNodes：孤立节点数
   */
  computed: {
    /**
     * 总节点数
     * @returns {number} 节点总数
     */
    totalNodes() {
      return this.nodes.length
    },
    /**
     * 总边数
     * @returns {number} 边总数
     */
    totalEdges() {
      return this.edges.length
    },
    /**
     * 跨空间边数
     * @returns {number} 跨空间的边数量
     */
    crossSpaceEdges() {
      return this.edges.filter(e => e.crossSpace).length
    },
    /**
     * 孤立节点数
     * @returns {number} 孤立节点数量
     */
    orphanNodes() {
      return this.nodes.filter(n => n.isOrphan).length
    },
    tierBadgeColor() {
      const t = this.clusterStats ? this.clusterStats.tier : 1
      if (t === 1) return '#52c41a'
      if (t === 2) return '#faad14'
      if (t === 3) return '#ff4d4f'
      return '#8c8c8c'
    },
    tierLabelText() {
      return (this.clusterStats && this.clusterStats.tierLabel) || '—'
    },
    capacityText() {
      const cs = this.clusterStats || {}
      const cur = (cs.visibleRealNodeCount != null) ? cs.visibleRealNodeCount : 0
      const lim = (cs.limit != null) ? cs.limit : 150
      return cur + '/' + lim
    },
    capacityUsed() {
      const cs = this.clusterStats || {}
      return (cs.capacityUsedPct != null) ? cs.capacityUsedPct : 0
    }
  }
}
</script>
<style lang="less" scoped>
@import '../styles/variables.less';

.dataflow-stats-panel {
  display: flex;
  gap: @space-lg;
  margin-bottom: @space-lg;
}
.stat-item {
  background: @bg-color;
  border: 1px solid @border-color;
  border-radius: @card-radius;
  box-shadow: @shadow-sm;
  padding: 12px 20px;
  text-align: center;
  flex: 1;
  transition: all @animation-duration @animation-ease;
  &:hover {
    box-shadow: @shadow-2;
    transform: translateY(-2px);
  }
}
.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: @brand-primary;
  line-height: 1.2;
}
.stat-label {
  font-size: @font-size-body;
  color: @text-color-secondary;
  margin-top: @space-xs;
}
.stats-actions {
  margin-left: auto;
  display: flex;
  gap: 4px;
  align-items: center;
}
.dataflow-stats-panel {
  align-items: stretch;
}
.stat-label {
  line-height: 1.3;
}
</style>
