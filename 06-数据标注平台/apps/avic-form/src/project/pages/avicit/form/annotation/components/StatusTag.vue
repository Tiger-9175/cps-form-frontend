<template>
  <span class="st-tag" :style="{ background: meta.bg, color: meta.fg }">
    <a-icon v-if="meta.icon" :type="meta.icon" />
    {{ meta.name }}
  </span>
</template>

<script>
/**
 * 状态标签：实色底 + 白字，保证在表格/卡片中一眼可辨。
 * 与后端枚举一一对应；未识别状态回退为灰底原值。
 */
const TASK_STATUS = {
  DRAFT: { name: '草稿', bg: '#eef2f7', fg: '#475569', icon: 'edit' },
  PUBLISHED: { name: '招募中', bg: '#2563eb', fg: '#ffffff', icon: 'sound' },
  IN_PROGRESS: { name: '标注中', bg: '#0891b2', fg: '#ffffff', icon: 'sync' },
  QC: { name: '质检中', bg: '#7c3aed', fg: '#ffffff', icon: 'audit' },
  COMPLETED: { name: '已完成', bg: '#059669', fg: '#ffffff', icon: 'check-circle' },
  CLOSED: { name: '已关闭', bg: '#94a3b8', fg: '#ffffff', icon: 'stop' }
}

const ITEM_STATUS = {
  PENDING: { name: '待领取', bg: '#eef2f7', fg: '#64748b' },
  CLAIMED: { name: '已领取', bg: '#dbeafe', fg: '#1d4ed8' },
  ANNOTATING: { name: '标注中', bg: '#cffafe', fg: '#0e7490' },
  SUBMITTED: { name: '待质检', bg: '#ede9fe', fg: '#6d28d9' },
  QC_PASSED: { name: '质检通过', bg: '#ccfbf1', fg: '#0f766e' },
  QC_REJECTED: { name: '已驳回', bg: '#fee2e2', fg: '#b91c1c' },
  ACCEPTED: { name: '已验收', bg: '#dcfce7', fg: '#15803d' }
}

const SETTLE_STATUS = {
  PENDING: { name: '待发放', bg: '#fef3c7', fg: '#b45309' },
  PAID: { name: '已发放', bg: '#dcfce7', fg: '#15803d' },
  REJECTED: { name: '已驳回', bg: '#fee2e2', fg: '#b91c1c' }
}

const CHANGE_TYPE = {
  EARN: { name: '任务获得', bg: '#dcfce7', fg: '#15803d' },
  DEDUCT: { name: '扣减', bg: '#fee2e2', fg: '#b91c1c' },
  SETTLE: { name: '结算发放', bg: '#dbeafe', fg: '#1d4ed8' },
  ADJUST: { name: '人工调整', bg: '#eef2f7', fg: '#475569' }
}

const DIFFICULTY = {
  EASY: { name: '简单', bg: '#dcfce7', fg: '#15803d' },
  NORMAL: { name: '普通', bg: '#dbeafe', fg: '#1d4ed8' },
  HARD: { name: '困难', bg: '#ffedd5', fg: '#c2410c' }
}

const MAPS = {
  task: TASK_STATUS,
  item: ITEM_STATUS,
  settle: SETTLE_STATUS,
  change: CHANGE_TYPE,
  difficulty: DIFFICULTY
}

export default {
  name: 'StatusTag',
  props: {
    type: { type: String, default: 'item' },
    code: { type: String, default: '' }
  },
  computed: {
    meta() {
      const map = MAPS[this.type] || ITEM_STATUS
      return map[this.code] || { name: this.code || '-', bg: '#eef2f7', fg: '#64748b' }
    }
  }
}
</script>

<style scoped>
.st-tag {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 0 8px;
  height: 20px;
  border-radius: 10px;
  font-size: 11.5px;
  line-height: 20px;
  white-space: nowrap;
}
</style>
