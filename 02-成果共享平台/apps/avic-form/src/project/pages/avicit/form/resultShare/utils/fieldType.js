/**
 * 字段类型字典与「类型 ↔ 控件」映射
 *
 * 字段类型码共 12 种（架构设计 §12.2 / PRD §5.1）：
 *   TEXT / TEXTAREA / RICH_TEXT / NUMBER / DATE / DATETIME /
 *   SELECT / MULTI_SELECT / USER / ORG / ATTACHMENT / TAGS
 *
 * 本文件是「同一份字段定义驱动四处渲染（列表列 / 筛选 / 表单 / 详情）」的类型中枢。
 */

/** 字段类型下拉选项（字段配置页使用） */
export const FIELD_TYPE_OPTIONS = [
  { value: 'TEXT', label: '单行文本' },
  { value: 'TEXTAREA', label: '多行文本' },
  { value: 'RICH_TEXT', label: '富文本' },
  { value: 'NUMBER', label: '数字' },
  { value: 'DATE', label: '日期' },
  { value: 'DATETIME', label: '日期时间' },
  { value: 'SELECT', label: '下拉单选' },
  { value: 'MULTI_SELECT', label: '下拉多选' },
  { value: 'USER', label: '人员' },
  { value: 'ORG', label: '单位' },
  { value: 'ATTACHMENT', label: '附件' },
  { value: 'TAGS', label: '标签' }
]

/** 类型码 → 显示名 */
export const FIELD_TYPE_LABELS = FIELD_TYPE_OPTIONS.reduce((acc, o) => {
  acc[o.value] = o.label
  return acc
}, {})

/** 类型码 → 控件种类（DynamicFieldControl 分派依据） */
export const CONTROL_KIND = {
  TEXT: 'input',
  TEXTAREA: 'textarea',
  RICH_TEXT: 'richtext',
  NUMBER: 'number',
  DATE: 'date',
  DATETIME: 'datetime',
  SELECT: 'select',
  MULTI_SELECT: 'multiselect',
  USER: 'lookup',
  ORG: 'lookup',
  ATTACHMENT: 'attachment',
  TAGS: 'tags'
}

/** 各类型默认列表列宽（后端未配 listWidth 时兜底） */
export const DEFAULT_LIST_WIDTH = {
  TEXT: 140,
  TEXTAREA: 200,
  RICH_TEXT: 200,
  NUMBER: 100,
  DATE: 120,
  DATETIME: 160,
  SELECT: 130,
  MULTI_SELECT: 180,
  USER: 110,
  ORG: 150,
  ATTACHMENT: 100,
  TAGS: 160
}

/** 选项来源 */
export const OPTIONS_SOURCE_OPTIONS = [
  { value: 'NONE', label: '无（不提供选项）' },
  { value: 'STATIC', label: '静态枚举' },
  { value: 'DICT', label: '字典表' }
]

/** 该类型是否为附件槽位（不入值表，落 RESULT_ATTACHMENT） */
export function isAttachment(type) {
  return type === 'ATTACHMENT'
}

/** 该类型是否多值（存数组） */
export function isMultiValue(type) {
  return type === 'MULTI_SELECT' || type === 'TAGS'
}

/** 该类型是否可参与筛选 */
export function isFilterableType(type) {
  return type !== 'ATTACHMENT' && type !== 'RICH_TEXT' && type !== 'TEXTAREA'
}

/**
 * 该字段能否作为「数据同步」的映射目标。
 * 规则：启用中、非附件（槽位不入值表）、非多值（首版不支持拆行）。
 */
export function isMappableField(def) {
  if (!def) return false
  if (def.status && def.status !== 'ENABLED') return false
  if (isAttachment(def.fieldType)) return false
  if (isMultiValue(def.fieldType)) return false
  return true
}

/** 取控件种类 */
export function controlKindOf(def) {
  if (!def) return 'input'
  return CONTROL_KIND[def.fieldType] || 'input'
}

/** 取列表列宽 */
export function listWidthOf(def) {
  if (def && def.listWidth) return Number(def.listWidth)
  return DEFAULT_LIST_WIDTH[def && def.fieldType] || 120
}

/**
 * 归一化布尔值：后端 CHAR(1)('1'/'0') 与 boolean / number 都能兼容
 */
export function toBool(v) {
  return v === true || v === 1 || v === '1' || v === 'Y' || v === 'TRUE'
}

/**
 * 归一化字段定义（后端 DTO → 前端可用形态）
 * 把 '1'/'0' 与 0/1 统一成 boolean，避免模板里到处判断。
 */
