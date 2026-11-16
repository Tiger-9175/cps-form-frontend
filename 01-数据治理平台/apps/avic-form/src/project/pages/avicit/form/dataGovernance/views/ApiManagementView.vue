<template>
<div class="api-management-view"><!-- 状态筛选 + 搜索 -->
  <a-card size="small" style="margin-top:12px;">
    <a-row type="flex" align="middle" :gutter="16">
      <a-col>
        <span class="filter-label">状态筛选：</span>
        <a-radio-group v-model="filterStatus" @change="onFilterChange">
          <a-radio-button value="">全部</a-radio-button>
        <a-radio-button value="PENDING">待审批</a-radio-button>
      <a-radio-button value="APPROVED">已批准</a-radio-button>
    <a-radio-button value="PUBLISHED">运行中</a-radio-button>
  <a-radio-button value="REJECTED">已拒绝</a-radio-button>
<a-radio-button value="DEPRECATED">已停用</a-radio-button>
</a-radio-group>
</a-col>
<a-col flex="auto" style="text-align:right;">
  <a-input-search v-model="keyword" placeholder="搜索 API 名称" style="width:240px;" @search="onFilterChange" />
</a-col>
</a-row>
</a-card>
<!-- 数据表格 -->
<a-card size="small" style="margin-top:12px;">
  <vxe-table :data="list" size="small" max-height="500" width="100%" show-overflow="title">
    <vxe-column field="apiName" title="API 名称" min-width="180" />
    <vxe-column field="creatorName" title="创建人" width="100" />
    <vxe-column field="status" title="状态" width="90">
    <template #default="{ row }">
      <a-tag :color="statusColor(row.status)">{{ statusText(row.status) }}</a-tag>
      </template>
      </vxe-column>
      <vxe-column field="totalCalls" title="调用次数" width="90" />
      <vxe-column field="lastCallTime" title="最后调用" width="140" />
      <vxe-column title="操作" width="220" fixed="right">
      <template #default="{ row }">
      <a-button size="small" type="primary" @click="approveApi(row)" v-if="row.status === 'PENDING'">通过</a-button>
      <a-button size="small" type="danger" @click="rejectApi(row)" v-if="row.status === 'PENDING'" style="margin-left:4px;">拒绝</a-button>
      <a-button size="small" type="primary" @click="publishApi(row)" v-if="row.status === 'APPROVED'">发布</a-button>
      <a-button size="small" type="warning" @click="deprecateApi(row)" v-if="row.status === 'PUBLISHED'">停用</a-button>
      </template>
      </vxe-column>
      </vxe-table>
      <a-pagination
      :current="pageNum"
      :page-size="pageSize"
      :total="total"
      :page-size-options="['10', '20', '50', '100']"
      :show-size-changer="true"
      :show-quick-jumper="true"
      :show-total="(total, range) => `共 ${total} 条`"
      @change="onPageChange"
      @showSizeChange="onSizeChange"
      style="margin-top: 12px; text-align: right;"
      />
      </a-card>
      <!-- 调用统计 TOP 5 -->
      <a-card title="调用统计 TOP 5" size="small" style="margin-top:12px;" v-if="stats && stats.top5 && stats.top5.length">
      <vxe-table :data="stats.top5" size="small" width="100%" show-overflow="title">
      <vxe-column type="seq" title="#" width="50" />
      <vxe-column field="apiName" title="API 名称" min-width="180" />
      <vxe-column field="callCount" title="调用次数" width="120" sortable />
      <vxe-column field="avgDurationMs" title="平均耗时(ms)" width="130" />
      </vxe-table>
      </a-card>
      <!-- 停用建议（30天无调用） -->
      <a-card title="停用建议（30天无调用）" size="small" style="margin-top:12px;" v-if="deprecationList && deprecationList.length">
      <vxe-table :data="deprecationList" size="small" width="100%" show-overflow="title">
      <vxe-column type="seq" title="#" width="50" />
      <vxe-column field="apiName" title="API 名称" min-width="180" />
      <vxe-column field="creatorName" title="创建人" width="100" />
      <vxe-column field="lastCallTime" title="最后调用" width="140" />
      <vxe-column field="inactiveDays" title="未调用天数" width="110" />
      <vxe-column title="操作" width="220" fixed="right">
      <template #default="{ row }">
      <a-button size="small" type="danger" @click="deprecateApi(row)">停用</a-button>
      </template>
      </vxe-column>
      </vxe-table>
      </a-card>
    </div>
