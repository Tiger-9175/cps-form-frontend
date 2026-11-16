<template>
  <div class="learning-page">
    <div class="learning-head">
      <div>
        <div class="learning-title">未命中治理</div>
        <div class="learning-desc">聚类近 7 天未命中问题，按召回建议补别名；补完后立即参与路由。</div>
      </div>
      <a-button icon="reload" :loading="loading" @click="load">刷新</a-button>
    </div>

    <a-table
      :columns="columns"
      :data-source="rows"
      :loading="loading"
      row-key="question"
      size="middle"
      :pagination="false"
    >
      <template slot="question" slot-scope="text">
        <span class="question-text">{{ text }}</span>
      </template>
      <template slot="suggestions" slot-scope="text, record">
        <div v-if="record.suggestions && record.suggestions.length" class="suggestion-list">
          <a
            v-for="s in record.suggestions"
            :key="s.metricCode"
            class="suggestion-chip"
            :class="{ disabled: addingKey === record.question + '|' + s.metricCode }"
            @click="addAlias(record, s)"
          >
            {{ s.metricName }} <small>{{ s.domain || '' }}</small>
            <span class="plus">+</span>
          </a>
        </div>
        <span v-else class="muted">暂无召回建议</span>
      </template>
    </a-table>
    <div v-if="!loading && !rows.length" class="learning-empty">近期没有未命中问题</div>
  </div>
</template>

<script>
import { fetchUnmatched, addLearningAlias } from '../data/chatbiLearningService'

export default {
  name: 'LearningPage',
  data() {
    return {
      loading: false,
      addingKey: '',
      rows: [],
      columns: [
        { title: '未命中问题', dataIndex: 'question', key: 'question', scopedSlots: { customRender: 'question' } },
        { title: '次数', dataIndex: 'count', key: 'count', width: 80 },
        { title: '最近出现', dataIndex: 'lastTime', key: 'lastTime', width: 165 },
        { title: '召回建议（点击补别名）', key: 'suggestions', scopedSlots: { customRender: 'suggestions' } }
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
        this.rows = await fetchUnmatched(7)
      } catch (e) {
        this.$message.error('未命中问题加载失败: ' + e.message)
      } finally {
        this.loading = false
      }
    },
    async addAlias(record, suggestion) {
      const key = record.question + '|' + suggestion.metricCode
      if (this.addingKey) return
      this.addingKey = key
      try {
        await addLearningAlias(suggestion.metricCode, record.question)
        this.$message.success('别名已添加，后续同类问法可命中')
        record.suggestions = record.suggestions.filter(s => s.metricCode !== suggestion.metricCode)
      } catch (e) {
        this.$message.error('添加失败: ' + e.message)
      } finally {
        this.addingKey = ''
      }
    }
  }
}
</script>

<style scoped>
.learning-page { padding: 4px; }
.learning-head { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 14px; }
.learning-title { font-size: 17px; font-weight: 600; color: #1f2340; }
.learning-desc { margin-top: 4px; color: #8b8fa3; font-size: 12px; }
.question-text { font-weight: 500; color: #1f2340; }
.suggestion-list { display: flex; flex-wrap: wrap; gap: 6px; }
.suggestion-chip { display: inline-flex; align-items: center; gap: 4px; padding: 3px 8px; border-radius: 12px; background: #eef2ff; color: #4f46e5; font-size: 12px; }
.suggestion-chip small { color: #8b8fa3; }
.suggestion-chip .plus { font-weight: 700; }
.suggestion-chip.disabled { opacity: 0.5; pointer-events: none; }
.muted { color: #8b8fa3; font-size: 12px; }
.learning-empty { padding: 32px; text-align: center; color: #8b8fa3; }
</style>
