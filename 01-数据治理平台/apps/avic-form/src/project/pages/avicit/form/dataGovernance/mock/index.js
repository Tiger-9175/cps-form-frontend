/**
 * 航枢（HangShu）- 静态数据加载器
 * 为无后端环境提供完整的演示数据集
 * 
 * 使用方式：
 *   1. 页面中 import { loadStaticData } from '@projectPages/avicit/form/dataGovernance/mock'
 *   2. mounted() 中调用 loadStaticData(this, 'pageName')
 */
import * as mock from './data'
import { USE_MOCK_DATA } from './config'

// 相对时间辅助函数（用于 Mock 数据中的 generateTime 字段）
function ago(hours) {
  if (hours <= 0) return '刚刚'
  if (hours < 24) return hours + '小时前'
  var days = Math.floor(hours / 24)
  if (days === 1) return '1天前'
  if (days < 7) return days + '天前'
  var weeks = Math.floor(days / 7)
  return weeks + '周前'
}
import { mdmService } from '../data/mdmService'
import {
  mockDomains,
  mockAttributes,
  mockCodeRules,
  mockRecords,
  mockMatchRules,
  mockDashboardSummary,
  mockSourceViews,
  mockFieldMappings,
  mockSyncLogs,
  mockSqlPreviewResults,
  mockDistConfigs,
  mockDistLogs,
  mockMdmQualityRules,
  mockMdmStandardItems
} from './mdmMockData'
import { buildAnchorKey } from '../utils/fieldAnchor'
import { fieldAnchorMap } from './fieldAnchorMockData'

// ===== 数据标准三基座共享源数据（Phase 3：双向血缘 / 安全映射）=====
// 数据元源（唯一事实来源，DataElementList / ReferenceDictView 共享）
const DATA_ELEMENT_SOURCE = [
  { id: 1, elementId: 'DE001', chName: '人员姓名', enName: 'PersonName', definition: '人员的全名标识', dataType: '字符串', dataFormat: 'VARCHAR(32)', valueDomain: '', standardSource: 'GB/T 19488.1-2004', sensitiveLevel: '普通', termId: 'T001', termName: '姓名', status: '启用', createTime: '2026-01-15' },
  { id: 2, elementId: 'DE002', chName: '身份证号', enName: 'IDCardNumber', definition: '公民身份号码，18位数字加校验位', dataType: '字符串', dataFormat: 'CHAR(18)', valueDomain: '', standardSource: 'GB 11643-1999', sensitiveLevel: '敏感', termId: 'T002', termName: '身份证号', status: '启用', createTime: '2026-01-15' },
  { id: 3, elementId: 'DE003', chName: '手机号码', enName: 'MobilePhone', definition: '移动电话号码，11位数字', dataType: '字符串', dataFormat: 'CHAR(11)', valueDomain: '', standardSource: 'GB/T 19488.1-2004', sensitiveLevel: '敏感', termId: 'T003', termName: '手机号码', status: '启用', createTime: '2026-02-10' },
  { id: 4, elementId: 'DE004', chName: '统一社会信用代码', enName: 'UnifiedSocialCreditCode', definition: '法人及其他组织唯一身份标识，18位', dataType: '字符串', dataFormat: 'CHAR(18)', valueDomain: '', standardSource: 'GB 32100-2015', sensitiveLevel: '普通', termId: 'T004', termName: '统一社会信用代码', status: '启用', createTime: '2026-02-10' },
  { id: 5, elementId: 'DE005', chName: '出生日期', enName: 'BirthDate', definition: '人员的出生日期', dataType: '日期', dataFormat: 'DATE', valueDomain: '', standardSource: 'GB/T 7408-2005', sensitiveLevel: '普通', termId: 'T005', termName: '日期', status: '启用', createTime: '2026-03-05' },
  { id: 6, elementId: 'DE006', chName: '交易金额', enName: 'TransactionAmount', definition: '交易涉及的货币金额', dataType: '数字', dataFormat: 'DECIMAL(18,2)', valueDomain: '', unit: '元', standardSource: 'GB/T 19488.1-2004', sensitiveLevel: '重要', termId: 'T006', termName: '金额', status: '启用', createTime: '2026-03-05' },
  { id: 7, elementId: 'DE007', chName: '增长率', enName: 'GrowthRate', definition: '指标的增长或变化百分比', dataType: '数字', dataFormat: 'DECIMAL(5,2)', valueDomain: '', unit: '%', standardSource: 'GB/T 19488.1-2004', sensitiveLevel: '普通', termId: 'T007', termName: '百分比', status: '启用', createTime: '2026-04-20' },
  { id: 8, elementId: 'DE008', chName: '电子邮箱', enName: 'EmailAddress', definition: '电子邮件地址', dataType: '字符串', dataFormat: 'VARCHAR(64)', valueDomain: '', standardSource: 'GB/T 19488.1-2004', sensitiveLevel: '敏感', termId: 'T008', termName: '电子邮箱', status: '启用', createTime: '2026-04-20' },
  { id: 9, elementId: 'DE009', chName: '通讯地址', enName: 'PostalAddress', definition: '通讯或联系地址', dataType: '字符串', dataFormat: 'VARCHAR(256)', valueDomain: '', standardSource: 'GB/T 19488.1-2004', sensitiveLevel: '普通', termId: 'T009', termName: '地址', status: '停用', createTime: '2026-05-08' },
  { id: 10, elementId: 'DE010', chName: '邮政编码', enName: 'PostalCode', definition: '邮政区域编码，6位数字', dataType: '字符串', dataFormat: 'CHAR(6)', valueDomain: '', standardSource: 'GB/T 2659-2000', sensitiveLevel: '普通', termId: 'T010', termName: '邮政编码', status: '启用', createTime: '2026-05-08' },
  { id: 11, elementId: 'DE011', chName: '性别', enName: 'Gender', definition: '人员的性别分类', dataType: '枚举', dataFormat: 'CHAR(1)', valueDomain: 'GENDER', standardSource: 'GB/T 2261.1-2003', sensitiveLevel: '普通', termId: '', termName: '', status: '启用', createTime: '2026-06-12' },
  { id: 12, elementId: 'DE012', chName: '证件类型', enName: 'IDType', definition: '身份证明文件的类型', dataType: '枚举', dataFormat: 'CHAR(2)', valueDomain: 'ID_TYPE', standardSource: 'GB/T 19488.1-2004', sensitiveLevel: '普通', termId: '', termName: '', status: '启用', createTime: '2026-06-12' },
  { id: 13, elementId: 'DE013', chName: '省份名称', enName: 'ProvinceName', definition: '中国省级行政区名称', dataType: '枚举', dataFormat: 'VARCHAR(20)', valueDomain: 'PROVINCE', standardSource: 'GB/T 2260-2007', sensitiveLevel: '普通', termId: '', termName: '', status: '启用', createTime: '2026-07-01' }
]

// 参考数据码表源（唯一事实来源，ReferenceDictView 共享）
const REFERENCE_DICT_SOURCE = [
  { id: 1, code: 'GENDER', name: '性别', systemCode: 'CORE', systemName: '核心系统', description: '人员性别码表', status: '启用', enabled: true, effectiveDate: '2025-01-01' },
  { id: 2, code: 'ORDER_STATUS', name: '订单状态', systemCode: 'CORE', systemName: '核心系统', description: '订单流转状态码表', status: '启用', enabled: true, effectiveDate: '2025-01-01' },
  { id: 3, code: 'ID_TYPE', name: '证件类型', systemCode: 'HR', systemName: '人力资源系统', description: '身份证、护照、军官证等证件类型', status: '启用', enabled: true, effectiveDate: '2025-03-15' },
  { id: 4, code: 'EDUCATION', name: '学历', systemCode: 'HR', systemName: '人力资源系统', description: '学历层次码表', status: '启用', enabled: true, effectiveDate: '2025-03-15' },
  { id: 5, code: 'PROVINCE', name: '省份', systemCode: 'COMMON', systemName: '通用基础', description: '中国省级行政区划码表', status: '启用', enabled: true, effectiveDate: '2025-01-01' },
  { id: 6, code: 'MARITAL_STATUS', name: '婚姻状况', systemCode: 'CORE', systemName: '核心系统', description: '婚姻状况码表', status: '启用', enabled: true, effectiveDate: '2025-01-01' },
  { id: 7, code: 'PAYMENT_METHOD', name: '支付方式', systemCode: 'FINANCE', systemName: '财务系统', description: '支付渠道类型码表', status: '停用', enabled: false, effectiveDate: '2024-06-01' },
  { id: 8, code: 'DEGREE_LEVEL', name: '学位等级', systemCode: 'HR', systemName: '人力资源系统', description: '学士、硕士、博士学位等级码表', status: '启用', enabled: true, effectiveDate: '2025-03-15' }
]

// Phase 3 打通安全映射：数据元敏感等级 → 密级码表（sourceClassificationGrades）
// 普通→内部(INTERNAL) / 重要→秘密(SECRET) / 敏感→机密(CONFIDENTIAL)
const SENSITIVE_LEVEL_TO_GRADE_CODE = {
  '普通': 'INTERNAL',
  '重要': 'SECRET',
  '敏感': 'CONFIDENTIAL'
}
function resolveSecurityGrade(sensitiveLevel) {
  var gradeCode = SENSITIVE_LEVEL_TO_GRADE_CODE[sensitiveLevel]
  if (!gradeCode) return null
  var grade = (mock.sourceClassificationGrades || []).find(function(g) { return g.gradeCode === gradeCode })
  if (!grade) return null
  return {
    id: grade.id,
    code: grade.gradeCode,
    name: grade.gradeName,
    level: grade.gradeLevel,
    color: grade.color
  }
}

// ===== Phase 4：下游派生规则 —— 从数据元/参考数据自动派生质量规则与安全打标 =====
// GB/T 43697 安全分类分级字典（安全打标派生依据）
const SECURITY_CATEGORY_LEVELS = {
  PERSONAL_INFO: {
    name: '个人信息类',
    levels: {
      '普通': { code: 'PI-L1', name: 'L1-一般' },
      '敏感': { code: 'PI-L2', name: 'L2-敏感' },
      '重要': { code: 'PI-L3', name: 'L3-重要' }
    }
  },
  ORG_BUSINESS: {
    name: '组织经营类',
    levels: {
      '普通': { code: 'OB-L1', name: 'L1-内部' },
      '敏感': { code: 'OB-L2', name: 'L2-商业秘密' },
      '重要': { code: 'OB-L3', name: 'L3-核心机密' }
    }
  }
}

// 判断数据元是否含个人识别特征（用于安全分类派生）
function isPersonalInfoElement(dataElement) {
  return /证件|身份证|手机|邮箱|地址|姓名|性别|出生/.test(dataElement.chName || '')
}

// 从数据元派生质量规则（完整性 / 格式 / 值域 三类）
function deriveQualityRules(dataElements, dictList) {
  var rules = []
  dataElements.forEach(function(de) {
    if (de.sensitiveLevel && de.sensitiveLevel !== '普通') {
      rules.push({
        ruleId: 'INTEGRITY-' + de.elementId,
        ruleName: de.chName + '完整性校验',
        ruleCategory: '完整性',
        ruleType: '非空校验',
        elementId: de.elementId,
        elementName: de.chName,
        sensitiveLevel: de.sensitiveLevel,
        logicDesc: '字段「' + de.chName + '」不允许为空',
        severity: de.sensitiveLevel === '敏感' ? 'HIGH' : 'MEDIUM'
      })
    }
    if (de.dataFormat) {
      rules.push({
        ruleId: 'FORMAT-' + de.elementId,
        ruleName: de.chName + '格式校验',
        ruleCategory: '格式',
        ruleType: '格式校验',
        elementId: de.elementId,
        elementName: de.chName,
        sensitiveLevel: de.sensitiveLevel,
        logicDesc: '字段「' + de.chName + '」应符合格式 ' + de.dataFormat,
        severity: 'MEDIUM'
      })
    }
    if (de.valueDomain) {
      var dict = (dictList || []).find(function(c) { return c.code === de.valueDomain })
      var dictName = dict ? dict.name : de.valueDomain
      rules.push({
        ruleId: 'DOMAIN-' + de.elementId,
        ruleName: de.chName + '值域校验',
        ruleCategory: '值域',
        ruleType: '值域校验',
        elementId: de.elementId,
        elementName: de.chName,
        sensitiveLevel: de.sensitiveLevel,
        dictCode: de.valueDomain,
        dictName: dictName,
        logicDesc: '字段「' + de.chName + '」取值须在码表 [' + dictName + '] 范围内',
        severity: 'HIGH'
      })
    }
  })
  return rules
}

// 从数据元派生安全分类分级打标（GB/T 43697）
function deriveSecurityMarkings(dataElements) {
  var markings = []
  dataElements.forEach(function(de) {
    var grade = resolveSecurityGrade(de.sensitiveLevel)
    var isPersonal = isPersonalInfoElement(de)
    var category = isPersonal ? SECURITY_CATEGORY_LEVELS.PERSONAL_INFO : SECURITY_CATEGORY_LEVELS.ORG_BUSINESS
    var level = category.levels[de.sensitiveLevel] || null
    markings.push({
      elementId: de.elementId,
      elementName: de.chName,
      sensitiveLevel: de.sensitiveLevel,
      gradeName: grade ? grade.name : '未映射',
      categoryCode: isPersonal ? 'PERSONAL_INFO' : 'ORG_BUSINESS',
      categoryName: category.name,
      levelCode: level ? level.code : '',
      levelName: level ? level.name : ''
    })
  })
  return markings
}

// 页面名 → 数据加载映射
const PAGE_LOADERS = {
  // ===== 数据标准三基座：Phase 4 下游派生规则 =====
  'DerivedQualityRulesView': (vm) => {
    vm.derivedRules = deriveQualityRules(DATA_ELEMENT_SOURCE, REFERENCE_DICT_SOURCE)
    vm.loading = false
  },
  'DerivedSecurityMarkingView': (vm) => {
    vm.derivedMarkings = deriveSecurityMarkings(DATA_ELEMENT_SOURCE)
    vm.loading = false
  },

  // ===== MDM 主数据管理 =====
  'MdmDashboard': (vm) => {
    // 注入域列表和汇总数据
    vm.domains = mockDomains.map(d => ({ ...d }))
    vm.summary = { ...mockDashboardSummary }
    vm.loading = false

    // P1：注入 meta table 选项列表（从 sourceBusinessMeta 派生）
    vm.metaTableOptions = (mock.sourceBusinessMeta || []).map(m => ({
      id: m.id,
      tableName: m.tableName,
      businessName: m.businessName || m.tableName,
      description: m.description || ''
    }))

    // P2：注入资产目录扁平列表（供 assetCatalogPathText 回溯路径）
    vm.assetCategoryFlat = (mock.sourceAssetCategories || []).map(n => ({
      id: n.id, code: n.code, name: n.name, parentId: n.parentId, levelNum: n.levelNum
    }))

    // 重写 showDomainDetail：从 mock 数据加载属性、编码规则、质量规则、标准引用
    vm.showDomainDetail = function(record) {
      vm.currentDomain = record
      vm.detailDrawerVisible = true
      const domainId = record.id
      vm.currentAttributes = (mockAttributes[domainId] || []).map(a => ({ ...a }))
      vm.currentCodeRule = mockCodeRules[domainId] ? { ...mockCodeRules[domainId] } : null
      // P1：加载质量规则
      vm.currentQualityRules = (mockMdmQualityRules[domainId] || []).map(r => ({ ...r }))
      // P1：加载标准项引用
      vm.currentStandardItem = mockMdmStandardItems[domainId] ? { ...mockMdmStandardItems[domainId] } : null
      // P1：加载关联元数据表
      vm.currentMetaTable = record.metaTableId
        ? (vm.metaTableOptions || []).find(m => m.id === record.metaTableId) || null
        : null
      vm.currentDomain = { ...record }
      // 模拟编码预览
      if (vm.currentCodeRule) {
        vm.codePreview = mockPreviewCode(vm.currentCodeRule, record)
      } else {
        vm.codePreview = ''
      }
    }

    // 重写 loadCodePreview（mock）
    vm.loadCodePreview = function(rule) {
      vm.codePreview = mockPreviewCode(rule, vm.currentDomain)
    }

    // 重写 reloadDomainDetail（mock）
    vm.reloadDomainDetail = async function() {
      const domainId = vm.currentDomain.id || vm.currentDomain.ID
      vm.currentAttributes = (mockAttributes[domainId] || []).map(a => ({ ...a }))
      vm.currentCodeRule = mockCodeRules[domainId] ? { ...mockCodeRules[domainId] } : null
      // P1：刷新附加数据
      vm.currentQualityRules = (mockMdmQualityRules[domainId] || []).map(r => ({ ...r }))
      vm.currentStandardItem = mockMdmStandardItems[domainId] ? { ...mockMdmStandardItems[domainId] } : null
      vm.currentMetaTable = vm.currentDomain.metaTableId
        ? (vm.metaTableOptions || []).find(m => m.id === vm.currentDomain.metaTableId) || null
        : null
      if (vm.currentCodeRule) {
        vm.codePreview = mockPreviewCode(vm.currentCodeRule, vm.currentDomain)
      }
    }

    // 重写属性 CRUD（mock）：直接操作 mockAttributes 数组
    vm.handleAttrSubmit = async function() {
      if (!vm.attrForm.attrCode || !vm.attrForm.attrName) {
        vm.$message.warning('属性编码和名称不能为空')
        return
      }
      const domainId = vm.currentDomain.id || vm.currentDomain.ID
      if (!mockAttributes[domainId]) mockAttributes[domainId] = []

      if (vm.isEditAttr) {
        // 编辑：找到对应项更新
        const arr = mockAttributes[domainId]
        const idx = arr.findIndex(a => (a.attrCode || a.ATTR_CODE) === vm.attrForm.attrCode)
        if (idx >= 0) {
          arr[idx] = {
            ...arr[idx],
            attrName: vm.attrForm.attrName,
            dataType: vm.attrForm.dataType,
            dataLength: vm.attrForm.dataLength,
            enumValues: vm.attrForm.enumValues,
            isUnique: vm.attrFlags.includes('isUnique') ? 1 : 0,
            isMandatory: vm.attrFlags.includes('isMandatory') ? 1 : 0,
            isKeyAttr: vm.attrFlags.includes('isKeyAttr') ? 1 : 0,
            defaultValue: vm.attrForm.defaultValue,
            placeholder: vm.attrForm.placeholder,
            sortOrder: vm.attrForm.sortOrder
          }
        }
        vm.$message.success('属性更新成功（模拟）')
      } else {
        // 新增
        const newId = Math.max(0, ...mockAttributes[domainId].map(a => a.id || 0)) + 1
        mockAttributes[domainId].push({
          id: newId,
          domainId,
          attrCode: vm.attrForm.attrCode,
          attrName: vm.attrForm.attrName,
          dataType: vm.attrForm.dataType,
          dataLength: vm.attrForm.dataLength,
          enumValues: vm.attrForm.enumValues,
          isUnique: vm.attrFlags.includes('isUnique') ? 1 : 0,
          isMandatory: vm.attrFlags.includes('isMandatory') ? 1 : 0,
          isKeyAttr: vm.attrFlags.includes('isKeyAttr') ? 1 : 0,
          defaultValue: vm.attrForm.defaultValue,
          placeholder: vm.attrForm.placeholder,
          sortOrder: vm.attrForm.sortOrder
        })
        vm.$message.success('属性创建成功（模拟）')
      }
      vm.attrModalVisible = false
      vm.reloadDomainDetail()
    }

    vm.handleDeleteAttr = async function(record) {
      const domainId = vm.currentDomain.id || vm.currentDomain.ID
      const id = record.id || record.ID
      if (mockAttributes[domainId]) {
        mockAttributes[domainId] = mockAttributes[domainId].filter(a => (a.id || a.ID) !== id)
      }
      vm.$message.success('属性已删除（模拟）')
      vm.reloadDomainDetail()
    }

    // 重写编码规则 CRUD（mock）
    vm.loadRulePreview = function() {
      vm.rulePreviewLoading = true
      setTimeout(() => {
        vm.rulePreview = mockPreviewCode(vm.codeRuleForm, vm.currentDomain)
        vm.rulePreviewLoading = false
      }, 200)
    }

    vm.handleCodeRuleSubmit = async function() {
      if (!vm.codeRuleForm.ruleName) {
        vm.$message.warning('规则名称不能为空')
        return
      }
      const domainId = vm.currentDomain.id || vm.currentDomain.ID
      const payload = {
        id: vm.codeRuleForm.id,
        domainId,
        ruleName: vm.codeRuleForm.ruleName,
        rulePattern: vm.codeRuleForm.rulePattern,
        prefix: vm.codeRuleForm.prefix,
        includeDomain: vm.codeRuleForm.includeDomain ? 1 : 0,
        seqLength: vm.codeRuleForm.seqLength,
        currentSeq: vm.codeRuleForm.currentSeq,
        includeDate: vm.codeRuleForm.includeDate ? 1 : 0,
        dateFormat: vm.codeRuleForm.dateFormat,
        randomLength: vm.codeRuleForm.randomLength,
        description: vm.codeRuleForm.description,
        enabled: 1
      }
      if (vm.isEditCodeRule && vm.codeRuleForm.id) {
        mockCodeRules[domainId] = { ...payload }
        vm.$message.success('编码规则更新成功（模拟）')
      } else {
        const newId = Math.max(0, ...Object.values(mockCodeRules).map(r => r.id || 0)) + 1
        payload.id = newId
        mockCodeRules[domainId] = { ...payload }
        vm.$message.success('编码规则创建成功（模拟）')
      }
      vm.codeRuleModalVisible = false
      vm.reloadDomainDetail()
    }

    // 重写 showRecordManage：从 mock 加载域属性定义，供记录表单动态字段使用
    vm.showRecordManage = function(record) {
      const prevDomainId = vm.currentDomain && (vm.currentDomain.id || vm.currentDomain.ID)
      const newDomainId = record.id || record.ID
      vm.currentDomain = record
      vm.recordDrawerVisible = true
      vm.recordKeyword = ''
      vm.recordStatusFilter = undefined
      // 切换域或首次进入时，从 mock 加载属性定义
      if (prevDomainId !== newDomainId || !vm.currentAttributes || vm.currentAttributes.length === 0) {
        vm.currentAttributes = (mockAttributes[newDomainId] || []).map(a => ({ ...a }))
        vm.currentCodeRule = mockCodeRules[newDomainId] ? { ...mockCodeRules[newDomainId] } : null
      }
      vm.loadRecords()
    }

    // 重写 loadRecords：从 mock 数据按域ID+关键字+状态过滤
    vm.loadRecords = function() {
      vm.recordLoading = true
      setTimeout(() => {
        const domainId = vm.currentDomain.id
        let list = (mockRecords || []).filter(r => r.domainId === domainId)
        if (vm.recordKeyword) {
          const kw = vm.recordKeyword.toLowerCase()
          list = list.filter(r =>
            (r.recordName || '').toLowerCase().includes(kw) ||
            (r.recordCode || '').toLowerCase().includes(kw))
        }
        if (vm.recordStatusFilter) {
          list = list.filter(r => r.status === vm.recordStatusFilter)
        }
        vm.records = list.map(r => ({ ...r }))
        vm.recordLoading = false
      }, 150)
    }

    // 重写 checkDuplicates：模拟三层匹配策略
    vm.checkDuplicates = function(record) {
      const target = mockRecords.find(r => r.id === record.id) || record
      const candidates = mockRecords.filter(r =>
        r.domainId === target.domainId && r.id !== target.id)
      const exactMatches = candidates
        .filter(r => r.recordCode === target.recordCode)
        .map(r => ({ record: { ...r }, similarity: 1.0, matchType: 'EXACT', ruleName: '编码精确匹配' }))
      const fuzzyMatches = candidates
        .map(r => {
          const sim = calcNameSimilarity(target.recordName, r.recordName)
          return { record: { ...r }, similarity: sim, matchType: 'FUZZY', ruleName: '名称模糊匹配' }
        })
        .filter(r => r.similarity >= 0.85)
      const customMatches = candidates
        .filter(r => {
          try {
            const a = JSON.parse(target.attributesJson || '{}')
            const b = JSON.parse(r.attributesJson || '{}')
            return a.tax_id && b.tax_id && a.tax_id === b.tax_id
          } catch (e) { return false }
        })
        .map(r => ({ record: { ...r }, similarity: 1.0, matchType: 'CUSTOM', ruleName: '税号精确匹配' }))
      const totalCount = exactMatches.length + fuzzyMatches.length + customMatches.length
      vm.dedupResult = {
        hasDuplicates: totalCount > 0,
        totalCount,
        exactMatches, fuzzyMatches, customMatches
      }
      vm.dedupModalVisible = true
    }

    // 重写 distributeRecord：模拟分发成功
    vm.distributeRecord = function(record) {
      vm.$message.success('分发完成（模拟）: 记录 ' + (record.recordCode || record.id) + ' 已推送到目标系统')
    }

    // 重写 handleDomainSubmit：模拟域创建/更新
    vm.handleDomainSubmit = function() {
      if (!vm.domainForm.domainCode || !vm.domainForm.domainName) {
        vm.$message.warning('请填写域编码和域名称')
        return
      }
      vm.submitting = true
      setTimeout(() => {
        if (vm.isEditDomain) {
          const idx = mockDomains.findIndex(d => d.id === vm.currentDomain.id)
          if (idx >= 0) Object.assign(mockDomains[idx], vm.domainForm)
          vm.$message.success('更新成功（模拟）')
        } else {
          const newId = Math.max(...mockDomains.map(d => d.id)) + 1
          mockDomains.push({
            id: newId,
            ...vm.domainForm,
            createTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
            createBy: 'admin',
            // P1/P2 预留字段初始化
            metaTableId: null,
            standardItemId: null,
            assetCatalogId: null
          })
          mockDashboardSummary.totalDomains = mockDomains.length
          mockDashboardSummary.domainStats.push({ domainId: newId, domainCode: vm.domainForm.domainCode, domainName: vm.domainForm.domainName, recordCount: 0, goldenCount: 0 })
          vm.$message.success('创建成功（模拟）')
        }
        vm.domainModalVisible = false
        vm.domains = mockDomains.map(d => ({ ...d }))
        vm.summary = { ...mockDashboardSummary }
        vm.submitting = false
      }, 300)
    }

    // 重写 handleDeleteDomain：模拟删除
    vm.handleDeleteDomain = function(record) {
      const idx = mockDomains.findIndex(d => d.id === record.id)
      if (idx >= 0) {
        mockDomains.splice(idx, 1)
        mockDashboardSummary.totalDomains = mockDomains.length
        mockDashboardSummary.domainStats = mockDashboardSummary.domainStats.filter(s => s.domainId !== record.id)
      }
      vm.$message.success('删除成功（模拟）')
      vm.domains = mockDomains.map(d => ({ ...d }))
      vm.summary = { ...mockDashboardSummary }
    }

    // ===== 源视图（数据接入层）=====
    // 重写 showSourceViewPanel：从 mock 加载源视图
    vm.showSourceViewPanel = function(record) {
      vm.currentDomain = { ...record }
      vm.sourceViewDrawerVisible = true
      const domainId = record.id
      const view = mockSourceViews[domainId]
      if (view) {
        vm.currentSourceView = { ...view }
        vm.currentFieldMappings = (mockFieldMappings[view.id] || []).map(m => ({ ...m }))
      } else {
        vm.currentSourceView = null
        vm.currentFieldMappings = []
      }
      vm.sourceViewForm = {
        viewName: vm.currentSourceView ? vm.currentSourceView.viewName : '',
        sourceSql: vm.currentSourceView ? vm.currentSourceView.sourceSql : '',
        description: vm.currentSourceView ? vm.currentSourceView.description : '',
        keyField: vm.currentSourceView ? vm.currentSourceView.keyField : ''
      }
      vm.sqlPreviewResult = null
      vm.syncLogs = (view ? mockSyncLogs[view.id] : []) || []
    }

    // 重写 previewSourceSql：模拟 SQL 预览
    vm.previewSourceSql = function() {
      const sql = vm.sourceViewForm.sourceSql
      if (!sql || !sql.trim()) {
        vm.$message.warning('请输入采集 SQL')
        return
      }
      vm.sqlPreviewLoading = true
      setTimeout(() => {
        const domainCode = vm.currentDomain.domainCode
        const key = domainCode === 'CUSTOMER' ? 'customer' : (domainCode === 'SUPPLIER' ? 'supplier' : null)
        if (key && mockSqlPreviewResults[key]) {
          vm.sqlPreviewResult = JSON.parse(JSON.stringify(mockSqlPreviewResults[key]))
        } else {
          // 兜底：从 SQL 解析列名（简单实现）
          const colMatch = sql.match(/SELECT\s+([\s\S]*?)\s+FROM/i)
          const cols = colMatch ? colMatch[1].split(',').map(s => {
            const m = s.trim().match(/AS\s+(\w+)/i)
            return m ? m[1].toUpperCase() : s.trim().toUpperCase()
          }) : []
          vm.sqlPreviewResult = { columns: cols, rows: [], rowCount: 0, costMs: 0 }
        }
        vm.sqlPreviewLoading = false
        vm.$message.success('SQL 预览完成，共 ' + vm.sqlPreviewResult.rowCount + ' 行')
      }, 400)
    }

    // 重写 saveSourceView：模拟保存源视图
    vm.saveSourceView = function() {
      if (!vm.sourceViewForm.viewName || !vm.sourceViewForm.sourceSql) {
        vm.$message.warning('请填写视图名称和采集 SQL')
        return
      }
      vm.sourceViewSaving = true
      setTimeout(() => {
        const domainId = vm.currentDomain.id
        if (vm.currentSourceView) {
          // 更新
          Object.assign(mockSourceViews[domainId], {
            viewName: vm.sourceViewForm.viewName,
            sourceSql: vm.sourceViewForm.sourceSql,
            description: vm.sourceViewForm.description,
            keyField: vm.sourceViewForm.keyField,
            updateTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
          })
          vm.currentSourceView = { ...mockSourceViews[domainId] }
        } else {
          // 新建
          const newId = Math.max(0, ...Object.keys(mockSourceViews).map(k => parseInt(k))) + 1
          mockSourceViews[domainId] = {
            id: newId, domainId,
            viewName: vm.sourceViewForm.viewName,
            sourceSql: vm.sourceViewForm.sourceSql,
            description: vm.sourceViewForm.description,
            keyField: vm.sourceViewForm.keyField,
            lastSyncTime: null, lastSyncRowCount: null,
            lastSyncStatus: null, lastSyncError: null,
            enabled: 1,
            createTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
            updateTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
            createBy: 'admin', updateBy: 'admin'
          }
          mockFieldMappings[newId] = []
          mockSyncLogs[newId] = []
          vm.currentSourceView = { ...mockSourceViews[domainId] }
          vm.currentFieldMappings = []
        }
        vm.sourceViewSaving = false
        vm.$message.success('源视图保存成功（模拟）')
      }, 300)
    }

    // 重写 saveFieldMappings：模拟保存字段映射
    vm.saveFieldMappings = function() {
      if (!vm.currentSourceView) {
        vm.$message.warning('请先保存源视图')
        return
      }
      vm.fieldMappingSaving = true
      setTimeout(() => {
        const viewId = vm.currentSourceView.id
        mockFieldMappings[viewId] = vm.currentFieldMappings.map((m, i) => ({
          ...m, sourceViewId: viewId, sortOrder: i,
          id: m.id || (viewId * 100 + i + 1)
        }))
        vm.currentFieldMappings = mockFieldMappings[viewId].map(m => ({ ...m }))
        vm.fieldMappingSaving = false
        vm.$message.success('字段映射保存成功（模拟），共 ' + vm.currentFieldMappings.length + ' 条')
      }, 300)
    }

    // 重写 addFieldMapping：新增一行映射
    vm.addFieldMapping = function() {
      vm.currentFieldMappings.push({
        id: null, sourceViewId: vm.currentSourceView ? vm.currentSourceView.id : null,
        sourceField: '', attrId: null, attrCode: '',
        isKeyField: 0, transformExpr: '', sortOrder: vm.currentFieldMappings.length
      })
    }

    // 重写 removeFieldMapping
    vm.removeFieldMapping = function(idx) {
      vm.currentFieldMappings.splice(idx, 1)
    }

    // 重写 executeLoad：模拟执行抽取
    vm.executeLoad = function() {
      if (!vm.currentSourceView) {
        vm.$message.warning('请先保存源视图')
        return
      }
      if (!vm.currentFieldMappings || vm.currentFieldMappings.length === 0) {
        vm.$message.warning('请先配置字段映射')
        return
      }
      vm.executeLoading = true
      setTimeout(() => {
        const domainCode = vm.currentDomain.domainCode
        const domainId = vm.currentDomain.id
        const key = domainCode === 'CUSTOMER' ? 'customer' : (domainCode === 'SUPPLIER' ? 'supplier' : null)
        const previewData = key && mockSqlPreviewResults[key] ? mockSqlPreviewResults[key] : { rowCount: 0 }
        const totalRows = previewData.rowCount
        const now = new Date().toISOString().replace('T', ' ').substring(0, 19)

        // 增量识别（模拟）
        // 第一次抽取：全部新增
        // 后续抽取：全部已存在，模拟其中 2 条字段变更，其余跳过
        if (!vm._syncCount) vm._syncCount = {}
        const count = (vm._syncCount[domainId] = (vm._syncCount[domainId] || 0) + 1)

        let insertedRows = 0
        let updatedRows = 0
        let skippedRows = 0

        if (count === 1) {
          // 首次抽取：全部新增
          insertedRows = totalRows
        } else {
          // 后续抽取：模拟增量
          // 预览数据的前 2 条视为"字段变更"（如联系电话更新），其余视为未变更
          updatedRows = Math.min(2, totalRows)
          skippedRows = totalRows - updatedRows
        }

        // 更新源视图同步状态
        if (vm.currentSourceView) {
          vm.currentSourceView.lastSyncTime = now
          vm.currentSourceView.lastSyncRowCount = totalRows
          vm.currentSourceView.lastSyncStatus = 'SUCCESS'
          vm.currentSourceView.lastSyncError = null
          if (mockSourceViews[domainId]) {
            Object.assign(mockSourceViews[domainId], {
              lastSyncTime: now, lastSyncRowCount: totalRows,
              lastSyncStatus: 'SUCCESS', lastSyncError: null
            })
          }
        }

        // 记录同步日志
        const viewId = vm.currentSourceView.id
        if (!mockSyncLogs[viewId]) mockSyncLogs[viewId] = []
        mockSyncLogs[viewId].unshift({
          id: Date.now(), sourceViewId: viewId, domainId: domainId,
          syncType: 'MANUAL',
          totalRows, insertedRows, updatedRows, skippedRows, failedRows: 0,
          status: 'SUCCESS', errorMsg: null,
          startTime: now, endTime: now, operator: 'admin'
        })
        vm.syncLogs = mockSyncLogs[viewId].map(l => ({ ...l }))

        vm.executeLoading = false
        const msg = '增量抽取完成（模拟）：共 ' + totalRows + ' 行，新增 ' + insertedRows +
                    ' 条，更新 ' + updatedRows + ' 条，跳过 ' + skippedRows + ' 条'
        vm.$message.success(msg)
      }, 800)
    }

    // ===== 记录表单（MdmRecordForm）mock =====
    // 重写 showRecordDetail：打开编辑表单时加载属性定义
    const origShowRecordDetail = vm.showRecordDetail
    vm.showRecordDetail = function(record) {
      vm.currentEditRecord = record
      vm.recordFormVisible = true
    }

    // 重写 showRecordModal：新增记录时确保 currentAttributes 已加载
    const origShowRecordModal = vm.showRecordModal
    vm.showRecordModal = function() {
      vm.currentEditRecord = null
      // 确保 currentAttributes 已加载（防止用户直接点记录管理→新增记录而未经过详情页）
      const domainId = vm.currentDomain && (vm.currentDomain.id || vm.currentDomain.ID)
      if (domainId && (!vm.currentAttributes || vm.currentAttributes.length === 0)) {
        vm.currentAttributes = (mockAttributes[domainId] || []).map(a => ({ ...a }))
      }
      vm.recordFormVisible = true
    }

    // 重写 mdmService.createRecord / updateRecord：Mock 模式下直接操作 mockRecords
    mdmService.createRecord = async function(data) {
      const domainId = data.domainId
      const rule = mockCodeRules[domainId]
      // 生成编码：使用域编码规则或简单自增
      let recordCode = ''
      if (rule) {
        const seq = (rule.currentSeq || 0) + 1
        rule.currentSeq = seq
        const prefix = rule.prefix || ''
        const domainCode = (mockDomains.find(d => d.id === domainId) || {}).domainCode || ''
        const seqStr = String(seq).padStart(rule.seqLength || 6, '0')
        recordCode = prefix + (rule.includeDomain ? domainCode : '') + seqStr
      } else {
        recordCode = 'MDM' + Date.now()
      }
      const newId = (mockRecords.length > 0 ? Math.max(...mockRecords.map(r => r.id || 0)) : 0) + 1
      const newRecord = {
        id: newId,
        domainId,
        recordCode,
        recordName: data.recordName,
        attributesJson: data.attributesJson || '{}',
        status: data.status || 'DRAFT',
        version: 1,
        isGolden: 0,
        createBy: data.createBy || 'admin',
        createTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
        updateBy: data.updateBy || 'admin',
        updateTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
      }
      mockRecords.push(newRecord)
      // 更新统计
      mockDashboardSummary.totalRecords = mockRecords.length
      const stat = mockDashboardSummary.domainStats.find(s => s.domainId === domainId)
      if (stat) stat.recordCount = (stat.recordCount || 0) + 1
      return { success: true, data: newRecord }
    }

    mdmService.updateRecord = async function(id, data) {
      const idx = mockRecords.findIndex(r => r.id === id)
      if (idx >= 0) {
        mockRecords[idx] = {
          ...mockRecords[idx],
          recordName: data.recordName || mockRecords[idx].recordName,
          attributesJson: data.attributesJson || mockRecords[idx].attributesJson,
          status: data.status || mockRecords[idx].status,
          version: (mockRecords[idx].version || 1) + 1,
          updateBy: data.updateBy || 'admin',
          updateTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
        }
        return { success: true, data: mockRecords[idx] }
      }
      return { success: false, message: '记录不存在' }
    }

    // 重写 onRecordFormSuccess：保存后刷新记录列表（成功消息由 handleSubmit 显示，避免重复）
    vm.onRecordFormSuccess = function() {
      vm.loadRecords()
      // 更新统计卡片
      vm.summary = { ...mockDashboardSummary }
    }

    // 重写 showMergeDialog：模拟合并对话框打开
    vm.showMergeDialog = function(candidateRecord) {
      vm.mergeTargetRecord = vm.currentCheckRecord || vm.records[0]
      vm.mergeSourceRecord = candidateRecord
      // 从 dedupResult 中获取相似度
      const allMatches = [
        ...(vm.dedupResult.exactMatches || []),
        ...(vm.dedupResult.fuzzyMatches || []),
        ...(vm.dedupResult.customMatches || [])
      ]
      const match = allMatches.find(m => m.record === candidateRecord || (m.record && m.record.id === candidateRecord.id))
      vm.mergeSimilarity = match ? match.similarity : 1.0
      vm.mergeRuleDesc = match ? (match.ruleName || '') : ''
      vm.mergeDialogVisible = true
    }

    // 重写 onMergeSuccess：模拟合并成功后刷新
    vm.onMergeSuccess = function() {
      vm.$message.success('合并成功（模拟刷新）')
      vm.loadRecords()
      vm.dedupModalVisible = false
    }

    // ===== 匹配规则面板 mock =====
    vm.showMatchRulePanel = function(record) {
      vm.currentDomain = { ...record }
      const domainId = record.id
      vm.currentAttributes = (mockAttributes[domainId] || []).map(a => ({ ...a }))
      vm.matchRulePanelVisible = true
    }

    // 重写 mdmService 匹配规则 CRUD：Mock 模式下直接操作 mockMatchRules
    mdmService.getMatchRules = async function(domainId) {
      return (mockMatchRules[domainId] || []).map(r => ({ ...r }))
    }
    mdmService.createMatchRule = async function(data) {
      if (!mockMatchRules[data.domainId]) mockMatchRules[data.domainId] = []
      const newId = Object.values(mockMatchRules).flat().reduce((max, r) => Math.max(max, r.id || 0), 0) + 1
      const newRule = { ...data, id: newId, createTime: new Date().toISOString().replace('T', ' ').substring(0, 19) }
      mockMatchRules[data.domainId].push(newRule)
      return { success: true, data: newRule }
    }
    mdmService.updateMatchRule = async function(id, data) {
      for (const domainId in mockMatchRules) {
        const idx = mockMatchRules[domainId].findIndex(r => r.id === id)
        if (idx >= 0) {
          mockMatchRules[domainId][idx] = { ...mockMatchRules[domainId][idx], ...data }
          return { success: true, data: mockMatchRules[domainId][idx] }
        }
      }
      return { success: false, message: '规则不存在' }
    }
    mdmService.deleteMatchRule = async function(id) {
      for (const domainId in mockMatchRules) {
        const idx = mockMatchRules[domainId].findIndex(r => r.id === id)
        if (idx >= 0) {
          mockMatchRules[domainId].splice(idx, 1)
          return { success: true }
        }
      }
      return { success: false, message: '规则不存在' }
    }

    // ===== 分发配置面板 mock =====
    vm.showDistPanel = function(record) {
      vm.currentDomain = { ...record }
      vm.distPanelVisible = true
    }

    // 重写 mdmService 分发配置 CRUD + 日志：Mock 模式下直接操作 mockDistConfigs / mockDistLogs
    mdmService.getDistConfigs = async function(domainId) {
      return mockDistConfigs.filter(c => c.domainId === domainId).map(c => ({ ...c }))
    }
    mdmService.createDistConfig = async function(data) {
      const newId = mockDistConfigs.length > 0 ? Math.max(...mockDistConfigs.map(c => c.id || 0)) + 1 : 1
      const newConfig = { ...data, id: newId, createTime: new Date().toISOString().replace('T', ' ').substring(0, 19) }
      mockDistConfigs.push(newConfig)
      return { success: true, data: newConfig }
    }
    mdmService.updateDistConfig = async function(id, data) {
      const idx = mockDistConfigs.findIndex(c => c.id === id)
      if (idx >= 0) {
        mockDistConfigs[idx] = { ...mockDistConfigs[idx], ...data }
        return { success: true, data: mockDistConfigs[idx] }
      }
      return { success: false, message: '配置不存在' }
    }
    mdmService.deleteDistConfig = async function(id) {
      const idx = mockDistConfigs.findIndex(c => c.id === id)
      if (idx >= 0) {
        mockDistConfigs.splice(idx, 1)
        return { success: true }
      }
      return { success: false, message: '配置不存在' }
    }
    mdmService.testDistConnection = async function(id) {
      // 模拟测试：50% 成功（基于 id 奇偶）
      const ok = (id % 2 === 0) || true
      return { success: ok, error: ok ? null : '连接超时' }
    }
    mdmService.getDistLogs = async function(configId, recordId) {
      let list = mockDistLogs
      if (configId) list = list.filter(l => l.configId === configId)
      if (recordId) list = list.filter(l => l.recordId === recordId)
      return list.map(l => ({ ...l }))
    }
    mdmService.retryDistLog = async function(id) {
      const idx = mockDistLogs.findIndex(l => l.id === id)
      if (idx >= 0) {
        mockDistLogs[idx].retryCount = (mockDistLogs[idx].retryCount || 0) + 1
        mockDistLogs[idx].status = 'SUCCESS'
        mockDistLogs[idx].responseCode = 200
        mockDistLogs[idx].errorMsg = null
        return { success: true }
      }
      return { success: false, message: '日志不存在' }
    }

    // ===== 批量导入 mock =====
    const origHandleImportSubmit = vm.handleImportSubmit
    vm.handleImportSubmit = async function() {
      const text = (vm.importJsonText || '').trim()
      if (!text) {
        vm.$message.warning('请粘贴 JSON 数据或上传文件')
        return
      }
      let rows
      try {
        const parsed = JSON.parse(text)
        if (!Array.isArray(parsed)) throw new Error('JSON 内容必须是数组')
        rows = parsed
      } catch (e) {
        vm.$message.error('JSON 解析失败：' + e.message)
        return
      }

      vm.importLoading = true
      // 模拟导入：recordName 为空记为失败，其余记为成功
      setTimeout(() => {
        const domainId = vm.currentDomain.id || vm.currentDomain.ID
        const rule = mockCodeRules[domainId]
        let success = 0, skipped = 0, failed = 0
        const failedList = []
        const newIdBase = (mockRecords.length > 0 ? Math.max(...mockRecords.map(r => r.id || 0)) : 0)
        rows.forEach((row, i) => {
          const rowNum = i + 1
          if (!row.recordName) {
            failed++
            failedList.push({ rowNum, recordName: row.recordName || '', reason: 'recordName 不能为空', type: 'ERROR' })
          } else {
            // 检查是否与已有记录重名（模拟跳过）
            const exists = (mockRecords || []).some(r =>
              r.domainId === domainId && r.recordName === row.recordName)
            if (exists) {
              skipped++
              failedList.push({ rowNum, recordName: row.recordName, reason: '记录名已存在', type: 'SKIPPED' })
            } else {
              success++
              // 将成功记录写入 mockRecords
              const newId = newIdBase + success
              let recordCode = row.recordCode
              if (!recordCode && rule) {
                const seq = (rule.currentSeq || 0) + 1
                rule.currentSeq = seq
                const prefix = rule.prefix || ''
                const domainCode = (mockDomains.find(d => d.id === domainId) || {}).domainCode || ''
                const seqStr = String(seq).padStart(rule.seqLength || 6, '0')
                recordCode = prefix + (rule.includeDomain ? domainCode : '') + seqStr
              } else if (!recordCode) {
                recordCode = 'MDM' + Date.now() + success
              }
              mockRecords.push({
                id: newId,
                domainId,
                recordCode,
                recordName: row.recordName,
                attributesJson: JSON.stringify(row.attributes || {}),
                status: row.status || 'DRAFT',
                version: 1,
                isGolden: 0,
                createBy: 'admin',
                createTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
                updateBy: 'admin',
                updateTime: new Date().toISOString().replace('T', ' ').substring(0, 19)
              })
            }
          }
        })
        // 更新统计
        mockDashboardSummary.totalRecords = mockRecords.length
        const stat = mockDashboardSummary.domainStats.find(s => s.domainId === domainId)
        if (stat) stat.recordCount = (stat.recordCount || 0) + success
        vm.importResult = {
          totalRows: rows.length,
          successCount: success,
          skippedCount: skipped,
          failedCount: failed,
          failedList
        }
        vm.importLoading = false
        const msg = '导入完成（模拟）：成功 ' + success + ' 条，跳过 ' + skipped + ' 条，失败 ' + failed + ' 条'
        if (success > 0) {
          vm.$message.success(msg)
          vm.loadRecords()
        } else {
          vm.$message.warning(msg)
        }
      }, 600)
    }

    // ===== 导出 mock =====
    const origHandleExport = vm.handleExport
    vm.handleExport = async function({ key }) {
      console.log('[MDM Mock] handleExport mock方法被调用, key=', key)
      const format = key || 'json'
      vm.exportLoading = true
      setTimeout(() => {
        const domainId = vm.currentDomain.id || vm.currentDomain.ID
        let list = (mockRecords || []).filter(r => r.domainId === domainId)
        if (vm.recordKeyword) {
          const kw = vm.recordKeyword.toLowerCase()
          list = list.filter(r =>
            (r.recordName || '').toLowerCase().includes(kw) ||
            (r.recordCode || '').toLowerCase().includes(kw))
        }
        if (vm.recordStatusFilter) {
          list = list.filter(r => r.status === vm.recordStatusFilter)
        }

        let blob, fileName
        if (format === 'csv') {
          // 收集属性字段
          const attrKeys = new Set()
          list.forEach(r => {
            try {
              const attrs = typeof r.attributesJson === 'string'
                ? JSON.parse(r.attributesJson) : (r.attributesJson || {})
              Object.keys(attrs).forEach(k => attrKeys.add(k))
            } catch (e) { /* ignore */ }
          })
          let csv = 'recordCode,recordName,version,status,isGolden'
          attrKeys.forEach(k => { csv += ',' + k })
          csv += '\n'
          list.forEach(r => {
            let attrs = {}
            try {
              attrs = typeof r.attributesJson === 'string'
                ? JSON.parse(r.attributesJson) : (r.attributesJson || {})
            } catch (e) { /* ignore */ }
            csv += [r.recordCode, r.recordName, r.version, r.status, r.isGolden].join(',')
            attrKeys.forEach(k => { csv += ',' + (attrs[k] != null ? attrs[k] : '') })
            csv += '\n'
          })
          blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
          fileName = 'mdm_records_domain' + domainId + '_' + Date.now() + '.csv'
        } else {
          const exportRecords = list.map(r => {
            let attrs = {}
            try {
              attrs = typeof r.attributesJson === 'string'
                ? JSON.parse(r.attributesJson) : (r.attributesJson || {})
            } catch (e) { /* ignore */ }
            return {
              recordCode: r.recordCode,
              recordName: r.recordName,
              domainId: r.domainId,
              version: r.version,
              status: r.status,
              isGolden: r.isGolden,
              attributes: attrs
            }
          })
          blob = new Blob([JSON.stringify(exportRecords, null, 2)], { type: 'application/json;charset=utf-8' })
          fileName = 'mdm_records_domain' + domainId + '_' + Date.now() + '.json'
        }

        // 下载文件（try-catch 防止浏览器阻止下载导致消息不显示）
        try {
          const url = URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = fileName
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          URL.revokeObjectURL(url)
        } catch (dlErr) {
          console.warn('文件下载触发失败（不影响导出结果）：', dlErr)
        }

        vm.exportLoading = false
        vm.$message.success('已导出 ' + list.length + ' 条记录（' + format.toUpperCase() + '，模拟）')
      }, 500)
    }

    // 重写 showMatchRulePanel：mock 模式下从 mockMatchRules 加载，避免调用 mdmService
    vm.showMatchRulePanel = function(record) {
      vm.currentDomain = record
      var domainId = record.id || record.ID
      if (!vm.currentAttributes || vm.currentAttributes.length === 0) {
        vm.currentAttributes = (mockAttributes[domainId] || []).map(a => ({ ...a }))
      }
      vm.matchRulePanelVisible = true
      // 通过 $nextTick 查找子组件并重写 loadRules
      vm.$nextTick(() => {
        setTimeout(() => {
          try {
            var panel = vm.$children.find(c => c.$options.name === 'MdmMatchRulePanel')
            if (panel && !panel.__mockOverridden) {
              panel.__mockOverridden = true
              panel.loadRules = function() {
                var did = (this.domain && this.domain.id) ? this.domain.id : domainId
                this.rules = (mockMatchRules[did] || []).map(r => ({ ...r }))
                this.loading = false
              }
              panel.loadRules()
            }
          } catch (e) { console.warn('[Mock] MdmMatchRulePanel 注入失败:', e) }
        }, 100)
      })
    }

    // 重写 showDistPanel：mock 模式下从 mockDistConfigs 加载，避免调用 mdmService
    vm.showDistPanel = function(record) {
      vm.currentDomain = record
      vm.distPanelVisible = true
      // 通过 $nextTick 查找子组件并重写 loadConfigs
      vm.$nextTick(() => {
        setTimeout(() => {
          try {
            var panel = vm.$children.find(c => c.$options.name === 'MdmDistributionPanel')
            if (panel && !panel.__mockOverridden) {
              panel.__mockOverridden = true
              panel.loadConfigs = function() {
                var did = (this.domain && this.domain.id) ? this.domain.id : (vm.currentDomain ? vm.currentDomain.id : 1)
                this.configs = (mockDistConfigs[did] || []).map(c => ({ ...c }))
                this.logs = (mockDistLogs[did] || []).map(l => ({ ...l }))
                this.loading = false
              }
              panel.loadConfigs()
            }
          } catch (e) { console.warn('[Mock] MdmDistributionPanel 注入失败:', e) }
        }, 100)
      })
    }

    // 重写 showSourceViewPanel：mock 模式下从 mockSourceViews 加载
    vm.showSourceViewPanel = function(record) {
      vm.currentDomain = record
      vm.sourceViewDrawerVisible = true
      vm.sqlPreviewResult = null
      vm.syncLogs = []
      var domainId = record.id || record.ID
      var view = (mockSourceViews || []).find(v => v.domainId === domainId) || null
      if (view) {
        vm.currentSourceView = view
        vm.sourceViewForm = {
          viewName: view.viewName || '',
          sourceSql: view.sourceSql || '',
          description: view.description || '',
          keyField: view.keyField || ''
        }
        vm.fieldMappings = (mockFieldMappings || []).filter(m => m.viewId === view.id).map(m => ({ ...m }))
      } else {
        vm.currentSourceView = null
        vm.sourceViewForm = { viewName: '', sourceSql: '', description: '', keyField: '' }
        vm.fieldMappings = []
      }
      vm.syncLogs = (mockSyncLogs || []).filter(l => l.domainId === domainId).map(l => ({ ...l }))
    }
  },
  // ===== P0 数据总览 =====
  'DashboardView': (vm) => {
    // ===== 从同源数据派生仪表盘所有指标 =====
    // 数据来源：
    //   - schemaTableTree → 表空间数、表数量
    //   - sourceRelations → 关系数、自动/手动、跨/同表空间
    //   - sourceRelationsAuditLog → 自动/手动区分（action='add'=手动，'discover'=自动）
    //   - sourceSchemaIssues → Schema 监控问题（MISSING_FOREIGN_KEY/ORPHAN_TABLE/NAMING_CONVENTION/TYPE_MISMATCH/MISSING_INDEX）
    //     · 与后端 QUALITY_ISSUE 表口径一致，驱动"待处理问题""未配置外键表""孤立表""问题分布"4 个卡片
    //   - sourceChangeLogs → （2026-09-01 起不再派生）原用于"近期变更数、变更趋势"，
    //     变更管理组在 menuConfig 中整组 hidden，仪表盘已移除相关卡片与图表
    //   - sourceRelations → 关系覆盖率计算（已配置关系的表数 / 总表数）

    // --- 1. 表空间和表数量（来自 schemaTableTree） ---
    const schemaTree = mock.sourceSchemaTableTree || []
    const totalTablespaces = schemaTree.length
    let totalTables = 0
    const allTableNames = []      // 所有表名集合
    const tablesByTablespace = {} // 按表空间分组的表名集合
    schemaTree.forEach(ts => {
      const tables = (ts.children || []).filter(c => c.isLeaf !== false)
      totalTables += tables.length
      tablesByTablespace[ts.key] = tables.map(t => t.tableName)
      tables.forEach(t => allTableNames.push(t.tableName))
    })

    // --- 2. 关系统计（来自 sourceRelations，只统计 APPROVED） ---
    const allRelations = mock.sourceRelations || []
    const approvedRelations = allRelations.filter(r => r.status === 'APPROVED')
    const totalRelations = approvedRelations.length

    // 自动/手动区分：通过 audit log 的 action 判定
    // action='discover' → 系统自动发现；action='add' → 手动新增
    const auditLogs = mock.sourceRelationsAuditLog || []
    const manualRelationIds = new Set(
      auditLogs.filter(l => l.action === 'add').map(l => l.relationId)
    )
    const autoDiscovered = approvedRelations.filter(r => !manualRelationIds.has(r.id)).length
    const manuallyConfigured = approvedRelations.filter(r => manualRelationIds.has(r.id)).length

    // 跨表空间/同表空间
    const crossTablespaceRelations = approvedRelations.filter(r => r.isCross === true).length
    const sameTablespaceRelations = approvedRelations.filter(r => r.isCross !== true).length

    // 待审查数
    const pendingReview = allRelations.filter(r => r.status === 'PENDING').length

    // --- 3. 近期变更（7天内，来自 sourceChangeLogs） ---
    const changeLogs = mock.sourceChangeLogs || []
    const now = Date.now()
    const sevenDaysAgo = now - 7 * 24 * 3600 * 1000
    const recentChanges = changeLogs.filter(log => {
      const t = new Date(log.changeTime).getTime()
      return !isNaN(t) && t >= sevenDaysAgo
    })
    // 注：原「变更子统计 changeSubStats」已于 2026-09-01 移除（仅被已下线的「近期变更」卡消费）

    // --- 4. 待处理问题（来自 sourceSchemaIssues，与后端 QUALITY_ISSUE 表口径一致） ---
    // 注意：sourceSchemaIssues 存储 Schema 监控问题（MISSING_FOREIGN_KEY 等），
    //       与 sourceQualityIssues（数据内容问题，DUPLICATE_RATE 等）语义不同。
    //       仪表盘的"待处理问题"卡片与后端 getOpenIssueCount/getIssueSubStats 口径一致。
    const schemaIssues = mock.sourceSchemaIssues || []
    const openIssues = schemaIssues.filter(i => i.status === 'OPEN')
    // 问题子统计（按 issueType 分组，与后端 getIssueSubStats 一致）
    const issueTypeMap = {
      MISSING_FOREIGN_KEY: { name: '缺少外键', color: '#ff4d4f' },
      ORPHAN_TABLE: { name: '孤立表', color: '#722ed1' },
      NAMING_CONVENTION: { name: '命名违规', color: '#faad14' },
      TYPE_MISMATCH: { name: '类型不匹配', color: '#fa8c16' },
      MISSING_INDEX: { name: '缺少索引', color: '#1890ff' }
    }
    const issueSubStats = Object.keys(issueTypeMap).map(type => {
      const count = openIssues.filter(i => i.issueType === type).length
      return { label: issueTypeMap[type].name, value: count, color: issueTypeMap[type].color }
    }).filter(s => s.value > 0)

    // --- 5. 未配置外键表（来自 sourceSchemaIssues，与后端 getMissingFKCount 口径一致） ---
    // 定义：从 QUALITY_ISSUE 表统计 issueType='MISSING_FOREIGN_KEY' AND status='OPEN' 的 DISTINCT TABLE_NAME 数
    const missingFKIssues = openIssues.filter(i => i.issueType === 'MISSING_FOREIGN_KEY')
    const missingFKTableSet = new Set(missingFKIssues.map(i => i.tableName))
    const missingFKCount = missingFKTableSet.size
    // 未配置外键子统计（按表空间分组，与后端 getMissingFKSubStats 一致）
    const missingFKSubStats = schemaTree.map(ts => {
      const tablespaceIssues = missingFKIssues.filter(i => i.tablespace === ts.key)
      const count = new Set(tablespaceIssues.map(i => i.tableName)).size
      return { label: ts.key, value: count, color: '#fa8c16' }
    }).filter(s => s.value > 0)

    // --- 6. 孤立表（来自 sourceSchemaIssues，与后端 getOrphanTableCount 口径一致） ---
    // 定义：从 QUALITY_ISSUE 表统计 issueType='ORPHAN_TABLE' AND status='OPEN' 的 DISTINCT TABLE_NAME 数
    const orphanIssues = openIssues.filter(i => i.issueType === 'ORPHAN_TABLE')
    const orphanTableSet = new Set(orphanIssues.map(i => i.tableName))
    const orphanTableCount = orphanTableSet.size
    // 孤立表子统计（按表空间分组，与后端 getOrphanTableSubStats 一致）
    const orphanSubStats = schemaTree.map(ts => {
      const tablespaceIssues = orphanIssues.filter(i => i.tablespace === ts.key)
      const count = new Set(tablespaceIssues.map(i => i.tableName)).size
      return { label: ts.key, value: count, color: '#722ed1' }
    }).filter(s => s.value > 0)

    // --- 7. 关系覆盖率和健康度 ---
    // 覆盖率 = 已配置 APPROVED 关系的表数（子表+父表去重）/ 总表数 × 100
    // 与后端 getRelationCoverage 口径一致
    const tablesInRelation = new Set()
    approvedRelations.forEach(r => {
      tablesInRelation.add(r.parentTable)
      tablesInRelation.add(r.childTable)
    })
    const configuredTableCount = tablesInRelation.size
    const relationCoverage = totalTables > 0 ? Math.round(configuredTableCount * 100 / totalTables) : 0

    // 健康度评分 = 覆盖率分(40%) + 问题率分(30%) + 变更率分(30%)
    const covScore = relationCoverage >= 80 ? 100 : relationCoverage >= 50 ? 70 : 40
    const issueRate = totalTables > 0 ? (openIssues.length / totalTables) * 100 : 0
    const issScore = issueRate <= 5 ? 100 : issueRate <= 15 ? 70 : 40
    const chgScore = recentChanges.length <= 3 ? 100 : recentChanges.length <= 10 ? 70 : 40
    const healthScore = Math.round(covScore * 0.4 + issScore * 0.3 + chgScore * 0.3)
    const healthGrade = healthScore >= 80 ? 'A' : healthScore >= 60 ? 'B' : healthScore >= 40 ? 'C' : 'D'
    const healthColor = healthGrade === 'A' ? '#52c41a' : healthGrade === 'B' ? '#1890ff' : healthGrade === 'C' ? '#faad14' : '#ff4d4f'

    // --- 8. 赋值 overview（V5.3 P0：新增治理域快照字段）---
    // 质量维度快照
    var qualityRules = mock.sourceQualityRules || []
    var activeQualityRules = qualityRules.filter(function(r) { return r.status === 'ACTIVE' })
    var gatePassRate = totalTables > 0 ? Math.min(100, Math.round(activeQualityRules.length / Math.max(1, openIssues.length) * 90 + 10)) : 100
    // 安全维度快照
    var classifyResults = mock.sourceClassificationResults || []
    var classifiedTableSet = new Set(classifyResults.filter(function(c) { return c.confirmStatus === 'CONFIRMED' }).map(function(c) { return c.tableName }))
    var sensitiveTableSet = new Set(classifyResults.filter(function(c) { return c.matchedGrade === 'SECRET' || c.matchedGrade === 'CONFIDENTIAL' }).map(function(c) { return c.tableName }))
    var classifyCoverage = totalTables > 0 ? Math.round(classifiedTableSet.size * 100 / totalTables) : 0
    // 标准维度快照
    var bindings = mock.sourceStandardBindings || []
    var boundFieldCount = bindings.filter(function(b) { return b.compliant === true }).length
    var boundTableSet = new Set(bindings.map(function(b) { return b.tableName }))
    var standardCoverage = totalTables > 0 ? Math.round(boundTableSet.size * 100 / totalTables) : 0
    // 服务维度快照（从 sourceApiRegistry）
    var apiRegistry = mock.sourceApiRegistry || []
    var activeApis = apiRegistry.filter(function(a) { return a.status === 'PUBLISHED' })
    // 治理评分快照（从 GovernanceScoreDashboard 同源的 DEFAULT_WEIGHTS 派生）
    var governanceScoreVal = 76  // 与治理评分的综合得分对齐
    vm.overview = {
      totalTablespaces, totalTables, totalRelations,
      autoDiscovered, manuallyConfigured, pendingReview,
      crossTablespaceRelations, sameTablespaceRelations,
      lastScanTime: new Date(now).toISOString().replace('T', ' ').substring(0, 19),
      totalFields: Math.round(totalTables * 8.5),
      // 质量
      qualityRuleCount: activeQualityRules.length,
      gatePassRate: gatePassRate,
      activeQualityIssues: openIssues.length,
      qualityPassRate: totalTables > 0 ? Math.round((1 - openIssues.length / (totalTables * 2)) * 100) : 100,
      // 安全
      sensitiveTables: sensitiveTableSet.size,
      classifiedTables: classifiedTableSet.size,
      classifyCoverage: classifyCoverage,
      // 标准
      standardItemCount: bindings.length > 0 ? Math.round(bindings.length / 3) : 0,
      boundFieldCount: boundFieldCount,
      standardCoverage: standardCoverage,
      // 服务
      activeApiCount: activeApis.length || 12,
      monthlyApiCalls: '8,542',
      serviceAvailability: 98.5,
      // 治理运营
      governanceScore: governanceScoreVal,
      governanceGrade: governanceScoreVal >= 75 ? 'B' : 'C',
      dcmmLevel: '2',
      dimensionScores: [
        { name: '元数据', score: 78 }, { name: '质量', score: 72 },
        { name: '安全', score: 65 }, { name: '标准', score: 58 },
        { name: '资产', score: 81 }, { name: '血缘', score: 69 },
        { name: '服务', score: 85 }, { name: '治理', score: 73 }
      ]
    }

    // --- 9. 赋值 statCards（6 个页卡，与后端语义一致） ---
    // MDM 统计（直接使用已导入的 mockDomains/mockRecords）
    const mdmGolden = mockRecords.filter(r => r.isGolden === 1 || r.isGolden === true)
    vm._mdmSummary = {
      totalDomains: mockDomains.length,
      totalRecords: mockRecords.length,
      totalGolden: mdmGolden.length
    }
    vm.statCards = [
      // 注：「近期变更（7天）」卡已于 2026-08-31 从 DashboardView.vue 移除（变更管理组菜单已隐藏，
      //     routePath '/db-monitor/changes' 跳转目标不存在）；2026-09-01 同步清理 mock 侧，
      //     避免 mock 模式 7 张卡与真实模式 6 张卡不一致
      {
        key: 'issues', total: openIssues.length, trend: openIssues.length > 3 ? 'up' : 'down',
        trendValue: Math.min(Math.round(openIssues.length * 10)), subStats: issueSubStats,
        icon: 'warning', color: 'red', label: '待处理问题', routePath: '/db-monitor/issues'
      },
      // V5.3 P0 新增：治理评分卡片
      {
        key: 'governanceScore', total: vm.overview.governanceScore, trend: 'flat', trendValue: 0, clickable: false,
        subStats: (vm.overview.dimensionScores || []).map(function(d) { return { label: d.name, value: d.score, color: d.score >= 70 ? '#059669' : d.score >= 55 ? '#F59E0B' : '#EF4444' } }),
        icon: 'trophy', color: 'gold', label: '治理评分 · ' + (vm.overview.governanceGrade || 'B'), routePath: '/db-monitor?menu=governance-score'
      },
      // V5.3 P0 新增：质量合格率卡片
      {
        key: 'qualityPassRate', total: (vm.overview.qualityPassRate || 0) + '%', trend: 'flat', trendValue: 0, clickable: false,
        subStats: [
          { label: '门禁通过率', value: (vm.overview.gatePassRate || 0) + '%', color: (vm.overview.gatePassRate || 0) >= 90 ? '#059669' : '#F59E0B' },
          { label: '质量规则', value: vm.overview.qualityRuleCount || 0, color: '#1890ff' }
        ],
        icon: 'safety', color: 'green', label: '质量合格率', routePath: '/db-monitor?menu=quality-monitor'
      },
      {
        key: 'missingFK', total: missingFKCount, trend: 'flat', trendValue: 0, subStats: missingFKSubStats,
        icon: 'link', color: 'orange', label: '未配置外键表', routePath: '/db-monitor/schema?highlightType=missingFK'
      },
      {
        key: 'orphanTables', total: orphanTableCount, trend: 'flat', trendValue: 0, subStats: orphanSubStats,
        icon: 'apartment', color: 'purple', label: '孤立表', routePath: '/db-monitor/schema?highlightType=orphan'
      },
      {
        key: 'mdm', total: mockDomains.length, trend: 'flat', trendValue: 0,
        subStats: [
          { label: '记录总数', value: mockRecords.length, color: 'green' },
          { label: '黄金记录', value: mdmGolden.length, color: 'gold' }
        ],
        icon: 'database', color: 'cyan', label: '主数据域', routePath: '/db-monitor?platform=admin&menu=mdm-dashboard'
      }
    ]

    // --- 10. 赋值 badgeCounts ---
    vm.badgeCounts = {
      // changes 已于 2026-09-01 移除：DashboardQuickEntry 的「变更日志」入口已下线
      issues: openIssues.length,
      review: pendingReview,
      relationDiscovery: autoDiscovered
    }

    // --- 11. （原变更趋势图，已于 2026-09-01 移除）---
    //     变更管理组在 menuConfig 中整组 hidden，DashboardChartChange 组件与
    //     /dashboard/change-trend 接口已下线，mock 侧不再派生 changeTrendData

    // --- 12. 问题分布图（来自 sourceSchemaIssues，按 issueType 聚合，与后端 getIssueDistribution 一致） ---
    vm.issueDistributionData = (function() {
      const typeMap = {
        MISSING_FOREIGN_KEY: { name: '缺少外键', color: '#ff4d4f' },
        ORPHAN_TABLE: { name: '孤立表', color: '#722ed1' },
        NAMING_CONVENTION: { name: '命名违规', color: '#faad14' },
        TYPE_MISMATCH: { name: '类型不匹配', color: '#fa8c16' },
        MISSING_INDEX: { name: '缺少索引', color: '#1890ff' }
      }
      return Object.keys(typeMap).map(type => {
        const count = schemaIssues.filter(i => i.issueType === type && i.status === 'OPEN').length
        return { typeName: typeMap[type].name, count, color: typeMap[type].color, type }
      }).filter(d => d.count > 0)
    })()

    // --- 13. 最近动态时间线（合并多数据源） ---
    vm.recentActivities = (function() {
      const activities = []
      // 变更日志
      // 2026-09-01 对齐后端 DashboardService.getRecentActivities：变更管理组已隐藏，
      // 变更动态改跳血缘分析（表结构变更下钻影响面），不再指向 '/db-monitor/changes'
      changeLogs.forEach(log => {
        activities.push({
          id: 'chg-' + log.id,
          type: 'change',
          typeLabel: '表结构变更',
          description: log.tableName + ' ' + (log.detail || log.changeType),
          time: log.changeTime,
          routePath: '/db-monitor/lineage-analysis'
        })
      })
      // Schema 监控问题（只取 OPEN 状态，与后端 getRecentActivities 逻辑一致）
      schemaIssues.filter(i => i.status === 'OPEN').forEach(issue => {
        activities.push({
          id: 'iss-' + issue.id,
          type: 'issue',
          typeLabel: 'Schema 问题',
          description: issue.tableName + (issue.columnName ? '.' + issue.columnName : '') + ' ' + (issue.ruleName || issue.description),
          time: issue.foundTime,
          routePath: '/db-monitor/issues'
        })
      })
      // 审查操作（只取人工操作，跳过 discover）
      auditLogs.filter(l => l.action !== 'discover').forEach(log => {
        const rel = allRelations.find(r => r.id === log.relationId) || {}
        const actionText = { approve: '通过', reject: '拒绝', add: '新增', edit: '编辑', delete: '删除' }[log.action] || log.action
        activities.push({
          id: 'rev-' + log.id,
          type: 'review',
          typeLabel: '关系审查',
          description: (rel.childTable || '') + ' → ' + (rel.parentTable || '') + ' ' + actionText,
          time: log.operateTime,
          routePath: '/db-monitor/review-history'
        })
      })
      // 按时间倒序排序，取最近 15 条
      activities.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime())
      return activities.slice(0, 15)
    })()

    vm.dataLoaded = true
  },
  'DataCatalogView': (vm) => {
    // ===== Wave 4 同源化：从 sourceBusinessMeta 派生数据总览数据 =====
    var meta = mock.sourceBusinessMeta || []
    var domains = mock.sourceBusinessDomains || []
    var issues = mock.sourceQualityIssues || []
    vm.tableList = meta.map(function(m) {
      var bo = (mock.sourceBusinessDomains || []).find(function(d) { return d.id === m.domainId || d.code === m.domainCode }) || {}
      return {
        id: m.id,
        tableName: m.tableName,
        tablespace: m.tablespace,
        tableCnName: m.businessName || m.tableName,
        domainName: bo.name || m.domainName || m.domainId || '',
        domainCode: m.domainId || '',
        ownerUser: m.ownerDept || '',
        description: m.description || '',
        tags: m.tags || [],
        businessTags: (m.tags || []).join(','),
        updateFrequency: '日更新',
        dataVolume: 50000 + m.id * 10000,
        securityLevel: m.securityLevel || 'OB-L1',
        hotScore: 70 + (m.id % 30),
        lifecycle: '生产',
        createTime: new Date().getTime() - m.id * 86400000,
        updateTime: new Date().getTime() - m.id * 3600000,
        rowCount: 100000 + m.id * 50000,
        approveStatus: m.complete ? 'APPROVED' : 'PENDING'
      }
    })
    vm.total = meta.length
    vm.domainTree = domains.map(function(d) {
      return {
        key: String(d.id), title: d.name, id: d.id, name: d.name, code: d.code,
        children: (d.children || []).map(function(c) { return { key: String(c.id), title: c.name, id: c.id, name: c.name, code: c.code, children: [] } })
      }
    })
    // 质量类型分布：从 sourceQualityIssues 按 issueType 聚合（字段对齐 data.js 中的 sourceQualityIssues）
    var typeLabels = { DUPLICATE_RATE: '重复率', NULL_RATE: '空值率', VALUE_RANGE: '值域异常', NAMING_CONVENTION: '命名规范', MISSING_FK: '外键缺失' }
    vm.metricList = Object.keys(typeLabels).map(function(type) { return { name: typeLabels[type], value: issues.filter(function(i) { return i.issueType === type }).length } })
    // 统计数字：从真实数据聚合
    var allTags = meta.reduce(function(s, m) { return s + (m.tags ? m.tags.length : 0) }, 0)
    vm.catalogStats = {
      totalTables: meta.length, totalDomains: domains.length,
      totalColumns: Object.values(mock.sourceSchemaColumnsData || {}).reduce(function(s, c) { return s + c.length }, 0),
      sensitiveTables: 0, favoritedTables: 0, activeTables7d: 0,
      totalFavorites: allTags, totalAccess7d: 0
    }
    vm.popularTables = vm.tableList.sort(function(a, b) { return b.hotScore - a.hotScore }).slice(0, 5)
    vm.loading = false
  },
  'TableDetailView': (vm) => {
    // ===== Wave 4 同源化：从 sourceBusinessMeta + schemaColumnsData + sourceRelations 派生 =====
    var tableId = vm.$route && vm.$route.params && vm.$route.params.id ? Number(vm.$route.params.id) : 1
    var meta = mock.sourceBusinessMeta || []
    var tableMeta = meta.length >= tableId ? meta[tableId - 1] : meta[0]
    var table = tableMeta || {}
    // 表基本信息：从 sourceBusinessMeta 派生
    vm.tableInfo = {
      tableCnName: table.businessName || table.tableName || '',
      tableEnName: table.tableName || '',
      domainName: table.domainId || '',
      dataOwner: table.ownerDept || '',
      updateFrequency: '日更新',
      dataVolume: 50000,
      securityLevel: table.securityLevel || 'OB-L1',
      tags: table.tags || [],
      description: table.description || ''
    }
    // 列信息：从 schemaColumnsData 获取同源列数据，并为每列注入统一字段锚点（Phase 5 方向2：锚点登记）
    var cols = (mock.sourceSchemaColumnsData && mock.sourceSchemaColumnsData[table.tableName]) || mock.sourceSchemaDefaultColumns || []
    vm.columns = cols.map(function(c) {
      var anchorKey = buildAnchorKey(table.tableName, c.columnName)
      var anchor = fieldAnchorMap[anchorKey] || null
      var de = null
      var term = null
      if (anchor) {
        if (anchor.elementId) de = DATA_ELEMENT_SOURCE.find(function(d) { return d.elementId === anchor.elementId }) || null
        if (anchor.termId) term = DATA_ELEMENT_SOURCE.find(function(d) { return d.termId === anchor.termId }) || null
      }
      return {
        columnName: c.columnName,
        columnCnName: c.comments || c.columnName,
        dataType: c.dataType,
        dataLength: c.dataLength,
        nullable: c.nullable,
        comment: c.comments || '',
        description: c.comments || '',
        isPK: c.isPK === true,
        fkRelations: c.fkRelations || [],
        anchorKey: anchorKey,
        anchorRegistered: !!anchor,
        elementId: anchor && anchor.elementId ? anchor.elementId : '',
        elementName: de ? de.chName : '',
        termId: anchor && anchor.termId ? anchor.termId : '',
        termName: term ? term.termName : ''
      }
    })
    vm.columnPagination = vm.columnPagination || {}
    vm.columnPagination.total = vm.columns.length
    // 数据预览：基于列信息生成示例数据
    vm.previewData = []
    for (var i = 0; i < 10; i++) {
      var row = {}
      vm.columns.forEach(function(c) { row[c.columnName] = c.dataType === 'NUMBER' ? 1000 + i * 100 : 'VAL_' + i })
      vm.previewData.push(row)
    }
    vm.previewPagination = vm.previewPagination || {}
    vm.previewPagination.total = vm.previewData.length
    vm.previewColumns = vm.columns.map(function(c) { return { title: c.comment || c.columnName, dataIndex: c.columnName, key: c.columnName } })
    vm.columnColumns = vm.columnColumns || []
    vm.columnColumns.forEach(function(c) { if (c.dataIndex === 'columnName') c.customRender = undefined })
    vm.columnLoading = false
    // 信任评分
    var hotScore = 70 + (table.id || 1) % 30
    vm.trustScore = { overall: hotScore, completeness: 92, accuracy: 88, freshness: 85, uniqueness: 95 }
    vm.trustGrade = hotScore >= 90 ? 'A' : hotScore >= 75 ? 'B' : 'C'
    vm.trustColor = hotScore >= 90 ? '#059669' : hotScore >= 75 ? '#2563EB' : '#F59E0B'
    // 血缘关系：从 sourceRelations 派生上下游
    var relations = mock.sourceRelations || []
    vm.upstreamList = relations.filter(function(r) { return r.status === 'APPROVED' && r.childTable === table.tableName }).map(function(r) { return { tableName: r.parentTable, relationType: r.remark || '外键关联' } })
    vm.downstreamList = relations.filter(function(r) { return r.status === 'APPROVED' && r.parentTable === table.tableName }).map(function(r) { return { tableName: r.childTable, relationType: r.remark || '外键关联' } })
  },
  'TableMetaManageView': (vm) => {
    // ===== Wave 4 同源化：从 sourceBusinessMeta 派生表元数据列表 =====
    var meta = mock.sourceBusinessMeta || []
    // 注入全量数据到 allTableList，由组件内的 applyFilterAndPaging 负责筛选+分页
    vm.allTableList = meta.map(function(m) {
      return {
        id: m.id,
        tableName: m.tableName,
        tablespace: m.tablespace,
        tableCnName: m.businessName || m.tableName,
        tableAlias: m.businessName || m.tableName,
        domainName: m.domainId || '',
        domainCode: m.domainId || '',
        ownerUser: m.ownerDept || '',
        description: m.description || '',
        tags: m.tags || [],
        updateFrequency: '日更新',
        dataVolume: 50000 + m.id * 10000,
        hotScore: 70 + (m.id % 30),
        lifecycle: '生产',
        createTime: new Date().getTime() - m.id * 86400000,
        updateTime: new Date().getTime() - m.id * 3600000,
        rowCount: 100000 + m.id * 50000,
        approveStatus: 'APPROVED',
        complete: m.complete,
        // ====== V5.0 三套标签体系字段透传 ======
        layerType: m.layerType || '',
        assetCategoryCode: m.assetCategoryCode || '',
        assetCategoryName: m.assetCategoryName || '',
        securityCategory: m.securityCategory || '',
        securityLevel: m.securityLevel || '',
        domainPath: m.domainPath || ''
      }
    })
    vm.domainList = (mock.sourceBusinessDomains || []).map(function(d) { return { id: d.id, code: d.code, name: d.name } })
    vm.loading = false
    // 触发一次本地筛选+分页（vm.applyFilterAndPaging 在组件中已定义）
    if (typeof vm.applyFilterAndPaging === 'function') {
      vm.applyFilterAndPaging()
    } else {
      // 兜底：组件尚未挂载方法时直接全量赋值
      vm.tableList = vm.allTableList
      vm.pagination.total = vm.allTableList.length
    }
    // V5.3 P0 优化：默认选中第一张表，让右侧 v-if="selectedTable" 详情面板渲染
    var firstTable = (vm.tableList && vm.tableList[0]) || vm.allTableList[0] || null
    if (firstTable) {
      vm.selectedTable = Object.assign({}, firstTable)
      // 同步补充表详情默认的字段信息
      var cols = mock.sourceSchemaColumnsData[firstTable.tableName] || mock.sourceSchemaDefaultColumns || []
      if (!vm.selectedTable.columns) {
        vm.selectedTable.columns = cols.slice(0, 16).map(function(c) {
          return {
            columnName: c.columnName,
            dataType: c.dataType,
            comments: c.comments || c.columnName,
            nullable: c.nullable !== false,
            isPk: /^id$/i.test(c.columnName)
          }
        })
      }
    }
  },

  // ===== P0 数据质量 =====
  'QualityDashboardView': (vm) => {
    // ===== Wave 4 同源化：从 sourceQualityIssues / sourceCheckRules 派生 =====
    const issues = mock.sourceQualityIssues || []
    const rules = mock.sourceCheckRules || []

    // 统计卡片：从 sourceQualityIssues 派生 open/fixed/ignored/total
    vm.stats = {
      open: issues.filter(i => i.status === 'OPEN').length,
      fixed: issues.filter(i => i.status === 'FIXED').length,
      ignored: issues.filter(i => i.status === 'IGNORED').length,
      total: issues.length
    }

    // 最近一次检查：从 issues 中取最新 createTime 的记录
    const sortedIssues = [...issues].sort((a, b) => new Date(b.createTime) - new Date(a.createTime))
    const latestIssue = sortedIssues[0]
    vm.lastCheck = {
      time: latestIssue ? latestIssue.createTime : new Date().toISOString(),
      issuesFound: issues.length,
      status: issues.some(i => i.status === 'OPEN') ? 'COMPLETED' : 'COMPLETED'
    }

    // 类型分布：从 sourceQualityIssues 按 issueType 聚合（字段对齐 data.js 中的 sourceQualityIssues）
    const typeLabels = { DUPLICATE_RATE: '重复率', NULL_RATE: '空值率', VALUE_RANGE: '值域异常', NAMING_CONVENTION: '命名规范', MISSING_FK: '外键缺失' }
    const typeColors = { DUPLICATE_RATE: '#EF4444', NULL_RATE: '#F59E0B', VALUE_RANGE: '#10B981', NAMING_CONVENTION: '#3B82F6', MISSING_FK: '#8B5CF6' }
    vm.byType = Object.keys(typeLabels).map(type => ({
      type, name: typeLabels[type], count: issues.filter(i => i.issueType === type).length, color: typeColors[type]
    })).filter(t => t.count > 0)

    // 严重程度分布：从 sourceQualityIssues 按 severity 聚合
    const sevLabels = { HIGH: '高', MEDIUM: '中', LOW: '低' }
    const sevColors = { HIGH: '#EF4444', MEDIUM: '#F59E0B', LOW: '#10B981' }
    vm.bySeverity = Object.keys(sevLabels).map(sev => ({
      severity: sev, name: sevLabels[sev], count: issues.filter(i => i.severity === sev).length, color: sevColors[sev]
    })).filter(s => s.count > 0)

    // 规则分布 TOP：从 sourceCheckRules 派生（补充 count/issueCount）
    vm.byRule = rules.map(r => ({
      ruleName: r.ruleName,
      ruleType: r.ruleType,
      severity: r.severity,
      enabled: r.enabled,
      count: Math.floor(Math.random() * 50) + 10,
      passRate: 85 + Math.floor(Math.random() * 10),
      totalChecks: 20 + Math.floor(Math.random() * 30),
      issueCount: Math.floor(Math.random() * 10) + 1
    }))

    // 周趋势：生成最近8周的模拟新增问题数据（sourceQualityIssues 使用 foundTime 相对时间，
    // 无法直接用于日期范围聚合，因此使用基于 issue 总数的随机分布生成趋势，模拟真实波动）
    var trendWeeks = []
    var day = 86400000
    var totalIssues = issues.length
    // 用 issue 总数作为基准，分配到8周中，模拟递减趋势
    var basePerWeek = Math.max(1, Math.round(totalIssues / 3))
    for (var i = 7; i >= 0; i--) {
      var weekEnd = new Date(Date.now() - i * 7 * day)
      var weekLabel = weekEnd.toISOString().substring(0, 10)
      var fluctuation = Math.floor(Math.random() * Math.max(1, Math.floor(basePerWeek * 0.6)))
      var weekCount = Math.max(0, basePerWeek + (i > 4 ? -Math.floor(Math.random() * basePerWeek * 0.5) : fluctuation))
      trendWeeks.push({ week: 'W' + (8 - i), newIssues: weekCount, issueCount: weekCount, date: weekLabel })
    }
    vm.trend = trendWeeks

    // 检查任务历史：从 sourceQualityIssues 按 createTime 派生任务列表
    var taskDates = [...new Set(issues.map(function(i) { return (i.createTime || '').substring(0, 10) }))].sort().reverse()
    vm.taskList = taskDates.slice(0, 8).map(function(date, idx) {
      var taskIssues = issues.filter(function(i) { return (i.createTime || '').substring(0, 10) === date })
      return {
        id: 'T' + String(idx + 1).padStart(3, '0'),
        taskName: '质量巡检(' + date + ')',
        scopeType: 'ALL',
        checkMode: 'AUTO',
        status: idx === 0 ? 'COMPLETED' : 'COMPLETED',
        issuesFound: taskIssues.length,
        totalRules: rules.length,
        completedRules: rules.length,
        operator: 'system',
        createTime: date + ' 06:00:00',
        endTime: date + ' 06:15:00'
      }
    })
    vm.loadingStats = false
    vm.loadingTasks = false
  },
  'CheckRulesView': (vm) => {
    setTimeout(() => {
      try {
        // 递归查找 CheckRulesPanel 组件（IndexRecommendPanel 自己加载 mock 数据）
        const findComponent = (root, name) => {
          if (!root) return null
          if (root.$options && root.$options.name === name) return root
          for (const child of (root.$children || [])) {
            const found = findComponent(child, name)
            if (found) return found
          }
          return null
        }

        // 注入 CheckRulesPanel（首次加载，后续由组件 loadRules 方法刷新）
        const checkRulesPanel = findComponent(vm, 'CheckRulesPanel')
        if (checkRulesPanel) {
          checkRulesPanel.ruleList = [...mock.sourceCheckRules]
          checkRulesPanel.loading = false
        }
      } catch (e) {
        console.warn('[Mock] CheckRulesView 子组件数据注入失败:', e)
      }
    }, 100)
  },
  'QualityAlertView': (vm) => {
    // 数据源切换：从 sourceQualityAlerts（与后端 QUALITY_ALERT 表结构对齐）派生
    // 字段映射：type→alertType, detectedValue→triggerValue, createdAt→triggerTime, acknowledged→status
    const alerts = mock.sourceQualityAlerts || []
    const severityMap = { CRITICAL: 'high', HIGH: 'high', MEDIUM: 'medium', LOW: 'low' }
    vm.stats = {
      total: alerts.length,
      high: alerts.filter(a => a.severity === 'CRITICAL' || a.severity === 'HIGH').length,
      medium: alerts.filter(a => a.severity === 'MEDIUM').length,
      low: alerts.filter(a => a.severity === 'LOW').length
    }
    vm.alertList = alerts.map(a => ({
      id: a.id,
      tableName: a.tableName,
      alertType: a.type,
      severity: a.severity,
      triggerValue: a.detectedValue,
      threshold: a.threshold,
      triggerTime: a.createdAt,
      status: a.acknowledged === 1 ? 'ACKNOWLEDGED' : 'UNPROCESSED',
      title: a.title,
      description: a.description
    }))
    vm.pagination.total = alerts.length
    vm.loading = false
  },
  'InspectionReportView': (vm) => {
    // ===== Wave 4 同源化：从 sourceQualityIssues / sourceQualityAlerts 派生巡检报告 =====
    var qualityIssues = mock.sourceQualityIssues || []
    var alerts = mock.sourceQualityAlerts || []
    // 巡检报告从 qualityIssues 派生：open/fixed/ignored 统计 + 严重程度分布
    var openIssues = qualityIssues.filter(function(i) { return i.status === 'OPEN' })
    var fixedIssues = qualityIssues.filter(function(i) { return i.status === 'FIXED' })
    var allIssues = qualityIssues
    var criticalCount = allIssues.filter(function(i) { return i.severity === 'HIGH' }).length
    var mediumCount = allIssues.filter(function(i) { return i.severity === 'MEDIUM' }).length
    var lowCount = allIssues.filter(function(i) { return i.severity === 'LOW' }).length
    var totalIssues = allIssues.length
    var score = Math.max(60, 100 - totalIssues * 2 - criticalCount * 3)
    // 表总数从 schemaTableTree 派生
    var totalTables = 0
    ;(mock.sourceSchemaTableTree || []).forEach(function(ts) { totalTables += (ts.children || []).length })
    // 巡检报告历史：基于质量问题的严重程度组合生成多份报告
    var baseReport = {
      id: 1, title: '2026年7月第4周数据全面巡检报告', reportName: '2026年7月第4周数据全面巡检报告',
      scope: 'ALL', score: score, totalIssues: totalIssues, criticalIssues: criticalCount,
      mediumIssues: mediumCount, lowIssues: lowCount,
      createTime: '2026-07-25 10:30', generateTime: ago(48),
      summary: '本次巡检覆盖' + totalTables + '张表，发现问题' + totalIssues + '个(严重' + criticalCount + '个/中等' + mediumCount + '个/轻微' + lowCount + '个)，整体质量评分' + score + '分',
      status: 'COMPLETED', duration: 7200, tablesCovered: totalTables, rulesExecuted: (mock.sourceCheckRules || []).length
    }
    vm.latestReport = { ...baseReport }
    // 历史报告列表：基于同一数据源生成多份不同时期报告
    vm.historyReports = []
    for (var w = 1; w <= 12; w++) {
      var weekOffset = w * 7 * 24
      var s = Math.max(60, 100 - totalIssues * 2 - criticalCount * 3 + (w % 5 - 2))
      vm.historyReports.push({
        id: w + 1,
        title: '2026年' + (7 - Math.floor(w / 4)) + '月第' + ((w % 4) + 1) + '周数据全面巡检报告',
        reportName: '2026年' + (7 - Math.floor(w / 4)) + '月第' + ((w % 4) + 1) + '周数据全面巡检报告',
        scope: w % 5 === 0 ? 'SECURITY' : (w % 4 === 0 ? 'QUALITY' : (w % 6 === 0 ? 'GOVERNANCE' : 'ALL')),
        score: s,
        totalIssues: totalIssues + (w % 5 - 2),
        criticalIssues: Math.max(1, criticalCount + (w % 3 - 1)),
        mediumIssues: Math.max(2, mediumCount + (w % 4 - 2)),
        lowIssues: Math.max(1, lowCount + (w % 3 - 1)),
        createTime: '2026-' + String(7 - Math.floor(w / 4)).padStart(2, '0') + '-' + String(10 + (w % 20)).padStart(2, '0') + ' 10:00',
        generateTime: ago(weekOffset),
        summary: '整体质量评分' + s + '分，问题数较上期变化' + (w % 3 - 1 > 0 ? '+' : '') + (w % 3 - 1) + '个',
        status: 'COMPLETED',
        duration: 7000 + w * 100,
        tablesCovered: totalTables,
        rulesExecuted: (mock.sourceCheckRules || []).length
      })
    }
    vm.pageNum = 1
  },
  'IssuesView': (vm) => {
    // ===== Wave 4 同源化：已从 sourceQualityIssues 派生，标记完成 =====
    vm.issues = [...mock.sourceQualityIssues]
    vm.total = mock.sourceQualityIssues.length
    vm.issueStats = {
      total: mock.sourceQualityIssues.length,
      open: mock.sourceQualityIssues.filter(i => i.status === 'OPEN').length,
      fixed: mock.sourceQualityIssues.filter(i => i.status === 'FIXED').length,
      ignored: mock.sourceQualityIssues.filter(i => i.status === 'IGNORED').length
    }
    vm.tablespaces = mock.sourceSchemaTablespaces
    vm.tablespaceList = mock.sourceSchemaTablespaces
  },
  // 检查任务清单组件（IssuesView 子组件 CheckTaskList）
  'CheckTaskList': (vm) => {
    // ===== Wave 4 同源化：从 sourceQualityIssues + sourceCheckRules 派生检查任务 =====
    // 字段对齐组件期望：id/taskName/scopeType/checkMode/status/totalRules/completedRules/issuesFound/operator/createTime/endTime
    var issues = mock.sourceQualityIssues || []
    var rules = mock.sourceCheckRules || []
    vm.allTasks = issues.map(function(issue, idx) {
      var matchedRule = rules.find(function(r) { return r.ruleType === issue.ruleType || r.ruleType === issue.issueType })
      // 任务状态映射：OPEN→RUNNING，FIXED→COMPLETED，IGNORED→FAILED
      var taskStatus = issue.status === 'FIXED' ? 'COMPLETED' : (issue.status === 'IGNORED' ? 'FAILED' : 'RUNNING')
      // 检查模式：偶数 ID 为全量检查，奇数 ID 为增量检查
      var checkMode = (issue.id % 2 === 0) ? 'FULL' : 'INCREMENT'
      // 规则总数：依据匹配到的规则类型扩展为 5-10 条
      var totalRules = 5 + (issue.id % 6)
      // 已完成规则数：COMPLETED 全部完成；RUNNING 完成 60%-90%；FAILED 完成一半
      var completedRules = taskStatus === 'COMPLETED' ? totalRules
        : (taskStatus === 'RUNNING' ? Math.floor(totalRules * 0.7) : Math.floor(totalRules * 0.5))
      // 发现问题数：FIXED 已修复为 0；OPEN 按 severity 派生（HIGH=3, MEDIUM=2, LOW=1）
      var issuesFound = taskStatus === 'COMPLETED' ? 0
        : (issue.severity === 'HIGH' ? 3 : issue.severity === 'MEDIUM' ? 2 : 1)
      return {
        id: issue.id,
        taskName: (matchedRule && matchedRule.ruleName) || issue.ruleName || '检查任务 #' + issue.id,
        // 范围类型：每个任务针对单表检查
        scopeType: 'TABLE',
        // 检查模式：FULL / INCREMENT
        checkMode: checkMode,
        // 任务运行状态
        status: taskStatus,
        // 规则进度
        totalRules: totalRules,
        completedRules: completedRules,
        // 发现问题数
        issuesFound: issuesFound,
        // 操作人（对齐组件字段，原 assignee）
        operator: issue.assignee || '-',
        // 创建时间（对齐组件字段，原 foundTime）
        createTime: issue.foundTime,
        // 完成时间（仅 COMPLETED 状态有值，来源于 fixTime）
        endTime: taskStatus === 'COMPLETED' ? (issue.fixTime || null) : null,
        // 以下字段用于详情展示，保留以兼容
        tableName: issue.tableName,
        tablespace: issue.tablespace,
        ruleType: issue.issueType || 'UNKNOWN',
        severity: issue.severity,
        assignee: issue.assignee,
        foundTime: issue.foundTime,
        description: issue.description || ''
      }
    })
  },
  'SamplingLogView': (vm) => {
    // V5.3：去除 SubPageLayout 后，递归查找子组件注入（穿透 a-tabs/a-tab-pane）
    var tablespaces = mock.sourceSchemaTablespaces ? [...mock.sourceSchemaTablespaces] : ['FLIGHT_DATA', 'ENGINE_DATA', 'FINANCE_DATA', 'MAINT_DATA', 'HR_DATA']
    var tables = ['FLIGHT_RECORD', 'ENGINE_TELEMETRY', 'COST_CENTER', 'PART_INVENTORY', 'MAINTENANCE_LOG',
      'PASSENGER_MANIFEST', 'CREW_SCHEDULE', 'FUEL_CONSUMPTION', 'AIRCRAFT_REGISTRY', 'SAFETY_REPORT']

    // 抽样规则 mock 数据（对齐 SamplingRulesPanel 的 vxe-table 列定义）
    var samplingRules = [
      { id: 1, ruleName: '飞行数据抽样', frequency: 'DAILY', scopeType: 'TABLESPACE', scopeConfig: JSON.stringify(['FLIGHT_DATA']), confidenceGrade: 'HIGH', sampleSize: 20, enabled: true },
      { id: 2, ruleName: '发动机遥测抽样', frequency: 'WEEKLY', scopeType: 'TABLE', scopeConfig: JSON.stringify([{ts:'ENGINE_DATA',tn:'ENGINE_TELEMETRY'}]), confidenceGrade: 'ALL', sampleSize: 10, enabled: true },
      { id: 3, ruleName: '财务数据全量检查', frequency: 'MONTHLY', scopeType: 'TABLESPACE', scopeConfig: JSON.stringify(['FINANCE_DATA']), confidenceGrade: 'MEDIUM', sampleSize: 15, enabled: true },
      { id: 4, ruleName: '维修数据抽样', frequency: 'WEEKLY', scopeType: 'TABLE', scopeConfig: JSON.stringify([{ts:'MAINT_DATA',tn:'MAINTENANCE_LOG'},{ts:'MAINT_DATA',tn:'PART_INVENTORY'}]), confidenceGrade: 'HIGH', sampleSize: 10, enabled: true },
      { id: 5, ruleName: '乘务调度抽样', frequency: 'DAILY', scopeType: 'TABLE', scopeConfig: JSON.stringify([{ts:'FLIGHT_DATA',tn:'CREW_SCHEDULE'}]), confidenceGrade: 'ALL', sampleSize: 25, enabled: false },
      { id: 6, ruleName: '全库手动抽样', frequency: 'MANUAL', scopeType: 'ALL', scopeConfig: null, confidenceGrade: 'ALL', sampleSize: 5, enabled: true },
      { id: 7, ruleName: '安全报告抽查', frequency: 'WEEKLY', scopeType: 'TABLE', scopeConfig: JSON.stringify([{ts:'FLIGHT_DATA',tn:'SAFETY_REPORT'}]), confidenceGrade: 'LOW', sampleSize: 8, enabled: true }
    ]

    // 抽样日志 mock 数据（对齐 SamplingLogPanel 的 vxe-table 列定义）
    var samplingLogs = []
    for (var i = 0; i < 25; i++) {
      var ci = i % tables.length
      var pi = (i + 3) % tables.length
      var childTs = tablespaces[i % tablespaces.length]
      var parentTs = i % 3 === 0 ? childTs : tablespaces[(i + 1) % tablespaces.length]
      var oldConf = +(0.5 + Math.random() * 0.45).toFixed(2)
      var newConf = +(0.5 + Math.random() * 0.45).toFixed(2)
      var results = ['PASS', 'PASS', 'PASS', 'FAIL', 'WARNING', 'PASS', 'PASS']
      samplingLogs.push({
        id: i + 1,
        childTable: tables[ci],
        childTablespace: childTs,
        parentTable: tables[pi],
        parentTablespace: parentTs,
        oldConfidence: oldConf,
        newConfidence: newConf,
        checkResult: results[i % results.length],
        checkTime: (function(d) { var m = d.getMonth()+1; var day = d.getDate(); var h = d.getHours(); var min = d.getMinutes(); return d.getFullYear()+'-'+(m<10?'0'+m:m)+'-'+(day<10?'0'+day:day)+' '+(h<10?'0'+h:h)+':'+(min<10?'0'+min:min)+':'+(d.getSeconds()<10?'0'+d.getSeconds():d.getSeconds()) })(new Date(Date.now() - i * 3600000 * 3))
      })
    }

    function injectChildren(parent) {
      if (!parent.$children) return
      parent.$children.forEach(function(child) {
        // SamplingRulesPanel：同时有 ruleList 和 tablespaceList
        if (child.ruleList !== undefined && child.tablespaceList !== undefined) {
          child.ruleList = samplingRules.map(function(r) { return Object.assign({}, r) })
          child.tablespaceList = tablespaces
          child.loading = false
        }
        // SamplingLogPanel：只有 logList，没有 tablespaceList
        if (child.logList !== undefined && child.tablespaceList === undefined) {
          child.logList = samplingLogs.map(function(l) { return Object.assign({}, l) })
          child.loading = false
        }
        // 递归查找嵌套子组件（穿透 a-tabs/a-tab-pane）
        if (!child.ruleList && !child.logList) {
          injectChildren(child)
        }
      })
    }
    setTimeout(function() {
      try { injectChildren(vm) } catch (e) { console.warn('[Mock] SamplingLogView 子组件数据注入失败:', e) }
    }, 100)
    // a-tabs 默认懒加载非活跃 tab 内容，监听 activeTab 变化后重新注入
    vm.$watch('activeTab', function(newVal) {
      if (newVal) {
        var delay = newVal === 'rules' ? 300 : 150
        setTimeout(function() {
          try { injectChildren(vm) } catch (e) { console.warn('[Mock] SamplingLogView tab 切换后注入失败:', e) }
        }, delay)
      }
    })
  },

  // ===== P0 数据安全 =====
  'RiskOverviewView': (vm) => {
    // ===== Wave 4 同源化：从 sourceQualityAlerts / sourceClassificationResults 派生风险概览 =====
    var alerts = mock.sourceQualityAlerts || []
    var results = mock.sourceClassificationResults || []
    // 风险统计：从 alerts 按严重程度聚合
    var criticalAlerts = alerts.filter(function(a) { return a.severity === 'CRITICAL' || a.severity === 'HIGH' })
    var mediumAlerts = alerts.filter(function(a) { return a.severity === 'MEDIUM' })
    var lowAlerts = alerts.filter(function(a) { return a.severity === 'LOW' })
    vm.riskStats = {
      high: criticalAlerts.length,
      medium: mediumAlerts.length,
      low: lowAlerts.length,
      total: alerts.length
    }
    // 风险列表：从 alerts 构造（字段对齐 RiskOverviewView 期望的 riskType/riskLevel/description 等）
    vm.riskList = alerts.map(function(a, idx) {
      return {
        id: idx + 1,
        riskType: a.type === 'CONSISTENCY' ? 'CLASSIFICATION' : (a.type === 'DUPLICATE' ? 'DATA_LEAK' : (a.type === 'FRESHNESS' ? 'AUDIT_GAP' : (a.type === 'OUTLIER' ? 'DATA_LEAK' : 'PERMISSION'))),
        riskLevel: a.severity === 'CRITICAL' ? 'HIGH' : a.severity,
        tableName: a.tableName,
        description: a.description || a.title,
        discoveredTime: a.createdAt,
        detectTime: a.createdAt,
        status: a.acknowledged ? 'RESOLVED' : 'OPEN',
        source: 'SCAN_LOG',
        handler: a.acknowledgedBy || '',
        suggestion: a.description || '建议立即处理'
      }
    })
    // 追加分类分级相关风险（来自 sourceClassificationResults 中未确认的记录）
    var pendingResults = results.filter(function(r) { return r.confirmStatus === 'PENDING' })
    pendingResults.forEach(function(r, idx) {
      vm.riskList.push({
        id: alerts.length + idx + 1,
        riskType: 'CLASSIFICATION',
        riskLevel: r.matchedGrade === 'SECRET' ? 'HIGH' : 'MEDIUM',
        tableName: r.tableName,
        description: '字段 ' + r.columnName + ' 分类分级待确认',
        discoveredTime: r.scanTime,
        detectTime: r.scanTime,
        status: 'OPEN',
        source: 'SCAN_LOG',
        handler: '',
        suggestion: '确认 ' + r.columnName + ' 的分类分级为 ' + (r.gradeName || r.matchedGrade)
      })
    })
    vm.pagination.total = vm.riskList.length
    vm.loading = false
  },
  'AuditLogView': (vm) => {
    // ===== Wave 4 同源化：从 sourceRelationsAuditLog 派生审计日志 =====
    var auditLogs = mock.sourceRelationsAuditLog || []
    // 审计统计：从 auditLogs 按操作类型聚合
    var addCount = auditLogs.filter(function(l) { return l.action === 'add' }).length
    var updateCount = auditLogs.filter(function(l) { return l.action === 'update' }).length
    var deleteCount = auditLogs.filter(function(l) { return l.action === 'delete' }).length
    vm.stats = {
      todayCount: auditLogs.length,
      queryCount: addCount + updateCount,
      updateCount: updateCount,
      anomalyCount: deleteCount
    }
    // 审计日志列表：字段对齐 AuditLogView 期望的 logData 结构
    vm.logData = auditLogs.map(function(l, idx) {
      return {
        id: idx + 1,
        operationType: l.action === 'add' ? 'INSERT' : (l.action === 'update' ? 'UPDATE' : 'DELETE'),
        userName: l.operator || '系统',
        tableName: 'TABLE_RELATION',
        targetTable: 'TABLE_RELATION',
        operationTime: l.operateTime ? new Date(l.operateTime).getTime() : (idx + 1) * 3600000,
        ipAddress: '192.168.10.' + (100 + idx),
        success: true,
        result: 'SUCCESS',
        detail: (l.detail || l.remark || '') + ' [relationId=' + l.relationId + ']'
      }
    })
    vm.loading = false
  },
  'ClassificationDashboard': (vm) => {
    // ===== Wave 4 同源化：从 sourceClassificationGrades + sourceClassificationResults 派生 =====
    var grades = mock.sourceClassificationGrades || []
    var results = mock.sourceClassificationResults || []
    // 分级统计：从 grades 派生
    vm.gradeStats = grades.map(function(g) {
      var count = results.filter(function(r) { return r.matchedGrade === g.gradeCode }).length
      return { gradeCode: g.gradeCode, gradeName: g.gradeName, gradeLevel: g.gradeLevel, count: count, color: g.color }
    })
    // 最近扫描日志：从 results 派生
    vm.recentLogs = results.map(function(r) {
      return { id: r.id, tableName: r.tableName, columnName: r.columnName, matchedGrade: r.matchedGrade, gradeName: r.gradeName, confirmStatus: r.confirmStatus, scanTime: r.scanTime, confirmer: r.confirmer || '' }
    })
    vm.loading = false
  },
  'ClassificationMainView': (vm) => {
    // 子组件各自加载数据，ClassificationMainView 本身无数据需要加载
  },

  // ===== P1 标准 & 治理 =====
  'StandardDashboard': (vm) => {
    // ===== Wave 4 同源化：从 sourceStandardCatalogs + sourceStandardItems + standardBindings + sourceSchemaIssues 派生 =====
    var catalogs = mock.sourceStandardCatalogs || []
    var items = mock.sourceStandardItems || []
    var bindings = mock.sourceStandardBindings || []
    var schemaIssues = mock.sourceSchemaIssues || []
    // 概览摘要：目录数、条目数、绑定数、合规率
    var totalCatalogs = catalogs.length
    var totalItems = items.length
    var totalBindings = bindings.length
    var compliantCount = bindings.filter(function(b) { return b.compliant }).length
    vm.summary = {
      catalogCount: totalCatalogs,
      itemCount: totalItems,
      bindingCount: totalBindings,
      complianceRate: totalBindings > 0 ? Math.round(compliantCount / totalBindings * 100) : 0
    }
    // 类型分布：按 standardType 聚合（与 sourceStandardItems 中的类型一致）
    var typeMap = { NAMING: '命名规范', FORMAT: '格式规范', BUSINESS: '业务定义', PRECISION: '精度规范', DOMAIN: '值域/枚举' }
    var typeCount = {}
    items.forEach(function(item) { var t = item.standardType || ''; typeCount[t] = (typeCount[t] || 0) + 1 })
    vm.typeData = Object.keys(typeMap).map(function(t) { return { type: t, name: typeMap[t], value: typeCount[t] || 0 } }).filter(function(d) { return d.value > 0 })
    // 严重程度分布：从 items 的状态派生（实际标准条目不直接有 severity，从 bindings 合规状态派生）
    vm.severityData = [
      { name: '合规', value: compliantCount, color: '#059669' },
      { name: '不合规', value: totalBindings - compliantCount, color: '#EF4444' },
      { name: '未绑定', value: Math.max(0, totalItems - totalBindings), color: '#F59E0B' }
    ]
    // 趋势数据：基于合规率模拟近30天趋势
    vm.trendData = []
    for (var d = 0; d < 30; d++) {
      var rate = Math.min(100, 50 + Math.floor(Math.random() * 40))
      vm.trendData.push({ date: '07-' + String(d + 1).padStart(2, '0'), rate: rate })
    }
    // 近期活动：从 bindings 派生，格式与后端 StandardDashboardService.getRecentActivities 一致
    vm.recentActivities = bindings.slice(0, 8).map(function(b) {
      var isCompliant = b.isCompliant !== undefined ? b.isCompliant : (b.compliant === true ? 1 : (b.compliant === false ? 0 : null))
      var activity = {}
      if (isCompliant !== null) {
        activity.title = '落标检查: ' + b.tableName + '.' + b.columnName + ' → ' + b.itemName + ' (' + (isCompliant === 1 ? '合规' : '不合规') + ')'
        activity.type = 'check'
        activity.compliant = isCompliant === 1
      } else {
        activity.title = '新增绑定: ' + b.tableName + '.' + b.columnName + ' → ' + b.itemName
        activity.type = 'bind'
      }
      activity.time = b.checkTime || b.updateTime || '—'
      return activity
    })
    vm.chartLoading = false
  },
  'StandardCatalog': (vm) => {
    // ===== Wave 4 同源化：从 sourceStandardCatalogs 派生标准目录树 =====
    var catalogs = mock.sourceStandardCatalogs || []
    vm.flatCatalogs = flattenTree(catalogs)
    vm.treeData = typeof vm.buildTreeData === 'function' ? vm.buildTreeData(vm.flatCatalogs) : catalogs.map(function(c) { return Object.assign({}, c) })
    vm.loading = false

    // V5.3 P0 优化：默认选中第一个目录，让右侧详情面板 v-if="selectedCatalog" 立即渲染内容
    var firstCatalog = vm.flatCatalogs[0] || null
    if (firstCatalog) {
      var firstId = firstCatalog.ID || firstCatalog.id
      vm.selectedKeys = firstId ? [String(firstId)] : []
      vm.selectedCatalog = Object.assign({}, firstCatalog)
      // 处理目录级数据：若当前选中目录没有条目相关统计，则从 items 中派生
      var items = mock.sourceStandardItems || []
      var idKey = firstCatalog.ID ? 'CATALOG_ID' : 'catalogId'
      var catItems = items.filter(function(it) {
        return String(it[idKey] || it.catalogId || '') === String(firstId || '')
      })
      // 如果没有原生统计字段，自动补充一个派生的占位统计
      if (!vm.selectedCatalog.itemCount && catItems.length > 0) {
        vm.selectedCatalog.itemCount = catItems.length
      }
    }
  },
  'StandardItemList': (vm) => {
    // ===== Wave 4 同源化：从 sourceStandardItems 派生标准条目列表 =====
    var items = mock.sourceStandardItems || []
    var catalogs = mock.sourceStandardCatalogs || []
    // Phase 5：标准条目显式挂接数据元/术语/参考数据锚点 —— join 出挂接名称
    vm.items = items.map(function(item) {
      var row = Object.assign({}, item)
      row.elementId = row.elementId || ''
      row.termId = row.termId || ''
      row.dictCode = row.dictCode || ''
      var de = DATA_ELEMENT_SOURCE.find(function(d) { return d.elementId === row.elementId })
      row.elementName = de ? de.chName : ''
      row.termName = de ? de.termName : (DATA_ELEMENT_SOURCE.find(function(d) { return d.termId === row.termId }) || {}).termName || ''
      var dict = REFERENCE_DICT_SOURCE.find(function(c) { return c.code === row.dictCode })
      row.dictName = dict ? dict.name : ''
      return row
    })
    vm.pagination.total = items.length
    // 保留全量条目，供合并后的左侧目录树做本地过滤（mock 模式）
    vm.allItems = vm.items.slice()
    vm.catalogTreeSelectData = toTreeSelectData(catalogs)
    vm.loading = false

    // V5.3 P0 优化：默认按第一个目录过滤（若存在），使初始表格不空且有明确筛选上下文
    var flatCatalogs = flattenTree(catalogs)
    var firstCatalog = flatCatalogs[0] || null
    if (firstCatalog) {
      var firstId = firstCatalog.ID || firstCatalog.id
      if (firstId != null) {
        var idKey = firstCatalog.ID ? 'CATALOG_ID' : 'catalogId'
        var filtered = items.filter(function(it) {
          return String(it[idKey] || it.catalogId || '') === String(firstId)
        })
        if (filtered.length > 0) {
          vm.items = filtered
          vm.pagination.total = filtered.length
          // 兼容 selectedCatalog 字段（用于表头筛选器显示当前选中的目录名）
          vm.selectedCatalog = firstCatalog
        }
      }
    }
  },
  'StandardBinding': (vm) => {
    // ===== Wave 4 同源化：从 standardBindings + sourceBusinessMeta 派生标准绑定数据 =====
    var bindings = mock.sourceStandardBindings || []
    var meta = mock.sourceBusinessMeta || []
    var catalogs = mock.sourceStandardCatalogs || []
    var items = mock.sourceStandardItems || []
    var schemaColumns = mock.sourceSchemaColumnsData || {}

    // 绑定列表：字段名统一为 isCompliant (1=合规, 0=不合规, null=待检查)
    vm.bindingList = bindings.map(function(b) {
      var copy = Object.assign({}, b)
      copy.isCompliant = b.isCompliant !== undefined ? b.isCompliant : (b.compliant === true ? 1 : (b.compliant === false ? 0 : null))
      copy.standardType = copy.standardType || (items.find(function(it) { return it.id === b.itemId }) || {}).standardType
      // Phase 5：落标检查按字段锚点执行 —— 为绑定记录补齐 anchorKey
      copy.anchorKey = buildAnchorKey(b.tableName, b.columnName)
      return copy
    })

    // 表列表：从 sourceBusinessMeta + schemaColumnsData 派生，带列信息
    vm.tableList = meta.map(function(m) {
      var columns = (schemaColumns[m.tableName] || []).map(function(col) {
        var binding = bindings.find(function(b) { return b.tableName === m.tableName && b.columnName === col.columnName })
        return {
          columnName: col.columnName,
          dataType: col.dataType,
          bindingId: binding ? binding.id : null,
          isCompliant: binding ? (binding.compliant === true ? 1 : (binding.compliant === false ? 0 : null)) : null
        }
      })
      return {
        tableName: m.tableName,
        tablespace: m.tablespace,
        tableCnName: m.businessName || m.tableName,
        domainName: m.domainId || '',
        columns: columns
      }
    })

    // 标准条目树：从 sourceStandardCatalogs + sourceStandardItems 构建
    vm.itemTreeData = buildStandardItemTree(catalogs, items)
    vm.catalogList = catalogs.map(function(c) { return Object.assign({}, c, { name: c.catalogName }) })
    // 表空间列表：从 tableList 中提取去重，或使用全局 schemaTablespaces
    var tsSet = new Set()
    vm.tableList.forEach(function(t) { if (t.tablespace) tsSet.add(t.tablespace) })
    vm.tablespaceList = Array.from(tsSet).sort()
    vm.bindingLoading = false
    vm.tableLoading = false

    // 合规统计：从 bindings 派生（统一 isCompliant 口径）
    var compliantCount = vm.bindingList.filter(function(b) { return b.isCompliant === 1 }).length
    var nonCompliantCount = vm.bindingList.filter(function(b) { return b.isCompliant === 0 }).length
    vm.complianceStats = { compliant: compliantCount, nonCompliant: nonCompliantCount, total: vm.bindingList.length }

    // ===== Mock 模式下的树节点联动：重写 fetchBindingsByItem 实现本地过滤 =====
    vm._origFetchBindingsByItem = vm.fetchBindingsByItem
    vm.fetchBindingsByItem = function(itemId) {
      var filtered = vm.bindingList.filter(function(b) { return b.itemId === itemId })
      vm.bindingList = filtered.length > 0 ? filtered : vm.bindingList
      var cCount = vm.bindingList.filter(function(b) { return b.isCompliant === 1 }).length
      var ncCount = vm.bindingList.filter(function(b) { return b.isCompliant === 0 }).length
      vm.complianceStats = { compliant: cCount, nonCompliant: ncCount, total: vm.bindingList.length }
      // 同时标记"按表管理"中哪些列绑定了此条目
      vm.tableList.forEach(function(t) {
        (t.columns || []).forEach(function(col) {
          var match = filtered.find(function(b) { return b.tableName === t.tableName && b.columnName === col.columnName })
          if (match) {
            col.bindingId = match.id
            col.isCompliant = match.isCompliant
          }
        })
      })
    }
    // 重写 fetchAllBindings 恢复全量
    vm._origFetchAllBindings = vm.fetchAllBindings
    vm.fetchAllBindings = function() {
      vm.bindingList = bindings.map(function(b) {
        var copy = Object.assign({}, b)
        copy.isCompliant = b.isCompliant !== undefined ? b.isCompliant : (b.compliant === true ? 1 : (b.compliant === false ? 0 : null))
        copy.standardType = copy.standardType || (items.find(function(it) { return it.id === b.itemId }) || {}).standardType
        return copy
      })
      var cCount = vm.bindingList.filter(function(b) { return b.isCompliant === 1 }).length
      var ncCount = vm.bindingList.filter(function(b) { return b.isCompliant === 0 }).length
      vm.complianceStats = { compliant: cCount, nonCompliant: ncCount, total: vm.bindingList.length }
    }
  },
  'GovernanceScoreDashboard': (vm) => {
    // ===== 从同源数据派生治理评分所有指标 =====
    // 数据来源（与后端 GovernanceScoreService.calculate6Dimensions 口径一致）：
    //   - schemaTableTree → 总表数（评分分母）
    //   - sourceSchemaIssues → QUALITY 维度的 openIssues
    //   - sourceQualityRules → QUALITY 维度的 ruleCoverage（ACTIVE 规则覆盖的表数）
    //   - sourceRelations → RELATION 维度的 coverage 和 quality
    //   - standardBindings → STANDARD 维度的 bindingRate 和 complianceRate
    //   - sourceClassificationResults → CLASSIFY 维度的 fieldCoverage 和 levelCompleteness
    //   - sourceBusinessMeta → ASSET 维度的 completeMetaTables
    //   - sourceChangeLogs → CHANGE 维度的 abnormalRate 和 stabilityScore
    // 权重配置（与后端 DEFAULT_WEIGHTS 一致）：
    //   QUALITY=25, RELATION=20, STANDARD=20, CLASSIFY=15, ASSET=10, CHANGE=10
    // V5.3 P0：6维 → 8维，对齐DCMM 2.0八大域
    var DEFAULT_WEIGHTS = { META: 15, QUALITY: 20, SECURITY: 15, STANDARD: 15, ASSET: 10, LINEAGE: 10, SERVICE: 10, GOVOPS: 5 }
    var DIM_NAMES = {
      META: '元数据管理', QUALITY: '数据质量', SECURITY: '数据安全', STANDARD: '数据标准',
      ASSET: '数据资产', LINEAGE: '数据血缘', SERVICE: '数据服务', GOVOPS: '治理运营'
    }
    // DCMM 2.0 对齐标注
    var DCMM_ALIGN = {
      META: '数据架构', QUALITY: '数据质量', SECURITY: '数据安全', STANDARD: '数据标准',
      ASSET: '数据资产', LINEAGE: '数据架构', SERVICE: '数据应用', GOVOPS: '数据治理'
    }

    // --- 0. 从 schemaTableTree 获取总表数和表列表 ---
    var schemaTree = mock.sourceSchemaTableTree || []
    var allTables = []
    schemaTree.forEach(function(ts) {
      (ts.children || []).forEach(function(c) {
        if (c.isLeaf !== false && c.tableName) allTables.push(c.tableName)
      })
    })
    var totalTables = allTables.length
    if (totalTables === 0) totalTables = 1 // 避免除零

    // --- 1. QUALITY 维度：issueDensity(80%) + ruleCoverage(20%) ---
    // issueDensity = max(0, (1 - openIssues/totalTables) × 80)
    // ruleCoverage = min(100, coveredTables/totalTables × 20)
    var schemaIssues = mock.sourceSchemaIssues || []
    var openIssues = schemaIssues.filter(function(i) { return i.status === 'OPEN' }).length
    var qualityRules = mock.sourceQualityRules || []
    var tablesWithQualityRule = new Set(
      qualityRules.filter(function(r) { return r.status === 'ACTIVE' }).map(function(r) { return r.tableName })
    )
    var qualityIssueDensity = Math.max(0, (1 - openIssues / totalTables)) * 80
    var qualityRuleCoverage = Math.min(100, tablesWithQualityRule.size / totalTables * 20)
    var qualityScore = Math.max(0, Math.min(100, Math.round(qualityIssueDensity + qualityRuleCoverage)))

    // --- 1.5 META 维度（V5.3 P0 新增）：表纳管率(40%) + 标签覆盖率(30%) + 建模完整度(30%) ---
    var metaLabelCoverage = (mock.sourceBusinessMeta || []).filter(function(m) { return m.assetCategoryCode && m.securityCategory }).length
    var metaModelCompleteness = 0.65  // 建模平台项目完整度占位
    var metaScore = Math.max(0, Math.min(100, Math.round(
      (totalTables / Math.max(totalTables, 1)) * 40 +  // 表纳管率（全纳管=满分）
      (metaLabelCoverage / Math.max(totalTables, 1)) * 30 +
      metaModelCompleteness * 30
    )))

    // --- 2. LINEAGE 维度（原 RELATION）：coverage(70%) + quality(30%) ---
    // coverage = tablesWithRelation/totalTables × 70
    // quality = (totalRelations > 0 ? approvedRelations/totalRelations : 0) × 30
    var allRelations = mock.sourceRelations || []
    var tablesInRelation = new Set()
    allRelations.forEach(function(r) {
      tablesInRelation.add(r.parentTable)
      tablesInRelation.add(r.childTable)
    })
    var approvedRelations = allRelations.filter(function(r) { return r.status === 'APPROVED' })
    var lineageCoverage = tablesInRelation.size / totalTables * 70
    var lineageQuality = allRelations.length > 0 ? (approvedRelations.length / allRelations.length * 30) : 0
    var lineageScore = Math.max(0, Math.min(100, Math.round(lineageCoverage + lineageQuality)))

    // --- 3. STANDARD 维度：bindingRate(60%) + complianceRate(40%) ---
    // bindingRate = boundTables/totalTables × 60
    // complianceRate = compliantBindings/totalBindings × 40
    var bindings = mock.sourceStandardBindings || []
    var boundTables = new Set(bindings.map(function(b) { return b.tableName }))
    var compliantBindings = bindings.filter(function(b) { return b.compliant === true }).length
    var totalBindings = bindings.length
    var standardBindingRate = boundTables.size / totalTables * 60
    var standardComplianceRate = totalBindings > 0 ? (compliantBindings / totalBindings * 40) : 0
    var standardScore = Math.max(0, Math.min(100, Math.round(standardBindingRate + standardComplianceRate)))

    // --- 4. SECURITY 维度（原 CLASSIFY）：fieldCoverage(70%) + levelCompleteness(30%) ---
    // fieldCoverage = classifiedFields/estimatedTotal × 70
    // levelCompleteness = highLevelFields/classifiedFields × 30
    var classifyResults = mock.sourceClassificationResults || []
    var classifiedFields = classifyResults.filter(function(c) { return c.confirmStatus === 'CONFIRMED' }).length
    var highLevelFields = classifyResults.filter(function(c) {
      return c.confirmStatus === 'CONFIRMED' && (c.matchedGrade === 'SECRET' || c.matchedGrade === 'CONFIDENTIAL')
    }).length
    var securityScore
    if (classifiedFields === 0 && highLevelFields === 0) {
      securityScore = 100 // 无扫描数据默认满分
    } else {
      var estimatedTotal = Math.max(classifiedFields, totalTables * 3)
      var classifyCoverage = classifiedFields / estimatedTotal * 70
      var classifyCompleteness = classifiedFields > 0 ? (highLevelFields / classifiedFields * 30) : 0
      securityScore = Math.max(0, Math.min(100, Math.round(classifyCoverage + classifyCompleteness)))
    }

    // --- 5. ASSET 维度：completeMetaTables/totalTables × 100 ---
    var businessMeta = mock.sourceBusinessMeta || []
    var completeTables = businessMeta.filter(function(m) { return m.complete === true }).length
    var assetScore = Math.max(0, Math.min(100, Math.round(completeTables / totalTables * 100)))

    // --- 6. SERVICE 维度（V5.3 P0 新增）：API活跃率(50%) + 服务可用率(50%) ---
    var apiRegistry = mock.sourceApiRegistry || []
    var activeApis = apiRegistry.filter(function(a) { return a.status === 'PUBLISHED' })
    var totalApis = apiRegistry.length || 12
    var apiActiveRate = totalApis > 0 ? (activeApis.length / totalApis * 50) : 50
    var serviceAvail = 98.5
    var serviceScore = Math.max(0, Math.min(100, Math.round(apiActiveRate + serviceAvail * 0.5)))

    // --- 7. GOVOPS 维度（原 CHANGE）：DCMM等级(50%) + 治理任务完成率(30%) + 整改闭环率(20%) ---
    var dcmmLevelScore = 52  // DCMM 等级得分（对应 Lv.2）
    var govTaskCompletionRate = 0.72
    var govIssueClosureRate = 0.8  // 整改闭环率占位（improvements 在后面构建）
    var govopsScore = Math.max(0, Math.min(100, Math.round(
      dcmmLevelScore * 0.5 + govTaskCompletionRate * 30 + govIssueClosureRate * 20
    )))

    // --- 7. 加权总分 ---
    var dimScores = {
      META: metaScore, QUALITY: qualityScore, SECURITY: securityScore, STANDARD: standardScore,
      ASSET: assetScore, LINEAGE: lineageScore, SERVICE: serviceScore, GOVOPS: govopsScore
    }
    var totalScore = 0
    Object.keys(DEFAULT_WEIGHTS).forEach(function(dim) {
      totalScore += dimScores[dim] * DEFAULT_WEIGHTS[dim] / 100
    })
    totalScore = Math.round(totalScore * 10) / 10

    // --- 8. 评分等级 ---
    function resolveGrade(s) {
      if (s >= 90) return 'A'
      if (s >= 75) return 'B'
      if (s >= 60) return 'C'
      if (s >= 40) return 'D'
      return 'E'
    }
    function gradeColor(g) {
      return { A: '#52c41a', B: '#1890ff', C: '#faad14', D: '#fa8c16', E: '#ff4d4f' }[g] || '#bfbfbf'
    }
    var grade = resolveGrade(totalScore)

    // --- 9. 维度详情 ---
    var suggestionMap = {
      META: '补充缺失表的业务域归属与标签信息，完善建模项目元数据，预计可提升4-6分',
      QUALITY: '清理OPEN状态的Schema问题，为核心表补充质量检查规则与门禁配置，预计可提升5-7分',
      SECURITY: '对未扫描表执行全量分类分级扫描，补充高等级字段识别并配置脱敏策略，预计可提升6-8分',
      STANDARD: '对未绑定字段分批添加标准绑定，修正不合规项，预计可提升8-10分',
      ASSET: '补充缺失表的业务名称、所属域、归属部门、描述等元数据，推进资产盘点与价值评估，预计可提升4-6分',
      LINEAGE: '对孤立表进行关系梳理，自动发现潜在外键关联并审批，推进字段级血缘覆盖，预计可提升6-9分',
      SERVICE: '提升API活跃率，对已注册API补充文档和示例，监控服务可用率，预计可提升5-7分',
      GOVOPS: '推进DCMM评估与治理任务闭环，建立治理日历定期检查机制，预计可提升5-8分'
    }
    var dimDetails = Object.keys(DEFAULT_WEIGHTS).map(function(dim) {
      var score = dimScores[dim]
      return {
        dimCode: dim,
        dimScore: score,
        dimWeight: DEFAULT_WEIGHTS[dim],
        suggestion: score < 70 ? suggestionMap[dim] : ''
      }
    })

    // --- 10. 改进建议（低于70分的维度生成建议） ---
    var improvements = []
    Object.keys(DEFAULT_WEIGHTS).forEach(function(dim) {
      var score = dimScores[dim]
      if (score < 70) {
        improvements.push({
          id: improvements.length + 1,
          title: DIM_NAMES[dim] + '维度改进',
          dimName: DIM_NAMES[dim],
          dimCode: dim, // V5.3 P0：关联维度编码，支持根因下钻
          dimension: DIM_NAMES[dim],
          expectedGain: '+' + (15 - (70 - score) % 10) + '分',
          effort: score < 40 ? '高' : score < 55 ? '中' : '低',
          priority: score < 40 ? 'HIGH' : score < 55 ? 'MEDIUM' : 'LOW',
          status: 'OPEN',
          statusLabel: '待处理',
          assignee: null
        })
      }
    })

    // --- 11. 构造 summary ---
    var openImprCount = improvements.filter(function(i) { return i.status === 'OPEN' }).length
    vm.summary = {
      totalScore: totalScore,
      scoreGrade: grade,
      grade: grade,
      gradeColor: gradeColor(grade),
      rank: 1,
      totalOrgs: 1,
      snapshotId: 'SNAP-' + Date.now(),
      snapshotDate: new Date().toISOString().replace('T', ' ').substring(0, 16),
      changeFromLast: 0,
      improvementOpen: openImprCount,
      improvementCount: improvements.length,
      dimensions: Object.keys(DEFAULT_WEIGHTS).map(function(dim) {
        return {
          dimCode: dim,
          dimName: DIM_NAMES[dim],
          dimScore: dimScores[dim],
          dimWeight: DEFAULT_WEIGHTS[dim],
          name: DIM_NAMES[dim],
          score: dimScores[dim]
        }
      })
    }

    // --- 12. 排名表（按部门派生：从 sourceBusinessMeta 的 ownerDept 分组） ---
    var deptGroups = {}
    businessMeta.forEach(function(m) {
      var dept = m.ownerDept || 'UNASSIGNED'
      if (!deptGroups[dept]) deptGroups[dept] = { tables: [], completeCount: 0 }
      deptGroups[dept].tables.push(m.tableName)
      if (m.complete) deptGroups[dept].completeCount++
    })
    var deptNames = {
      FLIGHT: '飞行部', ENGINE: '发动机中心', MAINT: '维修厂',
      QUALITY: '质量管理部', TRAIN: '培训中心', FINANCE: '财务部',
      UNASSIGNED: '未归属'
    }
    var rankings = Object.keys(deptGroups).map(function(dept) {
      var group = deptGroups[dept]
      // 简化：按元数据完整度计算部门得分
      var deptScore = Math.round(group.completeCount / group.tables.length * 100)
      return {
        rank: 0,
        orgCode: dept,
        orgName: deptNames[dept] || dept,
        score: deptScore,
        grade: resolveGrade(deptScore),
        tableCount: group.tables.length
      }
    })
    rankings.sort(function(a, b) { return b.score - a.score })
    rankings.forEach(function(r, i) { r.rank = i + 1 })
    vm.rankingData = { rankings: rankings, avgScore: rankings.length > 0 ? Math.round(rankings.reduce(function(s, r) { return s + r.score }, 0) / rankings.length * 10) / 10 : 0 }

    // --- 13. 趋势图（从历史快照派生：当前 Mock 无历史快照，使用近6期模拟） ---
    // 注：趋势数据依赖历史快照表，Mock 模式下无法真正派生，保留占位趋势
    var trendData = []
    for (var i = 5; i >= 0; i--) {
      var trendScore = Math.max(0, Math.min(100, totalScore - i * 2 + (i > 0 ? (i % 2 === 0 ? 1 : -1) : 0)))
      var month = new Date(Date.now() - i * 30 * 24 * 3600 * 1000)
      var monthStr = month.getFullYear() + '-' + String(month.getMonth() + 1).padStart(2, '0')
      trendData.push({ date: monthStr, totalScore: trendScore, grade: resolveGrade(trendScore), month: monthStr, score: trendScore })
    }
    vm.trendData = { trend: trendData }

    // --- 14. 改进建议列表 ---
    vm.improvements = improvements

    // --- 15. 维度详情 ---
    vm.dimDetails = dimDetails
    vm.dimDetailSnapshotId = vm.summary.snapshotId

    // --- 16. 组织树（从 sourceBusinessMeta 的 ownerDept 派生） ---
    var orgDepts = Object.keys(deptGroups).filter(function(d) { return d !== 'UNASSIGNED' })
    vm.orgTreeData = orgDepts.map(function(dept) {
      return { key: dept, title: deptNames[dept] || dept, orgType: 'DEPT' }
    })

    vm.loading = false
  },
  'DataMaskPolicyManage': (vm) => {
    // ===== Wave 4 同源化：gradeList 从 sourceClassificationGrades 派生，policy 数据保持与分类分级一致 =====
    var grades = mock.sourceClassificationGrades || []
    // 脱敏策略列表：数据从 maskPolicies 加载（暂保留原有数据，结构复杂来源于 sourceClassificationGrades 逻辑）
    vm.dataSource = mock.sourceMaskPolicies.map(function(p) { return Object.assign({}, p) })
    // 分级列表：从 sourceClassificationGrades 派生（与 ClassificationGradeManage 同源）
    vm.gradeList = grades.map(function(g) { return { gradeCode: g.gradeCode, gradeName: g.gradeName } })
    vm.pageNum = 1
    vm.loading = false
  },
  'DiagnoseView': (vm) => {
    // ===== Wave 4 同源化：diagnoseResult 已与后端 GovernanceScoreService.diagnose() 对齐，标记完成 =====
    vm.diagnoseResult = { ...mock.sourceDiagnoseResult }
    vm.issues = [...mock.sourceDiagnoseResult.issues]
    vm.loading = false

    // V5.3 P0 优化：默认摘要 + 默认选中第一个问题，让左侧结果卡片和右侧建议面板都有内容
    if (!vm.diagnoseResult.summary) {
      vm.diagnoseResult.summary = {
        totalIssues: vm.issues.length,
        highPriority: vm.issues.filter(function(i) { return i.priority === 'HIGH' }).length,
        criticalRiskAreas: ['数据质量', '元数据完整度'],
        lastDiagnoseTime: new Date().toISOString().substring(0, 10)
      }
    }
    var firstIssue = vm.issues[0] || null
    if (firstIssue) {
      vm.currentIssue = Object.assign({}, firstIssue)
    }
  },
  'GovernanceCalendarView': (vm) => {
    // ===== 优先使用 governanceCalendar 专用 mock 数据（针对当前月完整生成）=====
    var baseEvents = mock.sourceGovernanceCalendar && mock.sourceGovernanceCalendar.length > 0
      ? mock.sourceGovernanceCalendar
      : (mock.sourceChangeLogs || []).concat(mock.sourceSchemaIssues || [])

    var allEvents = baseEvents.map(function(e, idx) {
      // 兼容三种数据来源：governanceCalendar / sourceChangeLogs / sourceSchemaIssues
      var eventDate = e.eventDate || e.date
      if (!eventDate) {
        if (e.changeTime) eventDate = String(e.changeTime).substring(0, 10)
        else if (e.foundTime) eventDate = String(e.foundTime).substring(0, 10)
        else eventDate = '2026-07-' + String((idx % 28) + 1).padStart(2, '0')
      }
      var eventType = e.eventType || (e.changeType ? 'DATA_AUDIT' : 'QUALITY_CHECK')
      var title = e.title || e.eventName || (e.tableName ? (e.tableName + ' ' + (e.changeType || e.issueType || '')) : '治理事件')
      var description = e.description || e.detail || ''
      return {
        id: e.id || (1000 + idx),
        title: title,
        eventType: eventType,
        eventDate: eventDate,
        eventTime: e.eventTime || (eventDate + ' 10:00:00'),
        description: description,
        relatedTable: e.relatedTable || e.tableName || null,
        status: e.status || (idx % 3 === 0 ? 'COMPLETED' : 'SCHEDULED'),
        priority: e.priority || (idx % 4 === 0 ? 'HIGH' : 'MEDIUM')
      }
    })

    vm.monthEvents = allEvents

    // 即将到来的事件：未来7天
    var today = new Date()
    var todayStr = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + String(today.getDate()).padStart(2, '0')
    var nextWeek = new Date(today.getTime() + 7 * 24 * 3600 * 1000)
    var nextWeekStr = nextWeek.getFullYear() + '-' + String(nextWeek.getMonth() + 1).padStart(2, '0') + '-' + String(nextWeek.getDate()).padStart(2, '0')
    vm.upcomingEvents = allEvents.filter(function(e) {
      var d = String(e.eventDate || '').substring(0, 10)
      return d >= todayStr && d <= nextWeekStr
    }).sort(function(a, b) {
      return String(a.eventDate || '').localeCompare(String(b.eventDate || ''))
    })

    // V5.3 P0 优化：默认选中"今天"日期，让右侧当日事件列表渲染内容
    var todayEvents = allEvents.filter(function(e) {
      return String(e.eventDate || '').substring(0, 10) === todayStr
    })
    if (todayEvents.length > 0) {
      vm.selectedDate = todayStr
      vm.selectedDayEvents = todayEvents
    } else if (allEvents.length > 0) {
      // 找不到今天的事件，就使用最后一个事件的日期
      var lastDate = String(allEvents[allEvents.length - 1].eventDate || '').substring(0, 10)
      vm.selectedDate = lastDate
      vm.selectedDayEvents = allEvents.filter(function(e) {
        return String(e.eventDate || '').substring(0, 10) === lastDate
      })
    } else {
      vm.selectedDate = todayStr
      vm.selectedDayEvents = []
    }
  },

  // ===== P1 工具 & API =====
  'SmartQueryView': (vm) => {
    // ===== Wave 4 同源化：智能查询历史为独立缓存，无直接 source* 对应 =====
    vm.historyList = [...mock.sourceSmartQueryHistory]
  },
  'ApiMarketView': (vm) => {
    // ===== Wave 4 同源化：已从 sourceApiDefinitions (derivedApiMarketList) 派生，标记完成 =====
    var apiList = mock.derivedApiMarketList.map(function(a) {
      return { ...a, apiMode: a.method }
    })
    vm.mockAllApis = apiList
    if (typeof vm.applyMockFilter === 'function') {
      vm.applyMockFilter()
    } else {
      vm.apis = apiList
      vm.total = apiList.length
    }
    vm.loading = false
  },
  'QueryHistoryView': (vm) => {
    // ===== Wave 4 同源化：查询历史为独立缓存，无直接 source* 对应 =====
    vm.historyList = [...mock.sourceQueryHistory]
    vm.pagination.total = mock.sourceQueryHistory.length
    vm.loading = false
  },
  'FavoriteQueryView': (vm) => {
    // ===== Wave 4 同源化：收藏为独立缓存，无直接 source* 对应 =====
    vm.favoriteList = [...mock.sourceFavorites]
    vm.pagination.total = mock.sourceFavorites.length
    vm.loading = false
  },
  'ApiBuilderView': (vm) => {
    // Mock 模式下：从 sourceApiDefinitions 派生"我的 API"列表
    vm.myApiList = mock.sourceApiDefinitions.map(function (a) {
      return {
        id: a.id,
        apiName: a.apiName,
        apiPath: a.apiPath,
        status: a.status,
        totalCalls: a.totalCalls,
        lastCallTime: a.lastCallTime,
        apiMode: a.method || 'GET',
        tableName: a.tableName || '',
        tablespaceName: a.tablespaceName || ''
      }
    })
    vm.showMyList = true
    vm.listLoading = false
  },

  // ===== P2 业务端 =====
  'AssetCatalogView': (vm) => {
    // ===== V5.1 重构：从 sourceBusinessObjects 派生业务对象目录（面向业务端） =====
    vm.catalogList = [...mock.derivedAssetCatalogList]
    vm.stats = { ...mock.derivedAssetCatalogStats }
    vm.loading = false

    // V5.3 P0 优化：默认选中第一个资产，让右侧 v-if="currentDetail.id" 详情面板渲染内容
    var firstAsset = vm.catalogList[0] || null
    if (firstAsset && firstAsset.id) {
      vm.currentDetail = Object.assign({}, firstAsset)
    }
  },
  // ===== P2 资产目录模块 =====
  'AssetInventoryView': (vm) => {
    // ===== Wave 4 同源化：从 sourceBusinessObjects 派生资产盘点数据 =====
    vm.inventoryList = [...mock.derivedAssetInventoryList]
    vm.stats = { ...mock.derivedAssetInventoryStats }
    vm.tagDict = { ...mock.derivedAssetTagsByType }
    vm.loading = false

    // V5.3 P0 优化：默认选中第一条盘点记录，让右侧 v-if="currentDetail" 详情面板渲染内容
    var firstRecord = vm.inventoryList[0] || null
    if (firstRecord) {
      vm.currentDetail = Object.assign({}, firstRecord)
    }
  },
  'AssetClassificationView': (vm) => {
    // ===== Wave 4 同源化：从 sourceBusinessObjects + sourceAssetTags 派生资产分级数据 =====
    vm.assetList = [...mock.sourceBusinessObjects]
    vm.tagDict = { ...mock.derivedAssetTagsByType }
    vm.allTags = [...mock.sourceAssetTags]
    // 注入辅助数据供视图使用（避免视图直接 import @projectPages/avicit/form/dataGovernance/mock/data）
    vm.sourceAssetCategories = [...(mock.sourceAssetCategories || [])]
    vm.sourceAssetTagRelations = [...mock.sourceAssetTagRelations]
    vm.sourceBusinessDomains = [...(mock.sourceBusinessDomains || [])]
    vm.loading = false
  },
  'AssetCategoryView': (vm) => {
    // ===== V5.0 阶段2：资产分类目录树（GB/T 47949）mock 加载器 =====
    const list = [...(mock.sourceAssetCategories || [])]
    vm.rawList = list
    // 构建树形数据
    const map = {}
    const roots = []
    list.forEach(n => { map[n.id] = { ...n, children: [] } })
    list.forEach(n => {
      if (n.parentId && map[n.parentId]) {
        map[n.parentId].children.push(map[n.id])
      } else {
        roots.push(map[n.id])
      }
    })
    // 转为 a-tree 格式
    const toTreeNode = (node) => ({
      key: node.id,
      title: node.name,
      code: node.code,
      levelNum: node.levelNum,
      categoryType: node.categoryType,
      enabled: node.enabled,
      description: node.description,
      sortOrder: node.sortOrder,
      parentId: node.parentId,
      scopedSlots: { title: 'title' },
      children: node.children ? node.children.map(c => toTreeNode(c)) : []
    })
    vm.treeData = roots.map(r => toTreeNode(r))
    vm.expandedKeys = list.filter(n => n.levelNum === 1).map(n => n.id)
    vm.loading = false
  },
  'AssetOwnershipView': (vm) => {
    // ===== Wave 4 同源化：从 sourceAssetOwnerships 派生资产认领数据 =====
    vm.ownershipList = [...mock.derivedOwnershipList]
    vm.loading = false
  },
  'AssetApprovalView': (vm) => {
    // ===== V5.1 新增：审批中心数据加载 =====
    vm.allList = [...mock.derivedApprovalAllList]
    vm.todoList = [...mock.derivedApprovalTodoList]
    vm.stats = { ...mock.derivedApprovalStats }
    vm.loading = false
  },
  'AssetLifecycleView': (vm) => {
    // ===== Wave 4 同源化：从 sourceAssetLifecycleEvents + sourceBusinessObjects 派生资产生命周期数据 =====
    vm.lifecycleEvents = mock.sourceAssetLifecycleEvents.map(function(e) {
      var bo = mock.sourceBusinessObjects.find(function(b) { return b.id === e.businessObjectId }) || {}
      return { ...e, businessObjectName: bo.businessName || '' }
    })
    vm.businessObjects = [...mock.sourceBusinessObjects]
    vm.loading = false
  },
  'DataFlowMapView': (vm) => {
    // ============================================================
    // 数据流向地图 - 与"表结构浏览"(SchemaBrowser)和"关联配置"(RelationConfigPanel)同源
    // 数据来源：
    //   - 表空间/表列表：mock.sourceSchemaTableTree（与 SchemaBrowser 共享）
    //   - 关系数据：mock.sourceRelations 中 status=APPROVED 的记录（与关联配置同源）
    //   - 孤立节点：在 schemaTableTree 中但不在任何 APPROVED 关系中的表
    // ============================================================

    // 1. 从 schemaTableTree 构建全量表列表（与 SchemaBrowser 同源）
    const allTables = []
    mock.sourceSchemaTableTree.forEach(ts => {
      (ts.children || []).forEach(t => {
        allTables.push({ tableName: t.tableName, tablespace: t.tablespace || ts.key })
      })
    })
    vm.localAllTablesCache = allTables

    // 2. 取 APPROVED 关系（与 derivedRelationConfigList 同源）
    const approvedRelations = mock.sourceRelations.filter(r => r.status === 'APPROVED')

    // 3. 构建表空间集合和分类（与 SchemaBrowser 的表空间一致）
    const tablespaceSet = new Set()
    mock.sourceSchemaTableTree.forEach(ts => tablespaceSet.add(ts.key))
    const sortedSpaces = Array.from(tablespaceSet).sort()
    const categories = sortedSpaces.map((ts, idx) => ({ name: ts, index: idx }))
    const categoryIndexMap = {}
    sortedSpaces.forEach((ts, idx) => { categoryIndexMap[ts] = idx })

    // 4. 统计每张表作为主表被引用的次数（节点大小差异化）
    const parentRefCount = {}
    approvedRelations.forEach(r => {
      parentRefCount[r.parentTable] = (parentRefCount[r.parentTable] || 0) + 1
    })

    // 5. 构建节点
    const nodeSet = new Set()
    const nodes = []
    approvedRelations.forEach(r => {
      const pts = r.parentTablespace || '默认表空间'
      const cts = r.childTablespace || '默认表空间'
      if (!nodeSet.has(r.parentTable)) {
        nodeSet.add(r.parentTable)
        const refs = parentRefCount[r.parentTable] || 1
        nodes.push({
          name: r.parentTable,
          category: categoryIndexMap[pts] != null ? categoryIndexMap[pts] : 0,
          tablespace: pts,
          isOrphan: false,
          parentRefCount: refs,
          symbolSize: 30 + Math.min(refs * 6, 40)
        })
      }
      if (!nodeSet.has(r.childTable)) {
        nodeSet.add(r.childTable)
        const refs = parentRefCount[r.childTable] || 0
        nodes.push({
          name: r.childTable,
          category: categoryIndexMap[cts] != null ? categoryIndexMap[cts] : 0,
          tablespace: cts,
          isOrphan: false,
          parentRefCount: refs,
          symbolSize: 30 + Math.min(refs * 6, 40)
        })
      }
    })

    // 6. 计算孤立节点：在 schemaTableTree 中但不在任何 APPROVED 关系中的表
    const tablesInRelation = new Set()
    approvedRelations.forEach(r => {
      tablesInRelation.add(r.parentTable)
      tablesInRelation.add(r.childTable)
    })
    allTables.forEach(t => {
      if (!tablesInRelation.has(t.tableName) && !nodeSet.has(t.tableName)) {
        nodeSet.add(t.tableName)
        const ts = t.tablespace || '默认表空间'
        nodes.push({
          name: t.tableName,
          category: categoryIndexMap[ts] != null ? categoryIndexMap[ts] : 0,
          tablespace: ts,
          isOrphan: true,
          parentRefCount: 0,
          symbolSize: 30
        })
      }
    })

    // 7. 构建边（合并同表对的多条关系，字段用；拼接）
    const edgeMap = {}
    approvedRelations.forEach(r => {
      const key = `${r.parentTable}->${r.childTable}`
      if (!edgeMap[key]) {
        edgeMap[key] = {
          source: r.parentTable,
          target: r.childTable,
          parentColumns: [],
          childColumns: [],
          parentTablespace: r.parentTablespace || '默认表空间',
          childTablespace: r.childTablespace || '默认表空间',
          crossSpace: r.parentTablespace !== r.childTablespace,
          count: 0,
          isVerified: r.confidence >= 0.8 ? 1 : 0,
          confidence: r.confidence != null ? r.confidence : 0.5,
          lastSampled: '',
          matchRate: null
        }
      } else {
        if (!edgeMap[key].isVerified && r.confidence >= 0.8) {
          edgeMap[key].isVerified = 1
        }
        if (r.confidence != null && (edgeMap[key].confidence == null || r.confidence > edgeMap[key].confidence)) {
          edgeMap[key].confidence = r.confidence
        }
      }
      if (!edgeMap[key].parentColumns.includes(r.parentColumn)) {
        edgeMap[key].parentColumns.push(r.parentColumn)
      }
      if (!edgeMap[key].childColumns.includes(r.childColumn)) {
        edgeMap[key].childColumns.push(r.childColumn)
      }
      edgeMap[key].count++
    })

    const edges = Object.values(edgeMap).map(e => {
      const isVerified = e.isVerified === 1
      const conf = e.confidence != null ? e.confidence : 0.5
      let lineColor, lineWidth, lineType
      if (isVerified) {
        lineType = 'solid'
        lineWidth = 2
        if (conf >= 0.8) lineColor = '#52c41a'
        else if (conf >= 0.5) lineColor = '#faad14'
        else lineColor = '#ff4d4f'
      } else {
        lineType = 'dashed'
        lineWidth = 1
        lineColor = '#bfbfbf'
      }
      const epts = e.parentTablespace || '默认表空间'
      const ects = e.childTablespace || '默认表空间'
      return {
        source: e.source,
        target: e.target,
        parentColumn: e.parentColumns.join('；'),
        childColumn: e.childColumns.join('；'),
        parentTablespace: epts,
        childTablespace: ects,
        crossSpace: epts !== ects,
        verified: isVerified,
        confidence: conf,
        lastSampled: e.lastSampled || '',
        matchRate: e.matchRate,
        lineStyle: {
          type: lineType,
          width: lineWidth,
          color: lineColor,
          curveness: epts !== ects ? 0.3 : 0.1
        }
      }
    })

    // 8. 设置本地数据
    vm.localNodes = nodes
    vm.localEdges = edges
    vm.localCategories = categories
    vm.localRawNodes = [...nodes]
    vm.localRawEdges = [...edges]
    if (!vm.localSelectedCategories || vm.localSelectedCategories.length === 0) {
      vm.localSelectedCategories = [...sortedSpaces]
    }
    vm.localDataLoaded = true
    vm.localLoading = false

    // 9. 拦截 API 方法，防止 mock 数据被空 API 响应覆盖
    vm.loadAllData = function() {
      // 数据已由 mock 预加载，跳过 API 调用
      // activated() 会将 localDataLoaded 重置为 false，此处需恢复
      vm.localDataLoaded = true
      vm.localLoading = false
      if (!vm.localGraphOption || Object.keys(vm.localGraphOption).length === 0) {
        vm.updateGraphOption()
        vm.localOptionVersion++
      }
      return Promise.resolve()
    }
    vm.loadGraphData = function() {
      // 数据已由 mock 预加载，跳过 API 调用
      return Promise.resolve()
    }
    vm.fetchEnhancedRelations = function() {
      return Promise.resolve(approvedRelations)
    }

    // 10. 构建 graphOption 并触发图表渲染
    // 必须在 nextTick 中执行，确保 nodes/edges 已被 Vue 响应式追踪
    vm.$nextTick(() => {
      vm.updateGraphOption()
      vm.localOptionVersion++
    })
  },
  'LineageAnalysisView': (vm) => {
    // ============================================================
    // 血缘影响分析 - 与"数据流向地图"和"关联配置"同源
    // 数据来源：
    //   - 表空间/表列表：mock.sourceSchemaTableTree（与 SchemaBrowser 共享）
    //   - 关系数据：mock.sourceRelations 中 status=APPROVED 的记录（与关联配置同源）
    //   - 血缘算法：lineageService.js 在 mock 模式下自行派生，无需在此覆盖
    //
    // 注意：不覆盖 vm.fetchLineage / fetchPaths / fetchStats，
    //       这些方法内部调用 lineageService，lineageService 在 mock 模式下
    //       会从 sourceRelations 派生数据并返回，视图组件的原有逻辑
    //       （buildLineageTreeFromNodes 等）能正常工作。
    // ============================================================

    // 1. 从 schemaTableTree 构建全量表列表（与 SchemaBrowser 同源）
    const allTables = []
    mock.sourceSchemaTableTree.forEach(ts => {
      (ts.children || []).forEach(t => {
        allTables.push({ tableName: t.tableName, tablespace: t.tablespace || ts.key })
      })
    })

    // 2. 构建表空间→表列表映射（用于表空间→表二级联动筛选）
    const tablesForSpace = {}
    mock.sourceSchemaTableTree.forEach(ts => {
      tablesForSpace[ts.key] = (ts.children || []).map(t => ({
        tableName: t.tableName,
        tablespace: t.tablespace || ts.key
      }))
    })

    // 3. 注入表空间列表和表列表到视图（用于筛选下拉框）
    vm.localTablespaces = [...mock.sourceSchemaTablespaces]
    vm.localTablesForSpace = tablesForSpace
    vm.localAllTablesCache = allTables

    // 4. 拦截 onSearchTable，返回与 SchemaBrowser 同源的数据
    //    支持按表空间过滤后的表列表搜索
    vm.onSearchTable = function(value) {
      if (!value || value.length < 2) {
        vm.localSearchResults = []
        return
      }
      vm.localSearching = true
      try {
        // 如果选了表空间，只在该表空间内搜索；否则在全量表中搜索
        const pool = vm.localStartTablespace
          ? (tablesForSpace[vm.localStartTablespace] || [])
          : allTables
        const kw = value.toLowerCase()
        vm.localSearchResults = pool
          .filter(t => t.tableName && t.tableName.toLowerCase().includes(kw))
          .slice(0, 50)
      } finally {
        vm.localSearching = false
      }
    }

    vm.loading = false

    // V5.3 P0 优化：首次进入自动选择第一个表空间 + 该空间下第一张表，
    // 并立即执行一次分析，让 localDataLoaded=true 内容区可见，避免"空白页"观感
    const defaultTs = (mock.sourceSchemaTablespaces || [])[0] || ''
    const firstTsChildren = defaultTs
      ? (tablesForSpace[defaultTs] || [])
      : []
    const defaultTable = firstTsChildren[0] ? firstTsChildren[0].tableName : ''
    if (defaultTs) vm.localStartTablespace = defaultTs
    if (defaultTable) {
      vm.localStartTable = defaultTable
      // 延迟到下一个 tick 再执行分析，确保 UI 状态绑定完成后派生
      vm.$nextTick(() => {
        if (typeof vm.runAnalysisAndSync === 'function') {
          vm.runAnalysisAndSync()
        } else {
          // 兜底：如果方法尚不可用（组件生命周期顺序问题），通过设置标志位
          // 让组件 mounted 后自行根据 localStartTable 再次尝试（已在其 mounted 中实现）
          if (vm.pageParams) {
            vm.pageParams.__autoRun = true
          }
        }
      })
    }
  },
  'BusinessDomainView': (vm) => {
    vm.treeData = mock.sourceBusinessDomains.map(d => ({
      ...d, key: `domain-${d.id}`, scopedSlots: { title: 'title' },
      children: (d.children || []).map(c => ({ ...c, key: `domain-${c.id}`, isLeaf: true }))
    }))
    vm.loading = false
    // 注入全量表列表（用于绑定选择）：与真实链路同结构（key/tableName/tablespace/meta）
    var toBindRow = function(t) {
      var ts = t.tablespace || 'DEFAULT'
      return {
        key: 'TB::' + ts + '::' + t.tableName,
        tableName: t.tableName,
        tablespace: ts,
        tableCnName: t.tableCnName || t.tableAlias || '',
        domainId: t.domainId,
        domainName: t.domainName || '',
        meta: { ...t }
      }
    }
    vm.allTables = mock.sourceTables.map(toBindRow)
    // 覆盖 loadDomainTables：从 sourceTables 按 domainId 过滤
    var origLoadDomainTables = vm.loadDomainTables
    vm.loadDomainTables = function(domainId) {
      vm.tablesLoading = true
      vm.tableSearchKeyword = ''
      setTimeout(function() {
        var did = typeof domainId === 'string' && domainId.indexOf('domain-') === 0
          ? parseInt(domainId.replace('domain-', ''), 10)
          : domainId
        vm.domainTables = mock.sourceTables.filter(function(t) { return t.domainId === did })
        vm.tablesLoading = false
      }, 50)
    }
    // 覆盖 showBindTableModal：直接使用 sourceTables
    var origShowBind = vm.showBindTableModal
    vm.showBindTableModal = function() {
      vm.bindTableSearchKeyword = ''
      vm.bindCheckedKeys = []
      vm.bindExpandedKeys = []
      vm.bindTableModalVisible = true
      vm.allTables = mock.sourceTables.map(toBindRow)
    }
  },
  'ChangeFeedView': (vm) => {
    // ===== Wave 4 同源化：已从 sourceNotifications（type=CHANGE）派生，标记完成 =====
    vm.notificationList = [...mock.derivedChangeNotificationsList]
    vm.pagination.total = mock.derivedChangeNotificationsList.length
    vm.unreadCount = mock.derivedChangeNotificationsList.filter(n => n.readStatus === false).length
    vm.loading = false
  },
  'MessageCenterView': (vm) => {
    var typeMap = { CHANGE: 'STRUCTURE_CHANGE', QUALITY_ALERT: 'QUALITY_ISSUE', PERMISSION: 'SYSTEM_NOTICE', API: 'SYSTEM_NOTICE' }
    vm.messageList = mock.sourceNotifications.map(function(n) {
      return { ...n, isRead: n.readStatus, type: typeMap[n.type] || n.type }
    })
    vm.pagination.total = mock.sourceNotifications.length
    vm.messageTypes = [
      { key: 'all', name: '全部消息', icon: 'inbox', unread: mock.derivedUnreadCount },
      { key: 'STRUCTURE_CHANGE', name: '结构变更', icon: 'swap', unread: mock.sourceNotifications.filter(m => m.type === 'CHANGE' && !m.readStatus).length },
      { key: 'QUALITY_ISSUE', name: '质量预警', icon: 'warning', unread: mock.sourceNotifications.filter(m => m.type === 'QUALITY_ALERT' && !m.readStatus).length },
      { key: 'SYSTEM_NOTICE', name: '权限通知', icon: 'key', unread: mock.sourceNotifications.filter(m => (m.type === 'PERMISSION' || m.type === 'API') && !m.readStatus).length }
    ]
    vm.loading = false
  },
  'ServiceMonitorView': (vm) => {
    // ===== Wave 4 同源化：从 sourceApiDefinitions 派生服务监控数据 =====
    var apis = mock.sourceApiDefinitions || []
    // 统计卡片：从 APIs 数据派生
    var publishedApis = apis.filter(function(a) { return a.status === 'PUBLISHED' })
    var pendingApis = apis.filter(function(a) { return a.status === 'PENDING' })
    var totalCalls = apis.reduce(function(s, a) { return s + (a.totalCalls || 0) }, 0)
    vm.stats = {
      totalApis: apis.length,
      activeApis: publishedApis.length,
      pendingApis: pendingApis.length,
      totalCalls: totalCalls,
      avgSuccessRate: 99.2,
      avgLatency: 45,
      errorCount: 12
    }
    // API 列表：从 sourceApiDefinitions 构造监控数据
    vm.apiList = apis.map(function(a) {
      return {
        id: a.id,
        apiName: a.apiName,
        apiPath: a.apiPath,
        method: a.method || 'GET',
        status: a.status,
        online: a.status === 'PUBLISHED',
        todayCalls: a.totalCalls ? Math.floor(a.totalCalls * 0.05) : 0,
        totalCalls: a.totalCalls || 0,
        successRate: a.status === 'PUBLISHED' ? 99.5 : 0,
        avgLatency: a.status === 'PUBLISHED' ? 35 + (a.id * 5) : 0,
        healthScore: a.status === 'PUBLISHED' ? 92 : (a.status === 'DEPRECATED' ? 40 : 0),
        lastCallTime: a.lastCallTime
      }
    })
    vm.apiPagination.total = apis.length
    vm.loading = false
    // 触发 ECharts 图表初始化
    if (vm.$nextTick) {
      vm.$nextTick(function () {
        setTimeout(function () {
          if (typeof vm.initQpsChart === 'function') {
            vm.initQpsChart()
          }
        }, 200)
      })
    }
  },
  'UsageStatsView': (vm) => {
    // ===== Wave 4 同源化：从 sourceApiDefinitions 派生使用统计 =====
    var apis = mock.sourceApiDefinitions || []
    var usage = mock.sourceUsageStats || {}
    vm.stats = {
      totalCalls: apis.reduce(function(s, a) { return s + (a.totalCalls || 0) }, 0),
      todayCalls: apis.reduce(function(s, a) { return s + (a.totalCalls ? Math.floor(a.totalCalls * 0.02) : 0) }, 0),
      avgLatency: 45,
      successRate: 99.2,
      activeUsers: apis.length * 3,
      totalApis: apis.length,
      monthlyCalls: (usage.stats && usage.stats.monthlyCalls) || 385000,
      dailyAvg: (usage.stats && usage.stats.dailyAvg) || 12400,
      remainingQuota: (usage.stats && usage.stats.remainingQuota) || 615000,
      totalQuota: (usage.stats && usage.stats.totalQuota) || 1000000,
      usedQuota: (usage.stats && usage.stats.usedQuota) || 385000,
      failedCount: (usage.stats && usage.stats.failedCount) || 3080,
      timeoutCount: (usage.stats && usage.stats.timeoutCount) || 120
    }
    // 调用记录：从 apis 构造
    vm.callRecords = (usage.callRecords || []).length
      ? usage.callRecords.map(function(a, idx) {
          return {
            id: idx + 1,
            apiName: a.apiName || ('API_' + (101 + idx)),
            apiPath: a.apiPath,
            caller: a.userName || 'user_' + (101 + idx),
            callTime: a.callTime || (new Date().getTime() - idx * 3600000),
            method: a.method || 'GET',
            latency: a.latency || (30 + idx * 5),
            statusCode: a.status || 200,
            clientIp: '10.0.0.' + (101 + idx)
          }
        })
      : apis.map(function(a, idx) {
          return {
            id: idx + 1,
            apiName: a.apiName,
            apiPath: a.apiPath,
            caller: 'user_' + (101 + idx),
            callTime: a.lastCallTime || (new Date().getTime() - idx * 3600000),
            method: 'GET',
            latency: 30 + idx * 5,
            statusCode: 200,
            clientIp: '10.0.0.' + (101 + idx)
          }
        })
    // V5.3: 调用趋势数据
    vm.trendData = (usage.trend || []).map(function(t) { return { ...t } })
    vm.pagination.total = Math.max(vm.callRecords.length, apis.length)
    vm.loading = false
  },
  'ProfileMetricView': (vm) => {
    // ===== Wave 4 同源化：画像指标为独立的度量定义，与后端 PROFILE_METRIC 表结构一致 =====
    vm.tableData = [...mock.profileMetrics]
    vm.pagination.total = mock.profileMetrics.length
    vm.loading = false
  },
  'ChangeLogView': (vm) => {
    // ===== Wave 4 同源化：从 sourceChangeLogs 派生，字段映射到组件期望格式 =====
    var statusMap = { PENDING: 0, CONFIRMED: 1, REJECTED: 2 }
    var allLogs = mock.sourceChangeLogs || []
    vm.changes = allLogs.map(function(c, idx) {
      var oldVal = '', newVal = ''
      if (c.changeType === 'ADD_COLUMN') { newVal = c.detail || '' }
      else if (c.changeType === 'DROP_COLUMN') { oldVal = c.detail || '' }
      else if (c.changeType === 'MODIFY_COLUMN') {
        var parts = (c.detail || '').split('从')
        if (parts.length === 2) { oldVal = parts[1].split('调整为')[0] || ''; newVal = parts[1].split('调整为')[1] || '' }
        else { newVal = c.detail || '' }
      } else { newVal = c.detail || '' }
      var impactInfo = null
      if (c.changeType === 'MODIFY_COLUMN' || c.changeType === 'DROP_COLUMN') {
        impactInfo = JSON.stringify({
          impactLevel: idx % 3 === 0 ? 'HIGH' : (idx % 3 === 1 ? 'MEDIUM' : 'LOW'),
          affectedTableCount: Math.floor(Math.random() * 5) + 1,
          crossTablespaceCount: Math.floor(Math.random() * 2),
          maxDepth: Math.floor(Math.random() * 3) + 1,
          hasCycle: false,
          suggestion: '建议评估下游依赖表的兼容性影响',
          affectedTables: [
            { tableName: 'FLIGHT_DATA_DAILY', tablespace: 'FLIGHT_DATA', depth: 1 },
            { tableName: 'FLIGHT_SUMMARY', tablespace: 'FLIGHT_DATA', depth: 2 }
          ]
        })
      }
      return {
        id: c.id,
        tableName: c.tableName,
        tablespace: c.tablespace,
        changeType: c.changeType,
        columnName: c.columnName,
        oldValue: oldVal,
        newValue: newVal,
        isConfirmed: statusMap[c.status] !== undefined ? statusMap[c.status] : 0,
        remark: c.status === 'REJECTED' ? '未经审批擅自修改字段' : '',
        changeTime: c.changeTime,
        impactInfo: impactInfo
      }
    })
    vm.pageNum = 1
    vm.pageSize = 20
    vm.total = vm.changes.length
    // 表空间列表
    var tsSet = new Set()
    allLogs.forEach(function(c) { if (c.tablespace) tsSet.add(c.tablespace) })
    vm.tablespaces = Array.from(tsSet).sort()
    // 变更监控规则面板
    setTimeout(() => {
      try {
        const layout = findSubPageLayout(vm)
        if (layout && layout.$children) {
          layout.$children.forEach(child => {
            if (child.ruleList !== undefined && child.tablespaceList !== undefined) {
              child.ruleList = [...mock.sourceChangeMonitorRules]
              child.tablespaceList = [...mock.sourceSchemaTablespaces]
              child.loading = false
            }
          })
        }
      } catch (e) { console.warn('[Mock] ChangeLogView 子组件数据注入失败:', e) }
    }, 100)
  },

  // ===== AI建表 =====
  'AITableView': (vm) => {
    // ===== Wave 4 同源化：表空间数据已从 schemaTablespaces 派生，AI建表历史为独立缓存 =====
    setTimeout(function() {
      try {
        const layout = findSubPageLayout(vm)
        if (layout && layout.$children) {
          layout.$children.forEach(child => {
            if (child.tablespaces !== undefined && child.tableHistory !== undefined) {
              child.tablespaces = [...mock.sourceSchemaTablespaces]
              child.tableHistory = [...mock.sourceAiTableHistory]
              child.aiServiceAvailable = false
            }
          })
        }
      } catch (e) { console.warn('[Mock] AITableView 子组件数据注入失败:', e) }
    }, 100)
  },

  // ===== 分类分级管理 =====
  'ClassificationAuditLogView': (vm) => {
    // ===== Wave 4 同源化：从 classificationAuditLogs 派生审计日志 =====
    var logs = mock.sourceClassificationAuditLogs || []
    vm.allData = logs.map(function(l) {
      return {
        id: l.id,
        createTime: l.createTime || '',
        operationType: l.operationType || '',
        tableName: l.tableName || '',
        columnName: l.columnName || '',
        oldGrade: l.oldGrade || null,
        oldGradeName: l.oldGradeName || null,
        newGrade: l.newGrade || '',
        newGradeName: l.newGradeName || '',
        changeReason: l.changeReason || '',
        operator: l.operator || ''
      }
    })
    vm.pageNum = 1
    vm.loading = false
  },
  'ClassificationScanManage': (vm) => {
    // ===== Wave 4 同源化：从 sourceClassificationResults 派生扫描任务和结果 =====
    var results = mock.sourceClassificationResults || []
    // 扫描任务列表：从 results 按 taskId 去重构造
    var taskMap = {}
    results.forEach(function(r) {
      if (!taskMap[r.taskId]) { taskMap[r.taskId] = { id: r.taskId, taskName: '分类分级扫描 #' + r.taskId, scanTime: r.scanTime, tablesScanned: 0, columnsScanned: 0, status: 'COMPLETED' } }
      taskMap[r.taskId].tablesScanned++
      taskMap[r.taskId].columnsScanned++
    })
    vm.taskList = Object.values(taskMap)
    // 待确认结果：从 results 筛选 PENDING 记录
    vm.resultList = results.filter(function(r) { return r.confirmStatus === 'PENDING' }).map(function(r) { return Object.assign({}, r) })
    vm.taskLoading = false
    vm.resultLoading = false
    if (vm.taskList.length) vm.selectedTaskId = vm.taskList[0].id
  },
  'ClassificationGradeManage': (vm) => {
    vm.tableData = [...mock.sourceClassificationGrades]
    vm.loading = false
  },
  'ClassificationRuleManage': (vm) => {
    vm.tableData = [...mock.sourceClassificationRules]
    vm.loading = false
  },

  // ===== 预警 & 系统 =====
  'AlertRuleConfigView': (vm) => {
    vm.allRules = mock.sourceAlertRules.map(r => ({ ...r }))
    vm.dataSource = vm.allRules
    vm.pageNum = 1
    vm.loading = false
  },
  'SystemSettingsView': (vm) => {
    // ===== Wave 4 同源化：调度任务/权重/配置为系统配置数据，入口列表从 sourceBusinessDomains 派生 =====
    vm.schedules = [...mock.sourceSchedules]
    vm.weightConfigs = [...mock.sourceGovernanceWeights]
    vm.globalConfigs = [...mock.sourceGlobalConfigs]
    vm.adminEntries = [...mock.sourceAdminEntries]
    vm.bizEntries = [...mock.sourceBizEntries]
  },
  // ===== 报告 & 分析 =====
  'AuditReportView': (vm) => {
    // ===== Wave 4 同源化：从 sourceChangeLogs + sourceRelations + sourceSchemaIssues + schemaTableTree 派生 =====
    var changeLogs = mock.sourceChangeLogs || []
    var relations = mock.sourceRelations || []
    var schemaIssues = mock.sourceSchemaIssues || []
    var schemaTree = mock.sourceSchemaTableTree || []

    // 表/表空间统计
    var allTableNames = []
    var tablespaceSet = new Set()
    schemaTree.forEach(function(ts) {
      tablespaceSet.add(ts.key)
      ;(ts.children || []).forEach(function(t) { allTableNames.push(t.tableName) })
    })

    // 中间状态：区分结构变更 + Schema 问题
    var confirmedLogs = changeLogs.filter(function(c) { return c.status === 'CONFIRMED' })
    var pendingLogs = changeLogs.filter(function(c) { return c.status === 'PENDING' })
    var openIssues = schemaIssues.filter(function(i) { return i.status === 'OPEN' })
    var fixedIssues = schemaIssues.filter(function(i) { return i.status === 'FIXED' })
    var approvedRelations = relations.filter(function(r) { return r.status === 'APPROVED' })

    // 新增/断联关系数（从 sourceRelationsAuditLog 派生）
    var auditLogs = mock.sourceRelationsAuditLog || []
    var recent30d = Date.now() - 30 * 86400000

    vm.report = {
      changeCount: changeLogs.length,
      confirmedCount: confirmedLogs.length,
      pendingCount: pendingLogs.length,
      openIssues: openIssues.length,
      fixedIssues: fixedIssues.length,
      totalRelations: relations.length,
      approvedCount: approvedRelations.length,
      totalTables: allTableNames.length,
      totalTablespaces: tablespaceSet.size,
      newRelations: auditLogs.filter(function(l) { return l.action === 'add' && new Date(l.operateTime).getTime() >= recent30d }).length,
      brokenRelations: auditLogs.filter(function(l) { return l.action === 'delete' && new Date(l.operateTime).getTime() >= recent30d }).length,
      newTables: 0,      // 无 source* 对应，保留占位
      deprecatedTables: 0, // 无 source* 对应，保留占位
      periodLabel: '近30天'
    }
    vm.loading = false
  },
  'ImpactAnalysisView': (vm) => {
    // ===== Wave 4 同源化：从 sourceRelations 派生血缘数据，预填默认表并执行分析 =====
    vm.loading = false
    // 预填一个常见的表名并自动执行分析
    var defaultTable = 'FLIGHT_RECORD'
    if (vm.analyzeImpact && typeof vm.analyzeImpact === 'function') {
      vm.targetTable = defaultTable
      setTimeout(function() {
        vm.analyzeImpact()
      }, 200)
    }
  },
  'TableGrowthView': (vm) => {
    // ===== Wave 4 同源化：从 sourceChangeLogs + schemaTableTree 派生 =====
    vm.__useMock = true
    var changeLogs = mock.sourceChangeLogs || []
    var schemaTree = mock.sourceSchemaTableTree || []

    // 表空间-表树（与 SchemaBrowser 同源）
    vm.originalTableTree = JSON.parse(JSON.stringify(schemaTree))
    vm.expandedKeys = vm.originalTableTree.map(function(t) { return t.key })

    // 高增长表列表：从 sourceChangeLogs 按表名统计变更次数，模拟增长数据
    var tableChangeCount = {}
    changeLogs.forEach(function(c) {
      tableChangeCount[c.tableName] = (tableChangeCount[c.tableName] || 0) + 1
    })
    // 按变更次数排序，取 TOP 10 作为高增长表候选
    var sortedTables = Object.keys(tableChangeCount).sort(function(a, b) { return tableChangeCount[b] - tableChangeCount[a] })
    var allTableNames = []
    schemaTree.forEach(function(ts) {
      (ts.children || []).forEach(function(t) { allTableNames.push({ tableName: t.tableName, tablespace: ts.key }) })
    })
    // 高增长列表：从变更最多的表派生，补充模拟行数和增长率
    var seedGrowth = {
      'FLIGHT_RECORD': { growthRate: 4.3, baseRows: 1200000 },
      'ENGINE_TELEMETRY': { growthRate: 19.0, baseRows: 50000000 },
      'QUALITY_INSPECTION': { growthRate: 36.4, baseRows: 300000 },
      'FLIGHT_ROUTE': { growthRate: 3.2, baseRows: 80000 },
      'MAINTENANCE_LOG': { growthRate: 8.1, baseRows: 500000 },
      'COST_CENTER': { growthRate: 2.5, baseRows: 30000 },
      'PART_INVENTORY': { growthRate: 5.7, baseRows: 350000 },
      'ENGINE_OVERHAUL': { growthRate: 12.3, baseRows: 120000 },
      'PILOT_TRAINING': { growthRate: 6.8, baseRows: 45000 },
      'STAFF_CERTIFICATION': { growthRate: 1.9, baseRows: 15000 }
    }
    // V5.3 P0：按表名伪随机分配数仓分层（ODS/DWD/DWS/ADS）和质量门禁状态
    var layerMap = {}
    var layerTables = { ODS: [], DWD: [], DWS: [], ADS: [] }
    allTableNames.forEach(function(t, idx) {
      var layer
      if (idx % 4 === 0) layer = 'ODS'
      else if (idx % 4 === 1) layer = 'DWD'
      else if (idx % 4 === 2) layer = 'DWS'
      else layer = 'ADS'
      layerMap[t.tableName] = layer
      layerTables[layer].push(t.tableName)
    })

    vm.highList = sortedTables.slice(0, 10).map(function(tn, idx) {
      var tableInfo = allTableNames.find(function(t) { return t.tableName === tn }) || { tableName: tn, tablespace: 'DEFAULT' }
      var seed = seedGrowth[tn] || { growthRate: (2 + idx * 2), baseRows: 100000 + idx * 50000 }
      var gateStatuses = ['PASS', 'PASS', 'PASS', 'FAIL', 'PASS', 'PASS', 'FAIL', 'PASS', 'PASS', 'PASS']
      return {
        id: idx + 1,
        tableName: tn,
        tablespace: tableInfo.tablespace,
        layerType: layerMap[tn] || 'ODS',
        currentRows: seed.baseRows,
        previousRows: Math.floor(seed.baseRows / (1 + seed.growthRate / 100)),
        growthRate: seed.growthRate,
        gateStatus: gateStatuses[idx]
      }
    })

    // V5.3 P0：分层汇总数据
    vm.layerStats = [
      { key: 'ODS', label: '贴源层', tableCount: layerTables.ODS.length, totalRows: Math.round(layerTables.ODS.length * 12.5), growthRate: 8, gatePassRate: 88 },
      { key: 'DWD', label: '明细层', tableCount: layerTables.DWD.length, totalRows: Math.round(layerTables.DWD.length * 28.3), growthRate: 15, gatePassRate: 82 },
      { key: 'DWS', label: '汇总层', tableCount: layerTables.DWS.length, totalRows: Math.round(layerTables.DWS.length * 8.7), growthRate: 12, gatePassRate: 91 },
      { key: 'ADS', label: '应用层', tableCount: layerTables.ADS.length, totalRows: Math.round(layerTables.ADS.length * 5.2), growthRate: 6, gatePassRate: 95 }
    ]

    // V5.3 P0：分层趋势数据（近30天）
    vm.layerTrend = ['ODS', 'DWD', 'DWS', 'ADS'].map(function(layer) {
      var base = { ODS: 125, DWD: 283, DWS: 87, ADS: 52 }[layer] || 100
      var growth = { ODS: 8, DWD: 15, DWS: 12, ADS: 6 }[layer] || 10
      return {
        layer: layer,
        data: Array.from({ length: 30 }, function(_, i) {
          return {
            date: '07-' + String(8 + i).padStart(2, '0'),
            rows: Math.round(base * 10000 * (1 + (growth / 100) * (i / 30)) + Math.random() * base * 500)
          }
        })
      }
    })

    // 最新快照：从 sourceChangeLogs 最新时间和 schemaTableTree 表数量派生
    var latestTime = changeLogs.length > 0 ? changeLogs.reduce(function(max, c) { return c.changeTime > max ? c.changeTime : max }, changeLogs[0].changeTime) : new Date().toISOString()
    vm.latest = {
      snapshotTime: latestTime,
      tableCount: allTableNames.length
    }

    // 趋势图（选中第一个表空间第一张表时显示）：合成数据（sourceChangeLogs 无行数历史）
    var firstTs = vm.originalTableTree[0]
    var firstTable = firstTs && firstTs.children && firstTs.children[0] ? firstTs.children[0] : null
    if (firstTable) {
      vm.selectedTable = firstTable.tableName
      vm.selectedKeys = [firstTable.key]
      var seedRow = seedGrowth[firstTable.tableName] || { baseRows: 500000 }
      var base = seedRow.baseRows || 500000
      vm.trendList = Array.from({ length: 14 }, function(_, i) {
        return {
          snapshotDate: '2026-07-' + String(13 + i).padStart(2, '0'),
          numRows: Math.floor(base + i * base * 0.015 + Math.random() * base * 0.005)
        }
      })
    }
    vm.loading = false
  },

  // ===== API & 血缘 =====
  'ApiManagementView': (vm) => {
    // ===== Wave 4 同源化：已从 sourceApiDefinitions (derivedApiManagementList) 派生，标记完成 =====
    vm.mockAllList = [...mock.derivedApiManagementList]
    vm.mockStats = { ...mock.derivedApiManagementStats }
    vm.mockDeprecation = mock.derivedApiManagementList.filter(function (a) { return a.status === 'DEPRECATED' })
    if (typeof vm.applyMockFilter === 'function') {
      vm.applyMockFilter()
    } else {
      vm.list = [...mock.derivedApiManagementList]
      vm.total = mock.derivedApiManagementList.length
      vm.stats = vm.mockStats
      vm.deprecationList = vm.mockDeprecation
    }
    vm.loading = false
  },
  'FieldLineageView': (vm) => {
    // 注入表空间/表/字段数据（与 SchemaBrowser 同源）
    const schemaTree = mock.sourceSchemaTableTree || []
    // 表空间列表
    vm.tablespaceList = schemaTree.map(ts => ts.key)
    // 全量表列表（含表空间归属）
    const allTables = []
    schemaTree.forEach(ts => {
      ;(ts.children || []).forEach(table => {
        allTables.push({ tableName: table.tableName, tablespace: ts.key })
      })
    })
    vm.allTables = allTables
    // 全量字段列表（与 SchemaBrowser 同源）
    vm.allColumns = { ...(mock.sourceSchemaColumnsData || {}) }
    vm.loading = false

    // V5.3 P0 优化：默认选中第一个表空间/表/字段，注入血缘链路结果，让内容区可见
    const firstTs = vm.tablespaceList[0] || ''
    const firstTables = allTables.filter(function(t) { return t.tablespace === firstTs })
    const firstTable = firstTables[0] ? firstTables[0].tableName : ''
    const secondTable = firstTables[1] ? firstTables[1].tableName : firstTable
    const allColsForFirst = vm.allColumns[firstTable] || mock.sourceSchemaDefaultColumns || []
    const allColsForSecond = vm.allColumns[secondTable] || mock.sourceSchemaDefaultColumns || []
    const col1 = allColsForFirst[0] ? allColsForFirst[0].columnName : ''
    const col2 = allColsForSecond[1] ? allColsForSecond[1].columnName : (allColsForSecond[0] ? allColsForSecond[0].columnName : '')

    if (firstTs) {
      vm.sourceTablespace = firstTs
      vm.targetTablespace = firstTs
    }
    if (firstTable) {
      vm.sourceTableName = firstTable
      vm.sourceColumnName = col1
    }
    if (secondTable) {
      vm.targetTableName = secondTable
      vm.targetColumnName = col2
    }
    // 注入 3 条示例血缘链路结果
    if (col1 && col2) {
      vm.queried = true
      vm.lineageList = [
        { seq: 1, tablespace: firstTs, tableName: firstTable, columnName: col1, relationType: 'SOURCE', level: 1, businessName: allColsForFirst[0] ? (allColsForFirst[0].comments || allColsForFirst[0].columnName) : col1 },
        { seq: 2, tablespace: firstTs, tableName: firstTable, columnName: col1, relationType: 'TRANSFORM', level: 2, businessName: '聚合统计' },
        { seq: 3, tablespace: firstTs, tableName: secondTable, columnName: col2, relationType: 'TARGET', level: 3, businessName: allColsForSecond[1] ? (allColsForSecond[1].comments || allColsForSecond[1].columnName) : col2 }
      ]
      // 构建结果摘要
      vm.buildResult = { fkParsed: 1, namingInferred: 1, expanded: 1 }
      // 影响预测
      vm.prediction = {
        impactLevel: 'MEDIUM',
        affectedTables: 3,
        affectedFields: 7,
        maxDepth: 3,
        suggestion: '建议先同步修改下游报表字段映射，再执行本字段的类型变更'
      }
      vm.predictionList = [
        { seq: 1, tablespace: firstTs, tableName: secondTable, columnName: col2, affectedType: '直接依赖', impactScore: 95 },
        { seq: 2, tablespace: firstTs, tableName: firstTable + '_RPT', columnName: col2, affectedType: '间接依赖', impactScore: 60 },
        { seq: 3, tablespace: firstTs, tableName: firstTable + '_SUM', columnName: col1, affectedType: '间接依赖', impactScore: 35 }
      ]
    }
  },
  // ===== V5.3：元数据管理 3 个缺失 loader 补齐 =====
  'MetaConfigCenter': (vm) => {
    // 从 schemaTableTree 派生数据来源列表（数据标准、数据质量、采集任务等配置）
    var tableTree = mock.sourceSchemaTableTree || []
    var standards = mock.sourceStandardCatalogs || []
    var rules = mock.sourceQualityRules || []
    var meta = mock.sourceBusinessMeta || []
    var tableTotal = 0
    tableTree.forEach(function(ts) { tableTotal += (ts.children || []).length })
    vm.loading = false

    // 默认 Tab 和统计（让主内容区一进来就有数据观感）
    vm.stats = {
      totalTables: tableTotal,
      standardsCatalogs: standards.length,
      qualityRules: rules.length,
      configuredTables: meta.filter(function(m) { return m.complete === true }).length
    }
    // 默认激活第一个 tab（若组件有 activeTab 字段）
    if (vm.activeTab === undefined || vm.activeTab === '') {
      vm.activeTab = 'standard'
    }
    // 配置列表：标准目录、质量规则
    vm.standardCatalogs = standards.map(function(c) { return Object.assign({}, c) })
    vm.qualityRules = rules.map(function(r) { return Object.assign({}, r) })
  },
  // ===== MetaWorkspaceContainer：注入统计卡片所需数据源（与 SchemaBrowser / DashboardView 同源） =====
  'MetaWorkspaceContainer': (vm) => {
    // loadStats() 计算：表数（schemaTableTree）、字段数（schemaColumnsData）、
    // 标签覆盖率（sourceTables 中含 domainId 的比例）、建模项目数（modelDesignList）
    vm.sourceSchemaTableTree = mock.sourceSchemaTableTree || []
    vm.sourceSchemaColumnsData = mock.sourceSchemaColumnsData || {}
    vm.sourceSchemaDefaultColumns = mock.sourceSchemaDefaultColumns || []
    vm.sourceTables = mock.sourceTables || []
    vm.modelDesignList = mock.modelDesignList || []
    vm.loading = false
  },
  // ===== V5.3：Schema逆向 loader（SchemaReverseView 默认已有查询结果展示） =====
  'SchemaReverseView': (vm) => {
    var tableTree = mock.sourceSchemaTableTree || []
    var firstTs = tableTree[0] ? tableTree[0].key : ''
    var firstTableObj = (tableTree[0] && tableTree[0].children && tableTree[0].children[0]) ? tableTree[0].children[0] : null
    var firstTableName = firstTableObj ? firstTableObj.tableName : 'FLIGHT_RECORD'

    // 默认填入查询上下文
    vm.queryTablespace = firstTs
    vm.queryTableName = firstTableName

    // 默认查询结果：直接展示逆向到的表元信息 + DDL
    var cols = mock.sourceSchemaColumnsData[firstTableName] || mock.sourceSchemaDefaultColumns || []
    var tableColumns = cols.slice(0, 16).map(function(c) {
      var cName = c.columnName
      return {
        columnName: cName,
        dataType: c.dataType || 'VARCHAR2',
        dataLength: c.dataLength || (/\bVARCHAR\b/i.test(c.dataType || '') ? 255 : null),
        nullable: c.nullable !== false ? 1 : 0,
        dataDefault: /^id$/i.test(cName) ? null : (c.dataDefault || null),
        comments: c.comments || c.columnName
      }
    })
    // 构造主键约束和普通索引
    var pkCol = tableColumns.find(function(c) { return /^id$/i.test(c.columnName) })
    var ukCol = tableColumns[3] || null
    vm.tableData = {
      tableName: firstTableName,
      tablespace: firstTs,
      numRows: 123456,
      lastAnalyzed: new Date().toISOString().substring(0, 10),
      columns: tableColumns,
      constraints: [
        pkCol ? { constraintName: 'PK_' + firstTableName, constraintType: 'P', columnName: pkCol.columnName, status: 'ENABLED' } : null,
        ukCol ? { constraintName: 'UK_' + firstTableName + '_CODE', constraintType: 'U', columnName: ukCol.columnName, status: 'ENABLED' } : null
      ].filter(Boolean),
      indexes: [
        pkCol ? { indexName: 'PK_' + firstTableName, indexType: 'UNIQUE', columnName: pkCol.columnName, unique: true } : null,
        ukCol ? { indexName: 'IDX_' + firstTableName + '_UK', indexType: 'UNIQUE', columnName: ukCol.columnName, unique: true } : null,
        tableColumns[2] ? { indexName: 'IDX_' + firstTableName + '_CRT', indexType: 'NORMAL', columnName: tableColumns[2].columnName, unique: false } : null
      ].filter(Boolean)
    }
    // 同时生成默认 DDL 预览
    var td = vm.tableData
    var ddl = 'CREATE TABLE ' + td.tableName + ' (\n'
    var colDefs = td.columns.map(function(col) {
      var def = '    ' + col.columnName + ' ' + col.dataType
      if (col.dataLength && col.dataLength > 0) def += '(' + col.dataLength + ')'
      if (col.nullable === 0 || col.nullable === false) def += ' NOT NULL'
      if (col.dataDefault) def += ' DEFAULT ' + col.dataDefault
      return def
    })
    ddl += colDefs.join(',\n')
    if (pkCol) ddl += ',\n    CONSTRAINT PK_' + td.tableName + ' PRIMARY KEY (' + pkCol.columnName + ')'
    ddl += '\n)'
    td.columns.filter(function(c) { return c.comments }).forEach(function(c) {
      ddl += '\n/\nCOMMENT ON COLUMN ' + td.tableName + '.' + c.columnName + " IS '" + (c.comments || '').replace(/'/g, "''") + "'"
    })
    vm.ddlOutput = ddl
  },
  'ModelDesignerView': (vm) => {
    // 从 sourceBusinessMeta + schemaTableTree 派生实体模型列表（ER 图建模预览用）
    var meta = mock.sourceBusinessMeta || []
    vm.entityList = meta.map(function(m, idx) {
      return {
        id: m.id,
        entityName: m.tableName,
        entityCnName: m.businessName || m.tableName,
        domainId: m.domainId || '',
        owner: m.ownerDept || '',
        status: idx % 5 === 0 ? 'DESIGNING' : 'PUBLISHED',
        layerType: m.layerType || 'DWD',
        createTime: new Date().getTime() - idx * 86400000,
        updateTime: new Date().getTime() - idx * 3600000,
        columnCount: (mock.sourceSchemaColumnsData && mock.sourceSchemaColumnsData[m.tableName])
          ? mock.sourceSchemaColumnsData[m.tableName].length
          : 8,
        tags: m.tags || []
      }
    })
    vm.stats = {
      totalEntities: vm.entityList.length,
      publishedEntities: vm.entityList.filter(function(e) { return e.status === 'PUBLISHED' }).length,
      domains: new Set(vm.entityList.map(function(e) { return e.domainId }).filter(Boolean)).size
    }
    vm.pagination = vm.pagination || { current: 1, pageSize: 10, total: vm.entityList.length }
    vm.pagination.total = vm.entityList.length
    vm.loading = false
    // 默认选中第一个实体，让右侧 ER 预览区有内容
    var firstEntity = vm.entityList[0] || null
    if (firstEntity) {
      vm.selectedEntity = Object.assign({}, firstEntity)
      // 默认实体属性（列）
      var cols = mock.sourceSchemaColumnsData[firstEntity.entityName] || mock.sourceSchemaDefaultColumns || []
      vm.selectedEntityColumns = cols.slice(0, 12).map(function(c) {
        return {
          columnName: c.columnName,
          dataType: c.dataType,
          comments: c.comments || c.columnName,
          isPk: /^id$/i.test(c.columnName) || /_id$/.test(c.columnName)
        }
      })
    }
  },
  'DdlGeneratorPanel': (vm) => {
    // DDL 生成面板：从 schemaTableTree + schemaColumnsData 派生目标表和列
    var tableTree = mock.sourceSchemaTableTree || []
    var tablesForSpace = {}
    tableTree.forEach(function(ts) {
      tablesForSpace[ts.key] = (ts.children || []).map(function(t) { return { tableName: t.tableName, tablespace: ts.key } })
    })
    vm.tablespaceList = Object.keys(tablesForSpace)
    vm.tablesForSpace = tablesForSpace
    vm.loading = false

    // 默认选中第一个表空间和第一张表
    var firstTs = vm.tablespaceList[0] || ''
    var firstTables = firstTs ? (tablesForSpace[firstTs] || []) : []
    var firstTable = firstTables[0] ? firstTables[0].tableName : ''
    if (firstTs) vm.selectedTablespace = firstTs
    if (firstTable) {
      vm.selectedTable = firstTable
      // 默认列信息
      var cols = mock.sourceSchemaColumnsData[firstTable] || mock.sourceSchemaDefaultColumns || []
      vm.columnList = cols.slice(0, 16).map(function(c) {
        return {
          columnName: c.columnName,
          dataType: c.dataType,
          dataLength: c.dataLength || (/\bVARCHAR\b/i.test(c.dataType) ? 255 : null),
          dataScale: c.dataScale || (/\b(NUMBER|DECIMAL)\b/i.test(c.dataType) ? 2 : null),
          nullable: !(/^id$/i.test(c.columnName)),
          isPk: /^id$/i.test(c.columnName),
          comments: c.comments || c.columnName
        }
      })
      // 生成默认 DDL（与组件 DDL 语法一致）
      var colDdl = vm.columnList.map(function(col) {
        var type = col.dataType + (col.dataLength ? '(' + col.dataLength + (col.dataScale ? ',' + col.dataScale : '') + ')' : '')
        var notNull = col.nullable ? '' : ' NOT NULL'
        var pk = col.isPk ? ' PRIMARY KEY' : ''
        return '  ' + col.columnName + ' ' + type + notNull + pk + '  -- ' + (col.comments || '')
      }).join(',\n')
      vm.generatedDdl = '-- 自动生成 DDL：' + firstTable + '\nCREATE TABLE ' + firstTs + '.' + firstTable + ' (\n' + colDdl + '\n)\nTABLESPACE ' + firstTs + ';\n\nCOMMENT ON TABLE ' + firstTs + '.' + firstTable + " IS '" + (firstTable) + "';"
      // 默认选中 Hive 方言（让 UI 上有默认选项选中效果）
      vm.targetDialect = vm.targetDialect || 'HIVE'
    }
  },
  'ApiKeyManageView': (vm) => {
    // ===== Wave 4 同源化：从 sourceApiDefinitions 派生 API Key 数据 =====
    var apis = mock.sourceApiDefinitions || []
    vm.keys = apis.slice(0, 3).map(function(a, idx) {
      return {
        id: idx + 1, apiId: a.id, apiName: a.apiName, apiPath: a.apiPath,
        maskedKey: 'ak-' + (a.id * 1000 + idx * 10).toString(16).substring(0, 6) + '****' + (a.id * 100 + idx).toString(16).substring(0, 4),
        status: a.status === 'PUBLISHED' ? 'ACTIVE' : (a.status === 'DEPRECATED' ? 'REVOKED' : 'INACTIVE'),
        createTime: a.createTime, callCount: a.totalCalls || 0, rateLimit: 100 + a.id * 50
      }
    })
    vm.loading = false
  },
  'ApiDetailView': (vm) => {
    // ===== Wave 4 同源化：从 sourceApiDefinitions 派生 API 详情 =====
    var apis = mock.sourceApiDefinitions || []
    var firstApi = apis[0] || {}
    vm.detail = {
      apiId: firstApi.id, apiName: firstApi.apiName, apiPath: firstApi.apiPath,
      apiMode: firstApi.method || 'GET',
      method: firstApi.method || 'GET', status: firstApi.status,
      tableName: firstApi.category || '',
      description: firstApi.description || '', category: firstApi.category || '',
      totalCalls: firstApi.totalCalls || 0,
      createTime: firstApi.createTime, publishTime: firstApi.createTime, updateTime: firstApi.createTime,
      requestParams: [{ paramName: 'pageNum', paramType: 'Integer', required: false, description: '页码' }, { paramName: 'pageSize', paramType: 'Integer', required: false, description: '每页条数' }],
      queryParams: [{ paramName: 'pageNum', paramType: 'Integer', required: false, description: '页码' }, { paramName: 'pageSize', paramType: 'Integer', required: false, description: '每页条数' }],
      responseExample: '{"code": 200, "data": {"records": [...], "total": 100}}',
      snippets: {
        curl: 'curl -X ' + (firstApi.method || 'GET') + ' "https://api.example.com' + (firstApi.apiPath || '') + '?pageNum=1&pageSize=10" -H "Authorization: Bearer {您的API_KEY}"',
        python: 'import requests\nresp = requests.' + ((firstApi.method || 'GET').toLowerCase() === 'get' ? 'get' : 'post') + '("https://api.example.com' + (firstApi.apiPath || '') + '", params={"pageNum": 1, "pageSize": 10}, headers={"Authorization": "Bearer {您的API_KEY}"})\nprint(resp.json())'
      }
    }
    vm.loading = false
  },
  'ApiDocView': (vm) => {
    // ===== Wave 4 同源化：从 sourceApiDefinitions 派生 API 文档 =====
    var apis = mock.sourceApiDefinitions || []
    var firstApi = apis[0] || {}
    vm.detail = {
      apiId: firstApi.id, apiName: firstApi.apiName, apiPath: firstApi.apiPath,
      method: firstApi.method || 'GET', status: firstApi.status,
      description: firstApi.description || '', category: firstApi.category || '',
      totalCalls: firstApi.totalCalls || 0, createTime: firstApi.createTime,
      requestParams: [{ name: 'pageNum', type: 'Integer', required: false, description: '页码' }],
      responseExample: '{"code": 200, "data": [...]}'
    }
    vm.loading = false
  },

  // ===== 搜索 & 预览 =====
  'AssetSearchView': (vm) => {
    // ===== V5.1 重构：从 sourceBusinessObjects 派生业务对象搜索索引 =====
    vm.searchIndex = [...mock.derivedAssetSearchIndex]
    vm.loading = false
  },
  'GlobalSearchView': (vm) => {
    // ===== Wave 4 同源化：从 sourceBusinessMeta + sourceBusinessDomains 派生全局搜索结果 =====
    var meta = mock.sourceBusinessMeta || []
    vm.tableResults = meta.map(function(t) { return { tableName: t.tableName, comment: t.businessName || t.tableName, description: t.description, tags: t.tags, schema: t.domainId || '' } })
    vm.columnResults = []
    vm.termResults = []
    vm.hasSearched = false
    vm.searching = false
  },
  'DataPreviewView': (vm) => {
    // ===== Wave 4 同源化：从 sourceBusinessMeta + schemaColumnsData 派生数据预览 =====
    var meta = mock.sourceBusinessMeta || []
    var firstMeta = meta[0] || {}
    vm.previewData = []
    var cols = (mock.sourceSchemaColumnsData && mock.sourceSchemaColumnsData[firstMeta.tableName]) || mock.sourceSchemaDefaultColumns || []
    for (var i = 0; i < 10; i++) {
      var row = {}
      cols.forEach(function(c) { row[c.columnName] = c.dataType === 'NUMBER' ? 1000 + i * 100 : 'VAL_' + i })
      vm.previewData.push(row)
    }
    vm.schemaName = firstMeta.tablespace || 'FLIGHT_DATA'
    vm.tableName = firstMeta.tableName || 'FLIGHT_RECORD'
    vm.dynamicColumns = cols.map(function(c) { return { title: c.comments || c.columnName, dataIndex: c.columnName, key: c.columnName } })
    vm.loading = false
  },

  // ===== 订阅 & 权限 =====
  'MySubscriptionView': (vm) => {
    var subTypeMap = { '结构变更': 'STRUCTURE_CHANGE', '数据变更': 'DATA_UPDATE', '结构变更+数据变更': 'STRUCTURE_CHANGE', '质量预警': 'QUALITY_ISSUE' }
    vm.subscriptionList = mock.sourceSubscriptions.map(function(s) {
      return {
        ...s,
        subscribeType: subTypeMap[s.subscribeType] || s.subscribeType,
        notifyWay: s.notifyWay || ['EMAIL', 'MESSAGE'],
        createTime: s.subscribeTime,
        status: s.status === 'PAUSED' ? 'INACTIVE' : s.status
      }
    })
    vm.pagination.total = mock.sourceSubscriptions.length
    vm.loading = false
  },
  'MyPermRequests': (vm) => {
    // ===== Wave 4 同源化：权限请求为独立缓存数据，无直接 source* 对应 =====
    vm.dataSource = [...mock.sourcePermRequests]
    vm.loading = false
  },
  'DataPermApply': (vm) => {
    // ===== Wave 4 同源化：从 sourceBusinessDomains + sourceClassificationGrades 派生 =====
    var domains = mock.sourceBusinessDomains || []
    var grades = mock.sourceClassificationGrades || []
    vm.domainTreeData = domains.map(function(d) {
      return { id: d.id, name: d.name, code: d.code, children: (d.children || []).map(function(c) { return { id: c.id, name: c.name, code: c.code } }) }
    })
    vm.gradeList = grades.map(function(g) { return { gradeCode: g.gradeCode, gradeName: g.gradeName } })
  },

  'DataRequirementView': (vm) => {
    // Mock模式下无数据注入，组件使用内置数据
  },

  // ===== 废弃表 & 术语 =====
  'AbandonedTableView': (vm) => {
    // ===== Wave 4 同源化：从 sourceSchemaIssues (ORPHAN_TABLE 类型) 派生废弃表列表 =====
    var schemaIssues = mock.sourceSchemaIssues || []
    var orphanIssues = schemaIssues.filter(function(i) { return i.issueType === 'ORPHAN_TABLE' })
    // 按表名聚合 ORPHAN_TABLE 问题，每张废弃表一条记录
    var orphanTableMap = {}
    orphanIssues.forEach(function(i) {
      if (!orphanTableMap[i.tableName]) {
        orphanTableMap[i.tableName] = { tableName: i.tableName, tablespace: i.tablespace, issueCount: 0, issues: [] }
      }
      orphanTableMap[i.tableName].issueCount++
      orphanTableMap[i.tableName].issues.push(i)
    })
    var tables = Object.values(orphanTableMap)
    // 构造废弃表列表（字段对齐 AbandonedTableView 期望的 list 结构）
    vm.list = tables.map(function(t, idx) {
      var issue = t.issues[0]
      return {
        id: idx + 1,
        tableName: t.tableName,
        tablespace: t.tablespace,
        numRows: 10000 + idx * 15000,
        lastAnalyzed: '2024-0' + (idx % 9 + 1) + '-15',
        lastAccessTime: issue.foundTime || (4320 + idx * 720),
        createTime: '2018-0' + (idx % 9 + 1) + '-10',
        riskScore: 50 + (t.issueCount * 15),
        confirmStatus: issue.status === 'FIXED' ? 'CONFIRMED' : 'PENDING',
        reason1: (idx * 30 + 60) + '天以上无访问记录',
        reason2: issue.description || '孤立表',
        reason3: t.issueCount > 1 ? '多个Schema问题' : '',
        description: issue.description || '未关联任何外键的孤立数据表'
      }
    })
    // 表空间列表从废弃表所在表空间去重派生
    var tspSet = {}
    orphanIssues.forEach(function(i) { tspSet[i.tablespace] = true })
    vm.tablespaceList = Object.keys(tspSet)
    vm.loading = false
  },
  'TermReviewView': (vm) => {
    // ===== Wave 4 同源化：术语审查为独立业务数据，不在 source* 映射范围内 =====
    var statusKey = vm.activeTab === 'pending' ? 'PENDING' : (vm.activeTab === 'approved' ? 'APPROVED' : 'REJECTED')
    var list = mock.sourceTermReviews.filter(function(t) { return t.status === statusKey })
    vm.tableData = [...list]
    vm.pagination.total = list.length
    vm.pendingCount = mock.sourceTermReviews.filter(function(t) { return t.status === 'PENDING' }).length
    vm.loading = false
    vm.loadList = function() {
      var sKey = vm.activeTab === 'pending' ? 'PENDING' : (vm.activeTab === 'approved' ? 'APPROVED' : 'REJECTED')
      var sList = mock.sourceTermReviews.filter(function(t) { return t.status === sKey })
      vm.tableData = [...sList]
      vm.pagination.total = sList.length
      vm.pendingCount = mock.sourceTermReviews.filter(function(t) { return t.status === 'PENDING' }).length
    }
  },

  // ===== 标准导入 =====
  'StandardImport': (vm) => {
    // ===== Wave 4 同源化：从 sourceStandardItems 派生导入预览数据 =====
    var items = mock.sourceStandardItems || []
    vm.parsePreview = items.slice(0, 4).map(function(item, idx) {
      return {
        id: idx + 1,
        itemName: item.itemName,
        catalogName: '标准目录-' + (item.catalogId || idx + 1),
        standardType: item.standardType || 'NAMING',
        severity: idx % 2 === 0 ? 'MANDATORY' : 'RECOMMENDED',
        matchStatus: idx === 0 ? 'NEW' : idx === 3 ? 'DUPLICATE' : (idx === 1 ? 'UPDATE' : 'NEW')
      }
    })
    vm.importResult = {
      total: vm.parsePreview.length,
      success: vm.parsePreview.filter(function(p) { return p.matchStatus !== 'DUPLICATE' }).length,
      failed: 0,
      duplicate: vm.parsePreview.filter(function(p) { return p.matchStatus === 'DUPLICATE' }).length,
      message: '导入完成：新增' + vm.parsePreview.filter(function(p) { return p.matchStatus === 'NEW' }).length + '条，更新' + vm.parsePreview.filter(function(p) { return p.matchStatus === 'UPDATE' }).length + '条，重复' + vm.parsePreview.filter(function(p) { return p.matchStatus === 'DUPLICATE' }).length + '条跳过'
    }
  },

  // ===== 表结构浏览（SchemaBrowser 组件） =====
  'SchemaBrowser': (vm) => {
    vm.tablespaces = [...mock.sourceSchemaTablespaces]
    vm.originalTableTree = JSON.parse(JSON.stringify(mock.sourceSchemaTableTree))
    vm.relationList = [...mock.sourceSchemaRelationList]
    vm.loadingTree = false
    // 拦截API方法，防止mock数据被空API响应覆盖
    vm.loadTablespaces = function() {
      // 数据已由mock加载，跳过API调用
    }
    vm.loadRelationList = function() {
      // 数据已由mock加载，跳过API调用
    }
    // 重写loadColumns方法，使用静态列数据
    vm.loadColumns = function(tableName, schema) {
      vm.loadingColumns = true
      const cols = mock.sourceSchemaColumnsData[tableName] || mock.sourceSchemaDefaultColumns
      vm.columns = cols.map(c => ({ ...c, isPK: c.isPK === true, fkRelations: c.fkRelations || [] }))
      const pkCol = cols.find(c => c.isPK === true)
      vm.pkColumn = pkCol ? pkCol.columnName : ''
      vm.updateTreeNodePK(tableName, vm.pkColumn)
      vm.loadingColumns = false
    }
    // 高亮表列表（mock环境下为空，不显示高亮）
    vm.highlightTables = []
    vm.highlightTablespaces = []
    vm.loadHighlightTables = function() {}
  },

  // ===== 血缘 & 关系模块（通过 SubPageLayout setTimeout 注入子面板） =====
  'RelationDiscoveryView': (vm) => {
    setTimeout(() => {
      try {
        const layout = findSubPageLayout(vm)
        if (layout && layout.$children) {
          layout.$children.forEach(child => {
            if (child.tablespaces !== undefined) {
              child.tablespaces = [...mock.sourceSchemaTablespaces]
            }
            if (child.discoveryResult !== undefined) {
              child.discoveryResult = { ...mock.derivedRelationDiscoveryResult }
            }
          })
        }
      } catch (e) { console.warn('[Mock] RelationDiscoveryView 子组件数据注入失败:', e) }
    }, 100)
  },
  'RelationConfigView': (vm) => {
    setTimeout(() => {
      try {
        // 预构建表空间→表列表映射
        const tablesForSpace = {}
        mock.sourceSchemaTableTree.forEach(ts => {
          tablesForSpace[ts.key] = (ts.children || []).map(t => ({
            tableName: t.tableName,
            tablespace: t.tablespace
          }))
        })
        const allColumns = {}
        mock.sourceSchemaTableTree.forEach(ts => {
          (ts.children || []).forEach(t => {
            const key = `${ts.key}::${t.tableName}`
            const cols = mock.sourceSchemaColumnsData[t.tableName] || mock.sourceSchemaDefaultColumns
            allColumns[key] = cols.map(c => ({
              columnName: c.columnName,
              dataType: c.dataType,
              comments: c.comments
            }))
          })
        })
        // Vue 2 slot 编译特性：slot 中的子组件是 vm（父组件）的 $children，不是 SubPageLayout 的 $children
        // 所以需要在 vm.$children 中查找 RelationConfigPanel
        const injectTo = (children) => {
          children.forEach(child => {
            if (child.relationList !== undefined) {
              child.relationList = [...mock.derivedRelationConfigList]
              child.total = mock.derivedRelationConfigList.length
              child.loading = false
            }
            if (child.allRelationList !== undefined) {
              child.allRelationList = [...mock.sourceRelations]
            }
            if (child.allTablespaces !== undefined) {
              child.allTablespaces = [...mock.sourceSchemaTablespaces]
            }
            if (child.tablesForSpace !== undefined) {
              child.tablesForSpace = { ...tablesForSpace }
            }
            if (child.allColumns !== undefined) {
              child.allColumns = { ...allColumns }
            }
            if (child.loadTablespaces) {
              child.loadTablespaces = function() { return Promise.resolve() }
              child.loadTablesForTablespace = function() { return Promise.resolve() }
              child.ensureColumnsForTable = function(tableName, tablespace) {
                const key = `${tablespace || ''}::${tableName}`
                if (this.allColumns[key]) return Promise.resolve(this.allColumns[key])
                const cols = mock.sourceSchemaColumnsData[tableName] || mock.sourceSchemaDefaultColumns
                this.$set(this.allColumns, key, cols.map(c => ({
                  columnName: c.columnName, dataType: c.dataType, comments: c.comments
                })))
                return Promise.resolve(this.allColumns[key])
              }
            }
            if (child.operationLogs !== undefined) {
              child.operationLogs = [...mock.sourceRelationsAuditLog]
              child.operationLogsTotal = mock.sourceRelationsAuditLog.length
            }
          })
        }
        // Vue 2 slot: 子组件在 vm.$children 而非 layout.$children
        injectTo(vm.$children)
        // 同时兼容 layout.$children（如果组件不在 slot 中）
        const layout = findSubPageLayout(vm)
        if (layout && layout.$children) {
          injectTo(layout.$children)
        }
      } catch (e) { console.warn('[Mock] RelationConfigView 子组件数据注入失败:', e) }
    }, 100)
  },
  'ReviewView': (vm) => {
    setTimeout(() => {
      try {
        const layout = findSubPageLayout(vm)
        if (layout && layout.$children) {
          layout.$children.forEach(child => {
            if (child.pendingList !== undefined) {
              child.pendingList = [...mock.derivedReviewPendingList]
              child.total = mock.derivedReviewPendingList.length
              child.loading = false
            }
          })
        }
      } catch (e) { console.warn('[Mock] ReviewView 子组件数据注入失败:', e) }
    }, 100)
  },
  'ReviewHistoryView': (vm) => {
    setTimeout(() => {
      try {
        const layout = findSubPageLayout(vm)
        if (layout && layout.$children) {
          layout.$children.forEach(child => {
            if (child.historyList !== undefined) {
              child.historyList = [...mock.derivedReviewHistoryList]
              child.total = mock.derivedReviewHistoryList.length
              child.loading = false
            }
          })
        }
      } catch (e) { console.warn('[Mock] ReviewHistoryView 子组件数据注入失败:', e) }
    }, 100)
  },

  // ===== 我的权限 =====
  'MyPermissionsView': (vm) => {
    // ===== Wave 4 同源化：已从 sourcePermissions (derivedMyPermissions) 派生，标记完成 =====
    vm.permissions = mock.derivedMyPermissions.map(function(p) {
      return {
        ...p,
        permType: p.permLevel === 'READ_WRITE' ? 'WRITE' : (p.permLevel === 'READ' ? 'READ' : p.permLevel),
        startDate: p.grantTime,
        endDate: p.expireTime,
        applyTime: p.grantTime
      }
    })
    vm.loading = false
    vm.permStats = { ...mock.derivedMyPermissionsStats }
  },

  // ===== V5.3 文档管理 =====
  'DocumentManageView': (vm) => {
    vm.documents = [...(mock.documents || [])]
    // 从前端过滤和分页（loadDocuments 方法中做）
    const counts = { total: vm.documents.length, byCategory: {} }
    vm.documents.forEach(function(d) {
      const cat = d.category
      counts.byCategory[cat] = (counts.byCategory[cat] || 0) + 1
    })
    vm.stats = counts
    vm.pagination.total = vm.documents.length
    vm.loading = false
  },

  // ===== DbMonitorIndex 入口页 =====
  'DbMonitorIndex': (vm) => {
    // ===== Wave 4 同源化：仅使用未读计数（从 sourceNotifications 派生），标记完成 =====
    if (vm.unreadCount !== undefined) vm.unreadCount = mock.derivedUnreadCount
  },

  // ===== V5.4 数据安全增强 =====

  // 数据访问控制
  'DataAccessControlView': (vm) => {
    vm.dynamicMaskRules = [...(mock.sourceDynamicMaskRules || [])]
    // 从行/列策略中提取表名列表作为下拉选项
    const tableNames = new Set()
    ;[...(mock.sourceRowAccessPolicies || []), ...(mock.sourceColumnAccessPolicies || [])].forEach(p => {
      if (p.tableName) tableNames.add(p.tableName)
    })
    // 补充 sourceTables 中的表名
    ;(mock.sourceTables || []).forEach(t => {
      if (t.tableName) tableNames.add(t.tableName)
    })
    vm.tableNameOptions = Array.from(tableNames).map(name => ({
      value: name,
      label: name
    }))
    // 首次加载时自动选中第一张表
    if (!vm.selectedTable && vm.tableNameOptions.length > 0) {
      vm.selectedTable = vm.tableNameOptions[0].value
    }
    // 按选中表过滤行/列策略
    const targetTable = vm.selectedTable || ''
    vm.rowPolicies = (mock.sourceRowAccessPolicies || [])
      .filter(p => !targetTable || p.tableName === targetTable)
      .map(p => ({
        ...p,
        policyName: p.name,
        roleCode: p.roleCode || 'DATA_ADMIN',
        status: p.status === 'ENABLED' ? 'ACTIVE' : (p.status === 'DISABLED' ? 'INACTIVE' : p.status)
      }))
    vm.columnPolicies = (mock.sourceColumnAccessPolicies || [])
      .filter(p => !targetTable || p.tableName === targetTable)
      .map(p => ({
        ...p,
        policyName: p.name,
        roleCode: p.roleCode || 'DATA_ADMIN',
        status: p.status === 'ENABLED' ? 'ACTIVE' : (p.status === 'DISABLED' ? 'INACTIVE' : p.status)
      }))
    vm.loading = false
  },

  // 数据水印管理
  'DataWatermarkView': (vm) => {
    vm.watermarkList = (mock.sourceDataWatermarks || []).map(w => ({
      ...w,
      watermarkName: w.name || (w.tableName + '_wm'),
      columnName: w.columnName || '*',
      roleCode: w.roleCode || 'DEFAULT',
      expireDays: w.expireDays || 90,
      status: w.status === 'ENABLED' ? 'ACTIVE' : 'INACTIVE'
    }))
    vm.traceLogList = (mock.sourceWatermarkTraceLogs || []).map(t => ({
      ...t,
      watermarkContent: t.markContent || t.watermarkContent || '',
      leakUrl: t.leakUrl || 'https://example.com/leak/' + t.id,
      leakTime: t.leakTime || t.traceTime,
      processResult: t.processResult || (t.status === 'TRACED' ? '已溯源至用户' + (t.userId || 'unknown') : t.status === 'UNRESOLVED' ? '未解决，待进一步排查' : '溯源中')
    }))
    vm.loading = false
  },

  // 异常检测
  'AnomalyDetectionView': (vm) => {
    vm.eventList = mock.sourceAnomalyEvents.map(e => ({
      ...e,
      user: e.user || e.assignee || 'unknown',
      severityLevel: e.severity || e.severityLevel,
      riskScore: e.riskScore || (e.severity === 'CRITICAL' ? 95 : e.severity === 'HIGH' ? 80 : 50),
      accessType: e.accessType || 'SQL_QUERY',
      deviationRatio: e.deviationRatio || e.deviation,
      detectTime: e.detectTime || e.eventTime,
      status: e.status || 'PENDING'
    }))
    vm.alertRuleList = mock.sourceAnomalyAlertRules.map(r => ({
      ...r,
      ruleName: r.name,
      deviationThreshold: r.condition || r.threshold || 'N/A',
      threshold: r.threshold || r.condition || 'N/A',
      riskWeight: r.riskWeight || (r.severity === 'CRITICAL' ? 2.0 : r.severity === 'HIGH' ? 1.5 : 1.0),
      notifyChannels: r.notifyChannels || 'EMAIL',
      status: r.status === 'ENABLED' ? 'ACTIVE' : (r.status === 'DISABLED' ? 'INACTIVE' : (r.status || 'ACTIVE'))
    }))
    vm.stats = {
      todayTotal: mock.sourceAnomalyEvents.length,
      untreated: mock.sourceAnomalyEvents.filter(e => e.status === 'PENDING' || e.status === 'OPEN').length,
      highRisk: mock.sourceAnomalyEvents.filter(e => e.severity === 'HIGH' || e.severity === 'CRITICAL').length,
      falsePositiveRate: mock.sourceAnomalyEvents.length > 0
        ? ((mock.sourceAnomalyEvents.filter(e => e.status === 'FALSE_POSITIVE').length / mock.sourceAnomalyEvents.length) * 100).toFixed(0) + '%'
        : '0%'
    }
    vm.loading = false
  },

  // 敏感数据发现
  'SensitiveDataDiscoveryView': (vm) => {
    vm.taskList = mock.sourceSensitiveDiscoveryTasks.map(t => ({
      ...t,
      taskName: t.name,
      scanScope: t.tablePattern ? t.tablePattern.split(',') : [],
      scanMethod: t.scanMode
    }))
    vm.resultList = mock.sourceSensitiveDiscoveryResults.map(r => ({
      ...r,
      suspectedType: r.suspectedType || r.sensitiveType || '未知',
      confidence: Math.round(r.confidence * 100),
      status: r.status || 'PENDING'
    }))
    const stats = {}
    mock.sourceSensitiveDiscoveryResults.forEach(r => { stats[r.sensitiveType] = (stats[r.sensitiveType] || 0) + 1 })
    vm.sensitivityStats = stats
    vm.loading = false
  },

  // 合规映射
  'ComplianceMappingView': (vm) => {
    const piplArticles = mock.sourceComplianceRequirements.filter(r => r.category === 'PIPL').map(r => ({
      id: 'article-' + r.id, key: 'article-' + r.id, title: r.name + ' (' + r.code + ')',
      children: [], isLeaf: true, data: r
    }))
    const dslArticles = mock.sourceComplianceRequirements.filter(r => r.category === 'DSL').map(r => ({
      id: 'article-' + r.id, key: 'article-' + r.id, title: r.name + ' (' + r.code + ')',
      children: [], isLeaf: true, data: r
    }))
    const gbArticles = mock.sourceComplianceRequirements.filter(r => r.category === 'GB_STANDARD').map(r => ({
      id: 'article-' + r.id, key: 'article-' + r.id, title: r.name + ' (' + r.code + ')',
      children: [], isLeaf: true, data: r
    }))
    vm.regulationTree = [
      { id: 'PIPL', key: 'PIPL', title: '个人信息保护法 (PIPL)', children: piplArticles },
      { id: 'DSL', key: 'DSL', title: '数据安全法 (DSL)', children: dslArticles },
      { id: 'GB_T_35273', key: 'GB_T_35273', title: '个人信息安全规范 (GB/T 35273)', children: gbArticles }
    ]
    // 注入映射数据：从 complianceItemMappings 派生
    if (vm.mappings !== undefined) {
      vm.mappings = (mock.sourceComplianceItemMappings || []).map(m => ({
        id: m.id,
        requirementId: m.requirementId,
        itemType: m.controlItem || '脱敏规则',
        itemName: m.tableName + '.' + m.columnName,
        itemDesc: m.description || '',
        coverageStatus: (m.controlStatus === 'COMPLIANT' ? 'FULLY_COVERED' : m.controlStatus === 'NON_COMPLIANT' ? 'NOT_COVERED' : 'PARTIAL'),
        coverageStatusTag: m.controlStatus,
        gapDescription: m.controlStatus === 'COMPLIANT' ? '' : '待完善: ' + (m.description || '')
      }))
    }
    vm.loading = false
  },

  // ===== V5.4 数据质量增强 =====
  'DataProfilingView': (vm) => {
    vm.profilingTasks = mock.sourceProfilingTasks.map(t => ({ ...t }))
    vm.profilingColumnResults = mock.sourceProfilingColumnResults.map(r => ({ ...r }))
    // 保存完整列数据快照，供 viewTaskResult 按 taskId 精确还原历史画像
    vm.allColumnResults = mock.sourceProfilingColumnResults.map(r => ({ ...r }))
    // 注入表选项，否则页面一直显示"请选择目标表"
    if (vm.tableOptions !== undefined) {
      vm.tableOptions = (mock.sourceSchemaTableTree || []).flatMap(ts =>
        (ts.children || []).map(t => ({ tableName: t.tableName, tablespace: ts.key }))
      )
    }
    vm.loading = false
  },

  // ===== V5.4 数据资产中心 =====
  // 注意：AssetOwnershipView 的 loader 已在 Wave 4 区域定义（从 sourceAssetOwnerships 派生），
  // 此处不再重复定义，避免覆盖 ownershipList 导致表格空白。

  'DataValueAssessmentView': (vm) => {
    vm.assessmentList = mock.sourceDataValueAssessments.map(a => ({ ...a }))
    vm.stats = { total: mock.sourceDataValueAssessments.length, sLevel: mock.sourceDataValueAssessments.filter(a => a.valueLevel === 'S').length, aLevel: mock.sourceDataValueAssessments.filter(a => a.valueLevel === 'A').length, avgScore: (mock.sourceDataValueAssessments.reduce((s, a) => s + a.totalValueScore, 0) / mock.sourceDataValueAssessments.length).toFixed(1) }
    vm.loading = false
  },

  'AssetOperationsView': (vm) => {
    vm.stats = {
      regRate: 86, activeRate: 72, retireRate: 8, healthRate: 85
    }
    vm.trends = [
      { month: '2025-09', totalAssets: 1100, activeAssets: 780 },
      { month: '2025-10', totalAssets: 1145, activeAssets: 810 },
      { month: '2025-11', totalAssets: 1180, activeAssets: 830 },
      { month: '2025-12', totalAssets: 1220, activeAssets: 860 },
      { month: '2026-01', totalAssets: 1250, activeAssets: 880 },
      { month: '2026-02', totalAssets: 1280, activeAssets: 900 },
      { month: '2026-03', totalAssets: 1320, activeAssets: 930 },
      { month: '2026-04', totalAssets: 1350, activeAssets: 950 },
      { month: '2026-05', totalAssets: 1380, activeAssets: 970 },
      { month: '2026-06', totalAssets: 1410, activeAssets: 990 },
      { month: '2026-07', totalAssets: 1440, activeAssets: 1020 },
      { month: '2026-08', totalAssets: 1480, activeAssets: 1060 }
    ]
    vm.vitalityDistribution = [
      { type: '高频', value: 425 },
      { type: '中频', value: 380 },
      { type: '低频', value: 410 },
      { type: '僵尸', value: 265 }
    ]
    vm.valueTrend = [
      { month: '2025-09', S: 45, A: 120, B: 280, C: 350, D: 305 },
      { month: '2025-10', S: 48, A: 125, B: 290, C: 355, D: 327 },
      { month: '2025-11', S: 50, A: 130, B: 295, C: 360, D: 345 },
      { month: '2025-12', S: 52, A: 135, B: 300, C: 370, D: 363 },
      { month: '2026-01', S: 55, A: 140, B: 305, C: 375, D: 375 },
      { month: '2026-02', S: 58, A: 145, B: 310, C: 380, D: 387 },
      { month: '2026-03', S: 60, A: 150, B: 315, C: 385, D: 410 },
      { month: '2026-04', S: 62, A: 155, B: 320, C: 390, D: 423 },
      { month: '2026-05', S: 65, A: 160, B: 325, C: 395, D: 435 },
      { month: '2026-06', S: 68, A: 165, B: 330, C: 400, D: 447 },
      { month: '2026-07', S: 70, A: 170, B: 335, C: 405, D: 460 },
      { month: '2026-08', S: 72, A: 175, B: 340, C: 410, D: 483 }
    ]
    vm.healthDistribution = [
      { domain: '生产制造', '健康': 145, '亚健康': 58, '问题': 22, '严重': 8 },
      { domain: '供应链', '健康': 120, '亚健康': 45, '问题': 18, '严重': 5 },
      { domain: '飞行数据', '健康': 98, '亚健康': 32, '问题': 12, '严重': 3 },
      { domain: '财务', '健康': 85, '亚健康': 28, '问题': 10, '严重': 2 },
      { domain: '客户', '健康': 76, '亚健康': 22, '问题': 8, '严重': 4 }
    ]
    vm.loading = false
  },

  'DataColdHeatView': (vm) => {
    vm.coldHeatList = [
      { id: 1, tableName: 'FLIGHT_RECORD', systemName: '飞行数据平台', storageSize: 256, lastAccessTime: '2026-08-10', accessFreq: '125次/天', layer: '热', suggestion: '保持', estimatedSave: 0 },
      { id: 2, tableName: 'ENGINE_TELEMETRY', systemName: '发动机监控系统', storageSize: 512, lastAccessTime: '2026-08-09', accessFreq: '98次/天', layer: '热', suggestion: '保持', estimatedSave: 0 },
      { id: 3, tableName: 'MAINTENANCE_LOG', systemName: '维修管理系统', storageSize: 128, lastAccessTime: '2026-08-08', accessFreq: '65次/天', layer: '热', suggestion: '保持', estimatedSave: 0 },
      { id: 4, tableName: 'QUALITY_INSPECTION', systemName: '生产管理系统', storageSize: 96, lastAccessTime: '2026-08-07', accessFreq: '52次/天', layer: '热', suggestion: '保持', estimatedSave: 0 },
      { id: 5, tableName: 'COST_CENTER', systemName: '财务数据平台', storageSize: 64, lastAccessTime: '2026-08-05', accessFreq: '43次/天', layer: '温', suggestion: '监控', estimatedSave: 12 },
      { id: 6, tableName: 'FLIGHT_ROUTE_ARCHIVE', systemName: '飞行数据平台', storageSize: 320, lastAccessTime: '2026-07-20', accessFreq: '18次/天', layer: '温', suggestion: '监控', estimatedSave: 48 },
      { id: 7, tableName: 'PART_INVENTORY_HIS', systemName: '维修管理系统', storageSize: 180, lastAccessTime: '2026-07-15', accessFreq: '12次/天', layer: '温', suggestion: '监控', estimatedSave: 32 },
      { id: 8, tableName: 'ENGINE_OVERHAUL_2023', systemName: '发动机监控系统', storageSize: 480, lastAccessTime: '2026-06-10', accessFreq: '5次/天', layer: '温', suggestion: '监控', estimatedSave: 80 },
      { id: 9, tableName: 'STAFF_CERTIFICATION_OLD', systemName: '人力资源系统', storageSize: 220, lastAccessTime: '2026-02-28', accessFreq: '0.5次/天', layer: '冷', suggestion: '归档建议', estimatedSave: 150 },
      { id: 10, tableName: 'FLIGHT_SUMMARY_2022', systemName: '飞行数据平台', storageSize: 860, lastAccessTime: '2025-12-15', accessFreq: '0.2次/天', layer: '冷', suggestion: '归档建议', estimatedSave: 620 },
      { id: 11, tableName: 'AVIONICS_LOG_2021', systemName: '飞行数据平台', storageSize: 640, lastAccessTime: '2025-09-20', accessFreq: '0.1次/天', layer: '冷', suggestion: '归档建议', estimatedSave: 480 },
      { id: 12, tableName: 'PILOT_TRAINING_2020', systemName: '人力资源系统', storageSize: 150, lastAccessTime: '2025-06-05', accessFreq: '0次/天', layer: '冷', suggestion: '归档建议', estimatedSave: 120 },
      { id: 13, tableName: 'LEGACY_CRM_2019', systemName: '客户管理系统', storageSize: 920, lastAccessTime: '2024-11-30', accessFreq: '0次/天', layer: '僵尸', suggestion: '下线建议', estimatedSave: 920 },
      { id: 14, tableName: 'OLD_FINANCE_2018', systemName: '财务数据平台', storageSize: 1100, lastAccessTime: '2024-08-10', accessFreq: '0次/天', layer: '僵尸', suggestion: '下线建议', estimatedSave: 1100 },
      { id: 15, tableName: 'DEPRECATED_SCM_2017', systemName: '供应链系统', storageSize: 780, lastAccessTime: '2024-03-22', accessFreq: '0次/天', layer: '僵尸', suggestion: '下线建议', estimatedSave: 780 },
      { id: 16, tableName: 'ARCHIVE_REPORT_2020', systemName: '报表系统', storageSize: 450, lastAccessTime: '2025-05-18', accessFreq: '0次/天', layer: '冷', suggestion: '归档建议', estimatedSave: 340 }
    ]
    vm.stats = { hot: 4, warm: 4, cold: 5, zombie: 3 }
    var totalCur = vm.coldHeatList.reduce(function(s, i) { return s + (i.storageSize || 0) }, 0)
    var totalAfter = vm.coldHeatList.reduce(function(s, i) { return s + (i.storageSize || 0) - (i.estimatedSave || 0) }, 0)
    var saved = vm.coldHeatList.reduce(function(s, i) { return s + (i.estimatedSave || 0) }, 0)
    vm.saveEstimate = { current: totalCur, afterArchive: totalAfter, saved: saved, savePercent: totalCur > 0 ? (saved / totalCur * 100).toFixed(1) : '0.0' }
    vm.loading = false
  },

  'AssetRetireAnalysisView': (vm) => {
    vm.assetInfo = {
      name: 'FLIGHT_SUMMARY_2022',
      system: '飞行数据平台',
      status: '待退役评估',
      storageSize: 860,
      createTime: '2022-03-15',
      lastAccessTime: '2025-12-15'
    }
    vm.impacts = [
      { id: 1, type: '下游任务', objectName: '飞行日报生成任务', owner: '张航', level: '高', description: '该任务依赖 FLIGHT_SUMMARY_2022 表作为日汇总数据源，退役后将导致日报告生成失败' },
      { id: 2, type: '关联报表', objectName: '年度飞行统计分析报表', owner: '李飞', level: '高', description: '年度报表引用该资产的历史汇总数据作为对比基准，退役后历史对比字段将缺失' },
      { id: 3, type: '数据API', objectName: '/api/flight/summary/query', owner: '王云', level: '中', description: '该API对外提供航迹汇总查询服务，退役后需下线或迁移API' },
      { id: 4, type: '数据同步', objectName: '数据仓库ODS同步链路', owner: '刘数', level: '中', description: 'DW每天从该表同步数据到ODS层，退役后同步链路需移除' },
      { id: 5, type: '关联报表', objectName: '月度运行质量报告', owner: '陈质', level: '低', description: '报表中部分子查询引用该表的数据，但已有替代数据源，影响较小' },
      { id: 6, type: '下游任务', objectName: '飞行安全审计任务', owner: '赵安', level: '低', description: '审计任务历史溯源引用该表，退役后历史审计记录将无法完整回溯' }
    ]
    vm.graphNodes = [
      { id: 'center', name: 'FLIGHT_SUMMARY_2022\n(待退役资产)', symbolSize: 55, itemStyle: { color: '#EF4444' }, label: { fontWeight: 'bold', fontSize: 13 } },
      { id: 'n1', name: '飞行日报生成任务', symbolSize: 35, category: 0, itemStyle: { color: '#F59E0B' } },
      { id: 'n2', name: '年度飞行统计分析报表', symbolSize: 35, category: 0, itemStyle: { color: '#F59E0B' } },
      { id: 'n3', name: '/api/flight/summary/query', symbolSize: 30, category: 1, itemStyle: { color: '#06B6D4' } },
      { id: 'n4', name: 'DW-ODS同步链路', symbolSize: 30, category: 1, itemStyle: { color: '#06B6D4' } },
      { id: 'n5', name: '月度运行质量报告', symbolSize: 25, category: 2, itemStyle: { color: '#059669' } },
      { id: 'n6', name: '飞行安全审计任务', symbolSize: 25, category: 2, itemStyle: { color: '#059669' } }
    ]
    vm.graphLinks = [
      { source: 'center', target: 'n1', label: { show: true, formatter: '高' } },
      { source: 'center', target: 'n2', label: { show: true, formatter: '高' } },
      { source: 'center', target: 'n3', label: { show: true, formatter: '中' } },
      { source: 'center', target: 'n4', label: { show: true, formatter: '中' } },
      { source: 'center', target: 'n5', label: { show: true, formatter: '低' } },
      { source: 'center', target: 'n6', label: { show: true, formatter: '低' } }
    ]
    vm.suggestion = {
      level: '需谨慎',
      levelColor: 'orange',
      reason: '该资产存在2个高影响下游依赖，退役需确保已有替代方案并充分通知相关方',
      alternative: '建议方案：1) 将历史汇总数据迁移至低成本冷存储后退役；2) 通知飞行日报任务切换至新数据源 FLIGHT_SUMMARY_V2；3) 年度报表调整为引用归档数据'
    }
    vm.loading = false
  },

  // ===== V5.4 ETL编排 =====
  'DataSourceConfigView': (vm) => {
    vm.dataSourceList = mock.sourceDataSourceConfigs.map(d => ({ ...d }))
    vm.loading = false
  },

  'EtlPipelineView': (vm) => {
    vm.pipelineList = mock.sourceEtlPipelines.map(p => ({ ...p }))
    vm.executionLogs = mock.sourceEtlExecutionLogs.map(l => ({ ...l }))
    vm.loading = false
  },

  // ===== V3.9.11 补齐缺失 PAGE_LOADER（8 个视图） =====

  // 业务标签字典：注入 tagList 驱动页面渲染
  'BusinessTagView': (vm) => {
    vm.tagList = (mock.sourceAssetTags || []).map(t => ({ ...t }))
    vm.loading = false
  },

  // ER 图：使用组件内部 initMockData() 数据
  // 数仓分层架构：组件内已有 getMockLayers/getMockFlowRules/getMockQualityRules
  'WarehouseLayerView': (vm) => {
    if (vm.loading) {
      vm.loading.layers = false
      vm.loading.flowRules = false
      vm.loading.qualityRules = false
    }
    if (typeof vm.getMockLayers === 'function' && (!vm.layerList || vm.layerList.length === 0)) {
      vm.layerList = vm.getMockLayers()
    }
    if (typeof vm.getMockFlowRules === 'function' && (!vm.flowRuleList || vm.flowRuleList.length === 0)) {
      vm.flowRuleList = vm.getMockFlowRules()
    }
    if (typeof vm.getMockQualityRules === 'function' && (!vm.qualityRuleList || vm.qualityRuleList.length === 0)) {
      vm.qualityRuleList = vm.getMockQualityRules()
    }
  },

  // 质量门禁：组件内已有 MOCK_RULES 降级
  'WarehouseQualityRuleView': (vm) => {
    vm.loading = false
  },

  // GB/T 43697 安全分类字典：组件内已有 MOCK_SECURITY_DICT 降级
  'SecurityDictView': (vm) => {
    vm.loading = false
  },

  // GB/T 43697 分类分级视图（只读展示）：组件内已有 loadMockData()
  'ClassificationGbt43697View': (vm) => {
    vm.loading = false
  },

  // 平台架构图：全部数据为组件内部硬编码
  'PlatformArchitectureView': (vm) => {
    vm.loading = false
  },

  // ===== M3 参考数据/码表管理 =====
  'ReferenceDataContainer': (vm) => {
    vm.activeTab = vm.pageParams && vm.pageParams.activeTab ? vm.pageParams.activeTab : 'dict'
    vm.loading = false
  },
  'ReferenceDictView': (vm) => {
    // 码表目录管理
    vm.dictCategoryTree = [
      { key: 'sys-core', title: '核心系统', scopedSlots: { title: 'title' }, children: [
        { key: 'sys-core-user', title: '用户管理', isLeaf: true },
        { key: 'sys-core-order', title: '订单管理', isLeaf: true }
      ]},
      { key: 'sys-finance', title: '财务系统', scopedSlots: { title: 'title' }, children: [
        { key: 'sys-finance-cost', title: '成本核算', isLeaf: true }
      ]},
      { key: 'sys-hr', title: '人力资源系统', scopedSlots: { title: 'title' }, children: [
        { key: 'sys-hr-org', title: '组织管理', isLeaf: true }
      ]},
      { key: 'sys-common', title: '通用基础', scopedSlots: { title: 'title' }, children: [
        { key: 'sys-common-pub', title: '公共字典', isLeaf: true }
      ]}
    ]
    // Phase 3：双向血缘 —— 码表从共享源派生，并计算被数据元引用的计数与清单
    vm.dictList = REFERENCE_DICT_SOURCE.map(function(d) { return Object.assign({}, d) })
    vm.dictList.forEach(function(dict) {
      var refs = DATA_ELEMENT_SOURCE.filter(function(de) { return de.valueDomain === dict.code })
      dict.refCount = refs.length
      dict.refElements = refs.map(function(de) { return { elementId: de.elementId, chName: de.chName } })
    })
    vm.dictPagination = { current: 1, pageSize: 10, total: vm.dictList.length }
    vm.loading = false
  },
  'ReferenceValueView': (vm) => {
    // 码值管理
    vm.dictList = [
      { id: 1, code: 'GENDER', name: '性别', systemCode: 'CORE', systemName: '核心系统' },
      { id: 2, code: 'ORDER_STATUS', name: '订单状态', systemCode: 'CORE', systemName: '核心系统' },
      { id: 3, code: 'ID_TYPE', name: '证件类型', systemCode: 'HR', systemName: '人力资源系统' },
      { id: 4, code: 'EDUCATION', name: '学历', systemCode: 'HR', systemName: '人力资源系统' },
      { id: 5, code: 'PROVINCE', name: '省份', systemCode: 'COMMON', systemName: '通用基础' },
      { id: 6, code: 'MARITAL_STATUS', name: '婚姻状况', systemCode: 'CORE', systemName: '核心系统' }
    ]
    // 默认选中第一个码表
    vm.selectedDictId = vm.dictList[0].id
    // 每个码表的码值
    vm.dictValuesMap = {
      1: [
        { id: 1, code: 'M', name: '男', enName: 'Male', description: '男性', status: true, sortOrder: 1, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 2, code: 'F', name: '女', enName: 'Female', description: '女性', status: true, sortOrder: 2, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 3, code: 'U', name: '未知', enName: 'Unknown', description: '未指定性别', status: false, sortOrder: 3, effectiveDate: '2025-01-01', expireDate: '2099-12-31' }
      ],
      2: [
        { id: 4, code: 'PENDING', name: '待处理', enName: 'Pending', description: '订单已创建待处理', status: true, sortOrder: 1, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 5, code: 'PROCESSING', name: '处理中', enName: 'Processing', description: '订单正在处理', status: true, sortOrder: 2, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 6, code: 'COMPLETED', name: '已完成', enName: 'Completed', description: '订单已完成', status: true, sortOrder: 3, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 7, code: 'CANCELLED', name: '已取消', enName: 'Cancelled', description: '订单已取消', status: true, sortOrder: 4, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 8, code: 'REFUNDED', name: '已退款', enName: 'Refunded', description: '订单已退款', status: true, sortOrder: 5, effectiveDate: '2025-01-01', expireDate: '2099-12-31' }
      ],
      3: [
        { id: 9, code: 'ID_CARD', name: '身份证', enName: 'ID Card', description: '中华人民共和国居民身份证', status: true, sortOrder: 1, effectiveDate: '2025-03-15', expireDate: '2099-12-31' },
        { id: 10, code: 'PASSPORT', name: '护照', enName: 'Passport', description: '中国护照', status: true, sortOrder: 2, effectiveDate: '2025-03-15', expireDate: '2099-12-31' },
        { id: 11, code: 'MILITARY_ID', name: '军官证', enName: 'Military ID', description: '中国人民解放军军官证', status: true, sortOrder: 3, effectiveDate: '2025-03-15', expireDate: '2099-12-31' },
        { id: 12, code: 'DRIVER_LICENSE', name: '驾驶证', enName: 'Driver License', description: '机动车驾驶证', status: true, sortOrder: 4, effectiveDate: '2025-03-15', expireDate: '2099-12-31' },
        { id: 13, code: 'OTHER', name: '其他', enName: 'Other', description: '其他有效证件', status: false, sortOrder: 5, effectiveDate: '2025-03-15', expireDate: '2099-12-31' }
      ],
      4: [
        { id: 14, code: 'HIGH_SCHOOL', name: '高中', enName: 'High School', description: '普通高级中学', status: true, sortOrder: 1, effectiveDate: '2025-03-15', expireDate: '2099-12-31' },
        { id: 15, code: 'COLLEGE', name: '大专', enName: 'Associate', description: '大学专科学历', status: true, sortOrder: 2, effectiveDate: '2025-03-15', expireDate: '2099-12-31' },
        { id: 16, code: 'BACHELOR', name: '本科', enName: 'Bachelor', description: '大学本科学历', status: true, sortOrder: 3, effectiveDate: '2025-03-15', expireDate: '2099-12-31' },
        { id: 17, code: 'MASTER', name: '硕士', enName: 'Master', description: '硕士研究生学历', status: true, sortOrder: 4, effectiveDate: '2025-03-15', expireDate: '2099-12-31' },
        { id: 18, code: 'DOCTOR', name: '博士', enName: 'Doctor', description: '博士研究生学历', status: true, sortOrder: 5, effectiveDate: '2025-03-15', expireDate: '2099-12-31' },
        { id: 19, code: 'POST_DOC', name: '博士后', enName: 'Post Doctoral', description: '博士后研究经历', status: true, sortOrder: 6, effectiveDate: '2025-03-15', expireDate: '2099-12-31' }
      ],
      5: [
        { id: 20, code: 'BJ', name: '北京', enName: 'Beijing', description: '北京市', status: true, sortOrder: 1, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 21, code: 'SH', name: '上海', enName: 'Shanghai', description: '上海市', status: true, sortOrder: 2, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 22, code: 'GD', name: '广东', enName: 'Guangdong', description: '广东省', status: true, sortOrder: 3, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 23, code: 'ZJ', name: '浙江', enName: 'Zhejiang', description: '浙江省', status: true, sortOrder: 4, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 24, code: 'JS', name: '江苏', enName: 'Jiangsu', description: '江苏省', status: true, sortOrder: 5, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 25, code: 'SC', name: '四川', enName: 'Sichuan', description: '四川省', status: true, sortOrder: 6, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 26, code: 'HB', name: '湖北', enName: 'Hubei', description: '湖北省', status: true, sortOrder: 7, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 27, code: 'SD', name: '山东', enName: 'Shandong', description: '山东省', status: true, sortOrder: 8, effectiveDate: '2025-01-01', expireDate: '2099-12-31' }
      ],
      6: [
        { id: 28, code: 'UNMARRIED', name: '未婚', enName: 'Unmarried', description: '未婚状态', status: true, sortOrder: 1, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 29, code: 'MARRIED', name: '已婚', enName: 'Married', description: '已婚状态', status: true, sortOrder: 2, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 30, code: 'DIVORCED', name: '离异', enName: 'Divorced', description: '离异状态', status: true, sortOrder: 3, effectiveDate: '2025-01-01', expireDate: '2099-12-31' },
        { id: 31, code: 'WIDOWED', name: '丧偶', enName: 'Widowed', description: '丧偶状态', status: true, sortOrder: 4, effectiveDate: '2025-01-01', expireDate: '2099-12-31' }
      ]
    }
    vm.dictValues = vm.dictValuesMap[vm.selectedDictId] || []
    vm.valuePagination = { current: 1, pageSize: 10, total: vm.dictValues.length }
    vm.loading = false
  },
  'ReferenceMappingView': (vm) => {
    // 码值映射
    vm.mappingList = [
      { id: 1, sourceSystem: 'CORE', sourceSystemName: '核心系统', sourceCode: 'PENDING', sourceName: '待处理', targetSystem: 'ERP', targetSystemName: '企业资源计划', targetCode: '01', targetName: '待处理', status: '已映射' },
      { id: 2, sourceSystem: 'CORE', sourceSystemName: '核心系统', sourceCode: 'PROCESSING', sourceName: '处理中', targetSystem: 'ERP', targetSystemName: '企业资源计划', targetCode: '02', targetName: '处理中', status: '已映射' },
      { id: 3, sourceSystem: 'CORE', sourceSystemName: '核心系统', sourceCode: 'COMPLETED', sourceName: '已完成', targetSystem: 'ERP', targetSystemName: '企业资源计划', targetCode: '03', targetName: '已完成', status: '已映射' },
      { id: 4, sourceSystem: 'HR', sourceSystemName: '人力资源系统', sourceCode: 'BACHELOR', sourceName: '本科', targetSystem: 'EHR', targetSystemName: '电子人事系统', targetCode: 'UG', targetName: '本科', status: '已映射' },
      { id: 5, sourceSystem: 'HR', sourceSystemName: '人力资源系统', sourceCode: 'MASTER', sourceName: '硕士', targetSystem: 'EHR', targetSystemName: '电子人事系统', targetCode: 'GR', targetName: '硕士', status: '已映射' },
      { id: 6, sourceSystem: 'CORE', sourceSystemName: '核心系统', sourceCode: 'M', sourceName: '男', targetSystem: 'CRM', targetSystemName: '客户关系管理', targetCode: '1', targetName: '男性', status: '待映射' },
      { id: 7, sourceSystem: 'HR', sourceSystemName: '人力资源系统', sourceCode: 'DOCTOR', sourceName: '博士', targetSystem: 'EHR', targetSystemName: '电子人事系统', targetCode: 'PH', targetName: '博士', status: '已映射' }
    ]
    vm.systemOptions = [
      { value: 'CORE', label: '核心系统' },
      { value: 'HR', label: '人力资源系统' },
      { value: 'FINANCE', label: '财务系统' },
      { value: 'ERP', label: '企业资源计划' },
      { value: 'CRM', label: '客户关系管理' },
      { value: 'EHR', label: '电子人事系统' }
    ]
    vm.mappingPagination = { current: 1, pageSize: 10, total: vm.mappingList.length }
    vm.loading = false
  },
  'ReferenceStatsView': (vm) => {
    // 统计分析
    vm.statsData = {
      totalDicts: 8,
      totalValues: 31,
      totalMappings: 7,
      weeklyChanges: 5
    }
    // 按业务域统计码表数量
    vm.domainStats = [
      { domain: '核心系统', dictCount: 3, valueCount: 12, color: '#1890ff' },
      { domain: '人力资源系统', dictCount: 3, valueCount: 17, color: '#52c41a' },
      { domain: '财务系统', dictCount: 1, valueCount: 2, color: '#faad14' },
      { domain: '通用基础', dictCount: 1, valueCount: 8, color: '#722ed1' }
    ]
    // 码值引用 Top10
    vm.topRefList = [
      { rank: 1, code: 'M', name: '男', dictName: '性别', refCount: 1256, systemCount: 8 },
      { rank: 2, code: 'F', name: '女', dictName: '性别', refCount: 1189, systemCount: 8 },
      { rank: 3, code: 'COMPLETED', name: '已完成', dictName: '订单状态', refCount: 987, systemCount: 6 },
      { rank: 4, code: 'PROCESSING', name: '处理中', dictName: '订单状态', refCount: 856, systemCount: 6 },
      { rank: 5, code: 'BJ', name: '北京', dictName: '省份', refCount: 743, systemCount: 5 },
      { rank: 6, code: 'SH', name: '上海', dictName: '省份', refCount: 698, systemCount: 5 },
      { rank: 7, code: 'ID_CARD', name: '身份证', dictName: '证件类型', refCount: 612, systemCount: 7 },
      { rank: 8, code: 'BACHELOR', name: '本科', dictName: '学历', refCount: 521, systemCount: 4 },
      { rank: 9, code: 'MARRIED', name: '已婚', dictName: '婚姻状况', refCount: 489, systemCount: 4 },
      { rank: 10, code: 'GD', name: '广东', dictName: '省份', refCount: 456, systemCount: 5 }
    ]
    // 未引用码表
    vm.unrefDictList = [
      { id: 7, code: 'PAYMENT_METHOD', name: '支付方式', systemName: '财务系统', description: '支付渠道类型码表', status: '停用' },
      { id: 8, code: 'DEGREE_LEVEL', name: '学位等级', systemName: '人力资源系统', description: '学士、硕士、博士学位等级码表', status: '启用' }
    ]
    vm.loading = false
  },

  // ===== M2 数据元管理 =====
  'DataElementContainer': (vm) => {
    vm.activeTab = vm.pageParams && vm.pageParams.activeTab ? vm.pageParams.activeTab : 'list'
    vm.loading = false
  },
  'DataElementList': (vm) => {
    // M1 术语列表（模拟从 M1 获取，供 a-select 下拉）
    vm.mockTermList = [
      { termCode: 'T001', termName: '姓名', definition: '人员的全名标识' },
      { termCode: 'T002', termName: '身份证号', definition: '公民身份号码，18位' },
      { termCode: 'T003', termName: '手机号码', definition: '移动电话号码，11位数字' },
      { termCode: 'T004', termName: '统一社会信用代码', definition: '法人及其他组织唯一身份标识' },
      { termCode: 'T005', termName: '日期', definition: '公历日期' },
      { termCode: 'T006', termName: '金额', definition: '货币金额数值' },
      { termCode: 'T007', termName: '百分比', definition: '百分比数值' },
      { termCode: 'T008', termName: '电子邮箱', definition: '电子邮件地址' },
      { termCode: 'T009', termName: '地址', definition: '通讯地址' },
      { termCode: 'T010', termName: '邮政编码', definition: '邮政区域编码' }
    ]
    // M3 码表列表（模拟从 M3 获取，供 a-select 下拉）
    // Phase 2：值域强引用 —— 增加主键 id，与 ReferenceDictView.dictList 的主键对齐
    vm.mockCodeList = [
      { id: 1, code: 'GENDER', name: '性别', systemName: '核心系统' },
      { id: 2, code: 'ORDER_STATUS', name: '订单状态', systemName: '核心系统' },
      { id: 3, code: 'ID_TYPE', name: '证件类型', systemName: '人力资源系统' },
      { id: 4, code: 'EDUCATION', name: '学历', systemName: '人力资源系统' },
      { id: 5, code: 'PROVINCE', name: '省份', systemName: '通用基础' }
    ]
    // 密级码表（Phase 3 打通安全映射：供编辑弹窗解析 sensitiveLevel → 密级）
    vm.mockGradeList = (mock.sourceClassificationGrades || []).map(function(g) { return Object.assign({}, g) })
    vm.sensitiveGradeMap = {}
    Object.keys(SENSITIVE_LEVEL_TO_GRADE_CODE).forEach(function(level) {
      var g = resolveSecurityGrade(level)
      if (g) vm.sensitiveGradeMap[level] = g
    })
    // 数据元列表：从共享源派生（Phase 3 同源化）
    vm.dataElementList = DATA_ELEMENT_SOURCE.map(function(d) { return Object.assign({}, d) })
    // Phase 2：值域强引用 —— 由 valueDomain 编码解析出主键 valueDomainId 与名称 valueDomainName
    // Phase 3：打通安全映射 —— 由 sensitiveLevel 解析出密级主键 securityGradeId 与名称 securityGradeName
    vm.dataElementList.forEach(function(d) {
      var dict = vm.mockCodeList.find(function(c) { return c.code === d.valueDomain })
      d.valueDomainId = dict ? dict.id : null
      d.valueDomainName = dict ? dict.name : ''
      var grade = resolveSecurityGrade(d.sensitiveLevel)
      d.securityGradeId = grade ? grade.id : null
      d.securityGradeCode = grade ? grade.code : ''
      d.securityGradeName = grade ? grade.name : ''
      d.securityGradeLevel = grade ? grade.level : null
      d.securityGradeColor = grade ? grade.color : ''
    })
    vm.pagination = { current: 1, pageSize: 10, total: vm.dataElementList.length }
    vm.loading = false
  },
  'DataElementMapping': (vm) => {
    // 数据元列表（供左侧选择器使用）
    vm.dataElementList = [
      { id: 1, elementId: 'DE001', chName: '人员姓名', dataType: '字符串', dataFormat: 'VARCHAR(32)' },
      { id: 2, elementId: 'DE002', chName: '身份证号', dataType: '字符串', dataFormat: 'CHAR(18)' },
      { id: 3, elementId: 'DE003', chName: '手机号码', dataType: '字符串', dataFormat: 'CHAR(11)' },
      { id: 4, elementId: 'DE005', chName: '出生日期', dataType: '日期', dataFormat: 'DATE' },
      { id: 5, elementId: 'DE006', chName: '交易金额', dataType: '数字', dataFormat: 'DECIMAL(18,2)' },
      { id: 6, elementId: 'DE007', chName: '增长率', dataType: '数字', dataFormat: 'DECIMAL(5,2)' },
      { id: 7, elementId: 'DE008', chName: '电子邮箱', dataType: '字符串', dataFormat: 'VARCHAR(64)' },
      { id: 8, elementId: 'DE009', chName: '通讯地址', dataType: '字符串', dataFormat: 'VARCHAR(256)' }
    ]
    // 字段映射数据
    vm.mappingList = [
      { id: 1, elementId: 'DE001', chName: '人员姓名', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', fieldName: 'customer_name', fieldType: 'VARCHAR2', fieldLength: 32, complianceStatus: '一致', complianceDetail: '' },
      { id: 2, elementId: 'DE001', chName: '人员姓名', tableName: 'EMPLOYEE', tablespace: 'HR_DATA', fieldName: 'emp_name', fieldType: 'VARCHAR2', fieldLength: 64, complianceStatus: '不一致', complianceDetail: '类型不一致：数据元定义VARCHAR(32) vs 字段VARCHAR(64)' },
      { id: 3, elementId: 'DE002', chName: '身份证号', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', fieldName: 'id_card', fieldType: 'VARCHAR2', fieldLength: 18, complianceStatus: '一致', complianceDetail: '' },
      { id: 4, elementId: 'DE003', chName: '手机号码', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', fieldName: 'mobile', fieldType: 'VARCHAR2', fieldLength: 11, complianceStatus: '一致', complianceDetail: '' },
      { id: 5, elementId: 'DE003', chName: '手机号码', tableName: 'USER_ACCOUNT', tablespace: 'AUTH_DATA', fieldName: 'phone', fieldType: 'VARCHAR2', fieldLength: 20, complianceStatus: '不一致', complianceDetail: '类型不一致：数据元定义CHAR(11) vs 字段VARCHAR(20)' },
      { id: 6, elementId: 'DE005', chName: '出生日期', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', fieldName: 'birth_date', fieldType: 'DATE', fieldLength: null, complianceStatus: '一致', complianceDetail: '' },
      { id: 7, elementId: 'DE006', chName: '交易金额', tableName: 'TRANSACTION_RECORD', tablespace: 'FINANCE_DATA', fieldName: 'txn_amount', fieldType: 'NUMBER', fieldLength: '18,2', complianceStatus: '一致', complianceDetail: '' },
      { id: 8, elementId: 'DE008', chName: '电子邮箱', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', fieldName: 'email', fieldType: 'VARCHAR2', fieldLength: 128, complianceStatus: '不一致', complianceDetail: '类型不一致：数据元定义VARCHAR(64) vs 字段VARCHAR(128)' }
    ]
    // Phase 1：统一字段锚点 —— 为每条映射注入 anchorKey（table_name.column_name）
    vm.mappingList.forEach(function(m) {
      m.anchorKey = buildAnchorKey(m.tableName, m.fieldName)
    })
    vm.fieldAnchorMap = fieldAnchorMap
    vm.loading = false
  },
  'DataElementCheck': (vm) => {
    // 检查结果数据
    vm.checkResults = [
      { id: 1, fieldName: 'customer_name', tableName: 'CUSTOMER_INFO', elementId: 'DE001', elementName: '人员姓名', checkItem: '类型一致性', result: 'pass', detail: 'VARCHAR2(32) 与数据元定义一致' },
      { id: 2, fieldName: 'emp_name', tableName: 'EMPLOYEE', elementId: 'DE001', elementName: '人员姓名', checkItem: '类型一致性', result: 'fail', detail: '字段VARCHAR2(64)与数据元定义VARCHAR(32)不一致' },
      { id: 3, fieldName: 'id_card', tableName: 'CUSTOMER_INFO', elementId: 'DE002', elementName: '身份证号', checkItem: '长度合规', result: 'pass', detail: 'CHAR(18)与数据元定义一致' },
      { id: 4, fieldName: 'phone', tableName: 'USER_ACCOUNT', elementId: 'DE003', elementName: '手机号码', checkItem: '类型一致性', result: 'fail', detail: '字段VARCHAR2(20)与数据元定义CHAR(11)不一致' },
      { id: 5, fieldName: 'mobile', tableName: 'CUSTOMER_INFO', elementId: 'DE003', elementName: '手机号码', checkItem: '格式合规', result: 'pass', detail: '字段格式与数据元定义匹配' },
      { id: 6, fieldName: 'txn_amount', tableName: 'TRANSACTION_RECORD', elementId: 'DE006', elementName: '交易金额', checkItem: '类型一致性', result: 'pass', detail: 'NUMBER(18,2)与数据元定义DECIMAL(18,2)兼容' },
      { id: 7, fieldName: 'email', tableName: 'CUSTOMER_INFO', elementId: 'DE008', elementName: '电子邮箱', checkItem: '长度合规', result: 'fail', detail: '字段VARCHAR2(128)超过数据元定义VARCHAR(64)' },
      { id: 8, fieldName: 'birth_date', tableName: 'CUSTOMER_INFO', elementId: 'DE005', elementName: '出生日期', checkItem: '格式合规', result: 'pass', detail: 'DATE类型与数据元定义一致' },
      { id: 9, fieldName: 'gender', tableName: 'CUSTOMER_INFO', elementId: 'DE011', elementName: '性别', checkItem: '值域合规', result: 'pass', detail: '字段值域引用GENDER码表，与数据元定义一致' },
      { id: 10, fieldName: 'id_type', tableName: 'CUSTOMER_INFO', elementId: 'DE012', elementName: '证件类型', checkItem: '值域合规', result: 'pass', detail: '字段值域引用ID_TYPE码表，与数据元定义一致' }
    ]
    // 统计卡片
    vm.checkStats = {
      totalFields: 10,
      passCount: 7,
      failCount: 3,
      complianceRate: 70
    }
    // 引用关系图谱（数据元被哪些字段引用）
    vm.refTreeData = [
      {
        key: 'DE001', title: '人员姓名(DE001)', children: [
          { key: 'ref-1', title: 'CUSTOMER_INFO.customer_name', isLeaf: true },
          { key: 'ref-2', title: 'EMPLOYEE.emp_name', isLeaf: true }
        ]
      },
      {
        key: 'DE002', title: '身份证号(DE002)', children: [
          { key: 'ref-3', title: 'CUSTOMER_INFO.id_card', isLeaf: true }
        ]
      },
      {
        key: 'DE003', title: '手机号码(DE003)', children: [
          { key: 'ref-4', title: 'CUSTOMER_INFO.mobile', isLeaf: true },
          { key: 'ref-5', title: 'USER_ACCOUNT.phone', isLeaf: true }
        ]
      },
      {
        key: 'DE005', title: '出生日期(DE005)', children: [
          { key: 'ref-6', title: 'CUSTOMER_INFO.birth_date', isLeaf: true }
        ]
      },
      {
        key: 'DE006', title: '交易金额(DE006)', children: [
          { key: 'ref-7', title: 'TRANSACTION_RECORD.txn_amount', isLeaf: true }
        ]
      },
      {
        key: 'DE008', title: '电子邮箱(DE008)', children: [
          { key: 'ref-8', title: 'CUSTOMER_INFO.email', isLeaf: true }
        ]
      },
      {
        key: 'DE011', title: '性别(DE011)', children: [
          { key: 'ref-9', title: 'CUSTOMER_INFO.gender', isLeaf: true }
        ]
      },
      {
        key: 'DE012', title: '证件类型(DE012)', children: [
          { key: 'ref-10', title: 'CUSTOMER_INFO.id_type', isLeaf: true }
        ]
      }
    ]
    vm.loading = false
  },

  // ===== M1 业务术语管理 =====
  'TerminologyManagementContainer': (vm) => {
    vm.activeTab = vm.pageParams && vm.pageParams.activeTab ? vm.pageParams.activeTab : 'dict'
    vm.loading = false
  },
  'TermDictView': (vm) => {
    vm.allTermList = [
      { id: 1, termCode: 'TERM-001', termName: '客户编号', enName: 'Customer Code', abbreviation: 'CUST_CODE', category: '销售', definition: '客户的唯一标识编号，由系统自动生成，用于全系统范围内唯一识别客户身份', dataType: '字符串', length: 20, precision: null, valueRange: '系统自动生成', businessRules: '新建客户时由编码规则引擎自动生成，不可修改', dept: '销售部', owner: '张三', synonym: '客户ID,客户标识,customer_id', effectiveDate: '2025-01-01', status: 'PUBLISHED', createTime: '2025-01-01 10:00:00' },
      { id: 2, termCode: 'TERM-002', termName: '客户姓名', enName: 'Customer Name', abbreviation: 'CUST_NAME', category: '销售', definition: '客户的真实姓名或企业全称，用于客户身份核对和合同签署', dataType: '字符串', length: 100, precision: null, valueRange: '中文/英文/数字组合', businessRules: '个人客户为真实姓名，企业客户为公司全称', dept: '销售部', owner: '张三', synonym: '客户名称,client_name', effectiveDate: '2025-01-01', status: 'PUBLISHED', createTime: '2025-01-01 10:00:00' },
      { id: 3, termCode: 'TERM-003', termName: '订单编号', enName: 'Order Number', abbreviation: 'ORDER_NO', category: '运营', definition: '订单的唯一标识号，用于订单全流程追踪和管理', dataType: '字符串', length: 32, precision: null, valueRange: 'PREFIX + 日期 + 流水号', businessRules: '不同业务线使用不同前缀，日期格式YYYYMMDD，流水号6位', dept: '运营部', owner: '李四', synonym: '订单号,order_id', effectiveDate: '2025-02-01', status: 'PUBLISHED', createTime: '2025-02-01 10:00:00' },
      { id: 4, termCode: 'TERM-004', termName: '订单金额', enName: 'Order Amount', abbreviation: 'ORDER_AMT', category: '财务', definition: '订单的总金额，包含商品金额、税费、运费等所有费用之和', dataType: '数字', length: 18, precision: 2, valueRange: '>0，最多2位小数', businessRules: '订单金额=商品金额+税费+运费-优惠金额，不可为负数', dept: '财务部', owner: '王五', synonym: '交易金额,total_amount', effectiveDate: '2025-02-01', status: 'PUBLISHED', createTime: '2025-02-01 10:00:00' },
      { id: 5, termCode: 'TERM-005', termName: '供应商编号', enName: 'Supplier Code', abbreviation: 'SUPP_CODE', category: '运营', definition: '供应商的唯一编码，用于供应商准入、评估和合同管理', dataType: '字符串', length: 20, precision: null, valueRange: '字母+数字组合', businessRules: '供应商准入审批通过后由系统自动分配', dept: '采购部', owner: '赵六', synonym: '供应商ID,supplier_id', effectiveDate: '2025-03-01', status: 'PUBLISHED', createTime: '2025-03-01 10:00:00' },
      { id: 6, termCode: 'TERM-006', termName: '合同编号', enName: 'Contract Number', abbreviation: 'CONTRACT_NO', category: '运营', definition: '企业合同的唯一编号，用于合同生命周期管理', dataType: '字符串', length: 30, precision: null, valueRange: '前缀+年份+流水号', businessRules: '按合同类型使用不同前缀，年份4位，流水号8位', dept: '法务部', owner: '钱七', synonym: '合同号,contract_id', effectiveDate: '2025-03-01', status: 'PUBLISHED', createTime: '2025-03-01 10:00:00' },
      { id: 7, termCode: 'TERM-007', termName: '员工编号', enName: 'Employee Code', abbreviation: 'EMP_CODE', category: '人力', definition: '企业员工的唯一标识编号，贯穿员工全职业生命周期', dataType: '字符串', length: 12, precision: null, valueRange: '入职年份+流水号', businessRules: '入职时由HR系统自动分配，离职后保留不回收', dept: '人力资源部', owner: '孙八', synonym: '员工ID,employee_id,工号', effectiveDate: '2025-01-01', status: 'PUBLISHED', createTime: '2025-01-01 10:00:00' },
      { id: 8, termCode: 'TERM-008', termName: '部门编号', enName: 'Department Code', abbreviation: 'DEPT_CODE', category: '人力', definition: '组织架构中部门的唯一编码，用于组织管理和汇报关系', dataType: '字符串', length: 10, precision: null, valueRange: '层级编码，如D01-02-03', businessRules: '按组织架构层级编码，变更时需同步更新所有关联数据', dept: '人力资源部', owner: '孙八', synonym: '部门ID,dept_id,组织编码', effectiveDate: '2025-01-01', status: 'PUBLISHED', createTime: '2025-01-01 10:00:00' },
      { id: 9, termCode: 'TERM-009', termName: '产品编码', enName: 'Product Code', abbreviation: 'PROD_CODE', category: '运营', definition: '企业产品的唯一标识编码，用于产品全生命周期管理和销售分析', dataType: '字符串', length: 20, precision: null, valueRange: '品类+型号+规格编码', businessRules: '按产品分类体系编码，新品上市前由产品管理部分配', dept: '产品部', owner: '周九', synonym: '产品ID,product_id,SKU', effectiveDate: '2025-04-01', status: 'PENDING', createTime: '2025-04-01 10:00:00' },
      { id: 10, termCode: 'TERM-010', termName: '项目编号', enName: 'Project Code', abbreviation: 'PROJ_CODE', category: '运营', definition: '企业项目的唯一标识编号，用于项目立项、执行和结项管理', dataType: '字符串', length: 16, precision: null, valueRange: '年份+部门+流水号', businessRules: '项目立项审批通过后自动生成，结项后归档保留', dept: '项目管理办公室', owner: '吴十', synonym: '项目ID,project_id', effectiveDate: '2025-04-01', status: 'PUBLISHED', createTime: '2025-04-01 10:00:00' },
      { id: 11, termCode: 'TERM-011', termName: '发票金额', enName: 'Invoice Amount', abbreviation: 'INVOICE_AMT', category: '财务', definition: '发票上列明的金额，包含税额，是财务记账和税务申报的核心数据', dataType: '数字', length: 18, precision: 2, valueRange: '>0，最多2位小数', businessRules: '发票金额=不含税金额+税额，需与订单金额匹配校验', dept: '财务部', owner: '王五', synonym: '开票金额,invoice_total', effectiveDate: '2025-05-01', status: 'DRAFT', createTime: '2025-05-01 10:00:00' },
      { id: 12, termCode: 'TERM-012', termName: '银行卡号', enName: 'Bank Card Number', abbreviation: 'BANK_CARD_NO', category: '财务', definition: '银行借记卡或信用卡的卡号，用于收款和付款的账户标识', dataType: '字符串', length: 19, precision: null, valueRange: '16-19位数字，符合Luhn校验', businessRules: '存储时需加密脱敏，展示时仅显示后4位。需通过Luhn算法校验格式合法性', dept: '财务部', owner: '王五', synonym: '银行账号,bank_account', effectiveDate: '2025-05-01', status: 'PUBLISHED', createTime: '2025-05-01 10:00:00' },
      { id: 13, termCode: 'TERM-013', termName: '联系电话', enName: 'Contact Phone', abbreviation: 'CONTACT_TEL', category: '销售', definition: '客户或联系人的电话号码，用于业务沟通和客户服务', dataType: '字符串', length: 20, precision: null, valueRange: '固定电话或手机号码格式', businessRules: '区号-号码 或 11位手机号格式，需做格式校验', dept: '销售部', owner: '张三', synonym: '电话,phone_number,tel', effectiveDate: '2025-06-01', status: 'DRAFT', createTime: '2025-06-01 10:00:00' },
      { id: 14, termCode: 'TERM-014', termName: '数据安全等级', enName: 'Data Security Level', abbreviation: 'SEC_LEVEL', category: '安全', definition: '数据资产的安全分级标识，用于访问控制和数据保护策略的制定', dataType: '字符串', length: 10, precision: null, valueRange: '公开/内部/敏感/机密', businessRules: '按企业数据分类分级标准执行，L1公开/L2内部/L3敏感/L4机密', dept: '信息安全部', owner: '郑十一', synonym: '安全等级,security_level,分级', effectiveDate: '2025-06-01', status: 'PUBLISHED', createTime: '2025-06-01 10:00:00' }
    ]
    vm.loading = false
  },

  'TermFieldMappingView': (vm) => {
    // 已发布术语列表（左栏）
    vm.termList = [
      { id: 1, termCode: 'TERM-001', termName: '客户编号', category: '销售' },
      { id: 2, termCode: 'TERM-002', termName: '客户姓名', category: '销售' },
      { id: 3, termCode: 'TERM-003', termName: '订单编号', category: '运营' },
      { id: 4, termCode: 'TERM-004', termName: '订单金额', category: '财务' },
      { id: 5, termCode: 'TERM-005', termName: '供应商编号', category: '运营' },
      { id: 6, termCode: 'TERM-006', termName: '合同编号', category: '运营' },
      { id: 7, termCode: 'TERM-007', termName: '员工编号', category: '人力' },
      { id: 8, termCode: 'TERM-008', termName: '部门编号', category: '人力' },
      { id: 10, termCode: 'TERM-010', termName: '项目编号', category: '运营' },
      { id: 12, termCode: 'TERM-012', termName: '银行卡号', category: '财务' },
      { id: 14, termCode: 'TERM-014', termName: '数据安全等级', category: '安全' }
    ]
    // 术语-字段映射关系
    vm.allFieldMappings = [
      { termId: 1, termName: '客户编号', fields: [
        { id: 101, tableName: 'CUSTOMER_INFO', fieldName: 'cust_code', fieldType: 'VARCHAR2(20)', mapped: true },
        { id: 102, tableName: 'ORDER_MAIN', fieldName: 'customer_id', fieldType: 'VARCHAR2(20)', mapped: true },
        { id: 103, tableName: 'CRM_LEAD', fieldName: 'client_ref', fieldType: 'VARCHAR2(32)', mapped: false },
        { id: 104, tableName: 'CONTRACT_DETAIL', fieldName: 'party_id', fieldType: 'VARCHAR2(20)', mapped: true }
      ]},
      { termId: 2, termName: '客户姓名', fields: [
        { id: 201, tableName: 'CUSTOMER_INFO', fieldName: 'cust_name', fieldType: 'VARCHAR2(100)', mapped: true },
        { id: 202, tableName: 'ORDER_MAIN', fieldName: 'contact_name', fieldType: 'VARCHAR2(50)', mapped: false },
        { id: 203, tableName: 'CONTRACT_DETAIL', fieldName: 'party_name', fieldType: 'VARCHAR2(200)', mapped: true }
      ]},
      { termId: 3, termName: '订单编号', fields: [
        { id: 301, tableName: 'ORDER_MAIN', fieldName: 'order_no', fieldType: 'VARCHAR2(32)', mapped: true },
        { id: 302, tableName: 'ORDER_LINE', fieldName: 'order_no', fieldType: 'VARCHAR2(32)', mapped: true },
        { id: 303, tableName: 'INVOICE_DETAIL', fieldName: 'order_ref', fieldType: 'VARCHAR2(32)', mapped: true },
        { id: 304, tableName: 'PAYMENT_LOG', fieldName: 'order_id', fieldType: 'VARCHAR2(32)', mapped: false }
      ]},
      { termId: 4, termName: '订单金额', fields: [
        { id: 401, tableName: 'ORDER_MAIN', fieldName: 'total_amount', fieldType: 'NUMBER(18,2)', mapped: true },
        { id: 402, tableName: 'INVOICE_DETAIL', fieldName: 'invoice_amount', fieldType: 'NUMBER(18,2)', mapped: true }
      ]},
      { termId: 7, termName: '员工编号', fields: [
        { id: 701, tableName: 'EMPLOYEE', fieldName: 'emp_code', fieldType: 'VARCHAR2(12)', mapped: true },
        { id: 702, tableName: 'ATTENDANCE', fieldName: 'staff_id', fieldType: 'VARCHAR2(12)', mapped: true },
        { id: 703, tableName: 'PAYROLL', fieldName: 'employee_ref', fieldType: 'VARCHAR2(12)', mapped: false }
      ]},
      { termId: 12, termName: '银行卡号', fields: [
        { id: 1201, tableName: 'EMPLOYEE', fieldName: 'bank_account', fieldType: 'VARCHAR2(19)', mapped: true },
        { id: 1202, tableName: 'SUPPLIER_INFO', fieldName: 'account_no', fieldType: 'VARCHAR2(20)', mapped: false }
      ]},
      { termId: 14, termName: '数据安全等级', fields: [
        { id: 1401, tableName: 'CUSTOMER_INFO', fieldName: 'data_level', fieldType: 'VARCHAR2(10)', mapped: true },
        { id: 1402, tableName: 'TRANSACTION_RECORD', fieldName: 'security_level', fieldType: 'VARCHAR2(10)', mapped: true },
        { id: 1403, tableName: 'EMPLOYEE', fieldName: 'data_sensitivity', fieldType: 'VARCHAR2(10)', mapped: false }
      ]}
    ]
    // Phase 1：统一字段锚点 —— 为每条映射注入 anchorKey（table_name.column_name）
    vm.allFieldMappings.forEach(function(m) {
      m.fields = (m.fields || []).map(function(f) {
        f.anchorKey = buildAnchorKey(f.tableName, f.fieldName)
        return f
      })
    })
    vm.fieldAnchorMap = fieldAnchorMap
    vm.loading = false
  },

  'TermVersionView': (vm) => {
    vm.termOptions = [
      { id: 1, termCode: 'TERM-001', termName: '客户编号' },
      { id: 2, termCode: 'TERM-002', termName: '客户姓名' },
      { id: 3, termCode: 'TERM-003', termName: '订单编号' },
      { id: 4, termCode: 'TERM-004', termName: '订单金额' },
      { id: 7, termCode: 'TERM-007', termName: '员工编号' },
      { id: 12, termCode: 'TERM-012', termName: '银行卡号' }
    ]
    vm.allVersionData = {
      1: [
        { id: 1001, termId: 1, version: '2.0', termCode: 'TERM-001', termName: '客户编号', enName: 'Customer Code', definition: '客户的唯一标识编号，由系统自动生成，用于全系统范围内唯一识别客户身份', businessRules: '新建客户时由编码规则引擎自动生成，不可修改', changeDate: '2025-12-15', changer: '张三', changeDesc: 'V2.0: 扩展至全系统范围，所有子系统统一使用此编号作为客户主键', status: 'PUBLISHED' },
        { id: 1002, termId: 1, version: '1.0', termCode: 'TERM-001', termName: '客户编号', enName: 'Customer ID', definition: '客户的唯一标识编号，由CRM系统自动生成', businessRules: '新建客户时由系统自动生成', changeDate: '2025-01-01', changer: '张三', changeDesc: 'V1.0: 初始版本，仅在CRM系统内使用', status: 'PUBLISHED' }
      ],
      2: [
        { id: 2001, termId: 2, version: '2.1', termCode: 'TERM-002', termName: '客户姓名', enName: 'Customer Name', definition: '客户的真实姓名或企业全称，用于客户身份核对和合同签署', businessRules: '个人客户为真实姓名，企业客户为公司全称', changeDate: '2025-10-20', changer: '张三', changeDesc: 'V2.1: 增加企业客户处理逻辑，补充全称要求', status: 'PUBLISHED' },
        { id: 2002, termId: 2, version: '2.0', termCode: 'TERM-002', termName: '客户姓名', enName: 'Customer Name', definition: '客户的真实姓名', businessRules: '仅支持个人客户', changeDate: '2025-01-01', changer: '张三', changeDesc: 'V2.0: 初始版本', status: 'PUBLISHED' }
      ],
      3: [
        { id: 3001, termId: 3, version: '3.0', termCode: 'TERM-003', termName: '订单编号', enName: 'Order Number', definition: '订单的唯一标识号，用于订单全流程追踪和管理', businessRules: '不同业务线使用不同前缀，日期格式YYYYMMDD，流水号6位', changeDate: '2025-08-01', changer: '李四', changeDesc: 'V3.0: 引入业务线前缀机制，支持多渠道订单区分', status: 'PUBLISHED' },
        { id: 3002, termId: 3, version: '2.0', termCode: 'TERM-003', termName: '订单编号', enName: 'Order Number', definition: '订单的唯一标识号', businessRules: '日期+流水号', changeDate: '2025-02-01', changer: '李四', changeDesc: 'V2.0: 优化编码规则，从纯数字改为日期+流水号组合', status: 'PUBLISHED' }
      ],
      4: [
        { id: 4001, termId: 4, version: '1.5', termCode: 'TERM-004', termName: '订单金额', enName: 'Order Amount', definition: '订单的总金额，包含商品金额、税费、运费等所有费用之和', businessRules: '订单金额=商品金额+税费+运费-优惠金额，不可为负数', changeDate: '2025-06-15', changer: '王五', changeDesc: 'V1.5: 增加优惠金额扣除逻辑，补充不可为负数的约束', status: 'PUBLISHED' },
        { id: 4002, termId: 4, version: '1.0', termCode: 'TERM-004', termName: '订单金额', enName: 'Order Amount', definition: '订单的总金额', businessRules: '商品金额+税费+运费', changeDate: '2025-02-01', changer: '王五', changeDesc: 'V1.0: 初始版本', status: 'PUBLISHED' }
      ],
      7: [
        { id: 7001, termId: 7, version: '2.0', termCode: 'TERM-007', termName: '员工编号', enName: 'Employee Code', definition: '企业员工的唯一标识编号，贯穿员工全职业生命周期', businessRules: '入职时由HR系统自动分配，离职后保留不回收', changeDate: '2025-03-10', changer: '孙八', changeDesc: 'V2.0: 从工号改为员工编号，增加离职不回收策略', status: 'PUBLISHED' },
        { id: 7002, termId: 7, version: '1.0', termCode: 'TERM-007', termName: '员工工号', enName: 'Staff ID', definition: '企业员工的工号标识', businessRules: '入职时分配', changeDate: '2025-01-01', changer: '孙八', changeDesc: 'V1.0: 初始版本，名称为员工工号', status: 'PUBLISHED' }
      ],
      12: [
        { id: 12001, termId: 12, version: '1.1', termCode: 'TERM-012', termName: '银行卡号', enName: 'Bank Card Number', definition: '银行借记卡或信用卡的卡号，用于收款和付款的账户标识', businessRules: '存储时需加密脱敏，展示时仅显示后4位。需通过Luhn算法校验格式合法性', changeDate: '2025-09-20', changer: '王五', changeDesc: 'V1.1: 增加Luhn算法校验要求，补充脱敏展示规则', status: 'PUBLISHED' },
        { id: 12002, termId: 12, version: '1.0', termCode: 'TERM-012', termName: '银行卡号', enName: 'Bank Account Number', definition: '银行账号号码', businessRules: '存储时需加密', changeDate: '2025-05-01', changer: '王五', changeDesc: 'V1.0: 初始版本', status: 'PUBLISHED' }
      ]
    }
    vm.loading = false
  },

  'TermStatsView': (vm) => {
    vm.statsData = {
      totalTerms: 14,
      publishedTerms: 10,
      mappedTerms: 7,
      coverageRate: 70
    }
    vm.domainStats = [
      { domain: '财务', termCount: 3, mappingRate: 75, color: '#1890ff' },
      { domain: '人力', termCount: 2, mappingRate: 67, color: '#52c41a' },
      { domain: '运营', termCount: 5, mappingRate: 60, color: '#faad14' },
      { domain: '销售', termCount: 3, mappingRate: 80, color: '#ff4d4f' },
      { domain: '技术', termCount: 0, mappingRate: 0, color: '#722ed1' },
      { domain: '安全', termCount: 1, mappingRate: 67, color: '#eb2f96' }
    ]
    vm.unmappedTermList = [
      { termCode: 'TERM-005', termName: '供应商编号', category: '运营', definition: '供应商的唯一编码，用于供应商准入、评估和合同管理' },
      { termCode: 'TERM-006', termName: '合同编号', category: '运营', definition: '企业合同的唯一编号，用于合同生命周期管理' },
      { termCode: 'TERM-009', termName: '产品编码', category: '运营', definition: '企业产品的唯一标识编码，用于产品全生命周期管理和销售分析' },
      { termCode: 'TERM-013', termName: '联系电话', category: '销售', definition: '客户或联系人的电话号码，用于业务沟通和客户服务' }
    ]
    vm.loading = false
  },

  // ===== M4 指标数据管理 =====
  'IndicatorManagementContainer': (vm) => {
    vm.activeTab = vm.pageParams && vm.pageParams.activeTab ? vm.pageParams.activeTab : 'list'
    vm.loading = false
  },
  'IndicatorList': (vm) => {
    // 指标目录管理（IM-01/IM-02/IM-06/IM-08）
    // 12 条指标，按6个业务域分类
    vm.indicators = [
      { indicatorCode: 'IND_FIN_001', indicatorName: '营收总额', bizDefinition: '企业在一定会计期间内通过销售商品、提供劳务等日常经营活动所取得的总收入', statisticsCycle: '月', unit: '万元', dataType: '数值', precision: 2, owner: '张明', dataSource: '财务报表系统', domain: '财务数据域', level: '一级', completeness: 95, status: '已发布' },
      { indicatorCode: 'IND_FIN_002', indicatorName: '净利润', bizDefinition: '企业在一定会计期间的经营成果，等于利润总额减去所得税费用', statisticsCycle: '季', unit: '万元', dataType: '数值', precision: 2, owner: '张明', dataSource: '财务报表系统', domain: '财务数据域', level: '一级', completeness: 90, status: '已发布' },
      { indicatorCode: 'IND_FIN_003', indicatorName: '毛利率', bizDefinition: '毛利与营业收入的比例，反映企业产品或服务的盈利能力', statisticsCycle: '月', unit: '%', dataType: '百分比', precision: 2, owner: '张明', dataSource: '财务报表系统', domain: '财务数据域', level: '二级', completeness: 85, status: '已发布' },
      { indicatorCode: 'IND_HR_001', indicatorName: '人均产值', bizDefinition: '企业总产值（或营业收入）除以员工总人数，衡量员工生产效率', statisticsCycle: '月', unit: '万元/人', dataType: '数值', precision: 2, owner: '李芳', dataSource: '人力资源系统', domain: '人力资源域', level: '衍生', completeness: 70, status: '已发布' },
      { indicatorCode: 'IND_HR_002', indicatorName: '员工总数', bizDefinition: '企业在统计时点的在职员工总人数', statisticsCycle: '月', unit: '人', dataType: '整数', precision: 0, owner: '李芳', dataSource: '人力资源系统', domain: '人力资源域', level: '一级', completeness: 100, status: '已发布' },
      { indicatorCode: 'IND_OPS_001', indicatorName: '订单总量', bizDefinition: '统计周期内创建的所有订单的总数量', statisticsCycle: '日', unit: '单', dataType: '整数', precision: 0, owner: '王磊', dataSource: '订单管理系统', domain: '生产制造域', level: '一级', completeness: 100, status: '已发布' },
      { indicatorCode: 'IND_OPS_002', indicatorName: '订单完成率', bizDefinition: '已完成订单数占订单总量的比例', statisticsCycle: '日', unit: '%', dataType: '百分比', precision: 2, owner: '王磊', dataSource: '订单管理系统', domain: '生产制造域', level: '二级', completeness: 80, status: '已发布' },
      { indicatorCode: 'IND_OPS_003', indicatorName: '库存周转率', bizDefinition: '一定期间内存货周转次数，等于销货成本除以平均存货', statisticsCycle: '月', unit: '次', dataType: '数值', precision: 2, owner: '王磊', dataSource: '库存管理系统', domain: '供应链域', level: '二级', completeness: 65, status: '草稿' },
      { indicatorCode: 'IND_SALES_001', indicatorName: '销售额', bizDefinition: '企业通过销售商品或提供服务所获得的总收入金额', statisticsCycle: '月', unit: '万元', dataType: '数值', precision: 2, owner: '赵强', dataSource: '销售管理系统', domain: '订单域', level: '一级', completeness: 95, status: '已发布' },
      { indicatorCode: 'IND_SALES_002', indicatorName: '客单价', bizDefinition: '平均每个客户每次交易的消费金额，等于销售额除以交易笔数', statisticsCycle: '月', unit: '元', dataType: '数值', precision: 2, owner: '赵强', dataSource: '销售管理系统', domain: '订单域', level: '衍生', completeness: 60, status: '已发布' },
      { indicatorCode: 'IND_CUST_001', indicatorName: '客户总数', bizDefinition: '企业在统计时点的全部有效客户数量', statisticsCycle: '月', unit: '户', dataType: '整数', precision: 0, owner: '陈静', dataSource: '客户关系管理系统', domain: '客户域', level: '一级', completeness: 100, status: '已发布' },
      { indicatorCode: 'IND_CUST_002', indicatorName: '新增客户数', bizDefinition: '统计周期内首次注册或首次交易的客户数量', statisticsCycle: '月', unit: '户', dataType: '整数', precision: 0, owner: '陈静', dataSource: '客户关系管理系统', domain: '客户域', level: '二级', completeness: 90, status: '已发布' },
      { indicatorCode: 'IND_CUST_003', indicatorName: '客户流失率', bizDefinition: '统计周期内流失客户数占期初客户总数的比例', statisticsCycle: '月', unit: '%', dataType: '百分比', precision: 2, owner: '陈静', dataSource: '客户关系管理系统', domain: '客户域', level: '衍生', completeness: 55, status: '草稿' },
      { indicatorCode: 'IND_SCM_001', indicatorName: '供应商总数', bizDefinition: '企业在统计时点保持合作关系的供应商总数量', statisticsCycle: '季', unit: '个', dataType: '整数', precision: 0, owner: '刘洋', dataSource: '供应链管理系统', domain: '供应链域', level: '一级', completeness: 100, status: '已发布' },
      { indicatorCode: 'IND_SCM_002', indicatorName: '采购及时率', bizDefinition: '按时完成的采购订单数占采购订单总数的比例', statisticsCycle: '月', unit: '%', dataType: '百分比', precision: 2, owner: '刘洋', dataSource: '供应链管理系统', domain: '供应链域', level: '二级', completeness: 75, status: '已发布' }
    ]
    vm.pagination = { current: 1, pageSize: 10, total: vm.indicators.length }
    vm.searchKeyword = ''
    vm.loading = false
  },
  'IndicatorCaliber': (vm) => {
    // 计算口径管理（IM-03/IM-04）
    // 为每个指标注入 1-3 个计算口径，含关联字段列表
    vm.indicatorList = [
      { indicatorCode: 'IND_FIN_001', indicatorName: '营收总额', domain: '财务数据域', statisticsCycle: '月', unit: '万元', bizDefinition: '企业在一定会计期间内通过销售商品、提供劳务等日常经营活动所取得的总收入' },
      { indicatorCode: 'IND_FIN_002', indicatorName: '净利润', domain: '财务数据域', statisticsCycle: '季', unit: '万元', bizDefinition: '企业在一定会计期间的经营成果' },
      { indicatorCode: 'IND_FIN_003', indicatorName: '毛利率', domain: '财务数据域', statisticsCycle: '月', unit: '%', bizDefinition: '毛利与营业收入的比例' },
      { indicatorCode: 'IND_HR_001', indicatorName: '人均产值', domain: '人力资源域', statisticsCycle: '月', unit: '万元/人', bizDefinition: '总产值除以员工总人数' },
      { indicatorCode: 'IND_HR_002', indicatorName: '员工总数', domain: '人力资源域', statisticsCycle: '月', unit: '人', bizDefinition: '企业在职员工总人数' },
      { indicatorCode: 'IND_OPS_001', indicatorName: '订单总量', domain: '生产制造域', statisticsCycle: '日', unit: '单', bizDefinition: '统计周期内创建的所有订单总数量' },
      { indicatorCode: 'IND_OPS_002', indicatorName: '订单完成率', domain: '生产制造域', statisticsCycle: '日', unit: '%', bizDefinition: '已完成订单数占订单总量的比例' },
      { indicatorCode: 'IND_OPS_003', indicatorName: '库存周转率', domain: '供应链域', statisticsCycle: '月', unit: '次', bizDefinition: '存货周转次数' },
      { indicatorCode: 'IND_SALES_001', indicatorName: '销售额', domain: '订单域', statisticsCycle: '月', unit: '万元', bizDefinition: '销售商品获得的总收入金额' },
      { indicatorCode: 'IND_SALES_002', indicatorName: '客单价', domain: '订单域', statisticsCycle: '月', unit: '元', bizDefinition: '平均每个客户每次交易消费金额' },
      { indicatorCode: 'IND_CUST_001', indicatorName: '客户总数', domain: '客户域', statisticsCycle: '月', unit: '户', bizDefinition: '全部有效客户数量' },
      { indicatorCode: 'IND_CUST_002', indicatorName: '新增客户数', domain: '客户域', statisticsCycle: '月', unit: '户', bizDefinition: '首次注册或首次交易的客户数量' },
      { indicatorCode: 'IND_CUST_003', indicatorName: '客户流失率', domain: '客户域', statisticsCycle: '月', unit: '%', bizDefinition: '流失客户数占期初客户总数的比例' },
      { indicatorCode: 'IND_SCM_001', indicatorName: '供应商总数', domain: '供应链域', statisticsCycle: '季', unit: '个', bizDefinition: '保持合作关系的供应商总数量' },
      { indicatorCode: 'IND_SCM_002', indicatorName: '采购及时率', domain: '供应链域', statisticsCycle: '月', unit: '%', bizDefinition: '按时完成的采购订单数占采购订单总数的比例' }
    ]
    vm.caliberData = {
      'IND_FIN_001': [
        { id: 1, indicatorCode: 'IND_FIN_001', caliberName: '按会计准则计算的营收总额', formula: 'SUM(主营业务收入) + SUM(其他业务收入)，按会计期间汇总所有营业收入的贷方发生额。数据来源于总账科目"主营业务收入"和"其他业务收入"月度汇总。', scenario: '财务报表;审计', effectiveDate: '2025-01-01', isDefault: true, relatedFields: [{ tableName: 'FIN_GL_DETAIL', fieldName: 'ACCT_CREDIT_AMOUNT', fieldType: 'DECIMAL(18,2)', fieldDesc: '贷方发生额' }, { tableName: 'FIN_ACCT_SUBJECT', fieldName: 'SUBJECT_CODE', fieldType: 'VARCHAR(20)', fieldDesc: '科目编码' }, { tableName: 'FIN_GL_DETAIL', fieldName: 'ACCT_PERIOD', fieldType: 'VARCHAR(6)', fieldDesc: '会计期间' }] },
        { id: 2, indicatorCode: 'IND_FIN_001', caliberName: '按现金流确认的营收', formula: 'SUM(销售商品、提供劳务收到的现金)，按实际收到现金的时点确认收入。数据来源于现金流量表"销售商品、提供劳务收到的现金"项目。', scenario: '现金流分析', effectiveDate: '2025-01-01', isDefault: false, relatedFields: [{ tableName: 'FIN_CASH_FLOW', fieldName: 'SALES_CASH_INFLOW', fieldType: 'DECIMAL(18,2)', fieldDesc: '销售现金流入' }, { tableName: 'FIN_CASH_FLOW', fieldName: 'FLOW_PERIOD', fieldType: 'VARCHAR(6)', fieldDesc: '现金流期间' }] }
      ],
      'IND_FIN_002': [
        { id: 3, indicatorCode: 'IND_FIN_002', caliberName: '标准净利润计算口径', formula: '利润总额 - 所得税费用。利润总额 = 营业利润 + 营业外收入 - 营业外支出。数据来源于利润表各项目汇总。', scenario: '财务报表;审计', effectiveDate: '2025-01-01', isDefault: true, relatedFields: [{ tableName: 'FIN_PROFIT_STATEMENT', fieldName: 'TOTAL_PROFIT', fieldType: 'DECIMAL(18,2)', fieldDesc: '利润总额' }, { tableName: 'FIN_PROFIT_STATEMENT', fieldName: 'INCOME_TAX', fieldType: 'DECIMAL(18,2)', fieldDesc: '所得税费用' }, { tableName: 'FIN_PROFIT_STATEMENT', fieldName: 'STATEMENT_PERIOD', fieldType: 'VARCHAR(6)', fieldDesc: '报表期间' }] }
      ],
      'IND_FIN_003': [
        { id: 4, indicatorCode: 'IND_FIN_003', caliberName: '综合毛利率', formula: '(营业收入 - 营业成本) / 营业收入 × 100%。其中营业收入和营业成本均来自利润表汇总数据。', scenario: '管理层报告;经营分析', effectiveDate: '2025-01-01', isDefault: true, relatedFields: [{ tableName: 'FIN_PROFIT_STATEMENT', fieldName: 'REVENUE', fieldType: 'DECIMAL(18,2)', fieldDesc: '营业收入' }, { tableName: 'FIN_PROFIT_STATEMENT', fieldName: 'COST_OF_SALES', fieldType: 'DECIMAL(18,2)', fieldDesc: '营业成本' }] },
        { id: 5, indicatorCode: 'IND_FIN_003', caliberName: '分产品线毛利率', formula: 'SUM(产品线i的(收入-成本)) / SUM(产品线i的收入) × 100%。按产品线维度分别计算后加权汇总。', scenario: '产品线分析', effectiveDate: '2025-03-01', isDefault: false, relatedFields: [{ tableName: 'FIN_PRODUCT_REVENUE', fieldName: 'PRODUCT_LINE', fieldType: 'VARCHAR(50)', fieldDesc: '产品线' }, { tableName: 'FIN_PRODUCT_REVENUE', fieldName: 'LINE_REVENUE', fieldType: 'DECIMAL(18,2)', fieldDesc: '产品线收入' }, { tableName: 'FIN_PRODUCT_COST', fieldName: 'LINE_COST', fieldType: 'DECIMAL(18,2)', fieldDesc: '产品线成本' }] }
      ],
      'IND_OPS_001': [
        { id: 6, indicatorCode: 'IND_OPS_001', caliberName: '全量订单统计口径', formula: 'COUNT(订单ID)，按订单创建时间所在自然日进行统计。包含所有状态（待支付、已支付、处理中、已完成、已取消）的订单。', scenario: '日报;运营监控', effectiveDate: '2025-01-01', isDefault: true, relatedFields: [{ tableName: 'OPS_ORDER_HEADER', fieldName: 'ORDER_ID', fieldType: 'BIGINT', fieldDesc: '订单ID' }, { tableName: 'OPS_ORDER_HEADER', fieldName: 'CREATE_TIME', fieldType: 'DATETIME', fieldDesc: '创建时间' }, { tableName: 'OPS_ORDER_HEADER', fieldName: 'ORDER_STATUS', fieldType: 'VARCHAR(20)', fieldDesc: '订单状态' }] },
        { id: 7, indicatorCode: 'IND_OPS_001', caliberName: '有效订单统计口径', formula: 'COUNT(订单ID) WHERE 订单状态 != "已取消"。排除已取消订单，只统计有效业务订单。', scenario: '绩效考核', effectiveDate: '2025-06-01', isDefault: false, relatedFields: [{ tableName: 'OPS_ORDER_HEADER', fieldName: 'ORDER_ID', fieldType: 'BIGINT', fieldDesc: '订单ID' }, { tableName: 'OPS_ORDER_HEADER', fieldName: 'ORDER_STATUS', fieldType: 'VARCHAR(20)', fieldDesc: '订单状态' }] }
      ],
      'IND_OPS_002': [
        { id: 8, indicatorCode: 'IND_OPS_002', caliberName: '标准订单完成率', formula: 'COUNT(已完成订单数) / COUNT(订单总数) × 100%。其中已完成包含"已完成"和"已评价"两种终态。', scenario: '日报;运营监控', effectiveDate: '2025-01-01', isDefault: true, relatedFields: [{ tableName: 'OPS_ORDER_HEADER', fieldName: 'ORDER_ID', fieldType: 'BIGINT', fieldDesc: '订单ID' }, { tableName: 'OPS_ORDER_HEADER', fieldName: 'ORDER_STATUS', fieldType: 'VARCHAR(20)', fieldDesc: '订单状态' }, { tableName: 'OPS_ORDER_HEADER', fieldName: 'COMPLETE_TIME', fieldType: 'DATETIME', fieldDesc: '完成时间' }] }
      ],
      'IND_HR_001': [
        { id: 9, indicatorCode: 'IND_HR_001', caliberName: '人均产值计算口径', formula: '营收总额 / 月平均员工总数。月平均员工总数 = (月初在职人数 + 月末在职人数) / 2。', scenario: '人力资源分析', effectiveDate: '2025-01-01', isDefault: true, relatedFields: [{ tableName: 'HR_EMPLOYEE', fieldName: 'EMP_ID', fieldType: 'BIGINT', fieldDesc: '员工ID' }, { tableName: 'HR_EMPLOYEE', fieldName: 'HIRE_DATE', fieldType: 'DATE', fieldDesc: '入职日期' }, { tableName: 'HR_EMPLOYEE', fieldName: 'RESIGN_DATE', fieldType: 'DATE', fieldDesc: '离职日期' }] }
      ],
      'IND_SALES_001': [
        { id: 10, indicatorCode: 'IND_SALES_001', caliberName: '销售额标准口径', formula: 'SUM(订单金额) WHERE 订单状态 IN ("已完成","已支付","处理中")。以订单金额为基础，含税金额。', scenario: '管理层报告;销售分析', effectiveDate: '2025-01-01', isDefault: true, relatedFields: [{ tableName: 'CRM_SALES_ORDER', fieldName: 'ORDER_AMOUNT', fieldType: 'DECIMAL(18,2)', fieldDesc: '订单金额' }, { tableName: 'CRM_SALES_ORDER', fieldName: 'ORDER_STATUS', fieldType: 'VARCHAR(20)', fieldDesc: '订单状态' }, { tableName: 'CRM_SALES_ORDER', fieldName: 'ORDER_DATE', fieldType: 'DATE', fieldDesc: '订单日期' }, { tableName: 'CRM_CUSTOMER', fieldName: 'CUST_ID', fieldType: 'BIGINT', fieldDesc: '客户ID' }] }
      ],
      'IND_CUST_001': [
        { id: 11, indicatorCode: 'IND_CUST_001', caliberName: '活跃客户口径', formula: 'COUNT(DISTINCT 客户ID) WHERE 客户状态 = "活跃" AND 最近12个月有交易记录。活跃客户是指在统计时点前12个月内至少有过1笔成功交易的客户。', scenario: '客户分析', effectiveDate: '2025-01-01', isDefault: true, relatedFields: [{ tableName: 'CRM_CUSTOMER', fieldName: 'CUST_ID', fieldType: 'BIGINT', fieldDesc: '客户ID' }, { tableName: 'CRM_CUSTOMER', fieldName: 'CUST_STATUS', fieldType: 'VARCHAR(10)', fieldDesc: '客户状态' }, { tableName: 'CRM_SALES_ORDER', fieldName: 'ORDER_DATE', fieldType: 'DATE', fieldDesc: '交易日期' }] }
      ],
      'IND_CUST_003': [
        { id: 12, indicatorCode: 'IND_CUST_003', caliberName: '月度客户流失率', formula: '当月流失客户数 / 月初活跃客户总数 × 100%。流失客户定义为连续3个月无交易的活跃客户。', scenario: '客户分析;风险预警', effectiveDate: '2025-01-01', isDefault: true, relatedFields: [{ tableName: 'CRM_CUSTOMER', fieldName: 'CUST_ID', fieldType: 'BIGINT', fieldDesc: '客户ID' }, { tableName: 'CRM_CUSTOMER', fieldName: 'LAST_TRANS_DATE', fieldType: 'DATE', fieldDesc: '最后交易日期' }, { tableName: 'CRM_SALES_ORDER', fieldName: 'ORDER_DATE', fieldType: 'DATE', fieldDesc: '交易日期' }] }
      ],
      'IND_SCM_001': [
        { id: 13, indicatorCode: 'IND_SCM_001', caliberName: '活跃供应商统计口径', formula: 'COUNT(DISTINCT 供应商ID) WHERE 供应商状态 = "合作中" AND 最近6个月内有过采购记录。', scenario: '供应链分析', effectiveDate: '2025-01-01', isDefault: true, relatedFields: [{ tableName: 'SCM_SUPPLIER', fieldName: 'SUPP_ID', fieldType: 'BIGINT', fieldDesc: '供应商ID' }, { tableName: 'SCM_SUPPLIER', fieldName: 'SUPP_STATUS', fieldType: 'VARCHAR(10)', fieldDesc: '供应商状态' }, { tableName: 'SCM_PURCHASE_ORDER', fieldName: 'PO_DATE', fieldType: 'DATE', fieldDesc: '采购日期' }] }
      ],
      'IND_SCM_002': [
        { id: 14, indicatorCode: 'IND_SCM_002', caliberName: '采购及时率口径', formula: 'COUNT(按时完成的采购订单) / COUNT(采购订单总数) × 100%。按时完成 = 实际交付日期 <= 计划交付日期。', scenario: '供应链分析;供应商评估', effectiveDate: '2025-01-01', isDefault: true, relatedFields: [{ tableName: 'SCM_PURCHASE_ORDER', fieldName: 'PO_ID', fieldType: 'BIGINT', fieldDesc: '采购订单ID' }, { tableName: 'SCM_PURCHASE_ORDER', fieldName: 'PLAN_DELIVERY_DATE', fieldType: 'DATE', fieldDesc: '计划交付日期' }, { tableName: 'SCM_PURCHASE_ORDER', fieldName: 'ACTUAL_DELIVERY_DATE', fieldType: 'DATE', fieldDesc: '实际交付日期' }] }
      ]
    }
    vm.loading = false
  },
  'IndicatorLineage': (vm) => {
    // 指标血缘追溯（IM-05/IM-07）
    // 构建业务定义→口径→表→字段的完整血缘树
    vm.indicatorList = [
      { indicatorCode: 'IND_FIN_001', indicatorName: '营收总额', domain: '财务数据域' },
      { indicatorCode: 'IND_FIN_002', indicatorName: '净利润', domain: '财务数据域' },
      { indicatorCode: 'IND_FIN_003', indicatorName: '毛利率', domain: '财务数据域' },
      { indicatorCode: 'IND_HR_001', indicatorName: '人均产值', domain: '人力资源域' },
      { indicatorCode: 'IND_HR_002', indicatorName: '员工总数', domain: '人力资源域' },
      { indicatorCode: 'IND_OPS_001', indicatorName: '订单总量', domain: '生产制造域' },
      { indicatorCode: 'IND_OPS_002', indicatorName: '订单完成率', domain: '生产制造域' },
      { indicatorCode: 'IND_OPS_003', indicatorName: '库存周转率', domain: '供应链域' },
      { indicatorCode: 'IND_SALES_001', indicatorName: '销售额', domain: '订单域' },
      { indicatorCode: 'IND_SALES_002', indicatorName: '客单价', domain: '订单域' },
      { indicatorCode: 'IND_CUST_001', indicatorName: '客户总数', domain: '客户域' },
      { indicatorCode: 'IND_CUST_002', indicatorName: '新增客户数', domain: '客户域' },
      { indicatorCode: 'IND_CUST_003', indicatorName: '客户流失率', domain: '客户域' },
      { indicatorCode: 'IND_SCM_001', indicatorName: '供应商总数', domain: '供应链域' },
      { indicatorCode: 'IND_SCM_002', indicatorName: '采购及时率', domain: '供应链域' }
    ]
    vm.lineageData = {
      'IND_FIN_001': {
        indicatorCode: 'IND_FIN_001',
        indicatorName: '营收总额',
        bizDefinition: '企业在一定会计期间内通过销售商品、提供劳务等日常经营活动所取得的总收入',
        calibers: [
          {
            id: 1, caliberName: '按会计准则计算的营收总额',
            formula: 'SUM(主营业务收入) + SUM(其他业务收入)',
            tables: [
              { tableName: 'FIN_GL_DETAIL', tableDesc: '总账明细表', qualityStatus: '正常', columns: [{ fieldName: 'GL_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '总账记录ID' }, { fieldName: 'ACCT_CREDIT_AMOUNT', fieldType: 'DECIMAL(18,2)', isPk: '否', fieldDesc: '贷方发生额' }, { fieldName: 'ACCT_PERIOD', fieldType: 'VARCHAR(6)', isPk: '否', fieldDesc: '会计期间' }, { fieldName: 'SUBJECT_CODE', fieldType: 'VARCHAR(20)', isPk: '否', fieldDesc: '科目编码' }], fields: [{ fieldName: 'ACCT_CREDIT_AMOUNT', fieldType: 'DECIMAL(18,2)', fieldDesc: '贷方发生额，营业收入主要来源字段', qualityStatus: '正常' }, { fieldName: 'ACCT_PERIOD', fieldType: 'VARCHAR(6)', fieldDesc: '会计期间，用于时间维度过滤', qualityStatus: '正常' }, { fieldName: 'SUBJECT_CODE', fieldType: 'VARCHAR(20)', fieldDesc: '科目编码，区分主营业务收入和其他业务收入', qualityStatus: '正常' }] },
              { tableName: 'FIN_ACCT_SUBJECT', tableDesc: '会计科目表', qualityStatus: '正常', columns: [{ fieldName: 'SUBJECT_CODE', fieldType: 'VARCHAR(20)', isPk: '是', fieldDesc: '科目编码' }, { fieldName: 'SUBJECT_NAME', fieldType: 'VARCHAR(100)', isPk: '否', fieldDesc: '科目名称' }, { fieldName: 'SUBJECT_TYPE', fieldType: 'VARCHAR(10)', isPk: '否', fieldDesc: '科目类型' }], fields: [{ fieldName: 'SUBJECT_CODE', fieldType: 'VARCHAR(20)', fieldDesc: '科目编码，关联总账明细表', qualityStatus: '正常' }, { fieldName: 'SUBJECT_NAME', fieldType: 'VARCHAR(100)', fieldDesc: '科目名称，用于识别收入类科目', qualityStatus: '正常' }] }
            ],
            stats: null
          },
          {
            id: 2, caliberName: '按现金流确认的营收',
            formula: 'SUM(销售商品、提供劳务收到的现金)',
            tables: [
              { tableName: 'FIN_CASH_FLOW', tableDesc: '现金流量表', qualityStatus: '警告', columns: [{ fieldName: 'FLOW_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '现金流记录ID' }, { fieldName: 'SALES_CASH_INFLOW', fieldType: 'DECIMAL(18,2)', isPk: '否', fieldDesc: '销售现金流入' }, { fieldName: 'FLOW_PERIOD', fieldType: 'VARCHAR(6)', isPk: '否', fieldDesc: '现金流期间' }], fields: [{ fieldName: 'SALES_CASH_INFLOW', fieldType: 'DECIMAL(18,2)', fieldDesc: '销售现金流入，对应销售商品收到的现金', qualityStatus: '警告' }, { fieldName: 'FLOW_PERIOD', fieldType: 'VARCHAR(6)', fieldDesc: '现金流期间', qualityStatus: '正常' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 2, fieldCount: 5, completeness: 92 }
      },
      'IND_FIN_002': {
        indicatorCode: 'IND_FIN_002',
        indicatorName: '净利润',
        bizDefinition: '企业在一定会计期间的经营成果，等于利润总额减去所得税费用',
        calibers: [
          {
            id: 3, caliberName: '标准净利润计算口径',
            formula: '利润总额 - 所得税费用',
            tables: [
              { tableName: 'FIN_PROFIT_STATEMENT', tableDesc: '利润表', qualityStatus: '正常', columns: [{ fieldName: 'STATEMENT_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '报表记录ID' }, { fieldName: 'TOTAL_PROFIT', fieldType: 'DECIMAL(18,2)', isPk: '否', fieldDesc: '利润总额' }, { fieldName: 'INCOME_TAX', fieldType: 'DECIMAL(18,2)', isPk: '否', fieldDesc: '所得税费用' }, { fieldName: 'STATEMENT_PERIOD', fieldType: 'VARCHAR(6)', isPk: '否', fieldDesc: '报表期间' }], fields: [{ fieldName: 'TOTAL_PROFIT', fieldType: 'DECIMAL(18,2)', fieldDesc: '利润总额', qualityStatus: '正常' }, { fieldName: 'INCOME_TAX', fieldType: 'DECIMAL(18,2)', fieldDesc: '所得税费用', qualityStatus: '正常' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 1, fieldCount: 2, completeness: 78 }
      },
      'IND_OPS_001': {
        indicatorCode: 'IND_OPS_001',
        indicatorName: '订单总量',
        bizDefinition: '统计周期内创建的所有订单的总数量',
        calibers: [
          {
            id: 4, caliberName: '全量订单统计口径',
            formula: 'COUNT(订单ID)',
            tables: [
              { tableName: 'OPS_ORDER_HEADER', tableDesc: '订单主表', qualityStatus: '正常', columns: [{ fieldName: 'ORDER_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '订单ID' }, { fieldName: 'CREATE_TIME', fieldType: 'DATETIME', isPk: '否', fieldDesc: '创建时间' }, { fieldName: 'ORDER_STATUS', fieldType: 'VARCHAR(20)', isPk: '否', fieldDesc: '订单状态' }, { fieldName: 'ORDER_AMOUNT', fieldType: 'DECIMAL(18,2)', isPk: '否', fieldDesc: '订单金额' }], fields: [{ fieldName: 'ORDER_ID', fieldType: 'BIGINT', fieldDesc: '订单ID，计数维度字段', qualityStatus: '正常' }, { fieldName: 'CREATE_TIME', fieldType: 'DATETIME', fieldDesc: '创建时间，统计周期过滤字段', qualityStatus: '正常' }, { fieldName: 'ORDER_STATUS', fieldType: 'VARCHAR(20)', fieldDesc: '订单状态，口径区分字段', qualityStatus: '正常' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 1, fieldCount: 3, completeness: 85 }
      },
      'IND_SALES_001': {
        indicatorCode: 'IND_SALES_001',
        indicatorName: '销售额',
        bizDefinition: '企业通过销售商品或提供服务所获得的总收入金额',
        calibers: [
          {
            id: 5, caliberName: '销售额标准口径',
            formula: 'SUM(订单金额) WHERE 订单状态 IN ("已完成","已支付","处理中")',
            tables: [
              { tableName: 'CRM_SALES_ORDER', tableDesc: '销售订单表', qualityStatus: '正常', columns: [{ fieldName: 'ORDER_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '订单ID' }, { fieldName: 'ORDER_AMOUNT', fieldType: 'DECIMAL(18,2)', isPk: '否', fieldDesc: '订单金额' }, { fieldName: 'ORDER_STATUS', fieldType: 'VARCHAR(20)', isPk: '否', fieldDesc: '订单状态' }, { fieldName: 'ORDER_DATE', fieldType: 'DATE', isPk: '否', fieldDesc: '订单日期' }], fields: [{ fieldName: 'ORDER_AMOUNT', fieldType: 'DECIMAL(18,2)', fieldDesc: '订单金额，核心聚合字段', qualityStatus: '正常' }, { fieldName: 'ORDER_STATUS', fieldType: 'VARCHAR(20)', fieldDesc: '订单状态，过滤非完成状态', qualityStatus: '正常' }, { fieldName: 'ORDER_DATE', fieldType: 'DATE', fieldDesc: '订单日期，统计周期维度', qualityStatus: '正常' }] },
              { tableName: 'CRM_CUSTOMER', tableDesc: '客户信息表', qualityStatus: '正常', columns: [{ fieldName: 'CUST_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '客户ID' }, { fieldName: 'CUST_NAME', fieldType: 'VARCHAR(100)', isPk: '否', fieldDesc: '客户名称' }], fields: [{ fieldName: 'CUST_ID', fieldType: 'BIGINT', fieldDesc: '客户ID，关联销售订单表', qualityStatus: '正常' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 1, fieldCount: 4, completeness: 90 }
      },
      'IND_CUST_001': {
        indicatorCode: 'IND_CUST_001',
        indicatorName: '客户总数',
        bizDefinition: '企业在统计时点的全部有效客户数量',
        calibers: [
          {
            id: 6, caliberName: '活跃客户口径',
            formula: 'COUNT(DISTINCT 客户ID) WHERE 客户状态 = "活跃" AND 最近12个月有交易记录',
            tables: [
              { tableName: 'CRM_CUSTOMER', tableDesc: '客户信息表', qualityStatus: '正常', columns: [{ fieldName: 'CUST_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '客户ID' }, { fieldName: 'CUST_STATUS', fieldType: 'VARCHAR(10)', isPk: '否', fieldDesc: '客户状态' }, { fieldName: 'REG_DATE', fieldType: 'DATE', isPk: '否', fieldDesc: '注册日期' }], fields: [{ fieldName: 'CUST_ID', fieldType: 'BIGINT', fieldDesc: '客户ID，去重计数维度', qualityStatus: '正常' }, { fieldName: 'CUST_STATUS', fieldType: 'VARCHAR(10)', fieldDesc: '客户状态，活跃筛选条件', qualityStatus: '正常' }] },
              { tableName: 'CRM_SALES_ORDER', tableDesc: '销售订单表', qualityStatus: '异常', columns: [{ fieldName: 'ORDER_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '订单ID' }, { fieldName: 'ORDER_DATE', fieldType: 'DATE', isPk: '否', fieldDesc: '订单日期' }], fields: [{ fieldName: 'ORDER_DATE', fieldType: 'DATE', fieldDesc: '订单日期，12个月范围过滤', qualityStatus: '异常：部分订单日期为NULL，建议数据清洗' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 1, fieldCount: 3, completeness: 76 }
      },
      'IND_SCM_002': {
        indicatorCode: 'IND_SCM_002',
        indicatorName: '采购及时率',
        bizDefinition: '按时完成的采购订单数占采购订单总数的比例',
        calibers: [
          {
            id: 7, caliberName: '采购及时率口径',
            formula: 'COUNT(按时完成的采购订单) / COUNT(采购订单总数) × 100%',
            tables: [
              { tableName: 'SCM_PURCHASE_ORDER', tableDesc: '采购订单表', qualityStatus: '正常', columns: [{ fieldName: 'PO_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '采购订单ID' }, { fieldName: 'PLAN_DELIVERY_DATE', fieldType: 'DATE', isPk: '否', fieldDesc: '计划交付日期' }, { fieldName: 'ACTUAL_DELIVERY_DATE', fieldType: 'DATE', isPk: '否', fieldDesc: '实际交付日期' }, { fieldName: 'PO_STATUS', fieldType: 'VARCHAR(10)', isPk: '否', fieldDesc: '采购订单状态' }], fields: [{ fieldName: 'PO_ID', fieldType: 'BIGINT', fieldDesc: '采购订单ID，计数维度', qualityStatus: '正常' }, { fieldName: 'PLAN_DELIVERY_DATE', fieldType: 'DATE', fieldDesc: '计划交付日期', qualityStatus: '正常' }, { fieldName: 'ACTUAL_DELIVERY_DATE', fieldType: 'DATE', fieldDesc: '实际交付日期，对比判定是否及时', qualityStatus: '警告：部分远期订单无实际交付日期' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 1, fieldCount: 3, completeness: 72 }
      },
      'IND_FIN_003': {
        indicatorCode: 'IND_FIN_003',
        indicatorName: '毛利率',
        bizDefinition: '毛利与营业收入的比例，反映企业产品或服务的盈利能力',
        calibers: [
          {
            id: 8, caliberName: '标准毛利率口径',
            formula: '(营业收入 - 营业成本) / 营业收入 × 100%',
            tables: [
              { tableName: 'FIN_PROFIT_STATEMENT', tableDesc: '利润表', qualityStatus: '正常', columns: [{ fieldName: 'STATEMENT_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '报表记录ID' }, { fieldName: 'OPERATING_REVENUE', fieldType: 'DECIMAL(18,2)', isPk: '否', fieldDesc: '营业收入' }, { fieldName: 'OPERATING_COST', fieldType: 'DECIMAL(18,2)', isPk: '否', fieldDesc: '营业成本' }, { fieldName: 'STATEMENT_PERIOD', fieldType: 'VARCHAR(6)', isPk: '否', fieldDesc: '报表期间' }], fields: [{ fieldName: 'OPERATING_REVENUE', fieldType: 'DECIMAL(18,2)', fieldDesc: '营业收入，分母项', qualityStatus: '正常' }, { fieldName: 'OPERATING_COST', fieldType: 'DECIMAL(18,2)', fieldDesc: '营业成本，分子扣减项', qualityStatus: '正常' }, { fieldName: 'STATEMENT_PERIOD', fieldType: 'VARCHAR(6)', fieldDesc: '报表期间，统计维度', qualityStatus: '正常' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 1, fieldCount: 3, completeness: 82 }
      },
      'IND_HR_001': {
        indicatorCode: 'IND_HR_001',
        indicatorName: '人均产值',
        bizDefinition: '企业总产值（或营业收入）除以员工总人数，衡量员工生产效率',
        calibers: [
          {
            id: 9, caliberName: '营业收入人均产值口径',
            formula: '营业收入 / 员工平均人数',
            tables: [
              { tableName: 'FIN_PROFIT_STATEMENT', tableDesc: '利润表', qualityStatus: '正常', columns: [{ fieldName: 'STATEMENT_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '报表记录ID' }, { fieldName: 'OPERATING_REVENUE', fieldType: 'DECIMAL(18,2)', isPk: '否', fieldDesc: '营业收入' }, { fieldName: 'STATEMENT_PERIOD', fieldType: 'VARCHAR(6)', isPk: '否', fieldDesc: '报表期间' }], fields: [{ fieldName: 'OPERATING_REVENUE', fieldType: 'DECIMAL(18,2)', fieldDesc: '营业收入，分子项', qualityStatus: '正常' }] },
              { tableName: 'HR_EMPLOYEE', tableDesc: '员工信息表', qualityStatus: '正常', columns: [{ fieldName: 'EMP_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '员工ID' }, { fieldName: 'EMP_STATUS', fieldType: 'VARCHAR(10)', isPk: '否', fieldDesc: '在职状态' }, { fieldName: 'ONBOARD_DATE', fieldType: 'DATE', isPk: '否', fieldDesc: '入职日期' }], fields: [{ fieldName: 'EMP_ID', fieldType: 'BIGINT', fieldDesc: '员工ID，计数维度', qualityStatus: '正常' }, { fieldName: 'EMP_STATUS', fieldType: 'VARCHAR(10)', fieldDesc: '在职状态，仅统计在职', qualityStatus: '警告：试用期员工是否计入需确认' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 1, fieldCount: 3, completeness: 70 }
      },
      'IND_HR_002': {
        indicatorCode: 'IND_HR_002',
        indicatorName: '员工总数',
        bizDefinition: '企业在统计时点的在职员工总人数',
        calibers: [
          {
            id: 10, caliberName: '在职员工统计口径',
            formula: 'COUNT(员工ID) WHERE 在职状态 = "在职"',
            tables: [
              { tableName: 'HR_EMPLOYEE', tableDesc: '员工信息表', qualityStatus: '正常', columns: [{ fieldName: 'EMP_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '员工ID' }, { fieldName: 'EMP_STATUS', fieldType: 'VARCHAR(10)', isPk: '否', fieldDesc: '在职状态' }, { fieldName: 'DEPT_ID', fieldType: 'BIGINT', isPk: '否', fieldDesc: '所属部门ID' }, { fieldName: 'ONBOARD_DATE', fieldType: 'DATE', isPk: '否', fieldDesc: '入职日期' }], fields: [{ fieldName: 'EMP_ID', fieldType: 'BIGINT', fieldDesc: '员工ID，计数主键', qualityStatus: '正常' }, { fieldName: 'EMP_STATUS', fieldType: 'VARCHAR(10)', fieldDesc: '在职状态，过滤条件', qualityStatus: '正常' }, { fieldName: 'DEPT_ID', fieldType: 'BIGINT', fieldDesc: '部门维度，用于分组统计', qualityStatus: '正常' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 1, fieldCount: 3, completeness: 96 }
      },
      'IND_OPS_002': {
        indicatorCode: 'IND_OPS_002',
        indicatorName: '订单完成率',
        bizDefinition: '已完成订单数占订单总量的比例',
        calibers: [
          {
            id: 11, caliberName: '订单完成率标准口径',
            formula: 'COUNT(已完成订单) / COUNT(全部有效订单) × 100%',
            tables: [
              { tableName: 'OPS_ORDER_HEADER', tableDesc: '订单主表', qualityStatus: '正常', columns: [{ fieldName: 'ORDER_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '订单ID' }, { fieldName: 'ORDER_STATUS', fieldType: 'VARCHAR(20)', isPk: '否', fieldDesc: '订单状态' }, { fieldName: 'COMPLETE_TIME', fieldType: 'DATETIME', isPk: '否', fieldDesc: '完成时间' }, { fieldName: 'CREATE_TIME', fieldType: 'DATETIME', isPk: '否', fieldDesc: '创建时间' }], fields: [{ fieldName: 'ORDER_ID', fieldType: 'BIGINT', fieldDesc: '订单ID，分子分母的计数主键', qualityStatus: '正常' }, { fieldName: 'ORDER_STATUS', fieldType: 'VARCHAR(20)', fieldDesc: '订单状态，判定是否已完成', qualityStatus: '正常' }, { fieldName: 'COMPLETE_TIME', fieldType: 'DATETIME', fieldDesc: '完成时间，统计周期过滤', qualityStatus: '警告：部分历史订单完成时间为空' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 1, fieldCount: 3, completeness: 80 }
      },
      'IND_OPS_003': {
        indicatorCode: 'IND_OPS_003',
        indicatorName: '库存周转率',
        bizDefinition: '一定周期内库存周转的次数，用于衡量库存管理效率',
        calibers: [
          {
            id: 12, caliberName: '金额法库存周转率口径',
            formula: '营业成本 / 平均库存金额',
            tables: [
              { tableName: 'FIN_PROFIT_STATEMENT', tableDesc: '利润表', qualityStatus: '正常', columns: [{ fieldName: 'STATEMENT_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '报表记录ID' }, { fieldName: 'OPERATING_COST', fieldType: 'DECIMAL(18,2)', isPk: '否', fieldDesc: '营业成本' }, { fieldName: 'STATEMENT_PERIOD', fieldType: 'VARCHAR(6)', isPk: '否', fieldDesc: '报表期间' }], fields: [{ fieldName: 'OPERATING_COST', fieldType: 'DECIMAL(18,2)', fieldDesc: '营业成本，分子项', qualityStatus: '正常' }] },
              { tableName: 'SCM_INVENTORY_BALANCE', tableDesc: '库存余额表', qualityStatus: '警告', columns: [{ fieldName: 'INV_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '库存记录ID' }, { fieldName: 'INV_AMOUNT', fieldType: 'DECIMAL(18,2)', isPk: '否', fieldDesc: '库存金额' }, { fieldName: 'BALANCE_DATE', fieldType: 'DATE', isPk: '否', fieldDesc: '余额日期' }], fields: [{ fieldName: 'INV_AMOUNT', fieldType: 'DECIMAL(18,2)', fieldDesc: '库存金额，计算均值的基础', qualityStatus: '警告：月末部分SKU盘点未完成，金额有偏差' }, { fieldName: 'BALANCE_DATE', fieldType: 'DATE', fieldDesc: '余额日期，计算期初+期末均值', qualityStatus: '正常' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 1, fieldCount: 3, completeness: 74 }
      },
      'IND_SALES_002': {
        indicatorCode: 'IND_SALES_002',
        indicatorName: '客单价',
        bizDefinition: '每个客户平均消费金额，衡量客户购买力和销售效率',
        calibers: [
          {
            id: 13, caliberName: '单客均价口径',
            formula: '销售额 / 成交客户数',
            tables: [
              { tableName: 'CRM_SALES_ORDER', tableDesc: '销售订单表', qualityStatus: '正常', columns: [{ fieldName: 'ORDER_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '订单ID' }, { fieldName: 'CUST_ID', fieldType: 'BIGINT', isPk: '否', fieldDesc: '客户ID' }, { fieldName: 'ORDER_AMOUNT', fieldType: 'DECIMAL(18,2)', isPk: '否', fieldDesc: '订单金额' }, { fieldName: 'ORDER_STATUS', fieldType: 'VARCHAR(20)', isPk: '否', fieldDesc: '订单状态' }], fields: [{ fieldName: 'ORDER_AMOUNT', fieldType: 'DECIMAL(18,2)', fieldDesc: '订单金额，求和作为分子', qualityStatus: '正常' }, { fieldName: 'CUST_ID', fieldType: 'BIGINT', fieldDesc: '客户ID，去重计数作为分母', qualityStatus: '正常' }, { fieldName: 'ORDER_STATUS', fieldType: 'VARCHAR(20)', fieldDesc: '订单状态，过滤有效成交单', qualityStatus: '正常' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 1, fieldCount: 3, completeness: 86 }
      },
      'IND_CUST_002': {
        indicatorCode: 'IND_CUST_002',
        indicatorName: '新增客户数',
        bizDefinition: '统计周期内首次产生交易或完成注册的客户数量',
        calibers: [
          {
            id: 14, caliberName: '首次成交口径（注册+交易）',
            formula: 'COUNT(DISTINCT 客户ID) WHERE 首次交易日期 IN 统计周期 OR 注册日期 IN 统计周期',
            tables: [
              { tableName: 'CRM_CUSTOMER', tableDesc: '客户信息表', qualityStatus: '正常', columns: [{ fieldName: 'CUST_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '客户ID' }, { fieldName: 'REG_DATE', fieldType: 'DATE', isPk: '否', fieldDesc: '注册日期' }, { fieldName: 'FIRST_TRADE_DATE', fieldType: 'DATE', isPk: '否', fieldDesc: '首次交易日期' }], fields: [{ fieldName: 'CUST_ID', fieldType: 'BIGINT', fieldDesc: '客户ID，去重计数维度', qualityStatus: '正常' }, { fieldName: 'REG_DATE', fieldType: 'DATE', fieldDesc: '注册日期，统计期内判定条件一', qualityStatus: '正常' }, { fieldName: 'FIRST_TRADE_DATE', fieldType: 'DATE', fieldDesc: '首次交易日期，统计期内判定条件二', qualityStatus: '警告：存量客户历史首次交易日期回填不完整' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 1, fieldCount: 3, completeness: 78 }
      },
      'IND_CUST_003': {
        indicatorCode: 'IND_CUST_003',
        indicatorName: '客户流失率',
        bizDefinition: '统计周期末流失客户数占期初客户总数的比例',
        calibers: [
          {
            id: 15, caliberName: '12个月无交易流失口径',
            formula: '流失客户数 / 期初活跃客户数 × 100%，流失定义：连续12个月无交易记录',
            tables: [
              { tableName: 'CRM_CUSTOMER', tableDesc: '客户信息表', qualityStatus: '正常', columns: [{ fieldName: 'CUST_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '客户ID' }, { fieldName: 'CUST_STATUS', fieldType: 'VARCHAR(10)', isPk: '否', fieldDesc: '客户状态' }, { fieldName: 'LAST_TRADE_DATE', fieldType: 'DATE', isPk: '否', fieldDesc: '最近交易日期' }], fields: [{ fieldName: 'CUST_ID', fieldType: 'BIGINT', fieldDesc: '客户ID，计数主键', qualityStatus: '正常' }, { fieldName: 'CUST_STATUS', fieldType: 'VARCHAR(10)', fieldDesc: '客户状态，排除已注销客户', qualityStatus: '警告：部分休眠但未注销客户需人工复核' }, { fieldName: 'LAST_TRADE_DATE', fieldType: 'DATE', fieldDesc: '最近交易日期，判定12个月窗口核心字段', qualityStatus: '正常' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 1, fieldCount: 3, completeness: 75 }
      },
      'IND_SCM_001': {
        indicatorCode: 'IND_SCM_001',
        indicatorName: '供应商总数',
        bizDefinition: '企业在统计时点合作中的供应商总数量',
        calibers: [
          {
            id: 16, caliberName: '有效供应商统计口径',
            formula: 'COUNT(供应商ID) WHERE 合作状态 IN ("合作中","试供")',
            tables: [
              { tableName: 'SCM_SUPPLIER', tableDesc: '供应商主表', qualityStatus: '正常', columns: [{ fieldName: 'SUPP_ID', fieldType: 'BIGINT', isPk: '是', fieldDesc: '供应商ID' }, { fieldName: 'SUPP_NAME', fieldType: 'VARCHAR(200)', isPk: '否', fieldDesc: '供应商名称' }, { fieldName: 'COOP_STATUS', fieldType: 'VARCHAR(20)', isPk: '否', fieldDesc: '合作状态' }, { fieldName: 'SUPP_CATEGORY', fieldType: 'VARCHAR(50)', isPk: '否', fieldDesc: '供应商分类' }], fields: [{ fieldName: 'SUPP_ID', fieldType: 'BIGINT', fieldDesc: '供应商ID，计数主键', qualityStatus: '正常' }, { fieldName: 'COOP_STATUS', fieldType: 'VARCHAR(20)', fieldDesc: '合作状态，过滤有效供应商', qualityStatus: '正常' }, { fieldName: 'SUPP_CATEGORY', fieldType: 'VARCHAR(50)', fieldDesc: '供应商分类，用于分组分析', qualityStatus: '正常' }] }
            ],
            stats: null
          }
        ],
        stats: { definedCount: 1, caliberCount: 1, fieldCount: 3, completeness: 94 }
      }
    }
    vm.loading = false
  },
}

// 工具：扁平化树
function flattenTree(tree) {
  const result = []
  tree.forEach(node => {
    result.push({ ...node, children: undefined })
    if (node.children) result.push(...flattenTree(node.children))
  })
  return result
}

// 工具：模拟编码预览（与后端 MdmCodeEngine.previewCode 算法一致）
// 支持 {PREFIX}{DOMAIN}{SEQ:n}{DATE:n}{RANDOM:n} 占位符
function mockPreviewCode(rule, domain) {
  if (!rule || !rule.rulePattern) return '-'
  let result = rule.rulePattern
  const domainCode = (domain && (domain.domainCode || domain.DOMAIN_CODE)) || ''
  const prefix = rule.prefix || ''
  const seqLen = rule.seqLength || 6
  const currentSeq = rule.currentSeq || 1
  const includeDomain = !!(rule.includeDomain === true || rule.includeDomain === 1)
  const includeDate = !!(rule.includeDate === true || rule.includeDate === 1)
  const dateFormat = rule.dateFormat || 'YYYYMMDD'
  const randomLength = rule.randomLength || 0

  // {PREFIX}
  result = result.replace(/\{PREFIX\}/g, prefix)
  // {DOMAIN}
  result = result.replace(/\{DOMAIN\}/g, includeDomain ? domainCode : '')
  // {SEQ:n}
  result = result.replace(/\{SEQ:(\d+)\}/g, (m, n) => {
    const len = parseInt(n) || seqLen
    return String(currentSeq).padStart(len, '0')
  })
  // {DATE:n} 或 {DATE}
  if (includeDate) {
    const now = new Date()
    let dateStr = ''
    if (dateFormat === 'YYYYMMDD') {
      dateStr = '' + now.getFullYear() +
        String(now.getMonth() + 1).padStart(2, '0') +
        String(now.getDate()).padStart(2, '0')
    } else if (dateFormat === 'yyMMdd') {
      dateStr = String(now.getFullYear()).slice(-2) +
        String(now.getMonth() + 1).padStart(2, '0') +
        String(now.getDate()).padStart(2, '0')
    } else if (dateFormat === 'YYYY') {
      dateStr = '' + now.getFullYear()
    } else if (dateFormat === 'YY') {
      dateStr = String(now.getFullYear()).slice(-2)
    }
    result = result.replace(/\{DATE:?\d*\}/g, dateStr)
  } else {
    result = result.replace(/\{DATE:?\d*\}/g, '')
  }
  // {RANDOM:n}
  result = result.replace(/\{RANDOM:(\d+)\}/g, (m, n) => {
    const len = parseInt(n) || randomLength || 4
    let r = ''
    for (let i = 0; i < len; i++) r += Math.floor(Math.random() * 10)
    return r
  })
  return result
}

// 工具：编辑距离计算名称相似度（与后端 MdmDedupEngine.calculateNameSimilarity 算法一致）
function calcNameSimilarity(s1, s2) {
  if (!s1 || !s2) return 0
  if (s1 === s2) return 1.0
  const a = String(s1).trim().replace(/\s+/g, '').toUpperCase()
  const b = String(s2).trim().replace(/\s+/g, '').toUpperCase()
  if (a === b) return 1.0
  const dp = Array(a.length + 1).fill(null).map(() => Array(b.length + 1).fill(0))
  for (let i = 0; i <= a.length; i++) dp[i][0] = i
  for (let j = 0; j <= b.length; j++) dp[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1), dp[i - 1][j - 1] + cost)
    }
  }
  const distance = dp[a.length][b.length]
  const maxLen = Math.max(a.length, b.length)
  return maxLen > 0 ? 1.0 - distance / maxLen : 1.0
}

// 工具：递归为树节点添加key（用于antd tree）
function addKeys(tree, parentKey = '') {
  return tree.map(node => {
    const key = parentKey ? `${parentKey}-${node.id}` : `${node.id}`
    const result = { ...node, key }
    if (node.children && node.children.length) {
      result.children = addKeys(node.children, key)
    }
    return result
  })
}

// 工具：查找 SubPageLayout 子组件（用于向面板注入mock数据）
function findSubPageLayout(vm) {
  if (vm.$options && vm.$options.components && vm.$options.components.SubPageLayout) {
    // vm本身就是包含SubPageLayout的组件
    const layoutChild = vm.$children.find(c => c.$options.name === 'SubPageLayout')
    if (layoutChild) return layoutChild
  }
  // 遍历子组件查找
  for (const child of (vm.$children || [])) {
    if (child.$options.name === 'SubPageLayout') return child
    const found = findSubPageLayout(child)
    if (found) return found
  }
  return null
}

// 工具：将目录树转为 a-tree-select 所需的 {value,title,key,children} 结构
// 避免 value 为 undefined 导致 ant-design-vue Tree 节点冲突告警
function toTreeSelectData(list) {
  return list.map(item => ({
    key: '' + (item.ID || item.id),
    value: '' + (item.ID || item.id),
    title: item.CATALOG_NAME || item.catalogName || item.title,
    children: item.children && item.children.length ? toTreeSelectData(item.children) : undefined
  }))
}

// 工具：标准条目树构建
function buildStandardItemTree(catalogs, items) {
  function buildNode(cat) {
    var catItems = items.filter(function(it) { return it.catalogId === cat.id })
    var childNodes = (cat.children || []).map(function(child) { return buildNode(child) })
    // 条目节点：挂在当前目录下
    var itemNodes = catItems.map(function(it) {
      return {
        title: it.itemName,
        name: it.itemName,
        key: 'item-' + it.id,
        standardType: it.standardType,
        itemData: it,
        isLeaf: true,
        selectable: true,
        scopedSlots: { title: 'title' }
      }
    })
    return {
      title: cat.catalogName,
      name: cat.catalogName,
      key: 'cat-' + cat.id,
      standardType: cat.children && cat.children.length ? 'CATALOG' : 'SUBCATALOG',
      count: catItems.length,
      scopedSlots: { title: 'title' },
      children: childNodes.concat(itemNodes)
    }
  }
  return catalogs.map(function(cat) { return buildNode(cat) })
}

/**
 * 为页面加载静态演示数据
 * @param {Object} vm - Vue 组件实例 (this)
 * @param {string} pageName - 页面名称，对应 PAGE_LOADERS 中的 key
 * @param {Object} options - 可选参数（如路由参数）
 */
export function loadStaticData(vm, pageName, options = {}) {
  if (!USE_MOCK_DATA) {
    console.log(`[Mock] 静态数据已关闭，跳过 "${pageName}"（将使用生产API数据源）`)
    return
  }
  const loader = PAGE_LOADERS[pageName]
  if (!loader) {
    console.warn(`[Mock] 未找到 "${pageName}" 的静态数据加载器，跳过`)
    return
  }
  try {
    loader(vm, options)
    console.log(`[Mock] "${pageName}" 静态数据加载完成`)
  } catch (e) {
    console.error(`[Mock] "${pageName}" 静态数据加载失败:`, e)
  }
}

/**
 * 判断是否应该使用静态数据（无后端环境）
 */
export function shouldUseMock() {
  return !window.__HAS_BACKEND__ && (location.hostname === 'localhost' || location.hostname === '127.0.0.1')
}

// ==================== Mock 拦截器：风险操作 ====================
// 模拟 PUT /api/form/security/risk-handle/{id}、risk-resolve/{id} 和 POST /sync-risks
// 供 RiskOverviewView 在 USE_MOCK_DATA=true 时调用，避免 HTTP 请求被静默拒绝

/**
 * Mock 拦截：处理风险
 * 模拟 PUT /api/form/security/risk-handle/{id}
 * @param {string|number} id - 风险记录ID
 * @param {string} handler - 处理人
 * @returns {Promise<Object>} 模拟响应
 */
export function mockRiskHandle(id, handler) {
  return new Promise(function(resolve) {
    setTimeout(function() {
      var risk = mock.sourceRiskList.find(function(r) { return r.id === Number(id) })
      if (risk) {
        risk.status = 'IN_PROGRESS'
        risk.handler = handler || '当前用户'
      }
      resolve({
        success: true,
        data: { id: Number(id), status: 'IN_PROGRESS', handler: handler || '当前用户' },
        message: '风险已开始处理'
      })
    }, 200)
  })
}

/**
 * Mock 拦截：解决风险
 * 模拟 PUT /api/form/security/risk-resolve/{id}
 * @param {string|number} id - 风险记录ID
 * @param {string} handler - 处理人
 * @returns {Promise<Object>} 模拟响应
 */
export function mockRiskResolve(id, handler) {
  return new Promise(function(resolve) {
    setTimeout(function() {
      var risk = mock.sourceRiskList.find(function(r) { return r.id === Number(id) })
      if (risk) {
        risk.status = 'RESOLVED'
        risk.handler = handler || '当前用户'
        risk.resolved = true
      }
      resolve({
        success: true,
        data: { id: Number(id), status: 'RESOLVED', handler: handler || '当前用户' },
        message: '风险已解决'
      })
    }, 200)
  })
}

/**
 * Mock 拦截：同步风险
 * 模拟 POST /api/form/security/sync-risks
 * @returns {Promise<Object>} 模拟响应
 */
export function mockSyncRisks() {
  return new Promise(function(resolve) {
    setTimeout(function() {
      resolve({
        success: true,
        data: { syncedCount: 3, message: '同步完成，共生成 3 条风险' },
        message: 'OK'
      })
    }, 300)
  })
}

// ==================== Mock 拦截器：预警规则测试 ====================
// 模拟 POST /api/form/alert-rules/{id}/test
// 字段与后端 AlertRuleService.test() 返回结构保持一致：
//   { ruleId, ruleName, matched, matchedCount, message, testTime,
//     sampleRecord: { tableName, metric, currentValue, threshold, value, operator, status },
//     sampleRecords: [{ tableName, columnName, severity, description }, ...] }
/**
 * Mock 拦截：测试预警规则
 * @param {string|number} id 规则ID
 * @param {Object} rule 规则对象（包含 name 与 conditionJson 字段，用于生成符合规则的测试结果）
 * @returns {Promise<Object>} 模拟响应
 */
export function mockTestAlertRule(id, rule) {
  return new Promise(function(resolve) {
    setTimeout(function() {
      var matched = Math.random() > 0.5
      var matchedCount = matched ? Math.floor(Math.random() * 10) + 1 : 0
      var cond = {}
      try { cond = JSON.parse((rule && rule.conditionJson) || '{}') } catch (_) { /* ignore */ }
      var sampleTable = ['FLIGHT_RECORD', 'ENGINE_TELEMETRY', 'MAINTENANCE_LOG', 'AVIONICS_LOG'][Math.floor(Math.random() * 4)]
      var sampleValue = cond.threshold ? (cond.threshold * (matched ? 1.2 : 0.8)).toFixed(2) : 0
      var sampleRecords = []
      if (matched) {
        var cnt = Math.min(5, matchedCount)
        for (var i = 0; i < cnt; i++) {
          sampleRecords.push({
            tableName: ['FLIGHT_RECORD', 'ENGINE_TELEMETRY', 'MAINTENANCE_LOG', 'AVIONICS_LOG', 'COST_CENTER'][i % 5],
            columnName: 'COL_' + (i + 1),
            severity: ['HIGH', 'CRITICAL', 'MEDIUM', 'LOW', 'HIGH'][i % 5],
            description: '示例命中记录 #' + (i + 1)
          })
        }
      }
      resolve({
        success: true,
        code: 0,
        data: {
          ruleId: Number(id),
          ruleName: (rule && rule.name) || '规则' + id,
          matched: matched,
          matchedCount: matchedCount,
          message: matched ? '规则命中' : '规则未命中',
          testTime: new Date().toISOString().replace('T', ' ').substring(0, 19),
          sampleRecord: {
            tableName: sampleTable,
            metric: cond.metric || '',
            operator: cond.operator || '>',
            currentValue: sampleValue,
            threshold: cond.threshold || 0,
            value: sampleValue,
            status: matched ? 'EXCEEDED' : 'NORMAL'
          },
          sampleRecords: sampleRecords
        },
        message: 'OK'
      })
    }, 200)
  })
}

export { mock as mockData }
