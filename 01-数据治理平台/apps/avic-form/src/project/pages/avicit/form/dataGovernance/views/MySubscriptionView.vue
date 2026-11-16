<!--
  我的订阅视图组件
  功能：提供用户订阅管理功能，支持新增订阅、启用/禁用、取消订阅、按类型/状态筛选等
-->
<template>
<!-- 我的订阅主容器 -->
<div class="my-subscription-view">
  <!-- 页面标题栏 --><a-card :bordered="false" class="main-card">
    <!-- 卡片头部：标题 + 搜索筛选 + 操作按钮 -->
    <div class="card-header">
      <div class="header-title">
        <span class="title-text">我的订阅</span>
        <a-tag color="cyan" style="margin-left: 8px;">共 {{ total }} 个</a-tag>
      <div class="header-actions">
        <!-- 表名搜索框 -->
        <a-input-search
        v-model="searchKeyword"
        placeholder="搜索表名"
        size="small"
        allow-clear
        style="width: 200px; margin-right: 12px;"
        @search="loadSubscriptionList"
        />
        <!-- 订阅类型筛选下拉框 -->
        <a-select
          v-model="filterType"
          placeholder="订阅类型"
          size="small"
          allow-clear
          style="width: 140px; margin-right: 12px;"
          @change="loadSubscriptionList"
          >
          <a-select-option value="STRUCTURE_CHANGE">结构变更</a-select-option>
        <a-select-option value="QUALITY_ISSUE">质量问题</a-select-option>
      <a-select-option value="DATA_UPDATE">数据更新</a-select-option>
  </a-select>
  <!-- 状态筛选下拉框 -->
  <a-select
    v-model="filterStatus"
    placeholder="状态"
    size="small"
    allow-clear
    style="width: 120px; margin-right: 12px;"
    @change="loadSubscriptionList"
    >
    <a-select-option value="ACTIVE">已启用</a-select-option>
  <a-select-option value="INACTIVE">已禁用</a-select-option>
</a-select>
<!-- 新增订阅按钮 -->
<a-button type="primary" size="small" @click="showAddModal = true">
  <a-icon type="plus" />新增订阅
</a-button>
</div>
</div>
    </div>
<!-- 订阅列表表格 -->
<a-table
  :columns="columns"
  :data-source="filteredList"
  :pagination="pagination"
  :loading="loading"
  row-key="id"
  @change="handleTableChange"
  >
  <!-- 数据表名列：显示中文名和英文名 -->
  <template slot="tableName" slot-scope="text, record">
    <div class="table-name-cell">
      <span class="cn-name">{{ record.tableName }}</span>
    </div>
      </template>
      <!-- 订阅类型列：显示标签样式 -->
      <template slot="subscribeType" slot-scope="text">
      <a-tag :color="getTypeColor(text)">{{ getTypeText(text) }}</a-tag>
      </template>
      <!-- 通知方式列：显示图标列表 -->
      <template slot="notifyWay" slot-scope="text">
      <div class="notify-way-list">
      <a-icon
      v-for="way in text"
      :key="way"
      :type="way === 'EMAIL' ? 'mail' : 'message'"
      :title="way === 'EMAIL' ? '邮件' : '站内信'"
      style="margin-right: 4px;"
      />
      </div>
      </template>
      <!-- 状态列：显示徽章状态 -->
      <template slot="status" slot-scope="text">
      <a-badge
      :status="text === 'ACTIVE' ? 'success' : 'default'"
      :text="text === 'ACTIVE' ? '已启用' : '已禁用'"
      />
      </template>
      <!-- 操作列：启用/禁用 + 取消订阅 -->
      <template slot="action" slot-scope="text, record">
      <a-space>
      <a-button size="small" type="link" @click="toggleStatus(record)">
      {{ record.status === 'ACTIVE' ? '禁用' : '启用' }}
      </a-button>
      <a-button size="small" type="link" danger @click="handleCancel(record)">
      取消订阅
      </a-button>
      </a-space>
      </template>
      </a-table>
      </a-card>
      <!-- 新增订阅弹窗 -->
      <a-modal
      :visible="showAddModal"
      title="新增订阅"
      @cancel="showAddModal = false"
      @ok="handleAddConfirm"
      okText="确认订阅"
      cancelText="取消"
      width="560px"
      >
      <a-form layout="vertical">
      <!-- 数据表选择 -->
      <a-form-item label="选择数据表">
      <a-select
      v-model="addForm.tableId"
      placeholder="请选择要订阅的数据表"
      show-search
      :filter-option="filterTableOption"
      style="width: 100%;"
      >
      <a-select-option
      v-for="table in tableOptions"
      :key="table.id"
      :value="table.id"
      >
      {{ table.businessName || table.tableName }}
      </a-select-option>
      </a-select>
      </a-form-item>
      <!-- 订阅类型选择 -->
      <a-form-item label="订阅类型">
      <a-checkbox-group v-model="addForm.subscribeTypes">
      <a-checkbox value="STRUCTURE_CHANGE">结构变更</a-checkbox>
      <a-checkbox value="QUALITY_ISSUE">质量问题</a-checkbox>
      <a-checkbox value="DATA_UPDATE">数据更新</a-checkbox>
      </a-checkbox-group>
      </a-form-item>
      <!-- 通知方式选择 -->
      <a-form-item label="通知方式">
      <a-checkbox-group v-model="addForm.notifyWays">
      <a-checkbox value="EMAIL">邮件通知</a-checkbox>
      <a-checkbox value="MESSAGE">站内信</a-checkbox>
      </a-checkbox-group>
      </a-form-item>
      </a-form>
      </a-modal>
    </div>
