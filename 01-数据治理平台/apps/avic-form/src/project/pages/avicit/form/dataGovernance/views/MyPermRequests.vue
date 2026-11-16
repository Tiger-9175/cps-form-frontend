<!--
  我的申请记录页面组件
  功能：查看用户已提交的权限申请状态和审批结果
  V3.4.0 新增
-->
<template>
<div class="my-perm-page">
  <!-- 页面标题栏 -->
  <div class="page-section-header">
    <h3 class="page-title">
      <span class="title-bar"></span>
      我的申请
    </h3>
  </div>
  <!-- 页面标题 -->
  <a-card :bordered="false" title="我的权限申请">
    <div slot="extra">
      <a-button type="primary" size="small" @click="goToApply">新建申请</a-button>
    </div>
    <!-- 筛选栏 -->
    <a-form layout="inline" style="margin-bottom:16px">
      <a-form-item label="状态筛选">
        <a-select v-model="filterStatus" style="width:140px" allowClear placeholder="全部" @change="handleFilter">
          <a-select-option value="PENDING">待审批</a-select-option>
        <a-select-option value="APPROVED">已批准</a-select-option>
      <a-select-option value="REJECTED">已拒绝</a-select-option>
  </a-select>
</a-form-item>
<a-form-item>
  <a-input-search v-model="searchApplicant" placeholder="申请人" style="width:180px" @search="loadRequests" enterButton />
</a-form-item>
</a-form>
<!-- 申请人输入 -->
<a-form layout="inline" style="margin-bottom:16px">
  <a-form-item label="申请人">
    <a-input v-model="applicant" placeholder="请输入您的用户标识" style="width:200px" />
  </a-form-item>
  <a-form-item>
    <a-button type="primary" @click="loadRequests">查询</a-button>
  </a-form-item>
</a-form>
<!-- 表格 -->
<a-table
  :columns="columns"
  :dataSource="dataSource"
  :loading="loading"
  :pagination="true"
  row-key="id"
  size="middle"
  >
  <template slot="status" slot-scope="text">
    <a-tag :color="statusColor(text)">{{ statusLabel(text) }}</a-tag>
      </template>
      <template slot="objectInfo" slot-scope="text, record">
      <span v-if="record.objectType === 'TABLE'">📋 表：{{ record.tableName }}</span>
      <span v-else>📁 域：ID={{ record.domainId }}</span>
      </template>
      <template slot="expireTime" slot-scope="text">
      <span v-if="text">{{ text }}</span>
      <span v-else style="color:#999">永久有效</span>
      </template>
      </a-table>
      </a-card>
    </div>

</template>

<script>
import { getMyRequests } from '../data/permService'

export default {
  name: 'MyPermRequests',
  components: { },
  data() {
    return {
      applicant: '',
      filterStatus: undefined,
      searchApplicant: '',
      loading: false,
      dataSource: [],
      columns: [
        { title: '申请编号', dataIndex: 'id', width: 100 },
        { title: '申请对象', dataIndex: 'objectInfo', scopedSlots: { customRender: 'objectInfo' } },
        { title: '申请等级', dataIndex: 'requestLevel', width: 120 },
        { title: '申请理由', dataIndex: 'reason', ellipsis: true },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '审批人', dataIndex: 'reviewer', width: 100 },
        { title: '审批意见', dataIndex: 'reviewComment', ellipsis: true, width: 150 },
        { title: '有效期', dataIndex: 'expireTime', width: 120, scopedSlots: { customRender: 'expireTime' } },
        { title: '提交时间', dataIndex: 'createTime', width: 160 }
      ]
    }
  },
  mounted() {
  },
  methods: {
    async loadRequests() {
      if (!this.applicant || !this.applicant.trim()) {
        this.$message.warning('请输入申请人')
        return
      }
      this.loading = true
      try {
        const res = await getMyRequests(this.applicant.trim())
        this.dataSource = Array.isArray(res) ? res : (res.data || [])
        this.applyFilter()
      } catch (e) {
        this.$message.error('查询失败：' + (e.message || '未知错误'))
        this.dataSource = []
      } finally {
        this.loading = false
      }
    },
    applyFilter() {
      if (this.filterStatus) {
        this.dataSource = this.dataSource.filter(r => r.status === this.filterStatus)
      }
    },
    handleFilter() {
      this.loadRequests()
    },
    statusColor(status) {
      const map = { PENDING: 'orange', APPROVED: 'green', REJECTED: 'red' }
      return map[status] || 'default'
    },
    statusLabel(status) {
      const map = { PENDING: '待审批', APPROVED: '已批准', REJECTED: '已拒绝' }
      return map[status] || status
    },
    goToApply() {
      this.$emit('navigate', { path: 'perm-apply' })
    }
  }
}
</script>

<style>
.my-perm-page {
  .ant-card {
    border-radius: 8px;
  }
}
</style>
