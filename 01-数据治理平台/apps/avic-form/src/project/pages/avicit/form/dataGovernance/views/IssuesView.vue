<!--
  质量问题页面（V5.4：纯查询模块）
  职责：问题列表查询 / 筛选 / 导出 / 查看整改时间线。

  ★ 业务界线（2026-09-12 明确）
  「质量问题」= 查（只读）：问题族、问题明细、时间线、导出
  「整改中心」= 改（写入）：标记已修复 / 忽略 / 取消，以及 L1 脚本 / L2 工单 / 复检
  历史沿革：
    - 2026-09-12 移除「立即检查 / 执行检查」  → 归「检查任务」
    - 2026-09-12 移除「标记已修复 / 忽略 / 取消 / 修复」及批量操作 → 归「整改中心 → 问题处置」
-->
<template>
  <div class="issues-inner">
    <!-- 问题族下钻提示条：从「问题族」点"明细"进来时显示，可一键移除该筛选，
         避免用户困惑"为什么只有这些数据"（2026-09-12） -->
    <a-alert
      v-if="filterRootCauseKey"
      type="info"
      show-icon
      style="margin-bottom:10px;"
    >
      <template slot="message">
        <span>已按问题族筛选：<b>{{ filterRootCauseKey }}</b></span>
        <a-button type="link" size="small" @click="clearRootCauseKey">清除该筛选</a-button>
      </template>
    </a-alert>
    <IssuesFilterBar
      :filter-keyword.sync="filterKeyword" :filter-tablespace.sync="filterTablespace"
      :filter-type.sync="filterType" :filter-status.sync="filterStatus"
      :filter-date-range.sync="filterDateRange" :tablespaces="tablespaces"
      :status-options="statusOptions" :type-options="typeOptions"
      @export="exportIssues"
    />
    <IssuesTable
      :issues="filteredIssues" :rule-list="ruleList"
      @timeline="handleTimeline"
    />
    <IssuesPagination :current="pageNum" :page-size="pageSize" :total="computedTotal"
      @change="onPageChange" @size-change="onSizeChange" />
    <!-- 2026-09-12 移除：底部只读「检查任务清单」组件（CheckTaskList）。
         理由：内容与「检查任务」栏目重复（该栏目已是完整入口）。
         注意：组件本身保留 —— 「变更日志」页面（ChangeLogView）仍在使用。 -->

    <!-- 整改时间线抽屉（P2-7）：查看该问题的流转记录（状态变更 / L1 脚本 / L2 工单 / 复检）
         只读视图 —— 符合本模块"查询"定位
         ★ 必须用 :visible + @close，不能用 v-model：
           antd-vue 1.7.8 的 ADrawer **未声明 `model` 选项**（Modal 声明了 `model:{prop:'visible'}`，
           所以弹窗的 v-model 能用），v-model 会被编译成 :value/@input，Drawer 不认 → 抽屉永不出现。
           原实现正是 v-model，导致「时间线」按钮点了没反应。 -->
    <a-drawer
      :visible="timelineVisible"
      :title="timelineTitle"
      width="520"
      placement="right"
      @close="timelineVisible = false"
    >
      <a-spin :spinning="timelineLoading">
        <a-empty v-if="!timelineLoading && timeline.length === 0" description="暂无流转记录" />
        <a-timeline v-else>
          <a-timeline-item v-for="item in timeline" :key="item.id" :color="timelineColor(item.actionType)">
            <div class="tl-head">
              <b>{{ timelineActionText(item.actionType) }}</b>
              <span class="tl-time">{{ item.createTime }}</span>
            </div>
            <div v-if="item.operator" class="tl-sub">操作人：{{ item.operator }}</div>
            <div v-if="item.remark" class="tl-sub">{{ item.remark }}</div>
          </a-timeline-item>
        </a-timeline>
      </a-spin>
    </a-drawer>
  </div>
</template>

<script>
import IssuesFilterBar from './issues/IssuesFilterBar.vue'
import IssuesTable from './issues/IssuesTable.vue'
import IssuesPagination from './issues/IssuesPagination.vue'
import schemaService from '../data/schemaService'
import qualityService from '../data/qualityService'
import qualityFixService from '../data/qualityFixService'
import { getRuleTypeVisual } from '../utils/status-visual'


