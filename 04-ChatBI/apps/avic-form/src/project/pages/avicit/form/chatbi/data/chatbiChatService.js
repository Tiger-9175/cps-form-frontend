/** 问数接口（普通 REST；流式见 utils/sse.js） */
import { get, post } from '../utils/request'

/** 语义资产摘要（替代原 /api/schema/tables） */
export function fetchSummary() {
  return get('/chatbi-chat/summary')
}

/** 同步问答（SSE 失败时降级） */
export function askSync(question, sessionId, appendUser) {
  const body = { question, sessionId }
  if (appendUser === false) body.appendUser = false
  return post('/chatbi-chat/ask', body)
}

/** 清空服务端会话上下文 */
export function clearChat(sessionId) {
  return post('/chatbi-chat/clear', { sessionId })
}

/** 停止生成（服务端在检查点中断） */
export function cancelChat(sessionId) {
  return post('/chatbi-chat/cancel', { sessionId })
}

/** 基于已落库结果生成结论摘要（需启用大模型） */
export async function summarizeMessage(messageId) {
  const res = await post('/chatbi-chat/summarize', { messageId })
  return res.data || {}
}
