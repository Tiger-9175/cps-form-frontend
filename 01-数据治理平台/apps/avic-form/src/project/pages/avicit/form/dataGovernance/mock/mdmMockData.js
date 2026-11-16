/**
 * MDM 主数据管理 Mock 数据
 *
 * 用于本地运行验证 MDM 核心引擎（编码生成、重复识别、合并）
 * 覆盖场景：
 * 1. 多段编码规则 {PREFIX}{DOMAIN}{SEQ:6}
 * 2. 精确匹配 + 模糊匹配 + 自定义规则匹配
 * 3. 黄金记录合并
 */

// ========== 域数据 ==========

export const mockDomains = [
  {
    id: 1,
    domainCode: 'CUSTOMER',
    domainName: '客户主数据',
    description: '企业客户统一管理，含基本信息、联系方式、信用等级',
    icon: 'team',
    status: 'ENABLED',
    sortOrder: 1,
    createTime: '2026-08-04 10:00:00',
    updateTime: '2026-08-04 10:00:00',
    createBy: 'admin',
    updateBy: 'admin',
    // P0 集成字段
    businessDomainCode: 'CUSTOMER_ENTITY',
    businessDomainName: '客户域',
    securityGradeCode: 'INTERNAL',
    securityGradeName: '内部',
    // P1/P2 预留字段
    metaTableId: 7,
    standardItemId: 201,
    assetCatalogId: 111,  // P2：关联 GB/T 47949 三级分类「客户基础信息」
    assetCatalogName: '客户基础信息'
  },
  {
    id: 2,
    domainCode: 'SUPPLIER',
    domainName: '供应商主数据',
    description: '供应商统一管理，含资质、供货范围、评级',
    icon: 'shop',
    status: 'ENABLED',
    sortOrder: 2,
    createTime: '2026-08-04 10:00:00',
    updateTime: '2026-08-04 10:00:00',
    createBy: 'admin',
    updateBy: 'admin',
    businessDomainCode: 'SUPPLIER_ENTITY',
    businessDomainName: '供应商域',
    securityGradeCode: 'INTERNAL',
    securityGradeName: '内部',
    metaTableId: 11,
    standardItemId: 202,
    assetCatalogId: 121,  // P2：关联「订单主数据」
    assetCatalogName: '订单主数据'
  },
  {
    id: 3,
    domainCode: 'ORG',
    domainName: '组织架构主数据',
    description: '公司组织架构统一管理',
    icon: 'apartment',
    status: 'ENABLED',
    sortOrder: 3,
    createTime: '2026-08-04 10:00:00',
    updateTime: '2026-08-04 10:00:00',
    createBy: 'admin',
    updateBy: 'admin',
    businessDomainCode: 'ORG_ENTITY',
    businessDomainName: '组织域',
    securityGradeCode: 'SECRET',
    securityGradeName: '秘密',
    metaTableId: 17,
    standardItemId: 203,
    assetCatalogId: 131,  // P2：关联「产品主数据」
    assetCatalogName: '产品主数据'
  }
]

// ========== 属性定义 ==========

