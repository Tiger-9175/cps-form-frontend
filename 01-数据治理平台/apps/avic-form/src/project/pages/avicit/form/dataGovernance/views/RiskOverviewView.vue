<!--
  安全风险概览页面视图组件
  功能：
    1. 4 个统计卡片（高危/中危/低危/风险总计）
    2. 三重筛选（风险级别/风险类型/状态）
    3. 风险明细表格（支持分页）
    4. 风险详情弹窗
    5. 处理风险操作
  样式规范：航枢设计令牌（@brand-primary / @bg-color-light / @card-radius / @shadow-1）
-->
<template>
  <div class="risk-overview-view">
    <!-- 页面标题 --><!-- 风险统计卡片 -->
    <div class="stats-row">
      <a-card :bordered="false" size="small" class="stat-card stat-card--red">
        <a-statistic title="高危风险" :value="stats.high" :value-style="{ color: '#EF4444' }">
          <template #prefix><a-icon type="fire" style="color:#EF4444" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--orange">
        <a-statistic title="中危风险" :value="stats.medium" :value-style="{ color: '#F59E0B' }">
          <template #prefix><a-icon type="warning" style="color:#F59E0B" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--blue">
        <a-statistic title="低危风险" :value="stats.low" :value-style="{ color: '#2563EB' }">
          <template #prefix><a-icon type="info-circle" style="color:#2563EB" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--purple">
        <a-statistic title="风险总计" :value="stats.total" :value-style="{ color: '#8B5CF6' }">
          <template #prefix><a-icon type="dashboard" style="color:#8B5CF6" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--green">
        <a-statistic title="已解决" :value="stats.resolved" :value-style="{ color: '#52C41A' }">
          <template #prefix><a-icon type="check-circle" style="color:#52C41A" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--gray">
        <a-statistic title="未处理" :value="stats.open" :value-style="{ color: '#475569' }">
          <template #prefix><a-icon type="clock-circle" style="color:#475569" /></template>
        </a-statistic>
      </a-card>
    </div>

    <!-- 筛选工具栏 -->
    <a-card :bordered="false" size="small" class="filter-card">
      <a-row type="flex" align="middle" :gutter="12">
        <a-col>
          <span class="filter-label">风险级别：</span>
          <a-select v-model="filters.riskLevel" placeholder="全部级别" style="width:120px;" allowClear @change="onFilterChange">
            <a-select-option value="HIGH">高危</a-select-option>
            <a-select-option value="MEDIUM">中危</a-select-option>
            <a-select-option value="LOW">低危</a-select-option>
          </a-select>
        </a-col>
        <a-col>
          <span class="filter-label">风险类型：</span>
          <a-select v-model="filters.riskType" placeholder="全部类型" style="width:140px;" allowClear @change="onFilterChange">
            <a-select-option value="CLASSIFICATION">分级缺失</a-select-option>
            <a-select-option value="MASK_POLICY">脱敏策略</a-select-option>
            <a-select-option value="PERMISSION">权限漏洞</a-select-option>
            <a-select-option value="DATA_LEAK">数据泄露</a-select-option>
            <a-select-option value="AUDIT_GAP">审计缺失</a-select-option>
          </a-select>
        </a-col>
        <a-col>
          <span class="filter-label">状态：</span>
          <a-select v-model="filters.status" placeholder="全部状态" style="width:120px;" allowClear @change="onFilterChange">
            <a-select-option value="OPEN">未处理</a-select-option>
            <a-select-option value="IN_PROGRESS">处理中</a-select-option>
            <a-select-option value="RESOLVED">已解决</a-select-option>
            <a-select-option value="IGNORED">已忽略</a-select-option>
          </a-select>
        </a-col>
        <a-col flex="auto" style="text-align:right;">
          <span class="result-count">共 {{ filteredList.length }} 条风险</span>
        </a-col>
      </a-row>
    </a-card>

    <!-- 风险列表 -->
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
        <vxe-column field="riskLevel" title="风险级别" width="100" align="center">
          <template #default="{ row }">
            <a-tag :color="getLevelColor(row.riskLevel)">{{ getLevelLabel(row.riskLevel) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="riskType" title="风险类型" width="110" align="center">
          <template #default="{ row }">
            <a-tag :color="getRiskTypeColor(row.riskType)">{{ getRiskTypeLabel(row.riskType) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="tableName" title="关联表" width="160" />
        <vxe-column field="description" title="风险描述" min-width="260" show-overflow="title" />
        <vxe-column field="discoveredTime" title="发现时间" width="160" />
        <vxe-column field="status" title="状态" width="100" align="center">
          <template #default="{ row }">
            <a-badge :status="getStatusBadge(row.status)" :text="getStatusLabel(row.status)" />
          </template>
        </vxe-column>
        <vxe-column title="操作" width="180" fixed="right">
          <template #default="{ row }">
            <a-space>
              <a-button size="small" type="link" @click="showDetail(row)">
                <a-icon type="eye" />详情
              </a-button>
              <a-button v-if="row.status === 'OPEN'" size="small" type="link" @click="handleHandle(row)">
                <a-icon type="tool" />处理
              </a-button>
            </a-space>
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

    <!-- 风险详情弹窗 -->
    <a-modal
      :visible="detailVisible"
      title="风险详情"
      :footer="null"
      width="640px"
      @cancel="detailVisible = false"
    >
      <a-descriptions v-if="currentRisk" :column="2" size="small" bordered>
        <a-descriptions-item label="风险ID">{{ currentRisk.id }}</a-descriptions-item>
        <a-descriptions-item label="风险级别">
          <a-tag :color="getLevelColor(currentRisk.riskLevel)">{{ getLevelLabel(currentRisk.riskLevel) }}</a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="风险类型">
          <a-tag :color="getRiskTypeColor(currentRisk.riskType)">{{ getRiskTypeLabel(currentRisk.riskType) }}</a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="状态">
          <a-badge :status="getStatusBadge(currentRisk.status)" :text="getStatusLabel(currentRisk.status)" />
        </a-descriptions-item>
        <a-descriptions-item label="关联表" :span="2">{{ currentRisk.tableName || '-' }}</a-descriptions-item>
        <a-descriptions-item label="发现时间">{{ currentRisk.discoveredTime || '-' }}</a-descriptions-item>
        <a-descriptions-item label="处理人">{{ currentRisk.handler || '未分配' }}</a-descriptions-item>
        <a-descriptions-item label="风险描述" :span="2">{{ currentRisk.description || '-' }}</a-descriptions-item>
        <a-descriptions-item label="修复建议" :span="2">{{ currentRisk.suggestion || '-' }}</a-descriptions-item>
      </a-descriptions>
    </a-modal>
  </div>
</template>

<script>
import securityOverviewService from '../data/securityOverviewService'

export default {
  name: 'RiskOverviewView',
  components: {},
  data() {
    return {
      loading: false,
      // 全量风险列表
      riskList: [],
      // 风险统计
      riskStats: { high: 0, medium: 0, low: 0, total: 0 },
      // 筛选条件
      filters: {
        riskLevel: undefined,
        riskType: undefined,
        status: undefined
      },
      // 分页参数
      pageNum: 1,
      pageSize: 10,
      pagination: { current: 1, pageSize: 10, total: 0 },
      // 详情弹窗
      detailVisible: false,
      currentRisk: null
    }
  },
  computed: {
    /**
     * 按筛选条件过滤后的风险列表
     */
    filteredList() {
      let list = [...this.riskList]
      if (this.filters.riskLevel) {
        list = list.filter(r => r.riskLevel === this.filters.riskLevel)
      }
      if (this.filters.riskType) {
        list = list.filter(r => r.riskType === this.filters.riskType)
      }
      if (this.filters.status) {
        list = list.filter(r => r.status === this.filters.status)
      }
      return list.sort((a, b) => b.id - a.id)
    },
    /**
     * 当前页展示的风险列表
     */
    pagedList() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredList.slice(startIdx, startIdx + this.pageSize)
    },
    /**
     * 统计信息
     */
    stats() {
      return {
        total: this.riskList.length,
        high: this.riskList.filter(r => r.riskLevel === 'HIGH').length,
        medium: this.riskList.filter(r => r.riskLevel === 'MEDIUM').length,
        low: this.riskList.filter(r => r.riskLevel === 'LOW').length,
        open: this.riskList.filter(r => r.status === 'OPEN').length,
        resolved: this.riskList.filter(r => r.status === 'RESOLVED').length
      }
    }
  },
  mounted() {
    this.loadRiskOverview()
  },
  methods: {
    /**
     * 加载风险概览数据（GET /security/risk-overview）
     */
    async loadRiskOverview() {
      this.loading = true
      try {
        const res = await securityOverviewService.getRiskOverview()
        const data = res.data || res
        this.riskStats = {
          high: data.highRisk || data.high || 0,
          medium: data.mediumRisk || data.medium || 0,
          low: data.lowRisk || data.low || 0,
          total: data.totalRisk || data.total || 0
        }
        this.riskList = data.riskList || data.items || data.risks || []
        this.pagination.total = data.total || this.riskList.length
      } catch (e) {
        this.$message.error('风险概览加载失败')
      } finally {
        this.loading = false
      }
    },
    /**
     * 刷新数据
     */
    refreshData() {
      this.loadRiskOverview()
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
    },
    /**
     * 显示风险详情
     */
    showDetail(record) {
      this.currentRisk = record
      this.detailVisible = true
    },
    /**
     * 处理风险（PUT /security/risk-handle/{id}），成功后更新本地列表状态
     */
    async handleHandle(record) {
      try {
        await securityOverviewService.handleRisk(record.id, '当前用户')
        // 成功后更新本地列表状态
        const idx = this.riskList.findIndex(r => r.id === record.id)
        if (idx >= 0) {
          this.$set(this.riskList, idx, {
            ...this.riskList[idx],
            status: 'IN_PROGRESS',
            handler: '当前用户'
          })
        }
        this.$message.success('已开始处理风险 #' + record.id)
      } catch (e) {
        this.$message.error('处理风险失败')
      }
    },
    /**
     * 风险级别颜色
     */
    getLevelColor(level) {
      const map = { HIGH: 'red', MEDIUM: 'orange', LOW: 'blue' }
      return map[level] || 'default'
    },
    /**
     * 风险级别标签
     */
    getLevelLabel(level) {
      const map = { HIGH: '高危', MEDIUM: '中危', LOW: '低危' }
      return map[level] || level || '未知'
    },
    /**
     * 风险类型颜色
     */
    getRiskTypeColor(type) {
      const map = { CLASSIFICATION: 'purple', MASK_POLICY: 'cyan', PERMISSION: 'red', DATA_LEAK: 'magenta', AUDIT_GAP: 'orange' }
      return map[type] || 'default'
    },
    /**
     * 风险类型标签
     */
    getRiskTypeLabel(type) {
      const map = {
        CLASSIFICATION: '分级缺失',
        MASK_POLICY: '脱敏策略',
        PERMISSION: '权限漏洞',
        DATA_LEAK: '数据泄露',
        AUDIT_GAP: '审计缺失'
      }
      return map[type] || type || '未知'
    },
    /**
     * 状态徽标
     */
    getStatusBadge(status) {
      const map = { OPEN: 'error', IN_PROGRESS: 'processing', RESOLVED: 'success', IGNORED: 'default' }
      return map[status] || 'default'
    },
    /**
     * 状态标签
     */
    getStatusLabel(status) {
      const map = { OPEN: '未处理', IN_PROGRESS: '处理中', RESOLVED: '已解决', IGNORED: '已忽略' }
      return map[status] || status || '未知'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.risk-overview-view {
  padding: @space-lg;
}

/* 页面标题 */

.title-icon {
  color: @brand-primary;
  margin-right: @space-xs;
  font-size: @font-size-h2;
}

/* 统计卡片行 */
.stats-row {
  display: flex;
  gap: @space-md;
  margin-bottom: @space-lg;
  flex-wrap: wrap;
}

.stat-card {
  flex: 1;
  min-width: 130px;
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
  transition: box-shadow 0.3s ease;
}

.stat-card:hover {
  box-shadow: @shadow-2;
}

/* 筛选工具栏 */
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

/* vxe-table 表头样式（设计令牌） */
.risk-overview-view ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.risk-overview-view ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}

.risk-overview-view ::v-deep .vxe-table .vxe-header--column .vxe-cell {
  font-weight: @font-weight-semibold;
}
</style>
