<!--
  审批中心页面（V5.1 新建：资产审批流转中心）
  功能：
    1. 4个统计卡片（总数/待审批/已通过/已驳回）
    2. 三个Tab（待办/已办/全部）
    3. 审批列表表格（支持分页+筛选）
    4. 审批详情抽屉（申请信息/变更明细/审批轨迹时间线/审批操作）
  定位：串联"权属登记→审批→资产目录发布"的业务闭环，统一处理资产登记/等级变更/更新/下线/共享等审批
  样式规范：航枢设计令牌（@brand-primary / @bg-color-page / @card-radius / @shadow-1）
-->
<template>
  <div class="asset-approval-view">
    <!-- 页面标题栏 --><!-- 统计卡片行 -->
    <div class="stats-row">
      <a-card :bordered="false" size="small" class="stat-card stat-card--blue">
        <a-statistic title="审批总数" :value="stats.totalCount || 0">
          <template #prefix><a-icon type="audit" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--orange">
        <a-statistic title="待审批" :value="stats.pendingCount || 0">
          <template #prefix><a-icon type="clock-circle" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--green">
        <a-statistic title="已通过" :value="stats.approvedCount || 0">
          <template #prefix><a-icon type="check-circle" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--red">
        <a-statistic title="已驳回" :value="stats.rejectedCount || 0">
          <template #prefix><a-icon type="close-circle" /></template>
        </a-statistic>
      </a-card>
    </div>

    <!-- Tab + 筛选区 -->
    <a-card :bordered="false" size="small" class="main-card">
      <a-tabs v-model="activeTab" @change="onTabChange">
        <a-tab-pane key="todo" tab="待办" />
        <a-tab-pane key="done" tab="已办" />
        <a-tab-pane key="all" tab="全部" />
      </a-tabs>

      <!-- 筛选行 -->
      <a-row type="flex" align="middle" :gutter="12" style="margin-bottom: 12px;">
        <a-col>
          <span class="filter-label">审批类型：</span>
          <a-select
            v-model="filters.approvalType"
            placeholder="全部"
            style="width: 140px;"
            allowClear
            @change="onFilterChange"
          >
            <a-select-option value="CREATE">资产登记</a-select-option>
            <a-select-option value="LEVEL_CHANGE">等级变更</a-select-option>
            <a-select-option value="UPDATE">信息更新</a-select-option>
            <a-select-option value="DEPRECATE">资产下线</a-select-option>
            <a-select-option value="SHARE">资产共享</a-select-option>
          </a-select>
        </a-col>
        <a-col>
          <a-input
            v-model="filters.keyword"
            placeholder="搜索审批编号/业务对象"
            style="width: 200px;"
            allow-clear
            @pressEnter="onFilterChange"
          >
            <a-icon slot="prefix" type="search" />
          </a-input>
        </a-col>
        <a-col flex="auto" style="text-align:right;">
          <span class="result-count">共 {{ filteredList.length }} 条记录</span>
        </a-col>
      </a-row>

      <!-- 审批表格 -->
      <vxe-table
        ref="approvalTable"
        :data="pagedList"
        size="small"
        width="100%"
        max-height="480"
        :row-config="{ isHover: true, keyField: 'id' }"
      >
        <vxe-column field="approvalCode" title="审批编号" width="160">
          <template #default="{ row }">{{ row.approvalCode || '-' }}</template>
        </vxe-column>
        <vxe-column field="approvalType" title="审批类型" width="100" align="center">
          <template #default="{ row }">
            <a-tag :color="getTypeColor(row.approvalType)">{{ getTypeLabel(row.approvalType) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="businessObjectName" title="业务对象" min-width="160">
          <template #default="{ row }">{{ row.businessObjectName || '-' }}</template>
        </vxe-column>
        <vxe-column field="applicantUserName" title="申请人" width="100">
          <template #default="{ row }">{{ row.applicantUserName || '-' }}</template>
        </vxe-column>
        <vxe-column field="applicantDeptName" title="申请部门" width="120">
          <template #default="{ row }">{{ row.applicantDeptName || '-' }}</template>
        </vxe-column>
        <vxe-column field="applyTime" title="申请时间" width="160">
          <template #default="{ row }">{{ formatDate(row.applyTime) }}</template>
        </vxe-column>
        <vxe-column field="currentNode" title="当前节点" width="90" align="center">
          <template #default="{ row }">
            <a-tag :color="getNodeColor(row.currentNode)">{{ getNodeLabel(row.currentNode) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="approvalStatus" title="审批状态" width="90" align="center">
          <template #default="{ row }">
            <a-badge :status="getStatusBadge(row.approvalStatus)" :text="getStatusLabel(row.approvalStatus)" />
          </template>
        </vxe-column>
        <vxe-column title="操作" width="180" fixed="right" align="center">
          <template #default="{ row }">
            <a-button size="small" type="link" @click="showDetail(row)">
              <a-icon type="eye" />详情
            </a-button>
            <a-button v-if="row.approvalStatus === 'PENDING'" size="small" type="link" @click="openApprove(row, 'APPROVED')">
              <a-icon type="check" />通过
            </a-button>
            <a-button v-if="row.approvalStatus === 'PENDING'" size="small" type="link" style="color:#EF4444" @click="openApprove(row, 'REJECTED')">
              <a-icon type="close" />驳回
            </a-button>
          </template>
        </vxe-column>
      </vxe-table>

      <!-- 分页器 -->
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

    <!-- 审批详情抽屉 -->
    <a-drawer
      :title="currentDetail.businessObjectName ? '审批详情 - ' + currentDetail.businessObjectName : '审批详情'"
      :visible="drawerVisible"
      width="640"
      @close="drawerVisible = false"
    >
      <template v-if="currentDetail.id">
        <!-- 申请信息 -->
        <a-divider orientation="left">申请信息</a-divider>
        <a-descriptions :column="2" bordered size="small">
          <a-descriptions-item label="审批编号">{{ currentDetail.approvalCode }}</a-descriptions-item>
          <a-descriptions-item label="审批类型">
            <a-tag :color="getTypeColor(currentDetail.approvalType)">{{ getTypeLabel(currentDetail.approvalType) }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="业务对象">{{ currentDetail.businessObjectName }}</a-descriptions-item>
          <a-descriptions-item label="当前节点">
            <a-tag :color="getNodeColor(currentDetail.currentNode)">{{ getNodeLabel(currentDetail.currentNode) }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="申请人">{{ currentDetail.applicantUserName }}</a-descriptions-item>
          <a-descriptions-item label="申请部门">{{ currentDetail.applicantDeptName }}</a-descriptions-item>
          <a-descriptions-item label="申请时间">{{ formatDate(currentDetail.applyTime) }}</a-descriptions-item>
          <a-descriptions-item label="审批状态">
            <a-badge :status="getStatusBadge(currentDetail.approvalStatus)" :text="getStatusLabel(currentDetail.approvalStatus)" />
          </a-descriptions-item>
          <a-descriptions-item label="申请原因" :span="2">{{ currentDetail.applyReason || '-' }}</a-descriptions-item>
        </a-descriptions>

        <!-- 变更明细 -->
        <a-divider orientation="left">变更明细</a-divider>
        <template v-if="currentDetail.changeDetail && currentDetail.changeDetail !== '[]'">
          <a-alert
            :message="parseChangeDetail(currentDetail.changeDetail)"
            type="info"
            show-icon
          />
        </template>
        <span v-else style="color:#bfbfbf">无变更明细</span>

        <!-- 审批轨迹 -->
        <a-divider orientation="left">审批轨迹</a-divider>
        <a-timeline>
          <a-timeline-item color="blue">
            <strong>提交申请</strong>
            <p style="color:#8c8c8c;margin:0">{{ currentDetail.applicantUserName }} · {{ formatDate(currentDetail.applyTime) }}</p>
            <p style="margin:4px 0 0">{{ currentDetail.applyReason || '-' }}</p>
          </a-timeline-item>
          <a-timeline-item v-if="currentDetail.approvalStatus !== 'PENDING'" :color="currentDetail.approvalStatus === 'APPROVED' ? 'green' : 'red'">
            <strong>{{ currentDetail.approvalStatus === 'APPROVED' ? '审批通过' : currentDetail.approvalStatus === 'REJECTED' ? '审批驳回' : '已撤回' }}</strong>
            <p style="color:#8c8c8c;margin:0">{{ currentDetail.approverUserName || '-' }} · {{ formatDate(currentDetail.approveTime) }}</p>
            <p style="margin:4px 0 0">{{ currentDetail.approveComment || '-' }}</p>
          </a-timeline-item>
          <a-timeline-item v-else color="orange">
            <strong>待审批</strong>
            <p style="color:#8c8c8c;margin:0">等待审批人处理...</p>
          </a-timeline-item>
        </a-timeline>
      </template>
    </a-drawer>

    <!-- 审批操作弹窗 -->
    <a-modal
      :visible="approveModalVisible"
      :title="approveAction === 'APPROVED' ? '审批通过' : '审批驳回'"
      width="480px"
      @cancel="approveModalVisible = false"
      @ok="confirmApprove"
    >
      <a-form-model :model="approveForm" label-width="80px">
        <a-form-model-item label="审批意见">
          <a-textarea
            v-model="approveForm.comment"
            :placeholder="approveAction === 'APPROVED' ? '请输入审批通过意见' : '请输入驳回原因'"
            :rows="4"
            :maxlength="200"
          />
        </a-form-model-item>
      </a-form-model>
    </a-modal>
  </div>
</template>

<script>
import { formatDate as formatDateUtil } from '../utils/format'
import { get, post } from '../utils/request'
import { normalizePage } from '../utils/pageResult'

export default {
  name: 'AssetApprovalView',
  components: {},
  data() {
    return {
      loading: true,
      allList: [],
      todoList: [],
      doneList: [],
      stats: {},
      activeTab: 'todo',
      filters: {
        approvalType: undefined,
        keyword: ''
      },
      pageNum: 1,
      pageSize: 10,
      drawerVisible: false,
      currentDetail: {},
      approveModalVisible: false,
      approveAction: '',
      approving: false,
      approveForm: { comment: '' }
    }
  },
  computed: {
    currentList() {
      if (this.activeTab === 'todo') return this.todoList
      if (this.activeTab === 'done') return this.doneList
      return this.allList
    },
    filteredList() {
      let list = [...this.currentList]
      if (this.filters.approvalType) {
        list = list.filter(l => l.approvalType === this.filters.approvalType)
      }
      if (this.filters.keyword) {
        const kw = this.filters.keyword.toLowerCase()
        list = list.filter(l => {
          return (l.approvalCode || '').toLowerCase().includes(kw)
            || (l.businessObjectName || '').toLowerCase().includes(kw)
        })
      }
      return list
    },
    pagedList() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredList.slice(startIdx, startIdx + this.pageSize)
    }
  },
  mounted() {
    this.loadApprovals()
  },
  methods: {
    /**
     * 审批单列表：GET /asset-approval/all（一次取全，前端分页）
     * 待办按状态 PENDING 派生（待办接口需 approverUserId，当前页面无用户上下文）
     */
    async loadApprovals() {
      this.loading = true
      try {
        const res = await get('/asset-approval/all', { pageNum: 1, pageSize: 500 })
        const page = normalizePage(res)
        this.allList = (page.data || []).map(a => ({
          ...a,
          // 后端状态为小写（pending/approved/rejected），页面按大写判断
          approvalStatus: (a.approvalStatus || '').toUpperCase()
        }))
        this.splitLists()
      } catch (e) {
        this.allList = []
        this.todoList = []
        this.doneList = []
        this.$message.error('审批列表加载失败，请稍后重试')
      } finally {
        this.loading = false
      }
    },
    /** 由全量列表派生待办/已办与统计 */
    splitLists() {
      const all = this.allList || []
      this.todoList = all.filter(a => a.approvalStatus === 'PENDING')
      this.doneList = all.filter(a => a.approvalStatus !== 'PENDING')
      this.stats = {
        ...this.stats,
        pendingCount: this.todoList.length,
        approvedCount: all.filter(a => a.approvalStatus === 'APPROVED').length,
        rejectedCount: all.filter(a => a.approvalStatus === 'REJECTED').length,
        totalCount: all.length
      }
    },
    /** 通用日期格式化（统一实现见 utils/format.js；本页空值显示 '-'） */
    formatDate(val, pattern) {
      return formatDateUtil(val, pattern, '-')
    },
    onTabChange() {
      this.pageNum = 1
      this.filters = { approvalType: undefined, keyword: '' }
    },
    onFilterChange() {
      this.pageNum = 1
    },
    onPageChange(page) {
      this.pageNum = page
    },
    onSizeChange(current, size) {
      this.pageNum = 1
      this.pageSize = size
    },
    showDetail(row) {
      this.currentDetail = row
      this.drawerVisible = true
    },
    openApprove(row, action) {
      this.currentDetail = row
      this.approveAction = action
      this.approveForm.comment = ''
      this.approveModalVisible = true
    },
    async confirmApprove() {
      // 调用后端审批接口（原实现只有本地改值，刷新即还原）
      const id = this.currentDetail && this.currentDetail.id
      if (!id) return
      const isApprove = this.approveAction === 'APPROVED'
      this.approving = true
      try {
        await post('/asset-approval/' + id + '/approve', {
          // 后端仅接受 approve / reject（小写）
          action: isApprove ? 'approve' : 'reject',
          comment: this.approveForm.comment || (isApprove ? '同意' : '驳回')
        })
        this.$message.success(isApprove ? '审批通过成功' : '已驳回申请')
        this.approveModalVisible = false
        this.loadApprovals()
      } catch (e) {
        // 请求层已弹出具体错误（如“审批单已处理，不可重复审批”）
      } finally {
        this.approving = false
      }
    },
    parseChangeDetail(detail) {
      if (!detail || detail === '[]') return '无变更明细'
      try {
        const obj = JSON.parse(detail)
        if (Array.isArray(obj)) return obj.join('、')
        return JSON.stringify(obj, null, 2)
      } catch (e) {
        return detail
      }
    },
    getTypeColor(type) {
      const map = {
        CREATE: 'blue',
        LEVEL_CHANGE: 'orange',
        UPDATE: 'geekblue',
        DEPRECATE: 'red',
        SHARE: 'green'
      }
      return map[type] || 'default'
    },
    getTypeLabel(type) {
      const map = {
        CREATE: '资产登记',
        LEVEL_CHANGE: '等级变更',
        UPDATE: '信息更新',
        DEPRECATE: '资产下线',
        SHARE: '资产共享'
      }
      return map[type] || type || '未知'
    },
    getNodeColor(node) {
      const map = { SUBMIT: 'blue', REVIEW: 'orange', APPROVE: 'gold', END: 'green' }
      return map[node] || 'default'
    },
    getNodeLabel(node) {
      const map = { SUBMIT: '已提交', REVIEW: '审核中', APPROVE: '审批中', END: '已结束' }
      return map[node] || node || '未知'
    },
    getStatusBadge(status) {
      const map = {
        PENDING: 'processing',
        APPROVED: 'success',
        REJECTED: 'error',
        WITHDRAWN: 'default'
      }
      return map[status] || 'default'
    },
    getStatusLabel(status) {
      const map = {
        PENDING: '待审批',
        APPROVED: '已通过',
        REJECTED: '已驳回',
        WITHDRAWN: '已撤回'
      }
      return map[status] || status || '未知'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.asset-approval-view {
  padding: 0;
}

.stats-row {
  display: flex;
  gap: @space-md;
  margin-bottom: @space-lg;
}
.main-card {
  border-radius: @card-radius;
  box-shadow: @shadow-1;
}
.filter-label {
  font-size: 13px;
  color: @text-color-secondary;
  white-space: nowrap;
}
.result-count {
  font-size: 13px;
  color: @text-color-secondary;
}
</style>