export default {
  name: 'IssuesView',
  components: { IssuesFilterBar, IssuesTable, IssuesPagination },
  props: {
    /**
     * 由 DbMonitorIndex → QualityGovernContainer 透传的导航参数。
     *
     * 用于仪表盘卡片下钻（如 { status: 'UNCLOSED', activeTab: 'issues' }）。
     * 注意：导航只切换标签页、**不改写路由 query**，因此不能只读 $route.query，
     * 否则下钻带来的筛选条件会丢失（页面看似跳转成功但未过滤）。
     */
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      issues: [], tablespaces: [], filterKeyword: '', filterTablespace: undefined,
      filterType: undefined, filterStatus: undefined, filterDateRange: [],
      // 问题族下钻筛选（rootCauseKey = 问题类型@所属库）：由「问题族」页签透传，
      // 不出现在下拉筛选器中，页面顶部提供可移除的提示条。
      filterRootCauseKey: undefined,
      pageNum: 1, pageSize: 20, total: 0,
      ruleList: [],
      // P1-3：状态筛选选项（从后端 9 态字典加载，含聚合项「未闭环」）
      statusOptions: [],
      // 整改时间线（P2-7，只读）
      timelineVisible: false, timelineLoading: false, timeline: [], timelineTitle: '整改时间线'
    }
  },
  computed: {
    // 生产模式：过滤与分页均由服务端完成（GET /quality/issues），前端不再二次过滤
    filteredAllIssues() {
      return this.issues
    },
    filteredIssues() {
      return this.issues
    },
    computedTotal() { return this.total },
    /**
     * 问题类型选项：由检查规则列表派生（ruleType 去重 + 统一中文名）
     *
     * 派生而非硬编码 —— 新增检查类型后下拉自动出现，不会再漏
     * （原实现硬编码 10 项，遗漏了缺少主键 / 缺少注释 / 格式 / 量级突变）。
     */
    typeOptions() {
      const seen = {}
      const opts = []
      ;(this.ruleList || []).forEach(r => {
        const t = r && r.ruleType
        if (!t || seen[t]) return
        seen[t] = true
        const v = getRuleTypeVisual(t)
        const label = (v && v.text && v.text !== t) ? v.text : (r.ruleName || t)
        opts.push({ value: t, label })
      })
      return opts
    }
  },
  watch: {
    // P1-3：筛选条件变化需重新查询 —— 原实现只重置页码、不发起请求，
    // 导致选了下拉项列表却不变（看起来像筛选坏了）。关键字做 400ms 防抖。
    filterKeyword() { clearTimeout(this._kwTimer); this._kwTimer = setTimeout(() => this.applyFilterChange(), 400) },
    filterTablespace() { this.applyFilterChange() },
    filterType() { this.applyFilterChange() },
    filterStatus() { this.applyFilterChange() },
    filterDateRange() { this.applyFilterChange() },
    // 下钻参数变化（重复点击同一张卡片）时重新应用筛选
    pageParams: {
      handler() { this.applyIncomingParams(); this.applyFilterChange() },
      deep: true
    }
  },
  async mounted() {
    this.applyIncomingParams()
    this.tablespaces = await schemaService.getTablespaces()
    await this.loadPageData(); this.ruleList = await qualityService.getRules()
    this.loadStatusOptions()
  },
  methods: {
    /**
     * 应用外部传入的筛选条件（下钻 / URL 直达）
     *
     * 优先级：pageParams（卡片跳转透传）> $route.query（URL 直达）。
     */
    applyIncomingParams() {
      try {
        const p = this.pageParams || {}
        const q = (this.$route && this.$route.query) ? this.$route.query : {}
        const rootCauseKey = p.rootCauseKey || q.rootCauseKey
        const status = p.status || q.status
        const issueType = p.issueType || q.issueType
        const tablespace = p.tablespace || q.tablespace
        if (rootCauseKey) {
          // 问题族下钻：以"只看这一族"为意图，先清掉其它筛选，避免与上一轮条件叠加。
          // 只设 rootCauseKey（其本身即"问题类型@所属库"），不再设 filterType ——
          // 否则用户点"清除该筛选"后会残留一个自己没选过的「问题类型」条件。
          this.filterStatus = undefined
          this.filterTablespace = undefined
          this.filterType = undefined
          this.filterKeyword = ''
          this.filterDateRange = []
          this.filterRootCauseKey = rootCauseKey
          return
        }
        if (status) this.filterStatus = status
        if (issueType) this.filterType = issueType
        if (tablespace) this.filterTablespace = tablespace
      } catch (e) { console.error('读取导航参数失败:', e) }
    },

    /** 清除「问题族」下钻筛选（顶部提示条上的操作） */
    clearRootCauseKey() {
      this.filterRootCauseKey = undefined
      this.applyFilterChange()
    },

    /** 筛选条件变化：回到第 1 页并重新查询（MOCK 模式走本地 computed 过滤，无需请求） */
    applyFilterChange() {
      this.pageNum = 1
      this.loadPageData()
    },

    /**
     * 打开整改时间线（P2-7，只读）
     *
     * 数据源 QUALITY_ISSUE_LOG：状态变更（标记已修复 / 忽略 / 取消）由
     * QualityIssueServiceImpl 写入；脚本 / 工单 / 复检由整改中心写入。
     */
    handleTimeline(row) {
      if (!row || !row.id) { this.$message.warning('无法定位该问题的流转记录'); return }
      this.timelineTitle = `整改时间线 — ${row.tableName || row.id}`
      this.timeline = []
      this.timelineVisible = true
      this.timelineLoading = true
      qualityFixService.getIssueTimeline(row.id, { limit: 50 })
        .then(res => { this.timeline = (res && res.data) || [] })
        // 不静默吞错：原来是 catch(() => {})，接口异常时只显示"暂无记录"，无法分辨是"真没有"还是"请求失败"
        .catch(err => { this.$message.error('加载流转记录失败：' + ((err && err.message) || '未知错误')) })
        .finally(() => { this.timelineLoading = false })
    },

    /** 时间线节点颜色 */
    timelineColor(actionType) {
      const map = {
        // 状态变更类（质量问题页原动作，2026-09-12 起由整改中心写入）
        MARK_FIXED: 'green', IGNORE: 'gray', REOPEN: 'blue', STATUS_CHANGE: 'blue',
        AUTO_TRIAGE: 'blue', SCRIPT_GEN: 'gray', SCRIPT_APPROVE: 'orange',
        SCRIPT_REJECT: 'red', SCRIPT_EXECUTE: 'green', ORDER_CREATE: 'blue',
        ORDER_FEEDBACK: 'orange', RECHECK: 'purple', RECHECK_PASS: 'green', RECHECK_FAIL: 'red'
      }
      return map[actionType] || 'gray'
    },

    /** 流转动作中文名 */
    timelineActionText(actionType) {
      const map = {
        MARK_FIXED: '标记已修复（待复检）', IGNORE: '忽略该问题', REOPEN: '取消修复 / 恢复未处理',
        STATUS_CHANGE: '状态变更',
        AUTO_TRIAGE: 'L0 自动定级', SCRIPT_GEN: '生成整改脚本', SCRIPT_APPROVE: '脚本审批通过',
        SCRIPT_REJECT: '脚本被驳回', SCRIPT_EXECUTE: '脚本执行', SCRIPT_EXECUTE_FAIL: '脚本执行失败',
        ORDER_CREATE: '派发整改工单', ORDER_FEEDBACK: '回填整改反馈', RECHECK: '复检',
        RECHECK_PASS: '复检通过（闭环）', RECHECK_FAIL: '复检未通过（退回）'
      }
      return map[actionType] || actionType
    },

    /**
     * 加载状态筛选选项（P1-3）
     *
     * 数据源为后端 9 态字典 `/quality/issues/status-machine`，避免前后端各维护一份状态表；
     * 首位追加聚合项「未闭环」（后端按非终态过滤，与质量分 / 仪表盘口径一致）。
     * 接口异常时置空，由 IssuesFilterBar 退回本地兜底选项。
     */
    async loadStatusOptions() {
      try {
        const res = await qualityService.getStatusMachine()
        const list = (res && res.data && res.data.statuses) || []
        if (!list.length) { this.statusOptions = []; return }
        const opts = [{ value: 'UNCLOSED', label: '未闭环' }]
        list.forEach(s => opts.push({ value: s.code, label: s.label }))
        this.statusOptions = opts
      } catch (e) {
        console.warn('[IssuesView] 状态字典加载失败，使用本地兜底选项', e)
        this.statusOptions = []
      }
    },
    onPageChange(page, pageSize) { this.pageNum = page; this.pageSize = pageSize; this.loadPageData() },
    onSizeChange(current, size) { this.pageNum = 1; this.pageSize = size; this.loadPageData() },

    // 2026-09-12 移除：以下写操作已全部迁往「整改中心 → 问题处置」
    //   resolveIssue / batchResolve / batchIgnore / confirmIgnore(忽略规则+回滚) /
    //   handleCancelFix / handleCancelIgnore / handleFix(跳关系管理)
    // 只读导出保留：

    exportToCSV(data, columns, filename) {
      const h = columns.map(c => c.title).join(','); const r = data.map(row => columns.map(c => `"${String(row[c.key] || '').replace(/"/g, '""')}"`).join(',')).join('\n')
      const blob = new Blob(['\uFEFF' + h + '\n' + r], { type: 'text/csv;charset=utf-8;' })
      const link = document.createElement('a'); link.href = URL.createObjectURL(blob); link.download = filename + '.csv'; link.click()
    },

    exportIssues() { this.exportToCSV(this.filteredIssues, [{ key: 'tableName', title: '表名' }, { key: 'tablespace', title: '表空间' }, { key: 'issueType', title: '问题类型' }, { key: 'columnName', title: '相关列' }, { key: 'description', title: '描述' }, { key: 'status', title: '状态' }, { key: 'foundTime', title: '发现时间' }], '质量问题列表') },

    async loadPageData() {
      try { const res = await qualityService.getIssuesPage({ status: this.filterStatus || '', issueType: this.filterType || '', tablespace: this.filterTablespace || '', keyword: this.filterKeyword || '', rootCauseKey: this.filterRootCauseKey || '', pageNum: this.pageNum, pageSize: this.pageSize }); this.issues = res.data || []; this.total = res.total || 0 } catch (e) { console.error('[IssuesView] 加载质量问题列表失败:', e); this.issues = []; this.total = 0 }
    }
  }
}
</script>

<style scoped>
/* ===== 整改时间线（P2-7） ===== */
.tl-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
}

.tl-time {
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
}

.tl-sub {
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
  margin-top: 2px;
}
</style>
