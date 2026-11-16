/**
 * 状态可视化工具模块
 * 提供各种状态的颜色、图标、文本映射，以及主键推断、外键关系计算等工具函数
 * 用于统一管理系统中各种状态的显示样式
 */

// ===== 表空间颜色映射 =====

/**
 * 表空间标签颜色映射（antd tag color 名称）
 * 用于标签组件的颜色配置
 * 注意：避免使用 gray/default，因为 antd gray 标签为灰底白字对比度极低
 * 每个表空间使用完全不同的色系，确保视觉区分度
 */
export const TABLESPACE_COLORS = {
  'USERS':           'blue',
  'SYSTEM':          'geekblue',
  'AVIATION_DATA':   'green',
  'AVIATION_CONFIG': 'purple',
  'AUDIT_LOG':       'orange',
  'FLIGHT_DATA':     'blue',
  'ENGINE_DATA':     'red',
  'MAINT_DATA':      'green',
  'QUALITY_DATA':    'purple',
  'TRAIN_DATA':      'cyan',
  'FINANCE_DATA':    'orange',
  'HR_DATA':         'magenta'
}

/**
 * 表空间文字颜色映射（十六进制颜色值）
 * 用于需要自定义文字颜色的场景
 * 与 TABLESPACE_COLORS 保持色系一致
 */
const TABLESPACE_TEXT_COLORS = {
  'USERS':           '#4361EE',
  'SYSTEM':          '#8c8c8c',
  'AVIATION_DATA':   '#10B981',
  'AVIATION_CONFIG': '#8B5CF6',
  'AUDIT_LOG':       '#F59E0B',
  'FLIGHT_DATA':     '#2563EB',
  'ENGINE_DATA':     '#EF4444',
  'MAINT_DATA':      '#059669',
  'QUALITY_DATA':    '#8B5CF6',
  'TRAIN_DATA':      '#06B6D4',
  'FINANCE_DATA':    '#F59E0B',
  'HR_DATA':         '#EC4899'
}

// ===== 状态映射表 =====

/**
 * 关系状态映射表
 * 包含图标、颜色、标签颜色、文本、徽章类型等可视化配置
 */
export const RELATION_STATUS_MAP = {
  APPROVED:  { icon: 'check-circle',  color: '#10B981', tagColor: 'green',  text: '已通过',  badgeType: 'success' },
  PENDING:   { icon: 'clock-circle',  color: '#F59E0B', tagColor: 'orange', text: '待审查',  badgeType: 'warning' },
  REJECTED:  { icon: 'close-circle',  color: '#EF4444', tagColor: 'red',    text: '已拒绝',  badgeType: 'error' },
  DELETED:   { icon: 'delete',        color: '#6B7280', tagColor: 'geekblue', text: '已删除',  badgeType: 'default' }
}

/**
 * 质量问题状态映射表（与后端 QualityIssueStatus 的 9 态字典对齐）
 *
 * 未登记的状态会由 getStatusVisual 兜底成「原值 + 灰色」，因此
 * 后端新增状态时必须同步此表，否则表格状态标签会显示英文代码且无图标。
 *
 * FIXED 为历史别名（语义等同 PENDING_VERIFY），保留以保证历史数据可正常渲染。
 */
export const ISSUE_STATUS_MAP = {
  OPEN:           { icon: 'exclamation-circle', color: '#EF4444', tagColor: 'red',      text: '待处理',   badgeType: 'error' },
  TRIAGED:        { icon: 'flag',               color: '#F59E0B', tagColor: 'orange',   text: '已定级',   badgeType: 'warning' },
  ASSIGNED:       { icon: 'user',               color: '#2563EB', tagColor: 'blue',     text: '已派单',   badgeType: 'processing' },
  FIXING:         { icon: 'tool',               color: '#7C3AED', tagColor: 'purple',   text: '整改中',   badgeType: 'processing' },
  PENDING_VERIFY: { icon: 'clock-circle',       color: '#0EA5E9', tagColor: 'cyan',     text: '待复检',   badgeType: 'processing' },
  CLOSED:         { icon: 'check-circle',       color: '#10B981', tagColor: 'green',    text: '已关闭',   badgeType: 'success' },
  IGNORED:        { icon: 'stop',               color: '#6B7280', tagColor: 'geekblue', text: '已忽略',   badgeType: 'default' },
  FALSE_POSITIVE: { icon: 'close-circle',       color: '#9CA3AF', tagColor: 'default',  text: '误报',     badgeType: 'default' },
  ACCEPTED_RISK:  { icon: 'warning',            color: '#D97706', tagColor: 'gold',     text: '接受风险', badgeType: 'warning' },
  FIXED:          { icon: 'clock-circle',       color: '#0EA5E9', tagColor: 'cyan',     text: '待复检',   badgeType: 'processing' }
}

