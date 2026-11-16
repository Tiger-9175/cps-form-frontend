<template>
  <div class="board-share-page">
    <div class="share-head">
      <div class="share-title">{{ title || '分享看板' }}</div>
      <div class="share-sub">只读看板快照，7 天内有效</div>
    </div>

    <a-alert v-if="error" type="error" show-icon :message="error" />
    <a-spin v-else-if="loading" />
    <div v-else-if="items.length" class="share-grid">
      <div v-for="(item, idx) in items" :key="idx" class="share-card">
        <div class="card-title">{{ item.question }}</div>
        <ChartView
          v-if="chartData(item) && ['bar', 'line', 'pie'].includes(item.chartType)"
          :type="item.chartType"
          :columns="chartData(item).columns"
          :rows="chartData(item).rows"
        />
        <a-table
          v-else-if="chartData(item)"
          size="small"
          :columns="tableCols(item)"
          :data-source="tableRows(item)"
          :pagination="tableRows(item).length > 10 ? { pageSize: 10 } : false"
          :scroll="{ y: 300 }"
          row-key="__idx"
        />
        <div v-else class="share-empty">该图表没有可展示的快照</div>
      </div>
    </div>
    <div v-else-if="!loading" class="share-empty">看板为空</div>
  </div>
</template>

<script>
import ChartView from '../components/ChartView.vue'
import { fetchBoardShare } from '../data/chatbiBoardService'

export default {
  name: 'BoardSharePage',
  components: { ChartView },
  data() {
    return {
      loading: true,
      error: '',
      title: '',
      items: []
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
        const data = await fetchBoardShare(token)
        this.title = data.title
        this.items = (data.snapshot && data.snapshot.items) || []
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
    },
    chartData(item) {
      if (!item || !item.payloadJson) return null
      try {
        const payload = typeof item.payloadJson === 'string' ? JSON.parse(item.payloadJson) : item.payloadJson
        if (payload && payload.columns && payload.rows) return payload
      } catch (e) {
        return null
      }
      return null
    },
    tableCols(item) {
      const data = this.chartData(item)
      if (!data) return []
      return data.columns.map(c => ({ title: c, dataIndex: c }))
    },
    tableRows(item) {
      const data = this.chartData(item)
      if (!data) return []
      return data.rows.map((row, idx) => {
        const obj = { __idx: idx }
        data.columns.forEach((c, i) => { obj[c] = row[i] })
        return obj
      })
    }
  }
}
</script>

<style scoped>
.board-share-page { max-width: 1200px; margin: 0 auto; padding: 24px; }
.share-head { margin-bottom: 16px; }
.share-title { font-size: 20px; font-weight: 600; color: #1f2340; }
.share-sub { margin-top: 4px; color: #8b8fa3; font-size: 12px; }
.share-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(380px, 1fr)); gap: 16px; }
.share-card { background: #fff; border: 1px solid #e8eaf2; border-radius: 10px; padding: 14px; min-height: 220px; }
.card-title { font-weight: 600; color: #1f2340; margin-bottom: 10px; }
.share-empty { padding: 80px 20px; text-align: center; color: #8b8fa3; }
</style>
