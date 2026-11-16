<!--
  安全审计日志页面视图组件
  功能：
    1. 4 个统计卡片（今日操作数/查询/修改/异常）
    2. 多重筛选（时间范围/操作类型/用户/表名）
    3. 审计日志表格（支持分页）
    4. 操作详情弹窗
    5. 导出日志
  样式规范：航枢设计令牌（@brand-primary / @bg-color-light / @card-radius / @shadow-1）
-->
<template>
  <div class="audit-log-view">
    <!-- 页面标题 --><!-- 统计卡片 -->
    <div class="stats-row">
      <a-card :bordered="false" size="small" class="stat-card stat-card--blue">
        <a-statistic title="今日操作数" :value="stats.todayCount" :value-style="{ color: '#2563EB' }">
          <template #prefix><a-icon type="dashboard" style="color:#2563EB" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--green">
        <a-statistic title="查询操作" :value="stats.queryCount" :value-style="{ color: '#059669' }">
          <template #prefix><a-icon type="search" style="color:#059669" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--orange">
        <a-statistic title="修改操作" :value="stats.updateCount" :value-style="{ color: '#F59E0B' }">
          <template #prefix><a-icon type="edit" style="color:#F59E0B" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--red">
        <a-statistic title="异常操作" :value="stats.anomalyCount" :value-style="{ color: '#EF4444' }">
          <template #prefix><a-icon type="warning" style="color:#EF4444" /></template>
        </a-statistic>
      </a-card>
    </div>

    <!-- 筛选工具栏 -->
    <a-card :bordered="false" size="small" class="filter-card">
      <a-row type="flex" align="middle" :gutter="12">
        <a-col>
          <span class="filter-label">时间范围：</span>
          <NativeDateRangePicker
            v-model="filters.dateRange"
            :placeholder="['开始时间', '结束时间']"
            style="width: 300px;"
            @change="onFilterChange"
          />
        </a-col>
        <a-col>
          <span class="filter-label">操作类型：</span>
          <a-select
            v-model="filters.operationType"
            placeholder="全部"
            style="width: 120px;"
            allowClear
            @change="onFilterChange"
          >
            <a-select-option value="QUERY">查询</a-select-option>
            <a-select-option value="INSERT">新增</a-select-option>
            <a-select-option value="UPDATE">修改</a-select-option>
            <a-select-option value="DELETE">删除</a-select-option>
            <a-select-option value="EXPORT">导出</a-select-option>
          </a-select>
        </a-col>
        <a-col>
          <span class="filter-label">用户：</span>
          <a-input
            v-model="filters.userName"
            placeholder="输入用户名"
            style="width: 130px;"
            allow-clear
            @pressEnter="onFilterChange"
          />
        </a-col>
        <a-col>
          <span class="filter-label">表名：</span>
          <a-input
            v-model="filters.tableName"
            placeholder="输入表名"
            style="width: 130px;"
            allow-clear
            @pressEnter="onFilterChange"
          />
        </a-col>
        <a-col>
          <a-space>
            <a-button type="primary" size="small" @click="onFilterChange">查询</a-button>
            <a-button size="small" @click="handleReset">重置</a-button>
          </a-space>
        </a-col>
        <a-col flex="Auto" style="text-align:right;">
          <span class="result-count">共 {{ filteredList.length }} 条记录</span>
        </a-col>
      </a-row>
    </a-card>

    <!-- 审计日志表格 -->
    <a-card :bordered="false" size="small" class="table-card">
      <vxe-table
        :data="pagedList"
        size="small"
        width="100%"
        max-height="520"
        show-overflow="title"
        :row-config="{ isHover: true }"
      >
        <vxe-column field="id" title="ID" width="60" align="center" />
        <vxe-column field="operationType" title="操作类型" width="100" align="center">
          <template #default="{ row }">
            <a-tag :color="getOpTypeColor(row.operationType)">{{ getOpTypeLabel(row.operationType) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="userName" title="操作用户" width="120" />
        <vxe-column field="tableName" title="目标表" width="180" show-overflow="title" />
        <vxe-column field="operationTime" title="操作时间" width="170" />
        <vxe-column field="ipAddress" title="IP地址" width="140" />
        <vxe-column field="success" title="结果" width="90" align="center">
          <template #default="{ row }">
            <a-badge
              :status="row.success === false || row.success === 0 ? 'error' : 'success'"
              :text="row.success === false || row.success === 0 ? '失败' : '成功'"
            />
          </template>
        </vxe-column>
        <vxe-column title="操作" width="120" fixed="right" align="center">
          <template #default="{ row }">
            <a-button size="small" type="link" @click="showDetail(row)">
              <a-icon type="eye" />详情
            </a-button>
          </template>
        </vxe-column>
      </vxe-table>

      <!-- 分页器：所有统计报表统一显示分页器 -->
      <a-pagination
        :current="pageNum"
        :page-size="pageSize"
        :total="filteredList.length"
        :page-size-options="['10', '20', '50', '100']"
        :show-size-changer="true"
        :show-quick-jumper="true"
        :show-total="(total, range) => `共 ${total} 条`"
        @change="onPageChange"
        @showSizeChange="onSizeChange"
        style="margin-top: 16px; text-align: right;"
      />
    </a-card>

    <!-- 详情弹窗 -->
    <a-modal
      :visible="detailVisible"
      title="操作详情"
      :footer="null"
      width="640px"
      @cancel="detailVisible = false"
    >
      <a-descriptions v-if="currentDetail" :column="2" size="small" bordered>
        <a-descriptions-item label="操作ID">{{ currentDetail.id }}</a-descriptions-item>
        <a-descriptions-item label="操作类型">
          <a-tag :color="getOpTypeColor(currentDetail.operationType)">
            {{ getOpTypeLabel(currentDetail.operationType) }}
          </a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="操作用户">{{ currentDetail.userName }}</a-descriptions-item>
        <a-descriptions-item label="目标表">{{ currentDetail.tableName }}</a-descriptions-item>
        <a-descriptions-item label="操作时间" :span="2">
          {{ currentDetail.operationTime || '-' }}
        </a-descriptions-item>
        <a-descriptions-item label="IP地址">{{ currentDetail.ipAddress || '-' }}</a-descriptions-item>
        <a-descriptions-item label="执行结果">
          <a-badge
            :status="currentDetail.success ? 'success' : 'error'"
            :text="currentDetail.success ? '成功' : '失败'"
          />
        </a-descriptions-item>
        <a-descriptions-item label="操作详情" :span="2">
          <pre class="detail-pre">{{ currentDetail.detail || '-' }}</pre>
        </a-descriptions-item>
      </a-descriptions>
    </a-modal>
  </div>
</template>

<script>
import auditService from '../data/auditService'
import { formatDate as formatDateUtil } from '../utils/format'
import NativeDateRangePicker from '../components/NativeDateRangePicker.vue'

export default {
  name: 'AuditLogView',
  components: { NativeDateRangePicker},
  data() {
    return {
      loading: false,
      exporting: false,
      // 全量日志数据
      logData: [],
      // 统计信息
      stats: {
        todayCount: 0,
        queryCount: 0,
        updateCount: 0,
        anomalyCount: 0
      },
      // 筛选条件
      filters: {
        dateRange: [],
        operationType: undefined,
        userName: '',
        tableName: ''
      },
      // 分页参数
      pageNum: 1,
      pageSize: 10,
      // 详情弹窗
      detailVisible: false,
      currentDetail: null
    }
  },
  computed: {
    /**
     * 按筛选条件过滤后的日志列表
     */
    filteredList() {
      let list = [...this.logData]
      if (this.filters.operationType) {
        list = list.filter(l => l.operationType === this.filters.operationType)
      }
      if (this.filters.userName) {
        const kw = this.filters.userName.toLowerCase()
        list = list.filter(l => (l.userName || '').toLowerCase().includes(kw))
      }
      if (this.filters.tableName) {
        const kw = this.filters.tableName.toLowerCase()
        list = list.filter(l => (l.tableName || '').toLowerCase().includes(kw))
      }
      // 时间范围筛选（简化处理：按字符串比较）
      if (this.filters.dateRange && this.filters.dateRange.length === 2) {
        const start = this.formatDate(this.filters.dateRange[0], 'YYYY-MM-DD HH:mm:ss')
        const end = this.formatDate(this.filters.dateRange[1], 'YYYY-MM-DD HH:mm:ss')
        list = list.filter(l => {
          const t = String(l.operationTime || '')
          return t >= start && t <= end
        })
      }
      return list.sort((a, b) => (b.id || 0) - (a.id || 0))
    },
    /**
     * 当前页展示的日志列表
     */
    pagedList() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredList.slice(startIdx, startIdx + this.pageSize)
    }
  },
  mounted() {
    this.loadLogs()
    this.loadStats()
  },
  methods: {
    /**
     * 通用日期格式化，兼容 moment/dayjs/Date/字符串
     */
    formatDate(val, pattern) {
      return formatDateUtil(val, pattern)
    },
    /**
     * 加载审计日志列表
     * Mock 模式：从 mock 静态数据加载
     * 生产模式：调用后端接口
     */
    async loadLogs() {
      this.loading = true
      try {
        // 调用后端接口
        const params = this.buildQueryParams()
        const res = await auditService.getAuditLogs(params)
        const data = res.data || res
        this.logData = data.records || data.data || []
      } catch (e) {
        this.$message.error('审计日志加载失败')
        this.logData = []
      } finally {
        this.loading = false
      }
    },
    /**
     * 加载审计统计概览
     */
    async loadStats() {
      try {
        const res = await auditService.getAuditStats()
        const data = res.data || res
        this.stats = {
          todayCount: data.todayCount || 0,
          queryCount: data.queryCount || 0,
          updateCount: data.updateCount || 0,
          anomalyCount: data.anomalyCount || 0
        }
      } catch (e) {
        // 统计加载失败不影响主流程
      }
    },
    /**
     * 构建查询参数（生产模式使用）
     */
    buildQueryParams() {
      const params = {
        pageNum: this.pageNum,
        pageSize: this.pageSize
      }
      if (this.filters.operationType) {
        params.operationType = this.filters.operationType
      }
      if (this.filters.userName) {
        params.userName = this.filters.userName
      }
      if (this.filters.tableName) {
        params.tableName = this.filters.tableName
      }
      if (this.filters.dateRange && this.filters.dateRange.length === 2) {
        params.startTime = this.formatDate(this.filters.dateRange[0], 'YYYY-MM-DD HH:mm:ss')
        params.endTime = this.formatDate(this.filters.dateRange[1], 'YYYY-MM-DD HH:mm:ss')
      }
      return params
    },
    /**
     * 筛选条件变化时重置页码
     */
    onFilterChange() {
      this.pageNum = 1
    },
    /**
     * 重置筛选条件
     */
    handleReset() {
      this.filters = {
        dateRange: [],
        operationType: undefined,
        userName: '',
        tableName: ''
      }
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
    },
    /**
     * 导出审计日志
     * Mock 模式：本地生成 CSV 提示
     */
    async handleExport() {
      this.exporting = true
      try {
        const params = this.buildQueryParams()
        await auditService.exportAuditLogs(params)
        this.$message.success('导出成功')
      } catch (e) {
        this.$message.error('导出失败')
      } finally {
        this.exporting = false
      }
    },
    /**
     * 显示操作详情
     */
    showDetail(record) {
      this.currentDetail = record
      this.detailVisible = true
    },
    /**
     * 获取操作类型对应颜色
     */
    getOpTypeColor(type) {
      const map = {
        QUERY: 'blue',
        INSERT: 'green',
        UPDATE: 'orange',
        DELETE: 'red',
        EXPORT: 'purple'
      }
      return map[type] || 'default'
    },
    /**
     * 获取操作类型标签
     */
    getOpTypeLabel(type) {
      const map = {
        QUERY: '查询',
        INSERT: '新增',
        UPDATE: '修改',
        DELETE: '删除',
        EXPORT: '导出'
      }
      return map[type] || type || '未知'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.audit-log-view {
  padding: @space-lg;
}

/* 统计卡片行 — 与 common.less 的 .stat-card 设计令牌对齐 */
.stats-row {
  display: flex;
  gap: @space-md;
  margin-bottom: @space-lg;
  flex-wrap: wrap;
}

/* 筛选 + 表格 */
.filter-card {
  margin-bottom: @space-md;
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

.filter-label {
  color: @text-color-secondary;
  font-size: @font-size-body;
  margin-right: @space-xs;
}

.result-count {
  color: @text-color-muted;
  font-size: @font-size-body;
  font-weight: @font-weight-semibold;
}

/* 表格卡片 */
.table-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

/* 详情文本 */
.detail-pre {
  max-height: 200px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-all;
  font-size: @font-size-sm;
  background: @bg-color-light;
  padding: @space-sm;
  border-radius: 4px;
  margin: 0;
}

/* vxe-table 表头样式（设计令牌） */
.audit-log-view ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.audit-log-view ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}

.audit-log-view ::v-deep .vxe-table .vxe-header--column .vxe-cell {
  font-weight: @font-weight-semibold;
}
</style>
