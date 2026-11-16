<template>
  <div class="share-page">
    <div class="share-head">
      <div class="share-brand">智能问数 · 分享结果</div>
      <div class="share-sub">只读快照，不包含会话中的其他问题</div>
    </div>

    <a-alert v-if="error" type="error" show-icon :message="error" />
    <a-spin v-else-if="loading" />
    <div v-else-if="snapshot" class="share-card">
      <div class="share-question">{{ snapshot.question || '问数结果' }}</div>
      <div class="share-meta">
        <span v-if="result.title">{{ result.title }}</span>
        <span v-if="result.rowCount != null">{{ result.rowCount }} 行</span>
        <span v-if="snapshot.createTime">分享于 {{ snapshot.createTime }}</span>
      </div>
      <div v-if="result.summary" class="share-summary">{{ result.summary }}</div>
      <a-table
        v-if="columns.length"
        size="small"
        :columns="tableColumns"
        :data-source="tableData"
        :pagination="tableData.length > 20 ? { pageSize: 20 } : false"
        :scroll="{ y: 420 }"
        rowKey="__idx"
      />
      <div v-else class="share-empty">该分享没有可展示的结果</div>
    </div>
  </div>
</template>

<script>
import { fetchShare } from '../data/chatbiConversationService'

export default {
  name: 'SharePage',
  data() {
    return {
      loading: true,
      error: '',
      snapshot: null
    }
  },
  computed: {
    result() {
      return (this.snapshot && this.snapshot.result) || {}
    },
    columns() {
      return this.result.columns || []
    },
    tableColumns() {
      return this.columns.map(c => ({
        title: c,
        dataIndex: c,
        customRender: text => (typeof text === 'number' ? text.toLocaleString('zh-CN', { maximumFractionDigits: 2 }) : text)
      }))
    },
    tableData() {
      return (this.result.rows || []).map((row, idx) => {
        const obj = { __idx: idx }
        this.columns.forEach((c, i) => { obj[c] = row[i] })
        return obj
      })
    }
  },
  mounted() {
    this.load()
  },
  methods: {
    async load() {
      const token = this.token()
      if (!token) {
        this.loading = false
        this.error = '分享链接缺少 token'
        return
      }
      try {
        this.snapshot = await fetchShare(token)
      } catch (e) {
        this.error = e.message || '分享已过期或不存在'
      } finally {
        this.loading = false
      }
    },
    token() {
      if (this.$route && this.$route.query && this.$route.query.token) {
        return this.$route.query.token
      }
      if (typeof window !== 'undefined' && window.location) {
        return new URLSearchParams(window.location.search).get('token')
      }
      return ''
    }
  }
}
</script>

<style scoped>
.share-page { max-width: 1180px; margin: 0 auto; padding: 24px; }
.share-head { margin-bottom: 16px; }
.share-brand { font-size: 18px; font-weight: 600; color: #1f2340; }
.share-sub { margin-top: 4px; color: #8b8fa3; font-size: 12px; }
.share-card { background: #fff; border: 1px solid #e8eaf2; border-radius: 10px; padding: 18px; }
.share-question { font-size: 16px; font-weight: 600; color: #1f2340; }
.share-meta { display: flex; gap: 16px; margin: 8px 0 14px; color: #8b8fa3; font-size: 12px; }
.share-summary { padding: 10px 12px; margin-bottom: 12px; background: #f7f8fc; border-radius: 6px; color: #4b5064; }
.share-empty { padding: 32px; text-align: center; color: #8b8fa3; }
</style>
