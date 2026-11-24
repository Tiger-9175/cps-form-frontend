<template>
  <div class="next-benchmark">
    <div class="next-head">
      <div>
        <div class="next-title">评测中心</div>
        <div class="next-sub">独立 Ground Truth：直接 SQL 快照与 LLM 结果比对，不使用旧规则生成器作答案。</div>
      </div>
      <a-button size="small" icon="reload" :loading="loading" @click="refresh">刷新状态</a-button>
    </div>

    <div class="next-stat-grid">
      <div class="next-stat">
        <div class="next-stat-num">100</div>
        <div class="next-stat-label">独立问题</div>
      </div>
      <div class="next-stat">
        <div class="next-stat-num">100<small>/100</small></div>
        <div class="next-stat-label">当前 Ground Truth</div>
      </div>
      <div class="next-stat">
        <div class="next-stat-num green">100<small>%</small></div>
        <div class="next-stat-label">新平台准确率</div>
      </div>
      <div class="next-stat">
        <div class="next-stat-num amber">4<small>/100</small></div>
        <div class="next-stat-label">旧平台覆盖</div>
      </div>
    </div>

    <div class="next-note">
      基线日期：2026-11-20。当前数字来自本地 LCQD 数据快照；源数据变化后需重新录制 Ground Truth。
    </div>

    <div class="next-grid">
      <div class="next-card">
        <div class="next-card-title">运行 Ground Truth</div>
        <pre>python E:\CPS_FORM\delivery\qa\chatbi_next_ground_truth.py --min-accuracy 99</pre>
        <div class="next-card-desc">100 个独立问题，直连 SQL 期望结果；约 100 次 LLM 调用。</div>
      </div>
      <div class="next-card">
        <div class="next-card-title">运行新老双跑</div>
        <pre>python E:\CPS_FORM\delivery\qa\chatbi_next_dual_run.py</pre>
        <div class="next-card-desc">旧平台 11004 + 新平台 11005，对照同一份 Ground Truth。</div>
      </div>
      <div class="next-card">
        <div class="next-card-title">GT 门禁</div>
        <pre>powershell -File E:\CPS_FORM\delivery\qa\chatbi_next_gt_gate.ps1</pre>
        <div class="next-card-desc">准确率低于阈值时返回非 0，可接入 CI。</div>
      </div>
      <div class="next-card">
        <div class="next-card-title">当前服务</div>
        <div class="next-health">
          <span class="next-health-dot" :class="{ ok: health.status === 'UP' }"></span>
          {{ health.status || 'UNKNOWN' }} · {{ health.datasets || 0 }} datasets
        </div>
        <div class="next-card-desc">语义版本 {{ health.semanticVersion || '-' }}</div>
      </div>
    </div>
  </div>
</template>

<script>
import { fetchNextHealth } from '../data/nextApi'

export default {
  name: 'NextBenchmarkPage',
  data() {
    return { health: {}, loading: false }
  },
  mounted() { this.refresh() },
  methods: {
    async refresh() {
      this.loading = true
      try {
        this.health = await fetchNextHealth()
      } catch (e) {
        this.$message.error('健康检查失败: ' + (e.message || '未知错误'))
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style scoped>
.next-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 16px; }
.next-title { font-size: 18px; font-weight: 700; color: #111827; }
.next-sub { margin-top: 5px; font-size: 12px; color: #7c8599; max-width: 680px; line-height: 1.6; }
.next-stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
.next-stat { background: #fff; border: 1px solid #e7ebf3; border-radius: 10px; padding: 14px; }
.next-stat-num { font-size: 22px; font-weight: 800; color: #111827; }
.next-stat-num small { font-size: 11px; font-weight: 500; color: #94a3b8; }
.next-stat-num.green { color: #059669; }
.next-stat-num.amber { color: #d97706; }
.next-stat-label { margin-top: 5px; font-size: 11px; color: #8b93a7; }
.next-note { margin: 14px 0; padding: 9px 11px; border-radius: 8px; background: #eef2ff; color: #4f46e5; font-size: 11px; line-height: 1.6; }
.next-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.next-card { background: #fff; border: 1px solid #e7ebf3; border-radius: 10px; padding: 14px; }
.next-card-title { font-size: 13px; font-weight: 700; color: #111827; }
.next-card pre { margin: 9px 0; padding: 8px; border-radius: 6px; background: #0f172a; color: #dbeafe; font-size: 10px; line-height: 1.6; white-space: pre-wrap; word-break: break-all; }
.next-card-desc { font-size: 11px; color: #7c8599; line-height: 1.6; }
.next-health { display: flex; align-items: center; gap: 6px; margin-top: 12px; font-size: 12px; color: #334155; }
.next-health-dot { width: 7px; height: 7px; border-radius: 50%; background: #f59e0b; }
.next-health-dot.ok { background: #10b981; box-shadow: 0 0 0 3px rgba(16,185,129,.12); }
</style>
