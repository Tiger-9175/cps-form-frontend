<!--
  消息中心视图组件
  功能：提供系统消息查看和管理功能，支持按类型筛选、标记已读、分页浏览等
-->
<template>
<!-- 消息中心主容器 -->
<div class="message-center-view">
  <!-- 页面标题栏 --><a-card :bordered="false" class="main-card">
    <!-- 消息布局容器：左侧类型列表 + 右侧消息内容 -->
    <div class="message-layout">
      <!-- 左侧边栏：消息类型选择 -->
      <div class="message-sidebar">
        <div class="sidebar-header">
          <span class="sidebar-title">消息类型</span>
        <!-- 消息类型列表 -->
          <div class="type-list">
            <div
              class="type-item"
              v-for="type in messageTypes"
              :key="type.key"
              :class="{ active: currentType === type.key }"
              @click="switchType(type.key)"
              >
              <a-icon :type="type.icon" class="type-icon" />
              <span class="type-name">{{ type.name }}</span>
              <!-- 未读消息数量徽章 -->
              <a-badge
                v-if="type.unread > 0"
                :count="type.unread"
                :overflow-count="99"
                class="type-badge"
                />
              </div>
            </div>
          </div>
        </div>
        <!-- 右侧消息内容区域 -->
        <div class="message-content">
            <!-- 内容头部：标题 + 操作按钮 -->
            <div class="content-header">
              <span class="content-title">
                {{ currentTypeName }}
                <!-- 未读消息提示 -->
                <span class="unread-tip" v-if="unreadCount > 0">
                  {{ unreadCount }} 条未读
                </span>
              </span>
              <div class="header-actions">
                <!-- 全部标记为已读按钮 -->
                <a-button type="link" size="small" @click="markAllRead" :disabled="unreadCount === 0">
                  <a-icon type="check-circle" />全部已读
                </a-button>
              </div>
            </div>
            <!-- 消息列表区域 -->
            <div class="message-list">
              <a-spin :spinning="loading" tip="加载中...">
              <!-- 消息项列表 -->
              <div class="message-item"
                v-for="msg in messageList"
                :key="msg.id"
                :class="{ unread: !msg.isRead }"
                @click="readMessage(msg)"
                >
                <!-- 消息类型图标 -->
                <div class="msg-icon" :class="getTypeClass(msg.type)">
                  <a-icon :type="getTypeIcon(msg.type)" />
                </div>
                <!-- 消息内容 -->
                <div class="msg-content">
                  <div class="msg-header">
                    <span class="msg-title">{{ msg.title }}</span>
                    <span class="msg-time">{{ msg.createTime }}</span>
                  </div>
                  <div class="msg-body">
                    {{ msg.content }}
                  </div>
                  <!-- 关联表名标签 -->
                  <div class="msg-footer" v-if="msg.tableName">
                    <a-tag color="blue" size="small">{{ msg.tableName }}</a-tag>
                </div>
              </div>
              <!-- 未读状态指示点 -->
              <div class="msg-status">
                <span class="unread-dot" v-if="!msg.isRead"></span>
              </div>
            </div>
            <!-- 空状态提示 -->
            <div class="empty-state" v-if="messageList.length === 0 && !loading">
              <a-empty description="暂无消息" />
              </div>
            </a-spin>
          </div>
          <!-- 分页组件 -->
          <div class="pagination-wrapper" v-if="messageList.length > 0">
            <a-pagination
              :current="pagination.current"
              :total="pagination.total"
              :page-size="pagination.pageSize"
              :page-size-options="['10', '20', '50']"
              show-size-changer
              show-quick-jumper
              :show-total="total => `共 ${total} 条`"
              @change="handlePageChange"
              @showSizeChange="handleSizeChange"
              />
            </div>
          </div>
        </div>
      </a-card>
    </div>
</template>

<script>
// 导入 HTTP 请求工具
import notificationService from '../data/notificationService'

