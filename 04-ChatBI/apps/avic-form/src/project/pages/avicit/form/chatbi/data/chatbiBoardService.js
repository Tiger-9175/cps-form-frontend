/** 我的看板接口（后端统一信封，这里返回业务数据） */
import { get, post, put, del } from '../utils/request'

export async function fetchBoards() {
  const res = await get('/chatbi-board/list')
  return res.data || []
}

export async function fetchBoardItems(boardId) {
  const res = await get(`/chatbi-board/${boardId}/items`)
  return res.data || []
}

export async function addBoardItem(payload) {
  const res = await post('/chatbi-board/item', payload)
  return res.data
}

export async function deleteBoardItem(itemId) {
  return del(`/chatbi-board/item/${itemId}`)
}

export async function updateBoardItem(itemId, chartType, payloadJson) {
  return put(`/chatbi-board/item/${itemId}`, { chartType, payloadJson })
}

/** 生成只读看板分享 token */
export async function createBoardShare(boardId) {
  const res = await post(`/chatbi-board-share/board/${boardId}`, {})
  return res.data || {}
}

/** 读取看板分享快照 */
export async function fetchBoardShare(token) {
  const res = await get(`/chatbi-board-share/${encodeURIComponent(token)}`)
  return res.data || {}
}