export const mockAttributes = {
  // 客户域属性
  1: [
    { id: 1, domainId: 1, attrCode: 'name', attrName: '客户名称', dataType: 'STRING', dataLength: 200, isUnique: 1, isMandatory: 1, isKeyAttr: 1, sortOrder: 1, placeholder: '请输入客户全称' },
    { id: 2, domainId: 1, attrCode: 'tax_id', attrName: '统一社会信用代码', dataType: 'STRING', dataLength: 18, isUnique: 1, isMandatory: 1, isKeyAttr: 1, sortOrder: 2, placeholder: '18位统一社会信用代码' },
    { id: 3, domainId: 1, attrCode: 'legal_person', attrName: '法定代表人', dataType: 'STRING', dataLength: 50, isUnique: 0, isMandatory: 1, isKeyAttr: 0, sortOrder: 3 },
    { id: 4, domainId: 1, attrCode: 'registered_capital', attrName: '注册资本(万元)', dataType: 'NUMBER', dataLength: 12, isUnique: 0, isMandatory: 0, isKeyAttr: 0, sortOrder: 4 },
    { id: 5, domainId: 1, attrCode: 'credit_rating', attrName: '信用等级', dataType: 'ENUM', enumValues: 'AAA,AA,A,BBB,BB,B,C', isUnique: 0, isMandatory: 0, isKeyAttr: 0, sortOrder: 5 },
    { id: 6, domainId: 1, attrCode: 'industry', attrName: '所属行业', dataType: 'STRING', dataLength: 100, isUnique: 0, isMandatory: 0, isKeyAttr: 0, sortOrder: 6 },
    { id: 7, domainId: 1, attrCode: 'address', attrName: '注册地址', dataType: 'STRING', dataLength: 500, isUnique: 0, isMandatory: 0, isKeyAttr: 0, sortOrder: 7 },
    { id: 8, domainId: 1, attrCode: 'status', attrName: '客户状态', dataType: 'ENUM', enumValues: '0=活跃,1=暂停,2=注销', isUnique: 0, isMandatory: 1, isKeyAttr: 0, sortOrder: 8, defaultValue: '0' }
  ],
  // 供应商域属性
  2: [
    { id: 9, domainId: 2, attrCode: 'name', attrName: '供应商名称', dataType: 'STRING', dataLength: 200, isUnique: 1, isMandatory: 1, isKeyAttr: 1, sortOrder: 1 },
    { id: 10, domainId: 2, attrCode: 'tax_id', attrName: '统一社会信用代码', dataType: 'STRING', dataLength: 18, isUnique: 1, isMandatory: 1, isKeyAttr: 1, sortOrder: 2 },
    { id: 11, domainId: 2, attrCode: 'supply_category', attrName: '供货类别', dataType: 'STRING', dataLength: 100, isUnique: 0, isMandatory: 1, isKeyAttr: 0, sortOrder: 3 },
    { id: 12, domainId: 2, attrCode: 'rating', attrName: '供应商评级', dataType: 'ENUM', enumValues: 'A,B,C,D', isUnique: 0, isMandatory: 0, isKeyAttr: 0, sortOrder: 4 }
  ],
  // 组织域属性
  3: [
    { id: 13, domainId: 3, attrCode: 'name', attrName: '组织名称', dataType: 'STRING', dataLength: 100, isUnique: 1, isMandatory: 1, isKeyAttr: 1, sortOrder: 1 },
    { id: 14, domainId: 3, attrCode: 'parent_id', attrName: '上级组织ID', dataType: 'NUMBER', dataLength: 19, isUnique: 0, isMandatory: 0, isKeyAttr: 0, sortOrder: 2 },
    { id: 15, domainId: 3, attrCode: 'org_type', attrName: '组织类型', dataType: 'ENUM', enumValues: '0=公司,1=部门,2=小组', isUnique: 0, isMandatory: 1, isKeyAttr: 0, sortOrder: 3 }
  ]
}

// ========== 编码规则 ==========

export const mockCodeRules = {
  // 客户域: {PREFIX}{DOMAIN}{SEQ:6} → CUSCUSTOMER000001
  1: {
    id: 1,
    domainId: 1,
    ruleName: '客户编码规则',
    rulePattern: '{PREFIX}{DOMAIN}{SEQ:6}',
    prefix: 'CUS',
    includeDomain: 1,
    seqLength: 6,
    currentSeq: 5,
    includeDate: 0,
    dateFormat: 'YYYYMMDD',
    randomLength: 0,
    enabled: 1,
    description: '客户主数据编码: CUS + CUSTOMER + 6位序列号'
  },
  // 供应商域: {PREFIX}{DATE:6}{SEQ:4} → SUP2608040001
  2: {
    id: 2,
    domainId: 2,
    ruleName: '供应商编码规则',
    rulePattern: '{PREFIX}{DATE:6}{SEQ:4}',
    prefix: 'SUP',
    includeDomain: 0,
    seqLength: 4,
    currentSeq: 3,
    includeDate: 1,
    dateFormat: 'yyMMdd',
    randomLength: 0,
    enabled: 1,
    description: '供应商主数据编码: SUP + 日期 + 4位序列号'
  },
  // 组织域: {PREFIX}{SEQ:8} → ORG00000001
  3: {
    id: 3,
    domainId: 3,
    ruleName: '组织编码规则',
    rulePattern: '{PREFIX}{SEQ:8}',
    prefix: 'ORG',
    includeDomain: 0,
    seqLength: 8,
    currentSeq: 1,
    includeDate: 0,
    dateFormat: 'YYYYMMDD',
    randomLength: 0,
    enabled: 1,
    description: '组织主数据编码: ORG + 8位序列号'
  }
}

// ========== 主数据记录 ==========
// 包含精确重复、模糊重复（名称相似）、完全唯一的记录

