<!--
  监控仪表盘页面视图组件
  功能：展示数据库监控总览数据，包括统计卡片、概览信息、图表分析、快速入口和最近动态时间线
-->
<template>
  <div class="dashboard-view">
    <!-- P0-3：接口失败显式提示。原实现在 catch 里调用 loadStaticData 静默灌入 Mock 演示数据，
         界面无任何提示、且 mock 分支末尾还把 dataLoaded 置为 true —— 用户无法分辨真假。
         现改为显式错误态 + 重试，不再使用任何演示数据。 -->
    <div v-if="loadError" class="dashboard-error">
      <a-icon type="exclamation-circle" class="dashboard-error-icon" />
      <span class="dashboard-error-text">仪表盘数据加载失败：{{ loadErrorMsg }}</span>
      <span class="dashboard-error-hint">页面为占位状态，未使用任何演示数据</span>
      <a-button size="small" type="primary" ghost @click="loadAndSync">重试</a-button>
    </div>
    <!-- 注：页面标题已由 DbMonitorIndex.vue 的 merged-header 第三层统一承接 -->
    <!-- 统计卡片区域：展示关键指标卡片（V5.3 P0：5→7 张，新增治理评分+质量合格率） -->
    <div class="stats-row-flex">
      <div class="stat-card-col" v-for="card in statCards" :key="card.key">
        <!-- 单个统计卡片 -->
        <div class="stat-card-enhanced" :class="'card-' + card.color + (dataLoaded ? '' : ' card-loading')" @click="dataLoaded && card.clickable !== false && navigateTo(card)">
          <!-- 卡片头部：图标和趋势 -->
          <div class="card-header">
            <div class="card-icon-wrapper" :class="'icon-bg-' + card.color"><a-icon :type="card.icon" /></div>
            <div class="card-trend" v-if="dataLoaded && card.trend && card.trend !== 'flat'">
              <span :class="card.trend === 'up' ? 'trend-up' : 'trend-down'"><a-icon :type="card.trend === 'up' ? 'arrow-up' : 'arrow-down'" />{{ Math.abs(card.trendValue) }}%</span>
              <span class="trend-label">较上周</span>
            </div>
          </div>
          <!-- 卡片主体：数值和标签 -->
          <div class="card-body">
            <div class="card-value">{{ dataLoaded ? card.total : '--' }}</div>
            <div class="card-label">{{ card.label }}</div>
          </div>
          <!-- 卡片底部：子统计项 -->
          <div class="card-footer" v-if="dataLoaded && card.subStats && card.subStats.length">
            <div v-for="(sub, idx) in card.subStats" :key="idx" class="sub-stat">
              <span class="sub-dot" :style="{ background: sub.color }"></span>
              <span class="sub-label">{{ sub.label }}</span>
              <span class="sub-value">{{ sub.value }}</span>
            </div>
          </div>
          <!-- 卡片左侧装饰条 -->
          <div class="card-accent-bar" :class="'accent-' + card.color"></div>
        </div>
      </div>
    </div>

    <!-- 概览信息条：V5.3 P0 重构为6段治理域快照（原6项纯数据库指标 → 多治理域） -->
    <div class="overview-bar" :class="{ 'overview-loading': !dataLoaded }">
      <!-- 数据总量 -->
      <div class="overview-item"><a-icon type="database" class="overview-icon" /><span class="overview-text" v-if="dataLoaded">{{ overview.totalTablespaces }} 表空间 · {{ overview.totalTables }} 表 · {{ overview.totalFields || '--' }} 字段</span><span class="overview-text overview-skeleton" v-else>---- 表空间 · ---- 表</span></div>
      <a-divider type="vertical" />
      <!-- 数据质量 -->
      <div class="overview-item"><a-icon type="safety" class="overview-icon" style="color:#059669;" /><span class="overview-text" v-if="dataLoaded">质量：规则 {{ overview.qualityRuleCount || '--' }}（启用） · 质量分 {{ overview.qualityScore != null ? overview.qualityScore : '--' }}{{ overview.qualityLevelText ? ' · ' + overview.qualityLevelText : '' }}</span><span class="overview-text overview-skeleton" v-else>质量：---- · ----</span><span class="overview-sub" v-if="dataLoaded && overview.activeQualityIssues != null">（{{ overview.activeQualityIssues }} 未闭环）</span></div>
      <a-divider type="vertical" />
      <!-- 数据安全 -->
      <div class="overview-item"><a-icon type="lock" class="overview-icon" style="color:#EF4444;" /><span class="overview-text" v-if="dataLoaded">安全：敏感表 {{ overview.sensitiveTables || '--' }} · 已分级 {{ overview.classifiedTables || '--' }} 表</span><span class="overview-text overview-skeleton" v-else>安全：---- · ----</span><span class="overview-sub" v-if="dataLoaded && overview.classifyCoverage != null">（覆盖率 {{ overview.classifyCoverage }}%）</span></div>
      <a-divider type="vertical" />
      <!-- 数据标准 -->
      <div class="overview-item"><a-icon type="tags" class="overview-icon" style="color:#8B5CF6;" /><span class="overview-text" v-if="dataLoaded">标准：条目 {{ overview.standardItemCount || '--' }} · 绑定 {{ overview.boundFieldCount || '--' }} 字段</span><span class="overview-text overview-skeleton" v-else>标准：---- · ----</span><span class="overview-sub" v-if="dataLoaded && overview.standardCoverage != null">（字段覆盖率 {{ overview.standardCoverage }}%）</span></div>
      <a-divider type="vertical" />
      <!-- 治理运营（注：数据服务段已随菜单隐藏该组而移除，2026-08-31 对照菜单删减） -->
      <div class="overview-item"><a-icon type="radar-chart" class="overview-icon" style="color:#F59E0B;" /><span class="overview-text" v-if="dataLoaded">治理：评分 {{ overview.governanceScore || '--' }} · DCMM Lv.{{ overview.dcmmLevel || '--' }}</span><span class="overview-text overview-skeleton" v-else>治理：---- · ----</span><span class="overview-sub" v-if="dataLoaded">最近扫描：{{ overview.lastScanTime }}</span></div>
    </div>

    <!-- ECharts图表区域：问题分布
         注：原「变更趋势（近30天）」图已于 2026-09-01 对照菜单移除——
         变更管理组（变更日志/影响分析）在 menuConfig 中整组 hidden，模块已取消，
         图表数据源 /dashboard/change-trend 及 DashboardChartChange 组件一并下线。 -->
    <a-row :gutter="16" class="charts-row" v-if="dataLoaded">
      <a-col :span="24"><DashboardChartIssue :data="issueDistributionData" @navigate="handleChildNavigate" /></a-col>
    </a-row>

    <!-- 快速入口卡片组件 -->
    <DashboardQuickEntry v-if="dataLoaded" :badge-counts="badgeCounts" @navigate="handleChildNavigate" />

    <!-- 最近动态时间线组件 -->
    <DashboardTimeline v-if="dataLoaded" :activities="recentActivities" @navigate="handleChildNavigate" />
  </div>
