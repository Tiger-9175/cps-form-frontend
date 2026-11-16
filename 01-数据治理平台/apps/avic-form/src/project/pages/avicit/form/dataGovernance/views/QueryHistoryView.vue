<!--
  查询历史视图组件
  功能：展示用户的SQL查询记录与数据探索轨迹，支持搜索、删除、清空、分页
  V3.8.0 新增
-->
<template>
  <div class="query-history-view"><!-- 顶部操作栏 -->
    <a-card :bordered="false" class="action-card">
      <div class="action-bar">
        <div class="action-left">
          <a-input-search
            v-model="searchKeyword"
            placeholder="按SQL关键词或表名搜索"
            style="width: 360px;"
            allow-clear
            @search="handleSearch"
          />
        </div>
        <div class="action-right">
          <a-popconfirm
            title="确定要清空全部查询历史吗？此操作不可恢复。"
            ok-text="确定"
            cancel-text="取消"
            @confirm="handleClearAll"
          >
            <a-button type="danger" :loading="clearing" icon="delete">
              清空全部
            </a-button>
          </a-popconfirm>
        </div>
      </div>
    </a-card>

    <!-- 历史列表 -->
    <a-card :bordered="false" class="list-card" :loading="loading">
      <!-- 加载骨架 -->
      <a-skeleton v-if="loading && historyList.length === 0" active :paragraph="{ rows: 8 }" />

      <div class="history-list" v-if="historyList.length > 0">
        <div
          v-for="item in historyList"
          :key="item.id"
          class="history-item"
        >
          <!-- 查询语句区域 -->
          <div class="history-sql-section">
            <div class="sql-header">
              <a-icon type="code" class="sql-icon" />
              <span class="sql-label">查询语句</span>
              <a-button
                type="link"
                size="small"
                @click="toggleSqlExpand(item)"
              >
                {{ item._expanded ? '收起' : '展开完整' }}
              </a-button>
            </div>
            <div :class="['sql-content', { expanded: item._expanded }]">
              <pre class="sql-text"><code>{{ item.sqlText || item.querySql }}</code></pre>
            </div>
            <a-button
              v-if="!item._expanded && (item.sqlText || item.querySql) && (item.sqlText || item.querySql).length > 120"
              type="link"
              size="small"
              class="expand-btn"
              @click="toggleSqlExpand(item)"
            >
              展开完整SQL
            </a-button>
          </div>

          <!-- 查询元信息 -->
          <div class="history-meta">
            <span class="meta-item">
              <a-icon type="table" />
              {{ item.tableName || '-' }}
            </span>
            <span class="meta-item">
              <a-icon type="field-number" />
              结果 {{ item.rowCount || 0 }} 行
            </span>
            <span class="meta-item">
              <a-icon type="dashboard" />
              耗时 {{ item.duration || item.executionTime || 0 }}ms
            </span>
            <span class="meta-item">
              <a-icon type="clock-circle" />
              {{ item.queryTime || item.createTime }}
            </span>
          </div>

          <!-- 操作按钮 -->
          <div class="history-actions">
            <a-popconfirm
              title="确定删除此条查询记录？"
              ok-text="确定"
              cancel-text="取消"
              @confirm="handleDelete(item)"
            >
              <a-button type="link" size="small" danger>
                <a-icon type="delete" />删除
              </a-button>
            </a-popconfirm>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <a-empty
        v-if="historyList.length === 0 && !loading"
        style="margin: 60px 0;"
      >
        <span slot="description">暂无查询记录，去数据资产目录探索吧</span>
        <a-button type="primary" @click="$emit('navigate', { path: 'asset-overview' })">
          前往数据资产目录
        </a-button>
      </a-empty>

      <!-- 分页 -->
      <div class="pagination-wrapper" v-if="pagination.total > 0">
        <a-pagination
          :current="pagination.current"
          :total="pagination.total"
          :page-size="pagination.pageSize"
          :page-size-options="['10', '20', '50']"
          show-size-changer
          show-quick-jumper
          :show-total="total => `共 ${total} 条`"
          @change="handlePageChange"
          @showSizeChange="handleSizeChange"
        />
      </div>
    </a-card>
  </div>
</template>

