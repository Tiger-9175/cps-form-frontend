/**
 * 卡片运行状态（可用 / 较忙 / 已满 / 离线）展示口径。
 *
 * <p>状态由平台「智能体超市」按算力槽位算出，前端只负责把它翻译成角标与一句话提示，
 * <b>不自己拿占用率猜阈值</b>——否则会出现「后端放行、前端拦人」的矛盾。
 * 唯一允许拦人的字段是 {@code blocked}。</p>
 */

/** 状态 → 角标短文案 */
const STATE_TEXT = {
  ok: '可用',
  busy: '较忙',
  full: '已满',
  offline: '离线',
  unknown: '状态未知'
}

/** 列表 → { code: capacity } */
export function toCapacityMap (list) {
  const map = {}
  ;(Array.isArray(list) ? list : []).forEach(item => {
    if (item && item.code) {
      map[item.code] = item
    }
  })
  return map
}

/** 角标样式类：is-ok / is-busy / is-full / is-offline / is-unknown */
export function capacityClass (cap) {
  return 'is-' + ((cap && cap.state) || 'unknown')
}

/** 角标文案 */
export function capacityLabel (cap) {
  return STATE_TEXT[(cap && cap.state) || 'unknown'] || '状态未知'
}

/** 是否允许进入：只看后端给的 blocked，不自己判断 */
export function isBlocked (cap) {
  return !!(cap && cap.blocked === true)
}

/** 把秒数说成人话 */
export function durationText (seconds) {
  const s = Number(seconds)
  if (!s || s <= 0) return ''
  if (s < 60) return s + ' 秒'
  const m = Math.round(s / 60)
  return m + ' 分钟'
}

/** 较忙提示：进得去，但会慢 */
export function busyMessage (cap, name) {
  const eta = durationText(cap && cap.etaSeconds)
  return (name || '该应用') + '当前较忙，进入后响应可能变慢' + (eta ? '（预计 ' + eta + ' 后缓解）' : '')
}

/** 已满提示：照常进入，但先说清楚要排队 */
export function queueHint (cap, name) {
  const eta = durationText(cap && cap.etaSeconds)
  const waiting = (cap && cap.waiting) || 0
  return (name || '该应用') + '当前算力已满'
    + (waiting > 0 ? '，前面还有 ' + waiting + ' 个任务在排队' : '')
    + (eta ? '，预计等待 ' + eta : '')
    + '。可以继续等待，也可以稍后再来。'
}
