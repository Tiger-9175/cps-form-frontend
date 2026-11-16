<!--
  个人交互历史侧栏
  · 会话列表按当前登录用户隔离（数据由后端按 X-User-Id 过滤）
  · 支持搜索、重命名、删除、分页加载
  · 仅供展示与交互，所有写操作通过事件抛给父组件（便于统一刷新状态）
-->
<template>
  <div class="conv-sidebar">
    <div class="sidebar-tools">
      <a-input-search
        v-model="keyword"
        placeholder="搜索历史会话"
        allow-clear
        @search="onSearch"
        @change="onKeywordChange"
      />
      <a-button type="primary" block icon="plus" class="new-btn" @click="$emit('create')">
        新建对话
      </a-button>
    </div>

    <div class="conv-list">
      <a-spin :spinning="loading">
        <div
          v-for="c in conversations"
          :key="c.id"
          class="conv-item"
          :class="{ active: c.id === activeId }"
          @click="$emit('select', c)"
        >
          <div class="conv-main">
            <div class="conv-title" :title="c.title">{{ c.title || '新对话' }}</div>
            <div class="conv-meta">
              <span v-if="c.agentName" class="conv-agent">{{ c.agentName }}</span>
              <span>{{ formatTime(c.lastTime || c.createTime) }}</span>
              <span>{{ c.messageCount || 0 }} 条</span>
            </div>
          </div>
          <a-dropdown :trigger="['click']" placement="bottomRight">
            <a-icon class="conv-more" type="ellipsis" @click.stop />
            <a-menu slot="overlay" @click="onMenuClick($event, c)">
              <a-menu-item key="rename"><a-icon type="edit" /> 重命名</a-menu-item>
              <a-menu-item key="remove"><a-icon type="delete" /> 删除</a-menu-item>
            </a-menu>
          </a-dropdown>
        </div>

        <a-empty
          v-if="!loading && !conversations.length"
          :image-style="{ height: '40px' }"
          description="暂无历史会话"
        />
        <a-button
          v-if="hasMore"
          type="link"
          block
          size="small"
          :loading="loading"
          @click="$emit('load-more')"
        >加载更多</a-button>
      </a-spin>
    </div>

    <!-- 重命名：会话数据是个人资产，改名不影响消息内容 -->
    <a-modal
      title="重命名会话"
      wrap-class-name="hci-ui"
      :visible="renameVisible"
      :confirm-loading="renaming"
      ok-text="保存"
      cancel-text="取消"
      @ok="submitRename"
      @cancel="closeRename"
    >
      <a-input
        v-model="renameTitle"
        :max-length="200"
        placeholder="请输入会话标题"
        @pressEnter="submitRename"
      />
    </a-modal>
  </div>
</template>

<script>
export default {
  name: 'ConversationSidebar',
  props: {
    /** 会话列表 */
    conversations: {
      type: Array,
      default: () => []
    },
    /** 当前选中会话 ID */
    activeId: {
      type: [Number, String],
      default: null
    },
    loading: {
      type: Boolean,
      default: false
    },
    hasMore: {
      type: Boolean,
      default: false
    }
  },
  data() {
    return {
      keyword: '',
      keywordTimer: null,
      renameVisible: false,
      renameTitle: '',
      renaming: false,
      renameTarget: null
    }
  },
  beforeDestroy() {
    if (this.keywordTimer) clearTimeout(this.keywordTimer)
  },
  methods: {
    onSearch(value) {
      if (this.keywordTimer) clearTimeout(this.keywordTimer)
      this.$emit('search', (value || '').trim())
    },
    /** 输入防抖，避免每敲一个字都打一次接口 */
    onKeywordChange() {
      if (this.keywordTimer) clearTimeout(this.keywordTimer)
      this.keywordTimer = setTimeout(() => {
        this.$emit('search', (this.keyword || '').trim())
      }, 400)
    },
    onMenuClick({ key }, conversation) {
      if (key === 'rename') {
        this.renameTarget = conversation
        this.renameTitle = conversation.title || ''
        this.renameVisible = true
      } else if (key === 'remove') {
        const self = this
        this.$confirm({
          title: '删除会话',
          content: '删除后该会话及其消息将不可见，确定删除「' + (conversation.title || '新对话') + '」吗？',
          okText: '删除',
          okType: 'danger',
          cancelText: '取消',
          onOk() {
            self.$emit('remove', conversation)
          }
        })
      }
    },
    submitRename() {
      const title = (this.renameTitle || '').trim()
      if (!title) {
        this.$message.warning('会话标题不能为空')
        return
      }
      this.renaming = true
      this.$emit('rename', { conversation: this.renameTarget, title: title, done: this.finishRename })
      // 兜底：父组件若未回调 done，3 秒后自动解除 loading 状态
      setTimeout(() => { this.renaming = false }, 3000)
    },
    finishRename() {
      this.renaming = false
      this.renameVisible = false
      this.renameTarget = null
    },
    closeRename() {
      this.renameVisible = false
      this.renaming = false
      this.renameTarget = null
    },
    /** 今天显示时分，其它显示月-日 */
    formatTime(t) {
      if (!t) return ''
      const s = String(t)
      if (/^\d{10,}$/.test(s)) {
        return this.shortTime(new Date(Number(s)))
      }
      // 兼容 ISO（2026-11-05T10:00:00.000Z）与 "YYYY-MM-DD HH:mm:ss"
      let d = new Date(s)
      if (isNaN(d.getTime())) {
        d = new Date(s.replace(/-/g, '/'))
      }
      if (isNaN(d.getTime())) return s.slice(0, 10)
      return this.shortTime(d)
    },
    shortTime(d) {
      const now = new Date()
      const sameDay = d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate()
      const p = n => (n < 10 ? '0' : '') + n
      return sameDay ? p(d.getHours()) + ':' + p(d.getMinutes())
        : p(d.getMonth() + 1) + '-' + p(d.getDate())
    }
  }
}
</script>

<style scoped>
.conv-sidebar {
  width: 248px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: #f8fafc;
  border-right: 1px solid #e5e7eb;
  min-height: 0;
}
.sidebar-tools {
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex-shrink: 0;
}
.new-btn {
  border-radius: 8px;
  background: linear-gradient(135deg, #7c3aed, #a855f7);
  border: none;
  box-shadow: 0 4px 12px rgba(124, 58, 237, 0.25);
}
.new-btn:hover,
.new-btn:focus {
  background: linear-gradient(135deg, #6d28d9, #9333ea);
  box-shadow: 0 6px 16px rgba(124, 58, 237, 0.3);
}
.conv-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 0 8px 12px;
}
.conv-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  margin-bottom: 4px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;
}
.conv-item:hover {
  background: #eef2f7;
}
.conv-item.active {
  background: #ede9fe;
}
.conv-main {
  flex: 1;
  min-width: 0;
}
.conv-title {
  font-size: 13px;
  color: #1f2937;
  font-weight: 500;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.conv-item.active .conv-title {
  color: #6d28d9;
}
.conv-meta {
  display: flex;
  gap: 6px;
  margin-top: 2px;
  font-size: 11px;
  color: #94a3b8;
  white-space: nowrap;
  overflow: hidden;
}
.conv-agent {
  max-width: 96px;
  overflow: hidden;
  text-overflow: ellipsis;
}
.conv-more {
  color: #cbd5e1;
  flex-shrink: 0;
  padding: 2px;
}
.conv-item:hover .conv-more {
  color: #64748b;
}
</style>
