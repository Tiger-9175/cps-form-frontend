import { defineStore } from 'pinia'
import { askStream } from '../utils/sse'
import { askSync, clearChat, cancelChat, fetchSummary } from '../data/chatbiChatService'
import {
  fetchConversations,
  createConversation,
  renameConversation,
  removeConversation,
  fetchMessages,
  clearMessages,
  deleteFromMessage,
  submitFeedback
} from '../data/chatbiConversationService'

/**
 * 服务端会话存储（P0）
 * - 会话/消息由后端持久化，前端只维护当前会话的消息视图
 * - 会话ID仍作为后端多轮上下文 sessionId
 * - 结果 JSON 快照支持刷新后还原图表/表格/可信度信息
 */
function nowIso() {
  return new Date().toISOString()
}

export const useChatStore = defineStore('chatbi-chat', {
  state: () => ({
    conversations: [],
    currentId: '',
    messages: [],
    asking: false,
    abortController: null,
    loadingConversations: false,
    loadingMessages: false,
    summary: { metricCount: 0, apiCount: 0 },
    summaryLoaded: false
  }),

  getters: {
    currentConversation(state) {
      return state.conversations.find(c => c.id === state.currentId) || null
    }
  },

  actions: {
    async loadConversations() {
      this.loadingConversations = true
      try {
        const list = await fetchConversations()
        this.conversations = (list || []).map(c => ({
          ...c,
          messageCount: c.messageCount || 0
        }))
        if (!this.currentId || !this.conversations.some(c => c.id === this.currentId)) {
          if (this.conversations.length) {
            this.currentId = this.conversations[0].id
            await this.loadMessages(this.currentId)
          } else {
            this.currentId = ''
            this.messages = []
          }
        }
      } catch (e) {
        console.error('load conversations failed:', e)
      } finally {
        this.loadingConversations = false
      }
    },

    async createConversation(title) {
      const c = await createConversation(title)
      const conversation = { ...c, messageCount: 0 }
      this.conversations.unshift(conversation)
      this.currentId = conversation.id
      this.messages = []
      return conversation
    },

    async ensureConversation() {
      if (this.currentId) {
        const existing = this.currentConversation
        if (existing) return existing
      }
      return this.createConversation()
    },

    async switchConversation(id) {
      if (!id || id === this.currentId) return
      this.currentId = id
      await this.loadMessages(id)
    },

    async loadMessages(id) {
      this.loadingMessages = true
      try {
        const list = await fetchMessages(id)
        this.messages = (list || []).map(m => this.mapMessage(m))
      } catch (e) {
        console.error('load messages failed:', e)
        this.messages = []
      } finally {
        this.loadingMessages = false
      }
    },

    mapMessage(m) {
      if (m.role === 'user') {
        return {
          id: m.id,
          resultId: null,
          role: 'user',
          text: m.content,
          time: m.createTime,
          status: 'done'
        }
      }
      let result = null
      try {
        result = m.resultJson ? JSON.parse(m.resultJson) : null
      } catch (e) {
        result = null
      }
      return {
        id: m.id,
        resultId: m.id,
        role: 'assistant',
        time: m.createTime,
        status: m.status === 'failed' ? 'failed' : 'done',
        steps: [],
        sql: result ? result.sql : null,
        thought: result ? result.thought : null,
        result,
        error: m.status === 'failed' ? m.content : null,
        displayType: result ? result.chartType : null,
        summary: result ? result.summary : null,
        feedbackRating: m.feedbackRating || null
      }
    },

    async renameConversation(id, title) {
      await renameConversation(id, title)
      const c = this.conversations.find(x => x.id === id)
      if (c) c.title = title
    },

    async deleteConversation(id) {
      await removeConversation(id)
      clearChat(id).catch(() => {})
      const idx = this.conversations.findIndex(c => c.id === id)
      if (idx >= 0) this.conversations.splice(idx, 1)
      if (this.currentId === id) {
        this.currentId = this.conversations.length ? this.conversations[0].id : ''
        if (this.currentId) await this.loadMessages(this.currentId)
        else this.messages = []
      }
    },

    async loadSummary() {
      if (this.summaryLoaded) return
      try {
        const res = await fetchSummary()
        this.summary = res.data || this.summary
        this.summaryLoaded = true
      } catch (e) {
        console.error('load summary failed:', e)
      }
    },

    async ask(question, options = {}) {
      const text = (question || '').trim()
      if (!text || this.asking) return
      const appendUser = options.appendUser !== false
      this.asking = true
      let conv
      try {
        conv = options.conversation || await this.ensureConversation()
      } catch (e) {
        this.asking = false
        throw e
      }

      const now = nowIso()
      if (appendUser) {
        this.messages.push({
          id: 'u-' + Date.now(),
          role: 'user',
          text,
          time: now,
          status: 'done'
        })
      }
      const msg = {
        id: 'a-' + Date.now(),
        resultId: null,
        role: 'assistant',
        time: now,
        status: 'pending',
        steps: [],
        sql: null,
        thought: null,
        result: null,
        error: null,
        displayType: null,
        feedbackRating: null
      }
      this.messages.push(msg)
      if (appendUser) this.prepareConversation(conv.id, text)
      else this.touchConversation(conv.id, now)

      this.abortController = typeof AbortController !== 'undefined' ? new AbortController() : null
      const signal = this.abortController ? this.abortController.signal : undefined

      const handlers = {
        step: d => {
          msg.steps.push(d)
        },
        sql: d => {
          msg.sql = d.sql
          msg.thought = d.thought
        },
        result: d => {
          msg.result = d
          msg.status = d.success ? 'done' : 'failed'
          msg.error = d.success ? null : d.error
          msg.displayType = d.success ? d.chartType : null
          msg.thought = d.thought || msg.thought
          msg.time = nowIso()
          msg.resultId = d.messageId || null
          // 回填用户消息的服务端 ID，供“编辑”回退
          if (d.userMessageId) {
            const idx = this.messages.indexOf(msg)
            for (let i = idx - 1; i >= 0; i--) {
              if (this.messages[i].role === 'user') {
                this.messages[i].id = d.userMessageId
                break
              }
            }
          }
          this.asking = false
          this.abortController = null
          this.touchConversation(conv.id, msg.time)
          conv.messageCount = this.messages.length
        },
        error: d => {
          msg.status = 'failed'
          msg.error = d && d.message ? d.message : '服务异常'
          msg.time = nowIso()
          this.asking = false
          this.abortController = null
          this.touchConversation(conv.id, msg.time)
          conv.messageCount = this.messages.length
        }
      }

      askStream(text, conv.id, handlers, signal, appendUser).catch(async e => {
        if (e && (e.name === 'AbortError' || /aborted/i.test(e.message || ''))) {
          // 停止生成：状态由 stop() 标记，不再降级
          return
        }
        // SSE 不可用时降级为同步接口
        console.warn('SSE failed, fallback to sync:', e)
        try {
          const res = await askSync(text, conv.id, appendUser)
          handlers.result(res.data || { success: false, error: res.message })
        } catch (e2) {
          handlers.error({ message: e2.message })
        }
      })
    },

    /** 停止生成：通知服务端取消 + 中断 SSE + 标记当前回答 */
    stop() {
      if (!this.asking) return
      const conv = this.currentConversation
      if (conv) cancelChat(conv.id).catch(() => {})
      if (this.abortController) {
        this.abortController.abort()
        this.abortController = null
      }
      for (let i = this.messages.length - 1; i >= 0; i--) {
        const m = this.messages[i]
        if (m.role === 'assistant' && m.status === 'pending') {
          m.status = 'failed'
          m.error = '已停止生成'
          m.time = nowIso()
          break
        }
      }
      this.asking = false
    },

    /** 覆盖式重新生成：删除旧回答，保留原用户问题，重新执行 */
    async regenerate(msg) {
      if (this.asking || !msg) return
      const conv = this.currentConversation
      if (!conv) return
      const idx = this.messages.indexOf(msg)
      if (idx < 0) return
      let question = ''
      for (let i = idx - 1; i >= 0; i--) {
        if (this.messages[i].role === 'user') {
          question = this.messages[i].text
          break
        }
      }
      if (!question) question = (msg.result && msg.result.question) || ''
      if (!question) throw new Error('未找到对应的原始问题')
      const messageId = msg.resultId || (typeof msg.id === 'number' ? msg.id : null)
      if (messageId) {
        await deleteFromMessage(conv.id, messageId)
      }
      this.messages.splice(idx)
      conv.messageCount = this.messages.length
      await this.ask(question, { appendUser: false, conversation: conv })
    },

    /** 编辑用户问题：删除该问题及之后的回答，返回文本供输入框回填 */
    async editMessage(msg) {
      if (this.asking || !msg || msg.role !== 'user') return ''
      const conv = this.currentConversation
      if (!conv) return ''
      const idx = this.messages.indexOf(msg)
      if (idx < 0) return ''
      const messageId = typeof msg.id === 'number' ? msg.id : null
      if (messageId) {
        await deleteFromMessage(conv.id, messageId)
      }
      this.messages.splice(idx)
      if (this.messages.length === 0) {
        conv.title = '新对话'
      }
      conv.messageCount = this.messages.length
      return msg.text
    },

    prepareConversation(id, question) {
      const c = this.conversations.find(x => x.id === id)
      if (!c) return
      if (!c.title || c.title === '新对话') {
        c.title = question.length > 30 ? question.slice(0, 30) + '…' : question
      }
      c.lastTime = nowIso()
      c.messageCount = this.messages.length
      this.moveToTop(id)
    },

    touchConversation(id, time) {
      const c = this.conversations.find(x => x.id === id)
      if (c) {
        c.lastTime = time
        this.moveToTop(id)
      }
    },

    moveToTop(id) {
      const idx = this.conversations.findIndex(c => c.id === id)
      if (idx > 0) {
        const [c] = this.conversations.splice(idx, 1)
        this.conversations.unshift(c)
      }
    },

    async feedback(msg, rating) {
      const messageId = msg.resultId
        || (msg.result && msg.result.messageId)
        || (typeof msg.id === 'number' ? msg.id : null)
      if (!messageId) {
        throw new Error('消息尚未保存，暂不能反馈')
      }
      const prev = msg.feedbackRating
      msg.feedbackRating = rating
      try {
        await submitFeedback(messageId, rating)
      } catch (e) {
        msg.feedbackRating = prev
        throw e
      }
    },

    async clear() {
      const conv = this.currentConversation
      if (!conv) return
      await clearMessages(conv.id)
      this.messages = []
      conv.title = '新对话'
      conv.messageCount = 0
      clearChat(conv.id).catch(() => {})
    }
  }
})
