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
   * 上传对话附件（转发到智能体绑定的 Dify /files/upload）。
   *
   * 只有智能体开启「允许上传附件」时后端才受理；返回 { uploadFileId, fileName, fileType, size }，
   * uploadFileId 随后作为 files[].upload_file_id 随提问提交。
   */
  uploadFile(agentId, file) {
    const formData = new FormData()
    formData.append('agentId', agentId)
    formData.append('file', file)
    // 大文件上传耗时不固定；同时绕过并发池，避免长时间占用对话/列表请求的连接名额
    return post('/agent-chat/files/upload', formData, { timeout: TIMEOUT.HEAVY, skipSlot: true })
  },

  /**
   * 流式对话。
   *
   * @param {number} conversationId 会话 ID
   * @param {string} question 用户提问
   * @param {Array} attachments 附件（[{uploadFileId, fileName}]），可空
   * @param {Function} onEvent 事件回调（meta / chunk / done / error）
   * @param {AbortSignal} signal 中断信号
   * @returns {{ promise: Promise<void>, abort: Function }}
   */
  streamChat(conversationId, question, attachments, onEvent, signal) {
    const body = { question }
    if (attachments && attachments.length) body.attachments = attachments
    return streamPost(`/agent-chat/conversations/${conversationId}/chat`, body, { onEvent, signal })
  },

  /**
   * 非流式对话（兜底）。
   *
   * 内网网关不支持 SSE 时，流式请求会直接 Failed to fetch；
   * 此时改走该接口，一次拿到完整回答，会话与消息仍正常落库。
   */
  chatSync(conversationId, question, attachments) {
    const body = { question }
    if (attachments && attachments.length) body.attachments = attachments
    // 不设超时上限：阻塞模式要等模型把完整答案生成完，耗时不可预估。
    // 传 timeout: 0 同时会让该请求绕过并发池（见 utils/request.js 的 post 实现）。
    return post(`/agent-chat/conversations/${conversationId}/chat-sync`, body, { timeout: TIMEOUT.NONE })
  }
}
