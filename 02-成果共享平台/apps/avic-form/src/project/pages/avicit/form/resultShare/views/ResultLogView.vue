<!--
  ResultLogView —— 管理端：操作日志（P1-06）
  支持按操作人 / 操作类型 / 目标类型 过滤 + 分页
-->
<template>
  <div class="page-wrap">
    <div class="page-card">
      <div class="section-title">
        <span class="section-bar"></span>
        <span>操作日志</span>
      </div>

      <div class="filter-bar mb-md">
        <div class="filter-item">
          <span class="filter-label">操作人</span>
          <a-input
            v-model="query.operator"
            placeholder="输入操作人"
            allow-clear
            style="width: 180px"
            @pressEnter="onFilterChange(query)"
          />
        </div>
        <div class="filter-item">
          <span class="filter-label">操作类型</span>
          <a-select
            v-model="query.action"
            :options="actionOptions"
            placeholder="全部"
            allow-clear
            style="width: 160px"
            @change="onFilterChange(query)"
          />
        </div>
        <div class="filter-actions">
          <a-button type="primary" @click="onFilterChange(query)">
            <a-icon type="search" /> 查询
          </a-button>
          <a-button @click="onReset">重置</a-button>
        </div>
      </div>

      <a-alert v-if="errorMsg" type="error" show-icon :message="errorMsg" class="mb-md">
        <a-button slot="action" size="small" type="link" @click="loadData">重试</a-button>
      </a-alert>

      <a-spin :spinning="loading">
        <a-table
          :columns="columns"
          :data-source="rows"
          :pagination="false"
          size="small"
          row-key="id"
        >
          <template slot="action" slot-scope="text">
            <a-tag>{{ actionLabel(text) }}</a-tag>
          </template>
          <template slot="targetType" slot-scope="text">
            {{ targetLabel(text) }}
          </template>
        </a-table>

        <a-empty v-if="!loading && !rows.length" description="暂无操作日志" />
      </a-spin>

      <div class="pager-bar" style="margin-top: 12px">
        <a-pagination
          :current="pageNum"
          :page-size="pageSize"
          :total="total"
          :page-size-options="['10', '20', '50', '100']"
          :show-size-changer="true"
          :show-total="(t) => `共 ${t} 条`"
          @change="onPageChange"
          @showSizeChange="onSizeChange"
        />
      </div>
    </div>
  </div>
</template>

<script>
import resultRecordService from '../data/resultRecordService'

export default {
  name: 'ResultLogView',
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      query: { operator: '', action: '' },
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 20,
      loading: false,
      errorMsg: ''
    }
  },
  computed: {
    actionOptions() {
      return [
        { value: 'CREATE', label: '新增' },
        { value: 'UPDATE', label: '编辑' },
        { value: 'DELETE', label: '删除' },
        { value: 'RESTORE', label: '恢复' },
        { value: 'UPLOAD', label: '上传附件' },
        { value: 'DOWNLOAD', label: '下载附件' }
      ]
    },
    columns() {
      return [
        { title: '操作人', dataIndex: 'operator', width: 120 },
        { title: '操作', dataIndex: 'action', width: 140, scopedSlots: { customRender: 'action' } },
        { title: '目标类型', dataIndex: 'targetType', width: 130, scopedSlots: { customRender: 'targetType' } },
        { title: '目标ID', dataIndex: 'targetId', width: 120 },
        { title: '目标名称', dataIndex: 'targetName', width: 220 },
        { title: '操作时间', dataIndex: 'createTime', width: 180 },
        { title: '备注', dataIndex: 'remark' }
      ]
    }
  },
  created() {
    this.loadData()
  },
  methods: {
    actionLabel(a) {
      const map = {
        CREATE: '新增', UPDATE: '编辑', DELETE: '删除', RESTORE: '恢复',
        UPLOAD: '上传附件', DOWNLOAD: '下载附件', STATUS: '启停'
      }
      return map[a] || a || '-'
    },
    targetLabel(t) {
      const map = {
        CATEGORY: '成果种类', FIELD_DEF: '字段定义', RECORD: '成果', ATTACHMENT: '附件', DICT: '字典'
      }
      return map[t] || t || '-'
    },
    onFilterChange(q) {
      this.query = q || { operator: '', action: '' }
      this.pageNum = 1
      this.loadData()
    },
    onReset() {
      this.query = { operator: '', action: '' }
      this.pageNum = 1
      this.loadData()
    },
    onPageChange(pageNum, pageSize) {
      this.pageNum = pageNum
      this.pageSize = pageSize
      this.loadData()
    },
    onSizeChange(current, size) {
      this.pageNum = 1
      this.pageSize = size
      this.loadData()
    },
    async loadData() {
      this.loading = true
      this.errorMsg = ''
      try {
        const res = await resultRecordService.operationLogs({
          operator: this.query.operator || null,
          action: this.query.action || null,
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        this.rows = res.rows
        this.total = res.total
      } catch (e) {
        this.rows = []
        this.total = 0
        this.errorMsg = '操作日志加载失败（P1-06，后端接口可能尚未就绪）'
      } finally {
        this.loading = false
      }
    },
    reload() {
      this.loadData()
    }
  }
}
</script>