/**
 * 状态筛选器的选项（含聚合项「未闭环」）
 *
 * 权威来源是后端 `/quality/issues/status-machine`；此处仅作为该接口不可用时的兜底，
 * 正常由 IssuesView 注入接口返回的 options。
 */
export const ISSUE_STATUS_FILTER_OPTIONS = [
  { value: 'UNCLOSED', label: '未闭环' },
  { value: 'OPEN', label: '待处理' },
  { value: 'TRIAGED', label: '已定级' },
  { value: 'ASSIGNED', label: '已派单' },
  { value: 'FIXING', label: '整改中' },
  { value: 'PENDING_VERIFY', label: '待复检' },
  { value: 'CLOSED', label: '已关闭' },
  { value: 'IGNORED', label: '已忽略' },
  { value: 'FALSE_POSITIVE', label: '误报' },
  { value: 'ACCEPTED_RISK', label: '接受风险' }
]

/**
 * 抽样结果状态映射表
 */
export const SAMPLING_RESULT_MAP = {
  PASS:    { icon: 'check-circle',  color: '#10B981', tagColor: 'green',  text: '通过',    badgeType: 'success' },
  FAIL:    { icon: 'close-circle',  color: '#EF4444', tagColor: 'red',    text: '不通过',  badgeType: 'error' },
  WARNING: { icon: 'warning',       color: '#F59E0B', tagColor: 'orange', text: '警告',    badgeType: 'warning' }
}

// ===== 通用函数 =====

/**
 * 获取状态可视化配置
 * @param {string} status - 状态值
 * @param {Object} statusMap - 状态映射表
 * @returns {Object} 状态可视化配置对象（包含 icon、color、tagColor、text、badgeType）
 */
export function getStatusVisual(status, statusMap) {
  return statusMap[status] || { icon: 'question-circle', color: '#6B7280', tagColor: 'geekblue', text: status, badgeType: 'default' }
}

/**
 * 获取状态对应的标签颜色
 * @param {string} status - 状态值
 * @param {Object} statusMap - 状态映射表
 * @returns {string} 标签颜色名称
 */
export function getStatusColor(status, statusMap) {
  return getStatusVisual(status, statusMap).tagColor
}

/**
 * 获取状态对应的文本描述
 * @param {string} status - 状态值
 * @param {Object} statusMap - 状态映射表
 * @returns {string} 状态文本描述
 */
export function getStatusText(status, statusMap) {
  return getStatusVisual(status, statusMap).text
}

/**
 * 根据置信度获取颜色
 * @param {number} confidence - 置信度值（0-1）
 * @returns {string} 颜色十六进制值
 */
export function getConfidenceColor(confidence) {
  // 高置信度（>=0.8）显示绿色
  if (confidence >= 0.8) return '#10B981'
  // 中置信度（>=0.5）显示橙色
  if (confidence >= 0.5) return '#F59E0B'
  // 低置信度显示红色
  return '#EF4444'
}

/**
 * 获取表空间对应的标签颜色
 * @param {string} tablespace - 表空间名称
 * @returns {string} 标签颜色名称
 */
export function getTablespaceTagColor(tablespace) {
  return TABLESPACE_COLORS[tablespace] || 'blue'
}

/**
 * 获取表空间对应的文字颜色
 * @param {string} tablespace - 表空间名称
 * @returns {string} 颜色十六进制值
 */
export function getTablespaceTextColor(tablespace) {
  return TABLESPACE_TEXT_COLORS[tablespace] || '#1a1a2e'
}

// ===== 变更类型映射 =====

/**
 * 变更类型映射表
 */
