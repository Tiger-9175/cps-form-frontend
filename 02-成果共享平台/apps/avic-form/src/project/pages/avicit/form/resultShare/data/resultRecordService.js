/**
 * 成果记录数据服务（动态列表 / 检索 / 详情 / CRUD / 回收站 / 导出 / 操作日志）
 * 接口契约：架构设计 §7.1 #20-29、#41-42；响应结构见 §7.2
 */
import { get, post, put, del, postBlob, postForm, BASE_URL } from '../utils/request'
import { normalizePage } from '../utils/pageResult'

const RECORD_URL = '/result-record/'
const QUERY_URL = '/result-query/'
const LOG_URL = '/result-operation-log/'

/**
 * 判断是否为 Blob —— 不能用 instanceof。
 *
 * ★ 打包部署后该页面常运行在微前端/iframe 沙箱里，XHR 返回的 Blob 属于另一个
 *   JS realm，`res instanceof Blob` 恒为 false，于是正常的文件流被误判成
 *   "未收到文件流"（内网已实测）。Object.prototype.toString 跨 realm 判断可靠。
 */
function isBlobLike(res) {
  return !!res && Object.prototype.toString.call(res) === '[object Blob]'
}

/** 业务错误对象（视图层按 __rsBiz 直接提示 message） */
function bizError(msg) {
  const err = new Error(msg)
  err.__rsBiz = true
  return err
}

/**
 * 校验二进制响应确实是 xlsx，并把后端的错误信封转成可提示异常。
 *
 * ★ 后端用 HttpServletResponse 直接写流；出错时由全局异常处理器返回 JSON，
 *   但 axios 设了 responseType='blob'，收到的仍然是一个 Blob —— 不判断就会把
 *   一段 JSON 当成 Excel 存盘（或存成 0 字节空文件），用户看到的是
 *   "下载了但打不开"，比直接报错更难排查。
 */
async function ensureXlsxBlob(res, fallbackMsg) {
  const blob = isBlobLike(res) ? res : (res && res.data)
  if (!blob) {
    throw bizError(fallbackMsg + '：未收到文件流')
  }
  if (blob.type && blob.type.indexOf('json') !== -1) {
    let msg = fallbackMsg
    try {
      const j = JSON.parse(await blob.text())
      msg = j.errorDesc || j.message || msg
    } catch (e) { /* 保持默认文案 */ }
    throw bizError(msg)
  }
  if (!blob.size) {
    throw bizError(fallbackMsg + '：文件内容为空，请检查后端日志或反向代理配置')
  }
  return blob
}

/**
 * 尽力从二进制响应中识别后端 JSON 错误信封；识别不了就返回 null（不阻断下载）。
 *
 * 与 ensureXlsxBlob 的区别：这个函数"宁可放过、不可误杀"。打包部署后二进制响应
 * 可能因跨 realm / 网关改写 Content-Type 而拿不到可识别的 Blob，此时正常文件
 * 不应被当成失败——真正的下载交给原生导航（隐藏 iframe）兜底。
 */
async function detectServerError(res) {
  const payload = isBlobLike(res)
    ? res
    : (res && res.data !== undefined ? res.data : res)
  if (!payload) return null

  // 普通 JSON 信封（如平台把错误包成对象直接返回）
  if (!isBlobLike(payload) && typeof payload === 'object'
    && Object.prototype.toString.call(payload) !== '[object ArrayBuffer]'
    && !ArrayBuffer.isView(payload)) {
    if (payload.success === false || payload.success === 0) {
      return bizError(payload.message || payload.errorDesc || '模板下载失败')
    }
    if (payload.errorDesc) return bizError(String(payload.errorDesc))
    if (payload.retCode != null && String(payload.retCode) !== '200' && !payload.data) {
      return bizError(payload.message || payload.errorDesc || '模板下载失败')
    }
    return null
  }

  let text = null
  try {
    if (isBlobLike(payload)) {
      const type = (payload.type || '').toLowerCase()
      // 明确的 xlsx/octet-stream 且非空 → 正常文件，无需读内容
      if (type.indexOf('json') === -1 && payload.size > 0) return null
      text = await payload.text()
    } else if (typeof payload === 'string') {
      text = payload
    } else if (Object.prototype.toString.call(payload) === '[object ArrayBuffer]') {
      text = new TextDecoder('utf-8').decode(new Uint8Array(payload))
    } else if (ArrayBuffer.isView(payload)) {
      text = new TextDecoder('utf-8').decode(payload)
    }
  } catch (e) {
    return null
  }

  if (!text) return null
  const t = text.trim()
  if (t.charAt(0) !== '{' && t.charAt(0) !== '[') return null
  try {
    const j = JSON.parse(t)
    if (j && (j.errorDesc || j.message || j.success === false
      || (j.retCode != null && String(j.retCode) !== '200' && !j.data))) {
      return bizError(j.errorDesc || j.message || '模板下载失败')
    }
  } catch (e) { /* 不是合法 JSON → 不当作业务错误 */ }
  return null
}