export function normalizeFieldDef(raw) {
  if (!raw) return raw
  const d = { ...raw }
  d.fieldKey = d.fieldKey || d.FIELD_KEY || ''
  d.fieldName = d.fieldName || d.FIELD_NAME || ''
  d.fieldType = d.fieldType || d.FIELD_TYPE || 'TEXT'
  d.isRequired = toBool(d.isRequired)
  d.showInList = toBool(d.showInList)
  d.showInForm = toBool(d.showInForm)
  d.showInDetail = toBool(d.showInDetail)
  d.isFilterable = toBool(d.isFilterable)
  d.isSearchable = toBool(d.isSearchable)
  // 默认排序：仅 DATE / DATETIME / SELECT 可开启；方向只认 DESC，其余按 ASC
  d.isDefaultSort = toBool(d.isDefaultSort)
  d.defaultSortDir = d.defaultSortDir === 'DESC' ? 'DESC' : 'ASC'
  d.isSystem = toBool(d.isSystem)
  // 数据同步维护字段：定义锁定 + 值只读（后端 SOURCE_TYPE='1'）
  d.sourceType = d.sourceType === true ? '1' : (d.sourceType || '0')
  d.syncLocked = toBool(d.syncLocked) || d.sourceType === '1'
  d.sortNo = d.sortNo != null ? Number(d.sortNo) : 0
  d.listWidth = d.listWidth != null && d.listWidth !== '' ? Number(d.listWidth) : null
  d.status = d.status || 'ENABLED'
  d.optionsSource = d.optionsSource || 'NONE'
  d.options = Array.isArray(d.options) ? d.options : []
  return d
}

/** 归一化分类节点 */
export function normalizeCategory(raw) {
  if (!raw) return raw
  const c = { ...raw }
  c.canHoldData = toBool(c.canHoldData)
  c.isSystem = toBool(c.isSystem)
  c.allowUserUpload = toBool(c.allowUserUpload)
  c.allowUserCreate = toBool(c.allowUserCreate)
  c.levelNo = c.levelNo != null ? Number(c.levelNo) : 1
  c.sortNo = c.sortNo != null ? Number(c.sortNo) : 0
  c.status = c.status || 'ENABLED'
  if (Array.isArray(c.children)) c.children = c.children.map(normalizeCategory)
  return c
}

/**
 * 选项值 → 显示名
 * @param {Object} def 字段定义
 * @param {*} value 选项值（单选为字符串，多选为数组）
 * @param {Object} optionsMap { fieldKey: [{value,label}] }
 */
export function labelOf(def, value, optionsMap) {
  if (value === null || value === undefined || value === '') return ''
  const opts = (optionsMap && optionsMap[def && def.fieldKey]) ||
    (def && Array.isArray(def.options) ? def.options : [])
  const findLabel = v => {
    const hit = opts.find(o => String(o.value) === String(v))
    return hit ? hit.label : v
  }
  if (Array.isArray(value)) return value.map(findLabel).join('、')
  return findLabel(value)
}

/** 状态显示名 */
export function statusLabel(status) {
  return status === 'ENABLED' ? '启用' : (status === 'DISABLED' ? '停用' : status)
}

/** 成果状态显示名 */
export function recordStatusLabel(status) {
  const map = { DRAFT: '草稿', PUBLISHED: '已发布', UNPUBLISHED: '已下架' }
  return map[status] || status || ''
}

/**
 * 成果状态标签色。
 * ★ 中性态返回 ''（不传 color），绝不能返回 'default'：
 *   antdv 非预设色会加 ant-tag-has-color（文字白色），'default' 不是合法 CSS 颜色，
 *   背景不生效 → 白字白底不可见。
 */
export function recordStatusColor(status) {
  const map = { DRAFT: '', PUBLISHED: 'green', UNPUBLISHED: 'orange' }
  return Object.prototype.hasOwnProperty.call(map, status) ? map[status] : ''
}

/** 文件大小格式化 */
export function formatSize(bytes) {
  const n = Number(bytes)
  if (!n || n < 0) return '-'
  if (n < 1024) return n + ' B'
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB'
  if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + ' MB'
  return (n / 1024 / 1024 / 1024).toFixed(2) + ' GB'
}

export default {
  FIELD_TYPE_OPTIONS,
  FIELD_TYPE_LABELS,
  CONTROL_KIND,
  DEFAULT_LIST_WIDTH,
  OPTIONS_SOURCE_OPTIONS,
  isAttachment,
  isMultiValue,
  isFilterableType,
  isMappableField,
  controlKindOf,
  listWidthOf,
  toBool,
  normalizeFieldDef,
  normalizeCategory,
  labelOf,
  statusLabel,
  recordStatusLabel,
  recordStatusColor,
  formatSize
}
