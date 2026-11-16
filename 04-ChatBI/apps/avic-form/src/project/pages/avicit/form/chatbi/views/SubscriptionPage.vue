<template>
  <div class="subscription-page">
    <div class="sub-head">
      <div>
        <div class="sub-title">我的订阅</div>
        <div class="sub-desc">按日/周自动执行同一问数问题，记录最近一次结果状态。</div>
      </div>
      <a-button icon="reload" size="small" @click="load">刷新</a-button>
    </div>

    <a-table
      :columns="columns"
      :data-source="items"
      :loading="loading"
      row-key="id"
      size="middle"
      :pagination="false"
    >
      <template slot="name" slot-scope="text, record">
        <b>{{ text || record.question }}</b>
        <div class="sub-q">{{ record.question }}</div>
      </template>
      <template slot="frequency" slot-scope="text">
        <a-tag>{{ text === 'WEEKLY' ? '每周' : '每日' }}</a-tag>
      </template>
      <template slot="enabled" slot-scope="text, record">
        <a-switch :checked="text === 'Y'" size="small" @change="v => toggle(record, v)" />
      </template>
      <template slot="status" slot-scope="text">
        <a-tag :color="text === 'PASS' ? 'green' : text === 'FAIL' ? 'red' : 'default'">
          {{ text || '未执行' }}
        </a-tag>
      </template>
      <template slot="actions" slot-scope="text, record">
        <a class="op-link" :class="{ disabled: runningId === record.id }" @click="run(record)">
          {{ runningId === record.id ? '执行中…' : '立即执行' }}
        </a>
        <a-divider type="vertical" />
        <a-popconfirm title="删除该订阅？" @confirm="remove(record)">
          <a class="danger-link">删除</a>
        </a-popconfirm>
      </template>
    </a-table>
    <div v-if="!loading && !items.length" class="sub-empty">暂无订阅，可在问数结果卡片点击“订阅”。</div>
  </div>
</template>

<script>
import {
  fetchSubscriptions,
  setSubscriptionEnabled,
  runSubscription,
  deleteSubscription
} from '../data/chatbiSubscriptionService'

export default {
  name: 'SubscriptionPage',
  data() {
    return {
      loading: false,
      runningId: null,
      items: [],
      columns: [
        { title: '订阅', key: 'name', scopedSlots: { customRender: 'name' } },
        { title: '频率', dataIndex: 'frequency', width: 90, scopedSlots: { customRender: 'frequency' } },
        { title: '启用', dataIndex: 'enabled', width: 80, scopedSlots: { customRender: 'enabled' } },
        { title: '最近状态', dataIndex: 'lastStatus', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '最近执行', dataIndex: 'lastRunTime', width: 170 },
        { title: '下次执行', dataIndex: 'nextRunTime', width: 170 },
        { title: '操作', key: 'actions', width: 180, scopedSlots: { customRender: 'actions' } }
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
        this.items = await fetchSubscriptions()
      } catch (e) {
        this.$message.error('订阅加载失败: ' + e.message)
      } finally {
        this.loading = false
      }
    },
    async toggle(record, enabled) {
      try {
        await setSubscriptionEnabled(record.id, enabled)
        record.enabled = enabled ? 'Y' : 'N'
      } catch (e) {
        this.$message.error(e.message)
      }
    },
    async run(record) {
      if (this.runningId) return
      this.runningId = record.id
      try {
        const updated = await runSubscription(record.id)
        Object.assign(record, updated)
        this.$message.success('已执行')
      } catch (e) {
        this.$message.error(e.message)
      } finally {
        this.runningId = null
      }
    },
    async remove(record) {
      try {
        await deleteSubscription(record.id)
        await this.load()
      } catch (e) {
        this.$message.error(e.message)
      }
    }
  }
}
</script>

<style scoped>
.subscription-page { padding: 4px; }
.sub-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 14px; }
.sub-title { font-size: 17px; font-weight: 600; color: #1f2340; }
.sub-desc { margin-top: 4px; color: #8b8fa3; font-size: 12px; }
.sub-q { color: #8b8fa3; font-size: 12px; margin-top: 2px; }
.op-link { margin-right: 4px; }
.disabled { color: #b9bdcf; pointer-events: none; }
.danger-link { color: #ff4d4f; }
.sub-empty { padding: 32px; text-align: center; color: #8b8fa3; }
</style>
