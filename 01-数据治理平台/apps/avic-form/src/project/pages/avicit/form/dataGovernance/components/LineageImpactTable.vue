<!--
  血缘影响分析统计组件
  功能：
    1. 展示指定表的血缘影响统计数据
    2. 包含受影响表数、最大深度、跨空间数、总节点数、循环检测
    3. 无数据时显示空状态
--><template>
  <!-- 影响统计表容器 -->
  <div class="lineage-impact-table">
    <!-- 统计数据展示区 -->
    <div v-if="stats && stats.tableName" class="impact-summary">
      <!-- 受影响表数 -->
      <div class="impact-item">
        <div class="impact-value">{{ stats.affectedTableCount || 0 }}</div>
        <div class="impact-label">受影响表数</div>
      </div>
      <!-- 最大深度 -->
      <div class="impact-item">
        <div class="impact-value">{{ stats.maxDepth || 0 }}</div>
        <div class="impact-label">最大深度</div>
      </div>
      <!-- 跨空间数（红色显示） -->
      <div class="impact-item">
        <div class="impact-value" style="color: #ff4d4f;">{{ stats.crossSpaceCount || 0 }}</div>
        <div class="impact-label">跨空间数</div>
      </div>
      <!-- 总节点数 -->
      <div class="impact-item">
        <div class="impact-value">{{ stats.totalNodes || 0 }}</div>
        <div class="impact-label">总节点数</div>
      </div>
      <!-- 循环检测（有循环显示红色，无循环显示绿色） -->
      <div class="impact-item">
        <div class="impact-value" :style="{ color: stats.hasCycle ? '#ff4d4f' : '#52c41a' }">
          {{ stats.hasCycle ? '存在循环' : '无循环' }}
        </div>
        <div class="impact-label">循环检测</div>
      </div>
    </div>
    <!-- 空状态 -->
    <a-empty v-else description="暂无统计数据" />
  </div>
</template>
<script>
export default {
  name: 'LineageImpactTable',
  /**
   * 组件属性
   * @param {Object} stats - 血缘影响统计对象，包含tableName、affectedTableCount、maxDepth、crossSpaceCount、totalNodes、hasCycle
   */
  props: {
    stats: { type: Object, default: () => ({}) }
  }
}
</script>
<style lang="less" scoped>
@import '../styles/variables.less';
.lineage-impact-table {
  padding: @space-lg;
}
.impact-summary {
  display: flex;
  gap: @space-md;
}
.impact-item {
  background: @bg-color-light;
  border: 1px solid @border-color-split;
  border-radius: @card-radius;
  padding: 12px 16px;
  text-align: center;
  flex: 1;
  transition: all @animation-duration @animation-ease;
  &:hover {
    box-shadow: @shadow-1;
    transform: translateY(-2px);
  }
}
.impact-value {
  font-size: 24px;
  font-weight: 700;
  color: @primary-color;
  line-height: 1.2;
  font-family: @font-family-data;
}
.impact-label {
  font-size: @font-size-sm;
  color: @text-color-secondary;
  margin-top: @space-xs;
}
</style>