</template>
<script>
// 导入统一数据服务（替代 Pinia store）
import monitorService from '../data/monitorService'
// 注：DashboardChartChange（变更趋势图）已于 2026-09-01 随变更管理模块取消而移除
// 导入问题分布图表组件
import DashboardChartIssue from '../components/DashboardChartIssue.vue'
// 导入快速入口卡片组件
import DashboardQuickEntry from '../components/DashboardQuickEntry.vue'
// 导入最近动态时间线组件
import DashboardTimeline from '../components/DashboardTimeline.vue'
import { mdmService } from '../data/mdmService'

// 占位卡片数据（数据加载前显示，当前 6 张）
// 2026-08-31 对照菜单删减：移除"近期变更"卡（变更管理组已从菜单隐藏，跳转目标不存在）
// 2026-09-01 复核：6 张卡跳转目标 quality-govern / meta-workspace / mdm-dashboard 均为可见菜单；
//   治理评分（governance-score）、质量合格率两张为纯展示卡，已置 clickable:false
const PLACEHOLDER_CARDS = [
  { key: 'issues', total: '--', trend: 'flat', trendValue: 0, subStats: [], icon: 'warning', color: 'red', label: '未闭环问题', routePath: '/db-monitor?menu=quality-govern' },
  { key: 'governanceScore', total: '--', trend: 'flat', trendValue: 0, subStats: [], icon: 'trophy', color: 'gold', label: '治理评分', routePath: '/db-monitor?menu=governance-score', clickable: false },
  { key: 'qualityScore', total: '--', trend: 'flat', trendValue: 0, subStats: [], icon: 'safety', color: 'green', label: '数据质量分', routePath: '/db-monitor?menu=quality-monitor', clickable: false },
  { key: 'missingFK', total: '--', trend: 'flat', trendValue: 0, subStats: [], icon: 'link', color: 'orange', label: '未配置外键表', routePath: '/db-monitor?menu=meta-workspace' },
  { key: 'orphanTables', total: '--', trend: 'flat', trendValue: 0, subStats: [], icon: 'apartment', color: 'purple', label: '孤立表', routePath: '/db-monitor?menu=meta-workspace' },
  { key: 'mdm', total: '--', trend: 'flat', trendValue: 0, subStats: [], icon: 'database', color: 'cyan', label: '主数据域', routePath: '/db-monitor?platform=admin&menu=mdm-dashboard' }
]