export const mockRecords = [
  // --- 客户域记录 ---
  {
    id: 1,
    domainId: 1,
    recordCode: 'CUSCUSTOMER000001',
    recordName: '北京华夏科技有限公司',
    attributesJson: '{"name":"北京华夏科技有限公司","tax_id":"91110108MA01ABC123","legal_person":"张三","registered_capital":5000,"credit_rating":"AAA","industry":"信息技术","address":"北京市海淀区中关村大街1号","status":"0"}',
    isGolden: 1,
    sourceRecordIds: null,
    version: 1,
    status: 'EFFECTIVE',
    createTime: '2026-08-04 10:05:00',
    updateTime: '2026-08-04 10:05:00',
    createBy: 'admin',
    updateBy: 'admin'
  },
  // 精确重复: 编码相同
  {
    id: 2,
    domainId: 1,
    recordCode: 'CUSCUSTOMER000001',
    recordName: '北京华夏科技有限公司',
    attributesJson: '{"name":"北京华夏科技有限公司","tax_id":"91110108MA01ABC123","legal_person":"张三","registered_capital":5000,"credit_rating":"AAA","industry":"信息技术","address":"北京市海淀区中关村大街1号","status":"0"}',
    isGolden: 1,
    sourceRecordIds: null,
    version: 1,
    status: 'EFFECTIVE',
    createTime: '2026-08-04 10:06:00',
    updateTime: '2026-08-04 10:06:00',
    createBy: 'admin',
    updateBy: 'admin'
  },
  // 模糊重复: 名称高度相似 (1字差异)
  {
    id: 3,
    domainId: 1,
    recordCode: 'CUSCUSTOMER000002',
    recordName: '北京华夏科技有限责任公司',
    attributesJson: '{"name":"北京华夏科技有限责任公司","tax_id":"91110108MA01DEF456","legal_person":"李四","registered_capital":3000,"credit_rating":"AA","industry":"信息技术","address":"北京市海淀区中关村大街2号","status":"0"}',
    isGolden: 1,
    sourceRecordIds: null,
    version: 1,
    status: 'EFFECTIVE',
    createTime: '2026-08-04 10:07:00',
    updateTime: '2026-08-04 10:07:00',
    createBy: 'admin',
    updateBy: 'admin'
  },
  // 模糊重复: 名称相似 (含全角括号差异)
  {
    id: 4,
    domainId: 1,
    recordCode: 'CUSCUSTOMER000003',
    recordName: '北京华夏科技（有限）公司',
    attributesJson: '{"name":"北京华夏科技（有限）公司","tax_id":"91110108MA01XYZ789","legal_person":"王五","registered_capital":2000,"credit_rating":"A","industry":"信息技术","address":"北京市海淀区中关村大街3号","status":"0"}',
    isGolden: 1,
    sourceRecordIds: null,
    version: 1,
    status: 'EFFECTIVE',
    createTime: '2026-08-04 10:08:00',
    updateTime: '2026-08-04 10:08:00',
    createBy: 'admin',
    updateBy: 'admin'
  },
  // 唯一记录: 名称完全不同
  {
    id: 5,
    domainId: 1,
    recordCode: 'CUSCUSTOMER000004',
    recordName: '上海东方贸易股份有限公司',
    attributesJson: '{"name":"上海东方贸易股份有限公司","tax_id":"91310115MA01GHI012","legal_person":"赵六","registered_capital":10000,"credit_rating":"BBB","industry":"贸易","address":"上海市浦东新区世纪大道100号","status":"0"}',
    isGolden: 1,
    sourceRecordIds: null,
    version: 1,
    status: 'EFFECTIVE',
    createTime: '2026-08-04 10:09:00',
    updateTime: '2026-08-04 10:09:00',
    createBy: 'admin',
    updateBy: 'admin'
  },
  // 草稿状态记录
  {
    id: 6,
    domainId: 1,
    recordCode: 'CUSCUSTOMER000005',
    recordName: '深圳创新互联网科技有限公司',
    attributesJson: '{"name":"深圳创新互联网科技有限公司","tax_id":"91440300MA01JKL345","legal_person":"钱七","registered_capital":8000,"credit_rating":"AA","industry":"互联网","address":"深圳市南山区科技园路1号","status":"0"}',
    isGolden: 1,
    sourceRecordIds: null,
    version: 1,
    status: 'DRAFT',
    createTime: '2026-08-04 10:10:00',
    updateTime: '2026-08-04 10:10:00',
    createBy: 'admin',
    updateBy: 'admin'
  },

  // --- 供应商域记录 ---
  {
    id: 7,
    domainId: 2,
    recordCode: 'SUP2608040001',
    recordName: '广州建材供应商有限公司',
    attributesJson: '{"name":"广州建材供应商有限公司","tax_id":"91440101MA01MNO678","supply_category":"建筑材料","rating":"A"}',
    isGolden: 1,
    sourceRecordIds: null,
    version: 1,
    status: 'EFFECTIVE',
    createTime: '2026-08-04 10:11:00',
    updateTime: '2026-08-04 10:11:00',
    createBy: 'admin',
    updateBy: 'admin'
  },
  {
    id: 8,
    domainId: 2,
    recordCode: 'SUP2608040002',
    recordName: '广州建材供应商有限公司',
    attributesJson: '{"name":"广州建材供应商有限公司","tax_id":"91440101MA01PQR901","supply_category":"建筑材料","rating":"B"}',
    isGolden: 1,
    sourceRecordIds: null,
    version: 1,
    status: 'EFFECTIVE',
    createTime: '2026-08-04 10:12:00',
    updateTime: '2026-08-04 10:12:00',
    createBy: 'admin',
    updateBy: 'admin'
  },

  // --- 组织域记录 ---
  {
    id: 9,
    domainId: 3,
    recordCode: 'ORG00000001',
    recordName: '航枢数据科技有限公司',
    attributesJson: '{"name":"航枢数据科技有限公司","parent_id":null,"org_type":"0"}',
    isGolden: 1,
    sourceRecordIds: null,
    version: 1,
    status: 'EFFECTIVE',
    createTime: '2026-08-04 10:13:00',
    updateTime: '2026-08-04 10:13:00',
    createBy: 'admin',
    updateBy: 'admin'
  },
  {
    id: 10,
    domainId: 3,
    recordCode: 'ORG00000002',
    recordName: '航枢数据科技有限公司数据治理部',
    attributesJson: '{"name":"航枢数据科技有限公司数据治理部","parent_id":9,"org_type":"1"}',
    isGolden: 1,
    sourceRecordIds: null,
    version: 1,
    status: 'EFFECTIVE',
    createTime: '2026-08-04 10:14:00',
    updateTime: '2026-08-04 10:14:00',
    createBy: 'admin',
    updateBy: 'admin'
  }
]

