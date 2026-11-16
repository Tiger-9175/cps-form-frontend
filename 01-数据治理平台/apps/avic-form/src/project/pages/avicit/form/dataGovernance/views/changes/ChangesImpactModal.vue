<!--
  变更影响评估弹窗组件
  功能：展示变更对下游表的影响统计、建议及受影响表列表
-->
<template>
  <a-modal
    :visible="visible"
    :footer="null"
    :width="720"
    :centered="true"
    @cancel="$emit('close')"
  >
    <div slot="title" class="impact-modal-title">
      <a-icon type="apartment" style="margin-right: 8px; color: #0284c7;" />
      <span>变更影响评估</span>
      <a-tag v-if="impactRow && impactRow.impactData" :color="getImpactTagColor(impactRow.impactData.impactLevel)" style="margin-left: 12px;">
        {{ getImpactLevelText(impactRow.impactData.impactLevel) }}
      </a-tag>
    </div>
    <div v-if="impactRow && impactRow.impactData" class="impact-modal-body">
      <!-- 变更信息摘要 -->
      <div class="impact-change-info">
        <span class="impact-change-label">变更表：</span>
        <span class="impact-change-value">{{ impactRow.tableName }}</span>
        <a-divider type="vertical" />
        <span class="impact-change-label">表空间：</span>
        <span class="impact-change-value">{{ impactRow.tablespace }}</span>
        <a-divider type="vertical" />
        <span class="impact-change-label">变更：</span>
        <span class="impact-change-value">{{ getChangeTypeText(impactRow.changeType) }} {{ impactRow.columnName || '' }}</span>
      </div>
      <!-- 影响统计数据 -->
      <div class="impact-stats">
        <div class="impact-stat-item">
          <div class="impact-stat-value blue">{{ impactRow.impactData.affectedTableCount || 0 }}</div>
          <div class="impact-stat-label">影响表数</div>
        </div>
        <div class="impact-stat-item">
          <div class="impact-stat-value orange">{{ impactRow.impactData.crossTablespaceCount || 0 }}</div>
          <div class="impact-stat-label">跨表空间</div>
        </div>
        <div class="impact-stat-item">
          <div class="impact-stat-value purple">{{ impactRow.impactData.maxDepth || 0 }}</div>
          <div class="impact-stat-label">影响深度</div>
        </div>
        <div class="impact-stat-item">
          <div class="impact-stat-value" :class="impactRow.impactData.hasCycle ? 'red' : 'green'">
            <a-icon v-if="impactRow.impactData.hasCycle" type="exclamation-circle" />
            <span v-else>无</span>
          </div>
          <div class="impact-stat-label">循环依赖</div>
        </div>
      </div>
      <!-- 影响建议 -->
      <div class="impact-suggestion" v-if="impactRow.impactData.suggestion">
        <a-icon type="bulb" style="margin-right: 6px;" />
        <span>{{ impactRow.impactData.suggestion }}</span>
      </div>
      <!-- 下游影响表列表 -->
      <div class="impact-tables" v-if="impactRow.impactData.affectedTables && impactRow.impactData.affectedTables.length > 0">
        <div class="impact-tables-title">下游影响表（共 {{ impactRow.impactData.affectedTables.length }} 张）</div>
        <div class="impact-tables-list">
          <div v-for="(t, idx) in impactRow.impactData.affectedTables" :key="idx" class="impact-table-item">
            <span class="impact-table-name">{{ t.tableName }}</span>
            <span class="impact-table-space">{{ t.tablespace }}</span>
            <span class="impact-table-depth">深度 {{ t.depth }}</span>
          </div>
        </div>
      </div>
      <div v-else class="impact-no-downstream">
        <a-icon type="info-circle" style="margin-right: 4px;" />
        暂无下游依赖表
      </div>
    </div>
    <div v-else class="no-impact-modal">
      暂无影响评估数据
    </div>
  </a-modal>
</template>

<script>
import { getChangeTypeVisual } from '@projectPages/avicit/form/dataGovernance/utils/status-visual'

export default {
  name: 'ChangesImpactModal',
  props: {
    visible: { type: Boolean, default: false },
    impactRow: { type: Object, default: null }
  },
  methods: {
    getChangeTypeText(type) { return getChangeTypeVisual(type).text },
    getImpactTagColor(level) {
      const map = { HIGH: '#ff4d4f', MEDIUM: '#faad14', LOW: '#52c41a' }
      return map[level] || '#8c8c8c'
    },
    getImpactLevelText(level) {
      const map = { HIGH: '高影响', MEDIUM: '中影响', LOW: '低影响' }
      return map[level] || '未知'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../../styles/variables.less';

.impact-modal-title {
  display: flex;
  align-items: center;
  font-size: 16px;
  font-weight: 600;
}

.impact-modal-body {
  padding: 8px 4px;
}

.impact-change-info {
  background: #f0f9ff;
  border: 1px solid #bae6fd;
  border-radius: @card-radius;
  padding: 12px 16px;
  margin-bottom: 20px;
  font-size: 13px;
}
.impact-change-label {
  color: @text-color-muted;
  margin-right: 4px;
}
.impact-change-value {
  font-weight: 600;
  color: #0c4a6e;
}

.impact-stats {
  display: flex;
  gap: 16px;
  margin-bottom: 20px;
}
.impact-stat-item {
  flex: 1;
  min-width: 0;
  text-align: center;
  padding: 18px 12px;
  background: @bg-color-light;
  border: 1px solid @border-color;
  border-radius: @card-radius;
  transition: all @animation-duration @animation-ease;
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    background: @bg-color;
  }
}
.impact-stat-value {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.2;
  margin-bottom: 8px;
  &.blue { color: #0284c7; }
  &.orange { color: #ea580c; }
  &.purple { color: #7c3aed; }
  &.red { color: #dc2626; }
  &.green { color: #16a34a; }
}
.impact-stat-label {
  font-size: 13px;
  color: @text-color-muted;
  white-space: nowrap;
}

.impact-suggestion {
  display: flex;
  align-items: flex-start;
  padding: 12px 16px;
  background: #fffbeb;
  border: 1px solid #fcd34d;
  border-radius: @card-radius;
  font-size: 13px;
  color: #92400e;
  margin-bottom: 20px;
  line-height: 1.6;
}

.impact-tables-title {
  font-size: 14px;
  color: #334155;
  margin-bottom: 10px;
  font-weight: 600;
}
.impact-tables-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  max-height: 200px;
  overflow-y: auto;
  padding: 4px;
}
.impact-table-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 12px;
  background: @bg-color-light;
  border: 1px solid @border-color;
  border-radius: @card-radius;
  font-size: 12px;
}
.impact-table-name {
  font-weight: 600;
  color: @text-color;
}
.impact-table-space {
  color: #94a3b8;
}
.impact-table-depth {
  color: #0284c7;
  background: #e0f2fe;
  padding: 2px 8px;
  border-radius: 4px;
  font-weight: 500;
  font-size: 11px;
}

.impact-no-downstream {
  padding: 24px;
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
  background: @bg-color-light;
  border: 1px dashed #cbd5e1;
  border-radius: @card-radius;
}

.no-impact-modal {
  padding: 40px;
  text-align: center;
  color: #94a3b8;
  font-size: 14px;
}
</style>
