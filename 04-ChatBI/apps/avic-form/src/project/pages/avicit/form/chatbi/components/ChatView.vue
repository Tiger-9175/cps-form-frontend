<!--
  智能问数对话界面（布局对齐智能体市场单智能体对话）
    · 左：历史会话（搜索 / 新建 / 重命名 / 删除）
    · 右：会话头 + 消息流 + 输入区
-->
<template>
  <div class="chat-view">
    <ConversationSidebar
      v-show="sidebarVisible"
      :conversations="filteredConversations"
      :active-id="activeId"
      :loading="false"
      :has-more="false"
      @select="selectConversation"
      @create="newConversation"
      @rename="renameConversation"
      @remove="removeConversation"
      @search="onSearch"
    />

    <section class="chat-main">
      <header class="chat-head">
        <div class="chat-agent">
          <div class="agent-avatar">智</div>
          <div class="agent-info">
            <div class="agent-name">
              智能问数
              <a-tag color="purple" class="agent-tag">指标平台</a-tag>
            </div>
            <div class="agent-sub">对话内容与历史保存在本机浏览器 · 数据来自指标平台 API / 数仓 SQL 模板</div>
          </div>
        </div>

        <div class="chat-head-actions">
          <a-tooltip title="历史会话">
            <a-button size="small" icon="profile" @click="sidebarVisible = !sidebarVisible" />
          </a-tooltip>
          <a-tooltip title="导出当前对话">
            <a-button size="small" icon="download" :disabled="!messages.length" @click="exportConversation" />
          </a-tooltip>
          <a-tooltip title="清空当前对话">
            <a-button size="small" icon="delete" :disabled="!messages.length || asking" @click="clear" />
          </a-tooltip>
          <a-button size="small" icon="plus" @click="newConversation">新对话</a-button>
        </div>
      </header>

      <div ref="streamArea" class="chat-stream">
        <div class="stream-inner">
          <div v-if="!messages.length" class="chat-welcome">
            <div class="welcome-icon">智</div>
            <div class="welcome-title">你好，我是智能问数</div>
            <div class="welcome-desc">
              用自然语言提问，命中指标字典即调用指标平台 API 或执行受控 SQL 模板；支持多轮追问与宽表分析。
            </div>
            <div class="welcome-chips">
              <a-tag
                v-for="q in suggestions"
                :key="q"
                class="welcome-chip"
                @click="askSuggestion(q)"
              >
                {{ q }}
              </a-tag>
            </div>
          </div>

          <template v-else>
            <ChatMessage
              v-for="(msg, i) in messages"
              :key="msg.id || (msg.time + '-' + i)"
              :msg="msg"
              @edit="onEdit"
            />
          </template>
        </div>
      </div>

      <div v-if="currentScope" class="scope-bar">
        <a-icon type="filter" />
        <span>当前分析基于：{{ currentScope }}</span>
      </div>

      <ChatComposer
        ref="composer"
        :disabled="asking"
        :streaming="asking"
        :disabled-tip="asking ? '正在分析，请稍候…' : ''"
        placeholder="输入你的问题，Enter 发送，Shift + Enter 换行"
        @send="onAsk"
        @stop="stop"
      />
    </section>
  </div>
</template>

<script>
import { useChatStore } from '../store/chat'
import { fetchSuggestions } from '../data/chatbiMetaService'
import ConversationSidebar from './ConversationSidebar.vue'
import ChatMessage from './ChatMessage.vue'
import ChatComposer from './ChatComposer.vue'

/** 欢迎页预设词兜底（管理端未配置或拉取失败时使用） */
const DEFAULT_SUGGESTIONS = [
  '各车间刚性计划完成率',
  '现场问题及时完成率是多少',
  '近6月现场问题趋势',
  '今年哪个月份的现场问题完成率最好'
]

