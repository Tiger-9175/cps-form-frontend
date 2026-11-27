<template>
  <div class="stat-card an-card" :style="{ '--accent': color }">
    <div class="stat-icon">
      <a-icon :type="icon" />
    </div>
    <div class="stat-body">
      <div class="stat-label">{{ label }}</div>
      <div class="stat-value an-num">
        {{ value }}<span v-if="suffix" class="stat-suffix">{{ suffix }}</span>
      </div>
      <div v-if="hint" class="stat-hint">{{ hint }}</div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'StatCard',
  props: {
    label: { type: String, required: true },
    value: { type: [String, Number], default: 0 },
    suffix: { type: String, default: '' },
    hint: { type: String, default: '' },
    icon: { type: String, default: 'bar-chart' },
    color: { type: String, default: '#2563eb' }
  }
}
</script>

<style scoped>
.stat-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px 18px;
  position: relative;
  overflow: hidden;
}
.stat-card::after {
  content: '';
  position: absolute;
  left: 0;
  top: 14px;
  bottom: 14px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--accent);
}
.stat-icon {
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  color: var(--accent);
  background: #f1f5f9;
  background: color-mix(in srgb, var(--accent) 12%, #ffffff);
}
.stat-body {
  min-width: 0;
}
.stat-label {
  font-size: 12px;
  color: var(--an-muted);
  letter-spacing: 0.3px;
}
.stat-value {
  margin-top: 4px;
  font-size: 24px;
  font-weight: 600;
  color: var(--an-ink);
  line-height: 1.2;
}
.stat-suffix {
  margin-left: 4px;
  font-size: 12px;
  font-weight: 400;
  color: var(--an-muted);
}
.stat-hint {
  margin-top: 4px;
  font-size: 12px;
  color: #94a3b8;
}
</style>
