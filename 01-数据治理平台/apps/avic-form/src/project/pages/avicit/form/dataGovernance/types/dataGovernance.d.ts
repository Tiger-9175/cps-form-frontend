/**
 * 数据治理平台前端类型定义（TypeScript 声明）
 *
 * 作用：为现有 JS service / 组件提供编译期字段契约检查，
 * 缓解后端全 Map<String,Object> 导致的字段错配问题。
 * 本文件为 .d.ts 纯类型声明，不生成运行时代码，对现有 Vue2.7 运行无影响。
 *
 * 迁移策略：先在此集中声明核心实体，再逐步在 service 的 JSDoc
 * 用 @param {import('./dataGovernance').Xxx} 引用，最后视情况把
 * .js service 升级为 .ts。
 */

/** 关系审批请求（后端 OracleRelationController.confirmReview 契约） */
export interface RelationReviewReq {
  /** 关系ID（注意：后端取 relationId，不是 id） */
  relationId: number | string;
  /** 审批动作：approve / reject */
  action: 'approve' | 'reject';
  /** 审批意见 */
  remark?: string;
}

/** 关系实体（对应 RELATION 表，后端返回 Map 的字段约定） */
export interface Relation {
  id: number | string;
  childTable: string;
  childColumn: string;
  parentTable: string;
  parentColumn: string;
  relationType: string;
  confidence: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'DELETED';
  createTime?: string;
}

/** 质量问题描述（对应 QUALITY_ISSUE 表） */
export interface QualityIssue {
  id: number | string;
  tableName: string;
  columnName?: string;
  issueType: string;
  ruleName?: string;
  ruleType?: string;
  description?: string;
  suggestion?: string;
  status: 'OPEN' | 'RESOLVED';
  createTime?: string;
}

/** 表结构变更日志（对应 TABLE_CHANGE_LOG 表，变更日志分页查询返回项） */
export interface TableChangeLog {
  id: number | string;
  tablespaceName?: string;
  tableName: string;
  columnName?: string;
  changeType: string;
  oldValue?: string;
  newValue?: string;
  changeTime?: string;
  isConfirmed: 0 | 1;
}

/** 变更日志分页查询入参（后端 ChangeLogQueryDTO 契约） */
export interface ChangeLogQuery {
  pageNum?: number;
  pageSize?: number;
  days?: number;
  tablespace?: string;
  changeType?: string;
  isConfirmed?: number;
  keyword?: string;
  /** 按表名筛选（前端 monitorService.getChangesPage 已传） */
  tableName?: string;
  /** 周范围起（YYYY-MM-DD） */
  weekStart?: string;
  /** 周范围止（YYYY-MM-DD） */
  weekEnd?: string;
}

/** 数据订阅（对应 DATA_SUBSCRIPTION 表） */
export interface DataSubscription {
  id: number | string;
  tableName: string;
  subscribeType?: string;
  status?: string;
  subscriber?: string;
  createTime?: string;
}

/** 统一分页响应结构（后端统一返回 { success, message, data:{ list, total } }） */
export interface PageResult<T> {
  success: boolean;
  message?: string;
  data: {
    list: T[];
    total: number;
  };
}