// ========== 自定义匹配规则 ==========

export const mockMatchRules = {
  // 客户域匹配规则
  1: [
    {
      id: 1,
      domainId: 1,
      ruleName: '税号精确匹配',
      ruleType: 'EXACT',
      matchAttributes: 'tax_id',
      fuzzyThreshold: 0.85,
      weightConfig: null,
      enabled: 1,
      priority: 1,
      createTime: '2026-08-04 10:00:00'
    },
    {
      id: 2,
      domainId: 1,
      ruleName: '名称+税号加权模糊匹配',
      ruleType: 'FUZZY',
      matchAttributes: 'name,tax_id',
      fuzzyThreshold: 0.80,
      weightConfig: '{"name":0.6,"tax_id":0.4}',
      enabled: 1,
      priority: 2,
      createTime: '2026-08-04 10:00:00'
    }
  ],
  // 供应商域匹配规则
  2: [
    {
      id: 3,
      domainId: 2,
      ruleName: '供应商名称+供货类别精确匹配',
      ruleType: 'EXACT',
      matchAttributes: 'name,supply_category',
      fuzzyThreshold: 0.85,
      weightConfig: null,
      enabled: 1,
      priority: 1,
      createTime: '2026-08-04 10:00:00'
    }
  ],
  3: []
}

// ========== 分发配置 ==========

export const mockDistConfigs = [
  {
    id: 1,
    domainId: 1,
    targetName: 'CRM系统',
    targetType: 'API',
    targetUrl: 'http://crm.example.com/api/customer/sync',
    httpMethod: 'POST',
    headersJson: '{"X-Source":"MDM"}',
    authType: 'BEARER',
    authConfig: '{"token":"crm-token-placeholder"}',
    fileFormat: 'JSON',
    filePath: null,
    autoSync: 1,
    enabled: 1,
    createTime: '2026-08-04 10:00:00'
  },
  {
    id: 2,
    domainId: 1,
    targetName: '数据仓库',
    targetType: 'FILE',
    targetUrl: null,
    httpMethod: null,
    headersJson: null,
    authType: null,
    authConfig: null,
    fileFormat: 'CSV',
    filePath: '/data/mdm_export/customer',
    autoSync: 0,
    enabled: 1,
    createTime: '2026-08-04 10:00:00'
  },
  {
    id: 3,
    domainId: 2,
    targetName: 'ERP系统',
    targetType: 'WEBHOOK',
    targetUrl: 'http://erp.example.com/webhook/supplier',
    httpMethod: 'POST',
    headersJson: null,
    authType: 'API_KEY',
    authConfig: '{"headerName":"X-API-Key","apiKey":"erp-key-placeholder"}',
    fileFormat: 'JSON',
    filePath: null,
    autoSync: 1,
    enabled: 1,
    createTime: '2026-08-04 10:00:00'
  }
]

