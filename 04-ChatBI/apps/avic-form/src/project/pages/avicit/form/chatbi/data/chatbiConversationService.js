/** 服务端会话历史与回答反馈 */
import { get, post, put, del } from '../utils/request'

export async function fetchConversations(keyword) {
  const res = await get('/chatbi-conversation/list', keyword ? { keyword } : {})
  return res.data || []
}

export async function createConversation(title) {
  const res = await post('/chatbi-conversation', { title: title || '新对话' })
  return res.data
}

export async function renameConversation(id, title) {
  return put(`/chatbi-conversation/${id}`, { title })
}

export async function removeConversation(id) {
  return del(`/chatbi-conversation/${id}`)
}

export async function clearMessages(id) {
  return del(`/chatbi-conversation/${id}/messages`)
}

/** 回退：删除该消息及其之后的消息（编辑/重新生成） */
export async function deleteFromMessage(conversationId, messageId) {
  return del(`/chatbi-conversation/${conversationId}/messages/${messageId}`)
}

export async function fetchMessages(id) {
  const res = await get(`/chatbi-conversation/${id}/messages`)
  return res.data || []
}

export async function submitFeedback(messageId, rating, comment) {
  return post('/chatbi-conversation/feedback', { messageId, rating, comment })
}

/** 生成只读结果分享 token */
export async function createShare(messageId) {
  const res = await post(`/chatbi-share/message/${messageId}`, {})
  return res.data || {}
}

/** 读取分享快照（无需登录） */
export async function fetchShare(token) {
  const res = await get(`/chatbi-share/${encodeURIComponent(token)}`)
  return res.data || {}
}
