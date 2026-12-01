/**
 * 人机交互对话服务（个人交互历史 + 流式对话）
 *
 * 对应后端 /api/form/agent-chat/*，取代此前「iframe 直连智能体地址」：
 *   · 会话与消息都在平台内落库，按当前登录用户隔离；
 *   · 回答通过 SSE 逐段下发，前端边收边渲染。
 */
import { get, post, put, del, TIMEOUT } from '../utils/request'
import { streamPost } from '../utils/sse'

export default {
  /**
   * 我的会话分页列表（个人交互历史）。
   * @param {Object} params { pageNum, pageSize, agentId, keyword }
   */
  listConversations(params) {
    return get('/agent-chat/conversations', params)
  },

  /** 新建会话（默认标题「新对话」，首问后由后端自动替换） */
  createConversation(data) {
    return post('/agent-chat/conversations', data)
  },

  /** 会话重命名 */
  renameConversation(id, title) {
    return put(`/agent-chat/conversations/${id}`, { title })
  },

  /** 删除会话（逻辑删除，连带清空消息） */
  removeConversation(id) {
    return del(`/agent-chat/conversations/${id}`)
  },

  /** 清空会话消息（保留会话本身） */
  clearMessages(id) {
    return del(`/agent-chat/conversations/${id}/messages`)
  },

  /** 会话消息（历史回放）；_t 防缓存，切账号后不命中上一个人的历史 */
  messages(id) {
    return get(`/agent-chat/conversations/${id}/messages`, { _t: Date.now() })
  },

  /**
   * 流式对话。
   *
   * @param {number} conversationId 会话 ID
   * @param {string} question 用户提问
   * @param {Function} onEvent 事件回调（meta / chunk / done / error）
   * @param {AbortSignal} signal 中断信号
   * @returns {{ promise: Promise<void>, abort: Function }}
   */
  streamChat(conversationId, question, onEvent, signal) {
    return streamPost(`/agent-chat/conversations/${conversationId}/chat`, { question }, { onEvent, signal })
  },

  /**
   * 非流式对话（兜底）。
   *
   * 内网网关不支持 SSE 时，流式请求会直接 Failed to fetch；
   * 此时改走该接口，一次拿到完整回答，会话与消息仍正常落库。
   */
  chatSync(conversationId, question) {
    // 不设超时上限：阻塞模式要等模型把完整答案生成完，耗时不可预估。
    // 传 timeout: 0 同时会让该请求绕过并发池（见 utils/request.js 的 post 实现）。
    return post(`/agent-chat/conversations/${conversationId}/chat-sync`, { question }, { timeout: TIMEOUT.NONE })
  }
}
