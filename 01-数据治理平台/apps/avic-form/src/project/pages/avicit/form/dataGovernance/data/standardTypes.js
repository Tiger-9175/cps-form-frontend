/**
 * 数据标准类型统一常量（STANDARD_TYPE 唯一权威源）
 *
 * 核心职责：作为标准类型的唯一数据来源，供 StandardItemList / StandardImport /
 * StandardBinding / StandardDashboard 等视图使用，取代此前散落在各组件内的
 * TYPE_LABELS / TYPE_ICONS / typeColor 硬编码映射。
 *
 * 与数据库检查约束 CK_STD_ITEM_TYPE 保持一致，共 11 种：
 *   NAMING / FORMAT / LENGTH / DOMAIN / NULLABLE / UNIQUE /
 *   DEFAULT / PRECISION / RELATION / BUSINESS / CUSTOM
 *
 * 每个类型声明：
 *   - label       中文名
 *   - color       Ant Design 标签色（用于 tag）
 *   - icon        Ant Design 图标名
 *   - checkTarget 检查对象分类（METADATA/DATA/MANUAL）
 *   - fields      该类型需要展示的填写字段（用于表单联动）
 *   - fieldHints  各字段的 placeholder 填写示例
 *   - example     完整填写示例说明
 *
 * @since 2026-08-17
 */

export const STANDARD_TYPE_META = {
  NAMING: {
    label: '命名规范',
    color: 'blue',
    icon: 'edit',
    checkTarget: 'METADATA',
    fields: ['regexPattern'],
    fieldHints: {
      regexPattern: '列名正则，如 ^[A-Z][A-Z0-9_]*$（留空按默认大写下划线规范）'
    },
    example: '列名 T_ORD_001 ✅ / t_ord ❌'
  },
  FORMAT: {
    label: '格式约束',
    color: 'geekblue',
    icon: 'layout',
    checkTarget: 'DATA',
    fields: ['valueType', 'regexPattern'],
    fieldHints: {
      valueType: '值类型，如 PATTERN / STRING / NUMBER / DATE / BOOLEAN',
      regexPattern: '数据格式正则，如 ^P[0-9]{3}$'
    },
    example: '值类型 PATTERN，正则 ^P[0-9]{3}$：P001 ✅ / P-1 ❌'
  },
  LENGTH: {
    label: '长度约束',
    color: 'purple',
    icon: 'column-width',
    checkTarget: 'DATA',
    fields: ['minValue', 'maxValue'],
    fieldHints: {
      minValue: '最小长度，如 1',
      maxValue: '最大长度，如 50'
    },
    example: '长度 [1,50]：A123 ✅ / 51 字符 ❌'
  },
  DOMAIN: {
    label: '值域约束',
    color: 'orange',
    icon: 'appstore',
    checkTarget: 'DATA',
    fields: ['enumValues', 'minValue', 'maxValue'],
    fieldHints: {
      enumValues: '枚举值，如 0=否,1=是 或 客运,货运,调机',
      minValue: '数值下限（可选），如 0',
      maxValue: '数值上限（可选），如 950'
    },
    example: '枚举 客运,货运,调机：客运 ✅ / 1 ❌；或数值范围 [0,950]'
  },
  NULLABLE: {
    label: '空值约束',
    color: 'red',
    icon: 'close-circle',
    checkTarget: 'METADATA',
    fields: ['standardValue'],
    fieldHints: {
      standardValue: '空值约束，如 NOT NULL'
    },
    example: 'NOT NULL：字段含 NULL ❌'
  },
  UNIQUE: {
    label: '唯一性',
    color: 'green',
    icon: 'key',
    checkTarget: 'DATA',
    fields: ['standardValue'],
    fieldHints: {
      standardValue: '唯一性标记，如 UNIQUE'
    },
    example: 'UNIQUE：出现重复值 ❌'
  },
  DEFAULT: {
    label: '默认值',
    color: 'geekblue',
    icon: 'edit',
    checkTarget: 'METADATA',
    fields: ['standardValue'],
    fieldHints: {
      standardValue: '默认值，如 0 或 SYSDATE'
    },
    example: '默认值 0：列默认值非 0 ❌'
  },
  PRECISION: {
    label: '精度约束',
    color: 'purple',
    icon: 'number',
    checkTarget: 'METADATA',
    fields: ['standardValue'],
    fieldHints: {
      standardValue: '精度,小数位，如 10,2'
    },
    example: 'NUMBER(10,2)：DECIMAL(8,0) ❌'
  },
  RELATION: {
    label: '外键/引用',
    color: 'geekblue',
    icon: 'apartment',
    checkTarget: 'METADATA',
    fields: ['standardValue'],
    fieldHints: {
      standardValue: '引用表.列，如 DIM_PRODUCT.PRODUCT_ID'
    },
    example: '外键指向 DIM_PRODUCT.PRODUCT_ID'
  },
  BUSINESS: {
    label: '业务含义',
    color: 'orange',
    icon: 'solution',
    checkTarget: 'MANUAL',
    fields: ['standardValue'],
    fieldHints: {
      standardValue: '业务口径/标准值，如 起飞→着陆间隔(小时)'
    },
    example: '标准值 起飞→着陆间隔(小时)，描述写计算口径（人工核对）'
  },
  CUSTOM: {
    label: '自定义规则',
    color: 'purple',
    icon: 'setting',
    checkTarget: 'DATA',
    fields: ['regexPattern'],
    fieldHints: {
      regexPattern: '自定义正则，如 ^[A-Z]{2}\\d{4}$'
    },
    example: '^[A-Z]{2}\\d{4}$：AB1234 ✅ / A123 ❌'
  }
}

