/** 枚举与展示映射（与后端 ConfigController 保持一致，避免每页等待接口） */

export const DATA_TYPES = [
  { code: 'IMAGE', name: '图片', icon: 'picture', color: '#2563eb' },
  { code: 'TEXT', name: '文本', icon: 'file-text', color: '#0891b2' },
  { code: 'AUDIO', name: '音频', icon: 'audio', color: '#7c3aed' },
  { code: 'VIDEO', name: '视频', icon: 'video-camera', color: '#db2777' },
  { code: 'DOC', name: '文档', icon: 'file-pdf', color: '#0f766e' }
]

export const TASK_TYPES = [
  { code: 'BBOX', name: '目标框选', dataType: 'IMAGE' },
  { code: 'SEG', name: '多边形分割', dataType: 'IMAGE' },
  { code: 'CLS', name: '分类标注', dataType: 'TEXT' },
  { code: 'NER', name: '实体标注', dataType: 'TEXT' },
  { code: 'TRANSCRIPT', name: '语音转写', dataType: 'AUDIO' },
  { code: 'FRAME_TAG', name: '视频帧标签', dataType: 'VIDEO' },
  { code: 'FORM', name: '表单字段抽取', dataType: 'DOC' }
]

export const TASK_STATUS = {
  DRAFT: { name: '草稿', color: 'default', icon: 'edit' },
  PUBLISHED: { name: '招募中', color: 'blue', icon: 'sound' },
  IN_PROGRESS: { name: '标注中', color: 'processing', icon: 'sync' },
  QC: { name: '质检中', color: 'purple', icon: 'audit' },
  COMPLETED: { name: '已完成', color: 'success', icon: 'check-circle' },
  CLOSED: { name: '已关闭', color: 'default', icon: 'stop' }
}

export const ITEM_STATUS = {
  PENDING: { name: '待领取', color: 'default' },
  CLAIMED: { name: '已领取', color: 'blue' },
  ANNOTATING: { name: '标注中', color: 'processing' },
  SUBMITTED: { name: '待质检', color: 'purple' },
  QC_PASSED: { name: '质检通过', color: 'cyan' },
  QC_REJECTED: { name: '已驳回', color: 'red' },
  ACCEPTED: { name: '已验收', color: 'success' }
}

export const DIFFICULTY = {
  EASY: { name: '简单', color: 'green' },
  NORMAL: { name: '普通', color: 'blue' },
  HARD: { name: '困难', color: 'orange' }
}

export const CHANGE_TYPE = {
  EARN: { name: '任务获得', color: 'green' },
  DEDUCT: { name: '扣减', color: 'red' },
  SETTLE: { name: '结算发放', color: 'blue' },
  ADJUST: { name: '人工调整', color: 'default' }
}

export const SETTLE_STATUS = {
  PENDING: { name: '待发放', color: 'orange' },
  PAID: { name: '已发放', color: 'green' },
  REJECTED: { name: '已驳回', color: 'red' }
}

export const LEVELS = {
  BRONZE: { name: '青铜', color: '#b45309' },
  SILVER: { name: '白银', color: '#475569' },
  GOLD: { name: '黄金', color: '#d97706' }
}

export const ISSUE_TYPES = ['漏标', '错标', '框选不准', '分类错误', '文本错误', '其他']

export function typeMeta(code) {
  return DATA_TYPES.find(t => t.code === code) || { code, name: code, icon: 'file', color: '#64748b' }
}

export function taskTypeName(code) {
  const t = TASK_TYPES.find(x => x.code === code)
  return t ? t.name : code
}

export function statusMeta(map, code) {
  return map[code] || { name: code || '-', color: 'default' }
}
