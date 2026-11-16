<!--
  画像指标管理视图组件
  功能：提供数据画像指标的增删改查管理，支持表级和列级指标配置、SQL模板管理等
-->
<template>
<!-- 画像指标管理主容器 -->
<div class="profile-metric-view"><div class="content-card">
    <!-- 卡片头部：标题 + 筛选 + 操作按钮 -->
    <div class="card-header">
      <span class="card-title">画像指标管理</span>
      <div class="header-actions">
        <!-- 指标类型筛选 -->
        <a-select
          v-model="filterType"
          placeholder="指标类型"
          style="width: 140px; margin-right: 12px"
          allowClear
          @change="handleFilterChange"
          >
          <a-select-option value="table">表级</a-select-option>
        <a-select-option value="column">列级</a-select-option>
    </a-select>
    <!-- 适用数据类型筛选 -->
    <a-select
      v-model="filterDataType"
      placeholder="适用数据类型"
      style="width: 160px; margin-right: 12px"
      allowClear
      @change="handleFilterChange"
      >
      <a-select-option value="NUMBER">数值型</a-select-option>
    <a-select-option value="VARCHAR">字符型</a-select-option>
  <a-select-option value="DATE">日期型</a-select-option>
<a-select-option value="ALL">全部类型</a-select-option>
</a-select>
<!-- 新增指标按钮 -->
<a-button type="primary" @click="showAddModal">
  <a-icon type="plus" />
  新增指标
</a-button>
</div>
</div>
<!-- 卡片主体：指标列表表格 -->
<div class="card-body">
  <a-spin :spinning="loading">
  <!-- 指标列表表格 -->
  <a-table
    :columns="columns"
    :data-source="tableData"
    :pagination="pagination"
    :row-key="record => record.id"
    size="middle"
    @change="handleTableChange"
    >
    <!-- 指标类型列：标签样式显示 -->
    <template slot="metricType" slot-scope="text">
      <a-tag :color="text === 'table' ? 'blue' : 'green'">
      {{ text === 'table' ? '表级' : '列级' }}
    </a-tag>
      </template>
      <!-- 结果类型列：标签样式显示 -->
      <template slot="resultType" slot-scope="text">
      <a-tag color="purple">{{ text }}</a-tag>
      </template>
      <!-- 状态列：开关切换 -->
      <template slot="status" slot-scope="text, record">
      <a-switch
      :checked="text === 1"
      size="small"
      @change="(val) => handleStatusChange(val, record)"
      />
      </template>
      <!-- 操作列：编辑 + 删除 -->
      <template slot="action" slot-scope="text, record">
      <a-button type="link" size="small" @click="handleEdit(record)">
      编辑
      </a-button>
      <a-popconfirm title="确定删除该指标吗？" @confirm="handleDelete(record)" ok-text="确定" cancel-text="取消">
      <a-button type="link" size="small" danger>
      删除
      </a-button>
      </a-popconfirm>
      </template>
      </a-table>
      </a-spin>
      </div>
    </div>

    <!-- 新增/编辑指标弹窗 -->
    <a-modal
      :title="modalTitle"
      :visible="modalVisible"
      :confirm-loading="saving"
      @ok="handleModalOk"
      @cancel="handleModalCancel"
      ok-text="确定"
      cancel-text="取消"
      width="720px"
      :mask-closable="false"
    >
      <a-form :form="modalForm" layout="vertical">
        <a-row :gutter="24">
          <a-col :span="12">
            <!-- 指标编码 -->
            <a-form-item label="指标编码" required>
              <a-input v-model="modalForm.metricCode" placeholder="请输入指标编码" :disabled="isEdit" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <!-- 指标名称 -->
            <a-form-item label="指标名称" required>
              <a-input v-model="modalForm.metricName" placeholder="请输入指标名称" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="24">
          <a-col :span="12">
            <!-- 指标类型 -->
            <a-form-item label="指标类型" required>
              <a-select v-model="modalForm.metricType" placeholder="请选择指标类型">
                <a-select-option value="table">表级</a-select-option>
                <a-select-option value="column">列级</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <!-- 适用数据类型 -->
            <a-form-item label="适用数据类型" required>
              <a-select v-model="modalForm.applyDataType" placeholder="请选择适用数据类型" mode="multiple">
                <a-select-option value="NUMBER">数值型 (NUMBER)</a-select-option>
                <a-select-option value="VARCHAR">字符型 (VARCHAR)</a-select-option>
                <a-select-option value="DATE">日期型 (DATE)</a-select-option>
                <a-select-option value="CLOB">大文本 (CLOB)</a-select-option>
                <a-select-option value="ALL">全部类型</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <!-- SQL模板 -->
        <a-form-item label="SQL模板" required>
          <a-textarea
            v-model="modalForm.sqlTemplate"
            :rows="6"
            placeholder="请输入SQL模板，可用占位符：{table} {column} {schema}"
            class="sql-textarea"
          />
          <div class="sql-tip">
            提示：使用 {table} 表示表名，{column} 表示列名，{schema} 表示schema
          </div>
        </a-form-item>
        <a-row :gutter="24">
          <a-col :span="12">
            <!-- 结果类型 -->
            <a-form-item label="结果类型" required>
              <a-select v-model="modalForm.resultType" placeholder="请选择结果类型">
                <a-select-option value="数值">数值</a-select-option>
                <a-select-option value="百分比">百分比</a-select-option>
                <a-select-option value="字符串">字符串</a-select-option>
                <a-select-option value="布尔值">布尔值</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <!-- 排序号 -->
            <a-form-item label="排序号">
              <a-input-number v-model="modalForm.sortOrder" :min="0" style="width: 100%" placeholder="数字越小越靠前" />
            </a-form-item>
          </a-col>
        </a-row>
        <!-- 描述 -->
        <a-form-item label="描述">
          <a-textarea v-model="modalForm.description" :rows="2" placeholder="请输入指标描述" />
        </a-form-item>
        <!-- 启用状态 -->
        <a-form-item label="启用状态">
          <a-switch v-model="modalForm.status" checked-children="启用" un-checked-children="禁用" :default-checked="true" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import profileMetricService from '../data/profileMetricService'