export default {
  // 组件名称
  name: 'DashboardView',
  // 注册的子组件
  components: { DashboardChartIssue, DashboardQuickEntry, DashboardTimeline },
  // 组件数据
  data() {
    return {
      // 概览数据对象
      overview: {
        healthScore: 0,
        healthGrade: 'C',
        healthColor: '#faad14',
        relationCoverage: 0
      },
      // 徽章计数对象（各模块未处理数量）
      badgeCounts: {},
      // 数据是否加载完成
      dataLoaded: false,
      // P0-3：加载失败标记与原因（失败时显式提示，不再静默回退 Mock 演示数据）
      loadError: false,
      loadErrorMsg: '',
      // 问题分布图表数据
      issueDistributionData: [],
      // 最近动态活动列表
      recentActivities: [],
      // 统计卡片数据
      statCards: PLACEHOLDER_CARDS
    }
  },
  // 监听器
  watch: {
    // 监听路由路径变化，回到仪表盘页面时重新加载数据
    '$route.path'(path) {
      if (path === '/db-monitor' || path === '/db-monitor/') {
        this.loadAndSync()
      }
    }
  },
  // 组件方法
  methods: {
    /**
     * 加载并同步仪表盘数据
     * 直接从 monitorService 获取数据，确保在内网平台无 Pinia 环境下正常运行
     * @returns {Promise<void>} 无返回值
     */
    async loadAndSync() {
      try {
        this.loadError = false
        this.loadErrorMsg = ''
        // 并行加载仪表盘数据和 MDM 统计（MDM 为独立集成，不阻塞主流程）
        const [dashboardResult, mdmSummary] = await Promise.all([
          monitorService.loadDashboardData(),
          mdmService.getDashboardSummary().catch(() => null)
        ])
        this._mdmSummary = mdmSummary
        const { summary, issueDistribution, recentActivities } = dashboardResult
        // P0-3：monitorService.loadDashboardData 对三个子请求各自做了 catch 兜底
        //       （为避免单个接口异常拖垮整个看板），所以接口全挂时它不会 reject，
        //       只会返回空 summary。若不在此显式判定，页面会静默显示一屏 '--' 且
        //       dataLoaded=true —— 使用者以为"加载完了、就是没数据"。
        if (!summary || Object.keys(summary).length === 0) {
          throw new Error('汇总接口无数据返回（/dashboard/summary）')
        }
        // 后端返回嵌套结构: { issues:{total,subStats}, missingFK:{...}, orphanTables:{...}, overview:{...} }
        // 前端需要按此结构解析（changes 段已随变更管理模块取消而不再消费）
        var issues = summary.issues || {}
        var missingFK = summary.missingFK || {}
        var orphanTables = summary.orphanTables || {}
        var overviewData = summary.overview || {}
        this.overview = {
          // 数据总量（保留）
          totalTablespaces: overviewData.totalTablespaces || 0,
          totalTables: overviewData.totalTables || 0,
          totalFields: overviewData.totalFields || '--',
          totalRelations: overviewData.totalRelations || 0,
          // V5.3 P0 新增治理域快照
          qualityRuleCount: overviewData.qualityRuleCount || 0,
          qualityRuleTotal: overviewData.qualityRuleTotal || 0,
          // P1-1：真实质量分（原 qualityPassRate/gatePassRate 是自造伪指标，已从后端移除）
          qualityScore: overviewData.qualityScore != null ? overviewData.qualityScore : null,
          qualityLevel: overviewData.qualityLevel || '',
          qualityLevelText: overviewData.qualityLevelText || '',
          qualityFamilyCount: overviewData.qualityFamilyCount || 0,
          qualityClosedFamilies: overviewData.qualityClosedFamilies || 0,
          activeQualityIssues: overviewData.activeQualityIssues,
          sensitiveTables: overviewData.sensitiveTables || 0,
          classifiedTables: overviewData.classifiedTables || 0,
          classifyCoverage: overviewData.classifyCoverage,
          standardItemCount: overviewData.standardItemCount || 0,
          boundFieldCount: overviewData.boundFieldCount || 0,
          standardCoverage: overviewData.standardCoverage,
          // 注：activeApiCount / monthlyApiCalls / serviceAvailability（数据服务概览段）
          //     已于 2026-09-01 清理——数据服务组在 menuConfig 中整组 hidden，概览条已无该段
          governanceScore: overviewData.governanceScore || '--',
          dcmmLevel: overviewData.dcmmLevel || '--',
          lastScanTime: overviewData.lastScanTime || '--'
        }
        this.badgeCounts = {
          issues: issues.total || 0,
          review: overviewData.pendingReview || 0,
          relationDiscovery: overviewData.autoDiscovered || 0
        }
        this.dataLoaded = true
        this.issueDistributionData = Array.isArray(issueDistribution) ? issueDistribution : []
        this.recentActivities = Array.isArray(recentActivities) ? recentActivities : []
        this.statCards = this.buildStatCards(summary, issues, missingFK, orphanTables)
      } catch (e) {
        // P0-3：不再静默回退 Mock —— 原先接口失败会展示一整套演示数字且界面无提示，
        //       使用者无法分辨数据真假。现改为清空数据 + 显式错误条（可就地重试）。
        console.error('[Dashboard] load failed:', e)
        this.dataLoaded = false
        this.statCards = PLACEHOLDER_CARDS
        this.overview = {}
        this.badgeCounts = {}
        this.issueDistributionData = []
        this.recentActivities = []
        this.loadError = true
        this.loadErrorMsg = (e && e.message) ? e.message : '接口请求异常'
      }
    },
    /**
     * 根据 summary 数据构建统计卡片
     * @param {Object} summary - 汇总数据
     * @returns {Array} 统计卡片数组
     */
    buildStatCards(summary, issues, missingFK, orphanTables) {
      var pc = PLACEHOLDER_CARDS
      var issueTotal = (issues && issues.total != null) ? issues.total : '--'
      var fkTotal = (missingFK && missingFK.total != null) ? missingFK.total : '--'
      var orphanTotal = (orphanTables && orphanTables.total != null) ? orphanTables.total : '--'
      var issueTrend = (issues && issues.trend) ? issues.trend : 'flat'
      var issueTrendVal = (issues && issues.trendValue != null) ? issues.trendValue : 0
      var fkTrend = (missingFK && missingFK.trend) ? missingFK.trend : 'flat'
      var fkTrendVal = (missingFK && missingFK.trendValue != null) ? missingFK.trendValue : 0
      var orphanTrend = (orphanTables && orphanTables.trend) ? orphanTables.trend : 'flat'
      var orphanTrendVal = (orphanTables && orphanTables.trendValue != null) ? orphanTables.trendValue : 0
      var issueSubStats = (issues && issues.subStats) ? issues.subStats : pc[0].subStats
      var fkSubStats = (missingFK && missingFK.subStats) ? missingFK.subStats : pc[3].subStats
      var orphanSubStats = (orphanTables && orphanTables.subStats) ? orphanTables.subStats : pc[4].subStats
      // V5.3 P0 新增：治理评分 & 质量分（来自 summary.overview）
      var overviewData = summary.overview || {}
      var gsScore = overviewData.governanceScore || '--'
      var gsGrade = overviewData.governanceGrade || ''
      // P1-1：原「质量合格率 / 门禁通过率」为自造伪指标（100 − 未闭环数/表数，会被封顶成 0%），
      //       已从后端移除，改为展示质量模块的真实质量分（按问题族加权扣分）。
      var qsScore = overviewData.qualityScore
      var qsLevelText = overviewData.qualityLevelText || ''
      var qsSubStats = []
      if (qsScore != null) {
        qsSubStats = [
          { label: '等级', value: qsLevelText || '--', color: qsScore >= 75 ? '#059669' : qsScore >= 60 ? '#F59E0B' : '#EF4444' },
          { label: '未闭环', value: (overviewData.activeQualityIssues != null ? overviewData.activeQualityIssues : 0), color: '#EF4444' },
          { label: '问题族', value: (overviewData.qualityFamilyCount || 0) + ' / 已闭环 ' + (overviewData.qualityClosedFamilies || 0), color: '#8B5CF6' }
        ]
      }
      return [
        { key: 'issues', total: issueTotal, label: pc[0].label, trend: issueTrend, trendValue: issueTrendVal, icon: pc[0].icon, color: pc[0].color, subStats: issueSubStats },
        { key: 'governanceScore', total: gsScore, label: gsGrade ? ('治理评分 · ' + gsGrade) : '治理评分', trend: 'flat', trendValue: 0, icon: pc[1].icon, color: pc[1].color, clickable: false,
          subStats: overviewData.dimensionScores ? overviewData.dimensionScores.map(function(d) { return { label: d.name, value: d.score, color: d.score >= 70 ? '#059669' : d.score >= 55 ? '#F59E0B' : '#EF4444' } }) : [] },
        { key: 'qualityScore', total: qsScore != null ? qsScore : '--', label: qsLevelText ? ('数据质量分 · ' + qsLevelText) : '数据质量分', trend: 'flat', trendValue: 0, icon: pc[2].icon, color: pc[2].color, clickable: false,
          subStats: qsSubStats },
        { key: 'missingFK', total: fkTotal, label: pc[3].label, trend: fkTrend, trendValue: fkTrendVal, icon: pc[3].icon, color: pc[3].color, subStats: fkSubStats },
        { key: 'orphanTables', total: orphanTotal, label: pc[4].label, trend: orphanTrend, trendValue: orphanTrendVal, icon: pc[4].icon, color: pc[4].color, subStats: orphanSubStats },
        // MDM 主数据统计卡片
        {
          key: 'mdm',
          total: this._mdmSummary ? this._mdmSummary.totalDomains : '--',
          label: pc[5].label,
          trend: 'flat',
          trendValue: 0,
          icon: pc[5].icon,
          color: pc[5].color,
          subStats: this._mdmSummary ? [
            { label: '记录总数', value: this._mdmSummary.totalRecords || 0, color: 'green' },
            { label: '黄金记录', value: this._mdmSummary.totalGolden || 0, color: 'gold' }
          ] : []
        }
      ]
    },
    /**
     * 导航到对应页面
     * @param {Object} card - 卡片数据对象，包含路由路径和筛选参数
     * @returns {void} 无返回值
     */
    navigateTo(card) {
      // P1-3：问题页状态筛选已支持「未闭环」（status=UNCLOSED，后端按非终态过滤），
      //        因此可以带精确条件跳转 —— 跳转后的条数与卡片数字一致。
      //        activeTab=issues 让「质量问题」栏目直接落在「问题明细」页签
      //        （该栏目默认页签是「问题族」，不带此参数会停在聚合视图）。
      const params = {}
      if (card.key === 'issues') {
        params.status = 'UNCLOSED'
        params.activeTab = 'issues'
      }
      if (card.key === 'missingFK') params.highlightType = 'missingFK'
      if (card.key === 'orphanTables') params.highlightType = 'orphan'
      if (card.key === 'mdm') {
        // MDM 卡片跳转到主数据管理
        this.$emit('navigate', { path: 'mdm-dashboard', params: { platform: 'admin', menu: 'mdm-dashboard' } })
        return
      }
      let targetPath = ''
      if (card.key === 'issues') targetPath = 'quality-govern'
      else if (card.key === 'missingFK') targetPath = 'meta-workspace'
      else if (card.key === 'orphanTables') targetPath = 'meta-workspace'
      this.$emit('navigate', { path: targetPath, params })
    },
    /**
     * 处理子组件的导航事件，向上转发
     * @param {Object} data - 导航数据
     * @returns {void} 无返回值
     */
    handleChildNavigate(data) {
      this.$emit('navigate', data)
    }
  },
  // 组件创建完成生命周期钩子
  created() { this.loadAndSync() }
}
</script>
<style lang="less" scoped>
@import '../styles/variables.less';
.dashboard-view { }

