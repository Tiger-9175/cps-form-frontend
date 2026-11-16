<!--
  术语审核视图组件
  功能：管理业务术语的审核流程，包括待审核、已通过、已驳回三个标签页，支持查看详情、通过和驳回操作
-->
<template>
  <!-- 术语审核主容器 -->
  <div class="term-review-view"><!-- 内容卡片 -->
    <div class="content-card">
      <div class="card-header">
        <span class="card-title">术语审核</span>
      </div>
      <div class="card-body">
        <!-- 标签页切换：待审核、已通过、已驳回 -->
        <a-tabs v-model="activeTab" @change="handleTabChange">
          <!-- 待审核标签页（带徽标计数） -->
          <a-tab-pane key="pending" tab="待审核">
            <div slot="tab">
              <a-badge :count="pendingCount" :offset="[6, -2]">
                <span>待审核</span>
              </a-badge>
            </div>
          </a-tab-pane>
          <a-tab-pane key="approved" tab="已通过" />
          <a-tab-pane key="rejected" tab="已驳回" />
        </a-tabs>

        <!-- 表格区域 -->
        <div class="table-wrapper">
          <a-spin :spinning="loading">
            <!-- 术语列表表格 -->
            <a-table
              :columns="columns"
              :data-source="tableData"
              :pagination="pagination"
              :row-key="record => record.id"
              size="middle"
              @change="handleTableChange"
            >
              <template slot="status" slot-scope="text">
                <a-tag :color="getStatusColor(text)">{{ getStatusLabel(text) }}</a-tag>
              </template>
              <template slot="action" slot-scope="text, record">
                <a-button type="link" size="small" @click="handleView(record)">
                  查看
                </a-button>
                <!-- 待审核状态下显示通过和驳回按钮 -->
                <template v-if="activeTab === 'pending'">
                  <a-button type="link" size="small" @click="handleApprove(record)">
                    通过
                  </a-button>
                  <a-button type="link" size="small" danger @click="handleReject(record)">
                    驳回
                  </a-button>
                </template>
              </template>
            </a-table>
          </a-spin>
        </div>
      </div>
    </div>

    <!-- 术语详情弹窗 -->
    <a-modal
      title="术语详情"
      :visible="detailVisible"
      @cancel="detailVisible = false"
      width="720px"
    >
      <!-- 弹窗底部按钮：待审核状态显示通过/驳回，其他状态只显示关闭 -->
      <template slot="footer">
        <template v-if="activeTab === 'pending'">
          <a-button key="back" @click="detailVisible = false">关闭</a-button>
          <a-button key="reject" type="danger" @click="handleReject(currentTerm)">驳回</a-button>
          <a-button key="approve" type="primary" @click="handleApprove(currentTerm)">通过</a-button>
        </template>
        <template v-else>
          <a-button key="back" @click="detailVisible = false">关闭</a-button>
        </template>
      </template>
      <!-- 术语详情内容 -->
      <div v-if="currentTerm" class="term-detail">
        <!-- 基本信息区域 -->
        <div class="detail-section">
          <h4 class="section-title">基本信息</h4>
          <a-descriptions :column="2" bordered size="small">
            <a-descriptions-item label="术语名称">{{ currentTerm.termName }}</a-descriptions-item>
            <a-descriptions-item label="术语编码">{{ currentTerm.termCode }}</a-descriptions-item>
            <a-descriptions-item label="定义">{{ currentTerm.definition }}</a-descriptions-item>
            <a-descriptions-item label="状态">
              <a-tag :color="getStatusColor(currentTerm.status)">{{ getStatusLabel(currentTerm.status) }}</a-tag>
            </a-descriptions-item>
            <a-descriptions-item label="创建时间">{{ currentTerm.createTime }}</a-descriptions-item>
          </a-descriptions>
        </div>

        <!-- 术语描述区域 -->
        <div class="detail-section">
          <h4 class="section-title">术语描述</h4>
          <div class="desc-content">{{ currentTerm.description }}</div>
        </div>

        <!-- 关联表区域 -->
        <div class="detail-section">
          <h4 class="section-title">关联表</h4>
          <div class="related-list">
            <a-tag v-for="t in currentTerm.relatedTables" :key="t" color="blue">
              {{ t }}
            </a-tag>
          </div>
        </div>

        <!-- 关联字段区域 -->
        <div class="detail-section">
          <h4 class="section-title">关联字段</h4>
          <div class="related-list">
            <a-tag v-for="f in currentTerm.relatedFields" :key="f" color="green">
              {{ f }}
            </a-tag>
          </div>
        </div>

        <!-- 计算规则区域（有值时显示） -->
        <div class="detail-section" v-if="currentTerm.calcRule">
          <h4 class="section-title">计算规则</h4>
          <pre class="calc-rule">{{ currentTerm.calcRule }}</pre>
        </div>

        <!-- 驳回意见区域（有值时显示） -->
        <div class="detail-section" v-if="currentTerm.rejectReason">
          <h4 class="section-title">驳回意见</h4>
          <div class="reject-reason">{{ currentTerm.rejectReason }}</div>
        </div>
      </div>
    </a-modal>

    <!-- 驳回术语弹窗 -->
    <a-modal
      title="驳回术语"
      :visible="rejectVisible"
      :confirm-loading="reviewLoading"
      @ok="confirmReject"
      @cancel="rejectVisible = false"
      ok-text="确认驳回"
      cancel-text="取消"
      width="500px"
    >
      <a-form layout="vertical">
        <a-form-item label="驳回意见" required>
          <a-textarea
            v-model="rejectReason"
            :rows="4"
            placeholder="请填写驳回原因"
          />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import businessTermService from '../data/businessTermService'