</template>

<script>
import { post, get, put } from '../utils/request'

export default {
  name: 'ApiManagementView',
  components: { },
  data: function () {
    return {
      list: [],
      loading: false,
      filterStatus: '',
      keyword: '',
      pageNum: 1,
      pageSize: 20,
      total: 0,
      stats: null,
      deprecationList: [],
      // Mock 模式下的全量数据（用于前端筛选/分页）
      mockAllList: [],
      mockStats: null,
      mockDeprecation: []
    }
  },
  computed: {
    pagedApiList: function () {
      var startIdx = (this.pageNum - 1) * this.pageSize
      return this.list.slice(startIdx, startIdx + this.pageSize)
    }
  },
  mounted: function () {
    this.loadData()
    this.loadStats()
    this.loadDeprecation()
  },
  // keep-alive 激活时重新加载数据
  activated: function () {
    this.loadData()
    this.loadStats()
    this.loadDeprecation()
  },
  methods: {
    loadData: function () {
      var self = this
      self.loading = true
      var params = {
        pageNum: self.pageNum,
        pageSize: self.pageSize,
        status: self.filterStatus,
        keyword: self.keyword
      }
      get('/api-config/page', params).then(function (r) {
        self.list = r.data || []
        self.total = r.total || 0
      }).catch(function () {
        self.list = []
        self.total = 0
      }).then(function () {
        self.loading = false
      })
    },
    loadStats: function () {
      var self = this
      get('/api-config/stats').then(function (r) {
        self.stats = r.data || null
      }).catch(function () {
        self.stats = null
      })
    },
    loadDeprecation: function () {
      var self = this
      get('/api-config/deprecation-candidates').then(function (r) {
        self.deprecationList = r.data || []
      }).catch(function () {
        self.deprecationList = []
      })
    },
    onFilterChange: function () {
      this.pageNum = 1
      this.loadData()
    },
    onPageChange: function (page, pageSize) {
      this.pageNum = page
      this.pageSize = pageSize
      this.loadData()
    },
    onSizeChange: function (current, size) {
      this.pageNum = 1
      this.pageSize = size
      this.loadData()
    },
    updateStatus: function (row, status) {
      var self = this
      put('/api-config/' + row.id + '/status', { status: status }).then(function (r) {
        if (r.success) {
          self.$message.success('操作成功')
          self.loadData()
          self.loadStats()
          self.loadDeprecation()
        } else {
          self.$message.error(r.message || '操作失败')
        }
      }).catch(function () {
        self.$message.error('操作失败')
      })
    },
    approveApi: function (row) {
      var self = this
      self.$confirm({
        title: '确认审批通过？',
        content: '确定要通过 API「' + row.apiName + '」的审批吗？',
        onOk: function () {
          self.updateStatus(row, 'APPROVED')
        }
      })
    },
    rejectApi: function (row) {
      var self = this
      self.$confirm({
        title: '确认拒绝？',
        content: '确定要拒绝 API「' + row.apiName + '」吗？',
        onOk: function () {
          self.updateStatus(row, 'REJECTED')
        }
      })
    },
    publishApi: function (row) {
      var self = this
      self.$confirm({
        title: '确认发布？',
        content: '确定要发布 API「' + row.apiName + '」吗？发布后外部用户即可调用。',
        onOk: function () {
          self.updateStatus(row, 'PUBLISHED')
        }
      })
    },
    deprecateApi: function (row) {
      var self = this
      self.$confirm({
        title: '确认停用？',
        content: '确定要停用 API「' + row.apiName + '」吗？停用后外部调用将被拒绝。',
        onOk: function () {
          self.updateStatus(row, 'DEPRECATED')
        }
      })
    },
    statusColor: function (s) {
      if (s === 'PUBLISHED') return 'green'
      if (s === 'PENDING') return 'orange'
      if (s === 'APPROVED') return 'blue'
      if (s === 'REJECTED') return 'red'
      return 'default'
    },
    statusText: function (s) {
      if (s === 'PUBLISHED') return '运行中'
      if (s === 'PENDING') return '待审批'
      if (s === 'APPROVED') return '已批准'
      if (s === 'REJECTED') return '已拒绝'
      if (s === 'DEPRECATED') return '已停用'
      return s
    }
  }
}
</script>

<style lang="less">
@import '../styles/variables.less';

.api-management-view {
  padding: 0;

  .filter-label {
    margin-right: 8px;
    color: @text-color-secondary;
  }
}
</style>
