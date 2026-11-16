/**
 * 分页结果归一化工具
 *
 * 后端 ApiResponse 结构为
 *   { success, message, data: PageResult, total, pageNum, pageSize }
 * 其中 data 是 PageResult { items, total, pageNum, pageSize, totalPages }，
 * 信封层另有 total / pageNum / pageSize（基线 §2.3-①）。
 *
 * 用法：
 *   const res = await post('/result-query/page', payload)
 *   const { data, total } = normalizePage(res)   // data: 行数组, total: 总条数
 */

export function normalizePage(res) {
  if (!res) return { data: [], total: 0 }

  const raw = res.data

  // 形态 1：data 本身就是数组
  if (Array.isArray(raw)) {
    const total = (res.total != null ? res.total : raw.length)
    return { data: raw, total: total }
  }

  // 形态 2：data 是 PageResult 对象（字段名 items）
  if (raw && typeof raw === 'object') {
    const list = Array.isArray(raw.items) ? raw.items : (Array.isArray(raw.list) ? raw.list : null)
    if (list) {
      // ★ 以信封层 total 为准（契约 §7.2）
      const total = (res.total != null ? res.total : (raw.total != null ? raw.total : list.length))
      return { data: list, total: total }
    }
  }

  return { data: [], total: (res.total != null ? res.total : 0) }
}

export default normalizePage