// ==================== 派生便捷对象 ====================

/** 类型码 → 中文名 */
export const TYPE_LABELS = {}
/** 类型码 → 标签色 */
export const TYPE_COLORS = {}
/** 类型码 → 图标名 */
export const TYPE_ICONS = {}
/** 类型码 → 需要展示的填写字段 */
export const TYPE_FIELDS = {}

Object.keys(STANDARD_TYPE_META).forEach((code) => {
  const meta = STANDARD_TYPE_META[code]
  TYPE_LABELS[code] = meta.label
  TYPE_COLORS[code] = meta.color
  TYPE_ICONS[code] = meta.icon
  TYPE_FIELDS[code] = meta.fields
})

/** 下拉选项（a-select-option 遍历用） */
export const TYPE_OPTIONS = Object.keys(STANDARD_TYPE_META).map((code) => ({
  value: code,
  label: STANDARD_TYPE_META[code].label
}))

/** FORMAT 类型的值类型下拉选项 */
export const VALUE_TYPE_OPTIONS = [
  { value: 'PATTERN', label: 'PATTERN（正则格式）' },
  { value: 'STRING', label: 'STRING（字符串）' },
  { value: 'NUMBER', label: 'NUMBER（数值）' },
  { value: 'DATE', label: 'DATE（日期）' },
  { value: 'BOOLEAN', label: 'BOOLEAN（布尔）' }
]

/** 取某类型的填写字段集合 */
export function fieldsOf(type) {
  const meta = STANDARD_TYPE_META[type]
  return meta ? meta.fields : []
}

/** 取某类型下某字段的 placeholder */
export function hintOf(type, field) {
  const meta = STANDARD_TYPE_META[type]
  if (!meta || !meta.fieldHints) return ''
  return meta.fieldHints[field] || ''
}

export default {
  STANDARD_TYPE_META,
  TYPE_LABELS,
  TYPE_COLORS,
  TYPE_ICONS,
  TYPE_FIELDS,
  TYPE_OPTIONS,
  VALUE_TYPE_OPTIONS,
  fieldsOf,
  hintOf
}