// ========== 分发日志 ==========

export const mockDistLogs = [
  {
    id: 1,
    configId: 1,
    recordId: 1,
    action: 'CREATE',
    status: 'SUCCESS',
    responseCode: 200,
    responseBody: '{"success":true}',
    errorMsg: null,
    retryCount: 0,
    createTime: '2026-08-04 10:05:01'
  },
  {
    id: 2,
    configId: 1,
    recordId: 3,
    action: 'UPDATE',
    status: 'FAILED',
    responseCode: 500,
    responseBody: '{"error":"internal server error"}',
    errorMsg: 'HTTP 500',
    retryCount: 1,
    createTime: '2026-08-04 10:07:01'
  }
]

// ========== 版本历史 ==========

export const mockRecordVersions = [
  {
    id: 1,
    recordId: 1,
    version: 1,
    attributesJson: '{"name":"北京华夏科技有限公司","tax_id":"91110108MA01ABC123","legal_person":"张三"}',
    changeDesc: '初始创建',
    createTime: '2026-08-04 10:05:00',
    createBy: 'admin'
  }
]

// ========== 合并日志 ==========

export const mockMergeLogs = [
  {
    id: 1,
    domainId: 1,
    sourceRecordId: 2,
    targetRecordId: 1,
    mergeType: 'EXACT_MATCH',
    similarity: 1.0,
    matchRuleDesc: '编码完全相同',
    resolutionJson: '{"name":"target","tax_id":"target"}',
    operator: 'admin',
    createTime: '2026-08-04 10:06:00'
  }
]

// ========== MDM 质量规则（P1：数据质量规则关联）==========
// 覆盖维度：唯一性、完整性、编码校验、波动性
// 规则强度：STRONG(阻断) / WEAK(告警)

export const mockMdmQualityRules = {
  // 客户域质量规则
  1: [
    {
      id: 101, domainId: 1, ruleName: '客户编码唯一性检查', ruleDimension: '唯一性',
      ruleSeverity: 'STRONG', ruleSql: "SELECT COUNT(*) FROM (SELECT record_code FROM mdm_record WHERE domain_id = ${DOMAIN_ID} GROUP BY record_code HAVING COUNT(*) > 1)",
      ruleOperator: 'EQ', ruleThreshold: '0', description: '检查客户主数据编码是否存在重复',
      enabled: 1, lastCheckTime: '2026-08-04 10:30:00', lastCheckStatus: 'PASS'
    },
    {
      id: 102, domainId: 1, ruleName: '客户税号完整性检查', ruleDimension: '完整性',
      ruleSeverity: 'STRONG', ruleSql: "SELECT COUNT(*) FROM mdm_record r JOIN mdm_record_attr a ON r.id = a.record_id WHERE r.domain_id = ${DOMAIN_ID} AND a.attr_code = 'tax_id' AND (a.attr_value IS NULL OR a.attr_value = '')",
      ruleOperator: 'EQ', ruleThreshold: '0', description: '检查客户税号是否为空',
      enabled: 1, lastCheckTime: '2026-08-04 10:30:00', lastCheckStatus: 'PASS'
    },
    {
      id: 103, domainId: 1, ruleName: '客户记录数波动监测', ruleDimension: '波动性',
      ruleSeverity: 'WEAK', ruleSql: "SELECT ABS(COUNT(*) - (SELECT COUNT(*) FROM mdm_record WHERE domain_id = ${DOMAIN_ID} AND update_time < TRUNC(SYSDATE))) FROM mdm_record WHERE domain_id = ${DOMAIN_ID}",
      ruleOperator: 'LT', ruleThreshold: '50', description: '每日客户记录数波动不超过50条',
      enabled: 1, lastCheckTime: '2026-08-04 10:30:00', lastCheckStatus: 'PASS'
    }
  ],
  // 供应商域质量规则
  2: [
    {
      id: 201, domainId: 2, ruleName: '供应商编码格式校验', ruleDimension: '准确性',
      ruleSeverity: 'STRONG', ruleSql: "SELECT COUNT(*) FROM mdm_record WHERE domain_id = ${DOMAIN_ID} AND NOT REGEXP_LIKE(record_code, '^SUP[0-9]{6}[0-9]{4}$')",
      ruleOperator: 'EQ', ruleThreshold: '0', description: '供应商编码必须匹配 SUP+日期+4位序列号格式',
      enabled: 1, lastCheckTime: '2026-08-04 10:30:00', lastCheckStatus: 'PASS'
    },
    {
      id: 202, domainId: 2, ruleName: '供应商供货类别完整性检查', ruleDimension: '完整性',
      ruleSeverity: 'WEAK', ruleSql: "SELECT COUNT(*) FROM mdm_record r JOIN mdm_record_attr a ON r.id = a.record_id WHERE r.domain_id = ${DOMAIN_ID} AND a.attr_code = 'supply_category' AND (a.attr_value IS NULL OR a.attr_value = '')",
      ruleOperator: 'EQ', ruleThreshold: '0', description: '检查供应商供货类别是否为空',
      enabled: 1, lastCheckTime: '2026-08-04 10:30:00', lastCheckStatus: 'WARN'
    }
  ],
  // 组织域质量规则
  3: [
    {
      id: 301, domainId: 3, ruleName: '组织编码唯一性检查', ruleDimension: '唯一性',
      ruleSeverity: 'STRONG', ruleSql: "SELECT COUNT(*) FROM (SELECT record_code FROM mdm_record WHERE domain_id = ${DOMAIN_ID} GROUP BY record_code HAVING COUNT(*) > 1)",
      ruleOperator: 'EQ', ruleThreshold: '0', description: '检查组织架构编码是否存在重复',
      enabled: 1, lastCheckTime: '2026-08-04 10:30:00', lastCheckStatus: 'PASS'
    },
    {
      id: 302, domainId: 3, ruleName: '组织类型枚举值检查', ruleDimension: '准确性',
      ruleSeverity: 'WEAK', ruleSql: "SELECT COUNT(*) FROM mdm_record r JOIN mdm_record_attr a ON r.id = a.record_id WHERE r.domain_id = ${DOMAIN_ID} AND a.attr_code = 'org_type' AND a.attr_value NOT IN ('0','1','2')",
      ruleOperator: 'EQ', ruleThreshold: '0', description: '组织类型必须为 0(公司)/1(部门)/2(小组)',
      enabled: 1, lastCheckTime: '2026-08-04 10:30:00', lastCheckStatus: 'PASS'
    }
  ]
}

