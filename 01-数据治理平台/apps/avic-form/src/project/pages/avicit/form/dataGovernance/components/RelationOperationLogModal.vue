<template>
  <a-modal
    :visible="visible"
    title="操作日志"
    @cancel="$emit('close')"
    width="960px"
    destroyOnClose
  >
    <div style="margin-bottom: 16px;">
      <a-space>
        <a-select
          v-model="filter.operationType"
          style="width: 160px;"
          placeholder="操作类型"
          allow-clear
          @change="loadOperationLogs"
        >
          <a-select-option value="ADD">新增</a-select-option>
          <a-select-option value="UPDATE">编辑</a-select-option>
          <a-select-option value="DELETE">删除</a-select-option>
          <a-select-option value="RESTORE">恢复</a-select-option>
          <a-select-option value="BATCH_ADD">批量新增</a-select-option>
          <a-select-option value="BATCH_DELETE">批量删除</a-select-option>
          <a-select-option value="BATCH_RESTORE">批量恢复</a-select-option>
          <a-select-option value="BATCH_APPROVE">批量审批</a-select-option>
          <a-select-option value="BATCH_REJECT">批量拒绝</a-select-option>
          <a-select-option value="CONFIRM_REVIEW_APPROVE">审核通过</a-select-option>
          <a-select-option value="CONFIRM_REVIEW_REJECT">审核拒绝</a-select-option>
          <a-select-option value="IMPORT_FK">导入外键</a-select-option>
        </a-select>
        <a-input-search
          v-model="filter.childTable"
          style="width: 200px;"
          placeholder="搜索子表名"
          allow-clear
          @search="loadOperationLogs"
        />
        <a-button @click="loadOperationLogs">
          <a-icon type="reload" />刷新
        </a-button>
      </a-space>
    </div>
    <vxe-table
      :data="operationLogs"
      border
      stripe
      height="450"
      :scroll-y="{ enabled: true, gt: 50 }"
    >
      <vxe-column field="operationType" title="操作类型" width="120">
        <template v-slot="{ row }">
          <a-tag :color="getOperationTypeColor(row.operationType)">
            {{ getOperationTypeText(row.operationType) }}
          </a-tag>
        </template>
      </vxe-column>
      <vxe-column field="childTable" title="子表" width="130"></vxe-column>
      <vxe-column field="childColumn" title="子表字段" width="110"></vxe-column>
      <vxe-column field="parentTable" title="主表" width="130"></vxe-column>
      <vxe-column field="parentColumn" title="主表字段" width="110"></vxe-column>
      <vxe-column field="description" title="描述" min-width="150"></vxe-column>
      <vxe-column field="operator" title="操作人" width="100"></vxe-column>
      <vxe-column field="createTime" title="操作时间" width="160"></vxe-column>
    </vxe-table>
    <div style="margin-top: 12px; text-align: right;">
      <a-pagination
        v-model="pageNum"
        :total="operationLogsTotal"
        :page-size="pageSize"
        :page-size-options="['10', '20', '50']"
        show-size-changer
        :show-total="total => `共 ${total} 条`"
        @change="loadOperationLogs"
        @showSizeChange="handlePageSizeChange"
      />
    </div>
  </a-modal>
</template>

<script>
import relationService from '../data/relationService'

/** 操作类型颜色映射（模块级常量，避免每次渲染创建新对象） */
const OP_TYPE_COLOR = {
  ADD: 'green', UPDATE: 'blue', DELETE: 'red', RESTORE: 'cyan',
  BATCH_ADD: 'green', BATCH_DELETE: 'red', BATCH_RESTORE: 'cyan',
  BATCH_APPROVE: 'blue', BATCH_REJECT: 'orange',
  CONFIRM_REVIEW_APPROVE: 'blue', CONFIRM_REVIEW_REJECT: 'orange',
  IMPORT_FK: 'purple'
}

/** 操作类型文本映射（模块级常量） */
const OP_TYPE_TEXT = {
  ADD: '新增', UPDATE: '编辑', DELETE: '删除', RESTORE: '恢复',
  BATCH_ADD: '批量新增', BATCH_DELETE: '批量删除', BATCH_RESTORE: '批量恢复',
  BATCH_APPROVE: '批量审批', BATCH_REJECT: '批量拒绝',
  CONFIRM_REVIEW_APPROVE: '审核通过', CONFIRM_REVIEW_REJECT: '审核拒绝',
  IMPORT_FK: '导入外键'
}

export default {
  name: 'RelationOperationLogModal',
  props: {
    visible: {
      type: Boolean,
      default: false
    }
  },
  emits: ['close'],
  data() {
    return {
      operationLogs: [],
      operationLogsLoading: false,
      pageNum: 1,
      pageSize: 20,
      operationLogsTotal: 0,
      filter: {
        operationType: '',
        childTable: ''
      }
    }
  },
  watch: {
    visible(val) {
      if (val) {
        this.pageNum = 1
        this.loadOperationLogs()
      }
    }
  },
  methods: {
    async loadOperationLogs() {
      this.operationLogsLoading = true
      try {
        const result = await relationService.getOperationLogs({
          operationType: this.filter.operationType || '',
          childTable: this.filter.childTable || '',
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        this.operationLogs = result.data
        this.operationLogsTotal = result.total
      } catch {
        this.$message.error('加载操作日志失败')
      } finally {
        this.operationLogsLoading = false
      }
    },
    // ant-design-vue 1.x showSizeChange 回调签名为 (current, size)
    handlePageSizeChange(current, size) {
      this.pageSize = size
      this.pageNum = 1
      this.loadOperationLogs()
    },
    // 以下两个方法与父组件保持一致的展示逻辑（也可下沉到公共 util）
    getOperationTypeColor(type) {
      return OP_TYPE_COLOR[type] || 'default'
    },
    getOperationTypeText(type) {
      return OP_TYPE_TEXT[type] || type
    }
  }
}
</script>