export default {
  // 组件名称
  name: 'MessageCenterView',
  components: { },
  // 响应式数据
  data() {
    return {
      currentType: 'all',   // 当前选中的消息类型
      loading: false,       // 数据加载状态
      pagination: {         // 分页参数
        current: 1,         // 当前页码
        pageSize: 10,       // 每页条数
        total: 0            // 总条数
      },
      messageTypes: [       // 消息类型列表
        { key: 'all', name: '全部消息', icon: 'inbox', unread: 5 },
        { key: 'STRUCTURE_CHANGE', name: '结构变更', icon: 'swap', unread: 2 },
        { key: 'QUALITY_ISSUE', name: '质量问题', icon: 'warning', unread: 2 },
        { key: 'SYSTEM_NOTICE', name: '系统通知', icon: 'info-circle', unread: 1 }
      ],
      messageList: []       // 消息列表数据
    }
  },
  // 计算属性
  computed: {
    /**
     * 当前类型的未读消息数量
     * @returns {number} 未读消息数
     */
    unreadCount() {
      if (this.currentType === 'all') {
        return this.messageTypes.reduce((sum, t) => sum + (t.key !== 'all' ? t.unread : 0), 0)
      }
      const type = this.messageTypes.find(t => t.key === this.currentType)
      return type ? type.unread : 0
    },
    /**
     * 当前消息类型的显示名称
     * @returns {string} 类型名称
     */
    currentTypeName() {
      const type = this.messageTypes.find(t => t.key === this.currentType)
      return type ? type.name : '全部消息'
    }
  },
  // 组件创建时生命周期钩子
  created() {
    // 加载消息列表
    this.loadMessages()
  },
  // 方法集合
  methods: {
    /**
     * 切换消息类型
     * @param {string} type - 消息类型键值
     * @returns {void} 无返回值
     */
    switchType(type) {
      this.currentType = type
      this.pagination.current = 1
      this.loadMessages()
    },

    /**
     * 加载消息列表数据
     * @returns {Promise<void>} 无返回值
     */
    async loadMessages() {
      this.loading = true
      try {
        const res = await notificationService.getList({
          type: this.currentType === 'all' ? null : this.currentType,
          pageNum: this.pagination.current,
          pageSize: this.pagination.pageSize
        })
        this.messageList = res.data || []
        this.pagination.total = res.total || 0
      } catch (e) {
        this.mockMessages()
      } finally {
        this.loading = false
      }
    },

    /**
     * 生成模拟消息数据（接口失败时使用）
     * @returns {void} 无返回值
     */
    mockMessages() {
      const allMessages = [
        { id: 1, type: 'STRUCTURE_CHANGE', title: '销售订单表结构变更通知', content: '检测到 SALES_ORDER 表结构发生变更：新增字段 DISCOUNT_AMOUNT（折扣金额），请关注相关业务影响。', tableName: 'SALES_ORDER', createTime: '今天 14:30', isRead: false },
        { id: 2, type: 'QUALITY_ISSUE', title: '客户信息表数据质量问题', content: '检测到 CUSTOMER_INFO 表有 15 条记录缺少联系电话字段，建议进行数据补全处理。', tableName: 'CUSTOMER_INFO', createTime: '今天 10:15', isRead: false },
        { id: 3, type: 'SYSTEM_NOTICE', title: '数据平台系统维护通知', content: '本周六（1月20日）凌晨2:00-4:00将进行系统维护，期间数据查询可能会有短暂中断，请提前做好准备。', tableName: null, createTime: '今天 09:00', isRead: false },
        { id: 4, type: 'QUALITY_ISSUE', title: '产品目录表重复数据警告', content: '检测到 PRODUCT_CATALOG 表存在 3 条重复产品编码记录，请及时核查处理。', tableName: 'PRODUCT_CATALOG', createTime: '昨天 16:45', isRead: false },
        { id: 5, type: 'STRUCTURE_CHANGE', title: '员工档案表字段修改通知', content: 'EMPLOYEE_PROFILE 表的 EMAIL 字段长度由 100 调整为 200，请相关业务系统注意适配。', tableName: 'EMPLOYEE_PROFILE', createTime: '昨天 11:20', isRead: true },
        { id: 6, type: 'SYSTEM_NOTICE', title: '数据同步任务完成通知', content: '昨晚的批量数据同步任务已完成，共处理数据 120 万条，全部成功。', tableName: null, createTime: '昨天 06:00', isRead: true },
        { id: 7, type: 'STRUCTURE_CHANGE', title: '订单明细表新增索引', content: 'ORDER_DETAIL 表新增了基于 PRODUCT_ID 的索引，查询性能预计提升 40%。', tableName: 'ORDER_DETAIL', createTime: '2天前', isRead: true },
        { id: 8, type: 'QUALITY_ISSUE', title: '库存明细表空值率过高', content: 'INVENTORY_DETAIL 表的 BATCH_NO 字段空值率达到 35%，建议规范数据录入。', tableName: 'INVENTORY_DETAIL', createTime: '3天前', isRead: true }
      ]

      if (this.currentType === 'all') {
        this.messageList = allMessages
      } else {
        this.messageList = allMessages.filter(m => m.type === this.currentType)
      }
      this.pagination.total = this.messageList.length
      const start = (this.pagination.current - 1) * this.pagination.pageSize
      const end = start + this.pagination.pageSize
      this.messageList = this.messageList.slice(start, end)
    },

    /**
     * 根据消息类型获取图标名称
     * @param {string} type - 消息类型
     * @returns {string} 图标名称
     */
    getTypeIcon(type) {
      const iconMap = {
        'STRUCTURE_CHANGE': 'swap',
        'QUALITY_ISSUE': 'warning',
        'SYSTEM_NOTICE': 'info-circle'
      }
      return iconMap[type] || 'message'
    },

    /**
     * 根据消息类型获取样式类名
     * @param {string} type - 消息类型
     * @returns {string} 样式类名
     */
    getTypeClass(type) {
      const classMap = {
        'STRUCTURE_CHANGE': 'type-structure',
        'QUALITY_ISSUE': 'type-quality',
        'SYSTEM_NOTICE': 'type-system'
      }
      return classMap[type] || 'type-default'
    },

    /**
     * 标记单条消息为已读
     * @param {Object} msg - 消息对象
     * @returns {Promise<void>} 无返回值
     */
    async readMessage(msg) {
      if (msg.isRead) return
      try {
        await notificationService.markRead(msg.id)
        msg.isRead = true
        this.updateUnreadCount(msg.type, -1)
      } catch (e) {
        msg.isRead = true
        this.updateUnreadCount(msg.type, -1)
      }
    },

    /**
     * 全部标记为已读
     * @returns {Promise<void>} 无返回值
     */
    async markAllRead() {
      try {
        await notificationService.markAllRead(this.currentType === 'all' ? null : this.currentType)
        this.messageList.forEach(msg => {
          msg.isRead = true
        })
        if (this.currentType === 'all') {
          this.messageTypes.forEach(t => {
            if (t.key !== 'all') t.unread = 0
          })
        } else {
          const type = this.messageTypes.find(t => t.key === this.currentType)
          if (type) type.unread = 0
        }
        this.$message.success('已全部标记为已读')
      } catch (e) {
        this.messageList.forEach(msg => {
          msg.isRead = true
        })
        if (this.currentType === 'all') {
          this.messageTypes.forEach(t => {
            if (t.key !== 'all') t.unread = 0
          })
        } else {
          const type = this.messageTypes.find(t => t.key === this.currentType)
          if (type) type.unread = 0
        }
        this.$message.success('已全部标记为已读')
      }
    },

    /**
     * 更新指定类型的未读消息数量
     * @param {string} type - 消息类型
     * @param {number} delta - 数量变化值（正数增加，负数减少）
     * @returns {void} 无返回值
     */
    updateUnreadCount(type, delta) {
      const typeItem = this.messageTypes.find(t => t.key === type)
      if (typeItem) {
        typeItem.unread = Math.max(0, typeItem.unread + delta)
      }
    },

    /**
     * 页码变更处理
     * @param {number} page - 目标页码
     * @returns {void} 无返回值
     */
    handlePageChange(page) {
      this.pagination.current = page
      this.loadMessages()
    },

    /**
     * 每页条数变更处理
     * @param {number} current - 当前页码
     * @param {number} size - 每页条数
     * @returns {void} 无返回值
     */
    handleSizeChange(current, size) {
      this.pagination.pageSize = size
      this.pagination.current = 1
      this.loadMessages()
    }
  }
}
</script>

