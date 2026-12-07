/**
 * 智能体市场前端数据服务
 * 提供智能体列表、详情、注册（绑定 Dify 应用）、上下架与试对话能力。
 */
import { get, post, put, del } from '../utils/request'

export default {
  /** 智能体分页列表（支持 publisherId 过滤，用于「我的智能体」） */
  list(params) {
    return get('/agent-market/list', params)
  },

  /** 智能体详情 */
  detail(id) {
    return get(`/agent-market/detail/${id}`)
  },

  marketSettings(id) {
    return get('/agent-market/market-settings', id == null ? {} : { id })
  },

  /**
   * 用量看板（仅管理端）。
   *
   * <p>params 支持：days / startDate / endDate / agentId / channel / status。
   * 兼容旧调用：直接传数字时按天数处理。</p>
   */
  stats(params) {
    const query = typeof params === 'number' || params == null
      ? { days: params || 7 }
      : Object.assign({ days: 7 }, params)
    return get('/agent-market/stats', query)
  },

  /** 看板明细表（服务端分页） */
  statsRecords(params) {
    return get('/agent-market/stats/records', params)
  },

  /** 看板明细导出（最多 5000 条） */
  statsExport(params) {
    return get('/agent-market/stats/export', params)
  },

  /** 用量周报（管理端）：返回可直接复制的文本结论 */
  statsWeekly(params) {
    return get('/agent-market/stats/weekly', params)
  },

  /** 重算日汇总（管理端，幂等） */
  statsRebuild(days) {
    return post('/agent-market/stats/rebuild', null, { params: { days: days || 30 } })
  },

  /** 注册智能体（将 Dify 已发布应用绑定到市场） */
  register(data) {
    return post('/agent-market/register', data)
  },

  /** 编辑智能体 */
  update(id, data) {
    return put(`/agent-market/${id}`, data)
  },

  /** 删除智能体 */
  remove(id) {
    return del(`/agent-market/${id}`)
  },

  /** 发布智能体 */
  publish(id) {
    return post(`/agent-market/${id}/publish`)
  },

  /** 下架智能体 */
  offline(id) {
    return post(`/agent-market/${id}/offline`)
  },

  /** 试对话（阻塞模式，返回完整 answer） */
  chatBlocking(id, question) {
    return post(`/agent-market/${id}/chat-blocking`, { question })
  },

  /** 记录使用次数（用户通过 iframe 打开智能体使用时调用） */
  use(id) {
    return post(`/agent-market/${id}/use`)
  },

  /** 收藏智能体（幂等） */
  favorite(id) {
    return post(`/agent-market/${id}/favorite`)
  },

  /** 取消收藏智能体（幂等） */
  unfavorite(id) {
    return post(`/agent-market/${id}/unfavorite`)
  },

  /** 是否已收藏（_t 防缓存：切账号后避免命中上一个账号的缓存响应） */
  favoriteStatus(id) {
    return get(`/agent-market/${id}/favorite-status`, { _t: Date.now() })
  },

  /** 我的收藏列表（_t 防缓存：同上） */
  myFavorites() {
    return get('/agent-market/my-favorites', { _t: Date.now() })
  },

  /**
   * 当前用户在智能体市场的身份与权限。
   * 管理页据此决定是否使用全量视图（scope=all）与控制按钮显隐。
   */
  me() {
    return get('/agent-market/me', { _t: Date.now() })
  },

  /** 提交评分评论（rating 1~5，content 可选） */
  review(id, data) {
    return post(`/agent-market/${id}/review`, data)
  },

  /** 评论列表（分页，按交互数排序，TOP10） */
  reviews(id, params) {
    return get(`/agent-market/${id}/reviews`, params)
  },

  /** 某条顶级评论的回复列表 */
  reviewReplies(agentId, reviewId) {
    return get(`/agent-market/${agentId}/reviews/${reviewId}/replies`)
  },

  /** 标签（分类）列表 */
  listTags() {
    return get('/agent-market/tags')
  },

  /** 新增标签（分类），仅管理端 */
  addTag(tagName) {
    return post('/agent-market/tags', { tagName })
  },

  /** 删除标签（分类），仅管理端 */
  deleteTag(id) {
    return del(`/agent-market/tags/${id}`)
  },

  /** 更新标签（重命名 / 调整排序），仅管理端 */
  updateTag(id, data) {
    return put(`/agent-market/tags/${id}`, data)
  }
}
