/**
 * 附件数据服务 —— 已切换平台 OSS 体系（2026-09-29，方案 A 轻接入·前端直连）
 *
 * 端点：/api/oss/uploader/*（avic-form 代理 /api 兜底 → 平台后端，零配置直达，旧 /result-attachment/* 弃用保留）
 * 元数据表 SYS_ATTACHMENT（平台 default 源）；业务映射：
 *   PARENT_REGISTER_ID(FILE_BUSINESS_ID) = resultId
 *   PARENT_TABLE_ID(FILE_BUSINESS_TABLE_NAME) = 'RS_RECORD'
 *   ELEMENT_ID(elementId) = fieldKey（材料类别槽位）
 *
 * 实测依据（2026-09-29 HTTP 实测，见 .workbuddy/run/_oss_probe2.txt）：
 *   - 平台信封 ResponseMsg = { retCode:'200'|'500', responseBody, message, errorDesc }
 *   - upload/v1 非分片路径 responseBody = fileId 字符串；saveType 默认走 MinIO（本环境不可达，
 *     报「minio网络异常」）→ 固定 saveType='DataBase'（落 SYS_ATTACHMENT.ATTACH_BLOB，全链路实测通过）
 *   - getSysFileUploadList/v1 @RequestBody 是 hql 裸字符串（JSON 带引号会被并入查询报 QueryException）
 *   - delete/v1 @RequestBody 是裸 fileId 字符串（JSON 带引号实测报「附件不存在」）
 *   - 列表 JSON 键名（Jackson 实测）：id / file_NAME / file_SIZE / file_TYPE / elementId / creatTime
 *   - 平台端点匿名可访问（无 401/302 拦截）
 */
import { post } from '../utils/request'
import { message } from 'ant-design-vue'

const OSS_URL = '/api/oss/uploader/'
// request.js 的 axios 实例 baseURL='/api/form'，OSS 端点必须按绝对路径直发 → 每请求覆盖 baseURL 为空
const OSS_CFG = { baseURL: '', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, timeout: 15000 }

/** 平台 ResponseMsg 信封判错（request.js 拦截器只识别 success:false，识别不了 retCode） */
function unwrapOss(res) {
  if (res && res.retCode != null && String(res.retCode) !== '200') {
    const msg = res.errorDesc || res.message || 'OSS 附件接口调用失败'
    message.error(msg)
    const err = new Error(msg)
    err.__rsBiz = true
    throw err
  }
  return res
}

/** 单引号转义（hql 字面量注入防护） */
function hqlEscape(s) {
  return String(s).replace(/'/g, "''")
}

/**
 * SYS_ATTACHMENT 行 → 前端附件契约（AttachmentSlot / PreviewDrawer / DetailView 所需字段，对外契约不变）。
 * uploadBy：平台 SYS_ATTACHMENT 无上传人列（列表 createdBy 实测恒 null），置空。
 * materialName：由调用方按 fieldKey→字段名解析（AttachmentSlot 自带 materialName 展示），此处置空。
 */
function toAttachment(item) {
  return {
    id: item.id,
    fileName: item.file_NAME,
    fileSize: item.file_SIZE,
    fileType: item.file_TYPE,
    fieldKey: item.elementId,
    uploadTime: item.creatTime,
    uploadBy: (item && item.createdBy) || '',
    materialName: ''
  }
}

export default {
  /**
   * 上传附件到指定成果的指定字段槽位（平台 OSS：file 落 SYS_ATTACHMENT.ATTACH_BLOB）
   * @param {File} file 文件
   * @param {number|string} resultId 成果 ID（= 平台 formId / FILE_BUSINESS_ID）
   * @param {string} fieldKey 附件类字段键（= elementId / 材料类别槽位）
   * @param {Function} onProgress 进度回调 (percent)
   * @returns {{id:string}} fileId（responseBody）
   */
  async upload(file, resultId, fieldKey, onProgress) {
    const fd = new FormData()
    fd.append('file', file)
    fd.append('formId', String(resultId))
    fd.append('tableName', 'RS_RECORD')
    fd.append('elementId', fieldKey)
    fd.append('allowEncry', '0') // 平台必填参数；0=不加密（实测通过，落库 allowEncry='N'）
    fd.append('fileName', file.name)
    fd.append('saveType', 'DataBase')
    fd.append('secretLevel', '0')
    const res = await post(OSS_URL + 'upload/v1', fd, {
      baseURL: '',
      timeout: 60000,
      onUploadProgress: e => {
        if (onProgress && e.total) onProgress(Math.round((e.loaded * 100) / e.total))
      }
    })
    unwrapOss(res)
    return { id: res.responseBody }
  },

  /**
   * 按成果列附件（hql：FILE_BUSINESS_TABLE_NAME='RS_RECORD' + FILE_BUSINESS_ID=resultId）
   * 返回结构对外契约不变：[{ id, fileName, fileSize, fileType, fieldKey, uploadTime, ... }]
   */
  async listByResult(resultId) {
    if (!resultId) return []
    const hql = "from SysFileUpload where FILE_BUSINESS_TABLE_NAME='RS_RECORD' and FILE_BUSINESS_ID='" + hqlEscape(resultId) + "'"
    const res = await post(OSS_URL + 'getSysFileUploadList/v1', hql, OSS_CFG)
    unwrapOss(res)
    const items = res.responseBody || []
    return items.map(toAttachment)
  },

  /** 删除（@RequestBody 裸 fileId 字符串，平台物理删除 SYS_ATTACHMENT 行 + 存储体） */
  async remove(id) {
    const res = await post(OSS_URL + 'delete/v1', String(id), OSS_CFG)
    unwrapOss(res)
    return res.responseBody
  },

  /** 在线预览地址（平台 GET /preview/{fileId}/v1，inline） */
  previewUrl(id) {
    return OSS_URL + 'preview/' + id + '/v1'
  },

  /** 下载地址（平台 GET /download/v1/{fileId}，自动记操作历史，attachment） */
  downloadUrl(id) {
    return OSS_URL + 'download/v1/' + id
  },

  /** 触发浏览器下载 */
  download(id, fileName) {
    const a = document.createElement('a')
    a.href = this.downloadUrl(id)
    if (fileName) a.download = fileName
    a.style.display = 'none'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  },

  /** 是否可内联预览（PDF/PNG/JPG/JPEG，与原契约一致） */
  isPreviewable(att) {
    if (!att) return false
    if (att.previewable === '1' || att.previewable === 1 || att.previewable === true) return true
    const t = String(att.fileType || att.fileName || '').toLowerCase()
    return t.indexOf('pdf') !== -1 || t.indexOf('png') !== -1 ||
      t.indexOf('jpg') !== -1 || t.indexOf('jpeg') !== -1
  },

  /** 预览类型：pdf / image / other */
  previewKind(att) {
    const t = String((att && (att.fileType || att.fileName)) || '').toLowerCase()
    if (t.indexOf('pdf') !== -1) return 'pdf'
    if (t.indexOf('png') !== -1 || t.indexOf('jpg') !== -1 || t.indexOf('jpeg') !== -1 ||
        t.indexOf('gif') !== -1 || t.indexOf('bmp') !== -1 || t.indexOf('webp') !== -1) return 'image'
    return 'other'
  }
}
