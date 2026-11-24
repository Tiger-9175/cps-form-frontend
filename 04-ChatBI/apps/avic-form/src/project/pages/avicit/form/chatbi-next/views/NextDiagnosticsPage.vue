<template>
  <div class="next-diag">
    <div class="next-head">
      <div>
        <div class="next-title">SQL 诊断</div>
        <div class="next-sub">新平台执行边界：只读、单语句、语义模型表白名单、最大行数限制。</div>
      </div>
      <a-button size="small" icon="reload" @click="refresh">刷新服务</a-button>
    </div>

    <div class="next-grid">
      <div class="next-card">
        <div class="next-card-title">服务状态</div>
        <div class="next-health">
          <span class="next-health-dot" :class="{ ok: health.status === 'UP' }"></span>
          {{ health.status || 'UNKNOWN' }}
        </div>
        <div class="next-kv"><span>数据集</span><b>{{ health.datasets || 0 }}</b></div>
        <div class="next-kv"><span>语义版本</span><b>{{ health.semanticVersion || '-' }}</b></div>
        <div class="next-kv"><span>LLM</span><b>deepseek-flash</b></div>
      </div>

      <div class="next-card">
        <div class="next-card-title">执行约束</div>
        <div class="next-rule"><a-icon type="check-circle" /> 仅允许 SELECT / WITH</div>
        <div class="next-rule"><a-icon type="check-circle" /> 禁止 DML / DDL / 多语句</div>
        <div class="next-rule"><a-icon type="check-circle" /> 表白名单来自语义模型</div>
        <div class="next-rule"><a-icon type="check-circle" /> 执行层最多返回 50 行</div>
      </div>
    </div>

    <div class="next-card next-validator">
      <div class="next-card-title">SQL Guard 测试</div>
      <a-textarea v-model="sql" :rows="6" placeholder="粘贴 SQL 进行校验" />
      <div class="next-actions">
        <a-button type="primary" :loading="checking" @click="validate">执行校验</a-button>
        <a-button @click="fillGood">填入 SELECT 示例</a-button>
        <a-button @click="fillBad">填入 DELETE 示例</a-button>
      </div>
      <div v-if="result" class="next-result" :class="{ bad: !result.valid }">
        <div class="next-result-head">
          <span>{{ result.valid ? '通过' : '拒绝' }}</span>
          <span class="next-tables">tables: {{ (result.tables || []).join(', ') || '-' }}</span>
        </div>
        <div v-if="result.errors && result.errors.length" class="next-errors">
          <div v-for="e in result.errors" :key="e">· {{ e }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { fetchNextHealth, validateNextSql } from '../data/nextApi'

export default {
  name: 'NextDiagnosticsPage',
  data() {
    return { health: {}, sql: '', checking: false, result: null }
  },
  mounted() { this.refresh() },
  methods: {
    async refresh() {
      try { this.health = await fetchNextHealth() } catch (e) { this.$message.error(e.message) }
    },
    async validate() {
      if (!this.sql.trim()) return
      this.checking = true
      try {
        this.result = await validateNextSql(this.sql)
      } catch (e) {
        this.$message.error(e.message || '校验失败')
      } finally {
        this.checking = false
      }
    },
    fillGood() {
      this.sql = 'SELECT COUNT(*) AS "数量" FROM LCQD.DG_BUSINESS_OBJECT'
      this.result = null
    },
    fillBad() {
      this.sql = 'DELETE FROM LCQD.RS_RECORD'
      this.result = null
    }
  }
}
</script>

<style scoped>
.next-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
.next-title { font-size: 18px; font-weight: 700; color: #111827; }
.next-sub { margin-top: 5px; font-size: 12px; color: #7c8599; }
.next-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.next-card { background: #fff; border: 1px solid #e7ebf3; border-radius: 10px; padding: 14px; }
.next-card-title { font-size: 13px; font-weight: 700; color: #111827; margin-bottom: 10px; }
.next-health { display: flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 600; color: #334155; }
.next-health-dot { width: 8px; height: 8px; border-radius: 50%; background: #f59e0b; }
.next-health-dot.ok { background: #10b981; box-shadow: 0 0 0 3px rgba(16,185,129,.12); }
.next-kv { display: flex; justify-content: space-between; border-top: 1px dashed #e2e8f0; padding: 7px 0; font-size: 11px; color: #8b93a7; }
.next-kv b { color: #1f2937; }
.next-rule { display: flex; gap: 7px; align-items: center; color: #059669; font-size: 11px; padding: 4px 0; }
.next-validator { margin-top: 12px; }
.next-actions { display: flex; gap: 8px; margin-top: 10px; }
.next-result { margin-top: 12px; border-radius: 8px; padding: 10px; background: #ecfdf5; color: #047857; font-size: 12px; }
.next-result.bad { background: #fff1f2; color: #be123c; }
.next-result-head { display: flex; justify-content: space-between; font-weight: 600; }
.next-tables { font-size: 10px; font-weight: 400; opacity: .8; }
.next-errors { margin-top: 7px; line-height: 1.7; }
</style>
