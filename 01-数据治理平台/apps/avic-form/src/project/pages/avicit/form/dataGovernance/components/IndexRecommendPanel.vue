<!--
  索引推荐面板组件
  功能：展示索引优化推荐列表，支持按表空间筛选、复制DDL
  优化：V3.0.6 Mock模式不发HTTP；样式符合设计规范；增加分页
-->
<template>
  <div class="index-recommend-panel glass-effect">
    <div class="section-header">
      <a-icon type="key" class="header-icon" />
      <span class="header-title">索引推荐</span>
      <a-select
        v-model="tspace"
        placeholder="全部表空间"
        style="width:180px;margin-left:12px;"
        allowClear
        @change="onFilterChange"
      >
        <a-select-option v-for="t in tablespaceList" :key="t" :value="t">{{ t }}</a-select-option>
      </a-select>
      <a-button size="small" style="margin-left:8px;" @click="loadData">
        <a-icon type="reload" />刷新
      </a-button>
      <span class="header-count">共 {{ filteredList.length }} 条推荐</span>
    </div>

    <vxe-table :data="pagedList" size="small" max-height="520" show-overflow="title">
      <vxe-column field="tablespace" title="表空间" width="140" />
      <vxe-column field="tableName" title="表名" width="180" />
      <vxe-column field="columnName" title="字段名" width="160" />
      <vxe-column field="reason" title="推荐原因" min-width="260" show-overflow="title" />
      <vxe-column title="操作" width="100" fixed="right">
        <template #default="{ row }">
          <a @click="copyDDL(row)">复制DDL</a>
        </template>
      </vxe-column>
    </vxe-table>

    <!-- 分页器：所有统计报表统一显示分页器，避免数据量增长后页面无限拉伸 -->
    <a-pagination
      :current="pageNum"
      :page-size="pageSize"
      :total="filteredList.length"
      :page-size-options="['5', '10', '20', '50']"
      :show-size-changer="true"
      :show-quick-jumper="true"
      :show-total="(total, range) => `共 ${total} 条`"
      @change="onPageChange"
      @showSizeChange="onSizeChange"
      style="margin-top: 16px; text-align: right;"
    />
  </div>
</template>

<script>
import { get } from '../utils/request'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'
import { indexRecommendations } from '@projectPages/avicit/form/dataGovernance/mock/data'

export default {
  name: 'IndexRecommendPanel',
  data() {
    return {
      // 全量推荐列表
      list: [],
      loading: false,
      // 表空间筛选
      tspace: '',
      // 表空间列表
      tablespaceList: [],
      // 分页参数
      pageNum: 1,
      pageSize: 5
    }
  },
  computed: {
    /**
     * 按表空间筛选后的列表
     */
    filteredList() {
      if (!this.tspace) return this.list
      return this.list.filter(item => item.tablespace === this.tspace)
    },
    /**
     * 当前页展示的列表
     */
    pagedList() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredList.slice(startIdx, startIdx + this.pageSize)
    }
  },
  mounted() {
    this.loadData()
  },
  methods: {
    /**
     * 加载索引推荐数据
     * Mock 模式：从 mock 静态数据加载
     * 生产模式：调用后端接口
     */
    loadData() {
      this.loading = true
      try {
        if (USE_MOCK_DATA) {
          // Mock 模式：从 mock 静态数据加载
          this.list = [...indexRecommendations]
          this.tablespaceList = [...new Set(indexRecommendations.map(r => r.tablespace))]
          this.pageNum = 1
          return
        }
        // 生产模式：调用后端接口
        this.loadTablespaces()
        get('/index-recommendations').then(r => {
          this.list = r.data || []
        }).catch(() => {
          this.list = []
        })
      } finally {
        this.loading = false
      }
    },
    /**
     * 生产模式：加载表空间列表
     */
    loadTablespaces() {
      if (USE_MOCK_DATA) return
      get('/schema/tree').then(r => {
        this.tablespaceList = (r.data || []).map(n => n.name)
      }).catch(() => {
        this.tablespaceList = []
      })
    },
    /**
     * 复制 DDL 到剪贴板
     */
    copyDDL(row) {
      const textarea = document.createElement('textarea')
      textarea.value = row.ddl
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
      this.$message.success('DDL已复制：' + row.ddl)
    },
    /**
     * 筛选条件变化时重置页码
     */
    onFilterChange() {
      this.pageNum = 1
    },
    /**
     * 分页页码变化
     */
    onPageChange(page, pageSize) {
      this.pageNum = page
      this.pageSize = pageSize
    },
    /**
     * 分页每页条数变化
     */
    onSizeChange(current, size) {
      this.pageNum = 1
      this.pageSize = size
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.index-recommend-panel {
  padding: @space-lg;
  background: @bg-color-light;
  border-radius: @card-radius;
  border: 1px solid @border-color;
  margin-top: @space-md;
  box-shadow: @shadow-1;
}

.section-header {
  display: flex;
  align-items: center;
  margin-bottom: @space-lg;
  padding: @space-md @space-lg;
  background: @bg-color-page;
  border-radius: @card-radius;
  border: 1px solid @border-color;
}

.header-icon {
  color: @brand-primary;
  font-size: 18px;
}

.header-title {
  font-size: @font-size-h2;
  font-weight: @font-weight-semibold;
  color: @text-color;
  margin-left: @space-xs;
}

.header-count {
  margin-left: auto;
  font-size: @font-size-body;
  color: @text-color-muted;
  font-weight: @font-weight-semibold;
}

/* vxe-table 表头样式（设计令牌） */
.index-recommend-panel ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.index-recommend-panel ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}
</style>