// === P0-3：加载失败提示条（替代原先静默的 Mock 兜底）===
.dashboard-error {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  margin-bottom: 12px;
  background: #FEF2F2;
  border: 1px solid #FECACA;
  border-radius: @card-radius;

  .dashboard-error-icon {
    font-size: 15px;
    color: @error-color;
  }
  .dashboard-error-text {
    font-size: 13px;
    color: @error-color;
  }
  .dashboard-error-hint {
    font-size: 12px;
    color: @text-color-muted;
  }
  .ant-btn { margin-left: auto; }
}

// 统计卡片行：flex 等高
.stats-row-flex {
  display: flex;
  gap: 16px;
  margin-bottom: 12px;
  .stat-card-col {
    flex: 1;
    min-width: 0;
    display: flex;
  }
}

.charts-row { margin-bottom: 16px; }

// === 增强版统计卡片 ===
.stat-card-enhanced {
  position: relative;
  background: @bg-color;
  border-radius: @card-radius;
  padding: 16px 18px 14px;
  cursor: pointer;
  overflow: hidden;
  transition: all @animation-duration @animation-ease;
  border: 1px solid @border-color;
  box-shadow: @shadow-1;
  display: flex;
  flex-direction: column;
  width: 100%;

  &:hover {
    box-shadow: @shadow-2;
    transform: translateY(-3px);
  }

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 10px;
  }

  .card-icon-wrapper {
    width: 40px;
    height: 40px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    color: #fff;
  }

  .icon-bg-blue   { background: linear-gradient(135deg, #2563EB, #1D4ED8); }
  .icon-bg-green   { background: linear-gradient(135deg, #059669, #047857); }
  .icon-bg-orange  { background: linear-gradient(135deg, #F59E0B, #D97706); }
  .icon-bg-red     { background: linear-gradient(135deg, #EF4444, #DC2626); }
  .icon-bg-purple  { background: linear-gradient(135deg, #8B5CF6, #7C3AED); }
  .icon-bg-cyan    { background: linear-gradient(135deg, #06B6D4, #0891B2); }
  .icon-bg-gold    { background: linear-gradient(135deg, #F59E0B, #B45309); }

  .card-trend {
    text-align: right;

    .trend-up {
      color: @error-color;
      font-size: 13px;
      font-weight: 600;
    }
    .trend-down {
      color: @success-color;
      font-size: 13px;
      font-weight: 600;
    }
    .trend-label {
      display: block;
      font-size: 11px;
      color: @text-color-muted;
      margin-top: 2px;
    }
  }

  .card-body {
    margin-bottom: 10px;
  }

  .card-value {
    font-size: 32px;
    font-weight: 700;
    line-height: 1.1;
    color: @text-color;
  }

  .card-label {
    font-size: 13px;
    color: @text-color-secondary;
    margin-top: 2px;
  }

  .card-footer {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    padding-top: 8px;
    border-top: 1px dashed @border-color-split;
    margin-top: auto;           // 推到卡片底部
    min-height: 32px;
    max-height: 56px;
    overflow: hidden;
  }

  .sub-stat {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;

    .sub-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
    }
    .sub-label {
      color: @text-color-muted;
    }
    .sub-value {
      font-weight: 600;
      color: @text-color;
    }
  }

  .card-accent-bar {
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 4px;
  }
  .accent-blue    { background: #2563EB; }
  .accent-green   { background: #059669; }
  .accent-orange  { background: #F59E0B; }
  .accent-red     { background: #EF4444; }
  .accent-purple  { background: #8B5CF6; }
  .accent-cyan    { background: #06B6D4; }
  .accent-gold    { background: #F59E0B; }

  &.card-loading {
    pointer-events: none;
    opacity: 0.85;

    .card-value {
      color: #d9d9d9;
      background: linear-gradient(90deg, @bg-color-secondary 25%, darken(@bg-color-secondary, 4%) 50%, @bg-color-secondary 75%);
      background-size: 200% 100%;
      animation: skeleton-pulse 1.5s ease-in-out infinite;
      border-radius: 4px;
      min-height: 32px;
    }
  }
}

@keyframes skeleton-pulse {
  0% { background-position: 200% 0; }
  100% { background-position: -200% 0; }
}

// === 概览信息条 ===
.overview-bar {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 10px 16px;
  background: @bg-color;
  border-radius: @card-radius;
  border: 1px solid @border-color;
  margin-bottom: 16px;
  box-shadow: @shadow-1;

  .overview-item {
    display: flex;
    align-items: center;
    gap: 6px;

    .overview-icon {
      font-size: 15px;
      color: @primary-color;
    }
    .overview-text {
      font-size: 13px;
      color: @text-color;
    }
    .overview-sub {
      font-size: 12px;
      color: @text-color-muted;
    }
  }

  .overview-spacer {
    flex: 1;
  }

  .ant-divider {
    height: 16px;
    margin: 0 4px;
  }

  .overview-skeleton {
    color: transparent;
    background: linear-gradient(90deg, @bg-color-secondary 25%, darken(@bg-color-secondary, 4%) 50%, @bg-color-secondary 75%);
    background-size: 200% 100%;
    animation: skeleton-pulse 1.5s ease-in-out infinite;
    border-radius: 4px;
    padding: 2px 8px;
  }
}
</style>
