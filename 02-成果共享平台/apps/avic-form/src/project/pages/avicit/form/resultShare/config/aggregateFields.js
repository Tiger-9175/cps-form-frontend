/**
 * 「全部成果」聚合视图的公共列（动态查询 §7.1 #28 /result-query/aggregate）
 *
 * 全部成果没有单一分类的字段定义，因此使用固定的公共列（与 RESULT_RECORD 主表冗余列一致）。
 * 结构刻意与 ResultFieldDefResponse 对齐，可直接喂给 DynamicListTable / FilterBar。
 */

export const AGGREGATE_FIELD_DEFS = [
  { fieldKey: 'resultCode', fieldName: '成果编号', fieldType: 'TEXT', isRequired: false, showInList: true, showInForm: false, showInDetail: true, isFilterable: true, isSearchable: true, listWidth: 150, sortNo: 10, status: 'ENABLED', optionsSource: 'NONE' },
  { fieldKey: 'resultName', fieldName: '成果名称', fieldType: 'TEXT', isRequired: false, showInList: true, showInForm: false, showInDetail: true, isFilterable: true, isSearchable: true, listWidth: 240, sortNo: 20, status: 'ENABLED', optionsSource: 'NONE' },
  { fieldKey: 'categoryName', fieldName: '所属种类', fieldType: 'TEXT', isRequired: false, showInList: true, showInForm: false, showInDetail: true, isFilterable: false, isSearchable: false, listWidth: 150, sortNo: 30, status: 'ENABLED', optionsSource: 'NONE' },
  { fieldKey: 'yearNo', fieldName: '年度', fieldType: 'TEXT', isRequired: false, showInList: true, showInForm: false, showInDetail: true, isFilterable: true, isSearchable: true, listWidth: 90, sortNo: 40, status: 'ENABLED', optionsSource: 'NONE' },
  { fieldKey: 'ownerUser', fieldName: '负责人', fieldType: 'USER', isRequired: false, showInList: true, showInForm: false, showInDetail: true, isFilterable: true, isSearchable: true, listWidth: 110, sortNo: 50, status: 'ENABLED', optionsSource: 'NONE' },
  { fieldKey: 'ownerOrg', fieldName: '主承单位', fieldType: 'ORG', isRequired: false, showInList: true, showInForm: false, showInDetail: true, isFilterable: true, isSearchable: true, listWidth: 150, sortNo: 60, status: 'ENABLED', optionsSource: 'NONE' },
  { fieldKey: 'status', fieldName: '状态', fieldType: 'TEXT', isRequired: false, showInList: true, showInForm: false, showInDetail: true, isFilterable: false, isSearchable: false, listWidth: 100, sortNo: 70, status: 'ENABLED', optionsSource: 'NONE' },
  { fieldKey: 'updateTime', fieldName: '更新时间', fieldType: 'DATETIME', isRequired: false, showInList: true, showInForm: false, showInDetail: true, isFilterable: false, isSearchable: false, listWidth: 170, sortNo: 80, status: 'ENABLED', optionsSource: 'NONE' }
]

/** 全部分类的伪节点 key（a-tree 里表示「全部成果」） */
export const ALL_CATEGORY_KEY = '__ALL__'

export default { AGGREGATE_FIELD_DEFS, ALL_CATEGORY_KEY }