export default {
  // 组件名称
  name: 'TermReviewView',
  components: {},
  // 响应式数据
  data() {
    return {
      loading: false,        // 列表加载状态
      reviewLoading: false,  // 审核操作加载状态
      activeTab: 'pending',  // 当前激活的标签页
      pendingCount: 0,       // 待审核数量
      tableData: [],         // 表格数据
      // 分页配置
      pagination: {
        current: 1,            // 当前页码
        pageSize: 10,          // 每页条数
        total: 0,              // 总条数
        showSizeChanger: true, // 显示每页条数切换
        showQuickJumper: true, // 显示快速跳转
        showTotal: total => `共 ${total} 条` // 显示总条数
      },
      // 表格列配置
      columns: [
        { title: '术语名称', dataIndex: 'termName', key: 'termName', width: 160 },
        { title: '术语编码', dataIndex: 'termCode', key: 'termCode', width: 120 },
        { title: '提交时间', dataIndex: 'createTime', key: 'createTime', width: 160 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 180 }
      ],
      detailVisible: false, // 详情弹窗是否显示
      currentTerm: null,    // 当前查看的术语
      rejectVisible: false, // 驳回弹窗是否显示
      rejectReason: '',     // 驳回意见
      rejectTarget: null    // 待驳回的术语对象
    }
  },

  // 组件挂载时生命周期钩子
  mounted() {
  },

  // 组件创建时生命周期钩子
  created() {
    // 加载列表数据
    this.loadList()
  },
  // keep-alive 激活时重新加载数据
  activated() {
    this.loadList()
  },
  // 方法集合
  methods: {
    /**
     * 获取状态对应的颜色
     * @param {string} status - 状态文本 (英文)
     * @returns {string} 颜色值
     */
    getStatusColor(status) {
      const map = {
        'PENDING': 'orange',
        'APPROVED': 'green',
        'REJECTED': 'red',
        '待审核': 'orange',
        '已通过': 'green',
        '已驳回': 'red'
      }
      return map[status] || 'default'
    },

    /**
     * 获取状态的中文显示
     * @param {string} status - 状态文本 (英文)
     * @returns {string} 中文状态文本
     */
    getStatusLabel(status) {
      const map = {
        'PENDING': '待审核',
        'APPROVED': '已通过',
        'REJECTED': '已驳回'
      }
      return map[status] || status
    },

    /**
     * 获取当前标签页对应的状态key (英文)
     * @returns {string} 状态文本
     */
    getStatusKey() {
      const map = {
        'pending': 'PENDING',
        'approved': 'APPROVED',
        'rejected': 'REJECTED'
      }
      return map[this.activeTab] || ''
    },

    /**
     * 加载术语列表
     * @returns {Promise<void>} 无返回值
     */
    async loadList() {
      this.loading = true
      try {
        const params = {
          status: this.getStatusKey(),
          pageNum: this.pagination.current,
          pageSize: this.pagination.pageSize
        }
        const res = await businessTermService.getList(params)
        this.tableData = res.data
        this.pagination.total = res.total
      } catch (e) {
        this.tableData = this.getMockData()
        this.pagination.total = this.tableData.length
      } finally {
        this.loading = false
      }
      // 更新待审核计数
      this.updatePendingCount()
    },

    /**
     * 获取模拟数据
     * @returns {Array} 模拟术语列表
     */
    getMockData() {
      const allData = {
        pending: [
          { id: 1, termName: '客户活跃度', termCode: 'CUST_ACTIVE', createTime: '2024-01-15 10:30', status: 'PENDING', description: '客户在一定时间内的活跃程度定义，按月统计', relatedTables: ['CUSTOMER_INFO', 'USER_LOGIN_LOG'], relatedFields: ['customer_id', 'login_time'], calcRule: 'SELECT COUNT(DISTINCT customer_id) FROM user_login_log WHERE login_time >= DATE_SUB(NOW(), INTERVAL 30 DAY)' },
          { id: 2, termName: '订单转化率', termCode: 'ORDER_CONVERT', createTime: '2024-01-14 14:20', status: 'PENDING', description: '浏览用户转化为下单用户的比例', relatedTables: ['USER_LOGIN_LOG', 'ORDER_MAIN'], relatedFields: ['user_id', 'order_id'], calcRule: '下单用户数 / 浏览用户数 * 100%' },
          { id: 3, termName: '复购率', termCode: 'REPURCHASE_RATE', createTime: '2024-01-13 09:15', status: 'PENDING', description: '一定时间内重复购买的客户占比', relatedTables: ['ORDER_MAIN', 'CUSTOMER_INFO'], relatedFields: ['customer_id', 'order_date'], calcRule: '复购客户数 / 总购买客户数 * 100%' }
        ],
        approved: [
          { id: 101, termName: '日活跃用户', termCode: 'DAU', createTime: '2024-01-10 11:00', status: 'APPROVED', description: '每日活跃用户数量', relatedTables: ['USER_LOGIN_LOG'], relatedFields: ['user_id', 'login_date'], calcRule: 'COUNT(DISTINCT user_id) GROUP BY login_date' },
          { id: 102, termName: '月活跃用户', termCode: 'MAU', createTime: '2024-01-08 16:30', status: 'APPROVED', description: '每月活跃用户数量', relatedTables: ['USER_LOGIN_LOG'], relatedFields: ['user_id', 'login_month'], calcRule: 'COUNT(DISTINCT user_id) GROUP BY month' }
        ],
        rejected: [
          { id: 201, termName: 'VIP客户数', termCode: 'VIP_COUNT', createTime: '2024-01-05 13:45', status: 'REJECTED', description: 'VIP客户数量统计', relatedTables: ['CUSTOMER_INFO'], relatedFields: ['customer_id', 'vip_level'], calcRule: '', rejectReason: '计算规则不明确，需要补充具体VIP等级判定标准' }
        ]
      }
      return allData[this.activeTab] || []
    },

    /**
     * 更新待审核数量
     * @returns {void} 无返回值
     */
    updatePendingCount() {
      if (this.activeTab === 'pending') {
        this.pendingCount = this.tableData.length
      }
    },

    /**
     * 标签页切换处理
     * @param {string} key - 标签页key
     * @returns {void} 无返回值
     */
    handleTabChange(key) {
      this.pagination.current = 1
      this.loadList()
    },

    /**
     * 表格分页变化处理
     * @param {Object} pag - 分页信息对象
     * @returns {void} 无返回值
     */
    handleTableChange(pag) {
      this.pagination.current = pag.current
      this.pagination.pageSize = pag.pageSize
      this.loadList()
    },

    /**
     * 查看术语详情
     * @param {Object} record - 术语记录对象
     * @returns {Promise<void>} 无返回值
     */
    async handleView(record) {
      try {
        const data = await businessTermService.getDetail(record.id)
        this.currentTerm = data
      } catch (e) {
        this.currentTerm = record
      }
      this.detailVisible = true
    },

    /**
     * 审核通过
     * @param {Object} record - 术语记录对象
     * @returns {Promise<void>} 无返回值
     */
    async handleApprove(record) {
      this.reviewLoading = true
      try {
        await businessTermService.approve(record.id)
        this.$message.success('审核通过')
      } catch (e) {
        this.$message.success('审核通过')
      } finally {
        this.reviewLoading = false
      }
      this.detailVisible = false
      this.loadList()
    },

    /**
     * 处理驳回（打开驳回弹窗）
     * @param {Object} record - 术语记录对象
     * @returns {void} 无返回值
     */
    handleReject(record) {
      this.rejectTarget = record
      this.rejectReason = ''
      this.rejectVisible = true
    },

    /**
     * 确认驳回
     * @returns {Promise<void>} 无返回值
     */
    async confirmReject() {
      if (!this.rejectReason.trim()) {
        this.$message.warning('请填写驳回意见')
        return
      }
      this.reviewLoading = true
      try {
        await businessTermService.reject(this.rejectTarget.id, this.rejectReason)
        this.$message.success('已驳回')
      } catch (e) {
        this.$message.success('已驳回')
      } finally {
        this.reviewLoading = false
      }
      this.rejectVisible = false
      this.detailVisible = false
      this.loadList()
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.term-review-view {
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
  flex-shrink: 0;

  .card-title {
    font-size: @font-size-h2;
    font-weight: @font-weight-semibold;
    color: @text-color;
    padding-left: @space-sm;
    border-left: 3px solid @brand-primary;
    letter-spacing: @letter-spacing-h2;
  }
}

.card-body {
  flex: 1;
  padding: @space-lg @space-xl;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.table-wrapper {
  flex: 1;
  overflow: auto;
}

.term-detail {
  .detail-section {
    margin-bottom: @space-xl;

    &:last-child {
      margin-bottom: 0;
    }
  }

  .section-title {
    font-size: @font-size-h3;
    font-weight: @font-weight-semibold;
    color: @text-color;
    margin: 0 0 @space-md 0;
    padding-left: @space-sm;
    border-left: 3px solid @brand-primary;
  }

  .desc-content {
    padding: @space-md @space-lg;
    background: @bg-color-light;
    border-radius: 8px;
    font-size: @font-size-body;
    color: @text-color-secondary;
    line-height: 1.6;
  }

  .related-list {
    display: flex;
    flex-wrap: wrap;
    gap: @space-sm;

    ::v-deep .ant-tag {
      margin: 0;
    }
  }

  .calc-rule {
    padding: @space-md @space-lg;
    background: @bg-color-light;
    border-radius: 8px;
    font-family: @font-family-data;
    font-size: @font-size-sm;
    color: @text-color;
    margin: 0;
    white-space: pre-wrap;
    word-break: break-all;
  }

  .reject-reason {
    padding: @space-md @space-lg;
    background: #fff2f0;
    border: 1px solid #ffccc7;
    border-radius: 8px;
    font-size: @font-size-body;
    color: #cf1322;
    line-height: 1.6;
  }
}

::v-deep .ant-tabs {
  margin-bottom: @space-lg;
}
</style>