// ========== MDM 标准项引用（P1：数据标准引用）==========
// 每个域对应一个 MDM_ENTITY 类型的标准条目

export const mockMdmStandardItems = {
  1: { id: 201, catalogId: 4, itemCode: 'STD_CUSTOMER_001', itemName: '客户主数据标准', standardType: 'NAMING', severity: 'MANDATORY', description: '客户主数据编码规则、属性定义标准', status: 'ACTIVE' },
  2: { id: 202, catalogId: 4, itemCode: 'STD_SUPPLIER_001', itemName: '供应商主数据标准', standardType: 'NAMING', severity: 'MANDATORY', description: '供应商主数据编码规则、属性定义标准', status: 'ACTIVE' },
  3: { id: 203, catalogId: 4, itemCode: 'STD_ORG_001', itemName: '组织架构主数据标准', standardType: 'NAMING', severity: 'MANDATORY', description: '组织架构编码规则、属性定义标准', status: 'ACTIVE' }
}

// ========== 仪表盘汇总 ==========

export const mockDashboardSummary = {
  totalDomains: 3,
  totalRecords: 10,
  totalGolden: 10,
  domainStats: [
    { domainId: 1, domainCode: 'CUSTOMER', domainName: '客户主数据', recordCount: 6, goldenCount: 6 },
    { domainId: 2, domainCode: 'SUPPLIER', domainName: '供应商主数据', recordCount: 2, goldenCount: 2 },
    { domainId: 3, domainCode: 'ORG', domainName: '组织架构主数据', recordCount: 2, goldenCount: 2 }
  ]
}

// ========== Mock 数据加载器 ==========
// 供 MdmDashboard.vue 的 loadStaticData 使用

export function loadMdmMockData(vm, componentName) {
  if (componentName === 'MdmDashboard') {
    vm.domains = mockDomains
    vm.summary = mockDashboardSummary
    vm.loading = false
  }
}

// ========== 源视图 Mock 数据（数据接入层）==========