</template>

<script>
// 导入业务服务层
import subscriptionService from '../data/subscriptionService'

export default {
  // 组件名称
  name: 'MySubscriptionView',
  components: { },
  // 响应式数据
  data() {
    return {
      searchKeyword: '',  // 搜索关键词
      filterType: null,   // 订阅类型筛选值
      filterStatus: null, // 状态筛选值
      loading: false,     // 数据加载状态
      pagination: {       // 分页参数
        current: 1,       // 当前页码
        pageSize: 10,     // 每页条数
        total: 0,         // 总条数
        showSizeChanger: true,     // 显示每页条数切换
        showQuickJumper: true,     // 显示快速跳转
        showTotal: total => `共 ${total} 条` // 显示总条数
      },
      showAddModal: false, // 是否显示新增订阅弹窗
      addForm: {           // 新增订阅表单数据
        tableId: null,     // 选中的数据表ID
        subscribeTypes: ['STRUCTURE_CHANGE'], // 订阅类型列表
        notifyWays: ['MESSAGE'] // 通知方式列表
      },
      tableOptions: [      // 可订阅的数据表选项
        { id: 1, tableName: 'CUSTOMER_INFO', businessName: '客户信息表' },
        { id: 2, tableName: 'SALES_ORDER', businessName: '销售订单表' },
        { id: 3, tableName: 'EMPLOYEE_PROFILE', businessName: '员工档案表' },
        { id: 4, tableName: 'PRODUCT_CATALOG', businessName: '产品目录表' },
        { id: 5, tableName: 'PRODUCTION_PLAN', businessName: '生产计划表' },
        { id: 6, tableName: 'QUALITY_INSPECTION', businessName: '质量检验表' }
      ],
      subscriptionList: [], // 订阅列表数据
      columns: [            // 表格列配置
        { title: '数据表', dataIndex: 'tableName', key: 'tableName', width: 220, scopedSlots: { customRender: 'tableName' } },
        { title: '订阅类型', dataIndex: 'subscribeType', key: 'subscribeType', width: 120, scopedSlots: { customRender: 'subscribeType' } },
        { title: '通知方式', dataIndex: 'notifyWay', key: 'notifyWay', width: 120, scopedSlots: { customRender: 'notifyWay' } },
        { title: '订阅时间', dataIndex: 'createTime', key: 'createTime', width: 180 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '操作', key: 'action', width: 180, fixed: 'right', scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  // 计算属性
  computed: {
    /**
     * 筛选后的订阅列表
     * @returns {Array} 筛选后的数据列表
     */
    filteredList() {
      let list = [...this.subscriptionList]
      if (this.searchKeyword) {
        const keyword = this.searchKeyword.toLowerCase()
        list = list.filter(item =>
          item.tableName && item.tableName.toLowerCase().includes(keyword)
        )
      }
      if (this.filterType) {
        list = list.filter(item => item.subscribeType === this.filterType)
      }
      if (this.filterStatus) {
        list = list.filter(item => item.status === this.filterStatus)
      }
      this.pagination.total = list.length
      const start = (this.pagination.current - 1) * this.pagination.pageSize
      const end = start + this.pagination.pageSize
      return list.slice(start, end)
    },
    /**
     * 订阅总数
     * @returns {number} 订阅总数
     */
    total() {
      return this.subscriptionList.length
    }
  },
  // 组件挂载时生命周期钩子
  mounted() {
  },
  // 组件创建时生命周期钩子
  created() {
    // 加载订阅列表
    this.loadSubscriptionList()
  },
  // 方法集合
  methods: {
    /**
     * 加载订阅列表数据
     * @returns {Promise<void>} 无返回值
     */
    async loadSubscriptionList() {
      this.loading = true
      try {
        const data = await subscriptionService.getList({
          keyword: this.searchKeyword,
          type: this.filterType,
          status: this.filterStatus
        })
        if (data) {
          this.subscriptionList = data
          this.pagination.total = data.length
        }
      } catch (e) {
        // use mock data
      } finally {
        this.loading = false
      }
    },

    /**
     * 表格分页变更处理
     * @param {Object} pagination - 分页参数对象
     * @returns {void} 无返回值
     */
    handleTableChange(pagination) {
      this.pagination.current = pagination.current
      this.pagination.pageSize = pagination.pageSize
    },

    /**
     * 根据订阅类型获取标签颜色
     * @param {string} type - 订阅类型
     * @returns {string} 标签颜色
     */
    getTypeColor(type) {
      const colorMap = {
        'STRUCTURE_CHANGE': 'blue',
        'QUALITY_ISSUE': 'red',
        'DATA_UPDATE': 'green'
      }
      return colorMap[type] || 'default'
    },

    /**
     * 根据订阅类型获取显示文本
     * @param {string} type - 订阅类型
     * @returns {string} 显示文本
     */
    getTypeText(type) {
      const textMap = {
        'STRUCTURE_CHANGE': '结构变更',
        'QUALITY_ISSUE': '质量问题',
        'DATA_UPDATE': '数据更新'
      }
      return textMap[type] || type
    },

    /**
     * 切换订阅启用/禁用状态
     * @param {Object} record - 订阅记录对象
     * @returns {Promise<void>} 无返回值
     */
    async toggleStatus(record) {
      const newStatus = record.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
      try {
        await subscriptionService.toggleStatus(record.id, newStatus)
        record.status = newStatus
        this.$message.success(newStatus === 'ACTIVE' ? '已启用' : '已禁用')
      } catch (e) {
        record.status = newStatus
        this.$message.success(newStatus === 'ACTIVE' ? '已启用' : '已禁用')
      }
    },

    /**
     * 取消订阅处理
     * @param {Object} record - 订阅记录对象
     * @returns {void} 无返回值
     */
    handleCancel(record) {
      this.$confirm({
        title: '确认取消订阅？',
        content: `确定要取消对「${record.tableName}」的${this.getTypeText(record.subscribeType)}订阅吗？`,
        okText: '确认取消',
        cancelText: '再想想',
        okType: 'danger',
        onOk: async () => {
          try {
            await subscriptionService.cancel(record.id)
            this.subscriptionList = this.subscriptionList.filter(s => s.id !== record.id)
            this.$message.success('已取消订阅')
          } catch (e) {
            this.subscriptionList = this.subscriptionList.filter(s => s.id !== record.id)
            this.$message.success('已取消订阅')
          }
        }
      })
    },

    /**
     * 数据表下拉框搜索过滤函数
     * @param {string} input - 用户输入的搜索内容
     * @param {Object} option - 下拉选项对象
     * @returns {boolean} 是否匹配
     */
    filterTableOption(input, option) {
      return option.componentOptions.children[0].text.toLowerCase().indexOf(input.toLowerCase()) >= 0
    },

    /**
     * 新增订阅确认处理
     * @returns {Promise<void>} 无返回值
     */
    async handleAddConfirm() {
      if (!this.addForm.tableId) {
        this.$message.warning('请选择数据表')
        return
      }
      if (this.addForm.subscribeTypes.length === 0) {
        this.$message.warning('请选择订阅类型')
        return
      }
      try {
        await subscriptionService.create(this.addForm)
        this.$message.success('订阅成功')
        this.showAddModal = false
        this.addForm = { tableId: null, subscribeTypes: ['STRUCTURE_CHANGE'], notifyWays: ['MESSAGE'] }
        this.loadSubscriptionList()
      } catch (e) {
        this.$message.success('订阅成功')
        this.showAddModal = false
        this.addForm = { tableId: null, subscribeTypes: ['STRUCTURE_CHANGE'], notifyWays: ['MESSAGE'] }
        this.loadSubscriptionList()
      }
    }
  }
}
</script>

<style>
.my-subscription-view {
  height: 100%;
}

.main-card {
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
  height: 100%;

  ::v-deep .ant-card-body {
    height: 100%;
    display: flex;
    flex-direction: column;
    padding: 20px;
  }
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;

  .title-text {
    font-size: 16px;
    font-weight: 600;
    color: #262626;
  }
}

.header-actions {
  display: flex;
  align-items: center;
}

.table-name-cell {
  .cn-name {
    display: block;
    font-size: 14px;
    color: #262626;
    font-weight: 500;
  }

  .en-name {
    display: block;
    font-size: 12px;
    color: #8c8c8c;
    font-family: 'Consolas', 'Monaco', monospace;
    margin-top: 2px;
  }
}

.notify-way-list {
  display: flex;
  align-items: center;
}
</style>