<script>
import { getHistoryList, deleteHistory, clearHistory } from '../data/queryHistoryService'

export default {
  name: 'QueryHistoryView',
  components: {},

  data() {
    return {
      loading: false,
      clearing: false,
      searchKeyword: '',
      historyList: [],
      pagination: {
        current: 1,
        pageSize: 20,
        total: 0
      }
    }
  },

  created() {
    this.loadHistoryList()
  },

  mounted() {
  },

  methods: {
    /**
     * 加载查询历史列表
     */
    async loadHistoryList() {
      this.loading = true
      try {
        const params = {
          pageNum: this.pagination.current,
          pageSize: this.pagination.pageSize
        }
        if (this.searchKeyword) {
          params.keyword = this.searchKeyword
        }
        const res = await getHistoryList(params)
        const data = res.data || res
        const list = data.records || data.data || []
        this.historyList = list.map(item => ({
          ...item,
          _expanded: false
        }))
        this.pagination.total = data.total || 0
      } catch (e) {
        this.$message.error('查询历史加载失败')
        this.historyList = []
      } finally {
        this.loading = false
      }
    },

    /**
     * 执行搜索
     */
    handleSearch() {
      this.pagination.current = 1
      this.loadHistoryList()
    },

    /**
     * 切换SQL展开/收起状态
     * @param {Object} item - 历史记录项
     */
    toggleSqlExpand(item) {
      item._expanded = !item._expanded
    },

    /**
     * 删除单条查询记录
     * @param {Object} item - 历史记录项
     */
    async handleDelete(item) {
      try {
        await deleteHistory(item.id)
        this.$message.success('已删除')
        this.loadHistoryList()
      } catch (e) {
        this.$message.error('删除失败')
      }
    },

    /**
     * 清空全部查询历史
     */
    async handleClearAll() {
      this.clearing = true
      try {
        const userName = localStorage.getItem('userId') || 'anonymous'
        await clearHistory(userName)
        this.$message.success('已清空全部查询历史')
        this.pagination.current = 1
        this.loadHistoryList()
      } catch (e) {
        this.$message.error('清空失败')
      } finally {
        this.clearing = false
      }
    },

    /**
     * 分页页码变更
     * @param {number} page - 页码
     */
    handlePageChange(page) {
      this.pagination.current = page
      this.loadHistoryList()
    },

    /**
     * 分页每页条数变更
     * @param {number} current - 当前页码
     * @param {number} size - 每页条数
     */
    handleSizeChange(current, size) {
      this.pagination.current = 1
      this.pagination.pageSize = size
      this.loadHistoryList()
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.query-history-view {
  padding: 0;
}

.action-card {
  margin-top: 16px;
}

.action-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.action-left {
  flex: 1;
}

.action-right {
  flex-shrink: 0;
}

.list-card {
  margin-top: 16px;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.history-item {
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  padding: 16px;
  transition: box-shadow @animation-duration-slow @animation-ease;
  background: #fff;
}

.history-item:hover {
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
}

.history-sql-section {
  margin-bottom: 12px;
}

.sql-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.sql-icon {
  color: #1890ff;
}

.sql-label {
  font-size: 12px;
  color: #8c8c8c;
  font-weight: 500;
}

.sql-content {
  max-height: 60px;
  overflow: hidden;
  position: relative;
  transition: max-height @animation-duration-slow @animation-ease;
}

.sql-content.expanded {
  max-height: none;
  overflow: visible;
}

.sql-content:not(.expanded)::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  height: 30px;
  background: linear-gradient(transparent, #fff);
}

.sql-text {
  background: #f5f5f5;
  padding: 10px 12px;
  border-radius: 4px;
  font-size: 12px;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-all;
  margin: 0;
  color: #262626;
}

.sql-text code {
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
}

.expand-btn {
  padding: 0;
  font-size: 12px;
  margin-top: 4px;
}

.history-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 8px;
}

.meta-item {
  font-size: 12px;
  color: #8c8c8c;
  display: flex;
  align-items: center;
  gap: 4px;
}

.meta-item .anticon {
  font-size: 13px;
}

.history-actions {
  display: flex;
  justify-content: flex-end;
  padding-top: 4px;
  border-top: 1px solid #fafafa;
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
}
</style>