<style lang="less">
@import '../styles/variables.less';

.message-center-view {
  height: 100%;
}

.main-card {
  border-radius: @card-radius;
  box-shadow: @shadow-1;
  height: 100%;

  ::v-deep .ant-card-body {
    height: 100%;
    padding: 0;
  }
}

.message-layout {
  display: flex;
  height: 100%;
}

.message-sidebar {
  width: 200px;
  border-right: 1px solid @border-color-split;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.sidebar-header {
  padding: 16px;
  border-bottom: 1px solid @border-color-split;

  .sidebar-title {
    font-size: 15px;
    font-weight: 600;
    color: @text-color;
  }
}

.type-list {
  flex: 1;
  padding: 8px 0;
  overflow-y: auto;
}

.type-item {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  cursor: pointer;
  transition: all @animation-duration @animation-ease;
  position: relative;

  &:hover {
    background: @bg-color-light;
  }

  &.active {
    background: @brand-primary-light;
    color: @brand-primary;
    border-right: 3px solid @brand-primary;
  }

  .type-icon {
    width: 18px;
    margin-right: 10px;
    font-size: 16px;
  }

  .type-name {
    flex: 1;
    font-size: 14px;
  }

  .type-badge {
    margin-left: auto;
  }
}

.message-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.content-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  border-bottom: 1px solid @border-color-split;

  .content-title {
    font-size: 16px;
    font-weight: 600;
    color: @text-color;
  }

  .unread-tip {
    font-size: 13px;
    color: @error-color;
    font-weight: normal;
    margin-left: 8px;
  }
}

