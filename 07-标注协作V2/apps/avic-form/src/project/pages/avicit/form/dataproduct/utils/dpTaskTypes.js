/**
 * 标注协作 V2 · 题型元数据（与后端 DpTaskTypeDict / DpConfigController 保持同一字典）。
 * 数据存储统一使用编码（BBOX/SEG/...），界面展示统一使用中文名称。
 */
export const TASK_TYPE_META = {
  BBOX: { name: '目标框选', icon: 'border', color: '#2563eb', bg: '#eff6ff' },
  SEG: { name: '多边形分割', icon: 'deployment-unit', color: '#0b6b5d', bg: '#e7f2ef' },
  CLS: { name: '分类标注', icon: 'tags', color: '#ea580c', bg: '#fff3e8' },
  NER: { name: '实体抽取', icon: 'file-text', color: '#7c3aed', bg: '#f3edff' },
  TRANSCRIPT: { name: '语音转写', icon: 'audio', color: '#db2777', bg: '#fdf0f7' },
  FRAME_TAG: { name: '视频帧标签', icon: 'video-camera', color: '#0891b2', bg: '#e8f7fb' },
  FORM: { name: '表单抽取', icon: 'form', color: '#0f766e', bg: '#e6f5f3' },
  QA_PAIR: { name: '问答对', icon: 'message', color: '#2563eb', bg: '#eff6ff' },
  CITATION: { name: '引用标注', icon: 'link', color: '#0891b2', bg: '#e8f7fb' },
  RELEVANCE: { name: '相关性分级', icon: 'bars', color: '#7c3aed', bg: '#f3edff' },
  PREFERENCE: { name: '偏好对', icon: 'like', color: '#db2777', bg: '#fdf0f7' },
  MULTI_TURN: { name: '多轮对话', icon: 'message', color: '#0f766e', bg: '#e6f5f3' },
  TOOL_TRACE: { name: '工具轨迹', icon: 'api', color: '#d97706', bg: '#fff3e8' },
  SAFETY: { name: '安全/拒答', icon: 'safety-certificate', color: '#b91c1c', bg: '#fdecec' },
  // 兼容历史/扩展题型
  KEYPOINT: { name: '关键点标注', icon: 'aim', color: '#0891b2', bg: '#e8f7fb' }
}

/** 标准题型选项顺序（与后端 DpConfigController 一致，用于下发/表单下拉）。 */
export const TASK_TYPE_OPTIONS = [
  'BBOX', 'SEG', 'CLS', 'NER', 'TRANSCRIPT', 'FRAME_TAG', 'FORM',
  'QA_PAIR', 'CITATION', 'RELEVANCE', 'PREFERENCE', 'MULTI_TURN', 'TOOL_TRACE', 'SAFETY'
].map(code => ({ code, name: TASK_TYPE_META[code].name }))

export const DATA_TYPE_NAME = {
  IMAGE: '图片',
  TEXT: '文本',
  AUDIO: '音频',
  VIDEO: '视频',
  DOC: '文档'
}

export function taskTypeMeta(code) {
  return TASK_TYPE_META[code] || {
    name: code || '其他',
    icon: 'tag',
    color: '#64748b',
    bg: '#f1f5f9'
  }
}

export function dataTypeText(code) {
  return DATA_TYPE_NAME[code] || code || '-'
}