export default {
  name: 'ChatView',
  components: { ConversationSidebar, ChatMessage, ChatComposer },
  data() {
    return {
      suggestions: [...DEFAULT_SUGGESTIONS],
      searchKeyword: '',
      sidebarVisible: true
    }
  },
  computed: {
    activeId() {
      return useChatStore().currentId
    },
    messages() {
      return useChatStore().messages
    },
    asking() {
      return useChatStore().asking
    },
    currentTitle() {
      const c = useChatStore().currentConversation
      return c ? (c.title || '智能问数对话') : '智能问数对话'
    },
    /** 最近一条结果的分析范围（宽表追问时提示当前基于哪张表） */
    currentScope() {
      for (let i = this.messages.length - 1; i >= 0; i--) {
        const m = this.messages[i]
        if (m.role === 'assistant' && m.result && m.result.analysisScope) {
          return m.result.analysisScope
        }
      }
      return ''
    },
    /** 左侧历史：服务端已按用户隔离，这里只做标题过滤 */
    filteredConversations() {
      const kw = (this.searchKeyword || '').trim().toLowerCase()
      return useChatStore().conversations
        .filter(c => !kw || (c.title || '').toLowerCase().indexOf(kw) >= 0)
        .map(c => ({
          ...c,
          agentName: '智能问数',
          messageCount: c.messageCount || 0,
          lastTime: c.lastTime
        }))
    }
  },
  watch: {
    messages: {
      deep: true,
      handler() {
        this.scrollToBottom()
      }
    }
  },
  mounted() {
    this.loadSuggestions()
    const store = useChatStore()
    store.loadSummary()
    store.loadConversations()
    this.sidebarVisible = typeof window === 'undefined' || window.innerWidth > 900
    this.scrollToBottom()
  },
  methods: {
    async loadSuggestions() {
      try {
        const list = await fetchSuggestions('CHAT', true)
        if (list && list.length) {
          this.suggestions = list.map(s => s.content)
        }
      } catch (e) {
        // 拉取失败静默保留兜底列表
      }
    },
    onSearch(keyword) {
      this.searchKeyword = keyword || ''
    },
    onAsk(text) {
      useChatStore().ask(text).catch(e => {
        this.$message.error('提问失败: ' + (e.message || '未知错误'))
      })
    },
    askSuggestion(q) {
      useChatStore().ask(q).catch(e => {
        this.$message.error('提问失败: ' + (e.message || '未知错误'))
      })
    },
    stop() {
      useChatStore().stop()
    },
    /** 编辑用户问题：服务端回退该轮，文本回填输入框 */
    async onEdit(msg) {
      try {
        const text = await useChatStore().editMessage(msg)
        this.$nextTick(() => {
          if (this.$refs.composer) {
            this.$refs.composer.setText(text)
            this.$refs.composer.focus()
          }
        })
      } catch (e) {
        this.$message.error('编辑失败: ' + (e.message || '未知错误'))
      }
    },
    async newConversation() {
      this.searchKeyword = ''
      try {
        await useChatStore().createConversation()
        this.$nextTick(() => {
          if (this.$refs.composer) this.$refs.composer.focus()
        })
      } catch (e) {
        this.$message.error('新建会话失败: ' + e.message)
      }
    },
    async selectConversation(conversation) {
      try {
        await useChatStore().switchConversation(conversation.id)
        this.scrollToBottom()
      } catch (e) {
        this.$message.error('加载会话失败: ' + e.message)
      }
    },
    async renameConversation({ conversation, title, done }) {
      try {
        await useChatStore().renameConversation(conversation.id, title)
        this.$message.success('已重命名')
      } catch (e) {
        this.$message.error('重命名失败: ' + e.message)
      } finally {
        if (typeof done === 'function') done()
      }
    },
    async removeConversation(conversation) {
      try {
        await useChatStore().deleteConversation(conversation.id)
        this.$message.success('已删除')
      } catch (e) {
        this.$message.error('删除失败: ' + e.message)
      }
    },
    async clear() {
      try {
        await useChatStore().clear()
        this.$message.success('已清空当前对话')
      } catch (e) {
        this.$message.error('清空失败: ' + e.message)
      }
    },
    /** 导出当前对话为 Markdown（含表格前 100 行） */
    exportConversation() {
      const lines = ['# ' + this.currentTitle, '', '> 导出时间：' + new Date().toLocaleString(), '']
      this.messages.forEach(m => {
        if (m.role === 'user') {
          lines.push('**我**：' + (m.text || ''), '')
          return
        }
        const r = m.result
        if (!r) {
          lines.push('**智能问数**：' + (m.error || ''), '')
          return
        }
        lines.push('**智能问数**：' + (r.thought || r.title || ''), '')
        if (r.analysisScope) {
          lines.push('> 分析范围：' + r.analysisScope, '')
        }
        if (r.columns && r.rows && r.rows.length) {
          lines.push('| ' + r.columns.join(' | ') + ' |')
          lines.push('| ' + r.columns.map(() => '---').join(' | ') + ' |')
          r.rows.slice(0, 100).forEach(row => {
            lines.push('| ' + row.map(v => (v == null ? '' : String(v).replace(/\|/g, '\\|'))).join(' | ') + ' |')
          })
          lines.push('')
        }
      })
      const blob = new Blob(['\ufeff' + lines.join('\n')], { type: 'text/markdown;charset=utf-8' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = '智能问数-对话.md'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    },
    scrollToBottom() {
      this.$nextTick(() => {
        const el = this.$refs.streamArea
        if (el) {
          el.scrollTop = el.scrollHeight
        }
      })
    }
  }
}
</script>

<style scoped>
.chat-view {
  display: flex;
  height: 100%;
  min-height: 0;
  background: #fff;
  overflow: hidden;
}

.chat-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.chat-head {
  flex-shrink: 0;
  height: 60px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #f0f2f5;
  background: #fff;
}

.chat-agent {
  display: flex;
  align-items: center;
  min-width: 0;
}

.agent-avatar {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  color: #fff;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  background: linear-gradient(135deg, #7c3aed, #06b6d4);
}

.agent-info {
  margin-left: 10px;
  min-width: 0;
}

.agent-name {
  font-size: 15px;
  font-weight: 600;
  color: #16324f;
  display: flex;
  align-items: center;
  gap: 6px;
}

.agent-tag {
  font-weight: 400;
}

.agent-sub {
  font-size: 12px;
  color: #94a3b8;
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 560px;
}

.chat-head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}

.chat-stream {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 12px 16px 4px;
  background: #fafbfc;
}

.stream-inner {
  max-width: 1040px;
  margin: 0 auto;
}

.scope-bar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 16px;
  font-size: 12px;
  color: #6d28d9;
  background: #f5f3ff;
  border-top: 1px solid #ede9fe;
}

.chat-view ::v-deep .chat-composer .composer-box {
  max-width: 1040px;
  margin: 0 auto;
}

.chat-welcome {
  max-width: 640px;
  margin: 8vh auto 0;
  text-align: center;
}

.welcome-icon {
  width: 56px;
  height: 56px;
  margin: 0 auto 14px;
  border-radius: 14px;
  color: #fff;
  font-size: 24px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #7c3aed, #06b6d4);
}

.welcome-title {
  font-size: 17px;
  font-weight: 600;
  color: #16324f;
}

.welcome-desc {
  margin-top: 6px;
  font-size: 13px;
  color: #94a3b8;
  line-height: 1.7;
}

.welcome-chips {
  margin-top: 18px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: center;
}

.welcome-chip {
  cursor: pointer;
  border-radius: 14px;
  padding: 3px 12px;
  background: #f5f3ff;
  border-color: #ddd6fe;
  color: #6d28d9;
  transition: background-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease;
}

.welcome-chip:hover {
  background: #ede9fe;
  box-shadow: 0 4px 10px rgba(109, 40, 217, 0.16);
  transform: translateY(-1px);
}

@media (max-width: 900px) {
  .agent-sub {
    max-width: 240px;
  }
}
</style>