export const mockSourceViews = {
  // 客户域：从生产主线 CRM 客户表抽取
  1: {
    id: 1,
    domainId: 1,
    viewName: '客户主数据采集视图',
    sourceSql: `SELECT
  c.CUST_CODE       AS cust_code,
  c.CUST_NAME       AS cust_name,
  c.CREDIT_CODE     AS credit_code,
  c.CONTACT_PERSON  AS contact_person,
  c.CONTACT_PHONE   AS contact_phone,
  c.EMAIL           AS email,
  c.ADDRESS         AS address,
  c.CREDIT_LEVEL    AS credit_level
FROM T_CRM_CUSTOMER c
WHERE c.STATUS = 'ACTIVE'`,
    description: '从 CRM 系统客户表抽取在用客户的全部数据要素',
    keyField: 'cust_name',
    lastSyncTime: '2026-08-04 14:30:00',
    lastSyncRowCount: 6,
    lastSyncStatus: 'SUCCESS',
    lastSyncError: null,
    enabled: 1,
    createTime: '2026-08-04 10:00:00',
    updateTime: '2026-08-04 14:30:00',
    createBy: 'admin',
    updateBy: 'admin'
  },
  // 供应商域：从采购系统供应商表抽取
  2: {
    id: 2,
    domainId: 2,
    viewName: '供应商主数据采集视图',
    sourceSql: `SELECT
  s.SUPP_CODE       AS supp_code,
  s.SUPP_NAME       AS supp_name,
  s.LICENSE_NO      AS license_no,
  s.LEGAL_PERSON    AS legal_person,
  s.CONTACT_PHONE   AS contact_phone,
  s.BANK_ACCOUNT    AS bank_account,
  s.SUPP_LEVEL      AS supp_level
FROM T_PUR_SUPPLIER s
WHERE s.STATUS = 'ACTIVE'`,
    description: '从采购系统供应商表抽取在用供应商的全部数据要素',
    keyField: 'supp_name',
    lastSyncTime: null,
    lastSyncRowCount: null,
    lastSyncStatus: null,
    lastSyncError: null,
    enabled: 1,
    createTime: '2026-08-04 10:00:00',
    updateTime: '2026-08-04 10:00:00',
    createBy: 'admin',
    updateBy: 'admin'
  }
}

export const mockFieldMappings = {
  // 客户域源视图的字段映射
  1: [
    { id: 1, sourceViewId: 1, sourceField: 'cust_code',      attrId: 1, attrCode: 'cust_code',      isKeyField: 0, transformExpr: '',    sortOrder: 0 },
    { id: 2, sourceViewId: 1, sourceField: 'cust_name',      attrId: 2, attrCode: 'cust_name',      isKeyField: 1, transformExpr: 'TRIM', sortOrder: 1 },
    { id: 3, sourceViewId: 1, sourceField: 'credit_code',    attrId: 3, attrCode: 'credit_code',    isKeyField: 0, transformExpr: 'UPPER', sortOrder: 2 },
    { id: 4, sourceViewId: 1, sourceField: 'contact_person', attrId: 4, attrCode: 'contact_person', isKeyField: 0, transformExpr: '',    sortOrder: 3 },
    { id: 5, sourceViewId: 1, sourceField: 'contact_phone',  attrId: 5, attrCode: 'contact_phone',  isKeyField: 0, transformExpr: '',    sortOrder: 4 },
    { id: 6, sourceViewId: 1, sourceField: 'email',          attrId: 6, attrCode: 'email',          isKeyField: 0, transformExpr: 'LOWER', sortOrder: 5 },
    { id: 7, sourceViewId: 1, sourceField: 'address',        attrId: 7, attrCode: 'address',        isKeyField: 0, transformExpr: '',    sortOrder: 6 },
    { id: 8, sourceViewId: 1, sourceField: 'credit_level',   attrId: 8, attrCode: 'credit_level',   isKeyField: 0, transformExpr: '',    sortOrder: 7 }
  ],
  // 供应商域源视图的字段映射
  2: [
    { id: 9,  sourceViewId: 2, sourceField: 'supp_code',    attrId: 11, attrCode: 'supp_code',    isKeyField: 0, transformExpr: '',    sortOrder: 0 },
    { id: 10, sourceViewId: 2, sourceField: 'supp_name',    attrId: 12, attrCode: 'supp_name',    isKeyField: 1, transformExpr: 'TRIM', sortOrder: 1 },
    { id: 11, sourceViewId: 2, sourceField: 'license_no',   attrId: 13, attrCode: 'license_no',   isKeyField: 0, transformExpr: 'UPPER', sortOrder: 2 },
    { id: 12, sourceViewId: 2, sourceField: 'legal_person', attrId: 14, attrCode: 'legal_person', isKeyField: 0, transformExpr: '',    sortOrder: 3 },
    { id: 13, sourceViewId: 2, sourceField: 'contact_phone',attrId: 15, attrCode: 'contact_phone',isKeyField: 0, transformExpr: '',    sortOrder: 4 },
    { id: 14, sourceViewId: 2, sourceField: 'bank_account', attrId: 16, attrCode: 'bank_account', isKeyField: 0, transformExpr: '',    sortOrder: 5 },
    { id: 15, sourceViewId: 2, sourceField: 'supp_level',   attrId: 17, attrCode: 'supp_level',   isKeyField: 0, transformExpr: '',    sortOrder: 6 }
  ]
}