export default {
  // 组件名称
  name: 'ProfileMetricView',
  components: { },
  // 响应式数据
  data() {
    return {
      loading: false,       // 列表加载状态
      saving: false,        // 保存中状态
      filterType: null,     // 指标类型筛选值
      filterDataType: null, // 适用数据类型筛选值
      tableData: [],        // 表格数据列表
      pagination: {         // 分页参数
        current: 1,         // 当前页码
        pageSize: 10,       // 每页条数
        total: 0,           // 总条数
        showSizeChanger: true, // 显示每页条数切换
        showQuickJumper: true, // 显示快速跳转
        showTotal: total => `共 ${total} 条` // 显示总条数
      },
      columns: [            // 表格列配置
        { title: '指标编码', dataIndex: 'metricCode', key: 'metricCode', width: 140 },
        { title: '指标名称', dataIndex: 'metricName', key: 'metricName', width: 160 },
        { title: '类型', dataIndex: 'metricType', key: 'metricType', width: 80, scopedSlots: { customRender: 'metricType' } },
        { title: '适用数据类型', dataIndex: 'applyDataType', key: 'applyDataType', width: 160 },
        { title: '结果类型', dataIndex: 'resultType', key: 'resultType', width: 100, scopedSlots: { customRender: 'resultType' } },
        { title: '排序', dataIndex: 'sortOrder', key: 'sortOrder', width: 70 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 90, scopedSlots: { customRender: 'status' } },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 140, fixed: 'right' }
      ],
      modalVisible: false,  // 弹窗显示状态
      isEdit: false,        // 是否为编辑模式
      editId: null,         // 编辑的记录ID
      modalForm: {          // 弹窗表单数据
        metricCode: '',     // 指标编码
        metricName: '',     // 指标名称
        metricType: 'table', // 指标类型
        applyDataType: [],  // 适用数据类型
        sqlTemplate: '',    // SQL模板
        resultType: '数值', // 结果类型
        description: '',    // 描述
        sortOrder: 0,       // 排序号
        status: 1           // 状态：1启用 0禁用
      }
    }
  },
  // 计算属性
  computed: {
    /**
     * 弹窗标题
     * @returns {string} 弹窗标题文本
     */
    modalTitle() {
      return this.isEdit ? '编辑指标' : '新增指标'
    }
  },
  // 组件创建时生命周期钩子
  created() {
    // 加载指标列表
    this.loadList()
  },
  // keep-alive 激活时重新加载数据
  activated() {
    this.loadList()
  },
  // 方法集合
  methods: {
    /**
     * 加载指标列表数据
     * @returns {Promise<void>} 无返回值
     */
    async loadList() {
      this.loading = true
      try {
        const params = {
          metricType: this.filterType,
          dataType: this.filterDataType,
          pageNum: this.pagination.current,
          pageSize: this.pagination.pageSize
        }
        const res = await profileMetricService.getList(params)
        this.tableData = res.data || []
        this.pagination.total = res.total || this.tableData.length
      } catch (e) {
        this.$message.error('加载指标列表失败：' + (e.message || e))
        this.tableData = []
        this.pagination.total = 0
      } finally {
        this.loading = false
      }
    },

    /**
     * 筛选条件变更处理
     * @returns {void} 无返回值
     */
    handleFilterChange() {
      this.pagination.current = 1
      this.loadList()
    },

    /**
     * 表格分页变更处理
     * @param {Object} pag - 分页参数对象
     * @returns {void} 无返回值
     */
    handleTableChange(pag) {
      this.pagination.current = pag.current
      this.pagination.pageSize = pag.pageSize
      this.loadList()
    },

    /**
     * 显示新增指标弹窗
     * @returns {void} 无返回值
     */
    showAddModal() {
      this.isEdit = false
      this.editId = null
      this.modalForm = {
        metricCode: '',
        metricName: '',
        metricType: 'table',
        applyDataType: [],
        sqlTemplate: '',
        resultType: '数值',
        description: '',
        sortOrder: 0,
        status: 1
      }
      this.modalVisible = true
    },

    /**
     * 编辑指标处理
     * @param {Object} record - 指标记录对象
     * @returns {void} 无返回值
     */
    handleEdit(record) {
      this.isEdit = true
      this.editId = record.id
      this.modalForm = {
        metricCode: record.metricCode,
        metricName: record.metricName,
        metricType: record.metricType,
        applyDataType: record.applyDataType ? record.applyDataType.split(',') : [],
        sqlTemplate: record.sqlTemplate || '',
        resultType: record.resultType,
        description: record.description || '',
        sortOrder: record.sortOrder || 0,
        status: record.status
      }
      this.modalVisible = true
    },

    /**
     * 弹窗确认按钮处理
     * @returns {Promise<void>} 无返回值
     */
    async handleModalOk() {
      if (!this.modalForm.metricCode || !this.modalForm.metricName || !this.modalForm.sqlTemplate) {
        this.$message.warning('请填写必填项')
        return
      }
      this.saving = true
      try {
        const data = {
          ...this.modalForm,
          applyDataType: this.modalForm.applyDataType.join(',')
        }
        if (this.isEdit) {
          await profileMetricService.update(this.editId, data)
          this.$message.success('修改成功')
        } else {
          await profileMetricService.create(data)
          this.$message.success('新增成功')
        }
        this.modalVisible = false
        this.loadList()
      } catch (e) {
        this.$message.error('保存失败：' + (e.message || e))
      } finally {
        this.saving = false
      }
    },

    /**
     * 弹窗取消按钮处理
     * @returns {void} 无返回值
     */
    handleModalCancel() {
      this.modalVisible = false
    },

    /**
     * 删除指标处理
     * @param {Object} record - 指标记录对象
     * @returns {Promise<void>} 无返回值
     */
    async handleDelete(record) {
      try {
        await profileMetricService.delete(record.id)
        this.$message.success('删除成功')
      } catch (e) {
        this.$message.error('删除失败：' + (e.message || e))
      }
      this.loadList()
    },

    /**
     * 状态开关变更处理
     * @param {boolean} checked - 开关是否选中
     * @param {Object} record - 指标记录对象
     * @returns {Promise<void>} 无返回值
     */
    async handleStatusChange(checked, record) {
      const newStatus = checked ? 1 : 0
      try {
        await profileMetricService.updateStatus(record.id, newStatus)
        this.$message.success(checked ? '已启用' : '已禁用')
      } catch (e) {
        this.$message.error('状态更新失败：' + (e.message || e))
      }
    }
  }
}
</script>

<style lang="less">
@import '../styles/variables.less';

.profile-metric-view {
  height: 100%;
  background: @bg-color-page;
  padding: @space-lg;
}

.content-card {
  background: @bg-color;
  border-radius: @card-radius;
  box-shadow: @shadow-sm;
  height: 100%;
  display: flex;
  flex-direction: column;
  border: 1px solid @border-color;
}

.card-header {
  padding: 14px 20px;
  border-bottom: 1px solid @border-color-split;
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;

  .card-title {
    font-size: @font-size-h2;
    font-weight: @font-weight-semibold;
    color: @text-color;
    padding-left: @space-sm;
    border-left: 3px solid @brand-primary;
    letter-spacing: @letter-spacing-h2;
  }

  .header-actions {
    display: flex;
    align-items: center;
  }
}

.card-body {
  flex: 1;
  padding: @space-lg 20px;
  overflow: hidden;
}

.sql-textarea {
  font-family: @font-family-data;
  font-size: @font-size-sm;
}

.sql-tip {
  font-size: @font-size-sm;
  color: @text-color-muted;
  margin-top: @space-xs;
}

::v-deep .ant-table {
  font-size: @font-size-body;
}
</style>
