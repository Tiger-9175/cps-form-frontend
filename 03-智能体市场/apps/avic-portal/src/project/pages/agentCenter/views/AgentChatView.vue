<!--
  人机交互界面（个人交互历史 + 流式对话）

  替代此前「把 AGENT_URL 塞进 iframe」的方式：
    · 左：个人对话历史（按登录用户隔离，可搜索 / 重命名 / 删除）
    · 右：流式对话窗体（SSE 增量渲染、可停止、失败保留半成品）
  两种使用形态：
    · 固定智能体：市场详情页内嵌（传 agent prop）
    · 自由对话：门户菜单「智能对话」独立页（自选智能体）
-->
<template>
  <div class="agent-chat-view hci-ui">
    <ConversationSidebar
      v-show="sidebarVisible"
      :conversations="conversations"
      :active-id="activeId"
      :loading="loadingConversations"
      :has-more="hasMore"
      @select="selectConversation"
      @create="newConversation"
      @rename="renameConversation"
      @remove="removeConversation"
      @search="onSearch"
      @load-more="loadMore"
    />

    <section class="chat-main">
      <header class="chat-head">
        <div class="chat-agent">
          <div class="agent-avatar" :style="{ background: avatarGradient(agentName) }">
            {{ (agentName || 'A').charAt(0) }}
          </div>
          <div class="agent-info">
            <div class="agent-name">
              {{ agentName || '智能对话' }}
              <a-tag v-if="currentAgent && currentAgent.category" color="purple" class="agent-tag">
                {{ currentAgent.category }}
              </a-tag>
            </div>
            <div class="agent-sub">
              <template v-if="!currentAgent">请选择一个智能体开始对话</template>
              <template v-else-if="!chatEnabled">该智能体未绑定对话应用，暂不支持平台内对话</template>
              <template v-else>{{ agentSubtitle }}</template>
            </div>
          </div>
        </div>

        <div class="chat-head-actions">
          <a-select
            v-if="!isFixedAgent && agents.length"
            v-model="selectedAgentId"
            class="agent-select"
            size="small"
            show-search
            option-filter-prop="children"
            @change="onAgentChange"
          >
            <a-select-option v-for="a in agents" :key="a.id" :value="a.id">
              {{ a.agentName }}
            </a-select-option>
          </a-select>
          <a-tooltip title="历史会话">
            <a-button size="small" icon="profile" @click="sidebarVisible = !sidebarVisible" />
          </a-tooltip>
          <a-tooltip title="清空当前会话消息">
            <a-button size="small" icon="delete" :disabled="!activeId || streaming" @click="clearCurrent" />
          </a-tooltip>
          <a-button size="small" icon="plus" :disabled="!currentAgent" @click="newConversation">新对话</a-button>
        </div>
      </header>

      <div ref="streamArea" class="chat-stream">
        <div v-if="!currentAgent" class="chat-center">
          <a-empty description="暂无可对话的智能体" />
        </div>

        <div v-else-if="loadingMessages" class="chat-center">
          <a-spin tip="正在加载历史消息…" />
        </div>

        <div v-else-if="!messages.length" class="chat-welcome">
          <div class="welcome-icon" :style="{ background: avatarGradient(agentName) }">
            {{ (agentName || 'A').charAt(0) }}
          </div>
          <div class="welcome-title">开始与「{{ agentName }}」对话</div>
          <div class="welcome-desc">
            回答将逐字返回；对话会按你的账号保存，可随时从左侧历史继续。
          </div>
          <div class="welcome-chips">
            <a-tag v-for="s in suggestions" :key="s" class="welcome-chip" @click="useSuggestion(s)">
              {{ s }}
            </a-tag>
          </div>
        </div>

        <template v-else>
          <ChatMessage
            v-for="m in messages"
            :key="m.id"
            :message="m"
            :agent-name="agentName"
            :streaming="m.id === streamingMessageId"
          />
        </template>
      </div>

      <ChatComposer
        ref="composer"
        :disabled="!currentAgent || !chatEnabled"
        :streaming="streaming"
        :disabled-tip="disabledTip"
        :placeholder="placeholder"
        :agent-id="currentAgent ? currentAgent.id : null"
        :allow-attachment="allowAttachment"
        @send="onSend"
        @stop="onStop"
      />
    </section>
  </div>
