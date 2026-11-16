<template>
  <div class="global-search-page">
    <div class="search-hero">
      <!-- 注：页面标题已由 DbMonitorIndex.vue 的 merged-header 第三层统一承接；搜索框保留在内容区 -->
      <a-input-search
        v-model="keyword"
        placeholder="输入表名、字段名或术语关键词..."
        size="large"
        enter-button="搜索"
        class="search-input"
        :loading="searching"
        @search="handleSearch"
      />
      <p class="search-subtitle">跨表、字段、术语的智能搜索</p>
    </div>

    <!-- 搜索结果 -->
    <div v-if="hasSearched" class="search-results">
      <a-tabs v-model="activeTab" @change="onTabChange">
        <a-tab-pane key="tables" tab="表">
          <template #tab>
            <span>表 <a-badge :count="tableResults.length" :overflow-count="999" /></span>
          </template>
          <a-list
            v-if="tableResults.length"
            :data-source="tableResults"
            :pagination="tablePagination"
            item-layout="horizontal"
            size="small"
          >
            <a-list-item slot="renderItem" slot-scope="item">
              <a-list-item-meta :description="item.comment || item.description">
                <a slot="title" @click="navigateToTable(item)">{{ item.tableName }}</a>
              </a-list-item-meta>
              <template #actions>
                <a-tag v-for="tag in (item.tags || []).slice(0, 3)" :key="tag">{{ tag }}</a-tag>
                <span class="result-meta">{{ item.schema || item.owner || '' }}</span>
              </template>
            </a-list-item>
          </a-list>
          <a-empty v-else description="未找到匹配的表" />
        </a-tab-pane>

        <a-tab-pane key="columns" tab="字段">
          <template #tab>
            <span>字段 <a-badge :count="columnResults.length" :overflow-count="999" /></span>
          </template>
          <a-list
            v-if="columnResults.length"
            :data-source="columnResults"
            :pagination="columnPagination"
            item-layout="horizontal"
            size="small"
          >
            <a-list-item slot="renderItem" slot-scope="item">
              <a-list-item-meta :description="`${item.tableName} · ${item.dataType || ''}`">
                <a slot="title">{{ item.columnName }}</a>
              </a-list-item-meta>
              <template #actions>
                <span class="result-meta">{{ item.comment || '' }}</span>
              </template>
            </a-list-item>
          </a-list>
          <a-empty v-else description="未找到匹配的字段" />
        </a-tab-pane>

        <a-tab-pane key="terms" tab="术语">
          <template #tab>
            <span>术语 <a-badge :count="termResults.length" :overflow-count="999" /></span>
          </template>
          <a-list
            v-if="termResults.length"
            :data-source="termResults"
            :pagination="termPagination"
            item-layout="horizontal"
            size="small"
          >
            <a-list-item slot="renderItem" slot-scope="item">
              <a-list-item-meta :description="item.definition || item.description">
                <a slot="title">{{ item.term }}</a>
              </a-list-item-meta>
              <template #actions>
                <a-tag v-if="item.domain">{{ item.domain }}</a-tag>
              </template>
            </a-list-item>
          </a-list>
          <a-empty v-else description="未找到匹配的术语" />
        </a-tab-pane>
      </a-tabs>
    </div>

    <!-- 初始状态 -->
    <div v-if="!hasSearched" class="search-initial">
      <a-icon type="search" style="font-size: 64px; color: #d9d9d9;" />
      <p>输入关键词开始搜索</p>
      <p class="hint">支持表名、字段名、术语的中英文搜索</p>
    </div>
  </div>
</template>

<script>
import catalogService from '../data/catalogService'

export default {
  name: 'GlobalSearchView',
  components: {},

  data() {
    return {
      keyword: '',
      searching: false,
      hasSearched: false,
      activeTab: 'tables',
      tableResults: [],
      columnResults: [],
      termResults: [],
      tablePagination: { pageSize: 10, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` },
      columnPagination: { pageSize: 10, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` },
      termPagination: { pageSize: 10, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }
    }
  },

  mounted() {
  },

  methods: {
    /**
     * 执行搜索
     */
    async handleSearch() {
      const kw = this.keyword.trim()
      if (!kw) {
        this.$message.warning('请输入搜索关键词')
        return
      }
      this.searching = true
      this.hasSearched = true
      try {
        // 使用 catalogService.searchTables（复用 tableMetaService.getList）
        const tableRes = await catalogService.searchTables({ keyword: kw, pageSize: 50 })
        // catalogService.searchTables 返回 { data: [], total: N }
        const allTables = tableRes.data || []
        this.tableResults = allTables.filter(
          item => item.tableName && item.tableName.toLowerCase().includes(kw.toLowerCase())
        )

        // 从表搜索结果中提取字段匹配
        const colResults = []
        allTables.forEach(t => {
          if (t.columns && Array.isArray(t.columns)) {
            t.columns.forEach(col => {
              if (col.columnName && col.columnName.toLowerCase().includes(kw.toLowerCase())) {
                colResults.push({
                  columnName: col.columnName,
                  tableName: t.tableName || t.name,
                  dataType: col.dataType || col.type,
                  comment: col.comment || col.remark || ''
                })
              }
            })
          }
        })
        this.columnResults = colResults

        // 术语搜索 - 从表搜索结果中的术语匹配
        const termResults = []
        allTables.forEach(t => {
          if (t.terms && Array.isArray(t.terms)) {
            t.terms.forEach(term => {
              if ((term.term || term.name || '').toLowerCase().includes(kw.toLowerCase())) {
                termResults.push({
                  term: term.term || term.name,
                  definition: term.definition || term.description,
                  domain: term.domain || ''
                })
              }
            })
          }
        })
        this.termResults = termResults
      } catch (e) {
        this.$message.error('搜索请求失败')
      } finally {
        this.searching = false
      }
    },

    /**
     * Tab切换处理
     */
    onTabChange() {
      // tab 切换无需额外处理
    },

    /**
     * 导航到表详情
     * @param {Object} item - 搜索结果项
     */
    navigateToTable(item) {
      if (item.tableName) {
        this.$emit('navigate', { path: 'meta-workspace', params: { tableName: item.tableName } })
      }
    }
  }
}
</script>

<style lang="less" scoped>
.global-search-page {
  padding: 0;

  .search-hero {
    text-align: center;
    padding: 60px 0 40px;

    .search-title {
      font-size: 28px;
      font-weight: 700;
      color: #1a1a2e;
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .search-subtitle {
      font-size: 14px;
      color: #888;
      margin-bottom: 32px;
    }

    .search-input {
      max-width: 640px;
      margin: 0 auto;
    }
  }

  .search-results {
    margin-top: 24px;
  }

  .search-initial {
    text-align: center;
    padding: 80px 0;
    color: #999;

    p {
      margin: 12px 0 0;
      font-size: 14px;
    }

    .hint {
      font-size: 12px;
      color: #bbb;
    }
  }

  .result-meta {
    font-size: 12px;
    color: #999;
  }
}
</style>