export const CHANGE_TYPE_MAP = {
  ADD_COLUMN:      { tagColor: 'green',  text: '新增列', icon: 'plus-circle' },
  MODIFY_COLUMN:   { tagColor: 'orange', text: '修改列', icon: 'edit' },
  DROP_COLUMN:     { tagColor: 'red',    text: '删除列', icon: 'minus-circle' }
}

/**
 * 获取变更类型的可视化配置
 * @param {string} changeType - 变更类型
 * @returns {Object} 变更类型可视化配置
 */
export function getChangeTypeVisual(changeType) {
  return CHANGE_TYPE_MAP[changeType] || { tagColor: 'geekblue', text: changeType, icon: 'question-circle' }
}

// ===== 规则类型映射 =====

/**
 * 质量检查规则类型映射表
 */
export const RULE_TYPE_MAP = {
  MISSING_FK:          { tagColor: 'red',    text: '缺少外键',     icon: 'link' },
  MISSING_FOREIGN_KEY: { tagColor: 'red',    text: '缺少外键',     icon: 'link' },
  ORPHAN_TABLE:        { tagColor: 'purple', text: '孤立表',       icon: 'apartment' },
  NAMING_CONVENTION:   { tagColor: 'orange', text: '命名违规',     icon: 'font-colors' },
  TYPE_MISMATCH:       { tagColor: 'geekblue', text: '类型不匹配', icon: 'swap' },
  MISSING_INDEX:       { tagColor: 'blue',   text: '缺少索引',     icon: 'search' },
  CUSTOM_SQL:          { tagColor: 'geekblue', text: '自定义SQL',  icon: 'code' },
  NULL_RATE:           { tagColor: 'orange', text: '空值率',       icon: 'percentage' },
  DUPLICATE_RATE:      { tagColor: 'magenta', text: '重复率',      icon: 'copy' },
  VALUE_RANGE:         { tagColor: 'green',  text: '值域检查',     icon: 'column-width' },
  ROW_COUNT:           { tagColor: 'volcano', text: '行数检查',    icon: 'number' },
  FORMAT:              { tagColor: 'purple', text: '格式不符',     icon: 'form' },
  VOLUME_ANOMALY:      { tagColor: 'volcano', text: '量级突变',    icon: 'rise' },
  MISSING_PRIMARY_KEY: { tagColor: 'gold',    text: '缺少主键',    icon: 'key' },
  MISSING_COMMENT:     { tagColor: 'blue',    text: '缺少注释',    icon: 'file-text' },
  DUPLICATE_KEY:       { tagColor: 'red',    text: '重复主键',     icon: 'key' },
  NULL_VALUE:          { tagColor: 'orange', text: '空值',         icon: 'minus-circle' },
  DATA_RANGE:          { tagColor: 'green',  text: '值域范围',     icon: 'column-width' },
  UNIQUE_VIOLATION:    { tagColor: 'red',    text: '唯一值违规',   icon: 'key' },
  FORMAT_INCONSISTENCY:{ tagColor: 'orange', text: '格式不一致',   icon: 'form' },
  REFERENTIAL_INTEGRITY:{ tagColor: 'red',   text: '引用完整性',   icon: 'link' },
  NULL_VIOLATION:      { tagColor: 'orange', text: '空值违规',     icon: 'minus-circle' },
  RANGE_VIOLATION:     { tagColor: 'red',    text: '范围违规',     icon: 'column-width' },
  FORMAT_ERROR:        { tagColor: 'blue',   text: '格式错误',     icon: 'form' },
  FK_VIOLATION:        { tagColor: 'red',    text: '外键违规',     icon: 'link' }
}

// ===== 严重级别映射 =====

/**
 * 问题严重级别映射表
 */
export const SEVERITY_MAP = {
  HIGH:   { tagColor: 'red',    text: '高', icon: 'exclamation-circle' },
  MEDIUM: { tagColor: 'orange', text: '中', icon: 'warning' },
  LOW:    { tagColor: 'blue',   text: '低', icon: 'info-circle' }
}

/**
 * 获取规则类型的可视化配置
 * @param {string} ruleType - 规则类型
 * @returns {Object} 规则类型可视化配置
 */
export function getRuleTypeVisual(ruleType) {
  return RULE_TYPE_MAP[ruleType] || { tagColor: 'geekblue', text: ruleType, icon: 'question-circle' }
}