/**
 * 触发浏览器下载（<a download> + blob）。
 *
 * ★ 兼容性处理（内网部署时踩过）：
 *   1) IE / Edge 旧内核不支持 a.download，必须走 msSaveOrOpenBlob，否则点了完全没反应；
 *   2) 不能立即 revokeObjectURL、也不能点击后立刻移除锚点 —— 部分浏览器（旧版 Chromium、
 *      受管控的国产内核）会把刚开始的下载中断，现象同样是"点了没反应"；这里延迟释放；
 *   3) 微前端 / iframe 场景下 a.download 可能被宿主拦截，失败后退化为 window.open。
 */
function saveBlob(blob, fileName) {
  if (window.navigator && window.navigator.msSaveOrOpenBlob) {
    window.navigator.msSaveOrOpenBlob(blob, fileName)
    return
  }
  const url = window.URL.createObjectURL(blob)
  let clicked = false
  try {
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.style.display = 'none'
    document.body.appendChild(a)
    a.click()
    // 锚点延迟移除：立即 removeChild 会让部分内核对刚发起的下载"失忆"
    setTimeout(function () {
      if (a.parentNode) a.parentNode.removeChild(a)
    }, 1000)
    clicked = true
  } catch (e) {
    clicked = false
  }
  if (!clicked) {
    window.open(url, '_blank')
  }
  setTimeout(function () { window.URL.revokeObjectURL(url) }, 10000)
}

/** 拼接可直接交给浏览器下载的地址（与 axios 实例共用 BASE_URL） */
function nativeFileUrl(path, params) {
  const q = params || {}
  const qs = Object.keys(q)
    .filter(function (k) { return q[k] !== undefined && q[k] !== null && q[k] !== '' })
    .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(q[k]) })
    .join('&')
  if (!qs) return BASE_URL + path
  return BASE_URL + path + (path.indexOf('?') === -1 ? '?' : '&') + qs
}

/**
 * 原生导航下载：隐藏 iframe 直接指向文件流地址，由浏览器网络栈完成下载。
 *
 * ★ 为什么不用 blob：内网部署后实测，XHR 能拿到 200 + 正常 xlsx 流，但 blob: 链接的
 *   a.click() 不产生任何下载（受管控的浏览器内核 / 安全软件 / 沙箱 iframe 会拦截），
 *   而把同一 URL 粘到地址栏却可以下载 —— 说明服务端没问题，是 blob 下载通道被拦。
 *   隐藏 iframe 等价于"地址栏打开"，不创建 blob:，也不会把当前 SPA 页面冲掉。
 */
function saveByNativeUrl(url) {
  try {
    const iframe = document.createElement('iframe')
    iframe.style.display = 'none'
    iframe.src = url
    document.body.appendChild(iframe)
    setTimeout(function () {
      if (iframe.parentNode) iframe.parentNode.removeChild(iframe)
    }, 60000)
    // 内网排障用：下载被拦截时可把该地址直接粘到浏览器地址栏
    console.info('[ResultShare] 文件下载地址（若浏览器未下载，可直接粘贴到地址栏）:', url)
  } catch (e) {
    // iframe 不可用的极端场景：新窗口打开，避免把当前页面导航掉
    window.open(url, '_blank')
  }
}

