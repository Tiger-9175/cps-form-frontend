<template>
  <div class="dp-placeholder">
    <div class="dp-placeholder-head">
      <span class="dp-badge">B1 脚手架</span>
      <h2 class="dp-placeholder-title">{{ title }}</h2>
      <p class="dp-placeholder-sub">{{ subtitle }}</p>
    </div>

    <div class="dp-status-card">
      <span class="dp-status-dot" :class="statusClass"></span>
      <div>
        <div class="dp-status-title">后端健康检查</div>
        <div class="dp-status-text">{{ statusText }}</div>
      </div>
    </div>

    <div class="dp-meta-grid">
      <div class="dp-meta-card">
        <div class="dp-meta-label">当前阶段</div>
        <div class="dp-meta-value">B1 脚手架</div>
        <div class="dp-meta-hint">包结构、健康检查、菜单、DDL 已就绪</div>
      </div>
      <div class="dp-meta-card">
        <div class="dp-meta-label">API 前缀</div>
        <div class="dp-meta-value dp-mono">/api/form/dp</div>
        <div class="dp-meta-hint">与旧 /api/form/annotation 隔离</div>
      </div>
      <div class="dp-meta-card">
        <div class="dp-meta-label">数据表</div>
        <div class="dp-meta-value dp-mono">LCQD.DP_*</div>
        <div class="dp-meta-hint">同 schema、不同前缀，不新增数据源</div>
      </div>
    </div>

    <div class="dp-next">
      <div class="dp-next-title">下一批（B2）</div>
      <ul>
        <li>数据集 / 版本 / 样本版本</li>
        <li>模板 / 标签集 / 规范</li>
        <li>任务 / 工作项 / 提交 / 质检</li>
      </ul>
    </div>
  </div>
</template>

<script>
import dpService from '../data/dpService'

export default {
  name: 'DpPlaceholderView',
  props: {
    title: { type: String, default: '数据标注平台 V2' },
    subtitle: { type: String, default: '页面建设中' }
  },
  data() {
    return {
      health: null,
      error: ''
    }
  },
  computed: {
    statusClass() {
      if (this.error) return 'is-error'
      if (!this.health) return 'is-pending'
      return 'is-ok'
    },
    statusText() {
      if (this.error) return '未连接：' + this.error
      if (!this.health) return '检查中…'
      return '正常 · ' + (this.health.module || 'dataproduct') + ' · ' + (this.health.version || '')
    }
  },
  mounted() {
    this.checkHealth()
  },
  methods: {
    checkHealth() {
      dpService
        .health()
        .then(res => {
          this.health = res.data || {}
        })
        .catch(err => {
          this.error = (err && err.message) || '后端未启动'
        })
    }
  }
}
</script>