/**
 * 获取严重级别的可视化配置
 * @param {string} severity - 严重级别
 * @returns {Object} 严重级别可视化配置
 */
export function getSeverityVisual(severity) {
  return SEVERITY_MAP[severity] || { tagColor: 'geekblue', text: severity, icon: 'question-circle' }
}

// ===== 检查逻辑映射 =====

/**
 * 检查规则逻辑描述映射表
 * 用于展示各规则的具体检查逻辑说明
 */
export const CHECK_LOGIC_MAP = {
  MISSING_FK:          '遍历指定表空间/表的字段，用 columnPattern 正则（默认_ID$）匹配字段名，找出疑似外键但未配置外键关系的字段',
  ORPHAN_TABLE:        '获取所有已配置关系的子表和主表集合，找出不在集合中的表（即无任何表关系配置的孤立表）',
  NAMING_CONVENTION:   '检查字段名是否符合 Oracle 命名规范（大写字母+数字+下划线，首字符必须为大写字母）',
  TYPE_MISMATCH:       '比对当前字段数据类型与上次快照中的类型，识别不兼容的类型变更（如 VARCHAR2→NUMBER）',
  MISSING_INDEX:       '检查高频查询字段是否创建了索引（暂未实现）',
  CUSTOM_SQL:          '执行用户自定义的 SELECT 语句，返回的每一行视为一个违规项',
  NULL_RATE:           '检查指定表中匹配列的空值占比，超过阈值时报告',
  DUPLICATE_RATE:      '检查指定表中匹配列的重复值占比，超过阈值时报告',
  VALUE_RANGE:         '检查指定数值列是否有值超出 [min, max] 范围',
  ROW_COUNT:           '检查指定表的行数是否超过阈值',
  FORMAT:              '按监控条目绑定数据标准的 REGEX_PATTERN 校验字段取值格式（空值不计入），不合格率超过阈值时报告',
  VOLUME_ANOMALY:      '比较表在 TABLE_GROWTH_SNAPSHOT 中最近两次有值快照的行数变化，|变化率| > 阈值% 且 |增量| >= 门槛行数时告警（L3 仅告警）',
  MISSING_PRIMARY_KEY: '按监控条目声明的表遍历，凡受控库中找不到主键约束（ALL_CONSTRAINTS 无 constraint_type=P）的表即报告',
  MISSING_COMMENT:     '按监控条目声明的表遍历，凡无表注释（ALL_TAB_COMMENTS 为空）的表即报告；当前仅表级，列级注释因量级过大暂不纳入'
}

/**
 * 获取默认检查逻辑描述
 * @param {string} ruleType - 规则类型
 * @returns {string} 检查逻辑描述文本
 */
export function getDefaultCheckLogic(ruleType) {
  return CHECK_LOGIC_MAP[ruleType] || '未知检查逻辑'
}

// ===== issueType → ruleType 映射（仅 MISSING_FOREIGN_KEY→MISSING_FK 不一致）=====

/**
 * 问题类型到规则类型的映射表
 * 用于统一问题类型和规则类型的命名，处理命名不一致的情况
 */
export const ISSUE_TYPE_TO_RULE_TYPE_MAP = {
  MISSING_FOREIGN_KEY: 'MISSING_FK',
  MISSING_FK:          'MISSING_FK',
  ORPHAN_TABLE:        'ORPHAN_TABLE',
  NAMING_CONVENTION:   'NAMING_CONVENTION',
  TYPE_MISMATCH:       'TYPE_MISMATCH',
  MISSING_INDEX:       'MISSING_INDEX',
  CUSTOM_SQL:          'CUSTOM_SQL',
  NULL_RATE:           'NULL_RATE',
  DUPLICATE_RATE:      'DUPLICATE_RATE',
  VALUE_RANGE:         'VALUE_RANGE',
  ROW_COUNT:           'ROW_COUNT',
  FORMAT:              'FORMAT',
  VOLUME_ANOMALY:      'VOLUME_ANOMALY',
  MISSING_PRIMARY_KEY: 'MISSING_PRIMARY_KEY',
  MISSING_COMMENT:     'MISSING_COMMENT'
}