export default {
  /**
   * ★ 动态列表（核心接口）
   * payload: { categoryId, filters:[{fieldKey,op,values}], keyword, pageNum, pageSize, sortField, sortOrder }
   * 返回: { rows: [...], total } —— 行结构见契约 §7.2（含 valuesMap / attachCount）
   */
  async query(payload) {
    const res = await post(QUERY_URL + 'page', this._toBackendQuery(payload))
    const { data, total } = normalizePage(res)
    return { rows: data, total }
  },

  /** 跨类关键词检索 */
  async search(payload) {
    const res = await post(QUERY_URL + 'search', this._toBackendQuery(payload))
    const { data, total } = normalizePage(res)
    return { rows: data, total }
  },

  /** 「全部成果」聚合列表（公共列） */
  async aggregate(payload) {
    const res = await post(QUERY_URL + 'aggregate', this._toBackendQuery(payload))
    const { data, total } = normalizePage(res)
    return { rows: data, total }
  },

  /** 某分类某字段的去重值（供筛选下拉） */
  async fieldValues(categoryId, fieldKey) {
    const res = await get(QUERY_URL + 'field-values', { categoryId, fieldKey })
    return res.data || []
  },

  /** 详情：字段定义 + 各字段值 + 附件分组（后端返回 Map） */
  async getDetail(id) {
    const res = await get(RECORD_URL + id)
    return res.data || {}
  },

  /** 新增成果（写主表冗余列 + EAV + 重算 SEARCH_TEXT） */
  async createRecord(data) {
    const res = await post(RECORD_URL, data)
    return res.data || {}
  },

  /** 编辑成果 */
  async updateRecord(id, data) {
    const res = await put(RECORD_URL + id, data)
    return res
  },

  /** 软删除（DEL_FLAG=1） */
  async removeRecord(id) {
    return del(RECORD_URL + id)
  },

  /** 回收站恢复 */
  async restore(id) {
    return put(RECORD_URL + id + '/restore')
  },

  /** 回收站列表 */
  async recycle(params) {
    const res = await get(RECORD_URL + 'recycle', params)
    const { data, total } = normalizePage(res)
    return { rows: data, total }
  },

  /**
   * 状态流转：草稿 → 发布 / 已发布 → 下架 / 回到草稿
   * @param {number|string} id 成果主键
   * @param {string} status DRAFT | PUBLISHED | UNPUBLISHED
   */
  async changeStatus(id, status) {
    const res = await post(RECORD_URL + id + '/status', { status })
    return res
  },

  /**
   * 批量状态流转（勾选 → 批量发布）
   * @param {Array} ids 成果主键集合（上限 500）
   * @param {string} status DRAFT | PUBLISHED | UNPUBLISHED
   */
  async batchChangeStatus(ids, status) {
    const res = await post(RECORD_URL + 'batch-status', { ids: ids || [], status })
    return res
  },

  /** 导出（P1-04，xlsx 流） */
  async exportRecords(payload) {
    const res = await postBlob(RECORD_URL + 'export', this._toBackendQuery(payload), { timeout: 60000 })
    const blob = await ensureXlsxBlob(res, '导出失败')
    saveBlob(blob, '成果数据.xlsx')
    return true
  },

  /**
   * 下载导入模板（09 设计 §2，T-R1，xlsx 流）
   * 列 = 当前分类字段配置（动态），文件名由后端 Content-Disposition 携带分类名
   *
   * ★ 内网部署实测：浏览器能拿到 200 + 正常 xlsx 流，但 blob: 链接的 a.click() 不产生
   *   任何下载（受管控内核 / 安全软件 / 沙箱 iframe 拦截），把同一 URL 粘到地址栏却能下载。
   *   因此这里保留一次 XHR **仅用于识别后端错误**，真正落盘改用原生导航（隐藏 iframe），
   *   与"地址栏打开"走同一条通道。
   */
  async downloadImportTemplate(categoryId) {
    const url = nativeFileUrl(RECORD_URL + 'import-template', { categoryId })
    // IE / 旧 Edge 的 XHR 不支持 responseType='blob'，跳过校验直接原生下载
    if (!(window.navigator && window.navigator.msSaveOrOpenBlob)) {
      try {
        const res = await get(RECORD_URL + 'import-template', { categoryId }, { responseType: 'blob', timeout: 60000 })
        // 只有"确定是后端 JSON 错误信封"才阻断；拿不到可识别 Blob 时继续原生下载
        const serverErr = await detectServerError(res)
        if (serverErr) throw serverErr
      } catch (e) {
        // 明确的业务错误（分类不存在 / 不可挂成果 / 无启用字段）：提示并中止
        if (e && e.__rsBiz) throw e
        // 其余（跨 realm 的 Blob、内核不支持 blob 响应、网关改写响应等）不阻断：
        // 原生导航与"地址栏打开"同一条通道，让浏览器自己去取文件
        console.warn('[ResultShare] 模板校验未取得可识别响应，改为原生下载兜底:', e)
      }
    }
    saveByNativeUrl(url)
    return true
  },

  /**
   * 批量导入（09 设计 §3，T-R2，multipart）
   * formData: file(xlsx) + categoryId；返回 { total, success, fail, errors[], createdIds[] }
   */
  async importRecords(formData) {
    const res = await postForm(RECORD_URL + 'import', formData, { timeout: 120000 })
    // 整体拒绝（表头不符/超 500 行等）经平台包装为 { retCode:'500', errorDesc }，
    // request.js 拦截器只识别 success:false，这里显式判错并抛出（视图层按 __rsBiz 提示）
    if (res && res.retCode != null && String(res.retCode) !== '200' && !res.data) {
      const err = new Error(res.errorDesc || res.message || '导入失败')
      err.__rsBiz = true
      throw err
    }
    return (res && res.data) || {}
  },

  /** 操作日志（P1-06） */
  async operationLogs(params) {
    const res = await get(LOG_URL + 'page', params)
    const { data, total } = normalizePage(res)
    return { rows: data, total }
  },

  /** 前端查询条件 → 后端 ResultQueryRequest */
  _toBackendQuery(p) {
    const q = p || {}
    return {
      categoryId: q.categoryId != null && q.categoryId !== '' ? q.categoryId : null,
      keyword: q.keyword || null,
      filters: Array.isArray(q.filters) ? q.filters.filter(f => f && f.fieldKey && f.op && (f.values || []).length) : [],
      // ★ 后端 ResultQueryRequest 的字段名是 orderBy / orderDir；
      //   之前传 sortField / sortOrder 会被忽略，表头排序箭头因此不生效。
      orderBy: q.sortField || null,
      orderDir: q.sortOrder || null,
      status: q.status || null,
      includeDeleted: q.includeDeleted || null,
      pageNum: q.pageNum || 1,
      pageSize: q.pageSize || 20
    }
  }
}