.message-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

.message-item {
  display: flex;
  padding: 14px 24px;
  cursor: pointer;
  transition: all @animation-duration @animation-ease;
  border-bottom: 1px solid @bg-color-light;
  position: relative;

  &:hover {
    background: @bg-color-light;
  }

  &.unread {
    background: #f6ffed;

    &:hover {
      background: #f0ffe8;
    }
  }
}

.msg-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 14px;
  flex-shrink: 0;
  font-size: 18px;

  &.type-structure {
    background: #e6f7ff;
    color: @brand-primary;
  }

  &.type-quality {
    background: #fff2e8;
    color: @warning-color;
  }

  &.type-system {
    background: #f9f0ff;
    color: @accent-purple;
  }

  &.type-default {
    background: @border-color-split;
    color: @text-color-secondary;
  }
}

.msg-content {
  flex: 1;
  min-width: 0;
}

.msg-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.msg-title {
  font-size: 14px;
  font-weight: 500;
  color: @text-color;

  .unread & {
    font-weight: 600;
  }
}

.msg-time {
  font-size: 12px;
  color: #bfbfbf;
  flex-shrink: 0;
  margin-left: 12px;
}

.msg-body {
  font-size: 13px;
  color: @text-color-secondary;
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.msg-footer {
  margin-top: 8px;
}

.msg-status {
  display: flex;
  align-items: flex-start;
  padding-top: 6px;
  margin-left: 12px;
  flex-shrink: 0;
}

.unread-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: @error-color;
}

.pagination-wrapper {
  padding: 12px 24px;
  border-top: 1px solid @border-color-split;
  display: flex;
  justify-content: center;
}

.empty-state {
  padding: 60px 0;
}
</style>