export const mockSyncLogs = {
  1: [
    {
      id: 1, sourceViewId: 1, domainId: 1, syncType: 'MANUAL',
      totalRows: 6, insertedRows: 6, updatedRows: 0, skippedRows: 0, failedRows: 0,
      status: 'SUCCESS', errorMsg: null,
      startTime: '2026-08-04 14:30:00', endTime: '2026-08-04 14:30:05', operator: 'admin'
    },
    {
      id: 2, sourceViewId: 1, domainId: 1, syncType: 'MANUAL',
      totalRows: 4, insertedRows: 4, updatedRows: 0, skippedRows: 0, failedRows: 0,
      status: 'SUCCESS', errorMsg: null,
      startTime: '2026-08-04 11:00:00', endTime: '2026-08-04 11:00:02', operator: 'admin'
    }
  ],
  2: []
}

// 源视图 SQL 预览 Mock 数据
export const mockSqlPreviewResults = {
  // 客户域 SQL 预览
  customer: {
    columns: ['CUST_CODE', 'CUST_NAME', 'CREDIT_CODE', 'CONTACT_PERSON', 'CONTACT_PHONE', 'EMAIL', 'ADDRESS', 'CREDIT_LEVEL'],
    rows: [
      { CUST_CODE: 'C001', CUST_NAME: '北京华夏科技有限公司', CREDIT_CODE: '91110100MA01ABC23X', CONTACT_PERSON: '张经理', CONTACT_PHONE: '13800138001', EMAIL: 'zhang@huaxia.com', ADDRESS: '北京市海淀区中关村大街1号', CREDIT_LEVEL: 'A' },
      { CUST_CODE: 'C002', CUST_NAME: '上海东方贸易有限公司', CREDIT_CODE: '91310115MA01DEF45Y', CONTACT_PERSON: '李总',   CONTACT_PHONE: '13900139002', EMAIL: 'li@dongfang.com', ADDRESS: '上海市浦东新区世纪大道100号', CREDIT_LEVEL: 'AA' },
      { CUST_CODE: 'C003', CUST_NAME: '深圳创新科技股份有限公司', CREDIT_CODE: '91440300MA01GHI67Z', CONTACT_PERSON: '王总监', CONTACT_PHONE: '13700137003', EMAIL: 'wang@chuangxin.com', ADDRESS: '深圳市南山区科技园路8号', CREDIT_LEVEL: 'AAA' },
      { CUST_CODE: 'C004', CUST_NAME: '广州物流集团', CREDIT_CODE: '91440100MA01JKL89W', CONTACT_PERSON: '赵主管', CONTACT_PHONE: '13600136004', EMAIL: 'zhao@wuliu.com', ADDRESS: '广州市天河区体育西路66号', CREDIT_LEVEL: 'A' },
      { CUST_CODE: 'C005', CUST_NAME: '成都西部制造有限公司', CREDIT_CODE: '91510100MA01MNO01Q', CONTACT_PERSON: '钱经理', CONTACT_PHONE: '13500135005', EMAIL: 'qian@xibu.com', ADDRESS: '成都市高新区天府大道200号', CREDIT_LEVEL: 'BB' },
      { CUST_CODE: 'C006', CUST_NAME: '杭州电商科技', CREDIT_CODE: '91330100MA01PQR23T', CONTACT_PERSON: '孙总', CONTACT_PHONE: '13400134006', EMAIL: 'sun@dianshang.com', ADDRESS: '杭州市余杭区文一西路998号', CREDIT_LEVEL: 'AA' }
    ],
    rowCount: 6,
    costMs: 45
  },
  // 供应商域 SQL 预览
  supplier: {
    columns: ['SUPP_CODE', 'SUPP_NAME', 'LICENSE_NO', 'LEGAL_PERSON', 'CONTACT_PHONE', 'BANK_ACCOUNT', 'SUPP_LEVEL'],
    rows: [
      { SUPP_CODE: 'S001', SUPP_NAME: '中建集团有限公司',         LICENSE_NO: '91110000MA01AAA12X', LEGAL_PERSON: '周董事长', CONTACT_PHONE: '18800188001', BANK_ACCOUNT: '6222020200112345678', SUPP_LEVEL: 'A' },
      { SUPP_CODE: 'S002', SUPP_NAME: '中铁物资供应股份有限公司', LICENSE_NO: '91110000MA01BBB34Y', LEGAL_PERSON: '吴总裁',   CONTACT_PHONE: '18800188002', BANK_ACCOUNT: '6222020200112345679', SUPP_LEVEL: 'AA' }
    ],
    rowCount: 2,
    costMs: 32
  }
}
