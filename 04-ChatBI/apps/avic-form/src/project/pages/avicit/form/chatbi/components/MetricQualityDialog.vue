<template>
  <a-modal
    title="指标血缘与质量"
    :visible="visible"
    :width="860"
    :footer="null"
    centered
    :body-style="{ maxHeight: '72vh', overflowY: 'auto' }"
    @cancel="close"
  >
    <div v-if="!metric" class="empty-tip">请选择指标</div>
    <div v-else>
      <div class="quality-head">
        <b>{{ metric.metricName }}</b>
        <span class="code-tag">{{ metric.metricCode }}</span>
        <a-button size="small" type="primary" :loading="checking" @click="runCheck">立即检查</a-button>
      </div>

      <a-alert v-if="error" type="error" show-icon :message="error" style="margin-bottom: 12px" />

      <div class="kv-grid">
        <div class="kv"><span>来源类型</span><b>{{ lineage.sourceType || '-' }}</b></div>
        <div class="kv"><span>来源</span><b>{{ lineage.source || '-' }}</b></div>
        <div class="kv"><span>Owner</span><b>{{ lineage.owner || '未配置' }}</b></div>
        <div class="kv"><span>版本</span><b>{{ lineage.version ? 'v' + lineage.version.versionNo : '无已审批版本' }}</b></div>
        <div class="kv"><span>时间字段</span><b>{{ lineage.timeField || '-' }}</b></div>
        <div class="kv"><span>数据时效</span><b>{{ lineage.freshness || '-' }}</b></div>
      </div>

      <div class="section-title">最近检查</div>
      <div v-if="latest" class="check-grid">
        <div class="kv"><span>状态</span><b :class="latest.status === 'PASS' ? 'ok' : 'bad'">{{ latest.status }}</b></div>
        <div class="kv"><span>行数</span><b>{{ latest.rowCount == null ? '-' : latest.rowCount }}</b></div>
        <div class="kv"><span>列数</span><b>{{ latest.columnCount == null ? '-' : latest.columnCount }}</b></div>
        <div class="kv"><span>空值率</span><b>{{ latest.nullRate == null ? '-' : latest.nullRate + '%' }}</b></div>
        <div class="kv"><span>耗时</span><b>{{ latest.latencyMs == null ? '-' : latest.latencyMs + 'ms' }}</b></div>
        <div class="kv"><span>检查时间</span><b>{{ latest.checkedTime || '-' }}</b></div>
      </div>
      <div v-else class="empty-tip">还没有质量检查记录</div>
      <div v-if="latest && latest.message" class="check-message">{{ latest.message }}</div>

      <div class="section-title">历史检查</div>
      <a-table
        :columns="historyColumns"
        :data-source="history"
        row-key="checkedTime"
        size="small"
        :pagination="false"
      >
        <template slot="status" slot-scope="text">
          <a-tag :color="text === 'PASS' ? 'green' : 'red'">{{ text }}</a-tag>
        </template>
      </a-table>

      <div class="section-title">字段血缘</div>
      <a-table
        :columns="fieldColumns"
        :data-source="lineage.fields || []"
        row-key="fieldName"
        size="small"
        :pagination="false"
      />
    </div>
  </a-modal>
</template>

<script>
import { fetchMetricQuality, checkMetricQuality } from '../data/chatbiMetricQualityService'

export default {
  name: 'MetricQualityDialog',
  props: {
    visible: { type: Boolean, default: false },
    metric: { type: Object, default: null }
  },
  data() {
    return {
      loading: false,
      checking: false,
      error: '',
      latest: null,
      history: [],
      lineage: {},
      historyColumns: [
        { title: '时间', dataIndex: 'checkedTime', key: 'checkedTime', width: 170 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 80, scopedSlots: { customRender: 'status' } },
        { title: '行数', dataIndex: 'rowCount', key: 'rowCount', width: 80 },
        { title: '空值率', dataIndex: 'nullRate', key: 'nullRate', width: 90 },
        { title: '耗时', dataIndex: 'latencyMs', key: 'latencyMs', width: 90 },
        { title: '说明', dataIndex: 'message', key: 'message', ellipsis: true }
      ],
      fieldColumns: [
        { title: '字段', dataIndex: 'fieldName', key: 'fieldName' },
        { title: '类型', dataIndex: 'fieldType', key: 'fieldType', width: 90 },
        { title: '角色', dataIndex: 'role', key: 'role', width: 110 },
        { title: '别名', dataIndex: 'aliases', key: 'aliases', ellipsis: true }
      ]
    }
  },
  watch: {
    visible(value) {
      if (value) this.load()
    }
  },
  methods: {
    close() {
      this.$emit('close')
    },
    async load() {
      if (!this.metric) return
      this.loading = true
      this.error = ''
      try {
        const data = await fetchMetricQuality(this.metric.metricName)
        this.latest = data.latest || null
        this.history = data.history || []
        this.lineage = data.lineage || {}
      } catch (e) {
        this.error = '质量信息加载失败: ' + e.message
      } finally {
        this.loading = false
      }
    },
    async runCheck() {
      if (this.checking) return
      this.checking = true
      try {
        await checkMetricQuality(this.metric.metricName)
        this.$message.success('检查完成')
        await this.load()
      } catch (e) {
        this.$message.error('检查失败: ' + e.message)
      } finally {
        this.checking = false
      }
    }
  }
}
</script>

<style scoped>
.quality-head { display: flex; align-items: center; gap: 8px; margin-bottom: 14px; }
.code-tag { padding: 1px 6px; border-radius: 4px; background: #eef2ff; color: #4f46e5; font-size: 12px; }
.quality-head .ant-btn { margin-left: auto; }
.kv-grid, .check-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px 16px; margin-bottom: 12px; }
.kv { display: flex; gap: 8px; font-size: 12px; }
.kv span { color: #8b8fa3; min-width: 56px; }
.kv b { color: #1f2340; font-weight: 500; word-break: break-all; }
.kv b.ok { color: #16a34a; }
.kv b.bad { color: #dc2626; }
.section-title { margin: 16px 0 8px; font-weight: 600; color: #1f2340; }
.check-message { padding: 8px 10px; background: #fff7ed; color: #9a3412; border-radius: 6px; font-size: 12px; margin-bottom: 8px; }
.empty-tip { padding: 24px; text-align: center; color: #8b8fa3; }
</style>
