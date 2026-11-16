/**
 * 流式问答（SSE over POST）
 * 浏览器 axios 不支持流式响应，这里用 fetch + ReadableStream 手写分帧；
 * 事件协议与后端保持一致：step / sql / result / error（data 为 JSON）。
 */
import { currentUserId, currentUserName, currentDeptId } from './userContext'

function parseSseFrame(frame) {
  const lines = frame.split('\n')
  let event = 'message'
  let data = ''
  for (const line of lines) {
    if (line.startsWith('event:')) {
      event = line.slice(6).trim()
    } else if (line.startsWith('data:')) {
      data += line.slice(5).trim()
    }
  }
  return { event, data }
}

function authHeaders() {
  const headers = { 'Content-Type': 'application/json; charset=utf-8' }
  const uid = currentUserId()
  if (uid) headers['X-User-Id'] = encodeURIComponent(uid)
  const uname = currentUserName()
  if (uname) headers['X-User-Name'] = encodeURIComponent(uname)
  const dept = currentDeptId()
  if (dept) headers['X-Dept-Id'] = encodeURIComponent(dept)
  return headers
}

export async function askStream(question, sessionId, handlers, signal, appendUser) {
  const body = { question, sessionId }
  if (appendUser === false) body.appendUser = false
  const resp = await fetch('/api/form/chatbi-chat/ask/stream', {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify(body),
    signal
  })
  if (!resp.ok || !resp.body) {
    throw new Error('HTTP ' + resp.status)
  }
  const reader = resp.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let buffer = ''
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    let idx
    while ((idx = buffer.indexOf('\n\n')) >= 0) {
      const frame = buffer.slice(0, idx)
      buffer = buffer.slice(idx + 2)
      const { event, data } = parseSseFrame(frame)
      if (data && handlers[event]) {
        handlers[event](JSON.parse(data))
      }
    }
  }
}

export default { askStream }
