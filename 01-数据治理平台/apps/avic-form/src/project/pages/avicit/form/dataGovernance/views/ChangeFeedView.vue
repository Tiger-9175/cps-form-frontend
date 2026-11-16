<!--
  变更通知视图组件
  功能：展示关注的数据表结构变更通知列表，支持分页、标记已读、全部已读、未读数量展示
  V3.8.0 新增
-->
<template>
  <div class="change-feed-view"><!-- 通知列表 -->
    <a-card :bordered="false" class="list-card" :loading="loading">
      <!-- 加载骨架 -->
      <a-skeleton v-if="loading && notificationList.length === 0" active :paragraph="{ rows: 8 }" />

      <!-- 时间轴列表 -->
      <a-timeline v-if="notificationList.length > 0" class="notification-timeline">
        <a-timeline-item
          v-for="item in notificationList"
          :key="item.id"
          :color="item.readStatus === 'UNREAD' ? 'blue' : 'gray'"
        >
          <!-- 通知卡片 -->
          <a-card
            size="small"
            :class="['notification-card', { unread: item.readStatus === 'UNREAD' }]"
            :bordered="false"
          >
            <div class="notification-header">
              <div class="notification-info">
                <span class="table-name">{{ item.tableName }}</span>
                <a-tag :color="getChangeTypeColor(item.changeType)" class="change-type-tag">
                  {{ getChangeTypeText(item.changeType) }}
                </a-tag>
                <a-badge
                  :status="item.readStatus === 'UNREAD' ? 'processing' : 'default'"
                  :text="item.readStatus === 'UNREAD' ? '未读' : '已读'"
                />
              </div>
              <div class="notification-actions">
                <span class="change-time">{{ item.changeTime }}</span>
                <a-button
                  v-if="item.readStatus === 'UNREAD'"
                  type="link"
                  size="small"
                  @click="handleMarkRead(item)"
                >
                  标为已读
                </a-button>
              </div>
            </div>
            <div class="notification-body">
              <div class="change-detail">{{ item.changeDetail || item.description }}</div>
            </div>
          </a-card>
        </a-timeline-item>
      </a-timeline>

      <!-- 空状态 -->
      <a-empty
        v-if="notificationList.length === 0 && !loading"
        description="暂无变更通知"
        style="margin: 60px 0;"
      />

      <!-- 分页 -->
      <div class="pagination-wrapper" v-if="pagination.total > 0">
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
    </a-card>
  </div>
</template>

<script>
import { getNotifications, markRead, markAllRead, getUnreadCount } from '../data/changeNotificationService'

export default {
  name: 'ChangeFeedView',
  components: {},

  data() {
    return {
      loading: false,
      markingAll: false,
      unreadCount: 0,
      notificationList: [],
      pagination: {
        current: 1,
        pageSize: 20,
        total: 0
      }
    }
  },

  created() {
    this.loadNotifications()
    this.loadUnreadCount()
  },

  methods: {
    /**
     * 加载变更通知列表
     */
    async loadNotifications() {
      this.loading = true
      try {
        const params = {
          pageNum: this.pagination.current,
          pageSize: this.pagination.pageSize
        }
        const res = await getNotifications(params)
        const data = res.data || res
        this.notificationList = data.records || data.data || []
        this.pagination.total = data.total || 0
      } catch (e) {
        this.$message.error('变更通知加载失败')
        this.notificationList = []
      } finally {
        this.loading = false
      }
    },

    /**
     * 加载未读数量
     */
    async loadUnreadCount() {
      try {
        const userName = localStorage.getItem('userId') || 'anonymous'
        const res = await getUnreadCount(userName)
        const data = res.data || res
        this.unreadCount = data.count || data.unreadCount || 0
      } catch (e) {
        // 未读数量加载失败不影响主流程
      }
    },

    /**
     * 标记单条已读
     * @param {Object} item - 通知记录
     */
    async handleMarkRead(item) {
      try {
        await markRead(item.id)
        item.readStatus = 'READ'
        this.unreadCount = Math.max(0, this.unreadCount - 1)
        this.$message.success('已标记为已读')
      } catch (e) {
        this.$message.error('标记已读失败')
      }
    },

    /**
     * 全部标为已读
     */
    async handleMarkAllRead() {
      this.markingAll = true
      try {
        const userName = localStorage.getItem('userId') || 'anonymous'
        await markAllRead(userName)
        this.notificationList.forEach(item => {
          item.readStatus = 'READ'
        })
        this.unreadCount = 0
        this.$message.success('全部已标记为已读')
      } catch (e) {
        this.$message.error('操作失败')
      } finally {
        this.markingAll = false
      }
    },

    /**
     * 分页页码变更
     * @param {number} page - 页码
     */
    handlePageChange(page) {
      this.pagination.current = page
      this.loadNotifications()
    },

    /**
     * 分页每页条数变更
     * @param {number} current - 当前页码
     * @param {number} size - 每页条数
     */
    handleSizeChange(current, size) {
      this.pagination.current = 1
      this.pagination.pageSize = size
      this.loadNotifications()
    },

    /**
     * 获取变更类型对应的颜色
     * @param {string} type - 变更类型
     * @returns {string} 颜色名称
     */
    getChangeTypeColor(type) {
      const map = {
        FIELD_ADD: 'green',
        FIELD_DELETE: 'red',
        FIELD_RENAME: 'orange',
        DDL_OPERATION: 'purple',
        TABLE_CREATE: 'cyan',
        TABLE_DROP: 'magenta',
        INDEX_CHANGE: 'blue',
        COMMENT_CHANGE: 'geekblue'
      }
      return map[type] || 'default'
    },

    /**
     * 获取变更类型对应的显示文本
     * @param {string} type - 变更类型
     * @returns {string} 显示文本
     */
    getChangeTypeText(type) {
      const map = {
        FIELD_ADD: '字段新增',
        FIELD_DELETE: '字段删除',
        FIELD_RENAME: '字段重命名',
        DDL_OPERATION: 'DDL操作',
        TABLE_CREATE: '新建表',
        TABLE_DROP: '删除表',
        INDEX_CHANGE: '索引变更',
        COMMENT_CHANGE: '注释变更'
      }
      return map[type] || type || '未知变更'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.change-feed-view {
  padding: 0;
}

.list-card {
  margin-top: 16px;
}

.notification-timeline {
  padding: 16px 0;
}

.notification-card {
  background: #fafafa;
  border-radius: 4px;
  transition: background @animation-duration-slow @animation-ease;
}

.notification-card.unread {
  background: #e6f7ff;
  border-left: 3px solid #1890ff;
}

.notification-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.notification-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.table-name {
  font-weight: 600;
  font-size: 14px;
  color: #1a1a1a;
}

.change-type-tag {
  margin: 0;
}

.notification-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.change-time {
  color: #999;
  font-size: 12px;
}

.notification-body {
  padding-left: 0;
}

.change-detail {
  color: #595959;
  font-size: 13px;
  line-height: 1.6;
  word-break: break-all;
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid #f0f0f0;
}
</style>
