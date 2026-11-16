/**
 * 数据治理 - 统一字典常量
 *
 * 背景（2026-11-06 收敛）：
 *   同一字段的候选值原先在多个页面各写一份（元数据工作台的编辑抽屉、元数据管理表单等），
 *   出现「日 / 每日」「百万级 / 100万」并存，导致统计与筛选口径不一致。
 *   此处作为唯一事实来源，视图只允许消费，不允许再就地硬编码。
 *
 * 约定：
 *   - value 为落库值（DG_TABLE_BUSINESS_META.UPDATE_FREQUENCY / DATA_VOLUME），
 *     修改 value 必须配数据迁移脚本，否则历史数据将无法匹配；
 *   - label 仅用于展示，可自由调整。
 */

/** 更新频率（与元数据表 UPDATE_FREQUENCY 落库值一致） */
export const UPDATE_FREQUENCY_OPTIONS = [
  { value: '实时', label: '实时' },
  { value: '小时', label: '小时' },
  { value: '日', label: '日' },
  { value: '周', label: '周' },
  { value: '月', label: '月' }
]

/** 数据量级（与元数据表 DATA_VOLUME 落库值一致） */
export const DATA_VOLUME_OPTIONS = [
  { value: '万级', label: '万级（<10万）' },
  { value: '十万级', label: '十万级（10-100万）' },
  { value: '百万级', label: '百万级（100-1000万）' },
  { value: '千万级', label: '千万级（1000万-1亿）' },
  { value: '亿级', label: '亿级（>1亿）' }
]

export default {
  UPDATE_FREQUENCY_OPTIONS,
  DATA_VOLUME_OPTIONS
}
