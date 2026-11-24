<template>
  <div class="benchmark-page">
    <div class="bench-head">
      <div>
        <div class="bench-title">Benchmark</div>
        <div class="bench-desc">统一管理问数用例，按分类统计准确率；当前已导入金句集。</div>
      </div>
      <div class="bench-actions">
        <a-button icon="import" :loading="seeding" @click="seed">导入金句</a-button>
        <a-button type="primary" icon="play-circle" :loading="running" @click="run">运行全部</a-button>
      </div>
    </div>

    <div class="stat-grid">
      <div class="stat-card"><div class="stat-num">{{ cases.length }}</div><div class="stat-label">用例总数</div></div>
      <div class="stat-card"><div class="stat-num">{{ result.total || 0 }}</div><div class="stat-label">本次运行</div></div>
      <div class="stat-card"><div class="stat-num">{{ result.passed || 0 }}</div><div class="stat-label">通过</div></div>
      <div class="stat-card"><div class="stat-num">{{ result.passRate || 0 }}<small>%</small></div><div class="stat-label">通过率</div></div>
    </div>

    <a-table
      :columns="columns"
      :data-source="cases"
      :loading="loading"
      row-key="id"
      size="middle"
      :pagination="false"
    >
      <template slot="category" slot-scope="text">
        <a-tag>{{ text }}</a-tag>
      </template>
      <template slot="question" slot-scope="text">
        <span class="q-text">{{ text }}</span>
      </template>
    </a-table>

    <div v-if="result.details && result.details.length" class="result-block">
      <div class="section-title">本次结果</div>
      <a-table
        :columns="resultColumns"
        :data-source="result.details"
        row-key="caseId"
        size="small"
        :pagination="false"
      >
        <template slot="status" slot-scope="text">
          <a-tag :color="text === 'PASS' ? 'green' : 'red'">{{ text }}</a-tag>
        </template>
      </a-table>
    </div>
  </div>
</template>

<script>
import {
  fetchBenchmarkCases,
  seedBenchmarkGoldens,
  runBenchmark
} from '../data/chatbiBenchmarkService'

export default {
  name: 'BenchmarkPage',
  data() {
    return {
      loading: false,
      seeding: false,
      running: false,
      cases: [],
      result: {},
      columns: [
        { title: '分类', dataIndex: 'category', width: 100, scopedSlots: { customRender: 'category' } },
        { title: '问题', dataIndex: 'question', scopedSlots: { customRender: 'question' } },
        { title: '期望指标', dataIndex: 'expectedMetric', width: 130 },
        { title: '期望行数', dataIndex: 'expectedRows', width: 90 },
        { title: '期望列', dataIndex: 'expectedColumns', width: 180, ellipsis: true }
      ],
      resultColumns: [
        { title: '用例', dataIndex: 'caseId', width: 70 },
        { title: '问题', dataIndex: 'question', ellipsis: true },
        { title: '状态', dataIndex: 'status', width: 80, scopedSlots: { customRender: 'status' } },
        { title: '实际指标', dataIndex: 'actualMetric', width: 120 },
        { title: '实际行数', dataIndex: 'actualRows', width: 90 },
        { title: '说明', dataIndex: 'message', ellipsis: true }
      ]
    }
  },
  mounted() {
    this.load()
  },
  methods: {
    async load() {
      this.loading = true
      try {
        this.cases = await fetchBenchmarkCases()
      } catch (e) {
        this.$message.error('Benchmark 加载失败: ' + e.message)
      } finally {
        this.loading = false
      }
    },
    async seed() {
      this.seeding = true
      try {
        const data = await seedBenchmarkGoldens()
        this.$message.success(`导入完成：新增 ${data.inserted || 0}，跳过 ${data.skipped || 0}`)
        await this.load()
      } catch (e) {
        this.$message.error('导入失败: ' + e.message)
      } finally {
        this.seeding = false
      }
    },
    async run() {
      this.running = true
      try {
        this.result = await runBenchmark('GOLDEN', 100)
        this.$message.success(`运行完成：${this.result.passed}/${this.result.total}`)
      } catch (e) {
        this.$message.error('运行失败: ' + e.message)
      } finally {
        this.running = false
      }
    }
  }
}
</script>

<style scoped>
.benchmark-page { padding: 4px; }
.bench-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 14px; }
.bench-title { font-size: 17px; font-weight: 600; color: #1f2340; }
.bench-desc { margin-top: 4px; color: #8b8fa3; font-size: 12px; }
.bench-actions { display: flex; gap: 8px; }
.stat-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 14px; }
.stat-card { background: #fff; border: 1px solid #e8eaf2; border-radius: 8px; padding: 12px 14px; }
.stat-num { font-size: 22px; font-weight: 700; color: #4f46e5; }
.stat-num small { font-size: 12px; }
.stat-label { margin-top: 4px; color: #8b8fa3; font-size: 12px; }
.q-text { font-weight: 500; color: #1f2340; }
.result-block { margin-top: 18px; }
.section-title { margin-bottom: 8px; font-weight: 600; color: #1f2340; }
</style>
