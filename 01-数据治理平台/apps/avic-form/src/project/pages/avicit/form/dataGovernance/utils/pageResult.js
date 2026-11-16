/**
 * 分页结果归一化工具
 *
 * 背景（2026-09-01 修复）：
 *   后端 BaseController.successPage() 返回的 ApiResponse 结构为
 *     { success, message, data: PageResult, total, pageNum, pageSize }
 *   其中 data 是 PageResult 对象 { items, total, pageNum, pageSize, totalPages, list }，
 *   而 mock 模式与各页面期望的是「data 就是数组」。
 *
 *   这导致切换到真实接口后，页面里 (res.data || []).map(...) 拿到的是对象而非数组，
 *   直接抛 TypeError，列表页渲染不出任何数据——且因为接口本身返回 200，
 *   故障表现为"页面空白/无数据"而非报错，极难定位。
 *
 * 用法：
 *   const res = await get('/xxx/page', { pageNum, pageSize })
 *   return normalizePage(res)   // → { data: [...], total: n }
 *
 * 本函数同时兼容三种返回形态，便于后端逐步对齐：
 *   1) data 本身就是数组（部分接口直接返回列表）
 *   2) data 是 PageResult，取 items
 *   3) data 是 PageResult，取 list（PageResult 的兼容 getter）
 */

export function normalizePage (res) {
  if (!res) return { data: [], total: 0 }

  const raw = res.data

  // 形态 1：data 已是数组
  if (Array.isArray(raw)) {
    const total = (res.total != null ? res.total : (raw.total != null ? raw.total : raw.length))
    return { data: raw, total: total }
  }

  // 形态 2/3：data 是 PageResult 对象
  if (raw && typeof raw === 'object') {
    const list = Array.isArray(raw.items) ? raw.items : (Array.isArray(raw.list) ? raw.list : null)
    if (list) {
      const total = (raw.total != null ? raw.total : (res.total != null ? res.total : list.length))
      return { data: list, total: total }
    }
  }

  // 兜底：没有可识别的列表
  return { data: [], total: (res.total != null ? res.total : 0) }
}

export default normalizePage