</template>

<script>
import ConversationSidebar from '../components/ConversationSidebar.vue'
import ChatMessage from '../components/ChatMessage.vue'
import ChatComposer from '../components/ChatComposer.vue'
import agentService from '../data/agentService'
import { notifyUsage } from '../utils/agentCards'
import agentChatService from '../data/agentChatService'
import { plainText } from '../utils/markdown'

export default {
  name: 'AgentChatView',
  components: { ConversationSidebar, ChatMessage, ChatComposer },
  props: {
    /** 固定智能体（市场详情页内嵌时传入）；不传则本页自带智能体选择器 */
    agent: {
      type: Object,
      default: null
    }
  },
  data() {
    return {
      agents: [],
      selectedAgentId: null,
      conversations: [],
      activeId: null,
      messages: [],
      keyword: '',
      page: 1,
      pageSize: 20,
      total: 0,
      loadingConversations: false,
      loadingMessages: false,
      streaming: false,
      streamingMessageId: null,
      streamHandle: null,
      streamAborted: false,
      sidebarVisible: true,
      conversationToken: 0,
      suggestions: ['你能做什么？', '请介绍一下你的能力范围', '给我一个使用示例']
    }
  },
  computed: {
    isFixedAgent() {
      return !!(this.agent && this.agent.id)
    },
    currentAgent() {
      if (this.isFixedAgent) return this.agent
      if (!this.selectedAgentId) return null
      return this.agents.find(a => a.id === this.selectedAgentId) || null
    },
    agentName() {
      return (this.currentAgent && this.currentAgent.agentName) || ''
    },
    /** 后端按 DIFY_APP_KEY 是否存在派生；老数据缺字段时按可用处理 */
    chatEnabled() {
      if (!this.currentAgent) return false
      return this.currentAgent.chatEnabled !== false
    },
    /** 是否允许上传附件：管理员按 Dify 应用能力配置，默认不允许 */
    allowAttachment() {
      return this.chatEnabled && !!(this.currentAgent && this.currentAgent.allowAttachment)
    },
    hasMore() {
      return this.conversations.length < this.total
    },
    agentSubtitle() {
      const a = this.currentAgent || {}
      const desc = a.description ? plainText(a.description, 48) : ''
      return desc || '对话内容与历史均保存在本平台'
    },
    disabledTip() {
      if (!this.currentAgent) return '请先选择智能体'
      if (!this.chatEnabled) return '该智能体未绑定对话应用（Dify AppKey）'
      return '当前不可发送'
    },
    placeholder() {
      if (!this.currentAgent) return '请先选择智能体'
      if (!this.chatEnabled) return '该智能体暂不支持平台内对话'
      if (this.allowAttachment) return '输入问题，或点击回形针上传附件（可只发附件），Enter 发送'
      return '输入你的问题，Enter 发送，Shift + Enter 换行'
    }
  },
  watch: {
    agent: {
      handler() {
        this.resetForAgent()
      }
    }
  },
  mounted() {
    if (this.isFixedAgent) {
      this.loadConversations(true)
    } else {
      this.loadAgents()
    }
  },
  beforeDestroy() {
    this.abortStream()
  },
  methods: {
    // ===== 数据加载 =====
    async loadAgents() {
      try {
        const res = await agentService.list({ pageNum: 1, pageSize: 200, status: 'PUBLISHED' })
        this.agents = (res && res.data) || []
        const first = this.agents.find(a => a.chatEnabled !== false) || this.agents[0]
        if (first) {
          this.selectedAgentId = first.id
          this.loadConversations(true)
        }
      } catch (e) {
        this.agents = []
      }
    },

    async loadConversations(reset) {
      if (!this.currentAgent) return
      const token = ++this.conversationToken
      if (reset) {
        this.page = 1
        this.activeId = null
        this.messages = []
      }
      this.loadingConversations = true
      try {
        const res = await agentChatService.listConversations({
          pageNum: this.page,
          pageSize: this.pageSize,
          // 按当前智能体收敛历史，避免「切到 A 却看到 B 的会话」造成误解
          agentId: this.currentAgent.id,
          keyword: this.keyword || undefined
        })
        if (token !== this.conversationToken) return
        const list = (res && res.data) || []
        this.total = (res && res.total) || 0
        this.conversations = reset ? list : this.conversations.concat(list)
        // 自动进入最近一条会话，省一次点击
        if (reset && list.length) {
          this.selectConversation(list[0])
        }
      } catch (e) {
        if (token === this.conversationToken) {
          this.conversations = []
          this.total = 0
        }
      } finally {
        if (token === this.conversationToken) this.loadingConversations = false
      }
    },

    async loadMessages(conversationId) {
      this.loadingMessages = true
      try {
        const res = await agentChatService.messages(conversationId)
        this.messages = (res && res.data) || []
        this.scrollToBottom(true)
      } catch (e) {
        this.messages = []
      } finally {
        this.loadingMessages = false
      }
    },

    // ===== 会话操作 =====
    selectConversation(conversation) {
      if (!conversation || this.streaming) return
      if (this.activeId === conversation.id) return
      this.activeId = conversation.id
      this.messages = []
      this.loadMessages(conversation.id)
    },

    /** 新对话：只清空界面，首问时才真正建会话，避免产生大量空会话 */
    newConversation() {
      if (this.streaming) {
        this.$message.warning('请等待当前回答结束或先停止生成')
        return
      }
      this.activeId = null
      this.messages = []
      this.$nextTick(() => {
        if (this.$refs.composer) this.$refs.composer.focus()
      })
    },

    async ensureConversation() {
      if (this.activeId) return this.activeId
      if (!this.currentAgent) return null
      try {
        const res = await agentChatService.createConversation({
          agentId: this.currentAgent.id,
          agentName: this.currentAgent.agentName
        })
        const conv = res && res.data
        if (!conv) return null
        this.conversations.unshift(conv)
        this.total += 1
        this.activeId = conv.id
        return conv.id
      } catch (e) {
        return null
      }
    },

    async renameConversation(payload) {
      const conv = payload && payload.conversation
      const title = payload && payload.title
      if (!conv || !title) return
      try {
        await agentChatService.renameConversation(conv.id, title)
        this.$set(conv, 'title', title)
        this.$message.success('已重命名')
      } catch (e) {
        // 拦截器已提示
      } finally {
        if (payload.done) payload.done()
      }
    },

    async removeConversation(conversation) {
      if (!conversation) return
      try {
        await agentChatService.removeConversation(conversation.id)
        this.$message.success('已删除')
        if (this.activeId === conversation.id) {
          this.activeId = null
          this.messages = []
        }
        this.loadConversations(true)
      } catch (e) {
        // 拦截器已提示
      }
    },

    clearCurrent() {
      if (!this.activeId) return
      const self = this
      this.$confirm({
        title: '清空会话消息',
        content: '将删除当前会话的全部消息（会话本身保留），确定继续吗？',
        okText: '清空',
        okType: 'danger',
        cancelText: '取消',
        onOk() {
          const conversationId = self.activeId
          return agentChatService.clearMessages(conversationId).then(() => {
            self.messages = []
            const conv = self.conversations.find(c => c.id === conversationId)
            if (conv) {
              self.$set(conv, 'messageCount', 0)
              self.$set(conv, 'lastTime', self.nowText())
            }
            self.$message.success('已清空')
          })
        }
      })
    },

    onSearch(keyword) {
      this.keyword = keyword || ''
      this.loadConversations(true)
    },

    loadMore() {
      if (this.loadingConversations || !this.hasMore) return
      this.page += 1
      this.loadConversations(false)
    },

    onAgentChange() {
      this.loadConversations(true)
    },

    resetForAgent() {
      // 切换智能体时若仍在生成，先中断，避免把上一家的回答写进新会话
      if (this.streaming) {
        this.streamAborted = true
        this.abortStream()
        this.streaming = false
        this.streamingMessageId = null
      }
      this.conversations = []
      this.messages = []
      this.activeId = null
      this.loadConversations(true)
    },

    // ===== 流式对话 =====
    async onSend(text, attachments) {
      if (!this.currentAgent || !this.chatEnabled || this.streaming) return
      const files = attachments || []
      // 允许「只发附件」：Dify 工作流常以文件作为唯一输入
      if (!text && !files.length) return
      if (files.length && !this.allowAttachment) {
        this.$message.warning('该智能体未开启附件上传')
        return
      }
      const conversationId = await this.ensureConversation()
      if (!conversationId) {
        this.$message.error('会话创建失败，请稍后重试')
        return
      }

      const stamp = Date.now()
      const userMessage = {
        id: 'u-' + stamp,
        role: 'USER',
        content: text,
        status: 'SUCCESS',
        // 本地回显附件（后端落库后历史回放同样能取到）
        attachments: files.length ? files.map(f => ({ uploadFileId: f.uploadFileId, fileName: f.fileName })) : null,
        createTime: this.nowText()
      }
      const assistantMessage = {
        id: 'a-' + stamp,
        role: 'ASSISTANT',
        content: '',
        status: 'STREAMING',
        createTime: ''
      }
      this.messages.push(userMessage)
      this.messages.push(assistantMessage)
      this.streamingMessageId = assistantMessage.id
      this.streaming = true
      this.streamAborted = false
      this.scrollToBottom()

      const self = this
      this.streamHandle = agentChatService.streamChat(conversationId, text, files, function (event) {
        self.handleStreamEvent(event, assistantMessage, userMessage)
      })

      this.streamHandle.promise
        .then(function () {
          if (assistantMessage.status === 'STREAMING') {
            // 连接正常结束但没有 done 事件（极端情况）：按成功收尾
            assistantMessage.status = 'SUCCESS'
            assistantMessage.createTime = self.nowText()
          }
        })
        .catch(function (err) {
          const aborted = self.streamAborted || (err && err.name === 'AbortError')
          if (aborted) {
            self.markFailed(assistantMessage, '已停止生成')
            return
          }
          if (assistantMessage.status !== 'STREAMING') return
          const raw = (err && err.message) || ''
          // 网关不支持流式（Failed to fetch / 首包超时 / 返回非 SSE）→ 自动降级为一次性返回
          if (/Failed to fetch|网络请求未到达|超时|不是流式响应|NetworkError|Load failed/i.test(raw)) {
            self.syncFallback(conversationId, text, files, assistantMessage, raw)
            return
          }
          self.markFailed(assistantMessage, raw || '网络异常，回答中断')
          self.$message.error(raw || '对话失败')
        })
        .then(function () {
          self.finishStreaming()
        })
    },

    /**
     * 流式不可用时的兜底：改用一次性接口返回完整答案。
     *
     * 触发条件：fetch 层面失败（网关不支持 SSE/超时/返回非流式），
     * 此时前端拿不到任何增量，只能整段替换占位消息。
     */
    syncFallback(conversationId, question, attachments, assistantMessage, reason) {
      const self = this
      console.warn('[agent-chat] 流式失败，自动降级为非流式：', reason)
      this.$message.warning('流式返回不可用，正在切换为完整返回…')
      agentChatService.chatSync(conversationId, question, attachments)
        .then(function (res) {
          const data = (res && res.data) || {}
          assistantMessage.content = data.answer || ''
          assistantMessage.status = 'SUCCESS'
          assistantMessage.createTime = self.nowText()
          self.$message.info('已使用非流式模式返回结果')
          self.scrollToBottom()
        })
        .catch(function (e2) {
          const msg = (e2 && e2.message) || '回答失败'
          self.markFailed(assistantMessage, msg)
          self.$message.error(msg)
        })
        .then(function () {
          self.finishStreaming()
        })
    },

    handleStreamEvent(event, assistantMessage, userMessage) {
      if (!event || !event.type) return
      if (event.type === 'meta') {
        if (event.conversationId && this.activeId !== event.conversationId) {
          this.activeId = event.conversationId
        }
        if (event.userMessageId) userMessage.id = event.userMessageId
        if (event.title) this.applyConversationTitle(event.conversationId, event.title)
      } else if (event.type === 'chunk') {
        assistantMessage.content += (event.answer || '')
        this.scrollToBottom()
      } else if (event.type === 'done') {
        if (event.messageId) assistantMessage.id = event.messageId
        assistantMessage.status = 'SUCCESS'
        assistantMessage.costMs = event.costMs
        assistantMessage.createTime = this.nowText()
        this.streamingMessageId = null
        this.syncConversationMeta(event.conversationId, 2)
        if (this.agent) notifyUsage(this.agent.id)
      } else if (event.type === 'error') {
        if (event.answer) assistantMessage.content = event.answer
        if (event.messageId) assistantMessage.id = event.messageId
        this.markFailed(assistantMessage, event.message || '回答失败')
        this.$message.error(event.message || '回答失败')
      }
    },

    markFailed(message, reason) {
      if (!message) return
      message.status = 'FAIL'
      message.errorMsg = reason
      message.createTime = message.createTime || this.nowText()
      this.streamingMessageId = null
      this.scrollToBottom()
    },

    onStop() {
      if (!this.streaming) return
      this.streamAborted = true
      this.abortStream()
    },

    abortStream() {
      if (this.streamHandle && typeof this.streamHandle.abort === 'function') {
        this.streamHandle.abort()
      }
      this.streamHandle = null
    },

    finishStreaming() {
      this.streaming = false
      this.streamHandle = null
      this.streamingMessageId = null
      this.scrollToBottom()
    },

    // ===== 会话元信息同步 =====
    applyConversationTitle(conversationId, title) {
      const conv = this.conversations.find(c => c.id === conversationId)
      if (conv) {
        this.$set(conv, 'title', title)
        return
      }
      // 新会话（首问后后端自动命名）：插到历史列表顶部
      if (this.currentAgent) {
        this.conversations.unshift({
          id: conversationId,
          agentId: this.currentAgent.id,
          agentName: this.currentAgent.agentName,
          title: title,
          messageCount: 0,
          lastTime: this.nowText()
        })
        this.total += 1
      }
    },

    syncConversationMeta(conversationId, delta) {
      const conv = this.conversations.find(c => c.id === conversationId)
      if (!conv) return
      this.$set(conv, 'lastTime', this.nowText())
      if (delta) this.$set(conv, 'messageCount', Number(conv.messageCount || 0) + delta)
    },

    // ===== 展示工具 =====
    useSuggestion(text) {
      if (!this.chatEnabled || this.streaming) return
      this.onSend(text)
    },

    scrollToBottom(force) {
      this.$nextTick(() => {
        const el = this.$refs.streamArea
        if (!el) return
        // 用户主动上翻查看历史时不强制拉回底部
        if (!force) {
          const nearBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 160
          if (!nearBottom) return
        }
        el.scrollTop = el.scrollHeight
      })
    },

    nowText() {
      const d = new Date()
      const p = n => (n < 10 ? '0' : '') + n
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) +
        ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds())
    },

    avatarGradient(name) {
      const s = String(name || 'A')
      let h = 0
      for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360
      return 'linear-gradient(135deg, hsl(' + h + ', 68%, 58%), hsl(' + ((h + 45) % 360) + ', 72%, 48%))'
    }
  }
}
</script>

<style scoped>
.agent-chat-view {
  display: flex;
  flex: 1;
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
  max-width: 520px;
}
.chat-head-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
}
.agent-select {
  width: 180px;
  margin-right: 4px;
}
.chat-stream {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 12px 16px 4px;
  background: #fafbfc;
}
.chat-center {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}
.chat-welcome {
  max-width: 620px;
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
  .agent-sub { max-width: 220px; }
  .agent-select { width: 130px; }
}
</style>
