/**
 * 数据治理 - 通用格式化工具
 *
 * 背景（2026-11-06 收敛）：
 *   formatDate 原先在 8 个视图各写一份（资产审批/资产盘点/资产权责/审计日志/分类审计/
 *   治理日历/质量预警/系统设置），默认 pattern、空值与非法值兜底各不相同：
 *     - 部分实现未传 pattern 时会在 `pattern.replace(...)` 处抛 TypeError；
 *     - 部分实现空值返回 '-'，部分返回 ''。
 *   统一到这里，视图只保留一行委托。
 *
 * 说明：不引入 dayjs/moment，保持零依赖；仅支持 YYYY/MM/DD/HH/mm/ss 六个占位符。
 */

const DEFAULT_PATTERN = 'YYYY-MM-DD HH:mm:ss'

/**
 * 通用日期格式化，兼容 moment/dayjs（带 format 方法）、Date、时间戳、字符串
 *
 * @param {*} val - 待格式化值
 * @param {string} [pattern] - 输出格式，占位符支持 YYYY/MM/DD/HH/mm/ss，默认 'YYYY-MM-DD HH:mm:ss'
 * @param {string} [emptyText] - 空值（null/undefined/''/0）时的返回文案，默认 ''
 * @returns {string} 格式化后的字符串；非法日期返回原值字符串
 */
export function formatDate(val, pattern, emptyText) {
  const empty = emptyText === undefined ? '' : emptyText
  if (!val) return empty
  const fmt = pattern || DEFAULT_PATTERN
  // moment/dayjs 等格式化对象优先用其自身实现（保持时区语义）
  if (typeof val.format === 'function') {
    try {
      return val.format(fmt)
    } catch (e) {
      // 落到下面的 Date 分支
    }
  }
  const d = val instanceof Date ? val : new Date(val)
  if (isNaN(d.getTime())) return String(val || '')
  const pad = (n) => String(n).padStart(2, '0')
  const map = {
    YYYY: d.getFullYear(),
    MM: pad(d.getMonth() + 1),
    DD: pad(d.getDate()),
    HH: pad(d.getHours()),
    mm: pad(d.getMinutes()),
    ss: pad(d.getSeconds())
  }
  return fmt.replace(/YYYY|MM|DD|HH|mm|ss/g, (k) => map[k])
}

export default { formatDate }
