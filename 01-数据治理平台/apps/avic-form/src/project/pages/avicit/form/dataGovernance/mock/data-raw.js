/**
 * 航枢（HangShu）- 静态演示数据集
 * 覆盖所有主要业务模块，用于无后端环境下的前端展示与调试
 * 数据设计遵循航空工业数据治理场景，强调真实感和完整性
 */

// ============================================================
// 工具函数
// ============================================================
const uid = () => Math.random().toString(36).substring(2, 10)
const now = () => new Date().toISOString().replace('T', ' ').substring(0, 19)
const ago = (h) => {
  const d = new Date(Date.now() - h * 3600000)
  return d.toISOString().replace('T', ' ').substring(0, 19)
}

// ============================================================
// 1. 业务域数据
// ============================================================
const businessDomains = [
  { id: 1, code: 'FLIGHT', name: '飞行数据域', description: '涵盖飞行参数、航迹、性能等核心飞行数据', owner: '张建国', sortOrder: 1, children: [
    { id: 11, code: 'FLIGHT_PARAM', name: '飞行参数', description: '飞行过程中的姿态、速度、高度等实时参数', owner: '张建国', sortOrder: 1 }
  ]},
  { id: 2, code: 'ENGINE', name: '发动机数据域', description: '涡轴发动机全生命周期数据', owner: '李明辉', sortOrder: 2, children: [
    { id: 21, code: 'ENGINE_PERF', name: '发动机性能', description: '功率、温度、转速等性能指标', owner: '李明辉', sortOrder: 1 }
  ]},
  { id: 3, code: 'MAINT', name: '维修保障域', description: '定检、修理、备件管理等维修数据', owner: '王海峰', sortOrder: 3, children: [
    { id: 31, code: 'MAINT_PLAN', name: '维修计划', description: '定期检修计划及执行记录', owner: '王海峰', sortOrder: 1 }
  ]},
  { id: 4, code: 'PROD', name: '生产制造域', description: '零部件加工、装配、质检数据', owner: '赵志强', sortOrder: 4, children: [
    { id: 41, code: 'PROD_QUALITY', name: '生产质量', description: '生产过程质量检验数据', owner: '赵志强', sortOrder: 1 }
  ]},
  { id: 5, code: 'HR', name: '人力资源域', description: '人员编制、培训、资质管理', owner: '陈丽华', sortOrder: 5, children: [
    { id: 51, code: 'HR_TRAIN', name: '培训管理', description: '飞行员和技术人员培训记录', owner: '陈丽华', sortOrder: 1 }
  ]},
  { id: 6, code: 'FINANCE', name: '财务数据域', description: '成本核算、预算管理、资产台账', owner: '刘志远', sortOrder: 6, children: [
    { id: 61, code: 'FIN_COST', name: '成本核算', description: '项目成本归集与核算', owner: '刘志远', sortOrder: 1 }
  ]}
]

// ============================================================
// ============ 源头数据层（Source of Truth） ================
// 所有模块视图数据均从源头数据派生
// 通过 status/状态字段驱动数据在模块间流转
// ============================================================

// ============================================================
// 源头 S1. 关系全量表（含所有状态，驱动血缘与关系模块）
// status: APPROVED(已通过，显示在关系配置) / PENDING(待审查，显示在人工审查)
//         REJECTED(已拒绝，不再出现在发现结果) / DELETED(已删除)
// ============================================================
const sourceRelations = [
  { id: 1, childTable: 'FLIGHT_ROUTE', childColumn: 'RECORD_ID', childTablespace: 'FLIGHT_DATA',
    parentTable: 'FLIGHT_RECORD', parentColumn: 'RECORD_ID', parentTablespace: 'FLIGHT_DATA',
    status: 'APPROVED', confidence: 0.92, discoverTime: ago(720),
    creator: '系统发现', isCross: false, remark: '字段类型匹配，高置信度自动入库' },
  { id: 2, childTable: 'MAINTENANCE_LOG', childColumn: 'ENGINE_SN', childTablespace: 'MAINT_DATA',
    parentTable: 'ENGINE_TELEMETRY', parentColumn: 'ENGINE_SN', parentTablespace: 'ENGINE_DATA',
    status: 'APPROVED', confidence: 0.88, discoverTime: ago(480),
    creator: '系统发现', isCross: true, remark: '跨域关联，已人工确认' },
  { id: 3, childTable: 'MAINTENANCE_LOG', childColumn: 'PART_NO', childTablespace: 'MAINT_DATA',
    parentTable: 'PART_INVENTORY', parentColumn: 'PART_NO', parentTablespace: 'MAINT_DATA',
    status: 'PENDING', confidence: 0.55, discoverTime: ago(168),
    creator: '系统发现', isCross: false, remark: '中置信度，待人工审查' },
  { id: 4, childTable: 'COST_CENTER', childColumn: 'LOG_ID', childTablespace: 'FINANCE_DATA',
    parentTable: 'MAINTENANCE_LOG', parentColumn: 'LOG_ID', parentTablespace: 'MAINT_DATA',
    status: 'PENDING', confidence: 0.72, discoverTime: ago(96),
    creator: '系统发现', isCross: true, remark: '跨域关联，待人工确认' },
  { id: 5, childTable: 'QUALITY_INSPECTION', childColumn: 'FLIGHT_NO', childTablespace: 'QUALITY_DATA',
    parentTable: 'FLIGHT_RECORD', parentColumn: 'FLIGHT_NO', parentTablespace: 'FLIGHT_DATA',
    status: 'REJECTED', confidence: 0.48, discoverTime: ago(120),
    creator: '系统发现', isCross: true, remark: '飞行架次号非主键，关系不成立，已拒绝' },
  { id: 6, childTable: 'ENGINE_OVERHAUL', childColumn: 'ENGINE_SN', childTablespace: 'ENGINE_DATA',
    parentTable: 'ENGINE_TELEMETRY', parentColumn: 'ENGINE_SN', parentTablespace: 'ENGINE_DATA',
    status: 'DELETED', confidence: 0.82, discoverTime: ago(360),
    creator: '系统发现', isCross: false, remark: '已删除，表结构调整后不再有效' },
  { id: 7, childTable: 'PILOT_TRAINING', childColumn: 'STAFF_ID', childTablespace: 'TRAIN_DATA',
    parentTable: 'STAFF_CERTIFICATION', parentColumn: 'STAFF_ID', parentTablespace: 'HR_DATA',
    status: 'PENDING', confidence: 0.62, discoverTime: ago(48),
    creator: '系统发现', isCross: true, remark: '人员资质关联，待审查' }
]

// ============================================================
// 源头 S2. 关系操作审计日志（供审查历史+关系操作日志弹窗）
// action: approve/reject/ignore/add/edit/delete/discover
// ============================================================
const sourceRelationsAuditLog = [
  { id: 101, relationId: 1, action: 'discover', operator: '系统', operateTime: ago(720), detail: '系统自动发现关系: FLIGHT_ROUTE.RECORD_ID -> FLIGHT_RECORD.RECORD_ID，置信度0.92' },
  { id: 102, relationId: 1, action: 'approve', operator: '张建国', operateTime: ago(710), remark: '字段类型匹配，确认通过', detail: '审批通过关系ID=1' },
  { id: 103, relationId: 2, action: 'discover', operator: '系统', operateTime: ago(480), detail: '系统自动发现关系: MAINTENANCE_LOG.ENGINE_SN -> ENGINE_TELEMETRY.ENGINE_SN' },
  { id: 104, relationId: 2, action: 'add', operator: '李明辉', operateTime: ago(470), remark: '手动确认跨域发动机关联', detail: '新增并确认关系ID=2' },
  { id: 105, relationId: 5, action: 'discover', operator: '系统', operateTime: ago(120), detail: '系统自动发现关系: QUALITY_INSPECTION.FLIGHT_NO -> FLIGHT_RECORD.FLIGHT_NO' },
  { id: 106, relationId: 5, action: 'reject', operator: '赵志强', operateTime: ago(96), remark: '飞行架次号不是唯一标识，关系不成立', detail: '拒绝关系ID=5' },
  { id: 107, relationId: 3, action: 'discover', operator: '系统', operateTime: ago(168), detail: '系统自动发现关系: MAINTENANCE_LOG.PART_NO -> PART_INVENTORY.PART_NO' },
  { id: 108, relationId: 4, action: 'discover', operator: '系统', operateTime: ago(96), detail: '系统自动发现关系: COST_CENTER.LOG_ID -> MAINTENANCE_LOG.LOG_ID' },
  { id: 109, relationId: 6, action: 'delete', operator: '李明辉', operateTime: ago(48), remark: '表结构调整后失效', detail: '删除关系ID=6' },
  { id: 110, relationId: 7, action: 'discover', operator: '系统', operateTime: ago(48), detail: '系统自动发现关系: PILOT_TRAINING.STAFF_ID -> STAFF_CERTIFICATION.STAFF_ID' }
]

// ============================================================
// 源头 S3. 质量问题全量表（驱动质量模块流转）
// status: OPEN(未修复，显示在问题清单) / FIXED(已修复，计入统计) / IGNORED(已忽略)
// ============================================================
const sourceQualityIssues = [
  { id: 1, issueType: 'DUPLICATE_RATE', ruleType: 'DUPLICATE_RATE', severity: 'HIGH', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'RECORD_ID',
    description: '发现3条重复主键记录', status: 'OPEN', foundTime: ago(48), assignee: '张建国',
    ruleName: '主键唯一性检查', suggestion: '删除或合并重复记录，保留最新数据' },
  { id: 2, issueType: 'NULL_RATE', ruleType: 'NULL_RATE', severity: 'MEDIUM', tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', columnName: 'T4_TEMP',
    description: 'T4温度字段存在1.2%的空值率', status: 'OPEN', foundTime: ago(24), assignee: '李明辉',
    ruleName: '非空约束检查', suggestion: '补充缺失数据或设置默认值' },
  { id: 3, issueType: 'VALUE_RANGE', ruleType: 'VALUE_RANGE', severity: 'LOW', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'FLIGHT_DURATION',
    description: '飞行时长超出合理范围（> 24小时）', status: 'FIXED', foundTime: ago(168), assignee: '张建国',
    ruleName: '数据范围校验', suggestion: '核查异常数据并修正', fixTime: ago(72) },
  { id: 4, issueType: 'DUPLICATE_RATE', ruleType: 'DUPLICATE_RATE', severity: 'HIGH', tableName: 'COST_CENTER', tablespace: 'FINANCE_DATA', columnName: 'COST_ID',
    description: '成本ID存在重复', status: 'FIXED', foundTime: ago(360), assignee: '刘志远',
    ruleName: '唯一约束检查', suggestion: '删除重复记录', fixTime: ago(240) },
  { id: 5, issueType: 'NAMING_CONVENTION', ruleType: 'NAMING_CONVENTION', severity: 'MEDIUM', tableName: 'PART_INVENTORY', tablespace: 'MAINT_DATA', columnName: 'PART_NO',
    description: '件号格式不统一（存在大写/小写混用）', status: 'OPEN', foundTime: ago(12), assignee: '王海峰',
    ruleName: '格式一致性检查', suggestion: '统一为大写格式' },
  { id: 6, issueType: 'MISSING_FK', ruleType: 'MISSING_FK', severity: 'HIGH', tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA', columnName: 'ENGINE_SN',
    description: '存在发动机序列号在遥测表中找不到对应记录', status: 'OPEN', foundTime: ago(6), assignee: '李明辉',
    ruleName: '参照完整性检查', suggestion: '补全缺失的主表数据或清理无效子表数据' }
]

// ============================================================
// 源头 S3b. Schema 监控问题全量表（驱动仪表盘 Schema 监控卡片）
// 与后端 QUALITY_ISSUE 表结构一致，issueType 为 Schema 监控类型：
//   MISSING_FOREIGN_KEY / ORPHAN_TABLE / NAMING_CONVENTION / TYPE_MISMATCH / MISSING_INDEX
// status: OPEN(未修复) / FIXED(已修复) / IGNORED(已忽略)
// 注意：本表与 sourceQualityIssues（数据内容问题）语义不同，
//       仪表盘的 missingFK/orphanTables/issueDistribution 应使用本表，
//       与后端 getMissingFKCount/getOrphanTableCount/getIssueDistribution 口径一致。
// ============================================================
const sourceSchemaIssues = [
  // --- MISSING_FOREIGN_KEY：有隐含外键关系但未配置 APPROVED 关系的表 ---
  { id: 101, issueType: 'MISSING_FOREIGN_KEY', severity: 'HIGH', tableName: 'FLIGHT_ROUTE', tablespace: 'FLIGHT_DATA', columnName: 'RECORD_ID',
    description: 'FLIGHT_ROUTE.RECORD_ID 应指向 FLIGHT_RECORD.RECORD_ID，但表结构未定义外键约束', status: 'OPEN', foundTime: ago(72), assignee: '张建国',
    ruleName: '外键完整性检查', ruleType: 'MISSING_FOREIGN_KEY', suggestion: '在数据库中添加 FK 约束或在关系配置中审批该关系' },
  { id: 102, issueType: 'MISSING_FOREIGN_KEY', severity: 'HIGH', tableName: 'ENGINE_OVERHAUL', tablespace: 'ENGINE_DATA', columnName: 'ENGINE_SN',
    description: 'ENGINE_OVERHAUL.ENGINE_SN 应指向 ENGINE_TELEMETRY.ENGINE_SN，但未配置任何关系', status: 'OPEN', foundTime: ago(60), assignee: '李明辉',
    ruleName: '外键完整性检查', ruleType: 'MISSING_FOREIGN_KEY', suggestion: '在关系配置中新增并审批该关系' },
  { id: 103, issueType: 'MISSING_FOREIGN_KEY', severity: 'MEDIUM', tableName: 'COST_CENTER', tablespace: 'FINANCE_DATA', columnName: 'LOG_ID',
    description: 'COST_CENTER.LOG_ID 应指向 MAINTENANCE_LOG.LOG_ID，关系待审查中', status: 'OPEN', foundTime: ago(48), assignee: '刘志远',
    ruleName: '外键完整性检查', ruleType: 'MISSING_FOREIGN_KEY', suggestion: '尽快审批 PENDING 状态的关系配置' },
  { id: 104, issueType: 'MISSING_FOREIGN_KEY', severity: 'MEDIUM', tableName: 'PILOT_TRAINING', tablespace: 'TRAIN_DATA', columnName: 'STAFF_ID',
    description: 'PILOT_TRAINING.STAFF_ID 应指向 STAFF_CERTIFICATION.STAFF_ID，关系待审查中', status: 'OPEN', foundTime: ago(36), assignee: '陈丽华',
    ruleName: '外键完整性检查', ruleType: 'MISSING_FOREIGN_KEY', suggestion: '尽快审批 PENDING 状态的关系配置' },
  // --- ORPHAN_TABLE：不在任何 APPROVED 关系中的表 ---
  { id: 201, issueType: 'ORPHAN_TABLE', severity: 'HIGH', tableName: 'ENGINE_OVERHAUL', tablespace: 'ENGINE_DATA', columnName: null,
    description: '表 ENGINE_OVERHAUL 未参与任何已审批的表关系，可能为孤立资产', status: 'OPEN', foundTime: ago(72), assignee: '李明辉',
    ruleName: '孤立表检查', ruleType: 'ORPHAN_TABLE', suggestion: '检查该表是否应与其他表建立关联关系' },
  { id: 202, issueType: 'ORPHAN_TABLE', severity: 'MEDIUM', tableName: 'PART_INVENTORY', tablespace: 'MAINT_DATA', columnName: null,
    description: '表 PART_INVENTORY 仅在 PENDING 关系中出现，无已审批关系', status: 'OPEN', foundTime: ago(60), assignee: '王海峰',
    ruleName: '孤立表检查', ruleType: 'ORPHAN_TABLE', suggestion: '审批相关 PENDING 关系或新增关系配置' },
  { id: 203, issueType: 'ORPHAN_TABLE', severity: 'MEDIUM', tableName: 'QUALITY_INSPECTION', tablespace: 'QUALITY_DATA', columnName: null,
    description: '表 QUALITY_INSPECTION 的关联关系已被拒绝，当前为孤立表', status: 'OPEN', foundTime: ago(48), assignee: '赵志强',
    ruleName: '孤立表检查', ruleType: 'ORPHAN_TABLE', suggestion: '重新评估该表与其他表的关联关系' },
  { id: 204, issueType: 'ORPHAN_TABLE', severity: 'LOW', tableName: 'PILOT_TRAINING', tablespace: 'TRAIN_DATA', columnName: null,
    description: '表 PILOT_TRAINING 仅在 PENDING 关系中出现，无已审批关系', status: 'OPEN', foundTime: ago(36), assignee: '陈丽华',
    ruleName: '孤立表检查', ruleType: 'ORPHAN_TABLE', suggestion: '审批相关 PENDING 关系' },
  { id: 205, issueType: 'ORPHAN_TABLE', severity: 'LOW', tableName: 'COST_CENTER', tablespace: 'FINANCE_DATA', columnName: null,
    description: '表 COST_CENTER 仅在 PENDING 关系中出现，无已审批关系', status: 'OPEN', foundTime: ago(24), assignee: '刘志远',
    ruleName: '孤立表检查', ruleType: 'ORPHAN_TABLE', suggestion: '审批相关 PENDING 关系' },
  { id: 206, issueType: 'ORPHAN_TABLE', severity: 'LOW', tableName: 'STAFF_CERTIFICATION', tablespace: 'HR_DATA', columnName: null,
    description: '表 STAFF_CERTIFICATION 仅在 PENDING 关系中作为父表出现，无已审批关系', status: 'OPEN', foundTime: ago(12), assignee: '陈丽华',
    ruleName: '孤立表检查', ruleType: 'ORPHAN_TABLE', suggestion: '审批相关 PENDING 关系' },
  // --- NAMING_CONVENTION：字段名不符合 Oracle 命名规范 ---
  { id: 301, issueType: 'NAMING_CONVENTION', severity: 'LOW', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'pilotName',
    description: '字段 pilotName 使用小写驼峰命名，不符合 Oracle 大写+下划线规范', status: 'OPEN', foundTime: ago(24), assignee: '张建国',
    ruleName: '命名规范检查', ruleType: 'NAMING_CONVENTION', suggestion: '重命名为 PILOT_NAME 并更新相关代码' },
  // --- TYPE_MISMATCH：字段类型与上次快照不一致 ---
  { id: 401, issueType: 'TYPE_MISMATCH', severity: 'MEDIUM', tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', columnName: 'T4_TEMP',
    description: 'T4_TEMP 字段类型由 NUMBER(8,2) 变更为 NUMBER(10,4)，可能影响下游计算', status: 'OPEN', foundTime: ago(12), assignee: '李明辉',
    ruleName: '类型一致性检查', ruleType: 'TYPE_MISMATCH', suggestion: '确认类型变更影响范围并通知下游系统' },
  // --- MISSING_INDEX：高频查询字段缺少索引 ---
  { id: 501, issueType: 'MISSING_INDEX', severity: 'MEDIUM', tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA', columnName: 'ENGINE_SN',
    description: 'MAINTENANCE_LOG.ENGINE_SN 为高频查询字段，但未创建索引', status: 'OPEN', foundTime: ago(48), assignee: '王海峰',
    ruleName: '索引完整性检查', ruleType: 'MISSING_INDEX', suggestion: '为 ENGINE_SN 字段创建 B-Tree 索引' },
  { id: 502, issueType: 'MISSING_INDEX', severity: 'LOW', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'FLIGHT_NO',
    description: 'FLIGHT_RECORD.FLIGHT_NO 为高频查询字段，但未创建索引', status: 'FIXED', foundTime: ago(96), assignee: '张建国',
    ruleName: '索引完整性检查', ruleType: 'MISSING_INDEX', suggestion: '已创建索引', fixTime: ago(72) }
]

// ============================================================
// 源头 S4. 分类分级扫描结果（驱动安全模块流转）
// confirmStatus: PENDING(待确认，显示在扫描结果) / CONFIRMED(已确认) / IGNORED(已忽略)
// ============================================================
const sourceClassificationResults = [
  { id: 1, taskId: 1, tableName: 'FLIGHT_RECORD', columnName: 'PILOT_NAME', matchedRule: '人员姓名识别', matchedGrade: 'INTERNAL', gradeName: '内部', confirmStatus: 'CONFIRMED', scanTime: ago(23), confirmer: '张建国' },
  { id: 2, taskId: 1, tableName: 'ENGINE_TELEMETRY', columnName: 'T4_TEMP', matchedRule: '温度参数识别', matchedGrade: 'CONFIDENTIAL', gradeName: '机密', confirmStatus: 'CONFIRMED', scanTime: ago(23), confirmer: '李明辉' },
  { id: 3, taskId: 1, tableName: 'COST_CENTER', columnName: 'BUDGET_AMOUNT', matchedRule: '金额数据识别', matchedGrade: 'CONFIDENTIAL', gradeName: '机密', confirmStatus: 'PENDING', scanTime: ago(23) },
  { id: 4, taskId: 1, tableName: 'MAINTENANCE_LOG', columnName: 'FAULT_DESC', matchedRule: '故障描述识别', matchedGrade: 'INTERNAL', gradeName: '内部', confirmStatus: 'IGNORED', scanTime: ago(23), confirmer: '王海峰', ignoreReason: '故障描述为内部技术文档，无需分级' },
  { id: 5, taskId: 1, tableName: 'PILOT_TRAINING', columnName: 'MEDICAL_RECORD', matchedRule: '医疗信息识别', matchedGrade: 'CONFIDENTIAL', gradeName: '机密', confirmStatus: 'PENDING', scanTime: ago(23) },
  { id: 6, taskId: 1, tableName: 'FLIGHT_ROUTE', columnName: 'WAYPOINT_LAT', matchedRule: '地理位置识别', matchedGrade: 'SECRET', gradeName: '秘密', confirmStatus: 'CONFIRMED', scanTime: ago(23), confirmer: '张建国' }
]

// ============================================================
// 源头 S5. API定义全量表（驱动数据服务模块）
// status: PENDING(开发中) / APPROVED(审批通过) / PUBLISHED(已发布，可见于API市场)
//         REJECTED(审批拒绝) / DEPRECATED(已弃用)
// ============================================================
const sourceApiDefinitions = [
  { id: 1, apiName: '飞行记录查询', apiPath: '/api/v1/flight/record', status: 'PUBLISHED',
    creatorName: '张建国', createTime: ago(720), totalCalls: 12500, lastCallTime: ago(1),
    method: 'GET', category: '飞行数据', description: '根据飞行架次号等条件查询飞行记录' },
  { id: 2, apiName: '发动机遥测查询', apiPath: '/api/v1/engine/telemetry', status: 'PUBLISHED',
    creatorName: '李明辉', createTime: ago(480), totalCalls: 28600, lastCallTime: ago(0.5),
    method: 'GET', category: '发动机数据', description: '查询发动机运行状态遥测数据' },
  { id: 3, apiName: '维修记录写入', apiPath: '/api/v1/maintenance/log', status: 'PUBLISHED',
    creatorName: '王海峰', createTime: ago(360), totalCalls: 4300, lastCallTime: ago(2),
    method: 'POST', category: '维修保障', description: '写入维修记录数据' },
  { id: 4, apiName: '质量统计报表', apiPath: '/api/v1/quality/report', status: 'PENDING',
    creatorName: '赵志强', createTime: ago(72), totalCalls: 0, lastCallTime: null,
    method: 'GET', category: '生产质量', description: '质量检验统计数据报表接口' },
  { id: 5, apiName: '备件库存批量导出', apiPath: '/api/v1/part/export', status: 'APPROVED',
    creatorName: '王海峰', createTime: ago(240), totalCalls: 120, lastCallTime: ago(24),
    method: 'POST', category: '维修保障', description: '批量导出备件库存数据' },
  { id: 6, apiName: '人员资质查询', apiPath: '/api/v1/hr/cert', status: 'PUBLISHED',
    creatorName: '陈丽华', createTime: ago(168), totalCalls: 2100, lastCallTime: ago(6),
    method: 'GET', category: '人力资源', description: '查询人员资质证书信息' },
  { id: 7, apiName: '成本核算接口', apiPath: '/api/v1/cost/calc', status: 'REJECTED',
    creatorName: '刘志远', createTime: ago(96), totalCalls: 0, lastCallTime: null,
    method: 'POST', category: '财务数据', description: '成本核算计算接口' },
  { id: 8, apiName: '老版飞行日志查询', apiPath: '/api/v1/legacy/flight', status: 'DEPRECATED',
    creatorName: '张建国', createTime: ago(1440), totalCalls: 8500, lastCallTime: ago(720),
    method: 'GET', category: '飞行数据', description: '老版飞行日志查询接口，已弃用' }
]

// ============================================================
// 源头 S6. 变更日志全量表（驱动变更模块）
// status: PENDING(待确认) / CONFIRMED(已确认，显示在变更日志) / REJECTED(已拒绝)
// ============================================================
const sourceChangeLogs = [
  { id: 1, tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', changeType: 'ADD_COLUMN', columnName: 'EMERGENCY_FLAG',
    detail: '新增EMERGENCY_FLAG字段(VARCHAR2(1) DEFAULT \'N\')', changeTime: ago(6),
    status: 'CONFIRMED', confirmedBy: '张建国', confirmTime: ago(5) },
  { id: 2, tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', changeType: 'MODIFY_COLUMN', columnName: 'T4_TEMP',
    detail: 'T4_TEMP字段精度从NUMBER(8,2)调整为NUMBER(10,4)', changeTime: ago(12),
    status: 'CONFIRMED', confirmedBy: '李明辉', confirmTime: ago(10) },
  { id: 3, tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA', changeType: 'ADD_COLUMN', columnName: 'REPAIR_COST',
    detail: '新增REPAIR_COST字段(NUMBER(12,2))记录维修费用', changeTime: ago(24),
    status: 'CONFIRMED', confirmedBy: '王海峰', confirmTime: ago(20) },
  { id: 4, tableName: 'PILOT_TRAINING', tablespace: 'TRAIN_DATA', changeType: 'DROP_COLUMN', columnName: 'OLD_CERT_NO',
    detail: '删除OLD_CERT_NO字段，已被CERT_ID替代', changeTime: ago(48),
    status: 'PENDING' },
  { id: 5, tableName: 'QUALITY_INSPECTION', tablespace: 'QUALITY_DATA', changeType: 'ADD_INDEX', columnName: 'INSPECTION_DATE',
    detail: '新增INSPECTION_DATE字段的BTREE索引', changeTime: ago(72),
    status: 'CONFIRMED', confirmedBy: '赵志强', confirmTime: ago(60) }
]

// ============================================================
// 源头 S7. 权限分配全量表（驱动权限模块）
// status: ACTIVE(有效) / EXPIRING(即将过期) / EXPIRED(已过期)
// ============================================================
const sourcePermissions = [
  { id: 1, tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', permLevel: 'READ_WRITE',
    grantedBy: '张建国', grantTime: ago(2160), expireTime: '2027-01-01', status: 'ACTIVE' },
  { id: 2, tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', permLevel: 'READ',
    grantedBy: '李明辉', grantTime: ago(1440), expireTime: '2026-12-31', status: 'ACTIVE' },
  { id: 3, tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA', permLevel: 'READ_WRITE',
    grantedBy: '王海峰', grantTime: ago(720), expireTime: '2026-08-15', status: 'EXPIRING' },
  { id: 4, tableName: 'QUALITY_INSPECTION', tablespace: 'QUALITY_DATA', permLevel: 'READ',
    grantedBy: '赵志强', grantTime: ago(480), expireTime: '2026-07-01', status: 'EXPIRED' },
  { id: 5, tableName: 'COST_CENTER', tablespace: 'FINANCE_DATA', permLevel: 'READ',
    grantedBy: '刘志远', grantTime: ago(360), expireTime: '2026-09-30', status: 'ACTIVE' },
  { id: 6, tableName: 'PILOT_TRAINING', tablespace: 'TRAIN_DATA', permLevel: 'READ',
    grantedBy: '陈丽华', grantTime: ago(240), expireTime: '2026-07-20', status: 'EXPIRING' }
]

// ============================================================
// 源头 S8. 表信息全量表（驱动元数据管理、资产目录）
// approveStatus: APPROVED(已接入) / PENDING(待接入) / REJECTED(已拒绝)
// lifecycle: PRODUCTION(生产) / UAT(测试) / DEV(开发) / ARCHIVED(归档)
// ============================================================
const sourceTables = [
  { id: 1, tableName: 'FLIGHT_RECORD', tableCnName: '飞行记录表', domainId: 4, domainName: '飞行数据域', domainCode: 'FLIGHT', tablespace: 'FLIGHT_DATA',
    ownerUser: '张建国', updateFrequency: '实时', dataVolume: '120万行', securityCategory: 'ORG_BUSINESS', securityLevel: 'OB-L1',
    description: '记录每次飞行的完整参数数据，包括起降时间、飞行时长、航线等核心信息',
    tags: ['核心表', '高频访问'], createTime: '2025-03-15 08:30:00', updateTime: '2026-07-26 06:00:00',
    rowCount: 1200000, approveStatus: 'APPROVED', lifecycle: 'PRODUCTION', hotScore: 98 },
  { id: 2, tableName: 'ENGINE_TELEMETRY', tableCnName: '发动机遥测数据表', domainId: 5, domainName: '发动机数据域', domainCode: 'ENGINE', tablespace: 'ENGINE_DATA',
    ownerUser: '李明辉', updateFrequency: '每5分钟', dataVolume: '5000万行', securityCategory: 'ORG_BUSINESS', securityLevel: 'OB-L2',
    description: '涡轴发动机运行状态实时遥测数据，包含温度、转速、振动等多维参数',
    tags: ['核心表', '高频写入'], createTime: '2025-01-10 10:00:00', updateTime: '2026-07-26 08:00:00',
    rowCount: 50000000, approveStatus: 'APPROVED', lifecycle: 'PRODUCTION', hotScore: 95 },
  { id: 3, tableName: 'MAINTENANCE_LOG', tableCnName: '维修日志表', domainId: 6, domainName: '维修保障域', domainCode: 'MAINT', tablespace: 'MAINT_DATA',
    ownerUser: '王海峰', updateFrequency: '每日', dataVolume: '8万行', securityCategory: 'ORG_BUSINESS', securityLevel: 'OB-L1',
    description: '记录每次维修任务的详细信息，包括故障描述、维修措施、更换件清单',
    tags: ['业务表'], createTime: '2025-06-20 14:00:00', updateTime: '2026-07-25 18:00:00',
    rowCount: 80000, approveStatus: 'APPROVED', lifecycle: 'PRODUCTION', hotScore: 82 },
  { id: 4, tableName: 'PART_INVENTORY', tableCnName: '备件库存表', domainId: 6, domainName: '维修保障域', domainCode: 'MAINT', tablespace: 'MAINT_DATA',
    ownerUser: '王海峰', updateFrequency: '每日', dataVolume: '1.5万行', securityCategory: 'ORG_BUSINESS', securityLevel: 'OB-L1',
    description: '航材备件的库存信息，包括件号、名称、数量、库位等',
    tags: ['业务表'], createTime: '2025-04-01 09:00:00', updateTime: '2026-07-26 07:00:00',
    rowCount: 15000, approveStatus: 'APPROVED', lifecycle: 'PRODUCTION', hotScore: 72 },
  { id: 5, tableName: 'QUALITY_INSPECTION', tableCnName: '质量检验表', domainId: 1, domainName: '生产制造域', domainCode: 'PROD', tablespace: 'QUALITY_DATA',
    ownerUser: '赵志强', updateFrequency: '每班次', dataVolume: '30万行', securityCategory: 'ORG_BUSINESS', securityLevel: 'OB-L1',
    description: '零部件加工过程中的质量检验记录，含尺寸、材质、无损检测结果',
    tags: ['核心表'], createTime: '2025-02-15 11:00:00', updateTime: '2026-07-26 05:00:00',
    rowCount: 300000, approveStatus: 'APPROVED', lifecycle: 'PRODUCTION', hotScore: 88 },
  { id: 6, tableName: 'PILOT_TRAINING', tableCnName: '飞行员培训记录表', domainId: 8, domainName: '人力资源域', domainCode: 'HR', tablespace: 'TRAIN_DATA',
    ownerUser: '陈丽华', updateFrequency: '每周', dataVolume: '5000行', securityCategory: 'PERSONAL_INFO', securityLevel: 'PI-L2',
    description: '飞行员飞行训练小时数、科目完成情况、考核成绩',
    tags: ['普通表'], createTime: '2025-05-10 08:00:00', updateTime: '2026-07-22 12:00:00',
    rowCount: 5000, approveStatus: 'APPROVED', lifecycle: 'PRODUCTION', hotScore: 60 },
  { id: 7, tableName: 'COST_CENTER', tableCnName: '成本中心表', domainId: 7, domainName: '财务数据域', domainCode: 'FINANCE', tablespace: 'FINANCE_DATA',
    ownerUser: '刘志远', updateFrequency: '每月', dataVolume: '2000行', securityCategory: 'LEGAL_CONTROL', securityLevel: 'LC-L2',
    description: '各成本中心的预算、实际支出、偏差分析数据',
    tags: ['普通表'], createTime: '2025-07-01 10:00:00', updateTime: '2026-07-01 09:00:00',
    rowCount: 2000, approveStatus: 'PENDING', lifecycle: 'UAT', hotScore: 45 },
  { id: 8, tableName: 'FLIGHT_ROUTE', tableCnName: '航线规划表', domainId: 4, domainName: '飞行数据域', domainCode: 'FLIGHT', tablespace: 'FLIGHT_DATA',
    ownerUser: '张建国', updateFrequency: '按需', dataVolume: '800行', securityCategory: 'ORG_BUSINESS', securityLevel: 'OB-L1',
    description: '训练和任务飞行航线规划数据，含航点坐标、高度层等',
    tags: ['核心表'], createTime: '2025-08-20 15:00:00', updateTime: '2026-07-20 10:00:00',
    rowCount: 800, approveStatus: 'APPROVED', lifecycle: 'PRODUCTION', hotScore: 75 },
  { id: 9, tableName: 'ENGINE_OVERHAUL', tableCnName: '发动机大修记录表', domainId: 5, domainName: '发动机数据域', domainCode: 'ENGINE', tablespace: 'ENGINE_DATA',
    ownerUser: '李明辉', updateFrequency: '按需', dataVolume: '300行', securityCategory: 'ORG_BUSINESS', securityLevel: 'OB-L2',
    description: '发动机返厂大修的完整记录，含拆解报告、修理方案、试车数据',
    tags: ['核心表'], createTime: '2025-03-01 09:00:00', updateTime: '2026-06-15 14:00:00',
    rowCount: 300, approveStatus: 'APPROVED', lifecycle: 'PRODUCTION', hotScore: 68 },
  { id: 10, tableName: 'STAFF_CERTIFICATION', tableCnName: '人员资质表', domainId: 8, domainName: '人力资源域', domainCode: 'HR', tablespace: 'TRAIN_DATA',
    ownerUser: '陈丽华', updateFrequency: '每月', dataVolume: '3500行', securityCategory: 'PERSONAL_INFO', securityLevel: 'PI-L2',
    description: '技术人员的资格证书、技能等级、授权范围',
    tags: ['普通表'], createTime: '2025-04-15 10:00:00', updateTime: '2026-07-15 16:00:00',
    rowCount: 3500, approveStatus: 'APPROVED', lifecycle: 'PRODUCTION', hotScore: 55 }
]

// ============================================================
// 源头 S9. 字段信息全量表（驱动表结构浏览、Schema）
// ============================================================
const sourceColumns = [
  // FLIGHT_RECORD (tableId=1)
  { tableId: 1, tableName: 'FLIGHT_RECORD', columnName: 'RECORD_ID', dataType: 'VARCHAR2(36)', nullable: 'N', isPk: 'Y', comment: '记录ID(主键)', ordinalPosition: 1, dataLength: 36 },
  { tableId: 1, tableName: 'FLIGHT_RECORD', columnName: 'FLIGHT_NO', dataType: 'VARCHAR2(20)', nullable: 'N', isPk: 'N', comment: '飞行架次号', ordinalPosition: 2, dataLength: 20 },
  { tableId: 1, tableName: 'FLIGHT_RECORD', columnName: 'AIRCRAFT_NO', dataType: 'VARCHAR2(10)', nullable: 'N', isPk: 'N', comment: '机号', ordinalPosition: 3, dataLength: 10 },
  { tableId: 1, tableName: 'FLIGHT_RECORD', columnName: 'TAKEOFF_TIME', dataType: 'TIMESTAMP', nullable: 'N', isPk: 'N', comment: '起飞时间', ordinalPosition: 4 },
  { tableId: 1, tableName: 'FLIGHT_RECORD', columnName: 'LANDING_TIME', dataType: 'TIMESTAMP', nullable: 'Y', isPk: 'N', comment: '着陆时间', ordinalPosition: 5 },
  { tableId: 1, tableName: 'FLIGHT_RECORD', columnName: 'FLIGHT_DURATION', dataType: 'NUMBER(10,2)', nullable: 'Y', isPk: 'N', comment: '飞行时长(小时)', ordinalPosition: 6 },
  { tableId: 1, tableName: 'FLIGHT_RECORD', columnName: 'MAX_ALTITUDE', dataType: 'NUMBER(10,2)', nullable: 'Y', isPk: 'N', comment: '最大高度(米)', ordinalPosition: 7 },
  { tableId: 1, tableName: 'FLIGHT_RECORD', columnName: 'PILOT_NAME', dataType: 'VARCHAR2(20)', nullable: 'N', isPk: 'N', comment: '飞行员姓名', ordinalPosition: 8, dataLength: 20 },
  { tableId: 1, tableName: 'FLIGHT_RECORD', columnName: 'COPILOT_NAME', dataType: 'VARCHAR2(20)', nullable: 'Y', isPk: 'N', comment: '副驾驶姓名', ordinalPosition: 9, dataLength: 20 },
  { tableId: 1, tableName: 'FLIGHT_RECORD', columnName: 'FLIGHT_PURPOSE', dataType: 'VARCHAR2(50)', nullable: 'Y', isPk: 'N', comment: '飞行目的', ordinalPosition: 10, dataLength: 50 },
  { tableId: 1, tableName: 'FLIGHT_RECORD', columnName: 'WEATHER_COND', dataType: 'VARCHAR2(20)', nullable: 'Y', isPk: 'N', comment: '气象条件', ordinalPosition: 11, dataLength: 20 },
  { tableId: 1, tableName: 'FLIGHT_RECORD', columnName: 'CREATE_TIME', dataType: 'TIMESTAMP', nullable: 'N', isPk: 'N', comment: '创建时间', ordinalPosition: 12 },
  // ENGINE_TELEMETRY (tableId=2)
  { tableId: 2, tableName: 'ENGINE_TELEMETRY', columnName: 'TELEMETRY_ID', dataType: 'VARCHAR2(36)', nullable: 'N', isPk: 'Y', comment: '遥测ID', ordinalPosition: 1, dataLength: 36 },
  { tableId: 2, tableName: 'ENGINE_TELEMETRY', columnName: 'ENGINE_SN', dataType: 'VARCHAR2(20)', nullable: 'N', isPk: 'N', comment: '发动机序列号', ordinalPosition: 2, dataLength: 20 },
  { tableId: 2, tableName: 'ENGINE_TELEMETRY', columnName: 'RECORD_TIME', dataType: 'TIMESTAMP', nullable: 'N', isPk: 'N', comment: '记录时间', ordinalPosition: 3 },
  { tableId: 2, tableName: 'ENGINE_TELEMETRY', columnName: 'NG_SPEED', dataType: 'NUMBER(8,2)', nullable: 'N', isPk: 'N', comment: '燃气发生器转速(%)', ordinalPosition: 4 },
  { tableId: 2, tableName: 'ENGINE_TELEMETRY', columnName: 'NP_SPEED', dataType: 'NUMBER(8,2)', nullable: 'N', isPk: 'N', comment: '动力涡轮转速(%)', ordinalPosition: 5 },
  { tableId: 2, tableName: 'ENGINE_TELEMETRY', columnName: 'T4_TEMP', dataType: 'NUMBER(8,2)', nullable: 'N', isPk: 'N', comment: '涡轮前温度(°C)', ordinalPosition: 6 },
  { tableId: 2, tableName: 'ENGINE_TELEMETRY', columnName: 'OIL_PRESSURE', dataType: 'NUMBER(8,2)', nullable: 'Y', isPk: 'N', comment: '滑油压力(psi)', ordinalPosition: 7 },
  { tableId: 2, tableName: 'ENGINE_TELEMETRY', columnName: 'VIBRATION_X', dataType: 'NUMBER(8,4)', nullable: 'Y', isPk: 'N', comment: '振动X轴(ips)', ordinalPosition: 8 },
  { tableId: 2, tableName: 'ENGINE_TELEMETRY', columnName: 'VIBRATION_Y', dataType: 'NUMBER(8,4)', nullable: 'Y', isPk: 'N', comment: '振动Y轴(ips)', ordinalPosition: 9 },
  { tableId: 2, tableName: 'ENGINE_TELEMETRY', columnName: 'FUEL_FLOW', dataType: 'NUMBER(10,2)', nullable: 'Y', isPk: 'N', comment: '燃油流量(kg/h)', ordinalPosition: 10 },
  { tableId: 2, tableName: 'ENGINE_TELEMETRY', columnName: 'TORQUE', dataType: 'NUMBER(8,2)', nullable: 'N', isPk: 'N', comment: '扭矩(%)', ordinalPosition: 11 },
  // MAINTENANCE_LOG (tableId=3)
  { tableId: 3, tableName: 'MAINTENANCE_LOG', columnName: 'MAINT_ID', dataType: 'VARCHAR2(36)', nullable: 'N', isPk: 'Y', comment: '维修单ID', ordinalPosition: 1, dataLength: 36 },
  { tableId: 3, tableName: 'MAINTENANCE_LOG', columnName: 'AIRCRAFT_NO', dataType: 'VARCHAR2(10)', nullable: 'N', isPk: 'N', comment: '机号', ordinalPosition: 2, dataLength: 10 },
  { tableId: 3, tableName: 'MAINTENANCE_LOG', columnName: 'FAULT_DESC', dataType: 'VARCHAR2(500)', nullable: 'N', isPk: 'N', comment: '故障描述', ordinalPosition: 3, dataLength: 500 },
  { tableId: 3, tableName: 'MAINTENANCE_LOG', columnName: 'MAINT_ACTION', dataType: 'VARCHAR2(500)', nullable: 'Y', isPk: 'N', comment: '维修措施', ordinalPosition: 4, dataLength: 500 },
  { tableId: 3, tableName: 'MAINTENANCE_LOG', columnName: 'MAINT_DATE', dataType: 'DATE', nullable: 'N', isPk: 'N', comment: '维修日期', ordinalPosition: 5 },
  { tableId: 3, tableName: 'MAINTENANCE_LOG', columnName: 'TECHNICIAN', dataType: 'VARCHAR2(20)', nullable: 'N', isPk: 'N', comment: '维修技师', ordinalPosition: 6, dataLength: 20 }
]

// ============================================================
// 源头 S10. 质量检查规则表（驱动检查规则模块）
// ============================================================
const sourceCheckRules = [
  { id: 1, ruleName: '主键唯一性检查', ruleType: 'MISSING_FK', severity: 'HIGH', enabled: 1, tablespaceFilter: '', tableFilter: '', columnPattern: '', checkLogicDesc: '检查表主键值是否唯一，不允许重复', description: '检查表主键值是否唯一，不允许重复', thresholdConfig: '' },
  { id: 2, ruleName: '外键完整性检查', ruleType: 'ORPHAN_TABLE', severity: 'HIGH', enabled: 1, tablespaceFilter: '', tableFilter: '', columnPattern: '', checkLogicDesc: '检查外键引用是否指向存在的主键值', description: '检查外键引用是否指向存在的主键值', thresholdConfig: '' },
  { id: 3, ruleName: '空值率检查', ruleType: 'NULL_RATE', severity: 'MEDIUM', enabled: 1, tablespaceFilter: '', tableFilter: 'FLIGHT_RECORD', columnPattern: '', checkLogicDesc: '非空字段空值率超过5%时告警', description: '非空字段空值率超过5%时告警', thresholdConfig: '{"threshold":5}' },
  { id: 4, ruleName: '数值范围检查', ruleType: 'VALUE_RANGE', severity: 'MEDIUM', enabled: 1, tablespaceFilter: 'ENGINE_DATA', tableFilter: 'ENGINE_TELEMETRY', columnPattern: 'T4_TEMP', checkLogicDesc: '关键参数是否在合理数值范围内', description: '关键参数是否在合理数值范围内', thresholdConfig: '{"min":0,"max":950}' },
  { id: 5, ruleName: '日期格式检查', ruleType: 'NAMING_CONVENTION', severity: 'LOW', enabled: 1, tablespaceFilter: '', tableFilter: '', columnPattern: '', checkLogicDesc: '日期字段格式是否合规', description: '日期字段格式是否合规', thresholdConfig: '' },
  { id: 6, ruleName: '枚举值校验', ruleType: 'TYPE_MISMATCH', severity: 'MEDIUM', enabled: 1, tablespaceFilter: '', tableFilter: '', columnPattern: '', checkLogicDesc: '枚举字段值是否在预定义范围内', description: '枚举字段值是否在预定义范围内', thresholdConfig: '' },
  { id: 7, ruleName: '数据时效检查', ruleType: 'MISSING_INDEX', severity: 'HIGH', enabled: 1, tablespaceFilter: '', tableFilter: 'FLIGHT_RECORD,ENGINE_TELEMETRY', columnPattern: '', checkLogicDesc: '数据更新是否在预期时效内', description: '数据更新是否在预期时效内', thresholdConfig: '' },
  { id: 8, ruleName: '行数监控', ruleType: 'ROW_COUNT', severity: 'MEDIUM', enabled: 1, tablespaceFilter: '', tableFilter: 'MAINTENANCE_LOG', columnPattern: '', checkLogicDesc: '表行数超过阈值时告警', description: '表行数超过阈值时告警', thresholdConfig: '{"threshold":10000000}' },
  { id: 9, ruleName: '重复率监控', ruleType: 'DUPLICATE_RATE', severity: 'MEDIUM', enabled: 1, tablespaceFilter: '', tableFilter: '', columnPattern: 'RECORD_ID', checkLogicDesc: '字段重复值占比超过阈值时告警', description: '字段重复值占比超过阈值时告警', thresholdConfig: '{"threshold":2}' },
  { id: 10, ruleName: '自定义SQL检查', ruleType: 'CUSTOM_SQL', severity: 'HIGH', enabled: 0, tablespaceFilter: '', tableFilter: '', columnPattern: '', checkLogicDesc: '自定义SQL检查结果集每行视为违规', description: '自定义SQL检查', customSql: "SELECT TABLE_NAME FROM ALL_TABLES WHERE TABLESPACE_NAME='SYSTEM'", thresholdConfig: '' },
  { id: 11, ruleName: '跨表一致性', ruleType: 'MISSING_FK', severity: 'MEDIUM', enabled: 0, tablespaceFilter: '', tableFilter: 'MAINTENANCE_LOG,PART_INVENTORY', columnPattern: '', checkLogicDesc: '维修领料与库存扣减是否一致', description: '维修领料与库存扣减是否一致', thresholdConfig: '' }
]

// ============================================================
// 源头 S11. 分级定义表（驱动数据安全-分级管理）
// ============================================================
const sourceClassificationGrades = [
  { id: 1, gradeCode: 'PUBLIC', gradeName: '公开', gradeLevel: 0, riskDesc: '可对外公开的数据，泄露无风险', color: '#10B981', sortOrder: 1 },
  { id: 2, gradeCode: 'INTERNAL', gradeName: '内部', gradeLevel: 1, riskDesc: '企业内部可共享的数据，泄露造成轻微影响', color: '#3B82F6', sortOrder: 2 },
  { id: 3, gradeCode: 'SECRET', gradeName: '秘密', gradeLevel: 2, riskDesc: '仅限授权人员访问，泄露损害企业利益', color: '#F59E0B', sortOrder: 3 },
  { id: 4, gradeCode: 'CONFIDENTIAL', gradeName: '机密', gradeLevel: 3, riskDesc: '核心敏感数据，泄露严重损害企业利益', color: '#EF4444', sortOrder: 4 },
  { id: 5, gradeCode: 'TOP_SECRET', gradeName: '绝密', gradeLevel: 4, riskDesc: '最高级管控数据，泄露造成特别严重损害', color: '#8B0000', sortOrder: 5 }
]

// ============================================================
// 源头 S12. 分级识别规则表（驱动自动分级扫描）
// ============================================================
const sourceClassificationRules = [
  { id: 1, ruleName: '身份证号识别', ruleType: 'COLUMN_NAME_PATTERN', pattern: '.*(ID_CARD|IDCARD|身份证).*', targetGrade: 'SECRET', priority: 1, enabled: true },
  { id: 2, ruleName: '手机号识别', ruleType: 'COLUMN_NAME_PATTERN', pattern: '.*(PHONE|MOBILE|TEL|手机).*', targetGrade: 'INTERNAL', priority: 2, enabled: true },
  { id: 3, ruleName: '发动机参数识别', ruleType: 'TABLE_NAME_PATTERN', pattern: 'ENGINE_.*', targetGrade: 'CONFIDENTIAL', priority: 1, enabled: true },
  { id: 4, ruleName: '财务数据识别', ruleType: 'TABLE_NAME_PATTERN', pattern: '.*(COST|FINANCE|BUDGET).*', targetGrade: 'CONFIDENTIAL', priority: 1, enabled: true },
  { id: 5, ruleName: '人员信息识别', ruleType: 'COLUMN_DATA_PATTERN', pattern: '^[\\u4e00-\\u9fa5]{2,4}$', targetGrade: 'INTERNAL', priority: 3, enabled: false }
]

// ============================================================
// 源头 S14. 标准目录树（驱动数据标准模块）
// ============================================================
const sourceStandardCatalogs = [
  { id: 'std-1', catalogCode: 'BASIC_STD', catalogName: '基础数据标准', parentId: null, status: 'ACTIVE', description: '代码、指标等基础数据的命名、格式、值域标准', createTime: '2026-06-15 09:00', children: [
    { id: 'std-1-1', catalogCode: 'CODE_STD', catalogName: '代码类标准', parentId: 'std-1', status: 'ACTIVE', description: '各类编码、代码的命名和格式规范', createTime: '2026-06-15 09:10' },
    { id: 'std-1-2', catalogCode: 'METRIC_STD', catalogName: '指标类标准', parentId: 'std-1', status: 'ACTIVE', description: '业务指标的统一定义和计算口径', createTime: '2026-06-15 09:20' }
  ]},
  { id: 'std-2', catalogCode: 'BIZ_STD', catalogName: '业务数据标准', parentId: null, status: 'ACTIVE', description: '各业务条线专用的数据标准', createTime: '2026-06-15 10:00', children: [
    { id: 'std-2-1', catalogCode: 'FLIGHT_STD', catalogName: '飞行业务标准', parentId: 'std-2', status: 'ACTIVE', description: '飞行运行业务相关的数据标准', createTime: '2026-06-15 10:10' },
    { id: 'std-2-2', catalogCode: 'MAINT_STD', catalogName: '维修业务标准', parentId: 'std-2', status: 'ACTIVE', description: '维修业务相关的数据标准', createTime: '2026-06-15 10:20' }
  ]},
  { id: 'std-3', catalogCode: 'TECH_STD', catalogName: '技术数据标准', parentId: null, status: 'ACTIVE', description: '数据质量、数据架构等技术层面的标准', createTime: '2026-06-15 11:00' }
]

// ============================================================
// 源头 S15. 标准条目表（驱动数据标准-标准条目）
// ============================================================
const sourceStandardItems = [
  // === 代码类标准 (std-1-1) ===
  { id: 1, itemCode: 'STD_CODE_001', itemName: '机号编码规则', catalogId: 'std-1-1', standardType: 'NAMING', severity: 'MANDATORY', dataType: 'STRING', standardValue: 'LH+4位数字', regexPattern: '^LH\\d{4}$', description: '航空器编号统一编码规则：航空公司二字码+4位数字序号', examples: '合规：LH1234, LH5678\n不合规：LH-1234, lh1234, LH123', status: 'EFFECTIVE', createTime: '2026-06-20 10:00' },
  { id: 2, itemCode: 'STD_CODE_002', itemName: '发动机序列号规则', catalogId: 'std-1-1', standardType: 'NAMING', severity: 'MANDATORY', dataType: 'STRING', standardValue: 'ENG+6位流水号', regexPattern: '^ENG\\d{6}$', description: '发动机序列号编码规范，用于全生命周期追踪', examples: '合规：ENG000123\n不合规：ENG-00123, eng00123', status: 'EFFECTIVE', createTime: '2026-06-20 11:00' },
  { id: 3, itemCode: 'STD_CODE_003', itemName: '工单号编码规则', catalogId: 'std-1-1', standardType: 'FORMAT', severity: 'RECOMMENDED', dataType: 'STRING', standardValue: 'WO+年月+4位流水', regexPattern: '^WO\\d{6}\\d{4}$', description: '维修工单编码格式规范', examples: '合规：WO2026070001', status: 'EFFECTIVE', createTime: '2026-06-21 09:00' },
  // === 指标类标准 (std-1-2) ===
  { id: 4, itemCode: 'STD_METRIC_001', itemName: '飞行时长定义', catalogId: 'std-1-2', standardType: 'BUSINESS', severity: 'MANDATORY', dataType: 'NUMBER', standardValue: '起飞时间~着陆时间间隔（小时，保留1位小数）', description: '从起飞到着陆的时间间隔，单位：小时。滑行时间不计入。', examples: '飞行1小时30分钟 → 1.5小时', status: 'EFFECTIVE', createTime: '2026-06-22 10:00' },
  { id: 5, itemCode: 'STD_METRIC_002', itemName: '正常率计算口径', catalogId: 'std-1-2', standardType: 'BUSINESS', severity: 'MANDATORY', dataType: 'NUMBER', standardValue: '正常航班数/计划航班数×100%', description: '航班正常率的统一定义与计算口径', examples: '计划100班，实际正常95班 → 正常率95%', status: 'EFFECTIVE', createTime: '2026-06-22 11:00' },
  { id: 6, itemCode: 'STD_METRIC_003', itemName: '平均延误时长', catalogId: 'std-1-2', standardType: 'PRECISION', severity: 'RECOMMENDED', dataType: 'NUMBER', standardValue: '延误航班总延误时间/延误航班数（分钟，保留整数）', description: '仅统计延误航班的平均延误时长', examples: '3班延误共120分钟 → 平均40分钟', status: 'EFFECTIVE', createTime: '2026-06-22 14:00' },
  // === 飞行业务标准 (std-2-1) ===
  { id: 7, itemCode: 'STD_FLIGHT_001', itemName: '飞行目的枚举', catalogId: 'std-2-1', standardType: 'DOMAIN', severity: 'MANDATORY', dataType: 'ENUM', standardValue: '客运/货运/调机/训练/公务/其他', regexPattern: '^(客运|货运|调机|训练|公务|其他)$', description: '飞行任务目的的标准枚举值，必须从给定值中选择', examples: '合规：客运, 货运\n不合规：客货混合, 1', status: 'EFFECTIVE', createTime: '2026-06-23 09:00' },
  { id: 8, itemCode: 'STD_FLIGHT_002', itemName: '气象条件枚举', catalogId: 'std-2-1', standardType: 'DOMAIN', severity: 'RECOMMENDED', dataType: 'ENUM', standardValue: '晴/多云/阴/雨/雪/雾/雷暴', description: '起降及航段气象条件标准枚举', examples: '合规：晴, 雷暴\n不合规：晴天, 1', status: 'EFFECTIVE', createTime: '2026-06-23 10:00' },
  { id: 9, itemCode: 'STD_FLIGHT_003', itemName: '航班号格式约束', catalogId: 'std-2-1', standardType: 'FORMAT', severity: 'MANDATORY', dataType: 'STRING', standardValue: '2字航空公司代码+1-4位数字+可选字母', regexPattern: '^[A-Z]{2}\\d{1,4}[A-Z]?$', description: '国际航空运输协会（IATA）航班号标准格式', examples: '合规：LH123, CA1831A\n不合规：lh123, LH-123', status: 'EFFECTIVE', createTime: '2026-06-23 11:00' },
  // === 维修业务标准 (std-2-2) ===
  { id: 10, itemCode: 'STD_MAINT_001', itemName: '维修等级划分', catalogId: 'std-2-2', standardType: 'DOMAIN', severity: 'MANDATORY', dataType: 'ENUM', standardValue: '定检/A检/B检/C检/D检', description: '维修等级标准定义：定检（例行）、A检（500FH）、B检（2000FH）、C检（6000FH）、D检（24000FH）', examples: '合规：A检, C检\n不合规：A, 500FH', status: 'REVIEW', createTime: '2026-06-24 09:00' },
  { id: 11, itemCode: 'STD_MAINT_002', itemName: '检验结果枚举', catalogId: 'std-2-2', standardType: 'DOMAIN', severity: 'MANDATORY', dataType: 'ENUM', standardValue: '合格/不合格/待复检', description: '质量检验结果标准枚举', examples: '合规：合格, 待复检\n不合规：OK, 1', status: 'EFFECTIVE', createTime: '2026-06-24 10:00' },
  { id: 12, itemCode: 'STD_MAINT_003', itemName: '工时精度约束', catalogId: 'std-2-2', standardType: 'PRECISION', severity: 'SUGGESTED', dataType: 'NUMBER', standardValue: '保留1位小数，单位：小时', description: '维修工时记录精度标准', examples: '合规：3.5小时\n不合规：3小时30分, 3.55', status: 'EFFECTIVE', createTime: '2026-06-24 11:00' },
  // === 技术数据标准 (std-3) ===
  { id: 13, itemCode: 'STD_TECH_001', itemName: '数据质量评分标准', catalogId: 'std-3', standardType: 'BUSINESS', severity: 'MANDATORY', dataType: 'NUMBER', standardValue: '6维度加权：质量25+关系20+标准20+分级15+资产10+变更10', description: '数据质量综合评分计算方法，百分制', examples: '6维得分分别为80/70/90/60/80/70 → 加权总分76', status: 'EFFECTIVE', createTime: '2026-06-25 09:00' },
  { id: 14, itemCode: 'STD_TECH_002', itemName: '表名前缀规范', catalogId: 'std-3', standardType: 'NAMING', severity: 'RECOMMENDED', dataType: 'STRING', standardValue: 'T_{业务域缩写}_{描述}', regexPattern: '^T_[A-Z]{2,4}_.+$', description: '业务表命名前缀规范，便于按域识别', examples: '合规：T_FLIGHT_RECORD, T_MAINT_LOG\n不合规：flight_record, T_FLIGHT', status: 'DRAFT', createTime: '2026-06-25 10:00' },
  { id: 15, itemCode: 'STD_TECH_003', itemName: '金额字段精度规范', catalogId: 'std-3', standardType: 'PRECISION', severity: 'MANDATORY', dataType: 'NUMBER', standardValue: 'NUMBER(18,2) 或 NUMBER(18,4)，视币种精度要求', description: '所有金额类字段的数据库精度标准', examples: '人民币用 NUMBER(18,2)，外币用 NUMBER(18,4)', status: 'APPROVED', createTime: '2026-06-25 11:00', elementId: 'DE006', termId: 'T006', dictCode: '' }
]

// ============================================================
// 源头 S16. 预警规则表（驱动预警规则配置）
// ============================================================
const sourceAlertRules = [
  { id: 1, name: '质量问题突增预警', ruleType: 'QUALITY', severity: 'HIGH', conditionJson: '{"metric":"qualityIssueCount","operator":">","threshold":20,"period":"24h"}', enabled: true, notifyChannels: 'EMAIL,WEB', description: '24小时内质量问题数超过20条时告警', updateTime: '2026-07-25 10:30', lastTriggerTime: ago(48), createTime: ago(720) },
  { id: 2, name: '数据时效预警', ruleType: 'QUALITY', severity: 'MEDIUM', conditionJson: '{"metric":"lastUpdateDays","operator":">","threshold":2,"period":"24h"}', enabled: true, notifyChannels: 'WEB', description: '核心表更新时间超过2天未更新时告警', updateTime: '2026-07-23 14:15', lastTriggerTime: ago(6), createTime: ago(360) },
  { id: 3, name: '高风险操作预警', ruleType: 'SECURITY', severity: 'CRITICAL', conditionJson: '{"metric":"securityRiskCount","operator":">","threshold":0,"period":"1h"}', enabled: true, notifyChannels: 'EMAIL,WEB,WECHAT', description: '检测到 DROP TABLE / TRUNCATE 等高风险操作时立即告警', updateTime: '2026-07-24 09:20', lastTriggerTime: ago(2), createTime: ago(480) },
  { id: 4, name: 'API调用量突增', ruleType: 'PERFORMANCE', severity: 'MEDIUM', conditionJson: '{"metric":"apiErrorRate","operator":">","threshold":0.05,"period":"1h"}', enabled: false, notifyChannels: 'WEB', description: 'API错误率超过5%时告警', updateTime: '2026-07-20 16:45', lastTriggerTime: null, createTime: ago(240) },
  { id: 5, name: '权限到期预警', ruleType: 'SECURITY', severity: 'LOW', conditionJson: '{"metric":"permExpireDays","operator":"<=","threshold":7,"period":"24h"}', enabled: true, notifyChannels: 'EMAIL,WEB', description: '用户权限到期前7天告警', updateTime: '2026-07-22 11:00', lastTriggerTime: ago(12), createTime: ago(180) },
  { id: 6, name: '空值率超标预警', ruleType: 'QUALITY', severity: 'HIGH', conditionJson: '{"metric":"nullRate","operator":">","threshold":0.15,"period":"24h"}', enabled: true, notifyChannels: 'EMAIL,WEB', description: '核心字段空值率超过15%时告警', updateTime: '2026-07-21 09:30', lastTriggerTime: ago(24), createTime: ago(300) },
  { id: 7, name: '表数据量异常增长', ruleType: 'PERFORMANCE', severity: 'MEDIUM', conditionJson: '{"metric":"tableSize","operator":">","threshold":10000000,"period":"24h"}', enabled: true, notifyChannels: 'WEB', description: '表数据量单日增长超过1000万行时告警', updateTime: '2026-07-19 15:20', lastTriggerTime: ago(48), createTime: ago(200) },
  { id: 8, name: '标准覆盖率下降预警', ruleType: 'GOVERNANCE', severity: 'LOW', conditionJson: '{"metric":"standardCoverage","operator":"<","threshold":0.9,"period":"30d"}', enabled: false, notifyChannels: 'WEB', description: '标准条目覆盖率低于90%时告警', updateTime: '2026-07-18 10:00', lastTriggerTime: null, createTime: ago(150) },
  { id: 9, name: '治理评分下降预警', ruleType: 'GOVERNANCE', severity: 'HIGH', conditionJson: '{"metric":"governanceScore","operator":"<","threshold":75,"period":"7d"}', enabled: true, notifyChannels: 'EMAIL,WEB,WECHAT', description: '治理综合评分低于75分时告警', updateTime: '2026-07-17 14:30', lastTriggerTime: ago(72), createTime: ago(400) },
  { id: 10, name: '敏感字段未脱敏预警', ruleType: 'SECURITY', severity: 'CRITICAL', conditionJson: '{"metric":"unmaskedSensitiveCount","operator":">","threshold":0,"period":"24h"}', enabled: true, notifyChannels: 'EMAIL,WEB,WECHAT', description: '检测到敏感字段未配置脱敏策略时立即告警', updateTime: '2026-07-16 09:00', lastTriggerTime: ago(3), createTime: ago(360) },
  { id: 11, name: '元数据缺失预警', ruleType: 'GOVERNANCE', severity: 'MEDIUM', conditionJson: '{"metric":"metaMissingRate","operator":">","threshold":0.1,"period":"7d"}', enabled: true, notifyChannels: 'WEB', description: '表注释/字段注释缺失率超过10%时告警', updateTime: '2026-07-15 16:00', lastTriggerTime: ago(96), createTime: ago(280) },
  { id: 12, name: '外键缺失预警', ruleType: 'QUALITY', severity: 'LOW', conditionJson: '{"metric":"missingFkCount","operator":">","threshold":5,"period":"7d"}', enabled: false, notifyChannels: 'WEB', description: '外键缺失数量超过5个时告警', updateTime: '2026-07-14 11:30', lastTriggerTime: null, createTime: ago(120) },
  { id: 13, name: '变更审批超时预警', ruleType: 'GOVERNANCE', severity: 'MEDIUM', conditionJson: '{"metric":"pendingApprovalDays","operator":">","threshold":3,"period":"24h"}', enabled: true, notifyChannels: 'EMAIL,WEB', description: '变更审批待处理超过3天时告警', updateTime: '2026-07-13 10:15', lastTriggerTime: ago(24), createTime: ago(90) },
  { id: 14, name: '重复主键预警', ruleType: 'QUALITY', severity: 'CRITICAL', conditionJson: '{"metric":"duplicatePkCount","operator":">","threshold":0,"period":"24h"}', enabled: true, notifyChannels: 'EMAIL,WEB,WECHAT', description: '检测到主键重复记录时立即告警', updateTime: '2026-07-12 14:45', lastTriggerTime: ago(6), createTime: ago(160) },
  { id: 15, name: '数据采集失败预警', ruleType: 'PERFORMANCE', severity: 'HIGH', conditionJson: '{"metric":"collectFailRate","operator":">","threshold":0.1,"period":"1h"}', enabled: true, notifyChannels: 'EMAIL,WEB', description: '数据采集任务失败率超过10%时告警', updateTime: '2026-07-11 09:30', lastTriggerTime: ago(48), createTime: ago(140) }
]

// ============================================================
// 源头 S17. 业务域表（驱动元数据管理-业务域）
// ============================================================
const sourceBusinessDomains = businessDomains

// ============================================================
// 源头 S18. 订阅表（驱动我的订阅）
// ============================================================
const sourceSubscriptions = [
  { id: 1, tableName: 'FLIGHT_RECORD', tableCnName: '飞行记录表', subscribeType: '结构变更+数据变更', status: 'ACTIVE', subscribeTime: ago(720) },
  { id: 2, tableName: 'ENGINE_TELEMETRY', tableCnName: '发动机遥测数据表', subscribeType: '数据变更', status: 'ACTIVE', subscribeTime: ago(480) },
  { id: 3, tableName: 'MAINTENANCE_LOG', tableCnName: '维修日志表', subscribeType: '结构变更', status: 'ACTIVE', subscribeTime: ago(360) },
  { id: 4, tableName: 'QUALITY_INSPECTION', tableCnName: '质量检验表', subscribeType: '质量预警', status: 'PAUSED', subscribeTime: ago(240) }
]

// ============================================================
// 源头 S19. 消息通知表（驱动消息中心、变更通知、质量预警）
// ============================================================
const sourceNotifications = [
  { id: 1, type: 'CHANGE', title: 'FLIGHT_RECORD 表结构变更通知', content: '字段 MAX_ALTITUDE 类型由 NUMBER(8,2) 调整为 NUMBER(10,2)', readStatus: false, createTime: ago(2) },
  { id: 2, type: 'QUALITY_ALERT', title: '质量问题突增预警', content: 'ENGINE_TELEMETRY 表今日新增8条质量问题，超过近7天均值200%', readStatus: false, createTime: ago(6) },
  { id: 3, type: 'CHANGE', title: 'MAINTENANCE_LOG 新增字段', content: '新增字段 WARRANTY_FLAG (VARCHAR2(1)) 用于标识是否保修期内', readStatus: true, createTime: ago(24) },
  { id: 4, type: 'PERMISSION', title: '权限即将到期提醒', content: '您对 QUALITY_INSPECTION 表的读写权限将在7天后到期', readStatus: false, createTime: ago(48) },
  { id: 5, type: 'API', title: 'API发布通知', content: 'API「发动机遥测数据查询 v2.0」已发布到API市场', readStatus: true, createTime: ago(72) },
  { id: 6, type: 'QUALITY_ALERT', title: '数据时效预警', content: 'PART_INVENTORY 表已超过12小时未更新', readStatus: false, createTime: ago(12) }
]

// ============================================================
// 源头 S20. 质量预警表（QUALITY_ALERT，与后端字段一致）
// 字段：id, ruleId, type, severity, tableName, columnName, title,
//       description, detectedValue, threshold, acknowledged,
//       acknowledgedBy, acknowledgedAt, createdAt, updatedAt
// ============================================================
const sourceQualityAlerts = [
  { id: 1, ruleId: null, type: 'NULL_RATIO', severity: 'HIGH', tableName: 'SYS_ORDER', columnName: 'CUSTOMER_NAME', title: '客户名称空值率超过阈值', description: '客户名称字段空值率达 35%，超过阈值 10%', detectedValue: '35%', threshold: '10%', acknowledged: 0, acknowledgedBy: null, acknowledgedAt: null, createdAt: ago(24), updatedAt: ago(24) },
  { id: 2, ruleId: null, type: 'DUPLICATE', severity: 'CRITICAL', tableName: 'SYS_TRANSACTION', columnName: 'TRANS_ID', title: '交易ID重复数据告警', description: '交易ID字段发现 150 条重复记录', detectedValue: '150', threshold: '0', acknowledged: 0, acknowledgedBy: null, acknowledgedAt: null, createdAt: ago(48), updatedAt: ago(48) },
  { id: 3, ruleId: null, type: 'OUTLIER', severity: 'MEDIUM', tableName: 'SYS_SALARY', columnName: 'AMOUNT', title: '薪资异常值检测', description: '检测到 12 条薪资数据超出正常范围（±3σ）', detectedValue: '12', threshold: '5', acknowledged: 0, acknowledgedBy: null, acknowledgedAt: null, createdAt: ago(72), updatedAt: ago(72) },
  { id: 4, ruleId: null, type: 'FRESHNESS', severity: 'HIGH', tableName: 'SYS_REPORT', columnName: null, title: '报表数据时效性告警', description: '月度报表表上次更新为 36 小时前，超过 24 小时阈值', detectedValue: '36h', threshold: '24h', acknowledged: 1, acknowledgedBy: 'admin', acknowledgedAt: ago(72), createdAt: ago(96), updatedAt: ago(72) },
  { id: 5, ruleId: null, type: 'CONSISTENCY', severity: 'LOW', tableName: 'SYS_USER', columnName: 'DEPT_ID', title: '部门ID关联一致性检查', description: '5 条记录引用了不存在的部门ID', detectedValue: '5', threshold: '0', acknowledged: 0, acknowledgedBy: null, acknowledgedAt: null, createdAt: ago(120), updatedAt: ago(120) },
  { id: 6, ruleId: null, type: 'NULL_RATIO', severity: 'CRITICAL', tableName: 'SYS_CONTRACT', columnName: 'SIGN_DATE', title: '合同签署日期缺失严重', description: '签署日期字段空值率达 80%，严重影响业务', detectedValue: '80%', threshold: '5%', acknowledged: 0, acknowledgedBy: null, acknowledgedAt: null, createdAt: ago(144), updatedAt: ago(144) },
  { id: 7, ruleId: null, type: 'DUPLICATE', severity: 'MEDIUM', tableName: 'SYS_PRODUCT', columnName: 'SKU_CODE', title: '产品SKU重复检查', description: 'SKU编码发现 8 条重复，可能导致库存混乱', detectedValue: '8', threshold: '0', acknowledged: 1, acknowledgedBy: 'admin', acknowledgedAt: ago(168), createdAt: ago(168), updatedAt: ago(168) },
  { id: 8, ruleId: null, type: 'OUTLIER', severity: 'HIGH', tableName: 'SYS_LOG', columnName: 'RESPONSE_TIME', title: '接口响应时间异常', description: '10 条日志响应时间超过 5000ms，平均 200ms', detectedValue: '5000ms', threshold: '2000ms', acknowledged: 0, acknowledgedBy: null, acknowledgedAt: null, createdAt: ago(192), updatedAt: ago(192) }
]

// ============================================================
// ============ 视图派生层（Derived Views） ===================
// 从源头数据按状态过滤派生各模块视图
// ============================================================

// 血缘与关系模块视图派生
const derivedRelationConfigList = sourceRelations.filter(r => r.status === 'APPROVED')
const derivedReviewPendingList = sourceRelations.filter(r => r.status === 'PENDING')
// 审查历史派生视图：将审计日志 join 关系表，映射字段名
const derivedReviewHistoryList = sourceRelationsAuditLog.map(log => {
  const rel = sourceRelations.find(r => r.id === log.relationId) || {}
  return {
    id: log.id,
    relationId: log.relationId,
    childTable: rel.childTable || '',
    childColumn: rel.childColumn || '',
    childTablespace: rel.childTablespace || '',
    parentTable: rel.parentTable || '',
    parentColumn: rel.parentColumn || '',
    parentTablespace: rel.parentTablespace || '',
    isCross: rel.isCross || false,
    action: log.action,
    reviewer: log.operator,
    comment: log.remark || log.detail || '',
    reviewTime: log.operateTime
  }
})
const derivedRelationDiscoveryResult = {
  total: sourceRelations.length,
  autoInserted: sourceRelations.filter(r => r.status === 'APPROVED' && r.confidence > 0.8).length,
  pendingReview: sourceRelations.filter(r => r.status === 'PENDING').length,
  crossSpace: sourceRelations.filter(r => r.isCross === true).length,
  sameSpace: sourceRelations.filter(r => r.isCross === false).length,
  details: sourceRelations.filter(r => r.status !== 'REJECTED').map(r => ({
    ...r,
    action: r.status === 'APPROVED' ? 'AUTO_INSERT' : (r.status === 'PENDING' ? 'PENDING_REVIEW' : r.status)
  }))
}

// 质量模块视图派生
const derivedIssues = sourceQualityIssues.filter(i => i.status === 'OPEN')
const derivedFixedIssues = sourceQualityIssues.filter(i => i.status === 'FIXED')
const derivedQualityDashboardStats = {
  totalIssues: sourceQualityIssues.length,
  openIssues: sourceQualityIssues.filter(i => i.status === 'OPEN').length,
  fixedIssues: sourceQualityIssues.filter(i => i.status === 'FIXED').length,
  fixRate: Math.round(sourceQualityIssues.filter(i => i.status === 'FIXED').length / sourceQualityIssues.length * 100) + '%',
  byType: [
    { type: 'DUPLICATE_RATE', name: '重复率', count: sourceQualityIssues.filter(i => i.issueType === 'DUPLICATE_RATE').length, color: '#EF4444' },
    { type: 'NULL_RATE', name: '空值率', count: sourceQualityIssues.filter(i => i.issueType === 'NULL_RATE').length, color: '#F59E0B' },
    { type: 'VALUE_RANGE', name: '值域范围', count: sourceQualityIssues.filter(i => i.issueType === 'VALUE_RANGE').length, color: '#10B981' },
    { type: 'NAMING_CONVENTION', name: '命名规范', count: sourceQualityIssues.filter(i => i.issueType === 'NAMING_CONVENTION').length, color: '#3B82F6' },
    { type: 'MISSING_FK', name: '外键缺失', count: sourceQualityIssues.filter(i => i.issueType === 'MISSING_FK').length, color: '#8B5CF6' }
  ],
  bySeverity: [
    { severity: 'HIGH', name: '高', count: sourceQualityIssues.filter(i => i.severity === 'HIGH').length, color: '#EF4444' },
    { severity: 'MEDIUM', name: '中', count: sourceQualityIssues.filter(i => i.severity === 'MEDIUM').length, color: '#F59E0B' },
    { severity: 'LOW', name: '低', count: sourceQualityIssues.filter(i => i.severity === 'LOW').length, color: '#10B981' }
  ]
}

// 分类分级模块视图派生
const derivedPendingScanResults = sourceClassificationResults.filter(r => r.confirmStatus === 'PENDING')

// API模块视图派生
const derivedApiManagementList = sourceApiDefinitions
const derivedApiMarketList = sourceApiDefinitions.filter(a => a.status === 'PUBLISHED')
const derivedApiManagementStats = {
  top5: sourceApiDefinitions
    .filter(a => a.totalCalls > 0)
    .sort((a, b) => b.totalCalls - a.totalCalls)
    .slice(0, 5)
    .map(a => ({ apiName: a.apiName, callCount: a.totalCalls, avgDurationMs: Math.floor(30 + Math.random() * 80) }))
}

// 变更模块视图派生
const derivedChangeNotifications = sourceChangeLogs.filter(c => c.status === 'CONFIRMED')
const derivedStructureChanges = sourceChangeLogs.filter(c => c.status === 'PENDING')

// 权限模块视图派生
const derivedMyPermissions = sourcePermissions
const derivedMyPermissionsStats = {
  tableCount: sourcePermissions.length,
  readWriteCount: sourcePermissions.filter(p => p.permLevel === 'READ_WRITE').length,
  expiringCount: sourcePermissions.filter(p => p.status === 'EXPIRING').length,
  expiredCount: sourcePermissions.filter(p => p.status === 'EXPIRED').length
}

// 元数据/资产目录视图派生
const derivedApprovedTables = sourceTables.filter(t => t.approveStatus === 'APPROVED')
const derivedPendingTables = sourceTables.filter(t => t.approveStatus === 'PENDING')
const derivedTablesByDomain = (domainId) => sourceTables.filter(t => t.domainId === domainId)

// 字段视图派生
const derivedColumnsByTable = (tableId) => sourceColumns.filter(c => c.tableId === tableId)
const derivedTableColumnsMap = sourceTables.reduce((acc, t) => {
  acc[t.id] = sourceColumns.filter(c => c.tableId === t.id)
  return acc
}, {})

// 检查规则视图派生
const derivedEnabledCheckRules = sourceCheckRules.filter(r => r.enabled)
const derivedCheckRulesByType = (type) => sourceCheckRules.filter(r => r.ruleType === type)

// 分级分类视图派生
const derivedConfirmedScanResults = sourceClassificationResults.filter(r => r.confirmStatus === 'CONFIRMED')
const derivedIgnoredScanResults = sourceClassificationResults.filter(r => r.confirmStatus === 'IGNORED')

// 标准视图派生
const derivedPublishedStandardItems = sourceStandardItems.filter(s => s.status === 'PUBLISHED')
const derivedStandardItemsByCatalog = (catalogId) => sourceStandardItems.filter(s => s.catalogId === catalogId)

// 预警规则视图派生
const derivedEnabledAlertRules = sourceAlertRules.filter(r => r.enabled)

// 订阅视图派生
const derivedActiveSubscriptions = sourceSubscriptions.filter(s => s.status === 'ACTIVE')

// 消息通知视图派生
const derivedUnreadNotifications = sourceNotifications.filter(n => n.readStatus === false)
const derivedChangeNotificationsList = sourceNotifications.filter(n => n.type === 'CHANGE')
const derivedQualityAlertsList = sourceNotifications.filter(n => n.type === 'QUALITY_ALERT')
const derivedUnreadCount = sourceNotifications.filter(n => n.readStatus === false).length

// ============================================================
// 2. 表/资产目录数据（Wave 5 双轨制消除：tables/tableColumns 已内联至 assetLifecycleData，
//    LIFECYCLE_STAGE_MAP 保留用于 assetLifecycleData 派生）
// ============================================================
const LIFECYCLE_STAGE_MAP = { PRODUCTION: '活跃使用', UAT: '稳定运行', ARCHIVED: '已归档' }

// 默认列信息（未单独定义的表面用）
const defaultColumns = [
  { columnName: 'ID', dataType: 'VARCHAR2(36)', nullable: 'N', isPk: 'Y', comment: '主键ID', ordinalPosition: 1, dataLength: 36 },
  { columnName: 'TABLE_NAME', dataType: 'VARCHAR2(50)', nullable: 'N', isPk: 'N', comment: '表名', ordinalPosition: 2, dataLength: 50 },
  { columnName: 'STATUS', dataType: 'VARCHAR2(10)', nullable: 'Y', isPk: 'N', comment: '状态', ordinalPosition: 3, dataLength: 10 },
  { columnName: 'CREATE_USER', dataType: 'VARCHAR2(20)', nullable: 'Y', isPk: 'N', comment: '创建人', ordinalPosition: 4, dataLength: 20 },
  { columnName: 'CREATE_TIME', dataType: 'TIMESTAMP', nullable: 'N', isPk: 'N', comment: '创建时间', ordinalPosition: 5 },
  { columnName: 'UPDATE_TIME', dataType: 'TIMESTAMP', nullable: 'Y', isPk: 'N', comment: '更新时间', ordinalPosition: 6 },
  { columnName: 'REMARK', dataType: 'VARCHAR2(200)', nullable: 'Y', isPk: 'N', comment: '备注', ordinalPosition: 7, dataLength: 200 }
]

// 预览数据
const previewData = {
  1: Array.from({ length: 12 }, (_, i) => ({
    RECORD_ID: `FL${String(i + 1).padStart(6, '0')}`,
    FLIGHT_NO: `WZ10-${String(2026).padStart(4, '0')}${String(i + 101).padStart(3, '0')}`,
    AIRCRAFT_NO: `LH9${String(5200 + i).padStart(2, '0')}`,
    TAKEOFF_TIME: `2026-07-${String(20 + i % 6).padStart(2, '0')} 0${6 + i % 3}:${String(i * 5 % 60).padStart(2, '0')}:00`,
    LANDING_TIME: `2026-07-${String(20 + i % 6).padStart(2, '0')} 0${8 + i % 3}:${String(i * 7 % 60).padStart(2, '0')}:00`,
    FLIGHT_DURATION: (1.5 + Math.random() * 2).toFixed(1),
    MAX_ALTITUDE: Math.floor(3000 + Math.random() * 3000),
    PILOT_NAME: ['李志强', '王建国', '赵明辉', '陈永刚'][i % 4],
    COPILOT_NAME: ['刘伟', '孙浩', '周磊'][i % 3],
    FLIGHT_PURPOSE: ['战备训练', '技术考核', '转场飞行', '试飞验证'][i % 4],
    WEATHER_COND: ['晴', '多云', '阴'][i % 3],
    CREATE_TIME: ago(24 - i * 2)
  }))
}

// ============================================================
// 3. 数据质量模块
// ============================================================
const qualityStats = {
  open: 23, fixed: 156, ignored: 12, total: 191
}

const qualityLastCheck = {
  time: ago(2), issuesFound: 8, status: 'COMPLETED'
}

const qualityByType = [
  { name: '完整性', value: 45, color: '#2563EB' },
  { name: '准确性', value: 38, color: '#059669' },
  { name: '一致性', value: 52, color: '#F59E0B' },
  { name: '时效性', value: 28, color: '#EF4444' },
  { name: '唯一性', value: 18, color: '#8B5CF6' },
  { name: '规范性', value: 10, color: '#06B6D4' }
]

const qualityBySeverity = [
  { name: '严重', value: 23, color: '#EF4444' },
  { name: '警告', value: 68, color: '#F59E0B' },
  { name: '建议', value: 100, color: '#2563EB' }
]

const qualityByRule = [
  { ruleName: '主键唯一性检查', passRate: 98.5, totalChecks: 12000 },
  { ruleName: '外键完整性检查', passRate: 95.2, totalChecks: 8500 },
  { ruleName: '空值率检查', passRate: 92.8, totalChecks: 20000 },
  { ruleName: '数值范围检查', passRate: 99.1, totalChecks: 15000 },
  { ruleName: '日期格式检查', passRate: 97.3, totalChecks: 6200 },
  { ruleName: '枚举值校验', passRate: 94.6, totalChecks: 9800 }
]

const qualityTrend = Array.from({ length: 30 }, (_, i) => ({
  date: `07-${String(i + 1).padStart(2, '0')}`,
  passRate: Math.floor(92 + Math.random() * 7),
  issueCount: Math.floor(Math.random() * 15)
}))

// 质量检查任务历史（V3.0.3 驾驶舱用）
const qualityCheckTasks = [
  { id: 'T001', taskName: 'FLIGHT_RECORD 全量质量检查', scopeType: '全表', checkMode: 'FULL', status: 'COMPLETED',
    issuesFound: 8, totalRules: 12, completedRules: 12, operator: 'admin', createTime: ago(2), endTime: ago(2) },
  { id: 'T002', taskName: 'ENGINE_TELEMETRY 外键完整性检查', scopeType: '单表', checkMode: 'INCREMENT', status: 'COMPLETED',
    issuesFound: 3, totalRules: 5, completedRules: 5, operator: 'admin', createTime: ago(8), endTime: ago(8) },
  { id: 'T003', taskName: 'QUALITY_INSPECTION 空值检查', scopeType: '单表', checkMode: 'FULL', status: 'COMPLETED',
    issuesFound: 12, totalRules: 8, completedRules: 8, operator: 'qa_user', createTime: ago(24), endTime: ago(24) },
  { id: 'T004', taskName: '全库周质量巡检', scopeType: '全库', checkMode: 'FULL', status: 'COMPLETED',
    issuesFound: 23, totalRules: 45, completedRules: 45, operator: 'system', createTime: ago(72), endTime: ago(70) },
  { id: 'T005', taskName: 'MAINTENANCE_LOG 数据范围检查', scopeType: '单表', checkMode: 'INCREMENT', status: 'FAILED',
    issuesFound: 0, totalRules: 6, completedRules: 3, operator: 'qa_user', createTime: ago(96), endTime: ago(95) },
  { id: 'T006', taskName: 'FLIGHT_RECORD 格式一致性检查', scopeType: '单表', checkMode: 'FULL', status: 'COMPLETED',
    issuesFound: 5, totalRules: 10, completedRules: 10, operator: 'admin', createTime: ago(168), endTime: ago(167) },
  { id: 'T007', taskName: '全库月度质量报告', scopeType: '全库', checkMode: 'FULL', status: 'COMPLETED',
    issuesFound: 41, totalRules: 45, completedRules: 45, operator: 'system', createTime: ago(360), endTime: ago(358) },
  { id: 'T008', taskName: 'ENGINE_TELEMETRY 枚举值校验', scopeType: '单表', checkMode: 'INCREMENT', status: 'COMPLETED',
    issuesFound: 2, totalRules: 4, completedRules: 4, operator: 'qa_user', createTime: ago(480), endTime: ago(479) }
]

const checkRules = [
  { id: 1, ruleCode: 'CHK_PK_UNIQUE', ruleName: '主键唯一性检查', ruleType: 'UNIQUENESS', severity: 'MANDATORY',
    targetTable: 'FLIGHT_RECORD', checkLogic: 'COUNT DISTINCT', status: 'ENABLED', lastRunTime: ago(6), lastResult: 'PASS' },
  { id: 2, ruleCode: 'CHK_FK_INTEGRITY', ruleName: '外键完整性检查', ruleType: 'INTEGRITY', severity: 'MANDATORY',
    targetTable: 'ENGINE_TELEMETRY', checkLogic: 'LEFT JOIN NULL', status: 'ENABLED', lastRunTime: ago(6), lastResult: 'PASS' },
  { id: 3, ruleCode: 'CHK_NOTNULL', ruleName: '必填字段空值检查', ruleType: 'COMPLETENESS', severity: 'MANDATORY',
    targetTable: 'FLIGHT_RECORD', checkLogic: 'IS NULL COUNT', status: 'ENABLED', lastRunTime: ago(6), lastResult: 'FAIL' },
  { id: 4, ruleCode: 'CHK_DATE_RANGE', ruleName: '日期范围合理性', ruleType: 'ACCURACY', severity: 'WARNING',
    targetTable: 'FLIGHT_RECORD', checkLogic: 'DATE BETWEEN', status: 'ENABLED', lastRunTime: ago(12), lastResult: 'PASS' },
  { id: 5, ruleCode: 'CHK_TEMP_RANGE', ruleName: '温度值域检查', ruleType: 'ACCURACY', severity: 'MANDATORY',
    targetTable: 'ENGINE_TELEMETRY', checkLogic: 'VALUE RANGE', status: 'ENABLED', lastRunTime: ago(6), lastResult: 'PASS' },
  { id: 6, ruleCode: 'CHK_ENUM_VALID', ruleName: '枚举值有效性', ruleType: 'VALIDITY', severity: 'WARNING',
    targetTable: 'QUALITY_INSPECTION', checkLogic: 'IN ENUM LIST', status: 'ENABLED', lastRunTime: ago(24), lastResult: 'FAIL' }
]

const qualityAlerts = [
  { id: 1, alertType: 'ISSUE_FOUND', severity: 'HIGH', tableName: 'FLIGHT_RECORD',
    title: '主键唯一性检查发现异常', description: 'FLIGHT_RECORD表主键唯一性检查失败，发现3条重复记录',
    triggerTime: ago(2), status: 'OPEN', ruleName: '主键唯一性检查' },
  { id: 2, alertType: 'THRESHOLD', severity: 'MEDIUM', tableName: 'ENGINE_TELEMETRY',
    title: 'T4温度超阈值', description: '发动机遥测数据中T4温度连续5个采样点超过950°C阈值',
    triggerTime: ago(6), status: 'OPEN', ruleName: '温度值域检查' },
  { id: 3, alertType: 'TREND', severity: 'MEDIUM', tableName: 'QUALITY_INSPECTION',
    title: '检验合格率下降趋势', description: '近7天质量检验通过率从98.5%下降至95.2%，呈持续下降趋势',
    triggerTime: ago(12), status: 'OPEN', ruleName: '通过率趋势监控' }
]

const issues = [
  { id: 1, issueType: 'DUPLICATE_KEY', severity: 'HIGH', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'RECORD_ID',
    description: '发现3条重复主键记录', status: 'OPEN', foundTime: ago(2), assignee: '张建国',
    ruleName: '主键唯一性检查', ruleType: 'DUPLICATE_KEY', suggestion: '删除或合并重复记录，保留最新数据' },
  { id: 2, issueType: 'NULL_VIOLATION', severity: 'MEDIUM', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'PILOT_NAME',
    description: '飞行员姓名字段存在2条空值记录', status: 'OPEN', foundTime: ago(6), assignee: '张建国',
    ruleName: '非空约束检查', ruleType: 'NULL_VIOLATION', suggestion: '补填缺失的飞行员姓名数据' },
  { id: 3, issueType: 'RANGE_VIOLATION', severity: 'HIGH', tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', columnName: 'T4_TEMP',
    description: 'T4温度超过正常范围[0, 950]°C', status: 'FIXED', foundTime: ago(24), fixedTime: ago(12), assignee: '李明辉',
    ruleName: '数据范围检查', ruleType: 'RANGE_VIOLATION', suggestion: '检查传感器是否故障，确认数据有效性' },
  { id: 4, issueType: 'FORMAT_ERROR', severity: 'LOW', tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', columnName: 'RECORD_TIME',
    description: '时间戳格式不符合ISO 8601标准', status: 'IGNORED', foundTime: ago(48), assignee: '李明辉',
    ruleName: '格式规范检查', ruleType: 'FORMAT_ERROR', suggestion: '按ISO 8601标准重新格式化时间字段' },
  { id: 5, issueType: 'FK_VIOLATION', severity: 'MEDIUM', tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA', columnName: 'ENGINE_SN',
    description: '外键引用ENGINE_SN在ENGINE_TELEMETRY中不存在', status: 'OPEN', foundTime: ago(8), assignee: '王海峰',
    ruleName: '外键完整性检查', ruleType: 'FK_VIOLATION', suggestion: '补全缺失的外键记录或删除孤儿数据' }
]

const samplingLogs = [
  { id: 1, tableName: 'FLIGHT_RECORD', sampleSize: 1000, checkTime: ago(6), passCount: 985, failCount: 15, passRate: 98.5 },
  { id: 2, tableName: 'ENGINE_TELEMETRY', sampleSize: 2000, checkTime: ago(6), passCount: 1910, failCount: 90, passRate: 95.5 },
  { id: 3, tableName: 'MAINTENANCE_LOG', sampleSize: 500, checkTime: ago(24), passCount: 480, failCount: 20, passRate: 96.0 },
  { id: 4, tableName: 'QUALITY_INSPECTION', sampleSize: 800, checkTime: ago(24), passCount: 760, failCount: 40, passRate: 95.0 }
]

// ============================================================
// 4. 数据安全模块
// ============================================================
const riskStats = { high: 4, medium: 8, low: 8, total: 20 }

const riskList = [
  { id: 1, riskType: 'PERMISSION', riskLevel: 'HIGH', tableName: 'ENGINE_TELEMETRY', description: '非授权用户尝试访问发动机遥测数据', discoveredTime: ago(2), detectTime: ago(2), status: 'OPEN', source: 'ACCESS_LOG', handler: '', suggestion: '立即回收相关用户权限，审计近7天访问记录' },
  { id: 2, riskType: 'DATA_LEAK', riskLevel: 'HIGH', tableName: 'COST_CENTER', description: '成本中心数据被批量导出，疑似数据泄露', discoveredTime: ago(6), detectTime: ago(6), status: 'IN_PROGRESS', source: 'AUDIT_LOG', handler: '李明辉', suggestion: '冻结相关账号，追溯导出数据流向' },
  { id: 3, riskType: 'CLASSIFICATION', riskLevel: 'HIGH', tableName: 'FLIGHT_ROUTE', description: '航点坐标字段未分级，涉及国防安全', discoveredTime: ago(10), detectTime: ago(10), status: 'OPEN', source: 'SCAN_LOG', handler: '', suggestion: '立即将WAYPOINT_LAT/LON字段分级为"秘密"' },
  { id: 4, riskType: 'MASK_POLICY', riskLevel: 'MEDIUM', tableName: 'STAFF_CERTIFICATION', description: '身份证号字段未配置脱敏策略', discoveredTime: ago(12), detectTime: ago(12), status: 'OPEN', source: 'SCAN_LOG', handler: '', suggestion: '为ID_CARD字段配置部分掩码策略' },
  { id: 5, riskType: 'PERMISSION', riskLevel: 'MEDIUM', tableName: 'STAFF_CERTIFICATION', description: '检测到权限异常提升行为', discoveredTime: ago(24), detectTime: ago(24), status: 'RESOLVED', source: 'PRIVILEGE_LOG', handler: '王海峰', suggestion: '已回滚权限变更' },
  { id: 6, riskType: 'AUDIT_GAP', riskLevel: 'MEDIUM', tableName: 'PILOT_TRAINING', description: '该表未开启操作审计，存在合规风险', discoveredTime: ago(36), detectTime: ago(36), status: 'IN_PROGRESS', source: 'COMPLIANCE_LOG', handler: '陈丽华', suggestion: '在审计配置中开启该表的DML审计' },
  { id: 7, riskType: 'DATA_LEAK', riskLevel: 'MEDIUM', tableName: 'FLIGHT_RECORD', description: '非工作时间大量查询飞行记录数据', discoveredTime: ago(48), detectTime: ago(48), status: 'OPEN', source: 'QUERY_LOG', handler: '', suggestion: '设置非工作时间查询阈值告警' },
  { id: 8, riskType: 'CLASSIFICATION', riskLevel: 'MEDIUM', tableName: 'MAINTENANCE_LOG', description: '故障描述字段分级过低，应升级为机密', discoveredTime: ago(60), detectTime: ago(60), status: 'OPEN', source: 'SCAN_LOG', handler: '', suggestion: '将FAULT_DESC字段从"内部"升级为"机密"' },
  { id: 9, riskType: 'MASK_POLICY', riskLevel: 'LOW', tableName: 'FLIGHT_SCHEDULE', description: '航班时刻表脱敏策略未启用', discoveredTime: ago(72), detectTime: ago(72), status: 'IGNORED', source: 'SCAN_LOG', handler: '刘志远', suggestion: '已评估，公开数据无需脱敏' },
  { id: 10, riskType: 'AUDIT_GAP', riskLevel: 'LOW', tableName: 'AVIONICS_LOG', description: '航电日志查询操作未记录审计', discoveredTime: ago(96), detectTime: ago(96), status: 'OPEN', source: 'COMPLIANCE_LOG', handler: '', suggestion: '开启QUERY操作审计' },
  { id: 11, riskType: 'PERMISSION', riskLevel: 'LOW', tableName: 'TRAINING_PLAN', description: '培训计划表权限设置过宽', discoveredTime: ago(120), detectTime: ago(120), status: 'RESOLVED', source: 'PRIVILEGE_LOG', handler: '张建国', suggestion: '已收紧查询权限到相关部门' },
  { id: 12, riskType: 'CLASSIFICATION', riskLevel: 'LOW', tableName: 'TRAINING_MATERIAL', description: '培训资料表缺少分类目录', discoveredTime: ago(144), detectTime: ago(144), status: 'OPEN', source: 'SCAN_LOG', handler: '', suggestion: '归类到"人力资源"分类目录下' },
  { id: 13, riskType: 'MASK_POLICY', riskLevel: 'LOW', tableName: 'CONTACT_INFO', description: '联系电话字段脱敏规则不规范', discoveredTime: ago(168), detectTime: ago(168), status: 'IN_PROGRESS', source: 'SCAN_LOG', handler: '陈丽华', suggestion: '使用标准手机号脱敏规则（前3后4）' },
  { id: 14, riskType: 'DATA_LEAK', riskLevel: 'HIGH', tableName: 'MEDICAL_RECORD', description: '医疗记录表存在未授权访问痕迹', discoveredTime: ago(192), detectTime: ago(192), status: 'RESOLVED', source: 'ACCESS_LOG', handler: '王海峰', suggestion: '已修复权限漏洞并完成审计追溯' },
  { id: 15, riskType: 'AUDIT_GAP', riskLevel: 'MEDIUM', tableName: 'ENGINE_TELEMETRY', description: 'DML操作审计日志保留期不足90天', discoveredTime: ago(216), detectTime: ago(216), status: 'OPEN', source: 'COMPLIANCE_LOG', handler: '', suggestion: '调整日志保留策略为180天' },
  { id: 16, riskType: 'PERMISSION', riskLevel: 'MEDIUM', tableName: 'QUALITY_INSPECTION', description: '质量检验表存在越权修改记录', discoveredTime: ago(240), detectTime: ago(240), status: 'IN_PROGRESS', source: 'PRIVILEGE_LOG', handler: '李明辉', suggestion: '回收修改权限，规范审批流程' },
  { id: 17, riskType: 'CLASSIFICATION', riskLevel: 'LOW', tableName: 'AIRPORT_INFO', description: '机场信息表分级标识缺失', discoveredTime: ago(264), detectTime: ago(264), status: 'OPEN', source: 'SCAN_LOG', handler: '', suggestion: '标记为"公开"分级' },
  { id: 18, riskType: 'MASK_POLICY', riskLevel: 'MEDIUM', tableName: 'SALARY_RECORD', description: '薪资记录表全掩码策略过于严格', discoveredTime: ago(288), detectTime: ago(288), status: 'OPEN', source: 'SCAN_LOG', handler: '', suggestion: '改为部分掩码，保留汇总字段可读' },
  { id: 19, riskType: 'DATA_LEAK', riskLevel: 'LOW', tableName: 'FLIGHT_STATISTICS', description: '航班统计报表存在异常导出', discoveredTime: ago(312), detectTime: ago(312), status: 'RESOLVED', source: 'AUDIT_LOG', handler: '张建国', suggestion: '已确认正常业务导出' },
  { id: 20, riskType: 'AUDIT_GAP', riskLevel: 'LOW', tableName: 'WAREHOUSE_INVENTORY', description: '库存表无操作审计', discoveredTime: ago(336), detectTime: ago(336), status: 'IGNORED', source: 'COMPLIANCE_LOG', handler: '刘志远', suggestion: '已评估，低敏感数据暂不开启审计' }
]

const auditLogs = [
  { id: 1, operationType: 'QUERY', userName: '张建国', tableName: 'FLIGHT_RECORD', targetTable: 'FLIGHT_RECORD', operationTime: ago(1), ipAddress: '192.168.10.101', success: true, result: 'SUCCESS', detail: '查询飞行记录，条件: FLIGHT_NO=WZ10-2026101' },
  { id: 2, operationType: 'UPDATE', userName: '李明辉', tableName: 'ENGINE_TELEMETRY', targetTable: 'ENGINE_TELEMETRY', operationTime: ago(2), ipAddress: '192.168.10.102', success: true, result: 'SUCCESS', detail: '更新T4_TEMP告警阈值为960°C' },
  { id: 3, operationType: 'EXPORT', userName: '刘志远', tableName: 'COST_CENTER', targetTable: 'COST_CENTER', operationTime: ago(3), ipAddress: '192.168.10.106', success: false, result: 'DENIED', detail: '尝试导出成本数据，权限不足' },
  { id: 4, operationType: 'INSERT', userName: '王海峰', tableName: 'MAINTENANCE_LOG', targetTable: 'MAINTENANCE_LOG', operationTime: ago(4), ipAddress: '192.168.10.103', success: true, result: 'SUCCESS', detail: '插入维修日志记录' },
  { id: 5, operationType: 'DELETE', userName: '赵志强', tableName: 'QUALITY_INSPECTION', targetTable: 'QUALITY_INSPECTION', operationTime: ago(5), ipAddress: '192.168.10.104', success: true, result: 'SUCCESS', detail: '删除过期检验记录' },
  { id: 6, operationType: 'EXPORT', userName: '陈丽华', tableName: 'PILOT_TRAINING', targetTable: 'PILOT_TRAINING', operationTime: ago(8), ipAddress: '192.168.10.105', success: true, result: 'SUCCESS', detail: '添加FLIGHT_HOURS索引' },
  { id: 7, operationType: 'QUERY', userName: '张建国', tableName: 'FLIGHT_ROUTE', targetTable: 'FLIGHT_ROUTE', operationTime: ago(10), ipAddress: '192.168.10.101', success: true, result: 'SUCCESS', detail: '查询航线数据' },
  { id: 8, operationType: 'QUERY', userName: '李明辉', tableName: 'STAFF_CERTIFICATION', targetTable: 'STAFF_CERTIFICATION', operationTime: ago(12), ipAddress: '192.168.10.102', success: false, result: 'FAIL', detail: '登录失败，密码错误' },
  { id: 9, operationType: 'INSERT', userName: '王海峰', tableName: 'FLIGHT_RECORD', targetTable: 'FLIGHT_RECORD', operationTime: ago(15), ipAddress: '192.168.10.103', success: true, result: 'SUCCESS', detail: '新增飞行记录FLIGHT_NO=WZ10-2026201' },
  { id: 10, operationType: 'UPDATE', userName: '陈丽华', tableName: 'ENGINE_TELEMETRY', targetTable: 'ENGINE_TELEMETRY', operationTime: ago(18), ipAddress: '192.168.10.105', success: true, result: 'SUCCESS', detail: '更新OIL_PRESSURE预警阈值' },
  { id: 11, operationType: 'DELETE', userName: '刘志远', tableName: 'MAINTENANCE_LOG', targetTable: 'MAINTENANCE_LOG', operationTime: ago(22), ipAddress: '192.168.10.106', success: true, result: 'SUCCESS', detail: '清理3年前历史日志' },
  { id: 12, operationType: 'QUERY', userName: '赵志强', tableName: 'COST_CENTER', targetTable: 'COST_CENTER', operationTime: ago(26), ipAddress: '192.168.10.104', success: false, result: 'DENIED', detail: '尝试查询成本数据，权限不足' },
  { id: 13, operationType: 'EXPORT', userName: '张建国', tableName: 'FLIGHT_STATISTICS', targetTable: 'FLIGHT_STATISTICS', operationTime: ago(30), ipAddress: '192.168.10.101', success: true, result: 'SUCCESS', detail: '导出月度航班统计报表' },
  { id: 14, operationType: 'INSERT', userName: '李明辉', tableName: 'PILOT_TRAINING', targetTable: 'PILOT_TRAINING', operationTime: ago(36), ipAddress: '192.168.10.102', success: true, result: 'SUCCESS', detail: '新增飞行员培训记录' },
  { id: 15, operationType: 'UPDATE', userName: '王海峰', tableName: 'SALARY_RECORD', targetTable: 'SALARY_RECORD', operationTime: ago(42), ipAddress: '192.168.10.103', success: true, result: 'SUCCESS', detail: '更新飞行员薪资标准' },
  { id: 16, operationType: 'QUERY', userName: '陈丽华', tableName: 'MEDICAL_RECORD', targetTable: 'MEDICAL_RECORD', operationTime: ago(48), ipAddress: '192.168.10.105', success: true, result: 'SUCCESS', detail: '查询飞行员体检记录' },
  { id: 17, operationType: 'DELETE', userName: '刘志远', tableName: 'AVIONICS_LOG', targetTable: 'AVIONICS_LOG', operationTime: ago(54), ipAddress: '192.168.10.106', success: true, result: 'SUCCESS', detail: '删除过期航电日志' },
  { id: 18, operationType: 'INSERT', userName: '赵志强', tableName: 'TRAINING_PLAN', targetTable: 'TRAINING_PLAN', operationTime: ago(60), ipAddress: '192.168.10.104', success: true, result: 'SUCCESS', detail: '新增季度培训计划' },
  { id: 19, operationType: 'EXPORT', userName: '张建国', tableName: 'FLIGHT_SCHEDULE', targetTable: 'FLIGHT_SCHEDULE', operationTime: ago(72), ipAddress: '192.168.10.101', success: true, result: 'SUCCESS', detail: '导出航班时刻表' },
  { id: 20, operationType: 'QUERY', userName: '李明辉', tableName: 'QUALITY_INSPECTION', targetTable: 'QUALITY_INSPECTION', operationTime: ago(84), ipAddress: '192.168.10.102', success: true, result: 'SUCCESS', detail: '查询质量检验报告' },
  { id: 21, operationType: 'UPDATE', userName: '王海峰', tableName: 'CONTACT_INFO', targetTable: 'CONTACT_INFO', operationTime: ago(96), ipAddress: '192.168.10.103', success: true, result: 'SUCCESS', detail: '更新员工联系方式' },
  { id: 22, operationType: 'DELETE', userName: '陈丽华', tableName: 'WAREHOUSE_INVENTORY', targetTable: 'WAREHOUSE_INVENTORY', operationTime: ago(108), ipAddress: '192.168.10.105', success: false, result: 'FAIL', detail: '删除库存记录失败，外键约束' },
  { id: 23, operationType: 'INSERT', userName: '刘志远', tableName: 'AIRPORT_INFO', targetTable: 'AIRPORT_INFO', operationTime: ago(120), ipAddress: '192.168.10.106', success: true, result: 'SUCCESS', detail: '新增机场基础信息' },
  { id: 24, operationType: 'QUERY', userName: '赵志强', tableName: 'FLIGHT_RECORD', targetTable: 'FLIGHT_RECORD', operationTime: ago(132), ipAddress: '192.168.10.104', success: true, result: 'SUCCESS', detail: '按日期范围查询飞行记录' },
  { id: 25, operationType: 'EXPORT', userName: '张建国', tableName: 'ENGINE_TELEMETRY', targetTable: 'ENGINE_TELEMETRY', operationTime: ago(144), ipAddress: '192.168.10.101', success: true, result: 'SUCCESS', detail: '导出发动机遥测数据' }
]

const auditStats = { todayCount: 156, queryCount: 89, updateCount: 23, anomalyCount: 3 }

// ===== 分级定义已统一为 sourceClassificationGrades（Wave 5 双轨制消除）=====

const classificationLogs = [
  { id: 1, tableName: 'ENGINE_TELEMETRY', oldGrade: '内部', newGrade: '机密', operator: '李明辉', operateTime: ago(24), reason: '包含发动机核心参数' },
  { id: 2, tableName: 'COST_CENTER', oldGrade: '内部', newGrade: '机密', operator: '刘志远', operateTime: ago(48), reason: '涉及敏感财务数据' },
  { id: 3, tableName: 'FLIGHT_ROUTE', oldGrade: '机密', newGrade: '秘密', operator: '张建国', operateTime: ago(72), reason: '涉及战备航线信息' }
]

const maskPolicies = [
  { id: 1, policyName: '身份证部分掩码', gradeCode: 'SECRET', maskType: 'PARTIAL_MASK', scope: 'COLUMN', enabled: 'Y', sortOrder: 1, description: '保留前后各3位，中间用*替代', maskConfig: '{"prefixKeep":3,"suffixKeep":3,"maskChar":"*"}' },
  { id: 2, policyName: '手机号中间掩码', gradeCode: 'INTERNAL', maskType: 'PARTIAL_MASK', scope: 'COLUMN', enabled: 'Y', sortOrder: 2, description: '保留前3后4位，中间4位掩码', maskConfig: '{"prefixKeep":3,"suffixKeep":4,"maskChar":"*"}' },
  { id: 3, policyName: '预算金额全掩码', gradeCode: 'CONFIDENTIAL', maskType: 'FULL_MASK', scope: 'TABLE', enabled: 'Y', sortOrder: 3, description: '整表数据全部掩码处理', maskConfig: '{"prefixKeep":0,"suffixKeep":0,"maskChar":"#"}' },
  { id: 4, policyName: '医疗记录字符替换', gradeCode: 'TOP_SECRET', maskType: 'CHAR_REPLACE', scope: 'COLUMN', enabled: 'Y', sortOrder: 4, description: '用X替换所有字符', maskConfig: '{"prefixKeep":0,"suffixKeep":0,"maskChar":"X"}' },
  { id: 5, policyName: '姓名部分掩码', gradeCode: 'INTERNAL', maskType: 'PARTIAL_MASK', scope: 'COLUMN', enabled: 'Y', sortOrder: 5, description: '保留姓，名用*替代', maskConfig: '{"prefixKeep":1,"suffixKeep":0,"maskChar":"*"}' },
  { id: 6, policyName: '基础脱敏（公开数据）', gradeCode: 'PUBLIC', maskType: 'PARTIAL_MASK', scope: 'COLUMN', enabled: 'N', sortOrder: 0, description: '公开数据保留全部，不启用', maskConfig: '{"prefixKeep":10,"suffixKeep":10,"maskChar":"*"}' }
]

// ============================================================
// 5. 数据标准模块（数据来源于 sourceStandardCatalogs / sourceStandardItems）
// ============================================================
const standardDashboardSummary = { catalogCount: 5, itemCount: 42, bindingCount: 156, complianceRate: 78 }

const standardTypeData = [
  { name: '命名规范', value: 15 }, { name: '格式规范', value: 10 },
  { name: '枚举值域', value: 8 }, { name: '业务规则', value: 5 },
  { name: '范围约束', value: 3 }, { name: '代码集', value: 1 }
]

const standardSeverityData = [
  { name: '强制', value: 18 }, { name: '推荐', value: 14 }, { name: '建议', value: 10 }
]

const standardTrendData = Array.from({ length: 30 }, (_, i) => ({
  date: `07-${String(i + 1).padStart(2, '0')}`,
  rate: Math.floor(70 + Math.random() * 25)
}))

const standardActivities = [
  { title: '命名规范检查完成 (合规)', time: '10 分钟前', type: 'check', compliant: true },
  { title: '新增绑定: FLIGHT_RECORD.FLIGHT_NO', time: '30 分钟前', type: 'bind' },
  { title: '导入标准条目 5 条', time: '2 小时前', type: 'import' },
  { title: '格式规范检查完成 (不合规)', time: '3 小时前', type: 'check', compliant: false }
]

const standardBindings = [
  { id: 1, itemId: 1, itemName: '机号编码规则', tableName: 'FLIGHT_RECORD', columnName: 'AIRCRAFT_NO', compliant: true, checkTime: ago(24) },
  { id: 2, itemId: 2, itemName: '发动机序列号规则', tableName: 'MAINTENANCE_LOG', columnName: 'ENGINE_SN', compliant: true, checkTime: ago(24) },
  { id: 3, itemId: 2, itemName: '发动机序列号规则', tableName: 'ENGINE_TELEMETRY', columnName: 'ENGINE_SN', compliant: true, checkTime: ago(24) },
  { id: 4, itemId: 3, itemName: '工单号编码规则', tableName: 'MAINTENANCE_LOG', columnName: 'LOG_ID', compliant: true, checkTime: ago(24) },
  { id: 5, itemId: 4, itemName: '飞行时长定义', tableName: 'FLIGHT_RECORD', columnName: 'FLIGHT_DURATION', compliant: true, checkTime: ago(24) },
  { id: 6, itemId: 7, itemName: '飞行目的枚举', tableName: 'FLIGHT_RECORD', columnName: 'FLIGHT_PURPOSE', compliant: true, checkTime: ago(24) },
  { id: 7, itemId: 8, itemName: '气象条件枚举', tableName: 'FLIGHT_RECORD', columnName: 'WEATHER_COND', compliant: false, checkTime: ago(24) },
  { id: 8, itemId: 9, itemName: '航班号格式约束', tableName: 'FLIGHT_RECORD', columnName: 'FLIGHT_NO', compliant: true, checkTime: ago(24) },
  { id: 9, itemId: 9, itemName: '航班号格式约束', tableName: 'FLIGHT_ROUTE', columnName: 'FLIGHT_NO', compliant: true, checkTime: ago(24) },
  { id: 10, itemId: 11, itemName: '检验结果枚举', tableName: 'MAINTENANCE_LOG', columnName: 'REPAIR_ACTION', compliant: true, checkTime: ago(24) },
  { id: 11, itemId: 12, itemName: '工时精度约束', tableName: 'ENGINE_OVERHAUL', columnName: 'COST', compliant: false, checkTime: ago(24) },
  { id: 12, itemId: 14, itemName: '表名前缀规范', tableName: 'FLIGHT_RECORD', columnName: '-', compliant: true, checkTime: ago(24) },
  { id: 13, itemId: 14, itemName: '表名前缀规范', tableName: 'ENGINE_TELEMETRY', columnName: '-', compliant: true, checkTime: ago(24) },
  { id: 14, itemId: 14, itemName: '表名前缀规范', tableName: 'FLIGHT_ROUTE', columnName: '-', compliant: true, checkTime: ago(24) },
  { id: 15, itemId: 14, itemName: '表名前缀规范', tableName: 'MAINTENANCE_LOG', columnName: '-', compliant: true, checkTime: ago(24) },
  { id: 16, itemId: 14, itemName: '表名前缀规范', tableName: 'COST_CENTER', columnName: '-', compliant: true, checkTime: ago(24) },
  { id: 17, itemId: 15, itemName: '金额字段精度规范', tableName: 'COST_CENTER', columnName: 'BUDGET_AMOUNT', compliant: false, checkTime: ago(24) },
  { id: 18, itemId: 15, itemName: '金额字段精度规范', tableName: 'COST_CENTER', columnName: 'ACTUAL_AMOUNT', compliant: true, checkTime: ago(24) },
  { id: 19, itemId: 15, itemName: '金额字段精度规范', tableName: 'ENGINE_OVERHAUL', columnName: 'COST', compliant: true, checkTime: ago(24) }
]

// ============================================================
// 源头 S7b. 资产分类目录树（GB/T 47949 三级分类）
// 驱动 AssetCategoryView 树形管理页，与后端 ASSET_CATEGORY 表 + 种子数据一致
// 一级：结构化/半结构化/非结构化 → 二级：类 → 三级：子类
// ============================================================
const sourceAssetCategories = [
  // 一级根节点
  { id: 1, code: 'STRUCT', name: '结构化数据', parentId: null, levelNum: 1, categoryType: 'BOTH', description: '存储在关系数据库中，可用二维表结构表达的数据', sortOrder: 1, enabled: 1 },
  { id: 2, code: 'SEMI', name: '半结构化数据', parentId: null, levelNum: 1, categoryType: 'BOTH', description: '具有自描述结构标记的数据（JSON/XML/日志等）', sortOrder: 2, enabled: 1 },
  { id: 3, code: 'UNSTRUCT', name: '非结构化数据', parentId: null, levelNum: 1, categoryType: 'BOTH', description: '无预定义数据模型的数据（文档/图片/音视频等）', sortOrder: 3, enabled: 1 },
  // 二级：结构化数据下的分类
  { id: 11, code: 'STRUCT_CUSTOMER', name: '客户类', parentId: 1, levelNum: 2, categoryType: 'TABLE', description: '客户相关基础信息与交易数据', sortOrder: 1, enabled: 1 },
  { id: 12, code: 'STRUCT_ORDER', name: '订单类', parentId: 1, levelNum: 2, categoryType: 'TABLE', description: '订单交易相关数据', sortOrder: 2, enabled: 1 },
  { id: 13, code: 'STRUCT_PRODUCT', name: '产品类', parentId: 1, levelNum: 2, categoryType: 'TABLE', description: '产品主数据与BOM数据', sortOrder: 3, enabled: 1 },
  { id: 14, code: 'STRUCT_FINANCE', name: '财务类', parentId: 1, levelNum: 2, categoryType: 'TABLE', description: '财务核算与资金数据', sortOrder: 4, enabled: 1 },
  { id: 15, code: 'STRUCT_MANUFACTURE', name: '生产制造类', parentId: 1, levelNum: 2, categoryType: 'TABLE', description: '生产工单、工艺、质量数据', sortOrder: 5, enabled: 1 },
  { id: 16, code: 'STRUCT_MAINT', name: '维修保障类', parentId: 1, levelNum: 2, categoryType: 'TABLE', description: '维修记录、航材备件数据', sortOrder: 6, enabled: 1 },
  // 二级：半结构化数据下的分类
  { id: 21, code: 'SEMI_LOG', name: '日志类', parentId: 2, levelNum: 2, categoryType: 'TABLE', description: '系统运行日志、操作日志、审计日志', sortOrder: 1, enabled: 1 },
  { id: 22, code: 'SEMI_DOC', name: '文档类', parentId: 2, levelNum: 2, categoryType: 'TABLE', description: 'JSON/XML格式的结构化文档', sortOrder: 2, enabled: 1 },
  // 二级：非结构化数据下的分类
  { id: 31, code: 'UNSTRUCT_DOC', name: '文档类', parentId: 3, levelNum: 2, categoryType: 'BOTH', description: 'PDF/Word/Excel等办公文档', sortOrder: 1, enabled: 1 },
  { id: 32, code: 'UNSTRUCT_IMAGE', name: '图片类', parentId: 3, levelNum: 2, categoryType: 'BOTH', description: '图片、图纸、照片等图像数据', sortOrder: 2, enabled: 1 },
  { id: 33, code: 'UNSTRUCT_MEDIA', name: '音视频类', parentId: 3, levelNum: 2, categoryType: 'BOTH', description: '音频、视频等多媒体数据', sortOrder: 3, enabled: 1 },
  // 三级：结构化-客户类
  { id: 111, code: 'STRUCT_CUSTOMER_BASIC', name: '客户基础信息', parentId: 11, levelNum: 3, categoryType: 'TABLE', description: '客户名称、联系方式、地址等基础信息', sortOrder: 1, enabled: 1 },
  { id: 112, code: 'STRUCT_CUSTOMER_TRANS', name: '客户交易记录', parentId: 11, levelNum: 3, categoryType: 'TABLE', description: '客户交易明细、订单历史', sortOrder: 2, enabled: 1 },
  // 三级：结构化-订单类
  { id: 121, code: 'STRUCT_ORDER_MAIN', name: '订单主数据', parentId: 12, levelNum: 3, categoryType: 'TABLE', description: '订单主表、订单状态', sortOrder: 1, enabled: 1 },
  { id: 122, code: 'STRUCT_ORDER_DETAIL', name: '订单明细', parentId: 12, levelNum: 3, categoryType: 'TABLE', description: '订单明细行、商品明细', sortOrder: 2, enabled: 1 },
  // 三级：结构化-产品类
  { id: 131, code: 'STRUCT_PRODUCT_MASTER', name: '产品主数据', parentId: 13, levelNum: 3, categoryType: 'TABLE', description: '产品编号、名称、规格', sortOrder: 1, enabled: 1 },
  { id: 132, code: 'STRUCT_PRODUCT_BOM', name: '产品BOM', parentId: 13, levelNum: 3, categoryType: 'TABLE', description: '物料清单、工艺路线', sortOrder: 2, enabled: 1 },
  // 三级：结构化-生产制造类
  { id: 151, code: 'STRUCT_MANUF_WORKORDER', name: '工单数据', parentId: 15, levelNum: 3, categoryType: 'TABLE', description: '生产工单、工单工艺', sortOrder: 1, enabled: 1 },
  { id: 152, code: 'STRUCT_MANUF_QUALITY', name: '质量数据', parentId: 15, levelNum: 3, categoryType: 'TABLE', description: '质检记录、不合格品', sortOrder: 2, enabled: 1 },
  // 三级：结构化-维修保障类
  { id: 161, code: 'STRUCT_MAINT_RECORD', name: '维修记录', parentId: 16, levelNum: 3, categoryType: 'TABLE', description: '故障记录、维修措施', sortOrder: 1, enabled: 1 },
  { id: 162, code: 'STRUCT_MAINT_PARTS', name: '航材备件', parentId: 16, levelNum: 3, categoryType: 'TABLE', description: '备件库存、领用记录', sortOrder: 2, enabled: 1 },
  // 二级：结构化数据-补充业务分类
  { id: 17, code: 'STRUCT_FLIGHT', name: '飞行数据类', parentId: 1, levelNum: 2, categoryType: 'TABLE', description: '飞行参数、航迹、航线规划数据', sortOrder: 7, enabled: 1 },
  { id: 18, code: 'STRUCT_ENGINE', name: '发动机数据类', parentId: 1, levelNum: 2, categoryType: 'TABLE', description: '发动机遥测、性能、大修数据', sortOrder: 8, enabled: 1 },
  { id: 19, code: 'STRUCT_HR', name: '人力资源类', parentId: 1, levelNum: 2, categoryType: 'TABLE', description: '人员培训、资质、考核数据', sortOrder: 9, enabled: 1 },
  // 三级：结构化-飞行数据类
  { id: 171, code: 'STRUCT_FLIGHT_RECORD', name: '飞行记录', parentId: 17, levelNum: 3, categoryType: 'TABLE', description: '飞行起降、时长、航线等核心运行数据', sortOrder: 1, enabled: 1 },
  { id: 172, code: 'STRUCT_FLIGHT_ROUTE', name: '航线规划', parentId: 17, levelNum: 3, categoryType: 'TABLE', description: '航线定义、航点坐标、高度层规划', sortOrder: 2, enabled: 1 },
  // 三级：结构化-发动机数据类
  { id: 181, code: 'STRUCT_ENGINE_TELEMETRY', name: '发动机遥测', parentId: 18, levelNum: 3, categoryType: 'TABLE', description: '转速、温度、振动等实时遥测参数', sortOrder: 1, enabled: 1 },
  { id: 182, code: 'STRUCT_ENGINE_OVERHAUL', name: '发动机大修', parentId: 18, levelNum: 3, categoryType: 'TABLE', description: '拆解报告、修理方案、试车记录', sortOrder: 2, enabled: 1 },
  // 三级：结构化-人力资源类
  { id: 191, code: 'STRUCT_HR_TRAIN', name: '培训管理', parentId: 19, levelNum: 3, categoryType: 'TABLE', description: '飞行训练小时、科目、考核成绩', sortOrder: 1, enabled: 1 },
  { id: 192, code: 'STRUCT_HR_CERT', name: '人员资质', parentId: 19, levelNum: 3, categoryType: 'TABLE', description: '资格证书、技能等级、授权范围', sortOrder: 2, enabled: 1 }
]

// ============================================================
// 源头 S8. 业务元数据全量表（驱动治理评分 ASSET 维度）
// 与后端 TABLE_BUSINESS_META 表结构一致，用于计算"资产完整度"得分。
// 必填字段：businessName / domainId / ownerDept / description(≥10字)
// 完整度 = 必填字段全部填充的表数 / 总表数 × 100
// ============================================================
const sourceBusinessMeta = [
  { id: 1, tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', businessName: '飞行记录表', domainId: 'FLIGHT', ownerDept: 'FLIGHT', description: '记录每次飞行的架次、起降时间、时长、飞行员等核心信息', tags: ['核心表', '飞行域'], complete: true, layerType: 'ODS', assetCategoryCode: 'STRUCT_FLIGHT_RECORD', assetCategoryName: '飞行记录', securityCategory: 'ORG_BUSINESS', securityLevel: 'OB-L2', domainPath: '飞行数据域/飞行参数/飞行记录' },
  { id: 2, tableName: 'FLIGHT_ROUTE', tablespace: 'FLIGHT_DATA', businessName: '航线表', domainId: 'FLIGHT', ownerDept: 'FLIGHT', description: '存储航线定义及航点经纬度信息', tags: ['飞行域'], complete: true, layerType: 'DWD', assetCategoryCode: 'STRUCT_FLIGHT_ROUTE', assetCategoryName: '航线规划', securityCategory: 'ORG_BUSINESS', securityLevel: 'OB-L1', domainPath: '飞行数据域/飞行参数/航线数据' },
  { id: 3, tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', businessName: '发动机遥测表', domainId: 'ENGINE', ownerDept: 'ENGINE', description: '记录发动机运行时的转速、温度、压力、振动等遥测数据', tags: ['核心表', '发动机域'], complete: true, layerType: 'ODS', assetCategoryCode: 'STRUCT_ENGINE_TELEMETRY', assetCategoryName: '发动机遥测', securityCategory: 'ORG_BUSINESS', securityLevel: 'OB-L2', domainPath: '发动机数据域/发动机性能/遥测数据' },
  { id: 4, tableName: 'ENGINE_OVERHAUL', tablespace: 'ENGINE_DATA', businessName: '', domainId: 'ENGINE', ownerDept: 'ENGINE', description: '发动机大修记录', tags: [], complete: false, layerType: 'DWD', assetCategoryCode: 'STRUCT_ENGINE_OVERHAUL', assetCategoryName: '发动机大修', securityCategory: 'ORG_BUSINESS', securityLevel: 'OB-L1', domainPath: '发动机数据域/发动机性能/大修记录' },
  { id: 5, tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA', businessName: '维修日志表', domainId: 'MAINT', ownerDept: 'MAINT', description: '记录维修工单的故障描述、维修措施、更换件号等信息', tags: ['核心表', '维修域'], complete: true, layerType: 'ODS', assetCategoryCode: 'SEMI_LOG', assetCategoryName: '日志类', securityCategory: 'ORG_BUSINESS', securityLevel: 'OB-L1', domainPath: '维修保障域/维修计划/维修日志' },
  { id: 6, tableName: 'PART_INVENTORY', tablespace: 'MAINT_DATA', businessName: '零件库存表', domainId: 'MAINT', ownerDept: 'MAINT', description: '', tags: [], complete: false, layerType: 'DWD', assetCategoryCode: 'STRUCT_MAINT_PARTS', assetCategoryName: '航材备件', securityCategory: 'ORG_BUSINESS', securityLevel: 'OB-L1', domainPath: '维修保障域/维修计划/零件库存' },
  { id: 7, tableName: 'QUALITY_INSPECTION', tablespace: 'QUALITY_DATA', businessName: '质量检验表', domainId: 'MANUFACTURE', ownerDept: 'QUALITY', description: '记录质量检验结果、检验人员、检验时间等信息', tags: ['质量域'], complete: true, layerType: 'DWS', assetCategoryCode: 'STRUCT_MANUF_QUALITY', assetCategoryName: '质量数据', securityCategory: 'ORG_BUSINESS', securityLevel: 'OB-L1', domainPath: '生产制造域/生产质量/检验数据' },
  { id: 8, tableName: 'PILOT_TRAINING', tablespace: 'TRAIN_DATA', businessName: '飞行员培训表', domainId: 'HR', ownerDept: '', description: '飞行员培训记录', tags: [], complete: false, layerType: 'DWD', assetCategoryCode: 'STRUCT_HR_TRAIN', assetCategoryName: '培训管理', securityCategory: 'PERSONAL_INFO', securityLevel: 'PI-L2', domainPath: '人力资源域/培训管理/培训记录' },
  { id: 9, tableName: 'COST_CENTER', tablespace: 'FINANCE_DATA', businessName: '成本中心表', domainId: 'FINANCE', ownerDept: 'FINANCE', description: '记录维修成本相关的预算和实际金额', tags: ['财务域'], complete: true, layerType: 'ADS', assetCategoryCode: 'STRUCT_FINANCE', assetCategoryName: '财务类', securityCategory: 'LEGAL_CONTROL', securityLevel: 'LC-L2', domainPath: '财务数据域/成本核算/成本数据' },
  { id: 10, tableName: 'STAFF_CERTIFICATION', tablespace: 'HR_DATA', businessName: '', domainId: 'HR', ownerDept: '', description: '', tags: [], complete: false, layerType: 'DWD', assetCategoryCode: 'STRUCT_HR_CERT', assetCategoryName: '人员资质', securityCategory: 'PERSONAL_INFO', securityLevel: 'PI-L2', domainPath: '人力资源域/培训管理/人员资质' }
]

// ============================================================
// 源头 S9. 质量检查规则全量表（驱动治理评分 QUALITY 维度的 ruleCoverage）
// 与后端 QUALITY_CHECK_RULE 表结构一致，用于计算"质量规则覆盖率"。
// status: ACTIVE(启用) / DISABLED(禁用)
// ============================================================
const sourceQualityRules = [
  { id: 1, ruleName: '飞行记录主键唯一性检查', ruleType: 'UNIQUENESS', tableName: 'FLIGHT_RECORD', columnName: 'RECORD_ID', status: 'ACTIVE', severity: 'HIGH', lastRunTime: ago(6) },
  { id: 2, ruleName: '飞行架次号非空检查', ruleType: 'NOT_NULL', tableName: 'FLIGHT_RECORD', columnName: 'FLIGHT_NO', status: 'ACTIVE', severity: 'HIGH', lastRunTime: ago(6) },
  { id: 3, ruleName: '起飞时间早于着陆时间', ruleType: 'RANGE', tableName: 'FLIGHT_RECORD', columnName: 'TAKEOFF_TIME', status: 'ACTIVE', severity: 'MEDIUM', lastRunTime: ago(12) },
  { id: 4, ruleName: '发动机序列号格式校验', ruleType: 'FORMAT', tableName: 'ENGINE_TELEMETRY', columnName: 'ENGINE_SN', status: 'ACTIVE', severity: 'HIGH', lastRunTime: ago(3) },
  { id: 5, ruleName: 'T4温度范围检查(0-1200)', ruleType: 'RANGE', tableName: 'ENGINE_TELEMETRY', columnName: 'T4_TEMP', status: 'ACTIVE', severity: 'HIGH', lastRunTime: ago(3) },
  { id: 6, ruleName: '维修日志故障描述非空', ruleType: 'NOT_NULL', tableName: 'MAINTENANCE_LOG', columnName: 'FAULT_DESC', status: 'ACTIVE', severity: 'MEDIUM', lastRunTime: ago(24) },
  { id: 7, ruleName: '成本金额非负检查', ruleType: 'RANGE', tableName: 'COST_CENTER', columnName: 'BUDGET_AMOUNT', status: 'ACTIVE', severity: 'MEDIUM', lastRunTime: ago(48) },
  { id: 8, ruleName: '检验结果枚举值检查', ruleType: 'ENUM', tableName: 'QUALITY_INSPECTION', columnName: 'RESULT', status: 'ACTIVE', severity: 'LOW', lastRunTime: ago(24) }
]

// ============================================================
// 6. 数据治理模块
// ============================================================
const governanceScore = {
  summary: { totalScore: 76.5, grade: 'B', gradeColor: '#2563EB', rank: 12, totalOrgs: 36,
    dimScores: [
      { dimName: '数据标准', score: 78, weight: 20 },
      { dimName: '数据质量', score: 82, weight: 25 },
      { dimName: '数据安全', score: 75, weight: 25 },
      { dimName: '元数据', score: 72, weight: 15 },
      { dimName: '数据生命周期', score: 70, weight: 15 },
      { dimName: '关系完整性', score: 68, weight: 10 }
    ]},
  ranking: Array.from({ length: 15 }, (_, i) => ({
    rank: i + 1, orgCode: `ORG${String(i + 1).padStart(3, '0')}`,
    orgName: ['飞行部', '发动机中心', '维修厂', '制造中心', '人力资源部', '财务部', '质量部', '试飞站', '设计所', '采购部', '信息中心', '安保部', '后勤部', '培训中心', '档案室'][i],
    score: Math.floor(88 - i * 2.5 + Math.random() * 3)
  })),
  trend: Array.from({ length: 12 }, (_, i) => ({
    month: `${i + 1}月`,
    score: Math.floor(65 + i * 1.2 + Math.random() * 3)
  })),
  improvements: [
    { id: 1, title: '完善字段命名标准覆盖率', dimName: '数据标准', dimension: '数据标准', expectedGain: '+5分', effort: '中', priority: 'HIGH', status: 'OPEN', statusLabel: '待处理', assignee: '张建国' },
    { id: 2, title: '处理FLIGHT_RECORD重复数据', dimName: '数据质量', dimension: '数据质量', expectedGain: '+3分', effort: '低', priority: 'HIGH', status: 'IN_PROGRESS', statusLabel: '处理中', assignee: '李明辉' },
    { id: 3, title: '提升机密数据加密率', dimName: '数据安全', dimension: '数据安全', expectedGain: '+4分', effort: '高', priority: 'MEDIUM', status: 'OPEN', statusLabel: '待处理', assignee: '王安全' },
    { id: 4, title: '补充元数据业务描述', dimName: '元数据', dimension: '元数据', expectedGain: '+2分', effort: '低', priority: 'MEDIUM', status: 'IN_PROGRESS', statusLabel: '处理中', assignee: '赵元明' },
    { id: 5, title: '建立变更审批流程', dimName: '数据生命周期', dimension: '数据生命周期', expectedGain: '+3分', effort: '中', priority: 'LOW', status: 'RESOLVED', statusLabel: '已解决', assignee: '陈变更' },
    { id: 6, title: '梳理孤立表外键关联', dimName: '关系完整性', dimension: '关系完整性', expectedGain: '+4分', effort: '高', priority: 'HIGH', status: 'OPEN', statusLabel: '待处理', assignee: '孙关系' },
    { id: 7, title: '完善数据录入校验机制', dimName: '数据质量', dimension: '数据质量', expectedGain: '+3分', effort: '中', priority: 'MEDIUM', status: 'CLOSED', statusLabel: '已关闭', assignee: '李明辉' },
    { id: 8, title: '新增脱敏策略覆盖隐私字段', dimName: '数据安全', dimension: '数据安全', expectedGain: '+2分', effort: '低', priority: 'LOW', status: 'DISMISSED', statusLabel: '已驳回', assignee: '王安全' }
  ]
}

// 诊断结果（与后端 GovernanceScoreService.diagnose() 返回结构对齐）
// 后端返回：{ diagnosis, summary, currentTotalScore, previousTotalScore, deltaTotalScore,
//            riskDimensions: [{code, name, score, change, cause}], improvementPriority }
// 同时保留 summary.healthScore/issues 等字段兼容前端 DiagnoseView 组件
const diagnoseResult = {
  // --- 后端标准字段 ---
  diagnosis: 'DECLINING',                                       // HEALTHY/STABLE/DECLINING/CRITICAL/BELOW_AVERAGE/NO_DATA
  diagnosisSummary: '治理评分72.5分，较上期下降2.3分。3个维度低于行业平均，需重点关注标准合规和分类分级覆盖。',
  currentTotalScore: 72.5,
  previousTotalScore: 74.8,
  deltaTotalScore: -2.3,
  riskDimensions: [
    { code: 'STANDARD', name: '数据标准', score: 65, change: -5, cause: '标准绑定覆盖率下降5%，新增20张表未绑定标准条目' },
    { code: 'CLASSIFY', name: '分类分级覆盖', score: 58, change: -8, cause: '新增表未完成分类分级扫描，字段覆盖率下降' },
    { code: 'ASSET', name: '资产完整度', score: 62, change: -3, cause: '部分表缺失业务元数据，影响资产完整度评分' }
  ],
  improvementPriority: ['CLASSIFY', 'STANDARD', 'ASSET'],
  // --- 前端兼容字段（DiagnoseView 组件使用） ---
  summary: {
    healthScore: 72.5, grade: 'C+', gradeColor: '#F59E0B',
    strengthCount: 3, weaknessCount: 5, suggestionCount: 8,
    issueCount: 12, atRiskDimensions: 3
  },
  issues: [
    { category: '数据标准', severity: 'MEDIUM', type: 'NAMING_CONVENTION', dimension: '数据标准', dimensionName: '数据标准', title: '字段命名规范覆盖率仅65%', description: '字段命名规范覆盖率仅65%，低于75%的行业基线', detail: '字段命名规范覆盖率仅65%，低于75%的行业基线', suggestion: '建议对未覆盖的120个字段分批添加命名规范绑定', tags: ['命名规范', '覆盖率'], actionUrl: '/governance/standard-catalog' },
    { category: '数据质量', severity: 'HIGH', type: 'DUPLICATE_KEY', dimension: '数据质量', dimensionName: '数据质量', title: 'FLIGHT_RECORD表存在重复主键', description: 'FLIGHT_RECORD表存在重复主键，影响数据唯一性', detail: 'FLIGHT_RECORD表存在重复主键，影响数据唯一性', suggestion: '立即排查并清理重复数据，建立数据录入校验机制', tags: ['主键重复', '数据质量'], actionUrl: '/data-quality/issues' },
    { category: '数据安全', severity: 'MEDIUM', type: 'MISSING_MASK', dimension: '数据安全', dimensionName: '数据安全', title: '敏感数据脱敏策略覆盖率不足', description: '敏感数据脱敏策略覆盖率不足，6张涉密表未配置脱敏规则', detail: '敏感数据脱敏策略覆盖率不足，6张涉密表未配置脱敏规则', suggestion: '对涉及个人隐私和机密的6张表补充脱敏策略', tags: ['脱敏', '安全'], actionUrl: '/data-security/mask-policy' },
    { category: '元数据', severity: 'LOW', type: 'MISSING_META', dimension: '资产完整度', dimensionName: '资产完整度', title: '部分表缺少业务描述', description: '15张表缺少业务名称、归属部门等关键元数据', detail: '15张表缺少业务名称、归属部门等关键元数据', suggestion: '补充15张表的业务说明和技术描述', tags: ['元数据', '描述缺失'], actionUrl: '/catalog/table-meta' }
  ]
}

// ============================================================
// 7. 数据概览仪表盘
// ============================================================
const dashboardOverview = { 
  healthScore: 76, healthGrade: 'B', healthColor: '#2563EB', relationCoverage: 85,
  totalTablespaces: 12, totalTables: 605, totalRelations: 328,
  autoDiscovered: 256, manuallyConfigured: 72, pendingReview: 18,
  crossTablespaceRelations: 89, sameTablespaceRelations: 239,
  lastScanTime: '2026-07-26 08:30:00', dbStatus: 'NORMAL', dbVersion: 'Oracle 19c'
}

const dashboardStatCards = [
  { key: 'tableCount', total: 350, trend: 'up', trendValue: 12, subStats: [{ label: '核心表', value: 48 }, { label: '今日新增', value: 3 }], label: '数据表总量', icon: 'table', color: 'blue' },
  { key: 'qualityScore', total: 82, trend: 'up', trendValue: 3.5, subStats: [{ label: '通过率', value: '96.8%' }, { label: '待处理', value: 23 }], label: '质量评分', icon: 'check-circle', color: 'green' },
  { key: 'standardCoverage', total: 65, trend: 'up', trendValue: 8, subStats: [{ label: '已绑定', value: 156 }, { label: '标准条目', value: 42 }], label: '标准覆盖率(%)', icon: 'file-text', color: 'orange' },
  { key: 'securityScore', total: 75, trend: 'down', trendValue: 2, subStats: [{ label: '高风险', value: 5 }, { label: '待处理', value: 17 }], label: '安全评分', icon: 'safety', color: 'red' }
]

const dashboardChangeTrend = Array.from({ length: 7 }, (_, i) => {
  const d = new Date(Date.now() - (6 - i) * 86400000)
  return {
    date: `${d.getMonth() + 1}/${d.getDate()}`,
    add: Math.floor(Math.random() * 8),
    modify: Math.floor(Math.random() * 5),
    drop: Math.floor(Math.random() * 2)
  }
})

const dashboardIssueDistribution = [
  { name: '完整性', value: 45 }, { name: '准确性', value: 38 },
  { name: '一致性', value: 52 }, { name: '规范性', value: 28 },
  { name: '安全性', value: 28 }
]

const dashboardActivities = [
  { title: '张建国 更新了飞行记录表结构', time: ago(1), type: 'change' },
  { title: '质量巡检任务完成, 发现8个问题', time: ago(2), type: 'quality' },
  { title: '李明辉 新增数据脱敏策略 2条', time: ago(3), type: 'security' },
  { title: '标准条目审批通过 5条', time: ago(5), type: 'standard' },
  { title: '数据治理评分更新: 76.5分', time: ago(8), type: 'governance' }
]

// ============================================================
// 8. API市场 & NL2SQL
// ============================================================
const apiMarket = [
  { id: 1, apiName: '飞行记录查询接口', apiPath: '/api/v1/flight/record', method: 'GET',
    description: '根据飞行架次号、日期范围、飞行员等条件查询飞行记录明细', category: '飞行数据', status: 'PUBLISHED',
    createTime: ago(720), creator: '张建国', callCount: 12500 },
  { id: 2, apiName: '发动机遥测数据接口', apiPath: '/api/v1/engine/telemetry', method: 'GET',
    description: '实时查询发动机运行参数，支持按发动机SN和时间范围筛选', category: '发动机', status: 'PUBLISHED',
    createTime: ago(480), creator: '李明辉', callCount: 28600 },
  { id: 3, apiName: '维修记录写入接口', apiPath: '/api/v1/maintenance/log', method: 'POST',
    description: '录入维修任务执行记录，支持批量导入', category: '维修保障', status: 'PUBLISHED',
    createTime: ago(360), creator: '王海峰', callCount: 4300 },
  { id: 4, apiName: '备件库存查询接口', apiPath: '/api/v1/part/inventory', method: 'GET',
    description: '按件号、库位等条件查询航材备件库存情况', category: '维修保障', status: 'PUBLISHED',
    createTime: ago(240), creator: '王海峰', callCount: 8100 },
  { id: 5, apiName: '质量检验统计接口', apiPath: '/api/v1/quality/stats', method: 'GET',
    description: '按时间、产线等维度统计质量检验通过率、缺陷分布', category: '生产制造', status: 'PUBLISHED',
    createTime: ago(168), creator: '赵志强', callCount: 6200 },
  { id: 6, apiName: '飞行员资质查询接口', apiPath: '/api/v1/hr/pilot-cert', method: 'GET',
    description: '查询飞行员和技术人员资质证书状态', category: '人力资源', status: 'PUBLISHED',
    createTime: ago(96), creator: '陈丽华', callCount: 2100 }
]

const smartQueryHistory = [
  { id: 1, question: '上月飞行时长超过50小时的飞行员名单', createTime: '今天 14:30', sql: 'SELECT PILOT_NAME, SUM(FLIGHT_DURATION) FROM FLIGHT_RECORD WHERE TAKEOFF_TIME >= ADD_MONTHS(SYSDATE,-1) GROUP BY PILOT_NAME HAVING SUM(FLIGHT_DURATION) > 50' },
  { id: 2, question: '最近7天发动机T4温度超过900°C的记录', createTime: '今天 10:15', sql: 'SELECT * FROM ENGINE_TELEMETRY WHERE T4_TEMP > 900 AND RECORD_TIME >= SYSDATE - 7' },
  { id: 3, question: '各部门质量检验通过率排名', createTime: '昨天 16:45', sql: `SELECT DEPT_NAME, ROUND(SUM(CASE WHEN RESULT='PASS' THEN 1 ELSE 0 END)/COUNT(*)*100,1) AS PASS_RATE FROM QUALITY_INSPECTION GROUP BY DEPT_NAME ORDER BY PASS_RATE DESC` },
  { id: 4, question: '备件库存低于安全库存的清单', createTime: '昨天 09:20', sql: 'SELECT * FROM PART_INVENTORY WHERE QUANTITY < SAFETY_STOCK ORDER BY QUANTITY ASC' },
  { id: 5, question: '飞行员培训完成率统计', createTime: '3天前', sql: 'SELECT PILOT_NAME, COMPLETED_ITEMS, TOTAL_ITEMS, ROUND(COMPLETED_ITEMS/TOTAL_ITEMS*100,1) AS COMPLETION_RATE FROM PILOT_TRAINING_SUMMARY' }
]

const queryHistory = [
  { id: 1, sqlText: 'SELECT * FROM FLIGHT_RECORD WHERE FLIGHT_NO = \'WZ10-2026101\'', tableName: 'FLIGHT_RECORD',
    rowCount: 1, executionTime: 0.15, queryTime: ago(0.5) },
  { id: 2, sqlText: 'SELECT PILOT_NAME, COUNT(*) AS CNT FROM FLIGHT_RECORD GROUP BY PILOT_NAME ORDER BY CNT DESC',
    tableName: 'FLIGHT_RECORD', rowCount: 12, executionTime: 0.32, queryTime: ago(1) },
  { id: 3, sqlText: 'SELECT * FROM ENGINE_TELEMETRY WHERE ENGINE_SN = \'WZ10-ET-001\' AND RECORD_TIME >= SYSDATE - 7',
    tableName: 'ENGINE_TELEMETRY', rowCount: 2016, executionTime: 1.25, queryTime: ago(2) },
  { id: 4, sqlText: 'SELECT TABLE_NAME, ROW_COUNT FROM TABLE_META ORDER BY ROW_COUNT DESC',
    tableName: 'TABLE_META', rowCount: 10, executionTime: 0.08, queryTime: ago(5) }
]

// ============================================================
// 9. 通知 & 消息
// ============================================================
const changeNotifications = [
  { id: 1, tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', changeType: 'ADD_COLUMN', columnName: 'EMERGENCY_FLAG', oldValue: '-', newValue: 'NUMBER(1)', changeDetail: '新增字段: EMERGENCY_FLAG(应急标识)', changeTime: ago(6), isConfirmed: 0, remark: '', readStatus: 'UNREAD' },
  { id: 2, tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', changeType: 'MODIFY_COLUMN', columnName: 'T4_TEMP', oldValue: 'NUMBER(8,2)', newValue: 'NUMBER(10,2)', changeDetail: 'T4_TEMP字段类型由NUMBER(8,2)调整为NUMBER(10,2)', changeTime: ago(12), isConfirmed: 1, remark: '', readStatus: 'UNREAD' },
  { id: 3, tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA', changeType: 'ADD_COLUMN', columnName: 'REPAIR_COST', oldValue: '-', newValue: 'NUMBER(12,2)', changeDetail: '新增字段: REPAIR_COST(维修费用)', changeTime: ago(24), isConfirmed: 0, remark: '', readStatus: 'READ' },
  { id: 4, tableName: 'PILOT_TRAINING', tablespace: 'TRAIN_DATA', changeType: 'DROP_COLUMN', columnName: 'OLD_CERT_NO', oldValue: 'VARCHAR2(50)', newValue: '-', changeDetail: '删除字段: OLD_CERT_NO(旧证书编号)', changeTime: ago(48), isConfirmed: 2, remark: '该字段仍有业务系统在使用', readStatus: 'READ' },
  { id: 5, tableName: 'QUALITY_INSPECTION', tablespace: 'QUALITY_DATA', changeType: 'MODIFY_COLUMN', columnName: 'INSPECTION_RESULT', oldValue: 'VARCHAR2(20)', newValue: 'VARCHAR2(50)', changeDetail: 'INSPECTION_RESULT字段长度由20调整为50', changeTime: ago(72), isConfirmed: 1, remark: '', readStatus: 'READ' }
]

const messages = [
  { id: 1, type: 'STRUCTURE_CHANGE', title: '表结构变更通知', content: 'FLIGHT_RECORD 表新增 EMERGENCY_FLAG 字段', tableName: 'FLIGHT_RECORD', createTime: ago(6), isRead: false },
  { id: 2, type: 'STRUCTURE_CHANGE', title: '表结构变更通知', content: 'ENGINE_TELEMETRY 表 T4_TEMP 字段类型变更', tableName: 'ENGINE_TELEMETRY', createTime: ago(12), isRead: false },
  { id: 3, type: 'QUALITY_ISSUE', title: '质量问题通知', content: 'FLIGHT_RECORD 表主键唯一性检查发现异常', tableName: 'FLIGHT_RECORD', createTime: ago(2), isRead: false },
  { id: 4, type: 'QUALITY_ISSUE', title: '质量问题通知', content: 'ENGINE_TELEMETRY T4温度超阈值告警', tableName: 'ENGINE_TELEMETRY', createTime: ago(6), isRead: false },
  { id: 5, type: 'SYSTEM_NOTICE', title: '系统通知', content: '数据治理月度评分已更新，当前评分76.5分，排名12/36', tableName: '-', createTime: ago(8), isRead: false },
  { id: 6, type: 'SYSTEM_NOTICE', title: '系统通知', content: '2026年8月数据巡检计划已发布，请各数据负责人关注', tableName: '-', createTime: ago(24), isRead: true }
]

// ============================================================
// 10. 服务监控 & 使用统计
// ============================================================
const serviceMonitor = {
  stats: { totalCalls: 128500, callChange: '+12.5%', currentQps: 156, peakQps: 423, successRate: 99.2, failedCount: 1028, avgLatency: 45, p99Latency: 210 },
  // 字段对齐 ServiceMonitorView 期望：online/todayCalls/successRate/avgLatency/healthScore/id
  apiList: [
    { id: 1, apiName: '飞行记录查询', apiPath: '/api/v1/flight/record', online: true, todayCalls: 45000, successRate: 99.7, avgLatency: 35, healthScore: 95, currentQps: 56, peakQps: 180, failedCount: 135, p99Latency: 120 },
    { id: 2, apiName: '发动机遥测查询', apiPath: '/api/v1/engine/telemetry', online: true, todayCalls: 62000, successRate: 99.2, avgLatency: 52, healthScore: 92, currentQps: 78, peakQps: 223, failedCount: 496, p99Latency: 210 },
    { id: 3, apiName: '维修记录写入', apiPath: '/api/v1/maintenance/log', online: true, todayCalls: 8500, successRate: 98.8, avgLatency: 28, healthScore: 88, currentQps: 12, peakQps: 45, failedCount: 102, p99Latency: 85 },
    { id: 4, apiName: '备件库存查询', apiPath: '/api/v1/part/inventory', online: false, todayCalls: 13000, successRate: 99.5, avgLatency: 41, healthScore: 90, currentQps: 10, peakQps: 60, failedCount: 65, p99Latency: 95 },
    { id: 5, apiName: '人员资质查询', apiPath: '/api/v1/hr/cert', online: true, todayCalls: 2100, successRate: 99.9, avgLatency: 22, healthScore: 98, currentQps: 5, peakQps: 28, failedCount: 2, p99Latency: 60 }
  ]
}

const usageStats = {
  stats: { monthlyCalls: 385000, dailyAvg: 12400, remainingQuota: 615000, totalQuota: 1000000, usedQuota: 385000, successRate: 99.2, failedCount: 3080, avgLatency: 45, timeoutCount: 120 },
  callRecords: [
    { id: 1, apiPath: '/api/v1/flight/record', method: 'GET', callTime: ago(1), latency: 35, status: 200, userName: '张建国' },
    { id: 2, apiPath: '/api/v1/engine/telemetry', method: 'GET', callTime: ago(2), latency: 48, status: 200, userName: '李明辉' },
    { id: 3, apiPath: '/api/v1/maintenance/log', method: 'POST', callTime: ago(3), latency: 22, status: 201, userName: '王海峰' },
    { id: 4, apiPath: '/api/v1/engine/telemetry', method: 'GET', callTime: ago(4), latency: 520, status: 500, userName: '李明辉' },
    { id: 5, apiPath: '/api/v1/part/inventory', method: 'GET', callTime: ago(5), latency: 40, status: 200, userName: '王海峰' }
  ],
  // V5.3: 调用趋势数据（最近30天）
  trend: [
    { date: '07-01', calls: 11200, latency: 42 },
    { date: '07-02', calls: 10800, latency: 45 },
    { date: '07-03', calls: 12500, latency: 38 },
    { date: '07-04', calls: 13400, latency: 44 },
    { date: '07-05', calls: 11800, latency: 50 },
    { date: '07-06', calls: 9600, latency: 41 },
    { date: '07-07', calls: 8500, latency: 39 },
    { date: '07-08', calls: 14200, latency: 46 },
    { date: '07-09', calls: 15100, latency: 43 },
    { date: '07-10', calls: 13700, latency: 47 },
    { date: '07-11', calls: 12800, latency: 40 },
    { date: '07-12', calls: 14500, latency: 48 },
    { date: '07-13', calls: 11900, latency: 42 },
    { date: '07-14', calls: 10600, latency: 37 },
    { date: '07-15', calls: 13200, latency: 45 },
    { date: '07-16', calls: 14100, latency: 49 },
    { date: '07-17', calls: 15300, latency: 44 },
    { date: '07-18', calls: 13800, latency: 41 },
    { date: '07-19', calls: 12400, latency: 43 },
    { date: '07-20', calls: 11600, latency: 46 },
    { date: '07-21', calls: 9900, latency: 38 },
    { date: '07-22', calls: 13500, latency: 44 },
    { date: '07-23', calls: 14700, latency: 47 },
    { date: '07-24', calls: 13900, latency: 40 },
    { date: '07-25', calls: 15200, latency: 45 },
    { date: '07-26', calls: 12100, latency: 42 },
    { date: '07-27', calls: 10900, latency: 39 },
    { date: '07-28', calls: 14300, latency: 46 },
    { date: '07-29', calls: 13100, latency: 43 },
    { date: '07-30', calls: 12400, latency: 45 }
  ]
}

// ============================================================
// 11. 收藏查询
// ============================================================
const favorites = [
  { id: 1, favoriteName: '飞行记录月度统计', question: '上月飞行时长超过50小时的飞行员', sql: 'SELECT PILOT_NAME, SUM(FLIGHT_DURATION) FROM FLIGHT_RECORD WHERE TAKEOFF_TIME >= ADD_MONTHS(SYSDATE,-1) GROUP BY PILOT_NAME HAVING SUM(FLIGHT_DURATION) > 50', createTime: ago(168) },
  { id: 2, favoriteName: '发动机高温告警', question: '最近7天发动机T4超过900°C的记录', sql: 'SELECT * FROM ENGINE_TELEMETRY WHERE T4_TEMP > 900 AND RECORD_TIME >= SYSDATE - 7 ORDER BY T4_TEMP DESC', createTime: ago(96) },
  { id: 3, favoriteName: '质量检验通过率', question: '各部门质量检验通过率排名', sql: `SELECT DEPT_NAME, ROUND(SUM(CASE WHEN RESULT='PASS' THEN 1 ELSE 0 END)/COUNT(*)*100,1) AS PASS_RATE FROM QUALITY_INSPECTION GROUP BY DEPT_NAME ORDER BY PASS_RATE DESC`, createTime: ago(72) },
  { id: 4, favoriteName: '备件库存预警', question: '备件库存低于安全库存清单', sql: 'SELECT * FROM PART_INVENTORY WHERE QUANTITY < SAFETY_STOCK ORDER BY (SAFETY_STOCK - QUANTITY) DESC', createTime: ago(48) },
  { id: 5, favoriteName: '飞行员培训统计', question: '飞行员培训完成率', sql: 'SELECT PILOT_NAME, COMPLETED_ITEMS, TOTAL_ITEMS, ROUND(COMPLETED_ITEMS/TOTAL_ITEMS*100,1) AS COMPLETION_RATE FROM PILOT_TRAINING_SUMMARY ORDER BY COMPLETION_RATE ASC', createTime: ago(24) }
]

// ============================================================
// 12. 资产目录 & 生命周期
// ============================================================
// 与后端 AssetCatalogService.stats() 返回字段对齐：
//   totalTables、approvedTables、pendingTables、tagCount、taggedTables
const assetCatalogStats = { totalTables: 605, approvedTables: 520, pendingTables: 85, tagCount: 24, taggedTables: 480 }

const assetLifecycleData = sourceTables.map(t => ({
  ...t,
  lifecycleStage: LIFECYCLE_STAGE_MAP[t.lifecycle] || '创建中',
  tableComment: t.tableCnName,
  businessDomainId: t.domainId,
  columnCount: 8 + (t.id % 12),
  approveStatus: t.approveStatus === 'APPROVED' ? '已审批' : '待审批',
  stage: ['PRODUCTION', 'PRODUCTION', 'PRODUCTION', 'PRODUCTION', 'PRODUCTION', 'PRODUCTION', 'UAT', 'PRODUCTION', 'PRODUCTION', 'PRODUCTION'][t.id - 1],
  changeCount: Math.floor(Math.random() * 30),
  accessFrequency: ['高频', '高频', '中频', '中频', '高频', '低频', '低频', '中频', '低频', '低频'][t.id - 1],
  lastChange: ago(Math.floor(Math.random() * 720))
}))

// ============================================================
// 13. 数据血缘节点（ECharts 力导向图）
// ============================================================
const lineageNodes = [
  { name: 'FLIGHT_RECORD', category: 0, symbolSize: 40, label: { show: true } },
  { name: 'FLIGHT_ROUTE', category: 0, symbolSize: 30, label: { show: true } },
  { name: 'ENGINE_TELEMETRY', category: 1, symbolSize: 35, label: { show: true } },
  { name: 'MAINTENANCE_LOG', category: 2, symbolSize: 30, label: { show: true } },
  { name: 'PART_INVENTORY', category: 2, symbolSize: 28, label: { show: true } },
  { name: 'QUALITY_INSPECTION', category: 3, symbolSize: 30, label: { show: true } },
  { name: 'COST_CENTER', category: 4, symbolSize: 25, label: { show: true } }
]

const lineageLinks = [
  { source: 'FLIGHT_RECORD', target: 'FLIGHT_ROUTE', value: '航线关联' },
  { source: 'ENGINE_TELEMETRY', target: 'MAINTENANCE_LOG', value: '发动机维修' },
  { source: 'MAINTENANCE_LOG', target: 'PART_INVENTORY', value: '备件消耗' },
  { source: 'MAINTENANCE_LOG', target: 'COST_CENTER', value: '成本归集' },
  { source: 'FLIGHT_RECORD', target: 'QUALITY_INSPECTION', value: '飞行质量' }
]

const lineageCategories = [
  { name: '飞行数据' }, { name: '发动机' }, { name: '维修保障' }, { name: '生产制造' }, { name: '财务' }
]

// ============================================================
// 14. 概要指标
// ============================================================
const profileMetrics = [
  { id: 1, metricCode: 'TABLE_ROW_COUNT', metricName: '表行数', metricType: 'table', applyDataType: '数值',
    sqlTemplate: 'SELECT COUNT(*) FROM ${TABLE_NAME}', resultType: '数值', description: '统计表的记录总数', sortOrder: 1, status: 1 },
  { id: 2, metricCode: 'NULL_RATE', metricName: '空值率', metricType: 'column', applyDataType: '数值',
    sqlTemplate: 'SELECT ROUND(COUNT(CASE WHEN ${COLUMN_NAME} IS NULL THEN 1 END)/COUNT(*)*100, 2) FROM ${TABLE_NAME}', resultType: '百分比', description: '统计字段空值比例', sortOrder: 2, status: 1 },
  { id: 3, metricCode: 'DISTINCT_COUNT', metricName: '唯一值数量', metricType: 'column', applyDataType: '数值',
    sqlTemplate: 'SELECT COUNT(DISTINCT ${COLUMN_NAME}) FROM ${TABLE_NAME}', resultType: '数值', description: '统计字段去重后的值个数', sortOrder: 3, status: 1 },
  { id: 4, metricCode: 'MAX_VALUE', metricName: '最大值', metricType: 'column', applyDataType: '数值',
    sqlTemplate: 'SELECT MAX(${COLUMN_NAME}) FROM ${TABLE_NAME}', resultType: '数值', description: '获取字段最大值', sortOrder: 4, status: 1 },
  { id: 5, metricCode: 'DATA_FRESHNESS', metricName: '数据新鲜度', metricType: 'table', applyDataType: '数值',
    sqlTemplate: 'SELECT MAX(UPDATE_TIME) FROM ${TABLE_NAME}', resultType: '时间', description: '记录表最近一次更新距今的小时数', sortOrder: 5, status: 1 }
]

// ============================================================
// 15. 巡检报告
// ============================================================
const inspectionReports = [
  { id: 1, title: '2026年7月第4周数据全面巡检报告', reportName: '2026年7月第4周数据全面巡检报告', scope: 'ALL', score: 82, totalIssues: 23, criticalIssues: 5, mediumIssues: 12, lowIssues: 6, createTime: '2026-07-25 10:30', generateTime: ago(48), summary: '本次巡检覆盖605张表，发现问题23个(严重5个/中等12个/轻微6个)，整体质量评分82分', status: 'COMPLETED', duration: 7200, tablesCovered: 605, rulesExecuted: 42 },
  { id: 2, title: '飞行数据域质量专项巡检报告', reportName: '飞行数据域质量专项巡检报告', scope: 'QUALITY', score: 86, totalIssues: 14, criticalIssues: 2, mediumIssues: 8, lowIssues: 4, createTime: '2026-07-23 14:15', generateTime: ago(96), summary: '飞行数据域共127张表，重点检查飞行记录和航线数据的完整性和准确性', status: 'COMPLETED', duration: 3600, tablesCovered: 127, rulesExecuted: 18 },
  { id: 3, title: '2026年7月第3周数据全面巡检报告', reportName: '2026年7月第3周数据全面巡检报告', scope: 'ALL', score: 79, totalIssues: 31, criticalIssues: 7, mediumIssues: 16, lowIssues: 8, createTime: '2026-07-18 10:00', generateTime: ago(216), summary: '整体质量评分79分，较上周下降3分，主要受主键重复问题影响', status: 'COMPLETED', duration: 7500, tablesCovered: 605, rulesExecuted: 42 },
  { id: 4, title: '数据安全专项巡检报告', reportName: '数据安全专项巡检报告', scope: 'SECURITY', score: 91, totalIssues: 8, criticalIssues: 1, mediumIssues: 4, lowIssues: 3, createTime: '2026-07-15 09:20', generateTime: ago(288), summary: '安全策略执行情况良好，发现1处敏感字段未脱敏，建议立即处理', status: 'COMPLETED', duration: 1800, tablesCovered: 605, rulesExecuted: 12 },
  { id: 5, title: '治理合规专项巡检报告', reportName: '治理合规专项巡检报告', scope: 'GOVERNANCE', score: 88, totalIssues: 12, criticalIssues: 3, mediumIssues: 6, lowIssues: 3, createTime: '2026-07-10 16:45', generateTime: ago(408), summary: '治理合规评分88分，标准条目覆盖率92%，3项标准未绑定到具体表', status: 'COMPLETED', duration: 2400, tablesCovered: 605, rulesExecuted: 24 },
  { id: 6, title: '2026年7月第2周数据全面巡检报告', reportName: '2026年7月第2周数据全面巡检报告', scope: 'ALL', score: 84, totalIssues: 19, criticalIssues: 4, mediumIssues: 10, lowIssues: 5, createTime: '2026-07-11 10:30', generateTime: ago(432), summary: '整体质量评分84分，主键重复问题较上周减少2个，改善趋势明显', status: 'COMPLETED', duration: 7200, tablesCovered: 605, rulesExecuted: 42 },
  { id: 7, title: '发动机数据域质量专项巡检报告', reportName: '发动机数据域质量专项巡检报告', scope: 'QUALITY', score: 77, totalIssues: 18, criticalIssues: 4, mediumIssues: 9, lowIssues: 5, createTime: '2026-07-05 14:00', generateTime: ago(576), summary: '发动机数据域95张表，发现外键缺失4处，空值率超标9处', status: 'COMPLETED', duration: 3000, tablesCovered: 95, rulesExecuted: 18 },
  { id: 8, title: '2026年7月第1周数据全面巡检报告', reportName: '2026年7月第1周数据全面巡检报告', scope: 'ALL', score: 81, totalIssues: 26, criticalIssues: 6, mediumIssues: 13, lowIssues: 7, createTime: '2026-07-04 10:00', generateTime: ago(600), summary: '整体质量评分81分，问题数较上月减少15%，治理初见成效', status: 'COMPLETED', duration: 7300, tablesCovered: 605, rulesExecuted: 42 },
  { id: 9, title: '维修数据域安全专项巡检报告', reportName: '维修数据域安全专项巡检报告', scope: 'SECURITY', score: 89, totalIssues: 6, criticalIssues: 1, mediumIssues: 3, lowIssues: 2, createTime: '2026-06-28 09:15', generateTime: ago(720), summary: '维修数据域安全评分89分，1处故障描述字段需补充脱敏策略', status: 'COMPLETED', duration: 1500, tablesCovered: 78, rulesExecuted: 12 },
  { id: 10, title: '2026年6月第4周数据全面巡检报告', reportName: '2026年6月第4周数据全面巡检报告', scope: 'ALL', score: 78, totalIssues: 33, criticalIssues: 8, mediumIssues: 17, lowIssues: 8, createTime: '2026-06-27 10:30', generateTime: ago(768), summary: '整体质量评分78分，问题数较上周增加4个，需关注主键重复趋势', status: 'COMPLETED', duration: 7400, tablesCovered: 605, rulesExecuted: 42 },
  { id: 11, title: '航电系统数据域质量专项巡检报告', reportName: '航电系统数据域质量专项巡检报告', scope: 'QUALITY', score: 85, totalIssues: 11, criticalIssues: 2, mediumIssues: 6, lowIssues: 3, createTime: '2026-06-20 14:30', generateTime: ago(900), summary: '航电数据域88张表，2处外键缺失，6处空值率超标', status: 'COMPLETED', duration: 2800, tablesCovered: 88, rulesExecuted: 18 },
  { id: 12, title: '2026年6月第3周数据全面巡检报告', reportName: '2026年6月第3周数据全面巡检报告', scope: 'ALL', score: 80, totalIssues: 28, criticalIssues: 6, mediumIssues: 14, lowIssues: 8, createTime: '2026-06-20 10:00', generateTime: ago(936), summary: '整体质量评分80分，治理专项推进后改善2分', status: 'COMPLETED', duration: 7200, tablesCovered: 605, rulesExecuted: 42 }
]

const inspectionReportDetail = {
  id: 1,
  reportName: '2026年7月第4周数据全面巡检报告',
  title: '2026年7月第4周数据全面巡检报告',
  scope: 'ALL',
  score: 82,
  totalIssues: 23,
  criticalIssues: 5,
  mediumIssues: 12,
  lowIssues: 6,
  createTime: '2026-07-25 10:30',
  generateTime: ago(48),
  duration: 7200,
  tablesCovered: 605,
  rulesExecuted: 42,
  summary: '本次巡检覆盖605张表，发现问题23个(严重5个/中等12个/轻微6个)，整体质量评分82分',
  content: '# 2026年7月第4周数据全面巡检报告\n\n## 一、巡检概况\n\n- **巡检时间**：2026-07-25 10:00 - 2026-07-25 12:00\n- **覆盖表数**：605张\n- **检查规则数**：42条\n- **发现问题数**：23个\n- **综合评分**：82分\n\n## 二、问题分布\n\n| 严重程度 | 数量 | 占比 |\n| --- | --- | --- |\n| 严重 | 5 | 21.7% |\n| 中等 | 12 | 52.2% |\n| 轻微 | 6 | 26.1% |\n\n## 三、严重问题详情\n\n1. **FLIGHT_RECORD 主键重复**（3处）：FLIGHT_NO字段存在重复值，影响数据唯一性\n2. **ENGINE_TELEMETRY 外键缺失**（2处）：ENGINE_SN字段未建立外键约束，存在孤立数据风险\n\n## 四、改进建议\n\n1. 立即处理FLIGHT_RECORD表主键重复问题\n2. 补充ENGINE_TELEMETRY外键约束\n3. 对空值率超标的6张表进行数据补全\n4. 统一日期格式为ISO 8601标准\n\n---\n\n*报告生成人：系统自动生成 | 生成时间：2026-07-25 10:30*',
  sections: [
    { title: '一、巡检概况', content: '巡检时间: 2026-07-25 10:00 - 2026-07-25 12:00，覆盖表数: 605，检查规则数: 42，发现问题数: 23' },
    { title: '二、质量问题汇总', content: '严重问题5个: 主键重复3个、外键缺失2个；中等问题12个: 空值率超标6个、格式不规范4个、数据范围异常2个；轻微问题6个: 注释缺失4个、命名不规范2个' },
    { title: '三、改进建议', content: '1.立即处理FLIGHT_RECORD表主键重复问题；2.补充ENGINE_TELEMETRY外键约束；3.对空值率超标的6张表进行数据补全；4.统一日期格式为ISO 8601标准' }
  ]
}

// ============================================================
// 16. 治理日历
// ============================================================
// 治理日历事件（与后端 GovernanceCalendarService 事件类型对齐：
//   QUALITY_CHECK / DATA_AUDIT / BACKUP / CLEANUP / GOVERNANCE_REVIEW）
// 同时保留 eventDate 字段兼容前端 GovernanceCalendarView 组件
const governanceCalendar = (function() {
  const events = []
  const typeMap = {
    check: { eventType: 'QUALITY_CHECK', relatedTable: 'QUALITY_CHECK_RESULT', desc: '定期数据质量巡检，检查关键指标是否达标' },
    audit: { eventType: 'DATA_AUDIT', relatedTable: null, desc: '季度数据审计，检查数据合规性' },
    backup: { eventType: 'BACKUP', relatedTable: null, desc: '全量数据备份' },
    cleanup: { eventType: 'CLEANUP', relatedTable: null, desc: '过期数据清理，索引优化任务' },
    review: { eventType: 'GOVERNANCE_REVIEW', relatedTable: null, desc: '治理评审会议，数据血缘关系更新' }
  }
  let id = 1
  for (let i = 0; i < 31; i++) {
    const day = i + 1
    const dateStr = `2026-07-${String(day).padStart(2, '0')}`
    if (day % 7 === 1) {
      events.push({ id: id++, title: '数据质量检查', eventType: 'QUALITY_CHECK', eventDate: dateStr, eventTime: `${dateStr} 10:00:00`, description: typeMap.check.desc, relatedTable: typeMap.check.relatedTable })
    }
    if (day % 10 === 5) {
      events.push({ id: id++, title: '治理评审会议', eventType: 'GOVERNANCE_REVIEW', eventDate: dateStr, eventTime: `${dateStr} 14:00:00`, description: typeMap.review.desc, relatedTable: typeMap.review.relatedTable })
    }
    if (day % 15 === 1) {
      events.push({ id: id++, title: '季度数据审计', eventType: 'DATA_AUDIT', eventDate: dateStr, eventTime: `${dateStr} 09:30:00`, description: typeMap.audit.desc, relatedTable: typeMap.audit.relatedTable })
    }
    if (day % 3 === 0) {
      events.push({ id: id++, title: '过期数据清理', eventType: 'CLEANUP', eventDate: dateStr, eventTime: `${dateStr} 18:00:00`, description: typeMap.cleanup.desc, relatedTable: typeMap.cleanup.relatedTable })
    }
    if (day % 20 === 0) {
      events.push({ id: id++, title: '全量数据备份', eventType: 'BACKUP', eventDate: dateStr, eventTime: `${dateStr} 01:00:00`, description: typeMap.backup.desc, relatedTable: typeMap.backup.relatedTable })
    }
  }
  return events
})()

// ============================================================
// 17. 分类分级审计日志
// ============================================================
const classificationAuditLogs = [
  { id: 1, createTime: ago(2), operationType: 'ASSIGN_GRADE', tableName: 'FLIGHT_RECORD', columnName: 'FLIGHT_NO', oldGrade: null, oldGradeName: null, newGrade: 'INTERNAL', newGradeName: '内部', changeReason: '初始分级', operator: '张建国' },
  { id: 2, createTime: ago(6), operationType: 'CHANGE_GRADE', tableName: 'ENGINE_TELEMETRY', columnName: 'T4_TEMP', oldGrade: 'INTERNAL', oldGradeName: '内部', newGrade: 'CONFIDENTIAL', newGradeName: '机密', changeReason: '温度参数涉及发动机核心性能', operator: '李明辉' },
  { id: 3, createTime: ago(12), operationType: 'CHANGE_GRADE', tableName: 'COST_CENTER', columnName: 'BUDGET_AMOUNT', oldGrade: 'INTERNAL', oldGradeName: '内部', newGrade: 'CONFIDENTIAL', newGradeName: '机密', changeReason: '预算金额涉及敏感财务数据', operator: '刘志远' },
  { id: 4, createTime: ago(24), operationType: 'ASSIGN_CATEGORY', tableName: 'FLIGHT_ROUTE', columnName: 'WAYPOINT_LAT', oldGrade: null, oldGradeName: null, newGrade: 'SECRET', newGradeName: '秘密', changeReason: '航点坐标涉及国防安全', operator: '张建国' },
  { id: 5, createTime: ago(48), operationType: 'SCAN_CONFIRM', tableName: 'MAINTENANCE_LOG', columnName: 'FAULT_DESC', oldGrade: 'INTERNAL', oldGradeName: '内部', newGrade: 'INTERNAL', newGradeName: '内部', changeReason: '扫描确认无变更', operator: '王海峰' },
  { id: 6, createTime: ago(72), operationType: 'CHANGE_CATEGORY', tableName: 'PILOT_TRAINING', columnName: 'MEDICAL_RECORD', oldGrade: 'INTERNAL', oldGradeName: '内部', newGrade: 'CONFIDENTIAL', newGradeName: '机密', changeReason: '医疗记录属于个人隐私数据', operator: '陈丽华' },
]

// ============================================================
// 19. 分类分级扫描任务
// ============================================================
const classificationScanTasks = [
  { id: 1, taskName: '全量扫描-20260726', scanScope: 'ALL', status: 'COMPLETED', totalTables: 605, scannedTables: 605, startTime: ago(24), endTime: ago(23), creator: '系统管理员' },
  { id: 2, taskName: '飞行数据域扫描', scanScope: 'FLIGHT', status: 'RUNNING', totalTables: 127, scannedTables: 89, startTime: ago(1), endTime: null, creator: '张建国' },
  { id: 3, taskName: '发动机数据域扫描', scanScope: 'ENGINE', status: 'PENDING', totalTables: 85, scannedTables: 0, startTime: null, endTime: null, creator: '李明辉' }
]

const classificationScanResults = [
  { id: 1, taskId: 1, tableName: 'FLIGHT_RECORD', columnName: 'PILOT_NAME', ruleName: '人员姓名识别', matchedGrade: 'INTERNAL', gradeName: '内部', categoryName: '个人信息', confirmStatus: 'PENDING', scanTime: ago(23) },
  { id: 2, taskId: 1, tableName: 'ENGINE_TELEMETRY', columnName: 'T4_TEMP', ruleName: '温度参数识别', matchedGrade: 'CONFIDENTIAL', gradeName: '机密', categoryName: '发动机数据', confirmStatus: 'CONFIRMED', scanTime: ago(23) },
  { id: 3, taskId: 1, tableName: 'COST_CENTER', columnName: 'BUDGET_AMOUNT', ruleName: '金额数据识别', matchedGrade: 'CONFIDENTIAL', gradeName: '机密', categoryName: '财务数据', confirmStatus: 'PENDING', scanTime: ago(23) },
  { id: 4, taskId: 1, tableName: 'MAINTENANCE_LOG', columnName: 'FAULT_DESC', ruleName: '故障描述识别', matchedGrade: 'INTERNAL', gradeName: '内部', categoryName: '维修保障', confirmStatus: 'IGNORE', scanTime: ago(23) },
  { id: 5, taskId: 1, tableName: 'PILOT_TRAINING', columnName: 'MEDICAL_RECORD', ruleName: '医疗信息识别', matchedGrade: 'CONFIDENTIAL', gradeName: '机密', categoryName: '个人信息', confirmStatus: 'PENDING', scanTime: ago(23) },
  { id: 6, taskId: 2, tableName: 'FLIGHT_PARAMETER', columnName: 'ALTITUDE', ruleName: '飞行参数识别', matchedGrade: 'SECRET', gradeName: '秘密', categoryName: '飞行数据', confirmStatus: 'PENDING', scanTime: ago(1) },
  { id: 7, taskId: 2, tableName: 'FLIGHT_PARAMETER', columnName: 'SPEED', ruleName: '飞行参数识别', matchedGrade: 'INTERNAL', gradeName: '内部', categoryName: '飞行数据', confirmStatus: 'PENDING', scanTime: ago(1) },
  { id: 8, taskId: 2, tableName: 'FLIGHT_TRACK', columnName: 'LATITUDE', ruleName: '地理位置识别', matchedGrade: 'SECRET', gradeName: '秘密', categoryName: '飞行数据', confirmStatus: 'PENDING', scanTime: ago(1) },
  { id: 9, taskId: 3, tableName: 'ENGINE_PERFORMANCE', columnName: 'THRUST', ruleName: '发动机参数识别', matchedGrade: 'CONFIDENTIAL', gradeName: '机密', categoryName: '发动机数据', confirmStatus: 'PENDING', scanTime: null }
]

// ============================================================
// 20. 分类识别规则
// ============================================================
const classificationRules = [
  { id: 1, ruleName: '身份证号识别', ruleType: 'COLUMN_NAME_PATTERN', pattern: 'ID_CARD|IDENTITY|SFZ', targetGrade: 'SECRET', priority: 1, enabled: 'Y', description: '匹配列名包含身份证相关关键词' },
  { id: 2, ruleName: '手机号识别', ruleType: 'COLUMN_NAME_PATTERN', pattern: 'PHONE|MOBILE|TEL', targetGrade: 'INTERNAL', priority: 2, enabled: 'Y', description: '匹配列名包含电话相关关键词' },
  { id: 3, ruleName: '金额字段识别', ruleType: 'COLUMN_NAME_PATTERN', pattern: 'AMOUNT|MONEY|BUDGET|COST|PRICE', targetGrade: 'CONFIDENTIAL', priority: 3, enabled: 'Y', description: '匹配列名包含金额相关关键词' },
  { id: 4, ruleName: '人员姓名识别', ruleType: 'COLUMN_NAME_PATTERN', pattern: 'NAME|USER|OWNER|PILOT|STAFF', targetGrade: 'INTERNAL', priority: 4, enabled: 'Y', description: '匹配列名包含人员姓名相关关键词' },
  { id: 5, ruleName: '发动机参数', ruleType: 'TABLE_NAME_PATTERN', pattern: 'ENGINE', targetGrade: 'CONFIDENTIAL', priority: 5, enabled: 'Y', description: '发动机相关表默认机密级' },
  { id: 6, ruleName: '航线数据', ruleType: 'TABLE_NAME_PATTERN', pattern: 'ROUTE', targetGrade: 'SECRET', priority: 6, enabled: 'Y', description: '航线相关表默认秘密级' }
]

// ============================================================
// 21. 预警规则
// ============================================================
const alertRules = [
  { id: 1, name: '质量评分下降预警', ruleType: 'QUALITY_SCORE_DROP', severity: 'HIGH', conditionJson: '{"threshold":5,"period":"7d"}', enabled: true, description: '7天内质量评分下降超过5分时告警', lastTriggerTime: ago(48), createTime: ago(720) },
  { id: 2, name: '变更数量激增预警', ruleType: 'CHANGE_SURGE', severity: 'MEDIUM', conditionJson: '{"threshold":20,"period":"24h"}', enabled: true, description: '24小时内变更数超过20条时告警', lastTriggerTime: null, createTime: ago(360) },
  { id: 3, name: '安全风险预警', ruleType: 'SECURITY_RISK', severity: 'CRITICAL', conditionJson: '{"types":["UNAUTHORIZED_ACCESS","DATA_LEAKAGE"]}', enabled: true, description: '检测到未授权访问或数据泄露事件时告警', lastTriggerTime: ago(6), createTime: ago(480) },
  { id: 4, name: '标准覆盖率下降预警', ruleType: 'STANDARD_COVERAGE_DROP', severity: 'LOW', conditionJson: '{"threshold":3,"period":"30d"}', enabled: false, description: '30天内标准覆盖率下降超过3%时告警', lastTriggerTime: null, createTime: ago(240) }
]

// ============================================================
// 22. 系统设置
// ============================================================
const schedules = [
  { jobName: 'qualityCheckJob', jobDesc: '数据质量巡检', cronExpression: '0 6 * * *', enabled: true, lastRunTime: ago(6), nextRunTime: '2026-07-27 06:00:00' },
  { jobName: 'standardCheckJob', jobDesc: '标准合规检查', cronExpression: '0 8 * * 1', enabled: true, lastRunTime: ago(48), nextRunTime: '2026-07-28 08:00:00' },
  { jobName: 'governanceScoreJob', jobDesc: '治理评分计算', cronExpression: '0 2 1 * *', enabled: true, lastRunTime: ago(720), nextRunTime: '2026-08-01 02:00:00' },
  { jobName: 'dataScanJob', jobDesc: '数据安全扫描', cronExpression: '0 22 * * *', enabled: true, lastRunTime: ago(10), nextRunTime: '2026-07-26 22:00:00' },
  { jobName: 'lineageBuildJob', jobDesc: '血缘关系构建', cronExpression: '0 3 * * 0', enabled: false, lastRunTime: null, nextRunTime: '-' }
]

// 系统设置权重配置（与后端 SystemSettingsService 种子数据对齐：
//   weight-completeness / weight-accuracy / weight-consistency / weight-timeliness / weight-security）
// 字段与后端 getConfig() 返回结构一致：{ id, configKey, configValue, description, configGroup, updateTime }
const weightConfigs = [
  { id: 1, configKey: 'weight-completeness', configValue: '0.25', description: '完整度权重', configGroup: 'WEIGHT', updateTime: '2026-07-20 10:00:00' },
  { id: 2, configKey: 'weight-accuracy', configValue: '0.25', description: '准确度权重', configGroup: 'WEIGHT', updateTime: '2026-07-20 10:00:00' },
  { id: 3, configKey: 'weight-consistency', configValue: '0.20', description: '一致度权重', configGroup: 'WEIGHT', updateTime: '2026-07-20 10:00:00' },
  { id: 4, configKey: 'weight-timeliness', configValue: '0.15', description: '时效度权重', configGroup: 'WEIGHT', updateTime: '2026-07-20 10:00:00' },
  { id: 5, configKey: 'weight-security', configValue: '0.15', description: '安全度权重', configGroup: 'WEIGHT', updateTime: '2026-07-20 10:00:00' }
]

const globalConfigs = [
  { configKey: 'default_page_size', configValue: '20', description: '默认分页大小' },
  { configKey: 'max_export_rows', configValue: '10000', description: '最大导出行数' },
  { configKey: 'session_timeout', configValue: '30', description: '会话超时(分钟)' },
  { configKey: 'retention_days', configValue: '90', description: '审计日志保留天数' }
]

const adminEntries = ['dashboard', 'governance-score', 'data-standard', 'quality-check', 'api-management', 'asset-catalog', 'audit-log']
const bizEntries = ['data-catalog', 'table-detail', 'classification-label', 'governance-events', 'data-preview', 'smart-query']

// ============================================================
// 23. API管理
// ============================================================
const apiManagementList = [
  { id: 1, apiName: '飞行记录查询', creatorName: '张建国', status: 'PUBLISHED', totalCalls: 12500, lastCallTime: ago(1), apiPath: '/api/v1/flight/record' },
  { id: 2, apiName: '发动机遥测查询', creatorName: '李明辉', status: 'PUBLISHED', totalCalls: 28600, lastCallTime: ago(0.5), apiPath: '/api/v1/engine/telemetry' },
  { id: 3, apiName: '维修记录写入', creatorName: '王海峰', status: 'PUBLISHED', totalCalls: 4300, lastCallTime: ago(2), apiPath: '/api/v1/maintenance/log' },
  { id: 4, apiName: '质量统计报表', creatorName: '赵志强', status: 'PENDING', totalCalls: 0, lastCallTime: null, apiPath: '/api/v1/quality/report' },
  { id: 5, apiName: '备件库存批量导出', creatorName: '王海峰', status: 'APPROVED', totalCalls: 120, lastCallTime: ago(24), apiPath: '/api/v1/part/export' },
  { id: 6, apiName: '人员资质查询', creatorName: '陈丽华', status: 'PUBLISHED', totalCalls: 2100, lastCallTime: ago(6), apiPath: '/api/v1/hr/cert' },
  { id: 7, apiName: '成本核算接口', creatorName: '刘志远', status: 'REJECTED', totalCalls: 0, lastCallTime: null, apiPath: '/api/v1/cost/calc' },
  { id: 8, apiName: '老版飞行日志查询', creatorName: '张建国', status: 'DEPRECATED', totalCalls: 8500, lastCallTime: ago(720), apiPath: '/api/v1/legacy/flight' }
]

const apiManagementStats = {
  top5: [
    { apiName: '发动机遥测查询', callCount: 28600, avgDurationMs: 52 },
    { apiName: '飞行记录查询', callCount: 12500, avgDurationMs: 35 },
    { apiName: '老版飞行日志查询', callCount: 8500, avgDurationMs: 120 },
    { apiName: '备件库存查询', callCount: 8100, avgDurationMs: 41 },
    { apiName: '质量检验统计', callCount: 6200, avgDurationMs: 38 }
  ]
}

// ============================================================
// 24. 合规审计报告
// ============================================================
const auditReport = {
  changeCount: 5, confirmedCount: 3, pendingCount: 2,
  openIssues: 3, fixedIssues: 156,
  totalRelations: 328, approvedCount: 256,
  totalTables: 605, totalTablespaces: 12,
  newRelations: 12, brokenRelations: 2,
  newTables: 3, deprecatedTables: 1,
  periodLabel: '近30天'
}

// ============================================================
// 25. 数据量趋势
// ============================================================
const tableGrowthHighList = [
  { id: 1, tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', currentRows: 1200000, previousRows: 1150000, growthRate: 4.3 },
  { id: 2, tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', currentRows: 50000000, previousRows: 42000000, growthRate: 19.0 },
  { id: 3, tableName: 'QUALITY_INSPECTION', tablespace: 'QUALITY_DATA', currentRows: 300000, previousRows: 220000, growthRate: 36.4 }
]

const tableGrowthLatest = { snapshotTime: ago(12), tableCount: 605 }

const tableGrowthTrend = Array.from({ length: 14 }, (_, i) => ({
  snapshotDate: `2026-07-${String(13 + i).padStart(2, '0')}`,
  numRows: Math.floor(1000000 + i * 15000 + Math.random() * 5000)
}))

// ============================================================
// 26. 字段血缘
// ============================================================
const fieldLineageList = [
  { id: 1, tableName: 'FLIGHT_RECORD', columnName: 'FLIGHT_NO', depth: 1, relationType: 'FK', confidence: 0.95, sourceTable: 'FLIGHT_ROUTE', sourceColumn: 'FLIGHT_NO' },
  { id: 2, tableName: 'ENGINE_TELEMETRY', columnName: 'ENGINE_SN', depth: 1, relationType: 'FK', confidence: 0.98, sourceTable: 'MAINTENANCE_LOG', sourceColumn: 'ENGINE_SN' },
  { id: 3, tableName: 'MAINTENANCE_LOG', columnName: 'PART_NO', depth: 2, relationType: 'IMPLICIT', confidence: 0.72, sourceTable: 'PART_INVENTORY', sourceColumn: 'PART_NO' },
  { id: 4, tableName: 'MAINTENANCE_LOG', columnName: 'COST_CENTER_ID', depth: 2, relationType: 'FK', confidence: 0.91, sourceTable: 'COST_CENTER', sourceColumn: 'COST_ID' }
]

// ============================================================
// 27. 影响分析
// ============================================================
const impactAnalysisResult = {
  targetTable: 'ENGINE_TELEMETRY',
  impactSummary: { downstreamTables: 3, affectedApis: 2, affectedReports: 1, riskLevel: 'MEDIUM' },
  downstreamTables: [
    { id: 1, tableName: 'MAINTENANCE_LOG', impactLevel: 'HIGH', relationType: 'FK', description: '维修日志通过ENGINE_SN字段关联' },
    { id: 2, tableName: 'ENGINE_OVERHAUL', impactLevel: 'MEDIUM', relationType: 'IMPLICIT', description: '大修记录通过ENGINE_SN字段关联' },
    { id: 3, tableName: 'QUALITY_INSPECTION', impactLevel: 'LOW', relationType: 'IMPLICIT', description: '质量检验可能引用发动机参数' }
  ],
  affectedApis: [
    { id: 1, apiName: '发动机遥测查询接口', apiPath: '/api/v1/engine/telemetry', impactLevel: 'HIGH', description: '直接依赖ENGINE_TELEMETRY表' },
    { id: 2, apiName: '维修记录查询接口', apiPath: '/api/v1/maintenance/query', impactLevel: 'MEDIUM', description: '通过外键间接依赖' }
  ],
  affectedReports: [
    { id: 1, reportName: '发动机健康月报', impactLevel: 'MEDIUM', description: '报告数据源包含ENGINE_TELEMETRY' }
  ]
}

// ============================================================
// ============================================================
// 29. 快捷入口
// ============================================================
const quickEntryFavorites = [
  { id: 1, tableName: 'FLIGHT_RECORD', tableCnName: '飞行记录表', domainName: '飞行数据域', favoritedAt: ago(24) },
  { id: 2, tableName: 'ENGINE_TELEMETRY', tableCnName: '发动机遥测数据表', domainName: '发动机数据域', favoritedAt: ago(48) },
  { id: 3, tableName: 'QUALITY_INSPECTION', tableCnName: '质量检验表', domainName: '生产制造域', favoritedAt: ago(72) }
]

const quickEntryPopular = [
  { id: 1, tableName: 'FLIGHT_RECORD', tableCnName: '飞行记录表', accessCount: 1250, domainName: '飞行数据域' },
  { id: 2, tableName: 'ENGINE_TELEMETRY', tableCnName: '发动机遥测数据表', accessCount: 980, domainName: '发动机数据域' },
  { id: 3, tableName: 'MAINTENANCE_LOG', tableCnName: '维修日志表', accessCount: 650, domainName: '维修保障域' },
  { id: 4, tableName: 'QUALITY_INSPECTION', tableCnName: '质量检验表', accessCount: 520, domainName: '生产制造域' },
  { id: 5, tableName: 'PART_INVENTORY', tableCnName: '备件库存表', accessCount: 380, domainName: '维修保障域' }
]

// ============================================================
// 30. 我的订阅
// ============================================================
const subscriptions = [
  { id: 1, tableName: 'FLIGHT_RECORD', tableCnName: '飞行记录表', subscribeType: 'STRUCTURE_CHANGE', status: 'ACTIVE', subscribeTime: ago(720) },
  { id: 2, tableName: 'ENGINE_TELEMETRY', tableCnName: '发动机遥测数据表', subscribeType: 'DATA_CHANGE', status: 'ACTIVE', subscribeTime: ago(480) },
  { id: 3, tableName: 'QUALITY_INSPECTION', tableCnName: '质量检验表', subscribeType: 'QUALITY_ISSUE', status: 'PAUSED', subscribeTime: ago(360) },
  { id: 4, tableName: 'MAINTENANCE_LOG', tableCnName: '维修日志表', subscribeType: 'STRUCTURE_CHANGE', status: 'ACTIVE', subscribeTime: ago(168) }
]

// ============================================================
// 31. 我的权限申请（与后端 DataPermRequest 实体对齐）
// 实体字段：id, applicant, objectType(TABLE/DOMAIN), tableName, domainId,
//          requestLevel, reason, status(PENDING/APPROVED/REJECTED),
//          reviewer, reviewTime, reviewComment, expireTime, createTime
// ============================================================
const permRequests = [
  { id: 1, applicant: '赵志强', objectType: 'TABLE', tableName: 'ENGINE_TELEMETRY', domainId: null, requestLevel: 'READ', reason: '需要查询发动机性能数据进行月度分析', status: 'PENDING', reviewer: null, reviewTime: null, reviewComment: null, expireTime: null, createTime: ago(24) },
  { id: 2, applicant: '赵志强', objectType: 'TABLE', tableName: 'COST_CENTER', domainId: null, requestLevel: 'READ', reason: '需要核对成本核算数据', status: 'APPROVED', reviewer: '刘志远', reviewTime: ago(48), reviewComment: '同意，已开通只读权限', expireTime: '2026-10-25 00:00:00', createTime: ago(72) },
  { id: 3, applicant: '赵志强', objectType: 'TABLE', tableName: 'FLIGHT_ROUTE', domainId: null, requestLevel: 'EXPORT', reason: '需要导出航线数据用于任务规划', status: 'REJECTED', reviewer: '刘志远', reviewTime: ago(120), reviewComment: '航线数据为秘密级，业务端人员无权导出', expireTime: null, createTime: ago(120) }
]

// ============================================================
// 32. 废弃表
// ============================================================
const abandonedTables = [
  { id: 1, tableName: 'OLD_FLIGHT_LOG', tablespace: 'FLIGHT_DATA', numRows: 15000, lastAnalyzed: '2024-03-15', lastAccessTime: ago(4320), createTime: '2020-03-15', riskScore: 85, confirmStatus: 'PENDING', reason1: '90天以上无访问记录', reason2: '已被FLIGHT_RECORD替代', reason3: '数据量低', description: '老版飞行日志，已被FLIGHT_RECORD替代' },
  { id: 2, tableName: 'LEGACY_ENGINE_DATA', tablespace: 'ENGINE_DATA', numRows: 320000, lastAnalyzed: '2024-02-20', lastAccessTime: ago(2160), createTime: '2019-11-20', riskScore: 72, confirmStatus: 'PENDING', reason1: '180天以上无访问记录', reason2: '数据格式已更新', reason3: '', description: '旧版发动机数据，数据格式已更新' },
  { id: 3, tableName: 'TEMP_IMPORT_2024', tablespace: 'TEMP', numRows: 5000, lastAnalyzed: '2024-01-05', lastAccessTime: ago(8760), createTime: '2024-01-05', riskScore: 92, confirmStatus: 'CONFIRMED', reason1: '一年以上无访问记录', reason2: '临时迁移表', reason3: '无业务关联', description: '2024年数据迁移临时表' },
  { id: 4, tableName: 'BAK_AIRCRAFT_2023', tablespace: 'FLIGHT_DATA', numRows: 88000, lastAnalyzed: '2023-12-30', lastAccessTime: ago(5760), createTime: '2023-01-10', riskScore: 78, confirmStatus: 'PENDING', reason1: '240天以上无访问记录', reason2: '历史备份表', reason3: '', description: '2023年机型数据备份' },
  { id: 5, tableName: 'ARCHIVE_MAINT_LOG', tablespace: 'MAINT_DATA', numRows: 215000, lastAnalyzed: '2023-08-15', lastAccessTime: ago(6480), createTime: '2018-06-20', riskScore: 88, confirmStatus: 'CONFIRMED', reason1: '270天以上无访问记录', reason2: '已归档至冷存储', reason3: '无业务关联', description: '历史维修日志归档表' },
  { id: 6, tableName: 'DEPRECATED_AVIONICS_V1', tablespace: 'AVIONICS_DATA', numRows: 45000, lastAnalyzed: '2023-05-10', lastAccessTime: ago(7200), createTime: '2017-09-12', riskScore: 95, confirmStatus: 'CONFIRMED', reason1: '300天以上无访问记录', reason2: 'V1版本已废弃', reason3: '已被V2替代', description: '老版航电数据V1' },
  { id: 7, tableName: 'TMP_FUEL_CALC', tablespace: 'TEMP', numRows: 1200, lastAnalyzed: '2024-05-08', lastAccessTime: ago(2880), createTime: '2024-04-01', riskScore: 65, confirmStatus: 'PENDING', reason1: '120天以上无访问记录', reason2: '临时计算表', reason3: '', description: '油耗临时计算表' },
  { id: 8, tableName: 'OLD_QUALITY_RECORD', tablespace: 'QUALITY_DATA', numRows: 178000, lastAnalyzed: '2023-09-22', lastAccessTime: ago(5040), createTime: '2019-04-15', riskScore: 80, confirmStatus: 'PENDING', reason1: '210天以上无访问记录', reason2: '已迁移至新质检系统', reason3: '', description: '旧版质检记录表' },
  { id: 9, tableName: 'LEGACY_FLIGHT_PLAN', tablespace: 'FLIGHT_DATA', numRows: 95000, lastAnalyzed: '2023-11-05', lastAccessTime: ago(4320), createTime: '2018-02-28', riskScore: 75, confirmStatus: 'PENDING', reason1: '180天以上无访问记录', reason2: '飞行计划格式升级', reason3: '', description: '旧版飞行计划表' },
  { id: 10, tableName: 'OBSOLETE_ENGINE_PARAM', tablespace: 'ENGINE_DATA', numRows: 560000, lastAnalyzed: '2023-06-18', lastAccessTime: ago(6480), createTime: '2016-11-10', riskScore: 90, confirmStatus: 'CONFIRMED', reason1: '270天以上无访问记录', reason2: '参数体系重构', reason3: '无业务关联', description: '废弃的发动机参数表' },
  { id: 11, tableName: 'TMP_USER_SESSION', tablespace: 'TEMP', numRows: 800, lastAnalyzed: '2024-06-20', lastAccessTime: ago(1440), createTime: '2024-06-01', riskScore: 55, confirmStatus: 'PENDING', reason1: '60天以上无访问记录', reason2: '会话临时表', reason3: '', description: '用户会话临时表' },
  { id: 12, tableName: 'OLD_MAINT_SUMMARY', tablespace: 'MAINT_DATA', numRows: 132000, lastAnalyzed: '2023-10-12', lastAccessTime: ago(5760), createTime: '2019-07-25', riskScore: 82, confirmStatus: 'PENDING', reason1: '240天以上无访问记录', reason2: '已迁移至新表', reason3: '', description: '旧版维修汇总表' },
  { id: 13, tableName: 'DEPRECATED_SENSOR_V1', tablespace: 'AVIONICS_DATA', numRows: 78000, lastAnalyzed: '2023-04-08', lastAccessTime: ago(7200), createTime: '2017-03-15', riskScore: 93, confirmStatus: 'CONFIRMED', reason1: '300天以上无访问记录', reason2: 'V1传感器数据', reason3: '已被V2替代', description: '废弃的传感器V1数据' },
  { id: 14, tableName: 'ARCHIVE_FLIGHT_2022', tablespace: 'FLIGHT_DATA', numRows: 410000, lastAnalyzed: '2022-12-31', lastAccessTime: ago(8760), createTime: '2022-01-01', riskScore: 96, confirmStatus: 'CONFIRMED', reason1: '一年以上无访问记录', reason2: '年度归档表', reason3: '无业务关联', description: '2022年飞行数据归档' },
  { id: 15, tableName: 'TMP_DATA_CLEAN_2024', tablespace: 'TEMP', numRows: 2300, lastAnalyzed: '2024-07-15', lastAccessTime: ago(720), createTime: '2024-07-01', riskScore: 45, confirmStatus: 'PENDING', reason1: '30天以上无访问记录', reason2: '数据清理临时表', reason3: '', description: '2024年数据清理临时表' }
]

// ============================================================
// 33. 术语审查
// ============================================================
const termReviews = [
  { id: 1, termName: '飞行架次', termCode: 'FLIGHT_SORTIE', termEn: 'Flight Sortie', category: '飞行数据', status: 'APPROVED', proposer: '张建国', createTime: ago(720), definition: '飞机从起飞到着陆的一次完整飞行过程', description: '飞行架次是飞行训练和作战任务的基本计量单位，按机型和任务类型分类统计。', relatedTables: ['FLIGHT_RECORD', 'SORTIE_SUMMARY'], relatedFields: ['sortie_id', 'flight_date', 'aircraft_no'], calcRule: 'SELECT COUNT(*) FROM flight_record WHERE flight_date BETWEEN :start AND :end' },
  { id: 2, termName: '涡轮前温度', termCode: 'TURBINE_INLET_T4', termEn: 'Turbine Inlet Temperature (T4)', category: '发动机', status: 'PENDING', proposer: '李明辉', createTime: ago(168), definition: '燃气涡轮进口处的总温，是衡量发动机性能的关键参数', description: '涡轮前温度（T4）是发动机工作状态的重要指标，直接影响发动机寿命和推力输出。', relatedTables: ['ENGINE_TELEMETRY', 'ENGINE_PARAM'], relatedFields: ['t4_temp', 'engine_id', 'record_time'], calcRule: 'SELECT AVG(t4_temp) FROM engine_telemetry WHERE engine_id = :engineId' },
  { id: 3, termName: '定检周期', termCode: 'SCHEDULED_INSP', termEn: 'Scheduled Inspection Interval', category: '维修保障', status: 'PENDING', proposer: '王海峰', createTime: ago(96), definition: '按飞行小时或日历时间确定的定期检查间隔', description: '定检周期是飞机维修计划的核心参数，需要根据机型、使用强度和制造商推荐综合确定。', relatedTables: ['MAINTENANCE_LOG', 'AIRCRAFT_STATUS'], relatedFields: ['inspection_type', 'last_date', 'next_due_date'], calcRule: '按机型和小时数查表：战斗机100小时/运输机300小时' },
  { id: 4, termName: '无损检测', termCode: 'NDT_INSPECTION', termEn: 'Non-Destructive Testing (NDT)', category: '生产制造', status: 'APPROVED', proposer: '赵志强', createTime: ago(480), definition: '在不损害被检对象的前提下检测其内部和表面缺陷的技术', description: '无损检测包括超声波检测、磁粉检测、渗透检测等多种方法，是航空产品质量控制的关键环节。', relatedTables: ['NDT_REPORT', 'QUALITY_RECORD'], relatedFields: ['ndt_type', 'inspector', 'result'], calcRule: '' },
  { id: 5, termName: '耗油率', termCode: 'FUEL_CONS_RATE', termEn: 'Specific Fuel Consumption', category: '发动机', status: 'PENDING', proposer: '孙大鹏', createTime: ago(48), definition: '发动机单位推力每小时消耗的燃油量', description: '耗油率是衡量发动机经济性的重要指标，直接影响飞机航程和作战半径。', relatedTables: ['ENGINE_TELEMETRY', 'FUEL_RECORD'], relatedFields: ['fuel_flow', 'thrust', 'sfc'], calcRule: 'SFC = 燃油流量(kg/h) / 推力(daN)' },
  { id: 6, termName: '整机放行', termCode: 'AIRCRAFT_RELEASE', termEn: 'Aircraft Release to Service', category: '维修保障', status: 'REJECTED', proposer: '周立国', createTime: ago(240), definition: '飞机完成维修或检查后，经授权人员签署的放行证明', description: '整机放行是维修工作的最后环节，需要确认所有故障已排除、所有适航指令已完成。', relatedTables: ['MAINTENANCE_LOG', 'AIRCRAFT_RELEASE'], relatedFields: ['release_no', 'release_date', 'authorized_by'], calcRule: '', rejectReason: '放行标准描述不完整，需补充CCAR-145部的具体条款引用' },
  { id: 7, termName: '最大起飞重量', termCode: 'MTOW', termEn: 'Maximum Takeoff Weight', category: '飞行数据', status: 'REJECTED', proposer: '吴建军', createTime: ago(120), definition: '飞机在起飞时允许的最大重量', description: 'MTOW由飞机结构强度、机场条件、跑道长度等因素限制。', relatedTables: ['AIRCRAFT_SPEC', 'FLIGHT_PLAN'], relatedFields: ['mtow', 'actual_tow', 'payload'], calcRule: '', rejectReason: '缺少不同构型下的MTOW限制说明，请补充短距/高原/高温等场景的具体数值' },
  { id: 8, termName: '可用率', termCode: 'AVAILABILITY', termEn: 'Mission Availability Rate', category: '维修保障', status: 'APPROVED', proposer: '郑晓东', createTime: ago(360), definition: '飞机可执行任务的时间占总统计时间的百分比', description: '可用率是衡量机队战备水平的核心指标，是维修保障能力的综合反映。', relatedTables: ['AIRCRAFT_STATUS', 'MAINTENANCE_SUMMARY'], relatedFields: ['available_hours', 'total_hours', 'downtime'], calcRule: '可用率 = 可用小时数 / 统计总小时数 × 100%' }
]

// ============================================================
// 34. API Key管理
// 字段对齐 ApiKeyManageView 期望：maskedKey/apiPath/createTime/callCount/rateLimit/status/apiId
// ============================================================
const apiKeys = [
  { id: 1, apiId: 1, apiName: '飞行记录查询', apiPath: 'flight/record', maskedKey: 'ak-3f8a****5f6a7b8c', status: 'ACTIVE', createTime: ago(720), callCount: 4500, rateLimit: 100 },
  { id: 2, apiId: 2, apiName: '发动机遥测查询', apiPath: 'engine/telemetry', maskedKey: 'ak-7c6d****1c0d9e8f', status: 'ACTIVE', createTime: ago(480), callCount: 12000, rateLimit: 200 },
  { id: 3, apiId: 3, apiName: '维修记录写入', apiPath: 'maintenance/log', maskedKey: 'ak-1a2b****7a8b9c0d', status: 'REVOKED', createTime: ago(1440), callCount: 5000, rateLimit: 50 }
]

// ============================================================
// 35. API详情/文档
// 字段对齐 ApiDetailView/ApiDocView 期望：apiMode/snippets/queryParams/selectedColumns/tableName/publishTime
// ============================================================
const apiDetail = {
  id: 1,
  apiName: '飞行记录查询',
  apiPath: 'flight/record',
  apiMode: 'GET',
  method: 'GET',
  status: 'PUBLISHED',
  category: '飞行数据',
  tableName: 'FLIGHT_RECORD',
  description: '根据飞行架次号、日期范围、飞行员等条件查询飞行记录明细，支持分页和排序',
  creator: '张建国',
  creatorName: '张建国',
  createTime: ago(720),
  publishTime: ago(700),
  updateTime: ago(2),
  totalCalls: 12500,
  callCount: 12500,
  version: 'v2.1.0',
  rateLimit: 1000,
  // 查询参数（与 ApiDetailView/ApiDocView 的 queryParams 字段对齐）
  queryParams: [
    { paramName: 'flightNo', columnName: 'FLIGHT_NO', paramType: 'String', operator: 'EQ', required: false },
    { paramName: 'startDate', columnName: 'TAKEOFF_TIME', paramType: 'String', operator: 'GTE', required: false },
    { paramName: 'endDate', columnName: 'TAKEOFF_TIME', paramType: 'String', operator: 'LTE', required: false },
    { paramName: 'pilotName', columnName: 'PILOT_NAME', paramType: 'String', operator: 'LIKE', required: false },
    { paramName: 'pageNum', columnName: '', paramType: 'Integer', operator: 'EQ', required: false },
    { paramName: 'pageSize', columnName: '', paramType: 'Integer', operator: 'EQ', required: false }
  ],
  // 已选字段（用于响应示例生成）
  selectedColumns: [
    { columnName: 'RECORD_ID', columnAlias: 'recordId' },
    { columnName: 'FLIGHT_NO', columnAlias: 'flightNo' },
    { columnName: 'AIRCRAFT_NO', columnAlias: 'aircraftNo' },
    { columnName: 'TAKEOFF_TIME', columnAlias: 'takeoffTime' },
    { columnName: 'LANDING_TIME', columnAlias: 'landingTime' },
    { columnName: 'FLIGHT_DURATION', columnAlias: 'flightDuration' },
    { columnName: 'PILOT_NAME', columnAlias: 'pilotName' }
  ],
  // 多语言代码片段（{您的API_KEY} 占位符将被实际 Key 替换）
  snippets: {
    curl: `curl -X GET "https://api.example.com/api/data/v1/flight/record?flightNo=WZ10-2026101" \\
  -H "X-Api-Key: {您的API_KEY}" \\
  -H "Content-Type: application/json"`,
    python: `import requests

url = "https://api.example.com/api/data/v1/flight/record"
params = {"flightNo": "WZ10-2026101", "pageNum": 1, "pageSize": 20}
headers = {
    "X-Api-Key": "{您的API_KEY}",
    "Content-Type": "application/json"
}

response = requests.get(url, params=params, headers=headers)
print(response.json())`,
    javascript: `const url = 'https://api.example.com/api/data/v1/flight/record';
const params = new URLSearchParams({ flightNo: 'WZ10-2026101', pageNum: 1, pageSize: 20 });
const headers = {
  'X-Api-Key': '{您的API_KEY}',
  'Content-Type': 'application/json'
};

fetch(\`\${url}?\${params}\`, { headers })
  .then(res => res.json())
  .then(data => console.log(data));`,
    java: `import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public class ApiClient {
    public static void main(String[] args) throws Exception {
        HttpClient client = HttpClient.newHttpClient();
        HttpRequest request = HttpRequest.newBuilder()
            .uri(URI.create("https://api.example.com/api/data/v1/flight/record?flightNo=WZ10-2026101"))
            .header("X-Api-Key", "{您的API_KEY}")
            .header("Content-Type", "application/json")
            .GET()
            .build();
        HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
        System.out.println(response.body());
    }
}`
  },
  responseExample: `{
  "code": 200,
  "data": {
    "total": 1200000,
    "list": [
      {
        "recordId": "FL000001",
        "flightNo": "WZ10-2026101",
        "aircraftNo": "LH95200",
        "takeoffTime": "2026-07-26 08:30:00",
        "landingTime": "2026-07-26 10:45:00",
        "flightDuration": 2.25,
        "pilotName": "李志强"
      }
    ]
  }
}`
}

// ============================================================
// 36. 订阅表最近变更（工作台用）
// ============================================================
const workspaceChanges = [
  { id: 1, tableName: 'FLIGHT_RECORD', changeType: 'ADD_COLUMN', columnName: 'EMERGENCY_FLAG', changeTime: ago(6) },
  { id: 2, tableName: 'ENGINE_TELEMETRY', changeType: 'MODIFY_COLUMN', columnName: 'T4_TEMP', changeTime: ago(12) },
  { id: 3, tableName: 'MAINTENANCE_LOG', changeType: 'ADD_COLUMN', columnName: 'REPAIR_COST', changeTime: ago(24) },
  { id: 4, tableName: 'PILOT_TRAINING', changeType: 'DROP_COLUMN', columnName: 'OLD_CERT_NO', changeTime: ago(48) }
]

// ============================================================
// 37. 标准导入预览
// ============================================================
const standardImportPreview = [
  { id: 1, itemName: '字段注释规范', catalogName: '命名规范', standardType: 'NAMING', severity: 'RECOMMENDED', matchStatus: 'NEW' },
  { id: 2, itemName: '主键命名规范', catalogName: '命名规范', standardType: 'NAMING', severity: 'MANDATORY', matchStatus: 'UPDATE' },
  { id: 3, itemName: '索引命名规范', catalogName: '命名规范', standardType: 'NAMING', severity: 'RECOMMENDED', matchStatus: 'NEW' },
  { id: 4, itemName: '时间戳格式规范', catalogName: '格式规范', standardType: 'FORMAT', severity: 'MANDATORY', matchStatus: 'DUPLICATE' }
]

const standardImportResult = { total: 4, success: 3, failed: 1, duplicate: 1, message: '导入完成：新增2条，更新1条，重复1条跳过' }

// ============================================================
// 39. 关系配置面板（RelationConfigPanel）
// ============================================================
const relationConfigList = [
  { id: 1, childTable: 'FLIGHT_ROUTE', childColumn: 'RECORD_ID', childTablespace: 'FLIGHT_DATA', parentTable: 'FLIGHT_RECORD', parentColumn: 'RECORD_ID', parentTablespace: 'FLIGHT_DATA', status: 'APPROVED', createTime: ago(720), creator: '张建国', isCross: false },
  { id: 2, childTable: 'MAINTENANCE_LOG', childColumn: 'ENGINE_SN', childTablespace: 'MAINT_DATA', parentTable: 'ENGINE_TELEMETRY', parentColumn: 'ENGINE_SN', parentTablespace: 'ENGINE_DATA', status: 'APPROVED', createTime: ago(480), creator: '李明辉', isCross: true },
  { id: 3, childTable: 'MAINTENANCE_LOG', childColumn: 'PART_NO', childTablespace: 'MAINT_DATA', parentTable: 'PART_INVENTORY', parentColumn: 'PART_NO', parentTablespace: 'MAINT_DATA', status: 'PENDING', createTime: ago(168), creator: '王海峰', isCross: false },
  { id: 4, childTable: 'COST_CENTER', childColumn: 'LOG_ID', childTablespace: 'FINANCE_DATA', parentTable: 'MAINTENANCE_LOG', parentColumn: 'LOG_ID', parentTablespace: 'MAINT_DATA', status: 'APPROVED', createTime: ago(360), creator: '刘志远', isCross: true },
  { id: 5, childTable: 'QUALITY_INSPECTION', childColumn: 'FLIGHT_NO', childTablespace: 'QUALITY_DATA', parentTable: 'FLIGHT_RECORD', parentColumn: 'FLIGHT_NO', parentTablespace: 'FLIGHT_DATA', status: 'REJECTED', createTime: ago(96), creator: '赵志强', isCross: true },
  { id: 6, childTable: 'ENGINE_OVERHAUL', childColumn: 'ENGINE_SN', childTablespace: 'ENGINE_DATA', parentTable: 'ENGINE_TELEMETRY', parentColumn: 'ENGINE_SN', parentTablespace: 'ENGINE_DATA', status: 'DELETED', createTime: ago(48), creator: '李明辉', isCross: false }
]

const relationConfigTablespaces = ['FLIGHT_DATA', 'ENGINE_DATA', 'MAINT_DATA', 'QUALITY_DATA', 'TRAIN_DATA', 'FINANCE_DATA', 'HR_DATA']

// ============================================================
// 40. 自动关系发现（RelationDiscoveryPanel）
// ============================================================
const relationDiscoveryResult = {
  total: 12,
  autoInserted: 5,
  pendingReview: 7,
  crossSpace: 4,
  sameSpace: 8,
  details: [
    { id: 1, childTable: 'FLIGHT_ROUTE', childColumn: 'FLIGHT_NO', childTablespace: 'FLIGHT_DATA', parentTable: 'FLIGHT_RECORD', parentColumn: 'FLIGHT_NO', parentTablespace: 'FLIGHT_DATA', confidence: 0.95, action: 'AUTO_INSERT', isCross: false },
    { id: 2, childTable: 'MAINTENANCE_LOG', childColumn: 'ENGINE_SN', childTablespace: 'MAINT_DATA', parentTable: 'ENGINE_TELEMETRY', parentColumn: 'ENGINE_SN', parentTablespace: 'ENGINE_DATA', confidence: 0.88, action: 'AUTO_INSERT', isCross: true },
    { id: 3, childTable: 'COST_CENTER', childColumn: 'LOG_ID', childTablespace: 'FINANCE_DATA', parentTable: 'MAINTENANCE_LOG', parentColumn: 'LOG_ID', parentTablespace: 'MAINT_DATA', confidence: 0.72, action: 'PENDING_REVIEW', isCross: true },
    { id: 4, childTable: 'QUALITY_INSPECTION', childColumn: 'FLIGHT_NO', childTablespace: 'QUALITY_DATA', parentTable: 'FLIGHT_RECORD', parentColumn: 'FLIGHT_NO', parentTablespace: 'FLIGHT_DATA', confidence: 0.65, action: 'PENDING_REVIEW', isCross: true },
    { id: 5, childTable: 'ENGINE_OVERHAUL', childColumn: 'ENGINE_SN', childTablespace: 'ENGINE_DATA', parentTable: 'ENGINE_TELEMETRY', parentColumn: 'ENGINE_SN', parentTablespace: 'ENGINE_DATA', confidence: 0.91, action: 'AUTO_INSERT', isCross: false },
    { id: 6, childTable: 'PILOT_TRAINING', childColumn: 'STAFF_ID', childTablespace: 'TRAIN_DATA', parentTable: 'STAFF_CERTIFICATION', parentColumn: 'CERT_ID', parentTablespace: 'HR_DATA', confidence: 0.58, action: 'PENDING_REVIEW', isCross: true }
  ]
}

// ============================================================
// 41. 待人工审查关系（ReviewPanel）
// ============================================================
const reviewPendingList = [
  { id: 1, childTable: 'MAINTENANCE_LOG', childColumn: 'PART_NO', childTablespace: 'MAINT_DATA', parentTable: 'PART_INVENTORY', parentColumn: 'PART_NO', parentTablespace: 'MAINT_DATA', confidence: 0.55, discoverTime: ago(168), isCross: false },
  { id: 2, childTable: 'COST_CENTER', childColumn: 'LOG_ID', childTablespace: 'FINANCE_DATA', parentTable: 'MAINTENANCE_LOG', parentColumn: 'LOG_ID', parentTablespace: 'MAINT_DATA', confidence: 0.72, discoverTime: ago(96), isCross: true },
  { id: 3, childTable: 'QUALITY_INSPECTION', childColumn: 'FLIGHT_NO', childTablespace: 'QUALITY_DATA', parentTable: 'FLIGHT_RECORD', parentColumn: 'FLIGHT_NO', parentTablespace: 'FLIGHT_DATA', confidence: 0.65, discoverTime: ago(72), isCross: true },
  { id: 4, childTable: 'PILOT_TRAINING', childColumn: 'STAFF_ID', childTablespace: 'TRAIN_DATA', parentTable: 'STAFF_CERTIFICATION', parentColumn: 'CERT_ID', parentTablespace: 'HR_DATA', confidence: 0.58, discoverTime: ago(48), isCross: true }
]

// ============================================================
// 42. 审查历史（ReviewHistoryPanel）
// ============================================================
const reviewHistoryList = [
  { id: 1, action: 'approve', childTable: 'FLIGHT_ROUTE', childColumn: 'RECORD_ID', childTablespace: 'FLIGHT_DATA', parentTable: 'FLIGHT_RECORD', parentColumn: 'RECORD_ID', parentTablespace: 'FLIGHT_DATA', operator: '张建国', remark: '字段类型匹配，确认通过', operateTime: ago(720), isCross: false },
  { id: 2, action: 'approve', childTable: 'MAINTENANCE_LOG', childColumn: 'ENGINE_SN', childTablespace: 'MAINT_DATA', parentTable: 'ENGINE_TELEMETRY', parentColumn: 'ENGINE_SN', parentTablespace: 'ENGINE_DATA', operator: '李明辉', remark: '发动机序列号外键关系确认', operateTime: ago(480), isCross: true },
  { id: 3, action: 'reject', childTable: 'QUALITY_INSPECTION', childColumn: 'FLIGHT_NO', childTablespace: 'QUALITY_DATA', parentTable: 'FLIGHT_RECORD', parentColumn: 'FLIGHT_NO', parentTablespace: 'FLIGHT_DATA', operator: '赵志强', remark: '飞行架次不是唯一标识，关系不成立', operateTime: ago(96), isCross: true },
  { id: 4, action: 'add', childTable: 'COST_CENTER', childColumn: 'LOG_ID', childTablespace: 'FINANCE_DATA', parentTable: 'MAINTENANCE_LOG', parentColumn: 'LOG_ID', parentTablespace: 'MAINT_DATA', operator: '刘志远', remark: '手动新增成本关联关系', operateTime: ago(360), isCross: true },
  { id: 5, action: 'edit', childTable: 'MAINTENANCE_LOG', childColumn: 'PART_NO', childTablespace: 'MAINT_DATA', parentTable: 'PART_INVENTORY', parentColumn: 'PART_NO', parentTablespace: 'MAINT_DATA', operator: '王海峰', remark: '修正备件关联关系', operateTime: ago(168), isCross: false }
]

// ============================================================
// 43. 关系操作日志（RelationOperationLogModal）
// ============================================================
const relationOperationLogs = [
  { id: 1, operationType: 'CREATE', relationId: 1, operator: '张建国', operateTime: ago(720), detail: '新增关系: FLIGHT_ROUTE.RECORD_ID -> FLIGHT_RECORD.RECORD_ID' },
  { id: 2, operationType: 'APPROVE', relationId: 1, operator: '李明辉', operateTime: ago(700), detail: '审批通过关系ID=1' },
  { id: 3, operationType: 'DELETE', relationId: 6, operator: '李明辉', operateTime: ago(48), detail: '删除关系: ENGINE_OVERHAUL.ENGINE_SN -> ENGINE_TELEMETRY.ENGINE_SN' },
  { id: 4, operationType: 'UPDATE', relationId: 3, operator: '王海峰', operateTime: ago(150), detail: '更新关系ID=3的字段映射' }
]

// ============================================================
// 44. 采样规则（SamplingRulesPanel）
// ============================================================
const samplingRules = [
  { id: 1, ruleName: '飞行数据每日采样', frequency: 'DAILY', scopeType: 'TABLESPACE', selectedTablespaces: ['FLIGHT_DATA'], sampleSize: 100, enabled: true, lastRunTime: ago(6) },
  { id: 2, ruleName: '发动机数据每小时采样', frequency: 'HOURLY', scopeType: 'TABLESPACE', selectedTablespaces: ['ENGINE_DATA'], sampleSize: 50, enabled: true, lastRunTime: ago(1) },
  { id: 3, ruleName: '全量周采样', frequency: 'WEEKLY', scopeType: 'ALL', sampleSize: 200, enabled: true, lastRunTime: ago(72) }
]

// ============================================================
// 45. 变更监控规则（ChangeMonitorRulesPanel）
// ============================================================
const changeMonitorRules = [
  { id: 1, ruleName: '核心表变更监控', scopeType: 'TABLE', selectedTables: ['FLIGHT_RECORD', 'ENGINE_TELEMETRY'], enabled: true, lastRunTime: ago(6), totalRuns: 128 },
  { id: 2, ruleName: '飞行域全量监控', scopeType: 'TABLESPACE', selectedTablespaces: ['FLIGHT_DATA'], enabled: true, lastRunTime: ago(12), totalRuns: 96 },
  { id: 3, ruleName: '周末全量扫描', scopeType: 'ALL', enabled: false, lastRunTime: null, totalRuns: 45 }
]

// ============================================================
// 46. 索引推荐（IndexRecommendPanel）
// ============================================================
const indexRecommendations = [
  { id: 1, tablespace: 'FLIGHT_DATA', tableName: 'FLIGHT_RECORD', columnName: 'FLIGHT_NO', reason: '高频查询字段，当前无索引，建议建立BTREE索引', ddl: 'CREATE INDEX IDX_FLIGHT_NO ON FLIGHT_RECORD(FLIGHT_NO)' },
  { id: 2, tablespace: 'FLIGHT_DATA', tableName: 'FLIGHT_RECORD', columnName: 'TAKEOFF_TIME', reason: '经常用于范围查询，建议建立BTREE索引', ddl: 'CREATE INDEX IDX_TAKEOFF_TIME ON FLIGHT_RECORD(TAKEOFF_TIME)' },
  { id: 3, tablespace: 'ENGINE_DATA', tableName: 'ENGINE_TELEMETRY', columnName: 'RECORD_TIME', reason: '时序数据查询频繁，建议建立BTREE索引', ddl: 'CREATE INDEX IDX_RECORD_TIME ON ENGINE_TELEMETRY(RECORD_TIME)' },
  { id: 4, tablespace: 'ENGINE_DATA', tableName: 'ENGINE_TELEMETRY', columnName: 'ENGINE_SN', reason: '外键关联字段缺少索引，影响JOIN性能', ddl: 'CREATE INDEX IDX_ENGINE_SN ON ENGINE_TELEMETRY(ENGINE_SN)' },
  { id: 5, tablespace: 'MAINT_DATA', tableName: 'MAINTENANCE_LOG', columnName: 'FAULT_DESC', reason: '全文检索需求，建议建立CTXCAT索引', ddl: 'CREATE INDEX IDX_FAULT_DESC ON MAINTENANCE_LOG(FAULT_DESC) INDEXTYPE IS CTXSYS.CTXCAT' },
  { id: 6, tablespace: 'FLIGHT_DATA', tableName: 'FLIGHT_RECORD', columnName: 'AIRCRAFT_ID', reason: 'AIRCRAFT表外键关联字段，建议建立BTREE索引提升JOIN性能', ddl: 'CREATE INDEX IDX_AIRCRAFT_ID ON FLIGHT_RECORD(AIRCRAFT_ID)' },
  { id: 7, tablespace: 'AVIONICS_DATA', tableName: 'AVIONICS_LOG', columnName: 'RECEIVE_TIME', reason: '时序查询字段，建议建立BTREE索引', ddl: 'CREATE INDEX IDX_RECEIVE_TIME ON AVIONICS_LOG(RECEIVE_TIME)' },
  { id: 8, tablespace: 'AVIONICS_DATA', tableName: 'AVIONICS_LOG', columnName: 'DEVICE_SN', reason: '设备序列号查询频繁，缺少唯一性索引', ddl: 'CREATE UNIQUE INDEX UQ_DEVICE_SN ON AVIONICS_LOG(DEVICE_SN)' },
  { id: 9, tablespace: 'MAINT_DATA', tableName: 'MAINTENANCE_LOG', columnName: 'MAINT_DATE', reason: '维修日期范围查询场景多，建议建立BTREE索引', ddl: 'CREATE INDEX IDX_MAINT_DATE ON MAINTENANCE_LOG(MAINT_DATE)' },
  { id: 10, tablespace: 'ENGINE_DATA', tableName: 'ENGINE_TELEMETRY', columnName: 'TEMPERATURE', reason: '温度告警查询频繁，建议建立BTREE索引', ddl: 'CREATE INDEX IDX_TEMP ON ENGINE_TELEMETRY(TEMPERATURE)' },
  { id: 11, tablespace: 'FLIGHT_DATA', tableName: 'FLIGHT_RECORD', columnName: 'ROUTE_CODE', reason: '航线代码查询频繁，建议建立BTREE索引', ddl: 'CREATE INDEX IDX_ROUTE_CODE ON FLIGHT_RECORD(ROUTE_CODE)' },
  { id: 12, tablespace: 'AVIONICS_DATA', tableName: 'AVIONICS_LOG', columnName: 'STATUS', reason: '状态字段查询频率高，建议建立位图索引', ddl: 'CREATE BITMAP INDEX IDX_STATUS ON AVIONICS_LOG(STATUS)' }
]

// ============================================================
// 47. AI建表历史（AITableCreator）
// ============================================================
const aiTableHistory = [
  { id: 1, description: '创建直升机飞行记录表，包含飞行编号、起降时间、飞行时长、飞行员等', tableName: 'FLIGHT_RECORD', ddl: 'CREATE TABLE FLIGHT_RECORD ...', createTime: ago(720) },
  { id: 2, description: '创建发动机遥测数据表，包含转速、温度、压力、振动参数', tableName: 'ENGINE_TELEMETRY', ddl: 'CREATE TABLE ENGINE_TELEMETRY ...', createTime: ago(360) }
]

// ============================================================
// 48. 我的权限（MyPermissionsView）
// ============================================================
const myPermissions = [
  { id: 1, tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', permLevel: 'READ_WRITE', grantedBy: '张建国', grantTime: ago(2160), expireTime: '2027-01-01', status: 'ACTIVE' },
  { id: 2, tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', permLevel: 'READ', grantedBy: '李明辉', grantTime: ago(1440), expireTime: '2026-12-31', status: 'ACTIVE' },
  { id: 3, tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA', permLevel: 'READ_WRITE', grantedBy: '王海峰', grantTime: ago(720), expireTime: '2026-08-15', status: 'EXPIRING' },
  { id: 4, tableName: 'QUALITY_INSPECTION', tablespace: 'QUALITY_DATA', permLevel: 'READ', grantedBy: '赵志强', grantTime: ago(480), expireTime: '2026-07-01', status: 'EXPIRED' },
  { id: 5, tableName: 'COST_CENTER', tablespace: 'FINANCE_DATA', permLevel: 'READ', grantedBy: '刘志远', grantTime: ago(360), expireTime: '2026-09-30', status: 'ACTIVE' },
  { id: 6, tableName: 'PILOT_TRAINING', tablespace: 'TRAIN_DATA', permLevel: 'READ', grantedBy: '陈丽华', grantTime: ago(240), expireTime: '2026-07-20', status: 'EXPIRING' }
]

// ============================================================
// 38. 表结构浏览（SchemaBrowser）
// ============================================================
const schemaTableTree = [
  { key: 'FLIGHT_DATA', title: 'FLIGHT_DATA', selectable: false, children: [
    { key: 'FLIGHT_DATA::FLIGHT_RECORD', title: 'FLIGHT_RECORD', isLeaf: true, tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', pkColumn: 'RECORD_ID', fkCount: 0 },
    { key: 'FLIGHT_DATA::FLIGHT_ROUTE', title: 'FLIGHT_ROUTE', isLeaf: true, tableName: 'FLIGHT_ROUTE', tablespace: 'FLIGHT_DATA', pkColumn: 'ROUTE_ID', fkCount: 1 }
  ]},
  { key: 'ENGINE_DATA', title: 'ENGINE_DATA', selectable: false, children: [
    { key: 'ENGINE_DATA::ENGINE_TELEMETRY', title: 'ENGINE_TELEMETRY', isLeaf: true, tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', pkColumn: 'TELEMETRY_ID', fkCount: 0 },
    { key: 'ENGINE_DATA::ENGINE_OVERHAUL', title: 'ENGINE_OVERHAUL', isLeaf: true, tableName: 'ENGINE_OVERHAUL', tablespace: 'ENGINE_DATA', pkColumn: 'OVERHAUL_ID', fkCount: 1 }
  ]},
  { key: 'MAINT_DATA', title: 'MAINT_DATA', selectable: false, children: [
    { key: 'MAINT_DATA::MAINTENANCE_LOG', title: 'MAINTENANCE_LOG', isLeaf: true, tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA', pkColumn: 'LOG_ID', fkCount: 2 },
    { key: 'MAINT_DATA::PART_INVENTORY', title: 'PART_INVENTORY', isLeaf: true, tableName: 'PART_INVENTORY', tablespace: 'MAINT_DATA', pkColumn: 'PART_ID', fkCount: 0 }
  ]},
  { key: 'QUALITY_DATA', title: 'QUALITY_DATA', selectable: false, children: [
    { key: 'QUALITY_DATA::QUALITY_INSPECTION', title: 'QUALITY_INSPECTION', isLeaf: true, tableName: 'QUALITY_INSPECTION', tablespace: 'QUALITY_DATA', pkColumn: 'INSPECTION_ID', fkCount: 0 }
  ]},
  { key: 'TRAIN_DATA', title: 'TRAIN_DATA', selectable: false, children: [
    { key: 'TRAIN_DATA::PILOT_TRAINING', title: 'PILOT_TRAINING', isLeaf: true, tableName: 'PILOT_TRAINING', tablespace: 'TRAIN_DATA', pkColumn: 'TRAINING_ID', fkCount: 0 }
  ]},
  { key: 'FINANCE_DATA', title: 'FINANCE_DATA', selectable: false, children: [
    { key: 'FINANCE_DATA::COST_CENTER', title: 'COST_CENTER', isLeaf: true, tableName: 'COST_CENTER', tablespace: 'FINANCE_DATA', pkColumn: 'COST_ID', fkCount: 1 }
  ]},
  { key: 'HR_DATA', title: 'HR_DATA', selectable: false, children: [
    { key: 'HR_DATA::STAFF_CERTIFICATION', title: 'STAFF_CERTIFICATION', isLeaf: true, tableName: 'STAFF_CERTIFICATION', tablespace: 'HR_DATA', pkColumn: 'CERT_ID', fkCount: 0 }
  ]}
]

const schemaTablespaces = ['FLIGHT_DATA', 'ENGINE_DATA', 'MAINT_DATA', 'QUALITY_DATA', 'TRAIN_DATA', 'FINANCE_DATA', 'HR_DATA']

const schemaColumnsData = {
  'FLIGHT_RECORD': [
    { columnName: 'RECORD_ID', dataType: 'VARCHAR2(36)', dataLength: 36, nullable: 'N', comments: '记录ID(主键)', isPK: true, fkRelations: [] },
    { columnName: 'FLIGHT_NO', dataType: 'VARCHAR2(20)', dataLength: 20, nullable: 'N', comments: '飞行架次号', isPK: false, fkRelations: [] },
    { columnName: 'AIRCRAFT_NO', dataType: 'VARCHAR2(10)', dataLength: 10, nullable: 'N', comments: '机号', isPK: false, fkRelations: [] },
    { columnName: 'TAKEOFF_TIME', dataType: 'TIMESTAMP', dataLength: null, nullable: 'N', comments: '起飞时间', isPK: false, fkRelations: [] },
    { columnName: 'LANDING_TIME', dataType: 'TIMESTAMP', dataLength: null, nullable: 'Y', comments: '着陆时间', isPK: false, fkRelations: [] },
    { columnName: 'FLIGHT_DURATION', dataType: 'NUMBER(10,2)', dataLength: 10, nullable: 'Y', comments: '飞行时长(小时)', isPK: false, fkRelations: [] },
    { columnName: 'MAX_ALTITUDE', dataType: 'NUMBER(10,2)', dataLength: 10, nullable: 'Y', comments: '最大高度(米)', isPK: false, fkRelations: [] },
    { columnName: 'PILOT_NAME', dataType: 'VARCHAR2(20)', dataLength: 20, nullable: 'N', comments: '飞行员姓名', isPK: false, fkRelations: [] },
    { columnName: 'FLIGHT_PURPOSE', dataType: 'VARCHAR2(50)', dataLength: 50, nullable: 'Y', comments: '飞行目的', isPK: false, fkRelations: [] },
    { columnName: 'WEATHER_COND', dataType: 'VARCHAR2(20)', dataLength: 20, nullable: 'Y', comments: '气象条件', isPK: false, fkRelations: [] },
    { columnName: 'CREATE_TIME', dataType: 'TIMESTAMP', dataLength: null, nullable: 'N', comments: '创建时间', isPK: false, fkRelations: [] }
  ],
  'FLIGHT_ROUTE': [
    { columnName: 'ROUTE_ID', dataType: 'VARCHAR2(36)', dataLength: 36, nullable: 'N', comments: '航线ID(主键)', isPK: true, fkRelations: [] },
    { columnName: 'ROUTE_NAME', dataType: 'VARCHAR2(50)', dataLength: 50, nullable: 'N', comments: '航线名称', isPK: false, fkRelations: [] },
    { columnName: 'FLIGHT_NO', dataType: 'VARCHAR2(20)', dataLength: 20, nullable: 'N', comments: '关联飞行架次', isPK: false, fkRelations: [{ id: 1, parentTable: 'FLIGHT_RECORD', parentColumn: 'RECORD_ID', status: 'CONFIRMED' }] },
    { columnName: 'WAYPOINT_LAT', dataType: 'NUMBER(10,6)', dataLength: 10, nullable: 'N', comments: '航点纬度', isPK: false, fkRelations: [] },
    { columnName: 'WAYPOINT_LNG', dataType: 'NUMBER(10,6)', dataLength: 10, nullable: 'N', comments: '航点经度', isPK: false, fkRelations: [] }
  ],
  'MAINTENANCE_LOG': [
    { columnName: 'LOG_ID', dataType: 'VARCHAR2(36)', dataLength: 36, nullable: 'N', comments: '日志ID(主键)', isPK: true, fkRelations: [] },
    { columnName: 'ENGINE_SN', dataType: 'VARCHAR2(20)', dataLength: 20, nullable: 'N', comments: '发动机序列号', isPK: false, fkRelations: [{ id: 2, parentTable: 'ENGINE_TELEMETRY', parentColumn: 'TELEMETRY_ID', status: 'CONFIRMED' }] },
    { columnName: 'FAULT_DESC', dataType: 'VARCHAR2(500)', dataLength: 500, nullable: 'Y', comments: '故障描述', isPK: false, fkRelations: [] },
    { columnName: 'REPAIR_ACTION', dataType: 'VARCHAR2(1000)', dataLength: 1000, nullable: 'Y', comments: '维修措施', isPK: false, fkRelations: [] },
    { columnName: 'PART_NO', dataType: 'VARCHAR2(30)', dataLength: 30, nullable: 'Y', comments: '更换件号', isPK: false, fkRelations: [{ id: 3, parentTable: 'PART_INVENTORY', parentColumn: 'PART_ID', status: 'PENDING' }] }
  ],
  'COST_CENTER': [
    { columnName: 'COST_ID', dataType: 'VARCHAR2(36)', dataLength: 36, nullable: 'N', comments: '成本ID(主键)', isPK: true, fkRelations: [] },
    { columnName: 'LOG_ID', dataType: 'VARCHAR2(36)', dataLength: 36, nullable: 'Y', comments: '关联维修日志', isPK: false, fkRelations: [{ id: 4, parentTable: 'MAINTENANCE_LOG', parentColumn: 'LOG_ID', status: 'CONFIRMED' }] },
    { columnName: 'BUDGET_AMOUNT', dataType: 'NUMBER(12,2)', dataLength: 12, nullable: 'Y', comments: '预算金额', isPK: false, fkRelations: [] },
    { columnName: 'ACTUAL_AMOUNT', dataType: 'NUMBER(12,2)', dataLength: 12, nullable: 'Y', comments: '实际金额', isPK: false, fkRelations: [] }
  ],
  'ENGINE_TELEMETRY': [
    { columnName: 'TELEMETRY_ID', dataType: 'VARCHAR2(36)', dataLength: 36, nullable: 'N', comments: '遥测ID(主键)', isPK: true, fkRelations: [] },
    { columnName: 'ENGINE_SN', dataType: 'VARCHAR2(20)', dataLength: 20, nullable: 'N', comments: '发动机序列号', isPK: false, fkRelations: [] },
    { columnName: 'READ_TIME', dataType: 'TIMESTAMP', dataLength: null, nullable: 'N', comments: '读数时间', isPK: false, fkRelations: [] },
    { columnName: 'THRUST', dataType: 'NUMBER(8,2)', dataLength: 8, nullable: 'Y', comments: '推力(kN)', isPK: false, fkRelations: [] },
    { columnName: 'TEMPERATURE', dataType: 'NUMBER(6,1)', dataLength: 6, nullable: 'Y', comments: '涡轮温度(℃)', isPK: false, fkRelations: [] },
    { columnName: 'VIBRATION', dataType: 'NUMBER(5,2)', dataLength: 5, nullable: 'Y', comments: '振动值', isPK: false, fkRelations: [] }
  ],
  'ENGINE_OVERHAUL': [
    { columnName: 'OVERHAUL_ID', dataType: 'VARCHAR2(36)', dataLength: 36, nullable: 'N', comments: '大修ID(主键)', isPK: true, fkRelations: [] },
    { columnName: 'TELEMETRY_ID', dataType: 'VARCHAR2(36)', dataLength: 36, nullable: 'N', comments: '关联遥测记录', isPK: false, fkRelations: [{ id: 5, parentTable: 'ENGINE_TELEMETRY', parentColumn: 'TELEMETRY_ID', status: 'CONFIRMED' }] },
    { columnName: 'OVERHAUL_DATE', dataType: 'TIMESTAMP', dataLength: null, nullable: 'N', comments: '大修日期', isPK: false, fkRelations: [] },
    { columnName: 'OVERHAUL_TYPE', dataType: 'VARCHAR2(20)', dataLength: 20, nullable: 'Y', comments: '大修类型', isPK: false, fkRelations: [] },
    { columnName: 'SHOP_NAME', dataType: 'VARCHAR2(50)', dataLength: 50, nullable: 'Y', comments: '修理厂', isPK: false, fkRelations: [] },
    { columnName: 'COST', dataType: 'NUMBER(12,2)', dataLength: 12, nullable: 'Y', comments: '维修费用', isPK: false, fkRelations: [] }
  ]
}

const schemaDefaultColumns = [
  { columnName: 'ID', dataType: 'VARCHAR2(36)', dataLength: 36, nullable: 'N', comments: '主键ID', isPK: true, fkRelations: [] },
  { columnName: 'TABLE_NAME', dataType: 'VARCHAR2(50)', dataLength: 50, nullable: 'N', comments: '表名', isPK: false, fkRelations: [] },
  { columnName: 'STATUS', dataType: 'VARCHAR2(10)', dataLength: 10, nullable: 'Y', comments: '状态', isPK: false, fkRelations: [] },
  { columnName: 'CREATE_USER', dataType: 'VARCHAR2(20)', dataLength: 20, nullable: 'Y', comments: '创建人', isPK: false, fkRelations: [] },
  { columnName: 'CREATE_TIME', dataType: 'TIMESTAMP', dataLength: null, nullable: 'N', comments: '创建时间', isPK: false, fkRelations: [] },
  { columnName: 'UPDATE_TIME', dataType: 'TIMESTAMP', dataLength: null, nullable: 'Y', comments: '更新时间', isPK: false, fkRelations: [] },
  { columnName: 'REMARK', dataType: 'VARCHAR2(200)', dataLength: 200, nullable: 'Y', comments: '备注', isPK: false, fkRelations: [] }
]

// FK关系列表（供SchemaBrowser和RelationDiscovery使用）
const schemaRelationList = [
  { id: 1, parentTable: 'FLIGHT_RECORD', parentColumn: 'RECORD_ID', childTable: 'FLIGHT_ROUTE', childColumn: 'FLIGHT_NO', status: 'CONFIRMED' },
  { id: 2, parentTable: 'ENGINE_TELEMETRY', parentColumn: 'TELEMETRY_ID', childTable: 'MAINTENANCE_LOG', childColumn: 'ENGINE_SN', status: 'CONFIRMED' },
  { id: 3, parentTable: 'PART_INVENTORY', parentColumn: 'PART_ID', childTable: 'MAINTENANCE_LOG', childColumn: 'PART_NO', status: 'PENDING' },
  { id: 4, parentTable: 'MAINTENANCE_LOG', parentColumn: 'LOG_ID', childTable: 'COST_CENTER', childColumn: 'LOG_ID', status: 'CONFIRMED' },
  { id: 5, parentTable: 'ENGINE_TELEMETRY', parentColumn: 'TELEMETRY_ID', childTable: 'ENGINE_OVERHAUL', childColumn: 'TELEMETRY_ID', status: 'CONFIRMED' }
]

// ============================================================
// 源头 S21. 业务对象表（驱动资产目录模块）
// 字段与后端 BusinessObject Entity 一致；assetLevel 分布约 12% CORE / 48% IMPORTANT / 40% NORMAL
// ============================================================
const _boSeeds = [
  // [businessName, businessCode, domainId, definition, scenarios, assetLevel, status]
  ['航线基本信息', 'BO_AIR_ROUTE', 1, '描述民航航线的基础元数据，包括航线编号、起降机场、航段距离、飞行高度层等', '["航线规划","航班排班","航务管理"]', 'CORE', 'ACTIVE'],
  ['发动机参数', 'BO_ENGINE_PARAM', 2, '发动机型号的关键运行参数定义，包含温度、转速、振动阈值、燃油流量等', '["发动机监控","性能分析","故障预警"]', 'CORE', 'ACTIVE'],
  ['维修工单记录', 'BO_MAINT_ORDER', 3, '飞机定检和故障维修的工单记录，包含故障描述、维修措施、更换件清单、完工检验', '["维修执行","工单管理","质量追溯"]', 'CORE', 'ACTIVE'],
  ['航材库存', 'BO_PART_INVENTORY', 3, '航材备件的库存信息，包括件号、名称、数量、库位、可用状态、批次', '["航材管理","库存盘点","采购计划"]', 'CORE', 'ACTIVE'],
  ['试飞数据', 'BO_TEST_FLIGHT', 1, '飞机试飞过程中的遥测数据、试飞科目完成情况、试飞结论', '["试飞管理","数据分析","型号合格审定"]', 'CORE', 'ACTIVE'],
  ['机型构型', 'BO_AIRCRAFT_CONFIG', 1, '机型构型管理数据，包括机型编号、构型差异、选装项目、构型变更记录', '["构型管理","机型设计","适航认证"]', 'IMPORTANT', 'ACTIVE'],
  ['飞行参数', 'BO_FLIGHT_PARAM', 1, '飞行过程中的姿态、速度、高度、航向等实时参数记录', '["飞行监控","性能分析","事故调查"]', 'IMPORTANT', 'ACTIVE'],
  ['发动机性能', 'BO_ENGINE_PERF', 2, '发动机功率、温度、转速等性能指标的历史趋势数据', '["性能趋势","健康监控","衰退分析"]', 'IMPORTANT', 'ACTIVE'],
  ['维修计划', 'BO_MAINT_PLAN', 3, '飞机定期检修计划及执行记录，包含定检周期、计划日期、执行情况', '["维修计划","定检管理","资源调度"]', 'IMPORTANT', 'ACTIVE'],
  ['质量检验', 'BO_QUALITY_INSPECT', 4, '零部件加工过程的质量检验记录，含尺寸、材质、无损检测结果', '["质量检验","不合格品处理","质量追溯"]', 'CORE', 'ACTIVE'],
  ['人员资质', 'BO_STAFF_CERT', 5, '技术人员的资格证书、技能等级、授权范围、有效期管理', '["人员管理","资质审核","授权管理"]', 'IMPORTANT', 'ACTIVE'],
  ['培训记录', 'BO_TRAINING_REC', 5, '飞行员和技术人员的培训记录、培训科目、考核成绩、复训计划', '["培训管理","资质维持","合规审查"]', 'IMPORTANT', 'ACTIVE'],
  ['成本核算', 'BO_COST_ACCOUNT', 6, '各成本中心的预算、实际支出、偏差分析数据', '["成本管理","预算控制","经营分析"]', 'IMPORTANT', 'ACTIVE'],
  ['预算管理', 'BO_BUDGET_MGMT', 6, '年度预算编制、审批、执行、调整的全过程管理数据', '["预算编制","预算执行","财务分析"]', 'IMPORTANT', 'ACTIVE'],
  ['装配工艺', 'BO_ASSEMBLY_PROC', 4, '飞机装配工艺路线、工序内容、工时定额、装配检验要求', '["装配工艺","生产执行","工艺管理"]', 'IMPORTANT', 'ACTIVE'],
  ['零件加工', 'BO_PART_MACHINING', 4, '零部件机械加工的工艺、工序、设备、质检数据', '["零件制造","工艺管理","质量追溯"]', 'IMPORTANT', 'ACTIVE'],
  ['无损检测', 'BO_NDT_RECORD', 4, '零部件无损检测记录，包含检测方法、检测结果、缺陷评定', '["质量检验","无损检测","缺陷管理"]', 'IMPORTANT', 'ACTIVE'],
  ['故障记录', 'BO_FAULT_RECORD', 3, '飞机故障记录与故障代码库，含故障现象、原因、排除措施', '["故障管理","可靠性分析","维修决策"]', 'IMPORTANT', 'ACTIVE'],
  ['航材采购', 'BO_PART_PROCURE', 3, '航材采购订单、供应商交付、入库检验、价格管理', '["采购管理","供应商管理","库存补充"]', 'NORMAL', 'ACTIVE'],
  ['库存盘点', 'BO_INVENTORY_AUDIT', 3, '航材库存定期盘点记录，含盘盈盘亏、调整审批、账实核对', '["库存管理","盘点审计","账务调整"]', 'NORMAL', 'ACTIVE'],
  ['飞行计划', 'BO_FLIGHT_PLAN', 1, '飞行任务计划，含飞行科目、机组配置、燃油计划、航线审批', '["飞行计划","任务调度","机组管理"]', 'IMPORTANT', 'ACTIVE'],
  ['航班排班', 'BO_FLIGHT_SCHEDULE', 1, '航班排班计划，含航班号、起降时间、机型分配、机组排班', '["航班调度","运力安排","机组排班"]', 'NORMAL', 'ACTIVE'],
  ['发动机大修', 'BO_ENGINE_OVERHAUL', 2, '发动机返厂大修记录，含拆解报告、修理方案、试车数据、寿命恢复', '["发动机大修","修理管理","寿命管理"]', 'IMPORTANT', 'ACTIVE'],
  ['试飞报告', 'BO_TEST_FLIGHT_REPORT', 1, '试飞科目报告，含试飞结论、问题清单、设计更改建议', '["试飞管理","型号合格","设计改进"]', 'NORMAL', 'ACTIVE'],
  ['质量追溯', 'BO_QUALITY_TRACE', 4, '产品质量追溯数据，关联批次、零件、工序、检验、人员', '["质量追溯","不合格品","召回管理"]', 'IMPORTANT', 'ACTIVE'],
  ['工艺路线', 'BO_PROCESS_ROUTE', 4, '零部件工艺路线定义，含工序顺序、设备、工时、外协', '["工艺管理","生产排程","外协管理"]', 'NORMAL', 'ACTIVE'],
  ['设备维护', 'BO_EQUIP_MAINT', 4, '生产设备维护保养记录，含点检、保养、故障维修、精度校准', '["设备管理","预防维护","TPM"]', 'NORMAL', 'ACTIVE'],
  ['生产排程', 'BO_PROD_SCHEDULE', 4, '生产作业计划与排程，含订单、工序、产能、交付期', '["生产计划","排程优化","交付管理"]', 'NORMAL', 'ACTIVE'],
  ['供应商管理', 'BO_SUPPLIER_MGMT', 6, '供应商基本信息、资质、绩效评价、合格供方名录', '["供应商管理","采购管理","供方评价"]', 'NORMAL', 'DEPRECATED'],
  ['项目预算', 'BO_PROJECT_BUDGET', 6, '科研项目预算编制、执行、决算数据，含预算科目、承担部门', '["项目管理","预算执行","科研核算"]', 'NORMAL', 'ACTIVE']
]

// 业务域 → 部门/用户映射（与 sourceBusinessDomains / sourceTables 一致）
const _boDeptUserMap = {
  1: { deptId: 11, deptName: '飞行部', ownerId: 101, ownerName: '张建国', stewardId: 201, stewardName: '周晓东', itId: 301, itName: 'IT-飞行组' },
  2: { deptId: 12, deptName: '发动机中心', ownerId: 102, ownerName: '李明辉', stewardId: 202, stewardName: '吴志远', itId: 302, itName: 'IT-发动机组' },
  3: { deptId: 13, deptName: '维修厂', ownerId: 103, ownerName: '王海峰', stewardId: 203, stewardName: '郑国华', itId: 303, itName: 'IT-维修组' },
  4: { deptId: 14, deptName: '制造部', ownerId: 104, ownerName: '赵志强', stewardId: 204, stewardName: '孙建华', itId: 304, itName: 'IT-制造组' },
  5: { deptId: 15, deptName: '人力资源部', ownerId: 105, ownerName: '陈丽华', stewardId: 205, stewardName: '钱学敏', itId: 305, itName: 'IT-人力组' },
  6: { deptId: 16, deptName: '财务部', ownerId: 106, ownerName: '刘志远', stewardId: 206, stewardName: '冯德海', itId: 306, itName: 'IT-财务组' }
}

const sourceBusinessObjects = _boSeeds.map(function (s, idx) {
  var id = idx + 1
  var domainId = s[2]
  var du = _boDeptUserMap[domainId]
  var visitCount = ((id * 523) % 15000) + 100
  var qualityScore = Math.round((72 + ((id * 17) % 28)) * 10) / 10
  var trustScore = 68 + ((id * 19) % 32)
  var created = ago(24 * (90 - idx))
  var updated = ago(idx * 6 + 2)
  return {
    id: id,
    businessName: s[0],
    businessCode: s[1],
    businessDomainId: domainId,
    businessDefinition: s[3],
    applicableScenarios: s[4],
    ownerDeptId: du.deptId,
    ownerDeptName: du.deptName,
    ownerUserId: du.ownerId,
    ownerUserName: du.ownerName,
    stewardUserId: du.stewardId,
    stewardUserName: du.stewardName,
    itSupportUserId: du.itId,
    itSupportUserName: du.itName,
    assetLevel: s[5],
    status: s[6],
    visitCount: visitCount,
    qualityScore: qualityScore,
    trustScore: trustScore,
    lastVisitTime: ago(idx * 3 + 1),
    lastUpdatedTime: updated,
    createTime: created,
    updateTime: updated
  }
})

// ============================================================
// 源头 S22. 业务对象关联表（驱动业务对象详情-表清单）
// 字段与后端 BusinessObjectTable Entity 一致
// ============================================================
const sourceBusinessObjectTables = (function () {
  var arr = []
  var tableNames = sourceTables.map(function (t) { return { tableName: t.tableName, tablespace: t.tablespace } })
  var roles = ['MAIN', 'RELATED', 'DICT']
  for (var i = 0; i < 80; i++) {
    var boId = (i % 30) + 1
    var tbl = tableNames[i % tableNames.length]
    var role = roles[i % 3]
    var bo = sourceBusinessObjects[boId - 1]
    arr.push({
      id: i + 1,
      businessObjectId: boId,
      tableName: tbl.tableName,
      tablespaceName: tbl.tablespace,
      businessRole: role,
      description: '业务对象「' + bo.businessName + '」关联的' + (role === 'MAIN' ? '主表' : role === 'RELATED' ? '相关表' : '字典表'),
      createTime: ago(720 - i * 8),
      updateTime: ago(i * 4 + 1)
    })
  }
  return arr
})()

// ============================================================
// 源头 S23. 业务对象关联 API（驱动业务对象详情-API 清单）
// 字段与后端 BusinessObjectApi Entity 一致
// ============================================================
const sourceBusinessObjectApis = (function () {
  var arr = []
  var apis = sourceApiDefinitions || []
  for (var i = 0; i < 40; i++) {
    var boId = (i % 30) + 1
    var bo = sourceBusinessObjects[boId - 1]
    var api = apis.length ? apis[i % apis.length] : { id: i + 1, apiName: '查询API#' + (i + 1), apiPath: '/api/bo/' + boId + '/query' }
    arr.push({
      id: i + 1,
      businessObjectId: boId,
      apiId: api.id,
      apiName: api.apiName || ('业务对象API#' + (i + 1)),
      apiPath: api.apiPath || ('/api/bo/' + boId + '/query'),
      businessPurpose: '为业务对象「' + bo.businessName + '」提供数据查询服务',
      createTime: ago(600 - i * 10),
      updateTime: ago(i * 5 + 2)
    })
  }
  return arr
})()

// ============================================================
// 源头 S24. 资产标签表（与数据库种子数据一致，13 条）
// 字段与后端 AssetTag Entity 一致
// ============================================================
const sourceAssetTags = [
  { id: 1, tagName: '核心资产', tagCode: 'TAG_CORE', tagType: 'BUSINESS', tagColor: 'red', description: '标识企业核心业务资产，高价值高敏感', sortOrder: 1, status: 'ACTIVE' },
  { id: 2, tagName: '重要资产', tagCode: 'TAG_IMPORTANT', tagType: 'BUSINESS', tagColor: 'orange', description: '重要业务资产，需重点关注', sortOrder: 2, status: 'ACTIVE' },
  { id: 3, tagName: '一般资产', tagCode: 'TAG_NORMAL', tagType: 'BUSINESS', tagColor: 'geekblue', description: '一般业务资产，常规管理', sortOrder: 3, status: 'ACTIVE' },
  { id: 4, tagName: '共享资产', tagCode: 'TAG_SHARED', tagType: 'BUSINESS', tagColor: 'blue', description: '可跨部门共享使用的资产', sortOrder: 4, status: 'ACTIVE' },
  { id: 5, tagName: '敏感数据', tagCode: 'TAG_SENSITIVE', tagType: 'SECURITY', tagColor: 'red', description: '包含敏感信息的资产，需脱敏处理', sortOrder: 5, status: 'ACTIVE' },
  { id: 6, tagName: '机密数据', tagCode: 'TAG_CONFIDENTIAL', tagType: 'SECURITY', tagColor: 'red', description: '机密级别数据，需严格控制访问', sortOrder: 6, status: 'ACTIVE' },
  { id: 7, tagName: '需审计', tagCode: 'TAG_AUDIT', tagType: 'SECURITY', tagColor: 'orange', description: '所有访问需记录审计日志', sortOrder: 7, status: 'ACTIVE' },
  { id: 8, tagName: '高频访问', tagCode: 'TAG_HOT', tagType: 'TECHNICAL', tagColor: 'green', description: '访问频次高的资产，需性能优化', sortOrder: 8, status: 'ACTIVE' },
  { id: 9, tagName: '大批量', tagCode: 'TAG_LARGE', tagType: 'TECHNICAL', tagColor: 'blue', description: '数据量大的资产，需分区管理', sortOrder: 9, status: 'ACTIVE' },
  { id: 10, tagName: '实时更新', tagCode: 'TAG_REALTIME', tagType: 'TECHNICAL', tagColor: 'green', description: '数据实时更新的资产', sortOrder: 10, status: 'ACTIVE' },
  { id: 11, tagName: '批量更新', tagCode: 'TAG_BATCH', tagType: 'TECHNICAL', tagColor: 'geekblue', description: '按批次定期更新的资产', sortOrder: 11, status: 'ACTIVE' },
  { id: 12, tagName: '待治理', tagCode: 'TAG_PENDING', tagType: 'BUSINESS', tagColor: 'orange', description: '元数据不完整，待治理完善', sortOrder: 12, status: 'ACTIVE' },
  { id: 13, tagName: '已归档', tagCode: 'TAG_ARCHIVED', tagType: 'TECHNICAL', tagColor: 'geekblue', description: '历史归档资产，仅查询使用', sortOrder: 13, status: 'ACTIVE' }
]

// ============================================================
// 源头 S25. 资产标签关联表（驱动业务对象标签展示）
// 字段与后端 AssetTagRelation Entity 一致
// ============================================================
const sourceAssetTagRelations = (function () {
  var arr = []
  var taggers = ['张建国', '李明辉', '王海峰', '赵志强', '陈丽华', '刘志远', '周晓东', '系统自动']
  for (var i = 0; i < 60; i++) {
    var boId = (i % 30) + 1
    var tagId = ((i * 7) % 13) + 1
    arr.push({
      id: i + 1,
      businessObjectId: boId,
      tagId: tagId,
      taggedBy: taggers[i % taggers.length],
      taggedTime: ago(i * 12 + 5),
      createTime: ago(i * 12 + 5)
    })
  }
  return arr
})()

// ============================================================
// 源头 S26. 资产认领记录表（驱动资产认领管理）
// 字段与后端 AssetOwnership Entity 一致
// ============================================================
const sourceAssetOwnerships = (function () {
  var arr = []
  var statuses = ['PENDING', 'REGISTERED', 'CONFIRMED']
  var depts = [
    { id: 11, name: '飞行部' }, { id: 12, name: '发动机中心' }, { id: 13, name: '维修厂' },
    { id: 14, name: '制造部' }, { id: 15, name: '人力资源部' }, { id: 16, name: '财务部' }
  ]
  var users = [
    { id: 101, name: '张建国' }, { id: 102, name: '李明辉' }, { id: 103, name: '王海峰' },
    { id: 104, name: '赵志强' }, { id: 105, name: '陈丽华' }, { id: 106, name: '刘志远' }
  ]
  for (var i = 0; i < 25; i++) {
    var boId = (i % 30) + 1
    var bo = sourceBusinessObjects[boId - 1]
    var holdDept = depts[(i + 0) % 6]
    var procDept = depts[(i + 2) % 6]
    var operDept = depts[(i + 4) % 6]
    var holdUser = users[(i + 0) % 6]
    var procUser = users[(i + 2) % 6]
    var operUser = users[(i + 4) % 6]
    var status = statuses[i % 3]
    arr.push({
      id: i + 1,
      businessObjectId: boId,
      holdingDeptId: holdDept.id,
      holdingDeptName: holdDept.name,
      holdingUserId: holdUser.id,
      holdingUserName: holdUser.name,
      processingDeptId: procDept.id,
      processingDeptName: procDept.name,
      processingUserId: procUser.id,
      processingUserName: procUser.name,
      operatingDeptId: operDept.id,
      operatingDeptName: operDept.name,
      operatingUserId: operUser.id,
      operatingUserName: operUser.name,
      ownershipStatus: status,
      ownershipDesc: '业务对象「' + bo.businessName + '」的认领记录，当前状态：' + (status === 'PENDING' ? '待认领' : status === 'REGISTERED' ? '已登记' : '已确认'),
      createTime: ago(480 - i * 12),
      updateTime: ago(i * 6 + 1)
    })
  }
  return arr
})()

// ============================================================
// 源头 S27. 资产审批工单表（驱动资产审批管理）
// 字段与后端 AssetApproval Entity 一致
// ============================================================
const sourceAssetApprovals = (function () {
  var arr = []
  var types = ['CREATE', 'LEVEL_CHANGE', 'UPDATE', 'DEPRECATE', 'SHARE']
  var nodes = ['SUBMIT', 'REVIEW', 'APPROVE', 'END']
  var statuses = ['PENDING', 'APPROVED', 'REJECTED', 'WITHDRAWN']
  var approvers = [
    { id: 201, name: '周晓东' }, { id: 202, name: '吴志远' }, { id: 203, name: '郑国华' }, { id: null, name: '' }
  ]
  for (var i = 0; i < 15; i++) {
    var boId = (i % 30) + 1
    var bo = sourceBusinessObjects[boId - 1]
    var du = _boDeptUserMap[bo.businessDomainId]
    var type = types[i % 5]
    var status = statuses[i % 4]
    var node = status === 'PENDING' ? nodes[i % 3] : 'END'
    var approver = status === 'PENDING' ? approvers[3] : approvers[i % 3]
    var id = i + 1
    var reasonMap = {
      CREATE: '新增业务对象「' + bo.businessName + '」资产登记',
      LEVEL_CHANGE: '申请调整「' + bo.businessName + '」的资产等级为' + (bo.assetLevel === 'CORE' ? 'IMPORTANT' : 'CORE'),
      UPDATE: '更新业务对象「' + bo.businessName + '」的定义和归属信息',
      DEPRECATE: '业务对象「' + bo.businessName + '」已废弃，申请下线',
      SHARE: '申请将「' + bo.businessName + '」共享给跨部门使用'
    }
    var detailMap = {
      LEVEL_CHANGE: JSON.stringify({ field: 'assetLevel', from: bo.assetLevel, to: bo.assetLevel === 'CORE' ? 'IMPORTANT' : 'CORE' }),
      UPDATE: JSON.stringify({ fields: ['businessDefinition', 'ownerDeptId'] })
    }
    arr.push({
      id: id,
      approvalCode: 'APR20260731' + String(id).padStart(3, '0'),
      approvalType: type,
      businessObjectId: boId,
      businessObjectName: bo.businessName,
      applicantUserId: du.ownerId,
      applicantUserName: du.ownerName,
      applicantDeptId: du.deptId,
      applicantDeptName: du.deptName,
      applyReason: reasonMap[type],
      applyTime: ago(i * 24 + 10),
      currentNode: node,
      approvalStatus: status,
      approverUserId: approver.id,
      approverUserName: approver.name,
      approveTime: status === 'PENDING' ? null : ago(i * 12 + 2),
      approveComment: status === 'APPROVED' ? '同意，符合资产管理规范' : status === 'REJECTED' ? '资料不完整，请补充业务定义说明' : status === 'WITHDRAWN' ? '申请人撤回' : '',
      changeDetail: detailMap[type] || '[]',
      createTime: ago(i * 24 + 10),
      updateTime: status === 'PENDING' ? ago(i * 6) : ago(i * 12 + 2)
    })
  }
  return arr
})()

// ============================================================
// 源头 S28. 资产盘点快照表（驱动资产盘点历史）
// 字段与后端 AssetInventorySnapshot Entity 一致
// ============================================================
const sourceAssetInventorySnapshots = (function () {
  var arr = []
  var triggers = ['SYSTEM_SCHEDULE', 'MANUAL_TRIGGER']
  var baseStats = sourceBusinessObjects.reduce(function (acc, bo) {
    acc.total++
    if (bo.assetLevel === 'CORE') acc.core++
    else if (bo.assetLevel === 'IMPORTANT') acc.important++
    else acc.normal++
    return acc
  }, { total: 0, core: 0, important: 0, normal: 0 })
  for (var i = 0; i < 8; i++) {
    var id = i + 1
    var total = baseStats.total - i
    var core = Math.max(0, baseStats.core - (i % 2))
    var important = Math.max(0, baseStats.important - Math.floor(i / 2))
    var normal = Math.max(0, total - core - important)
    var pending = Math.min(total, 8 - i)
    var tagged = Math.min(total, 30 - i * 3)
    var ownership = Math.min(total, 25 - i * 2)
    var avgScore = Math.round((82 + i * 1.5) * 10) / 10
    arr.push({
      id: id,
      snapshotCode: 'INV202607' + String(31 - i).padStart(2, '0') + '00' + id,
      snapshotTime: ago(i * 24 * 7 + 12),
      totalCount: total,
      coreCount: core,
      importantCount: important,
      normalCount: normal,
      pendingCount: pending,
      taggedCount: tagged,
      ownershipCount: ownership,
      avgQualityScore: avgScore,
      snapshotData: '[]',
      triggeredBy: triggers[i % triggers.length],
      snapshotDesc: '第' + id + '期资产盘点快照，覆盖全部业务对象',
      createTime: ago(i * 24 * 7 + 12)
    })
  }
  return arr
})()

// ============================================================
// 源头 S29. 资产生命周期事件表（驱动资产生命周期管理）
// 字段与后端 AssetLifecycleEvent Entity 一致
// ============================================================
const sourceAssetLifecycleEvents = (function () {
  var arr = []
  var types = ['CREATE', 'UPDATE', 'REVIEW', 'ARCHIVE', 'RESTORE', 'DEPRECATE']
  var stages = ['设计', '开发', '测试', '运营', '归档', '废弃']
  var layers = ['HOT', 'WARM', 'COLD']
  for (var i = 0; i < 30; i++) {
    var boId = (i % 30) + 1
    var bo = sourceBusinessObjects[boId - 1]
    var du = _boDeptUserMap[bo.businessDomainId]
    var type = types[i % 6]
    var fromIdx = i % stages.length
    var toIdx = (fromIdx + 1) % stages.length
    var descMap = {
      CREATE: '业务对象「' + bo.businessName + '」创建登记',
      UPDATE: '业务对象「' + bo.businessName + '」信息更新',
      REVIEW: '业务对象「' + bo.businessName + '」定期复核',
      ARCHIVE: '业务对象「' + bo.businessName + '」归档至冷存储',
      RESTORE: '业务对象「' + bo.businessName + '」从归档恢复',
      DEPRECATE: '业务对象「' + bo.businessName + '」标记为废弃'
    }
    arr.push({
      id: i + 1,
      businessObjectId: boId,
      eventType: type,
      eventTime: ago(i * 18 + 6),
      eventDesc: descMap[type],
      operatorUserId: du.ownerId,
      operatorUserName: du.ownerName,
      fromStage: stages[fromIdx],
      toStage: stages[toIdx],
      dataLayer: layers[i % 3],
      archivePolicy: type === 'ARCHIVE' ? '满1年未访问转冷存储' : (type === 'RESTORE' ? '业务需要恢复访问' : ''),
      createTime: ago(i * 18 + 6),
      updateTime: ago(i * 9 + 1)
    })
  }
  return arr
})()

// ============================================================
// ===== Wave 4 同源化：从 sourceXxx 派生资产目录模块视图数据 =====
// ============================================================

// 1. 业务对象管理端列表（全量）
const derivedBusinessObjectList = sourceBusinessObjects.map(function (bo) { return Object.assign({}, bo) })

// 2. 业务端目录（仅 ACTIVE，附带 tags 和 apiCount）
const derivedBusinessObjectCatalog = sourceBusinessObjects
  .filter(function (bo) { return bo.status === 'ACTIVE' })
  .map(function (bo) {
    var tags = sourceAssetTagRelations
      .filter(function (r) { return r.businessObjectId === bo.id })
      .map(function (r) {
        var tag = sourceAssetTags.find(function (t) { return t.id === r.tagId })
        return tag ? { tagId: tag.id, tagName: tag.tagName, tagCode: tag.tagCode, tagType: tag.tagType, tagColor: tag.tagColor } : null
      })
      .filter(Boolean)
    var apiCount = sourceBusinessObjectApis.filter(function (a) { return a.businessObjectId === bo.id }).length
    return Object.assign({}, bo, { tags: tags, apiCount: apiCount })
  })

// 3. 资产盘点列表（聚合 domainName, ownerUserName, tags, ownershipStatus）
const derivedAssetInventoryList = sourceBusinessObjects.map(function (bo) {
  var domain = sourceBusinessDomains.find(function (d) { return d.id === bo.businessDomainId }) || {}
  var tags = sourceAssetTagRelations
    .filter(function (r) { return r.businessObjectId === bo.id })
    .map(function (r) {
      var tag = sourceAssetTags.find(function (t) { return t.id === r.tagId })
      return tag ? { tagId: tag.id, tagName: tag.tagName, tagCode: tag.tagCode, tagType: tag.tagType, tagColor: tag.tagColor } : null
    })
    .filter(Boolean)
  var ownership = sourceAssetOwnerships.find(function (o) { return o.businessObjectId === bo.id })
  return {
    id: bo.id,
    businessName: bo.businessName || '',
    businessCode: bo.businessCode || '',
    businessDomainId: bo.businessDomainId,
    domainName: domain.name || domain.domainName || '',
    domainCode: domain.code || domain.domainCode || '',
    ownerUserId: bo.ownerUserId,
    ownerUserName: bo.ownerUserName || '',
    ownerDeptId: bo.ownerDeptId,
    ownerDeptName: bo.ownerDeptName || '',
    assetLevel: bo.assetLevel,
    status: bo.status,
    visitCount: bo.visitCount,
    qualityScore: bo.qualityScore,
    trustScore: bo.trustScore,
    lastVisitTime: bo.lastVisitTime || '',
    lastUpdatedTime: bo.lastUpdatedTime || '',
    tags: tags,
    ownershipStatus: ownership ? ownership.ownershipStatus : 'PENDING',
    createTime: bo.createTime || '',
    updateTime: bo.updateTime || ''
  }
})

// 4. 资产盘点统计概览
const derivedAssetInventoryStats = (function () {
  var list = sourceBusinessObjects
  var total = list.length
  var core = list.filter(function (b) { return b.assetLevel === 'CORE' }).length
  var important = list.filter(function (b) { return b.assetLevel === 'IMPORTANT' }).length
  var normal = list.filter(function (b) { return b.assetLevel === 'NORMAL' }).length
  var pending = sourceAssetApprovals.filter(function (a) { return a.approvalStatus === 'PENDING' }).length
  var taggedBoIds = new Set(sourceAssetTagRelations.map(function (r) { return r.businessObjectId }))
  var ownershipCount = new Set(sourceAssetOwnerships.map(function (o) { return o.businessObjectId })).size
  var avgQuality = list.length ? Math.round(list.reduce(function (s, b) { return s + b.qualityScore }, 0) / list.length * 10) / 10 : 0
  return {
    totalCount: total,
    coreCount: core,
    importantCount: important,
    normalCount: normal,
    pendingCount: pending,
    taggedCount: taggedBoIds.size,
    ownershipCount: ownershipCount,
    avgQualityScore: avgQuality
  }
})()

// 5. 资产认领列表（附带 businessObjectName）
const derivedOwnershipList = sourceAssetOwnerships.map(function (o) {
  var bo = sourceBusinessObjects.find(function (b) { return b.id === o.businessObjectId }) || {}
  return Object.assign({}, o, { businessObjectName: bo.businessName || '' })
})

// 6. 审批待办列表（仅 PENDING）
const derivedApprovalTodoList = sourceAssetApprovals.filter(function (a) { return a.approvalStatus === 'PENDING' }).map(function (a) { return Object.assign({}, a) })

// 7. 审批全量列表
const derivedApprovalAllList = sourceAssetApprovals.map(function (a) { return Object.assign({}, a) })

// 8. 按 tagType 分组的标签字典 { BUSINESS: [...], TECHNICAL: [...], SECURITY: [...] }
const derivedAssetTagsByType = (function () {
  var result = { BUSINESS: [], TECHNICAL: [], SECURITY: [] }
  sourceAssetTags.forEach(function (t) {
    if (result[t.tagType]) result[t.tagType].push(Object.assign({}, t))
  })
  return result
})()

// 9. 业务对象目录（已发布上架，面向业务端）
// 仅展示状态为 ACTIVE 且有审批通过记录的业务对象，附带标签和权属信息
const derivedAssetCatalogList = (function () {
  // 已审批通过的业务对象ID集合
  var approvedBoIds = new Set(
    sourceAssetApprovals
      .filter(function (a) { return a.approvalStatus === 'APPROVED' })
      .map(function (a) { return a.businessObjectId })
  )
  return sourceBusinessObjects
    .filter(function (bo) { return bo.status === 'ACTIVE' })
    .map(function (bo) {
      var domain = sourceBusinessDomains.find(function (d) { return d.id === bo.businessDomainId }) || {}
      // 关联标签
      var tagIds = sourceAssetTagRelations
        .filter(function (r) { return r.businessObjectId === bo.id })
        .map(function (r) { return r.tagId })
      var tags = sourceAssetTags
        .filter(function (t) { return tagIds.indexOf(t.id) >= 0 })
        .map(function (t) { return { tagId: t.id, tagName: t.tagName, tagType: t.tagType, tagColor: t.tagColor } })
      // 关联权属
      var ownership = sourceAssetOwnerships.find(function (o) { return o.businessObjectId === bo.id }) || {}
      // 关联物理表
      var relatedTables = sourceBusinessObjectTables
        .filter(function (t) { return t.businessObjectId === bo.id })
        .map(function (t) { return { tableName: t.tableName, tablespaceName: t.tablespaceName, businessRole: t.businessRole, description: t.description } })
      var tableCount = relatedTables.length
      // 关联API
      var relatedApis = sourceBusinessObjectApis
        .filter(function (a) { return a.businessObjectId === bo.id })
        .map(function (a) { return { apiName: a.apiName, apiPath: a.apiPath, businessPurpose: a.businessPurpose } })
      var apiCount = relatedApis.length
      return {
        id: bo.id,
        businessName: bo.businessName || '',
        businessCode: bo.businessCode || '',
        businessDomainId: bo.businessDomainId,
        domainName: domain.name || domain.domainName || '',
        businessDefinition: bo.businessDefinition || '',
        applicableScenarios: bo.applicableScenarios || '',
        assetLevel: bo.assetLevel || 'NORMAL',
        ownerDeptName: bo.ownerDeptName || '',
        ownerUserName: bo.ownerUserName || '',
        stewardUserName: bo.stewardUserName || '',
        qualityScore: bo.qualityScore || 0,
        trustScore: bo.trustScore || 0,
        visitCount: bo.visitCount || 0,
        status: bo.status,
        publishStatus: approvedBoIds.has(bo.id) ? 'PUBLISHED' : 'UNPUBLISHED',
        tags: tags,
        ownershipStatus: ownership.ownershipStatus || 'UNCLAIMED',
        tableCount: tableCount,
        apiCount: apiCount,
        relatedTables: relatedTables,
        relatedApis: relatedApis,
        lastVisitTime: bo.lastVisitTime || '',
        createTime: bo.createTime || '',
        updateTime: bo.updateTime || ''
      }
    })
})()

// 10. 业务对象目录统计
const derivedAssetCatalogStats = (function () {
  var list = derivedAssetCatalogList
  var published = list.filter(function (i) { return i.publishStatus === 'PUBLISHED' }).length
  var core = list.filter(function (i) { return i.assetLevel === 'CORE' }).length
  var tagged = list.filter(function (i) { return i.tags && i.tags.length > 0 }).length
  var claimed = list.filter(function (i) { return i.ownershipStatus === 'CONFIRMED' }).length
  return {
    totalCatalog: list.length,
    publishedCount: published,
    unpublishedCount: list.length - published,
    coreCount: core,
    taggedCount: tagged,
    claimedCount: claimed
  }
})()

// 11. 业务对象搜索索引（全文检索用，包含所有可搜索字段）
const derivedAssetSearchIndex = sourceBusinessObjects.map(function (bo) {
  var domain = sourceBusinessDomains.find(function (d) { return d.id === bo.businessDomainId }) || {}
  var tagIds = sourceAssetTagRelations
    .filter(function (r) { return r.businessObjectId === bo.id })
    .map(function (r) { return r.tagId })
  var tags = sourceAssetTags
    .filter(function (t) { return tagIds.indexOf(t.id) >= 0 })
    .map(function (t) { return t.tagName })
  var tagText = tags.join(' ')
  // 拼接可搜索的全文
  var searchText = [
    bo.businessName, bo.businessCode, bo.businessDefinition,
    bo.applicableScenarios, domain.name || domain.domainName,
    bo.ownerUserName, bo.ownerDeptName, tagText
  ].join(' ').toLowerCase()
  return {
    id: bo.id,
    businessName: bo.businessName || '',
    businessCode: bo.businessCode || '',
    businessDomainId: bo.businessDomainId,
    domainName: domain.name || domain.domainName || '',
    businessDefinition: bo.businessDefinition || '',
    applicableScenarios: bo.applicableScenarios || '',
    assetLevel: bo.assetLevel || 'NORMAL',
    ownerUserName: bo.ownerUserName || '',
    ownerDeptName: bo.ownerDeptName || '',
    qualityScore: bo.qualityScore || 0,
    visitCount: bo.visitCount || 0,
    status: bo.status,
    tags: tags,
    searchText: searchText,
    updateTime: bo.updateTime || ''
  }
})

// 12. 审批中心统计
const derivedApprovalStats = (function () {
  var list = sourceAssetApprovals
  var pending = list.filter(function (a) { return a.approvalStatus === 'PENDING' }).length
  var approved = list.filter(function (a) { return a.approvalStatus === 'APPROVED' }).length
  var rejected = list.filter(function (a) { return a.approvalStatus === 'REJECTED' }).length
  var withdrawn = list.filter(function (a) { return a.approvalStatus === 'WITHDRAWN' }).length
  // 按审批类型统计
  var byType = {}
  list.forEach(function (a) {
    var t = a.approvalType || 'OTHER'
    if (!byType[t]) byType[t] = { total: 0, pending: 0 }
    byType[t].total++
    if (a.approvalStatus === 'PENDING') byType[t].pending++
  })
  return {
    totalCount: list.length,
    pendingCount: pending,
    approvedCount: approved,
    rejectedCount: rejected,
    withdrawnCount: withdrawn,
    byType: byType
  }
})()

// ============================================================
// Phase-D 数仓分层血缘种子数据 (WAREHOUSE_LINEAGE)
// ============================================================
const warehouseLineageList = [
  {
    id: 1, sourceTable: 'ODS_FLIGHT_INFO', targetTable: 'DWD_FLIGHT_DETAIL',
    sourceLayer: 'ODS', targetLayer: 'DWD', relationType: 'ETL',
    taskName: 'ETL_FLIGHT_DETAIL_DAILY', columnMapping: '[{"sourceCol":"FLIGHT_ID","targetCol":"FLIGHT_KEY"},{"sourceCol":"FLIGHT_NO","targetCol":"FNO"},{"sourceCol":"DEPT_TIME","targetCol":"DEPARTURE_TIME"},{"sourceCol":"ARR_TIME","targetCol":"ARRIVAL_TIME"}]',
    confidence: 0.90, source: 'AUTO_PARSE', isVerified: 0, createTime: ago(72)
  },
  {
    id: 2, sourceTable: 'ODS_FLIGHT_INFO', targetTable: 'DWS_FLIGHT_SUMMARY',
    sourceLayer: 'ODS', targetLayer: 'DWS', relationType: 'ETL',
    taskName: 'ETL_FLIGHT_SUMMARY_DAILY', columnMapping: '[{"sourceCol":"FLIGHT_ID","targetCol":"FLIGHT_COUNT"},{"sourceCol":"FLIGHT_NO","targetCol":"FNO_COUNT"}]',
    confidence: 0.90, source: 'AUTO_PARSE', isVerified: 0, createTime: ago(72)
  },
  {
    id: 3, sourceTable: 'ODS_ENGINE_RUN', targetTable: 'DWD_ENGINE_DETAIL',
    sourceLayer: 'ODS', targetLayer: 'DWD', relationType: 'ETL',
    taskName: 'ETL_ENGINE_DETAIL_HOURLY', columnMapping: '[{"sourceCol":"ENGINE_ID","targetCol":"ENGINE_KEY"},{"sourceCol":"RPM","targetCol":"ROTATE_SPEED"},{"sourceCol":"TEMP","targetCol":"GAS_TEMP"}]',
    confidence: 0.90, source: 'AUTO_PARSE', isVerified: 0, createTime: ago(70)
  },
  {
    id: 4, sourceTable: 'ODS_ENGINE_RUN', targetTable: 'DWS_ENGINE_SUMMARY',
    sourceLayer: 'ODS', targetLayer: 'DWS', relationType: 'ETL',
    taskName: 'ETL_ENGINE_SUMMARY_DAILY', columnMapping: '[{"sourceCol":"ENGINE_ID","targetCol":"ENGINE_ID"},{"sourceCol":"RUN_HOURS","targetCol":"TOTAL_HOURS"}]',
    confidence: 0.90, source: 'AUTO_PARSE', isVerified: 0, createTime: ago(68)
  },
  {
    id: 5, sourceTable: 'DWD_FLIGHT_DETAIL', targetTable: 'DWS_FLIGHT_SUMMARY',
    sourceLayer: 'DWD', targetLayer: 'DWS', relationType: 'ETL',
    taskName: 'ETL_FLIGHT_AGG_WEEKLY', columnMapping: null,
    confidence: 0.90, source: 'AUTO_PARSE', isVerified: 0, createTime: ago(66)
  },
  {
    id: 6, sourceTable: 'DWD_ENGINE_DETAIL', targetTable: 'DWS_ENGINE_SUMMARY',
    sourceLayer: 'DWD', targetLayer: 'DWS', relationType: 'ETL',
    taskName: 'ETL_ENGINE_AGG_WEEKLY', columnMapping: '[]',
    confidence: 0.90, source: 'AUTO_PARSE', isVerified: 0, createTime: ago(64)
  },
  {
    id: 7, sourceTable: 'DWS_FLIGHT_SUMMARY', targetTable: 'ADS_FLIGHT_REPORT',
    sourceLayer: 'DWS', targetLayer: 'ADS', relationType: 'VIEW',
    taskName: 'VIEW_FLIGHT_MONTHLY', columnMapping: null,
    confidence: 0.95, source: 'MANUAL', isVerified: 1, createTime: ago(96)
  },
  {
    id: 8, sourceTable: 'DWS_ENGINE_SUMMARY', targetTable: 'ADS_ENGINE_REPORT',
    sourceLayer: 'DWS', targetLayer: 'ADS', relationType: 'VIEW',
    taskName: 'VIEW_ENGINE_MONTHLY', columnMapping: null,
    confidence: 0.95, source: 'MANUAL', isVerified: 1, createTime: ago(96)
  },
  {
    id: 9, sourceTable: 'ODS_MAINT_RECORD', targetTable: 'DWD_MAINT_DETAIL',
    sourceLayer: 'ODS', targetLayer: 'DWD', relationType: 'ETL',
    taskName: 'ETL_MAINT_DETAIL_DAILY', columnMapping: '[{"sourceCol":"MAINT_ID","targetCol":"MAINT_KEY"},{"sourceCol":"AIRCRAFT_ID","targetCol":"AC_ID"},{"sourceCol":"MAINT_TYPE","targetCol":"MT_TYPE"}]',
    confidence: 0.90, source: 'AUTO_PARSE', isVerified: 0, createTime: ago(60)
  },
  {
    id: 10, sourceTable: 'DWD_MAINT_DETAIL', targetTable: 'ADS_MAINT_REPORT',
    sourceLayer: 'DWD', targetLayer: 'ADS', relationType: 'PROCEDURE',
    taskName: 'SP_GEN_MAINT_REPORT', columnMapping: null,
    confidence: 0.95, source: 'MANUAL', isVerified: 1, createTime: ago(120)
  }
];

// ============================================================
// Phase 2 数据建模平台种子数据 (DM_MODEL)
// ============================================================
const modelDesignList = [
  {
    id: 1, modelName: 'ODS_FLIGHT_MODEL_V2', modelDesc: '航班运营数据贴源层建模', layerCode: 'ODS',
    businessDomainId: 1, businessDomainName: '航班运营', sourceTables: '[{"tableName":"flight_info","layerCode":"SOURCE"}]',
    status: 'PUBLISHED', currentVersion: 1, createTime: ago(168),
    tables: [
      { id: 101, modelId: 1, tableName: 'ods_flight_info', tableAlias: '航班信息贴源表', tableDesc: '对接业务库航班信息', partitionCol: 'dt', sortOrder: 1,
        fields: [
          { id: 1001, tableId: 101, fieldName: 'flight_id', fieldType: 'VARCHAR2', fieldLength: 36, fieldScale: null, isNullable: 0, isPk: 1, defaultValue: '', fieldComment: '航班ID', anchorKey: 'FLIGHT_RECORD.RECORD_ID', sortOrder: 1 },
          { id: 1002, tableId: 101, fieldName: 'flight_no', fieldType: 'VARCHAR2', fieldLength: 20, fieldScale: null, isNullable: 0, isPk: 0, defaultValue: '', fieldComment: '航班号', anchorKey: 'FLIGHT_RECORD.FLIGHT_NO', sortOrder: 2 },
          { id: 1003, tableId: 101, fieldName: 'dept_time', fieldType: 'DATE', fieldLength: null, fieldScale: null, isNullable: 1, isPk: 0, defaultValue: '', fieldComment: '起飞时间', sortOrder: 3 },
          { id: 1004, tableId: 101, fieldName: 'arr_time', fieldType: 'DATE', fieldLength: null, fieldScale: null, isNullable: 1, isPk: 0, defaultValue: '', fieldComment: '到达时间', sortOrder: 4 },
          { id: 1005, tableId: 101, fieldName: 'dt', fieldType: 'DATE', fieldLength: null, fieldScale: null, isNullable: 0, isPk: 0, defaultValue: "SYSDATE", fieldComment: '分区日期', sortOrder: 5 }
        ]
      }
    ]
  },
  {
    id: 2, modelName: 'DWD_ENGINE_MODEL', modelDesc: '发动机运行数据明细层建模', layerCode: 'DWD',
    businessDomainId: 2, businessDomainName: '发动机监控', sourceTables: '[{"tableName":"ods_engine_run","layerCode":"ODS"}]',
    status: 'DRAFT', currentVersion: 0, createTime: ago(48),
    tables: [
      { id: 201, modelId: 2, tableName: 'dwd_engine_detail', tableAlias: '发动机运行明细表', tableDesc: 'ODS清洗后明细数据', partitionCol: 'dt', sortOrder: 1,
        fields: [
          { id: 2001, tableId: 201, fieldName: 'engine_key', fieldType: 'VARCHAR2', fieldLength: 32, fieldScale: null, isNullable: 0, isPk: 1, defaultValue: '', fieldComment: '发动机主键', sortOrder: 1 },
          { id: 2002, tableId: 201, fieldName: 'engine_id', fieldType: 'VARCHAR2', fieldLength: 20, fieldScale: null, isNullable: 0, isPk: 0, defaultValue: '', fieldComment: '发动机编号', sortOrder: 2 },
          { id: 2003, tableId: 201, fieldName: 'rotate_speed', fieldType: 'NUMBER', fieldLength: 10, fieldScale: 2, isNullable: 1, isPk: 0, defaultValue: '', fieldComment: '转速', sortOrder: 3 },
          { id: 2004, tableId: 201, fieldName: 'gas_temp', fieldType: 'NUMBER', fieldLength: 8, fieldScale: 2, isNullable: 1, isPk: 0, defaultValue: '', fieldComment: '排气温度', sortOrder: 4 },
          { id: 2005, tableId: 201, fieldName: 'dt', fieldType: 'DATE', fieldLength: null, fieldScale: null, isNullable: 0, isPk: 0, defaultValue: "SYSDATE", fieldComment: '分区日期', sortOrder: 5 }
        ]
      }
    ]
  }
];

// ============================================================
// 文档管理模块（Document Management）
// ============================================================
const documents = [
  { id: 1, fileName: '数据治理管理办法_v2.1.pdf', fileType: 'PDF', fileSize: '2.5MB', filePath: '/documents/governance/数据治理管理办法_v2.1.pdf', category: 'GOVERNANCE', creator: '张建国', createTime: ago(720), lastModified: ago(168), description: '数据治理体系的核心管理办法，涵盖数据标准、质量、安全、生命周期等全方位治理规范，v2.1版本新增数据脱敏与分类分级章节', status: 'PUBLISHED', tags: ['治理', '管理办法', '核心制度'], downloadCount: 385 },
  { id: 2, fileName: '数据标准编码规范.docx', fileType: 'DOCX', fileSize: '1.2MB', filePath: '/documents/standard/数据标准编码规范.docx', category: 'STANDARD', creator: '李明辉', createTime: ago(600), lastModified: ago(120), description: '统一的数据标准编码规范文档，定义命名规则、格式要求、值域约束等，适用于所有数据资产登记与治理', status: 'PUBLISHED', tags: ['标准', '编码规范', '命名规则'], downloadCount: 612 },
  { id: 3, fileName: '安全分级操作指引.txt', fileType: 'TXT', fileSize: '580KB', filePath: '/documents/security/安全分级操作指引.txt', category: 'SECURITY', creator: '王海峰', createTime: ago(480), lastModified: ago(96), description: '数据安全定级操作指引，详细说明公开、内部、秘密、机密、绝密五级数据的分级标准和操作流程', status: 'PUBLISHED', tags: ['安全', '分级', '操作指引'], downloadCount: 278 },
  { id: 4, fileName: '质量巡检季度报告_Q3.pdf', fileType: 'PDF', fileSize: '4.8MB', filePath: '/documents/quality/质量巡检季度报告_Q3.pdf', category: 'QUALITY', creator: '张建国', createTime: ago(360), lastModified: ago(48), description: '2026年第三季度数据质量巡检综合报告，覆盖605张表，包含问题分布、趋势分析及改进建议', status: 'PUBLISHED', tags: ['质量', '季度报告', '巡检'], downloadCount: 156 },
  { id: 5, fileName: 'API接口设计规范_v1.0.docx', fileType: 'DOCX', fileSize: '890KB', filePath: '/documents/standard/API接口设计规范_v1.0.docx', category: 'STANDARD', creator: '李明辉', createTime: ago(240), lastModified: ago(72), description: '数据服务平台API接口设计规范v1.0，涵盖RESTful风格约定、请求响应格式、认证鉴权、版本管理等内容', status: 'PUBLISHED', tags: ['API', '接口规范', '技术标准'], downloadCount: 423 },
  { id: 6, fileName: '数据脱敏策略实施细则.pdf', fileType: 'PDF', fileSize: '1.5MB', filePath: '/documents/security/数据脱敏策略实施细则.pdf', category: 'SECURITY', creator: '王海峰', createTime: ago(180), lastModified: ago(36), description: '数据脱敏策略实施细则文档，定义部分掩码、全掩码、字符替换等脱敏方式的应用场景和配置方法', status: 'PUBLISHED', tags: ['脱敏', '安全策略', '实施细则'], downloadCount: 341 },
  { id: 7, fileName: '数仓分层架构方案.pptx', fileType: 'PPTX', fileSize: '3.2MB', filePath: '/documents/standard/数仓分层架构方案.pptx', category: 'STANDARD', creator: '张建国', createTime: ago(120), lastModified: ago(24), description: '企业数据仓库分层架构设计方案，包含ODS/DWD/DWS/ADS四层架构定义、数据流转规范及ETL调度策略', status: 'PUBLISHED', tags: ['数仓', '架构', '分层设计'], downloadCount: 205 },
  { id: 8, fileName: '治理评分考核指标.xlsx', fileType: 'XLSX', fileSize: '780KB', filePath: '/documents/governance/治理评分考核指标.xlsx', category: 'GOVERNANCE', creator: '李明辉', createTime: ago(60), lastModified: ago(12), description: '数据治理评分考核指标体系，包含标准合规、质量、安全、资产完整度等6个维度的评分权重和计算规则', status: 'DRAFT', tags: ['治理', '考核指标', '评分体系'], downloadCount: 87 }
]

// ============================================================
// V5.4 数据安全增强 — 静态演示数据
// ============================================================

// 1. 动态脱敏规则
const dynamicMaskRules = [
  { id: 1, name: '身份证号脱敏', tableName: 'ODS_EMPLOYEE', columnName: 'ID_CARD', maskType: 'PARTIAL', maskPattern: 'retain(1,1)', description: '保留首尾各1位，中间替换为*号', status: 'ENABLED', priority: 1, createTime: ago(720), updateTime: ago(168) },
  { id: 2, name: '手机号脱敏', tableName: 'ODS_EMPLOYEE', columnName: 'PHONE', maskType: 'PARTIAL', maskPattern: 'retain(3,4)', description: '保留前3后4位，中间4位替换为*号', status: 'ENABLED', priority: 2, createTime: ago(700), updateTime: ago(150) },
  { id: 3, name: '银行卡号脱敏', tableName: 'DWD_SALARY', columnName: 'BANK_CARD', maskType: 'PARTIAL', maskPattern: 'retain(6,4)', description: '保留前6后4位，中间替换为*号', status: 'ENABLED', priority: 3, createTime: ago(680), updateTime: ago(140) },
  { id: 4, name: '姓名全脱敏', tableName: 'ODS_PATIENT', columnName: 'PATIENT_NAME', maskType: 'FULL', maskPattern: 'replace(**)', description: '姓名完全替换为**', status: 'ENABLED', priority: 4, createTime: ago(650), updateTime: ago(130) },
  { id: 5, name: '邮箱脱敏', tableName: 'ODS_CONTACT', columnName: 'EMAIL', maskType: 'PARTIAL', maskPattern: 'retain(2,-domain)', description: '保留@前2字符，域名不变', status: 'DISABLED', priority: 5, createTime: ago(600), updateTime: ago(100) }
]

// 2. 脱敏执行日志
const dynamicMaskLogs = [
  { id: 1, ruleId: 1, ruleName: '身份证号脱敏', tableName: 'ODS_EMPLOYEE', columnName: 'ID_CARD', userId: 'zhangjg', originalValue: '110101199001011234', maskedValue: '1**************4', executeTime: ago(2), status: 'SUCCESS' },
  { id: 2, ruleId: 2, ruleName: '手机号脱敏', tableName: 'ODS_EMPLOYEE', columnName: 'PHONE', userId: 'liminghui', originalValue: '13812345678', maskedValue: '138****5678', executeTime: ago(3), status: 'SUCCESS' },
  { id: 3, ruleId: 3, ruleName: '银行卡号脱敏', tableName: 'DWD_SALARY', columnName: 'BANK_CARD', userId: 'wanghf', originalValue: '6222021234567890123', maskedValue: '622202********0123', executeTime: ago(5), status: 'SUCCESS' },
  { id: 4, ruleId: 4, ruleName: '姓名全脱敏', tableName: 'ODS_PATIENT', columnName: 'PATIENT_NAME', userId: 'zhaozq', originalValue: '张三', maskedValue: '**', executeTime: ago(8), status: 'SUCCESS' },
  { id: 5, ruleId: 1, ruleName: '身份证号脱敏', tableName: 'ODS_EMPLOYEE', columnName: 'ID_CARD', userId: 'zhangjg', originalValue: '310101198512318765', maskedValue: '3**************5', executeTime: ago(12), status: 'SUCCESS' }
]

// 3. 行级访问策略
const rowAccessPolicies = [
  { id: 1, name: '部门数据隔离', tableName: 'DWD_FLIGHT_PARAM', filterCondition: "DEPT_CODE = CURRENT_USER_DEPT()", description: '限制用户仅可查看所属部门的飞行参数数据', status: 'ENABLED', priority: 1, createTime: ago(720), updateTime: ago(168) },
  { id: 2, name: '密级数据过滤', tableName: 'DWS_SECURITY_AUDIT', filterCondition: "SECURITY_LEVEL <= CURRENT_USER_CLEARANCE()", description: '用户只能查看等于或低于自身密级的安全审计数据', status: 'ENABLED', priority: 2, createTime: ago(680), updateTime: ago(120) },
  { id: 3, name: '项目组隔离', tableName: 'ADS_PROJECT_REPORT', filterCondition: "PROJECT_ID IN (SELECT PROJECT_ID FROM USER_PROJECT WHERE USER_ID = CURRENT_USER())", description: '用户只能查看所属项目的报表数据', status: 'ENABLED', priority: 3, createTime: ago(640), updateTime: ago(96) },
  { id: 4, name: '供应商数据隔离', tableName: 'ODS_SUPPLIER', filterCondition: "REGION = '华东'", description: '华东区域供应商数据单独隔离，仅供区域管理员查看', status: 'ENABLED', priority: 4, createTime: ago(600), updateTime: ago(72) },
  { id: 5, name: '退役数据过滤', tableName: 'DWD_MAINT_RECORD', filterCondition: "AIRCRAFT_STATUS != 'RETIRED'", description: '过滤已退役飞机的维修记录', status: 'DISABLED', priority: 5, createTime: ago(500), updateTime: ago(48) }
]

// 4. 列级访问策略
const columnAccessPolicies = [
  { id: 1, name: '薪资列保护', tableName: 'DWD_SALARY', columnName: 'BASIC_SALARY', accessLevel: 'RESTRICTED', description: '基本薪资列仅HR和财务部门可查', status: 'ENABLED', createTime: ago(720), updateTime: ago(168) },
  { id: 2, name: '身份证列掩码', tableName: 'ODS_EMPLOYEE', columnName: 'ID_CARD', accessLevel: 'MASKED', description: '身份证号列默认脱敏展示，仅安全审计岗可查原始值', status: 'ENABLED', createTime: ago(690), updateTime: ago(150) },
  { id: 3, name: '健康数据列保护', tableName: 'ODS_PATIENT', columnName: 'DIAGNOSIS', accessLevel: 'RESTRICTED', description: '诊断信息列仅主治医生和医务科可见', status: 'ENABLED', createTime: ago(660), updateTime: ago(130) },
  { id: 4, name: '供应商报价列隐藏', tableName: 'ODS_SUPPLIER', columnName: 'UNIT_PRICE', accessLevel: 'HIDDEN', description: '供应商报价列对普通采购员隐藏，仅主管可见', status: 'ENABLED', createTime: ago(600), updateTime: ago(100) },
  { id: 5, name: '发动机SN只读', tableName: 'DWD_ENGINE', columnName: 'ENGINE_SN', accessLevel: 'READONLY', description: '发动机序列号列任何人不可修改', status: 'ENABLED', createTime: ago(550), updateTime: ago(80) }
]

// 5. 数据水印
const dataWatermarks = [
  { id: 1, name: '报表水印', tableName: 'ADS_MONTHLY_REPORT', watermarkType: 'TEXT', watermarkContent: '{USER_NAME}_{TIMESTAMP}', description: '导出的月度报表自动叠加用户名和时间戳水印', status: 'ENABLED', createTime: ago(700), updateTime: ago(160) },
  { id: 2, name: '导出数据水印', tableName: 'ODS_EMPLOYEE', watermarkType: 'IMAGE', watermarkContent: '航枢平台-内部数据', description: '导出的员工数据叠加航枢平台Logo水印', status: 'ENABLED', createTime: ago(650), updateTime: ago(130) },
  { id: 3, name: '截图水印', tableName: '*', watermarkType: 'SCREEN', watermarkContent: '{USER_NAME}_{IP_ADDRESS}', description: '全局页面截图自动嵌入用户名和IP地址水印', status: 'ENABLED', createTime: ago(600), updateTime: ago(100) },
  { id: 4, name: '保密文件水印', tableName: 'ADS_SECRET_REPORT', watermarkType: 'QRCODE', watermarkContent: '{USER_ID}_{DOC_ID}_{TIMESTAMP}', description: '保密级别报告使用二维码水印溯源', status: 'ENABLED', createTime: ago(500), updateTime: ago(72) }
]

// 6. 水印溯源日志
const watermarkTraceLogs = [
  { id: 1, watermarkId: 1, tableName: 'ADS_MONTHLY_REPORT', userId: 'zhangjg', markContent: '张建国_2026-08-01 14:30:25', traceResult: 'SUCCESS', traceTime: ago(48), status: 'TRACED' },
  { id: 2, watermarkId: 2, tableName: 'ODS_EMPLOYEE', userId: 'unknown', markContent: '航枢平台-内部数据_EXT001', traceResult: 'PARTIAL', traceTime: ago(72), status: 'INVESTIGATING' },
  { id: 3, watermarkId: 3, tableName: '*', userId: 'liminghui', markContent: '李明辉_192.168.1.105', traceResult: 'SUCCESS', traceTime: ago(96), status: 'TRACED' },
  { id: 4, watermarkId: 1, tableName: 'ADS_MONTHLY_REPORT', userId: 'unknown', markContent: '未知用户_2026-07-28 09:15:42', traceResult: 'FAILED', traceTime: ago(150), status: 'UNRESOLVED' }
]

// 7. 行为基线
const behaviorBaselines = [
  { id: 1, name: '日间查询频率基线', tableName: '*', metricName: 'QUERY_FREQ', baselineType: 'STATIC', baselineValue: '500', threshold: '800', period: 'DAILY', description: '单个用户每日SQL查询次数基线，超过800次触发告警', status: 'ENABLED', createTime: ago(720), updateTime: ago(168) },
  { id: 2, name: '大数据量导出基线', tableName: '*', metricName: 'EXPORT_VOLUME', baselineType: 'STATIC', baselineValue: '10000', threshold: '50000', period: 'DAILY', description: '单个用户每日导出记录数基线，超5万条触发告警', status: 'ENABLED', createTime: ago(680), updateTime: ago(130) },
  { id: 3, name: '非工作时间访问基线', tableName: '*', metricName: 'OFFHOUR_ACCESS', baselineType: 'DYNAMIC', baselineValue: '3', threshold: '5', period: 'DAILY', description: '非工作时间（22:00-06:00）敏感表访问次数动态基线', status: 'ENABLED', createTime: ago(640), updateTime: ago(100) },
  { id: 4, name: 'IP切换频率基线', tableName: '*', metricName: 'IP_SWITCH', baselineType: 'STATIC', baselineValue: '1', threshold: '3', period: 'HOURLY', description: '每小时IP地址切换次数基线，异常IP跳变告警', status: 'ENABLED', createTime: ago(600), updateTime: ago(80) },
  { id: 5, name: '敏感表访问次数基线', tableName: 'DWD_SALARY', metricName: 'SENSITIVE_ACCESS', baselineType: 'DYNAMIC', baselineValue: '10', threshold: '20', period: 'DAILY', description: '每日对工资表的访问次数动态基线', status: 'ENABLED', createTime: ago(550), updateTime: ago(48) }
]

// 8. 异常事件
const anomalyEvents = [
  { id: 1, baselineId: 1, tableName: '*', metricName: 'QUERY_FREQ', detectedValue: '1200', expectedValue: '500', deviation: '140%', severity: 'HIGH', eventType: 'EXCESSIVE_QUERY', description: '用户张建国单日SQL查询1200次，远超基线500次', eventTime: ago(4), status: 'PENDING' },
  { id: 2, baselineId: 2, tableName: '*', metricName: 'EXPORT_VOLUME', detectedValue: '85000', expectedValue: '10000', deviation: '750%', severity: 'CRITICAL', eventType: 'MASS_EXPORT', description: '用户李明辉导出85000条记录，触发大数据量导出告警', eventTime: ago(6), status: 'CONFIRMED' },
  { id: 3, baselineId: 3, tableName: 'DWD_SALARY', metricName: 'OFFHOUR_ACCESS', detectedValue: '8', expectedValue: '3', deviation: '167%', severity: 'MEDIUM', eventType: 'OFFHOUR_ACCESS', description: '凌晨2点有8次薪资表访问记录，疑似远程越权操作', eventTime: ago(12), status: 'INVESTIGATING' },
  { id: 4, baselineId: 4, tableName: '*', metricName: 'IP_SWITCH', detectedValue: '5', expectedValue: '1', deviation: '400%', severity: 'HIGH', eventType: 'IP_ANOMALY', description: '用户王海峰1小时内切换5个IP地址，疑似代理或VPN', eventTime: ago(24), status: 'CONFIRMED' },
  { id: 5, baselineId: 5, tableName: 'DWD_SALARY', metricName: 'SENSITIVE_ACCESS', detectedValue: '35', expectedValue: '10', deviation: '250%', severity: 'HIGH', eventType: 'SENSITIVE_ABUSE', description: '日间对工资表频繁访问35次，超出基线250%', eventTime: ago(36), status: 'RESOLVED' },
  { id: 6, baselineId: 1, tableName: 'ODS_EMPLOYEE', metricName: 'QUERY_FREQ', detectedValue: '650', expectedValue: '500', deviation: '30%', severity: 'LOW', eventType: 'EXCESSIVE_QUERY', description: '查询频率轻度异常，暂时观察中', eventTime: ago(48), status: 'IGNORED' }
]

// 9. 异常告警规则
const anomalyAlertRules = [
  { id: 1, name: '高频查询告警', eventType: 'EXCESSIVE_QUERY', condition: 'deviation > 100%', severity: 'HIGH', notifyUsers: 'zhangjg,wanghf', notifyChannels: 'SMS,EMAIL', description: '查询频率超过基线100%时短信+邮件告警', status: 'ENABLED', createTime: ago(720), updateTime: ago(168) },
  { id: 2, name: '大数据量导出告警', eventType: 'MASS_EXPORT', condition: 'deviation > 500%', severity: 'CRITICAL', notifyUsers: 'zhangjg,liminghui,zhaozq', notifyChannels: 'SMS,EMAIL,PHONE', description: '导出量超过基线500%时触发三级告警（短信+邮件+电话）', status: 'ENABLED', createTime: ago(680), updateTime: ago(130) },
  { id: 3, name: '非工作时间访问告警', eventType: 'OFFHOUR_ACCESS', condition: 'detectedValue > 5', severity: 'MEDIUM', notifyUsers: 'wanghf', notifyChannels: 'EMAIL', description: '非工作时间敏感表访问超5次邮件告警', status: 'ENABLED', createTime: ago(640), updateTime: ago(96) },
  { id: 4, name: 'IP异常切换告警', eventType: 'IP_ANOMALY', condition: 'deviation > 200%', severity: 'HIGH', notifyUsers: 'zhangjg,wanghf', notifyChannels: 'SMS,EMAIL', description: 'IP切换频率超基线200%时立即告警', status: 'ENABLED', createTime: ago(600), updateTime: ago(72) },
  { id: 5, name: '敏感数据滥用告警', eventType: 'SENSITIVE_ABUSE', condition: 'deviation > 150%', severity: 'HIGH', notifyUsers: 'zhangjg,liminghui', notifyChannels: 'SMS,EMAIL', description: '敏感表访问异常时自动通知安全管理员', status: 'DISABLED', createTime: ago(500), updateTime: ago(48) }
]

// 10. 敏感数据发现任务
const sensitiveDiscoveryTasks = [
  { id: 1, name: '全量扫描任务', dataSource: 'ORACLE_PROD', tablePattern: '*', scanMode: 'FULL', status: 'COMPLETED', progress: 100, totalTables: 605, discoveredTables: 182, sensitiveTypes: 'ID_CARD,PHONE,BANK_CARD,ADDRESS,NAME,EMAIL', createTime: ago(720), updateTime: ago(168) },
  { id: 2, name: '增量扫描-ODS层', dataSource: 'ORACLE_PROD', tablePattern: 'ODS_*', scanMode: 'INCREMENTAL', status: 'COMPLETED', progress: 100, totalTables: 245, discoveredTables: 98, sensitiveTypes: 'ID_CARD,PHONE,NAME,EMAIL', createTime: ago(480), updateTime: ago(96) },
  { id: 3, name: '定向扫描-薪资表', dataSource: 'ORACLE_PROD', tablePattern: '*SALARY*,*PAYROLL*', scanMode: 'TARGETED', status: 'COMPLETED', progress: 100, totalTables: 15, discoveredTables: 12, sensitiveTypes: 'BANK_CARD,SALARY,TAX_ID', createTime: ago(360), updateTime: ago(48) },
  { id: 4, name: '周度增量扫描', dataSource: 'ORACLE_PROD', tablePattern: '*', scanMode: 'INCREMENTAL', status: 'RUNNING', progress: 65, totalTables: 30, discoveredTables: 8, sensitiveTypes: 'ALL', createTime: ago(24), updateTime: ago(1) }
]

// 11. 敏感数据发现结果
const sensitiveDiscoveryResults = [
  { id: 1, taskId: 1, tableName: 'ODS_EMPLOYEE', columnName: 'ID_CARD', sensitiveType: '身份证号', confidence: 0.98, sampleData: '110101****1234', rowCount: 32500, discoverTime: ago(168) },
  { id: 2, taskId: 1, tableName: 'ODS_EMPLOYEE', columnName: 'PHONE', sensitiveType: '手机号', confidence: 0.97, sampleData: '138****5678', rowCount: 32500, discoverTime: ago(168) },
  { id: 3, taskId: 1, tableName: 'ODS_EMPLOYEE', columnName: 'BANK_ACCOUNT', sensitiveType: '银行卡号', confidence: 0.95, sampleData: '6222****0123', rowCount: 32500, discoverTime: ago(168) },
  { id: 4, taskId: 1, tableName: 'ODS_PATIENT', columnName: 'PATIENT_NAME', sensitiveType: '姓名', confidence: 0.99, sampleData: '张*', rowCount: 156000, discoverTime: ago(168) },
  { id: 5, taskId: 1, tableName: 'ODS_PATIENT', columnName: 'ID_CARD_NO', sensitiveType: '身份证号', confidence: 0.98, sampleData: '3201****5678', rowCount: 156000, discoverTime: ago(168) },
  { id: 6, taskId: 3, tableName: 'DWD_SALARY', columnName: 'BANK_CARD', sensitiveType: '银行卡号', confidence: 0.99, sampleData: '6222****8901', rowCount: 8500, discoverTime: ago(48) }
]

// 12. 合规要求
const complianceRequirements = [
  { id: 1, code: 'PIPL-001', name: '个人信息保护', category: 'PIPL', regulation: '《个人信息保护法》第6条', description: '处理个人信息应当具有明确、合理的目的，并应当与处理目的直接相关', status: 'ACTIVE', createTime: ago(8760), updateTime: ago(168) },
  { id: 2, code: 'DSL-001', name: '数据分类分级', category: 'DSL', regulation: '《数据安全法》第21条', description: '国家建立数据分类分级保护制度，根据数据在经济社会发展中的重要程度，以及一旦遭到篡改、破坏、泄露或者非法获取、非法利用，对国家安全、公共利益或者个人、组织合法权益造成的危害程度，对数据实行分类分级保护', status: 'ACTIVE', createTime: ago(8760), updateTime: ago(168) },
  { id: 3, code: 'CSL-001', name: '关键信息基础设施安全', category: 'CSL', regulation: '《网络安全法》第31条', description: '国家对关键信息基础设施在网络安全等级保护制度的基础上，实行重点保护', status: 'ACTIVE', createTime: ago(10000), updateTime: ago(336) },
  { id: 4, code: 'GB-001', name: '数据安全能力成熟度模型', category: 'GB_STANDARD', regulation: 'GB/T 37988-2019', description: 'DSMM数据安全能力成熟度模型，评估组织的数据安全能力水平', status: 'ACTIVE', createTime: ago(12000), updateTime: ago(500) },
  { id: 5, code: 'GB-002', name: '安全分类分级指南', category: 'GB_STANDARD', regulation: 'GB/T 43697-2024', description: '数据安全分类分级规则，指导组织对数据进行分类分级管理', status: 'ACTIVE', createTime: ago(6000), updateTime: ago(300) }
]

// 13. 合规项映射
const complianceItemMappings = [
  { id: 1, requirementId: 1, requirementName: '个人信息保护', tableName: 'ODS_EMPLOYEE', columnName: 'ID_CARD', controlItem: '动态脱敏', controlStatus: 'COMPLIANT', description: '身份证号列已配置动态脱敏规则，满足PIPL要求', createTime: ago(720), updateTime: ago(168) },
  { id: 2, requirementId: 1, requirementName: '个人信息保护', tableName: 'ODS_PATIENT', columnName: 'PATIENT_NAME', controlItem: '脱敏+访问控制', controlStatus: 'COMPLIANT', description: '患者姓名已脱敏并限制访问范围', createTime: ago(700), updateTime: ago(150) },
  { id: 3, requirementId: 2, requirementName: '数据分类分级', tableName: 'DWD_SALARY', columnName: '*', controlItem: '安全定级', controlStatus: 'PENDING', description: '薪资表需完成安全分级标注，目前缺少securityLevel标签', createTime: ago(680), updateTime: ago(130) },
  { id: 4, requirementId: 4, requirementName: '数据安全能力成熟度模型', tableName: '*', columnName: '*', controlItem: '组织建设', controlStatus: 'IN_PROGRESS', description: 'DSMM三级评估进行中，已完成安全策略、组织架构、人员能力的初步评估', createTime: ago(600), updateTime: ago(100) },
  { id: 5, requirementId: 5, requirementName: '安全分类分级指南', tableName: 'ODS_ENGINE_PARAM', columnName: 'PERFORMANCE_DATA', controlItem: '分类标注', controlStatus: 'NON_COMPLIANT', description: '发动机性能参数中含涉密数据，但未标注安全等级', createTime: ago(550), updateTime: ago(80) }
]

// ===== 数据画像数据 =====
const profilingTasks = [
  { id: 1, tableName: 'CUSTOMER_INFO', tableCnName: '客户信息表', status: 'COMPLETED', totalColumns: 12, completedColumns: 12, totalRows: 50000, nullRate: 2.5, qualityScore: 87, startTime: ago(168), endTime: ago(167), createTime: ago(168), createBy: 'admin' },
  { id: 2, tableName: 'EMPLOYEE', tableCnName: '员工表', status: 'COMPLETED', totalColumns: 8, completedColumns: 8, totalRows: 3500, nullRate: 1.8, qualityScore: 92, startTime: ago(72), endTime: ago(71), createTime: ago(72), createBy: 'admin' },
  { id: 3, tableName: 'FINANCIAL_RECORD', tableCnName: '财务记录表', status: 'RUNNING', totalColumns: 10, completedColumns: 6, totalRows: null, nullRate: 5.2, qualityScore: 75, startTime: ago(1), endTime: '', createTime: ago(1), createBy: 'admin' }
]

const profilingColumnResults = [
  { id: 1, taskId: 1, columnName: 'CUSTOMER_ID', dataType: 'NUMBER', totalCount: 50000, distinctCount: 49800, nullCount: 0, nullRate: 0, zeroRate: 0, qualityScore: 98.5, patternMatch: 'NUMBER', patternRate: 1.0, createTime: ago(167),
    valueDistribution: [{ value: '10000001', count: 1, ratio: '<0.01%' }, { value: '10000002', count: 1, ratio: '<0.01%' }, { value: '10000003', count: 1, ratio: '<0.01%' }, { value: '...', count: 49797, ratio: '99.94%' }],
    patterns: ['数字编号(8位)', '唯一标识'],
    outliers: []
  },
  { id: 2, taskId: 1, columnName: 'PHONE_NUMBER', dataType: 'VARCHAR2', totalCount: 50000, distinctCount: 48500, nullCount: 200, nullRate: 0.004, zeroRate: 0, qualityScore: 92.0, patternMatch: 'PHONE', patternRate: 0.95, createTime: ago(167),
    valueDistribution: [{ value: '138****0000~9999', count: 22000, ratio: '44.0%' }, { value: '139****0000~9999', count: 18000, ratio: '36.0%' }, { value: '021-****0000~9999', count: 4000, ratio: '8.0%' }, { value: '010-****0000~9999', count: 3800, ratio: '7.6%' }, { value: '(空值)', count: 200, ratio: '0.4%' }],
    patterns: ['手机号(11位)', '座机号(含区号)'],
    outliers: ['400-000-0000', '00000000000']
  },
  { id: 3, taskId: 1, columnName: 'NAME', dataType: 'VARCHAR2', totalCount: 50000, distinctCount: 46000, nullCount: 50, nullRate: 0.001, zeroRate: 0, qualityScore: 95.0, patternMatch: 'TEXT', patternRate: 1.0, createTime: ago(167),
    valueDistribution: [{ value: '张*,李*,王*等', count: 32000, ratio: '64.0%' }, { value: '陈*,刘*,杨*等', count: 12000, ratio: '24.0%' }, { value: 'Smith,Jones等', count: 4800, ratio: '9.6%' }, { value: '(空值)', count: 50, ratio: '0.1%' }],
    patterns: ['中文姓名(2-4字)', '英文姓名'],
    outliers: ['_UNKNOWN_', '  ']
  },
  { id: 4, taskId: 2, columnName: 'SALARY', dataType: 'NUMBER', totalCount: 3500, distinctCount: 280, nullCount: 15, nullRate: 0.0043, zeroCount: 0, zeroRate: 0, minValue: '5000', maxValue: '85000', avgValue: 25000.5, qualityScore: 88.0, createTime: ago(71),
    valueDistribution: [{ value: '5000-10000', count: 1200, ratio: '34.3%' }, { value: '10000-20000', count: 1050, ratio: '30.0%' }, { value: '20000-40000', count: 700, ratio: '20.0%' }, { value: '40000-60000', count: 350, ratio: '10.0%' }, { value: '60000-85000', count: 185, ratio: '5.3%' }, { value: '(空值)', count: 15, ratio: '0.4%' }],
    patterns: ['数值型(5位整数)'],
    outliers: ['0', '999999']
  }
]

// ===== 根因分析数据 =====
const qualityIssueRcas = [
  { id: 1, issueId: 'Q202608010001', ruleId: 1, tableName: 'CUSTOMER_INFO', issueDesc: 'CUSTOMER_INFO表数据量骤降50%', rootCauses: JSON.stringify([{cause:'上游ETL作业JOB_CUSTOMER_SYNC执行超时',probability:0.85,evidence:'2026-08-01 02:00 作业状态为TIMEOUT'},{cause:'源系统接口异常导致部分数据未传输',probability:0.60,evidence:'API返回503错误'},{cause:'表分区切换逻辑异常',probability:0.25,evidence:'分区P202607数据为空'}]), confidence: 85, analyst: 'admin', status: 'ANALYZED', analyzeTime: ago(48), createTime: ago(48) },
  { id: 2, issueId: 'Q202607300002', ruleId: 3, tableName: 'EMPLOYEE', issueDesc: 'EMPLOYEE表SALARY字段出现异常零值', rootCauses: JSON.stringify([{cause:'数据录入系统批量更新错误',probability:0.92,evidence:'2026-07-30 批量更新SQL日志确认'},{cause:'数据清洗脚本逻辑错误',probability:0.35,evidence:'清洗规则R007最近一次修改时间为7月29日'}]), confidence: 92, analyst: 'admin', status: 'FIXED', analyzeTime: ago(144), createTime: ago(144) }
]

// ===== SPC 控制图数据 =====
const qualitySpcResults = []
for (let i = 30; i >= 1; i--) {
  const failRate = (Math.sin(i * 0.3) * 0.03 + 0.05 + Math.random() * 0.02).toFixed(4)
  qualitySpcResults.push({
    id: 31 - i, ruleId: 1, tableName: 'CUSTOMER_INFO',
    checkDate: new Date(Date.now() - i * 86400000).toISOString().substring(0, 10),
    checkCount: 50000, failCount: Math.round(failRate * 50000),
    failRate: Number(failRate), ucl: 0.12, lcl: 0.01, cl: 0.065,
    sigmaLevel: 2.5, isOutOfControl: failRate > 0.12 ? 'Y' : 'N',
    outOfControlRule: failRate > 0.12 ? 'Rule1-单点超出3σ' : '', createTime: ''
  })
}

// ===== 数据产权数据 =====
const dataPropertyRights = [
  { id: 1, dataObjectType: 'TABLE', dataObjectId: 101, dataObjectName: 'CUSTOMER_INFO', rightType: 'OWNERSHIP', rightHolder: '张建国', holderDept: '飞行数据部', startDate: '2026-01-01', endDate: '', termType: 'PERMANENT', status: 'EFFECTIVE', approveBy: 'admin', approveTime: '2026-01-01 10:00:00', createTime: ago(500), createBy: 'admin' },
  { id: 2, dataObjectType: 'TABLE', dataObjectId: 101, dataObjectName: 'CUSTOMER_INFO', rightType: 'USAGE', rightHolder: '李明辉', holderDept: '数据分析部', startDate: '2026-03-01', endDate: '2026-12-31', termType: 'FIXED_TERM', status: 'EFFECTIVE', approveBy: 'admin', approveTime: '2026-03-01 09:00:00', createTime: ago(300), createBy: 'admin' },
  { id: 3, dataObjectType: 'TABLE', dataObjectId: 201, dataObjectName: 'FINANCIAL_RECORD', rightType: 'OWNERSHIP', rightHolder: '刘志远', holderDept: '财务部', startDate: '2026-01-01', endDate: '', termType: 'PERMANENT', status: 'EFFECTIVE', approveBy: 'admin', approveTime: '2026-01-01 10:30:00', createTime: ago(500), createBy: 'admin' }
]

// ===== 文档管理（非结构化数据治理 V5.4） =====
const sourceDocuments = [
  { id: 1, fileName: '飞行数据管理规范_V2.3.pdf', fileType: 'PDF', fileSize: '2.4MB', filePath: '/documents/standard/flight_data_manage_v2.3.pdf', category: 'STANDARD', description: '飞行数据采集、存储、质量管理的标准规范文档', tags: ['飞行数据', '管理规范', 'V2.3'], creator: '张建国', createTime: '2026-07-15 14:30:00', status: 'PUBLISHED', downloadCount: 128 },
  { id: 2, fileName: '发动机监控系统接口文档.docx', fileType: 'DOCX', fileSize: '1.8MB', filePath: '/documents/tech/engine_monitor_api.docx', category: 'STANDARD', description: '发动机监控系统与数据中心的数据接口定义', tags: ['发动机', '接口文档'], creator: '李明辉', createTime: '2026-07-10 09:15:00', status: 'PUBLISHED', downloadCount: 95 },
  { id: 3, fileName: '适航审定指南_CCAR25.pdf', fileType: 'PDF', fileSize: '5.1MB', filePath: '/documents/airworthiness/airworthiness_ccar25.pdf', category: 'AIRWORTHINESS', description: 'CCAR-25 运输类飞机适航标准审定指南', tags: ['适航', 'CCAR25'], creator: '刘志远', createTime: '2026-06-20 16:00:00', status: 'PUBLISHED', downloadCount: 210 },
  { id: 4, fileName: '数据库ER图设计文档.pdf', fileType: 'PDF', fileSize: '3.2MB', filePath: '/documents/tech/db_er_design.pdf', category: 'STANDARD', description: '航枢平台核心数据库ER图和表结构设计', tags: ['数据库', 'ER图'], creator: 'admin', createTime: '2026-08-01 10:00:00', status: 'PUBLISHED', downloadCount: 56 },
  { id: 5, fileName: '航空数据安全分级标准.pdf', fileType: 'PDF', fileSize: '4.7MB', filePath: '/documents/security/aviation_data_security.pdf', category: 'STANDARD', description: '航空数据安全分级（GB/T 43697）实施指南', tags: ['数据安全', '分级标准'], creator: '张建国', createTime: '2026-05-18 11:20:00', status: 'PUBLISHED', downloadCount: 187 },
  { id: 6, fileName: '飞行数据仓库设计方案_v1.0.docx', fileType: 'DOCX', fileSize: '2.1MB', filePath: '/documents/tech/dw_design_v1.0.docx', category: 'STANDARD', description: '飞行数据仓库分层设计（ODS/DWD/DWS/ADS）', tags: ['数仓', '设计'], creator: '李明辉', createTime: '2026-07-25 08:45:00', status: 'PUBLISHED', downloadCount: 72 },
  { id: 7, fileName: '发动机涡轮叶片图纸.dwg', fileType: 'DWG', fileSize: '12.3MB', filePath: '/documents/engineering/turbine_blade.dwg', category: 'ENGINEERING', description: 'CFM56发动机高压涡轮叶片工程图纸', tags: ['发动机', '图纸'], creator: '王工程师', createTime: '2026-04-12 13:30:00', status: 'PUBLISHED', downloadCount: 340 },
  { id: 8, fileName: 'QAR数据解码规范.pdf', fileType: 'PDF', fileSize: '1.5MB', filePath: '/documents/tech/qar_decode_spec.pdf', category: 'STANDARD', description: '快速存取记录器(QAR)数据解码与参数映射规范', tags: ['QAR', '解码'], creator: '张建国', createTime: '2026-06-30 15:10:00', status: 'DRAFT', downloadCount: 5 },
  { id: 9, fileName: '数据质量巡检报告模板.xlsx', fileType: 'XLSX', fileSize: '0.5MB', filePath: '/documents/tech/quality_check_template.xlsx', category: 'STANDARD', description: '数据质量月度巡检报告标准模板', tags: ['质量', '模板'], creator: 'admin', createTime: '2026-07-05 09:00:00', status: 'PUBLISHED', downloadCount: 44 },
  { id: 10, fileName: '适航指令AD-2026-005分析报告.pdf', fileType: 'PDF', fileSize: '2.8MB', filePath: '/documents/airworthiness/ad_2026005_report.pdf', category: 'AIRWORTHINESS', description: '适航指令 AD-2026-005 对数据系统的影响分析', tags: ['适航指令', '影响分析'], creator: '刘志远', createTime: '2026-07-20 14:00:00', status: 'PUBLISHED', downloadCount: 156 },
  { id: 11, fileName: '数据治理平台运维手册.docx', fileType: 'DOCX', fileSize: '3.5MB', filePath: '/documents/tech/ops_manual.docx', category: 'STANDARD', description: '航枢平台日常运维操作手册和故障排查指南', tags: ['运维', '手册'], creator: 'admin', createTime: '2026-08-03 11:00:00', status: 'DRAFT', downloadCount: 8 },
  { id: 12, fileName: '飞行数据生命周期管理策略.pdf', fileType: 'PDF', fileSize: '2.2MB', filePath: '/documents/tech/data_lifecycle_strategy.pdf', category: 'STANDARD', description: '飞行数据从采集→存储→归档→销毁的全生命周期管理策略', tags: ['生命周期', '管理策略'], creator: '张建国', createTime: '2026-07-28 16:30:00', status: 'PUBLISHED', downloadCount: 63 }
]

const dataPropertyRightLogs = [
  { id: 1, rightId: 2, changeType: 'CREATE', newValue: JSON.stringify({rightHolder:'李明辉',rightType:'USAGE'}), changeReason: '数据分析任务需要访问客户数据', changeBy: 'admin', changeTime: '2026-03-01 09:00:00' }
]

// ===== 数据价值评估数据 =====
const dataValueAssessments = [
  { id: 1, dataObjectType: 'TABLE', dataObjectId: 101, dataObjectName: 'CUSTOMER_INFO', completenessScore: 95.0, accuracyScore: 92.0, timelinessScore: 88.0, consistencyScore: 90.0, usabilityScore: 85.0, businessCoefficient: 1.5, totalValueScore: 85.5, valueLevel: 'A', assessPeriod: '2026-08', assessBy: 'admin', assessTime: '2026-08-01 08:00:00', createTime: ago(96) },
  { id: 2, dataObjectType: 'TABLE', dataObjectId: 201, dataObjectName: 'FINANCIAL_RECORD', completenessScore: 98.0, accuracyScore: 96.0, timelinessScore: 75.0, consistencyScore: 93.0, usabilityScore: 70.0, businessCoefficient: 1.8, totalValueScore: 82.0, valueLevel: 'A', assessPeriod: '2026-08', assessBy: 'admin', assessTime: '2026-08-01 08:05:00', createTime: ago(96) },
  { id: 3, dataObjectType: 'TABLE', dataObjectId: 301, dataObjectName: 'EMPLOYEE', completenessScore: 90.0, accuracyScore: 88.0, timelinessScore: 92.0, consistencyScore: 85.0, usabilityScore: 78.0, businessCoefficient: 0.8, totalValueScore: 68.0, valueLevel: 'B', assessPeriod: '2026-08', assessBy: 'admin', assessTime: '2026-08-01 08:10:00', createTime: ago(96) },
  { id: 4, dataObjectType: 'TABLE', dataObjectId: 401, dataObjectName: 'DEPARTMENT', completenessScore: 100.0, accuracyScore: 98.0, timelinessScore: 70.0, consistencyScore: 95.0, usabilityScore: 60.0, businessCoefficient: 0.5, totalValueScore: 42.0, valueLevel: 'D', assessPeriod: '2026-08', assessBy: 'admin', assessTime: '2026-08-01 08:15:00', createTime: ago(96) }
]

// ===== 数据源配置 =====
const dataSourceConfigs = [
  { id: 1, sourceName: '生产Oracle数据库', sourceType: 'ORACLE', host: '192.168.1.100', port: 1521, dbName: 'ORCLPDB1', username: 'data_governance', maxPoolSize: 10, status: 'ACTIVE', lastTestTime: ago(24), lastTestResult: 'SUCCESS', description: '核心生产环境Oracle数据库', createTime: ago(1000), createBy: 'admin' },
  { id: 2, sourceName: 'MySQL分析库', sourceType: 'MYSQL', host: '192.168.1.200', port: 3306, dbName: 'analytics_db', username: 'analyst', maxPoolSize: 5, status: 'ACTIVE', lastTestTime: ago(48), lastTestResult: 'SUCCESS', description: 'MySQL数据分析库', createTime: ago(800), createBy: 'admin' },
  { id: 3, sourceName: '外部数据API', sourceType: 'REST_API', host: 'https://api.external-data.com', port: null, dbName: '', username: 'hangshu_api', maxPoolSize: 3, status: 'INACTIVE', lastTestTime: ago(168), lastTestResult: 'FAILED', description: '外部气象数据API接口', createTime: ago(600), createBy: 'admin' }
]

// ===== ETL管道 =====
const etlPipelines = [
  { id: 1, pipelineName: '每日客户数据同步', pipelineType: 'BATCH', cronExpression: '0 2 * * *', retryTimes: 3, timeoutSeconds: 3600, status: 'ACTIVE', lastRunTime: ago(22), lastRunStatus: 'SUCCESS', description: '每日凌晨2点同步Oracle客户数据到MySQL分析库', createTime: ago(500), createBy: 'admin' },
  { id: 2, pipelineName: '实时异常检测数据流', pipelineType: 'STREAMING', cronExpression: '', retryTimes: 0, timeoutSeconds: 0, status: 'DRAFT', lastRunTime: '', lastRunStatus: '', description: '实时消费审计日志进行异常行为检测（开发中）', createTime: ago(100), createBy: 'admin' }
]

// ===== ETL执行日志 =====
const etlExecutionLogs = [
  { id: 1, pipelineId: 1, executionId: 'EXEC-20260805-001', triggerType: 'SCHEDULED', startTime: ago(22), endTime: ago(21), durationMs: 450000, status: 'SUCCESS', recordsRead: 50000, recordsWritten: 49800, recordsFailed: 200, createTime: ago(21) },
  { id: 2, pipelineId: 1, executionId: 'EXEC-20260804-002', triggerType: 'SCHEDULED', startTime: ago(46), endTime: ago(45), durationMs: 520000, status: 'SUCCESS', recordsRead: 50000, recordsWritten: 49600, recordsFailed: 400, createTime: ago(45) },
  { id: 3, pipelineId: 1, executionId: 'EXEC-20260803-003', triggerType: 'SCHEDULED', startTime: ago(70), endTime: ago(69), durationMs: 480000, status: 'TIMEOUT', recordsRead: 30000, recordsWritten: 25000, recordsFailed: 5000, errorMsg: '连接超时：源端数据库响应超过600秒', createTime: ago(69) }
]

// ============================================================
// V3.9.11: source* 别名（向后兼容迁移 批次2+3）
// ============================================================
const sourceStandardDashboardSummary = standardDashboardSummary
const sourceStandardTypeData = standardTypeData
const sourceStandardSeverityData = standardSeverityData
const sourceStandardTrendData = standardTrendData
const sourceStandardActivities = standardActivities
const sourceStandardBindings = standardBindings
const sourceStandardImportPreview = standardImportPreview
const sourceStandardImportResult = standardImportResult
const sourceSchedules = schedules
const sourceGovernanceWeights = weightConfigs
const sourceGlobalConfigs = globalConfigs
const sourceAdminEntries = adminEntries
const sourceBizEntries = bizEntries
const sourceSmartQueryHistory = smartQueryHistory
const sourceQueryHistory = queryHistory
const sourceApiManagementList = apiManagementList
const sourceApiManagementStats = apiManagementStats
const sourceApiMarket = apiMarket
const sourceMessages = messages
const sourceChangeNotifications = changeNotifications
const sourceServiceMonitor = serviceMonitor
const sourceUsageStats = usageStats
const sourceSchemaTableTree = schemaTableTree
const sourceSchemaTablespaces = schemaTablespaces
const sourceSchemaColumnsData = schemaColumnsData
const sourceSchemaDefaultColumns = schemaDefaultColumns
const sourceSchemaRelationList = schemaRelationList
const sourceDashboardOverview = dashboardOverview
const sourceDashboardStatCards = dashboardStatCards
const sourceDashboardChangeTrend = dashboardChangeTrend
const sourceDashboardIssueDistribution = dashboardIssueDistribution
const sourceDashboardActivities = dashboardActivities
const sourceQualityStats = qualityStats
const sourceQualityLastCheck = qualityLastCheck
const sourceQualityByType = qualityByType
const sourceQualityBySeverity = qualityBySeverity
const sourceQualityByRule = qualityByRule
const sourceQualityTrend = qualityTrend
const sourceQualityCheckTasks = qualityCheckTasks
const sourceIssues = issues
const sourceSamplingLogs = samplingLogs
const sourceFavorites = favorites
const sourceAssetLifecycleData = assetLifecycleData
const sourceLineageNodes = lineageNodes
const sourceLineageLinks = lineageLinks
const sourceLineageCategories = lineageCategories
const sourceFieldLineageList = fieldLineageList
const sourceInspectionReports = inspectionReports
const sourceInspectionReportDetail = inspectionReportDetail
const sourceRelationConfigTablespaces = relationConfigTablespaces
const sourceSamplingRules = samplingRules
const sourceChangeMonitorRules = changeMonitorRules
const sourceAbandonedTables = abandonedTables
const sourceTermReviews = termReviews
const sourceApiKeys = apiKeys
const sourceApiDetail = apiDetail
const sourceWorkspaceChanges = workspaceChanges
const sourceIndexRecommendations = indexRecommendations
const sourceAiTableHistory = aiTableHistory
const sourceMyPermissions = myPermissions
const sourcePermRequests = permRequests
const sourceAuditReport = auditReport
const sourceTableGrowthHighList = tableGrowthHighList
const sourceTableGrowthLatest = tableGrowthLatest
const sourceTableGrowthTrend = tableGrowthTrend
const sourceQuickEntryFavorites = quickEntryFavorites
const sourceQuickEntryPopular = quickEntryPopular
const sourceProfilingTasks = profilingTasks
const sourceProfilingColumnResults = profilingColumnResults
const sourceQualityIssueRcas = qualityIssueRcas
const sourceQualitySpcResults = qualitySpcResults
const sourceDataPropertyRights = dataPropertyRights
const sourceDataPropertyRightLogs = dataPropertyRightLogs
const sourceEtlPipelines = etlPipelines
const sourceEtlExecutionLogs = etlExecutionLogs
const sourceDataSourceConfigs = dataSourceConfigs

// ============================================================
// V3.9.11: source* 别名（向后兼容迁移 — 数据安全+治理）
// ============================================================
const sourceMaskPolicies = maskPolicies
const sourceRiskStats = riskStats
const sourceRiskList = riskList
const sourceAuditLogs = auditLogs
const sourceAuditStats = auditStats
const sourceClassificationLogs = classificationLogs
const sourceClassificationAuditLogs = classificationAuditLogs
const sourceClassificationScanTasks = classificationScanTasks
const sourceClassificationScanResults = classificationScanResults
const sourceSecurityClassificationRules = classificationRules
const sourceAlertRuleConfigs = alertRules
const sourceGovernanceScore = governanceScore
const sourceDiagnoseResult = diagnoseResult
const sourceGovernanceCalendar = governanceCalendar
const sourceDataValueAssessments = dataValueAssessments
const sourceDynamicMaskRules = dynamicMaskRules
const sourceDynamicMaskLogs = dynamicMaskLogs
const sourceRowAccessPolicies = rowAccessPolicies
const sourceColumnAccessPolicies = columnAccessPolicies
const sourceDataWatermarks = dataWatermarks
const sourceWatermarkTraceLogs = watermarkTraceLogs
const sourceBehaviorBaselines = behaviorBaselines
const sourceAnomalyEvents = anomalyEvents
const sourceAnomalyAlertRules = anomalyAlertRules
const sourceSensitiveDiscoveryTasks = sensitiveDiscoveryTasks
const sourceSensitiveDiscoveryResults = sensitiveDiscoveryResults
const sourceComplianceRequirements = complianceRequirements
const sourceComplianceItemMappings = complianceItemMappings
const sourceDocumentsLocal = sourceDocuments

// ============================================================
// 统一导出
// ============================================================
export {
  // ===== 源头数据层（Source of Truth） =====
  sourceRelations,
  sourceRelationsAuditLog,
  sourceQualityIssues,
  sourceSchemaIssues,
  sourceClassificationResults,
  sourceApiDefinitions,
  sourceChangeLogs,
  sourcePermissions,
  sourceTables,
  sourceColumns,
  sourceCheckRules,
  sourceClassificationGrades,
  sourceClassificationRules,
  sourceStandardCatalogs,
  sourceStandardItems,
  sourceAlertRules,
  sourceBusinessDomains,
  sourceSubscriptions,
  sourceNotifications,
  sourceQualityAlerts,
  sourceBusinessObjects,
  sourceBusinessObjectTables,
  sourceBusinessObjectApis,
  sourceAssetTags,
  sourceAssetTagRelations,
  sourceAssetOwnerships,
  sourceAssetApprovals,
  sourceAssetInventorySnapshots,
  sourceAssetLifecycleEvents,
  sourceMaskPolicies,
  sourceRiskStats,
  sourceRiskList,
  sourceAuditLogs,
  sourceAuditStats,
  sourceClassificationLogs,
  sourceClassificationAuditLogs,
  sourceClassificationScanTasks,
  sourceClassificationScanResults,
  sourceSecurityClassificationRules,
  sourceAlertRuleConfigs,
  sourceGovernanceScore,
  sourceDiagnoseResult,
  sourceGovernanceCalendar,
  sourceDataValueAssessments,
  sourceDynamicMaskRules,
  sourceDynamicMaskLogs,
  sourceRowAccessPolicies,
  sourceColumnAccessPolicies,
  sourceDataWatermarks,
  sourceWatermarkTraceLogs,
  sourceBehaviorBaselines,
  sourceAnomalyEvents,
  sourceAnomalyAlertRules,
  sourceSensitiveDiscoveryTasks,
  sourceSensitiveDiscoveryResults,
  sourceComplianceRequirements,
  sourceComplianceItemMappings,

  // ===== V3.9.11: source* 别名（批次2+3） =====
  sourceStandardDashboardSummary,
  sourceStandardTypeData,
  sourceStandardSeverityData,
  sourceStandardTrendData,
  sourceStandardActivities,
  sourceStandardBindings,
  sourceStandardImportPreview,
  sourceStandardImportResult,
  sourceSchedules,
  sourceGovernanceWeights,
  sourceGlobalConfigs,
  sourceAdminEntries,
  sourceBizEntries,
  sourceSmartQueryHistory,
  sourceQueryHistory,
  sourceApiManagementList,
  sourceApiManagementStats,
  sourceApiMarket,
  sourceMessages,
  sourceChangeNotifications,
  sourceServiceMonitor,
  sourceUsageStats,
  sourceSchemaTableTree,
  sourceSchemaTablespaces,
  sourceSchemaColumnsData,
  sourceSchemaDefaultColumns,
  sourceSchemaRelationList,
  sourceDashboardOverview,
  sourceDashboardStatCards,
  sourceDashboardChangeTrend,
  sourceDashboardIssueDistribution,
  sourceDashboardActivities,
  sourceQualityStats,
  sourceQualityLastCheck,
  sourceQualityByType,
  sourceQualityBySeverity,
  sourceQualityByRule,
  sourceQualityTrend,
  sourceQualityCheckTasks,
  sourceIssues,
  sourceSamplingLogs,
  sourceFavorites,
  sourceAssetLifecycleData,
  sourceLineageNodes,
  sourceLineageLinks,
  sourceLineageCategories,
  sourceFieldLineageList,
  sourceInspectionReports,
  sourceInspectionReportDetail,
  sourceRelationConfigTablespaces,
  sourceSamplingRules,
  sourceChangeMonitorRules,
  sourceAbandonedTables,
  sourceTermReviews,
  sourceApiKeys,
  sourceApiDetail,
  sourceWorkspaceChanges,
  sourceIndexRecommendations,
  sourceAiTableHistory,
  sourceMyPermissions,
  sourcePermRequests,
  sourceAuditReport,
  sourceTableGrowthHighList,
  sourceTableGrowthLatest,
  sourceTableGrowthTrend,
  sourceQuickEntryFavorites,
  sourceQuickEntryPopular,
  sourceProfilingTasks,
  sourceProfilingColumnResults,
  sourceQualityIssueRcas,
  sourceQualitySpcResults,
  sourceDataPropertyRights,
  sourceDataPropertyRightLogs,
  sourceEtlPipelines,
  sourceEtlExecutionLogs,
  sourceDataSourceConfigs,

  // ===== 视图派生层（Derived from Source） =====
  derivedRelationConfigList,
  derivedReviewPendingList,
  derivedReviewHistoryList,
  derivedRelationDiscoveryResult,
  derivedIssues,
  derivedFixedIssues,
  derivedQualityDashboardStats,
  derivedPendingScanResults,
  derivedConfirmedScanResults,
  derivedApiManagementList,
  derivedApiMarketList,
  derivedApiManagementStats,
  derivedChangeNotifications,
  derivedStructureChanges,
  derivedMyPermissions,
  derivedMyPermissionsStats,
  derivedApprovedTables,
  derivedPendingTables,
  derivedColumnsByTable,
  derivedTableColumnsMap,
  derivedEnabledCheckRules,
  derivedPublishedStandardItems,
  derivedEnabledAlertRules,
  derivedActiveSubscriptions,
  derivedUnreadNotifications,
  derivedChangeNotificationsList,
  derivedQualityAlertsList,
  derivedUnreadCount,
  derivedBusinessObjectList,
  derivedBusinessObjectCatalog,
  derivedAssetInventoryList,
  derivedAssetInventoryStats,
  derivedOwnershipList,
  derivedApprovalTodoList,
  derivedApprovalAllList,
  derivedApprovalStats,
  derivedAssetTagsByType,
  derivedAssetCatalogList,
  derivedAssetCatalogStats,
  derivedAssetSearchIndex,

  // ===== 现有数据（向后兼容） =====
  businessDomains,
  defaultColumns,
  previewData,
  qualityStats,
  qualityLastCheck,
  qualityByType,
  qualityBySeverity,
  qualityByRule,
  qualityTrend,
  qualityCheckTasks,
  checkRules,
  qualityAlerts,
  issues,
  samplingLogs,
  riskStats,
  riskList,
  auditLogs,
  auditStats,
  classificationLogs,
  maskPolicies,
  standardDashboardSummary,
  standardTypeData,
  standardSeverityData,
  standardTrendData,
  standardActivities,
  standardBindings,
  sourceBusinessMeta,
  warehouseLineageList,
  modelDesignList,
  sourceAssetCategories,
  sourceQualityRules,
  governanceScore,
  diagnoseResult,
  dashboardOverview,
  dashboardStatCards,
  dashboardChangeTrend,
  dashboardIssueDistribution,
  dashboardActivities,
  apiMarket,
  smartQueryHistory,
  queryHistory,
  changeNotifications,
  messages,
  serviceMonitor,
  usageStats,
  favorites,
  assetCatalogStats,
  assetLifecycleData,
  lineageNodes,
  lineageLinks,
  lineageCategories,
  profileMetrics,
  inspectionReports,
  inspectionReportDetail,
  governanceCalendar,
  classificationAuditLogs,
  classificationScanTasks,
  classificationScanResults,
  classificationRules,
  alertRules,
  schedules,
  weightConfigs,
  globalConfigs,
  adminEntries,
  bizEntries,
  apiManagementList,
  apiManagementStats,
  auditReport,
  tableGrowthHighList,
  tableGrowthLatest,
  tableGrowthTrend,
  fieldLineageList,
  impactAnalysisResult,
  quickEntryFavorites,
  quickEntryPopular,
  subscriptions,
  permRequests,
  abandonedTables,
  termReviews,
  apiKeys,
  apiDetail,
  workspaceChanges,
  standardImportPreview,
  standardImportResult,
  schemaTableTree,
  schemaTablespaces,
  schemaColumnsData,
  schemaDefaultColumns,
  schemaRelationList,
  relationConfigList,
  relationConfigTablespaces,
  relationDiscoveryResult,
  reviewPendingList,
  reviewHistoryList,
  relationOperationLogs,
  samplingRules,
  changeMonitorRules,
  indexRecommendations,
  aiTableHistory,
  myPermissions,

  // ===== V5.4 数据安全增强 =====
  dynamicMaskRules,
  dynamicMaskLogs,
  rowAccessPolicies,
  columnAccessPolicies,
  dataWatermarks,
  watermarkTraceLogs,
  behaviorBaselines,
  anomalyEvents,
  anomalyAlertRules,
  sensitiveDiscoveryTasks,
  sensitiveDiscoveryResults,
  complianceRequirements,
  complianceItemMappings,
  sourceDocuments,

  // ===== V5.4 质量+资产+ETL =====
  profilingTasks,
  profilingColumnResults,
  qualityIssueRcas,
  qualitySpcResults,
  dataPropertyRights,
  dataPropertyRightLogs,
  dataValueAssessments,
  dataSourceConfigs,
  etlPipelines,
  etlExecutionLogs,

  // ===== V5.4 文档管理（PAGE_LOADERS 兼容名） =====
  sourceDocuments as documents
}
