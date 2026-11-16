/**
 * 自动生成的 API 契约类型定义
 * 由 npm run contract 自动生成，请勿手动修改
 * 生成时间: 2026-08-25T08:09:34
 */

export interface ChangeTrend {
  weekLabel: any;
  changeCount: any;
  confirmedCount: any;
  pendingCount: any;
}

export interface TableGrowth {
  tableName: any;
  tablespace: any;
  growthRate: any;
  numRows: any;
  snapshotDate: any;
  previousRows: any;
  previousDate: any;
  currentRows: any;
  snapshotTime: any;
  tableCount: any;
}

export interface ScoreSummaryVO {
  snapshotId: any;
  snapshotDate: any;
  orgCode: any;
  orgName: any;
  orgLevel: any;
  totalScore: any;
  scoreGrade: any;
  gradeColor: any;
  changeFromLast: any;
  dimensions: any;
  improvementCount: any;
  improvementOpen: any;
}

/** 前端 Mock 契约: dashboardOverview ↔ ScoreSummaryVO */
export interface DashboardOverviewContract {
  totalTables: any;
  totalColumns: any;
  tablespaces: any;
  pendingReview: any;
  autoDiscovered: any;
}

/** 前端 Mock 契约: dashboardChangeTrend ↔ ScoreTrendVO */
export interface DashboardChangeTrendContract {
  date: any;
  add: any;
  modify: any;
  drop: any;
  weekLabel: any;
  changeCount: any;
}

/** 前端 Mock 契约: dashboardIssueDistribution ↔ DimensionScoreVO */
export interface DashboardIssueDistributionContract {
  name: any;
  value: any;
  typeName: any;
  count: any;
}

/** 前端 Mock 契约: dashboardActivities ↔ ImprovementVO */
export interface DashboardActivitiesContract {
  type: any;
  title: any;
  time: any;
  typeLabel: any;
  description: any;
  routePath: any;
}

/** 前端 Mock 契约: governanceScore ↔ ScoreSummaryVO, DimensionScoreVO, ScoreRankingVO, ImprovementVO, OrgTreeNodeVO */
export interface GovernanceScoreContract {
  totalScore: any;
  dimScores: any;
  rankings: any;
  improvements: any;
  orgTree: any;
}

/** 前端 Mock 契约: termReviews ↔ BusinessTerm */
export interface TermReviewsContract {
  termName: any;
  termCode: any;
  status: any;
  createTime: any;
  submitter: any;
  description: any;
}

/** 前端 Mock 契约: highGrowthList ↔ TableGrowth */
export interface HighGrowthListContract {
  tableName: any;
  tablespace: any;
  currentRows: any;
  previousRows: any;
  growthRate: any;
}

