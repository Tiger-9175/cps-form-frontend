/**
 * 统一字段锚点注册表（mock 数据）
 *
 * 核心职责：作为物理字段身份的唯一事实来源（Single Source of Truth）。
 * 术语字段映射、数据元字段映射、参考数据值域、下游治理规则均通过 anchorKey 引用本注册表，
 * 避免在各模块重复维护字段元数据。
 *
 * 约定：anchorKey = `${tableName}.${columnName}`（见 src/utils/fieldAnchor.js）
 *
 * 说明：tablespace 仅在有权威来源时填写（当前来自 DataElementMapping mock），
 *       其余字段暂留空，随元数据采集逐步补齐。
 */

import { buildAnchorKey } from '../utils/fieldAnchor'

/**
 * 字段锚点清单（扁平）
 * 字段说明：
 *   - anchorKey  逻辑唯一键
 *   - tableName  表名
 *   - tablespace 表空间（未知为空字符串）
 *   - columnName 字段名（统一命名）
 *   - dataType   字段类型（统一命名）
 *   - dataLength 字段长度（number / '18,2' / null）
 *   - comment    字段语义说明
 */
export const fieldAnchorList = [
  // ===== CORE_DATA 客户信息（来自数据元映射） =====
  { anchorKey: 'CUSTOMER_INFO.customer_name', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', columnName: 'customer_name', dataType: 'VARCHAR2', dataLength: 32, comment: '人员姓名' },
  { anchorKey: 'CUSTOMER_INFO.id_card', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', columnName: 'id_card', dataType: 'VARCHAR2', dataLength: 18, comment: '身份证号' },
  { anchorKey: 'CUSTOMER_INFO.mobile', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', columnName: 'mobile', dataType: 'VARCHAR2', dataLength: 11, comment: '手机号码' },
  { anchorKey: 'CUSTOMER_INFO.birth_date', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', columnName: 'birth_date', dataType: 'DATE', dataLength: null, comment: '出生日期' },
  { anchorKey: 'CUSTOMER_INFO.email', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', columnName: 'email', dataType: 'VARCHAR2', dataLength: 128, comment: '电子邮箱' },
  { anchorKey: 'CUSTOMER_INFO.gender', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', columnName: 'gender', dataType: 'CHAR', dataLength: 1, comment: '性别（值域 GENDER）' },
  { anchorKey: 'CUSTOMER_INFO.id_type', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', columnName: 'id_type', dataType: 'CHAR', dataLength: 2, comment: '证件类型（值域 ID_TYPE）' },
  // ===== 客户信息（来自术语映射） =====
  { anchorKey: 'CUSTOMER_INFO.cust_code', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', columnName: 'cust_code', dataType: 'VARCHAR2', dataLength: 20, comment: '客户编号' },
  { anchorKey: 'CUSTOMER_INFO.cust_name', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', columnName: 'cust_name', dataType: 'VARCHAR2', dataLength: 100, comment: '客户姓名' },
  { anchorKey: 'CUSTOMER_INFO.data_level', tableName: 'CUSTOMER_INFO', tablespace: 'CORE_DATA', columnName: 'data_level', dataType: 'VARCHAR2', dataLength: 10, comment: '数据安全等级' },

  // ===== HR_DATA 员工 =====
  { anchorKey: 'EMPLOYEE.emp_name', tableName: 'EMPLOYEE', tablespace: 'HR_DATA', columnName: 'emp_name', dataType: 'VARCHAR2', dataLength: 64, comment: '人员姓名' },
  { anchorKey: 'EMPLOYEE.emp_code', tableName: 'EMPLOYEE', tablespace: 'HR_DATA', columnName: 'emp_code', dataType: 'VARCHAR2', dataLength: 12, comment: '员工编号' },
  { anchorKey: 'EMPLOYEE.bank_account', tableName: 'EMPLOYEE', tablespace: 'HR_DATA', columnName: 'bank_account', dataType: 'VARCHAR2', dataLength: 19, comment: '银行卡号' },
  { anchorKey: 'EMPLOYEE.data_sensitivity', tableName: 'EMPLOYEE', tablespace: 'HR_DATA', columnName: 'data_sensitivity', dataType: 'VARCHAR2', dataLength: 10, comment: '数据安全等级' },
  { anchorKey: 'ATTENDANCE.staff_id', tableName: 'ATTENDANCE', tablespace: 'HR_DATA', columnName: 'staff_id', dataType: 'VARCHAR2', dataLength: 12, comment: '员工编号' },
  { anchorKey: 'PAYROLL.employee_ref', tableName: 'PAYROLL', tablespace: 'HR_DATA', columnName: 'employee_ref', dataType: 'VARCHAR2', dataLength: 12, comment: '员工编号' },

  // ===== AUTH_DATA 账户 =====
  { anchorKey: 'USER_ACCOUNT.phone', tableName: 'USER_ACCOUNT', tablespace: 'AUTH_DATA', columnName: 'phone', dataType: 'VARCHAR2', dataLength: 20, comment: '手机号码' },

  // ===== FINANCE_DATA 交易 =====
  { anchorKey: 'TRANSACTION_RECORD.txn_amount', tableName: 'TRANSACTION_RECORD', tablespace: 'FINANCE_DATA', columnName: 'txn_amount', dataType: 'NUMBER', dataLength: '18,2', comment: '交易金额' },
  { anchorKey: 'TRANSACTION_RECORD.security_level', tableName: 'TRANSACTION_RECORD', tablespace: 'FINANCE_DATA', columnName: 'security_level', dataType: 'VARCHAR2', dataLength: 10, comment: '数据安全等级' },

  // ===== 订单（术语映射，表空间待补齐） =====
  { anchorKey: 'ORDER_MAIN.customer_id', tableName: 'ORDER_MAIN', tablespace: '', columnName: 'customer_id', dataType: 'VARCHAR2', dataLength: 20, comment: '客户编号' },
  { anchorKey: 'ORDER_MAIN.contact_name', tableName: 'ORDER_MAIN', tablespace: '', columnName: 'contact_name', dataType: 'VARCHAR2', dataLength: 50, comment: '客户姓名' },
  { anchorKey: 'ORDER_MAIN.order_no', tableName: 'ORDER_MAIN', tablespace: '', columnName: 'order_no', dataType: 'VARCHAR2', dataLength: 32, comment: '订单编号' },
  { anchorKey: 'ORDER_MAIN.total_amount', tableName: 'ORDER_MAIN', tablespace: '', columnName: 'total_amount', dataType: 'NUMBER', dataLength: '18,2', comment: '订单金额' },
  { anchorKey: 'ORDER_LINE.order_no', tableName: 'ORDER_LINE', tablespace: '', columnName: 'order_no', dataType: 'VARCHAR2', dataLength: 32, comment: '订单编号' },
  { anchorKey: 'INVOICE_DETAIL.order_ref', tableName: 'INVOICE_DETAIL', tablespace: '', columnName: 'order_ref', dataType: 'VARCHAR2', dataLength: 32, comment: '订单编号' },
  { anchorKey: 'INVOICE_DETAIL.invoice_amount', tableName: 'INVOICE_DETAIL', tablespace: '', columnName: 'invoice_amount', dataType: 'NUMBER', dataLength: '18,2', comment: '发票金额' },
  { anchorKey: 'PAYMENT_LOG.order_id', tableName: 'PAYMENT_LOG', tablespace: '', columnName: 'order_id', dataType: 'VARCHAR2', dataLength: 32, comment: '订单编号' },

  // ===== 合同 / 线索 / 供应商（术语映射，表空间待补齐） =====
  { anchorKey: 'CONTRACT_DETAIL.party_id', tableName: 'CONTRACT_DETAIL', tablespace: '', columnName: 'party_id', dataType: 'VARCHAR2', dataLength: 20, comment: '客户编号' },
  { anchorKey: 'CONTRACT_DETAIL.party_name', tableName: 'CONTRACT_DETAIL', tablespace: '', columnName: 'party_name', dataType: 'VARCHAR2', dataLength: 200, comment: '客户姓名' },
  { anchorKey: 'CRM_LEAD.client_ref', tableName: 'CRM_LEAD', tablespace: '', columnName: 'client_ref', dataType: 'VARCHAR2', dataLength: 32, comment: '客户编号' },
  { anchorKey: 'SUPPLIER_INFO.account_no', tableName: 'SUPPLIER_INFO', tablespace: '', columnName: 'account_no', dataType: 'VARCHAR2', dataLength: 20, comment: '银行卡号' },

  // ===== 航空业务域物理字段（Phase 5：与元数据 schemaColumnsData 对齐，锚点登记） =====
  // FLIGHT_RECORD（FLIGHT_DATA 飞行记录）
  { anchorKey: 'FLIGHT_RECORD.RECORD_ID', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'RECORD_ID', dataType: 'VARCHAR2', dataLength: 36, comment: '记录ID(主键)' },
  { anchorKey: 'FLIGHT_RECORD.FLIGHT_NO', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'FLIGHT_NO', dataType: 'VARCHAR2', dataLength: 20, comment: '飞行架次号' },
  { anchorKey: 'FLIGHT_RECORD.AIRCRAFT_NO', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'AIRCRAFT_NO', dataType: 'VARCHAR2', dataLength: 10, comment: '机号' },
  { anchorKey: 'FLIGHT_RECORD.TAKEOFF_TIME', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'TAKEOFF_TIME', dataType: 'TIMESTAMP', dataLength: null, comment: '起飞时间' },
  { anchorKey: 'FLIGHT_RECORD.LANDING_TIME', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'LANDING_TIME', dataType: 'TIMESTAMP', dataLength: null, comment: '着陆时间' },
  { anchorKey: 'FLIGHT_RECORD.FLIGHT_DURATION', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'FLIGHT_DURATION', dataType: 'NUMBER', dataLength: 10, comment: '飞行时长(小时)' },
  { anchorKey: 'FLIGHT_RECORD.MAX_ALTITUDE', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'MAX_ALTITUDE', dataType: 'NUMBER', dataLength: 10, comment: '最大高度(米)' },
  { anchorKey: 'FLIGHT_RECORD.PILOT_NAME', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'PILOT_NAME', dataType: 'VARCHAR2', dataLength: 20, comment: '飞行员姓名', elementId: 'DE001', termId: 'T001' },
  { anchorKey: 'FLIGHT_RECORD.FLIGHT_PURPOSE', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'FLIGHT_PURPOSE', dataType: 'VARCHAR2', dataLength: 50, comment: '飞行目的' },
  { anchorKey: 'FLIGHT_RECORD.WEATHER_COND', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'WEATHER_COND', dataType: 'VARCHAR2', dataLength: 20, comment: '气象条件' },
  { anchorKey: 'FLIGHT_RECORD.CREATE_TIME', tableName: 'FLIGHT_RECORD', tablespace: 'FLIGHT_DATA', columnName: 'CREATE_TIME', dataType: 'TIMESTAMP', dataLength: null, comment: '创建时间' },
  // FLIGHT_ROUTE（FLIGHT_DATA 航线）
  { anchorKey: 'FLIGHT_ROUTE.ROUTE_ID', tableName: 'FLIGHT_ROUTE', tablespace: 'FLIGHT_DATA', columnName: 'ROUTE_ID', dataType: 'VARCHAR2', dataLength: 36, comment: '航线ID(主键)' },
  { anchorKey: 'FLIGHT_ROUTE.ROUTE_NAME', tableName: 'FLIGHT_ROUTE', tablespace: 'FLIGHT_DATA', columnName: 'ROUTE_NAME', dataType: 'VARCHAR2', dataLength: 50, comment: '航线名称' },
  { anchorKey: 'FLIGHT_ROUTE.FLIGHT_NO', tableName: 'FLIGHT_ROUTE', tablespace: 'FLIGHT_DATA', columnName: 'FLIGHT_NO', dataType: 'VARCHAR2', dataLength: 20, comment: '关联飞行架次' },
  { anchorKey: 'FLIGHT_ROUTE.WAYPOINT_LAT', tableName: 'FLIGHT_ROUTE', tablespace: 'FLIGHT_DATA', columnName: 'WAYPOINT_LAT', dataType: 'NUMBER', dataLength: 10, comment: '航点纬度' },
  { anchorKey: 'FLIGHT_ROUTE.WAYPOINT_LNG', tableName: 'FLIGHT_ROUTE', tablespace: 'FLIGHT_DATA', columnName: 'WAYPOINT_LNG', dataType: 'NUMBER', dataLength: 10, comment: '航点经度' },
  // ENGINE_TELEMETRY（ENGINE_DATA 发动机遥测）
  { anchorKey: 'ENGINE_TELEMETRY.TELEMETRY_ID', tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', columnName: 'TELEMETRY_ID', dataType: 'VARCHAR2', dataLength: 36, comment: '遥测ID(主键)' },
  { anchorKey: 'ENGINE_TELEMETRY.ENGINE_SN', tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', columnName: 'ENGINE_SN', dataType: 'VARCHAR2', dataLength: 20, comment: '发动机序列号' },
  { anchorKey: 'ENGINE_TELEMETRY.READ_TIME', tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', columnName: 'READ_TIME', dataType: 'TIMESTAMP', dataLength: null, comment: '读数时间' },
  { anchorKey: 'ENGINE_TELEMETRY.THRUST', tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', columnName: 'THRUST', dataType: 'NUMBER', dataLength: 8, comment: '推力(kN)' },
  { anchorKey: 'ENGINE_TELEMETRY.TEMPERATURE', tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', columnName: 'TEMPERATURE', dataType: 'NUMBER', dataLength: 6, comment: '涡轮温度(℃)' },
  { anchorKey: 'ENGINE_TELEMETRY.VIBRATION', tableName: 'ENGINE_TELEMETRY', tablespace: 'ENGINE_DATA', columnName: 'VIBRATION', dataType: 'NUMBER', dataLength: 5, comment: '振动值' },
  // ENGINE_OVERHAUL（ENGINE_DATA 发动机大修）
  { anchorKey: 'ENGINE_OVERHAUL.OVERHAUL_ID', tableName: 'ENGINE_OVERHAUL', tablespace: 'ENGINE_DATA', columnName: 'OVERHAUL_ID', dataType: 'VARCHAR2', dataLength: 36, comment: '大修ID(主键)' },
  { anchorKey: 'ENGINE_OVERHAUL.TELEMETRY_ID', tableName: 'ENGINE_OVERHAUL', tablespace: 'ENGINE_DATA', columnName: 'TELEMETRY_ID', dataType: 'VARCHAR2', dataLength: 36, comment: '关联遥测记录' },
  { anchorKey: 'ENGINE_OVERHAUL.OVERHAUL_DATE', tableName: 'ENGINE_OVERHAUL', tablespace: 'ENGINE_DATA', columnName: 'OVERHAUL_DATE', dataType: 'TIMESTAMP', dataLength: null, comment: '大修日期' },
  { anchorKey: 'ENGINE_OVERHAUL.OVERHAUL_TYPE', tableName: 'ENGINE_OVERHAUL', tablespace: 'ENGINE_DATA', columnName: 'OVERHAUL_TYPE', dataType: 'VARCHAR2', dataLength: 20, comment: '大修类型' },
  { anchorKey: 'ENGINE_OVERHAUL.SHOP_NAME', tableName: 'ENGINE_OVERHAUL', tablespace: 'ENGINE_DATA', columnName: 'SHOP_NAME', dataType: 'VARCHAR2', dataLength: 50, comment: '修理厂' },
  { anchorKey: 'ENGINE_OVERHAUL.COST', tableName: 'ENGINE_OVERHAUL', tablespace: 'ENGINE_DATA', columnName: 'COST', dataType: 'NUMBER', dataLength: 12, comment: '维修费用' },
  // MAINTENANCE_LOG（MAINT_DATA 维修日志）
  { anchorKey: 'MAINTENANCE_LOG.LOG_ID', tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA', columnName: 'LOG_ID', dataType: 'VARCHAR2', dataLength: 36, comment: '日志ID(主键)' },
  { anchorKey: 'MAINTENANCE_LOG.ENGINE_SN', tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA', columnName: 'ENGINE_SN', dataType: 'VARCHAR2', dataLength: 20, comment: '发动机序列号' },
  { anchorKey: 'MAINTENANCE_LOG.FAULT_DESC', tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA', columnName: 'FAULT_DESC', dataType: 'VARCHAR2', dataLength: 500, comment: '故障描述' },
  { anchorKey: 'MAINTENANCE_LOG.REPAIR_ACTION', tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA', columnName: 'REPAIR_ACTION', dataType: 'VARCHAR2', dataLength: 1000, comment: '维修措施' },
  { anchorKey: 'MAINTENANCE_LOG.PART_NO', tableName: 'MAINTENANCE_LOG', tablespace: 'MAINT_DATA', columnName: 'PART_NO', dataType: 'VARCHAR2', dataLength: 30, comment: '更换件号' },
  // COST_CENTER（FINANCE_DATA 成本中心）
  { anchorKey: 'COST_CENTER.COST_ID', tableName: 'COST_CENTER', tablespace: 'FINANCE_DATA', columnName: 'COST_ID', dataType: 'VARCHAR2', dataLength: 36, comment: '成本ID(主键)' },
  { anchorKey: 'COST_CENTER.LOG_ID', tableName: 'COST_CENTER', tablespace: 'FINANCE_DATA', columnName: 'LOG_ID', dataType: 'VARCHAR2', dataLength: 36, comment: '关联维修日志' },
  { anchorKey: 'COST_CENTER.BUDGET_AMOUNT', tableName: 'COST_CENTER', tablespace: 'FINANCE_DATA', columnName: 'BUDGET_AMOUNT', dataType: 'NUMBER', dataLength: 12, comment: '预算金额' },
  { anchorKey: 'COST_CENTER.ACTUAL_AMOUNT', tableName: 'COST_CENTER', tablespace: 'FINANCE_DATA', columnName: 'ACTUAL_AMOUNT', dataType: 'NUMBER', dataLength: 12, comment: '实际金额' }
]

/**
 * 由字段清单构建锚点索引（key = anchorKey）
 * @param {Array} list - 字段锚点清单
 * @returns {Object} { [anchorKey]: fieldAnchor }
 */
export function buildFieldAnchorMap(list) {
  var map = {}
  ;(list || []).forEach(function(f) {
    var key = f.anchorKey || buildAnchorKey(f.tableName, f.columnName)
    map[key] = f
  })
  return map
}

/**
 * 字段锚点索引（预计算）
 */
export const fieldAnchorMap = buildFieldAnchorMap(fieldAnchorList)

/**
 * 按表名 + 字段名查询字段锚点
 * @param {string} tableName - 表名
 * @param {string} columnName - 字段名
 * @returns {Object|null} 字段锚点对象
 */
export function getFieldAnchor(tableName, columnName) {
  return fieldAnchorMap[buildAnchorKey(tableName, columnName)] || null
}

export default {
  fieldAnchorList,
  fieldAnchorMap,
  buildFieldAnchorMap,
  getFieldAnchor
}
