<!--
  检查任务 — 「数据质量」栏目之一（2026-09-11 质量模块重构 P0 / P1-7 完善）
  功能：任务列表 + 发起检查 + 任务详情 + 终止。
  范围来源（SCOPE_SOURCE）：
    MONITOR_CONFIG —— 按监控条目执行（推荐，配置了才查）
    ALL            —— 全库扫描（历史形态，待收敛）
    MANUAL         —— 手工指定表/表空间
  布局约定（团队前端规范）：列宽超容器 → X 轴滚动；行数不确定 → 分页。
-->
<template>
  <div class="quality-task">
    <a-card :bordered="false">
      <!-- 工具栏 -->
      <div class="task-toolbar">
        <a-radio-group v-model="statusFilter" button-style="solid" @change="handleFilterChange">
          <a-radio-button value="">全部</a-radio-button>
          <a-radio-button value="COMPLETED">已完成</a-radio-button>
          <a-radio-button value="RUNNING">执行中</a-radio-button>
          <a-radio-button value="FAILED">失败</a-radio-button>
        </a-radio-group>
        <a-space>
          <a-button icon="sync" :loading="loading" @click="loadTasks">刷新</a-button>
          <a-dropdown>
            <a-button type="primary" icon="play-circle" :loading="starting">
              发起检查 <a-icon type="down" />
            </a-button>
            <a-menu slot="overlay" @click="handleStartCheck">
              <a-menu-item key="MONITOR_CONFIG">按监控条目执行（推荐）</a-menu-item>
              <a-menu-item key="ALL">全库扫描（不推荐）</a-menu-item>
              <a-menu-item key="TABLESPACE">按表空间检查…</a-menu-item>
              <a-menu-item key="TABLE">按表检查…</a-menu-item>
            </a-menu>
          </a-dropdown>
        </a-space>
      </div>

      <a-alert
        class="task-tip"
        type="info"
        show-icon
        message="任务范围说明"
        description="推荐使用「按监控条目执行」：只扫描在「监控配置 → 监控条目」中启用的对象，配置了才查，不会产生推断噪声。全库扫描仅用于排查，不建议日常使用。"
      />

      <!-- 任务列表 -->
      <a-table
        :columns="columns"
        :data-source="tasks"
        :loading="loading"
        :pagination="pagination"
        :locale="{ emptyText: emptyText }"
        :scroll="{ x: 1560 }"
        row-key="id"
        size="middle"
        @change="handleTableChange"
      >
        <template slot="taskName" slot-scope="text, record">
          <span class="task-name">{{ text }}</span>
          <a-tag v-if="record.status === 'RUNNING'" :color="statusColor('RUNNING')" class="task-tag">执行中</a-tag>
        </template>

        <!-- 范围来源（P1-5）：MONITOR_CONFIG 表示"按监控条目执行"，不再全库盲扫 -->
        <template slot="scopeSource" slot-scope="text">
          <a-tag :color="scopeSourceColor(text)">{{ scopeSourceText(text) }}</a-tag>
        </template>

        <template slot="scopeType" slot-scope="text">
          <a-tag :color="text === 'ALL' ? 'orange' : 'blue'">
            {{ scopeTypeText(text) }}
          </a-tag>
        </template>

        <template slot="status" slot-scope="text, record">
          <a-tag :color="statusColor(text)">{{ statusText(text) }}</a-tag>
          <a-tooltip v-if="record.errorMsg" :title="record.errorMsg">
            <a-icon type="exclamation-circle" class="task-error-icon" />
          </a-tooltip>
        </template>

        <template slot="ruleProgress" slot-scope="text, record">
          <span>{{ record.completedRules || 0 }} / {{ record.totalRules || 0 }}</span>
        </template>

        <template slot="time" slot-scope="text, record">
          <div>{{ record.startTime || '-' }}</div>
          <div v-if="record.endTime" class="task-sub-text">
            耗时 {{ duration(record.startTime, record.endTime) }}
          </div>
        </template>

        <!-- 操作：详情 + 终止（仅运行中可终止） -->
        <template slot="action" slot-scope="text, record">
          <a-button type="link" size="small" @click="openDetail(record)">详情</a-button>
          <template v-if="record.status === 'RUNNING'">
            <a-divider type="vertical" />
            <a-popconfirm
              title="确认终止该任务？任务将在当前规则执行完成后停止。"
              @confirm="handleCancel(record)"
            >
              <a-button type="link" size="small" class="danger-link">终止</a-button>
            </a-popconfirm>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 任务详情弹窗（P1-7） -->
    <a-modal
      v-model="detailVisible"
      title="检查任务详情"
      :width="720"
      :footer="null"
    >
      <a-descriptions :column="2" bordered size="small" v-if="detail">
        <a-descriptions-item label="任务 ID">{{ detail.id }}</a-descriptions-item>
        <a-descriptions-item label="任务名称">{{ detail.taskName }}</a-descriptions-item>
        <a-descriptions-item label="范围来源">
          <a-tag :color="scopeSourceColor(detail.scopeSource)">{{ scopeSourceText(detail.scopeSource) }}</a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="范围类型">{{ scopeTypeText(detail.scopeType) }}</a-descriptions-item>
        <a-descriptions-item label="状态">
          <a-tag :color="statusColor(detail.status)">{{ statusText(detail.status) }}</a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="执行人">{{ detail.operator || '-' }}</a-descriptions-item>
        <a-descriptions-item label="规则进度">
          {{ detail.completedRules || 0 }} / {{ detail.totalRules || 0 }}
        </a-descriptions-item>
        <a-descriptions-item label="覆盖表数">
          {{ detail.checkedTables || 0 }} / {{ detail.totalTables || 0 }}
        </a-descriptions-item>
        <a-descriptions-item label="发现问题">{{ detail.issuesFound || 0 }}</a-descriptions-item>
        <a-descriptions-item label="超时阈值">{{ detail.timeoutMinutes || 120 }} 分钟</a-descriptions-item>
        <a-descriptions-item label="开始时间">{{ detail.startTime || '-' }}</a-descriptions-item>
        <a-descriptions-item label="结束时间">{{ detail.endTime || '-' }}</a-descriptions-item>
        <a-descriptions-item label="耗时" :span="2">{{ duration(detail.startTime, detail.endTime) }}</a-descriptions-item>
        <a-descriptions-item label="范围配置" :span="2">
          {{ detail.scopeConfig || '（执行期解析，无快照）' }}
        </a-descriptions-item>
        <a-descriptions-item label="规则配置" :span="2">{{ detail.ruleConfig || '全部启用规则' }}</a-descriptions-item>
        <a-descriptions-item v-if="detail.errorMsg" label="错误信息" :span="2">
          <span class="danger-link">{{ detail.errorMsg }}</span>
        </a-descriptions-item>
      </a-descriptions>

      <!-- 本次命中的问题（方案A，2026-09-12）：任务详情可下钻到问题清单 -->
      <div v-if="detail" class="detail-issues">
        <div class="detail-issues-head">
          <span class="detail-issues-title">本次命中的问题</span>
          <span class="detail-issues-stat">
            命中 <b>{{ hitTotal }}</b> 个 · 新增 <b class="c-green">{{ newCount }}</b> 个 · 复现 <b class="c-orange">{{ recurCount }}</b> 个
          </span>
        </div>
        <a-table
          size="small"
          row-key="id"
          :columns="detailIssueColumns"
          :data-source="detailIssues"
          :loading="detailIssueLoading"
          :pagination="detailIssuePagination"
          :scroll="{ x: 780 }"
          @change="handleDetailIssueTableChange"
        >
          <template slot="issueType" slot-scope="text">{{ issueTypeText(text) }}</template>
          <template slot="severity" slot-scope="text">
            <a-tag :color="severityColor(text)">{{ severityText(text) }}</a-tag>
          </template>
        </a-table>
        <div v-if="!detailIssueLoading && detailIssues.length === 0" class="detail-issues-empty">
          该任务未命中问题；或为历史任务 —— 任务关联自 2026-09-12 起记录，此前的数据没有任务归属
        </div>
      </div>
    </a-modal>

    <!--
      范围配置弹窗（2026-09-12 新增）
      承接原本位于「质量问题 → 筛选栏」的「按表空间 / 按表 + 选择规则」检查能力。
      原处与「发起检查」调用同一后端接口，属重复入口，已移除；能力统一收敛到本栏目。
    -->
    <a-modal
      v-model="scopeModalVisible"
      :title="scopeModalTitle"
      :confirm-loading="starting"
      ok-text="发起检查"
      cancel-text="取消"
      width="560"
      @ok="submitScopeCheck"
    >
      <a-alert
        type="info"
        show-icon
        style="margin-bottom:12px;"
        message="范围说明"
        :description="scopeMode === 'TABLE'
          ? '仅检查所选表中的对象；表为空的列不会纳入。建议同时选择表空间与具体表。'
          : '仅检查所选表空间内的对象。多个表空间取并集。'"
      />
      <a-form layout="vertical">
        <a-form-item :label="scopeMode === 'TABLE' ? '表空间（单选）' : '表空间（可多选）'">
          <a-select
            v-if="scopeMode === 'TABLE'"
            v-model="scopeTableTs"
            placeholder="请选择表空间"
            style="width:100%;"
            @change="onScopeTableTsChange"
          >
            <a-select-option v-for="ts in tablespaceList" :key="ts" :value="ts">{{ ts }}</a-select-option>
          </a-select>
          <a-select
            v-else
            v-model="scopeTablespaces"
            mode="multiple"
            placeholder="请选择表空间"
            style="width:100%;"
          >
            <a-select-option v-for="ts in tablespaceList" :key="ts" :value="ts">{{ ts }}</a-select-option>
          </a-select>
        </a-form-item>

        <a-form-item v-if="scopeMode === 'TABLE'" label="表（可多选）">
          <a-select
            v-model="scopeTables"
            mode="multiple"
            placeholder="请先选择表空间"
            style="width:100%;"
            :disabled="!scopeTableTs"
          >
            <a-select-option v-for="t in scopeFilteredTables" :key="t.tableName" :value="t.tableName">
              {{ t.tableName }}
            </a-select-option>
          </a-select>
        </a-form-item>

        <a-form-item label="检查规则（留空 = 全部启用规则）">
          <a-select
            v-model="scopeRuleTypes"
            mode="multiple"
            placeholder="全部启用规则"
            style="width:100%;"
            allow-clear
          >
            <a-select-option v-for="opt in scopeRuleOptions" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { getCheckTasks } from '../data/qualityTaskService'
import qualityService from '../data/qualityService'
import schemaService from '../data/schemaService'
import { getRuleTypeVisual } from '../utils/status-visual'

export default {
  name: 'QualityTaskContainer',
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      loading: false,
      starting: false,
      statusFilter: '',
      detailVisible: false,
      detail: null,
      tasks: [],
      // 自动轮询（2026-09-12）：存在「执行中」任务时每 3 秒刷新一次
      pollTimer: null,
      polling: false,
      // ===== 范围配置弹窗（按表空间 / 按表，2026-09-12 由「质量问题」筛选栏迁移至此） =====
      scopeModalVisible: false,
      scopeMode: 'TABLESPACE',
      scopeTablespaces: [],
      scopeTableTs: '',
      scopeTables: [],
      scopeFilteredTables: [],
      scopeRuleTypes: [],
      tablespaceList: [],
      ruleList: [],
      // ===== 任务详情：本次命中的问题（方案A） =====
      detailIssues: [],
      detailIssueLoading: false,
      hitTotal: 0,
      newCount: 0,
      detailIssuePagination: {
        current: 1,
        pageSize: 5,
        total: 0,
        showSizeChanger: false,
        showTotal: total => `共 ${total} 条`
      },
      detailIssueColumns: [
        { title: '问题类型', dataIndex: 'issueType', width: 130, scopedSlots: { customRender: 'issueType' } },
        { title: '所属库', dataIndex: 'tableOwner', width: 100 },
        { title: '表名', dataIndex: 'tableName', width: 210, ellipsis: true },
        { title: '字段', dataIndex: 'columnName', width: 130, ellipsis: true },
        { title: '严重级', dataIndex: 'severity', width: 90, scopedSlots: { customRender: 'severity' } },
        { title: '命中次数', dataIndex: 'hitCount', width: 90 },
        { title: '状态', dataIndex: 'status', width: 100 }
      ],
      pagination: {
        current: 1,
        pageSize: 10,
        total: 0,
        showSizeChanger: true,
        showTotal: total => `共 ${total} 条`
      },
      columns: [
        { title: '任务名称', dataIndex: 'taskName', scopedSlots: { customRender: 'taskName' } },
        { title: '范围来源', dataIndex: 'scopeSource', width: 120, scopedSlots: { customRender: 'scopeSource' } },
        { title: '范围类型', dataIndex: 'scopeType', width: 120, scopedSlots: { customRender: 'scopeType' } },
        { title: '状态', dataIndex: 'status', width: 110, scopedSlots: { customRender: 'status' } },
        { title: '规则进度', width: 100, scopedSlots: { customRender: 'ruleProgress' } },
        { title: '覆盖表数', dataIndex: 'totalTables', width: 100 },
        { title: '发现问题', dataIndex: 'issuesFound', width: 100 },
        { title: '执行人', dataIndex: 'operator', width: 100 },
        { title: '执行时间', width: 200, scopedSlots: { customRender: 'time' } },
        { title: '操作', width: 140, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    /** 本次命中中的「历史复现」数 = 命中总数 − 本次新增数 */
    recurCount() {
      return Math.max(0, (this.hitTotal || 0) - (this.newCount || 0))
    },
    scopeModalTitle() {
      return this.scopeMode === 'TABLE' ? '按表检查' : '按表空间检查'
    },
    /**
     * 空列表提示
     *
     * 按「执行中」筛选时空列表是常见且易误解的情形：任务刚跑完就从筛选结果里消失了，
     * 用户会以为"任务不见了"。此处给出明确指引。
     */
    emptyText() {
      if (this.statusFilter === 'RUNNING') {
        return '当前没有执行中的任务（刚完成的任务已不在本筛选中，点「刷新」或切「全部」查看）'
      }
      return '暂无检查任务'
    },
    /**
     * 规则选项：由检查规则列表派生（与「问题明细」的 typeOptions 同一派生逻辑）
     * 派生而非硬编码 —— 新增检查类型后下拉自动出现。
     */
    scopeRuleOptions() {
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
  created() {
    this.loadTasks()
  },
  activated() {
    // keep-alive 页面重新进入：补一次刷新（并据结果决定是否恢复轮询）
    this.loadTasks()
  },
  deactivated() {
    this.stopPolling()
  },
  beforeDestroy() {
    this.stopPolling()
  },
  methods: {
    /** 加载检查任务列表（手动触发，显示 loading） */
    loadTasks() {
      this.fetchTasks(false)
    },

    /**
     * 拉取任务列表
     *
     * @param {Boolean} silent 轮询调用时为 true —— 不显示 loading，避免每 3 秒闪一次
     */
    fetchTasks(silent) {
      if (!silent) this.loading = true
      const params = {
        pageNum: this.pagination.current,
        pageSize: this.pagination.pageSize,
        // 2026-09-12：状态筛选改为服务端参数 —— 原实现只对「当前页」做内存过滤，
        // 执行中的任务若不在当前页，筛「执行中」会显示空（看起来像筛选坏了）
        status: this.statusFilter || ''
      }
      getCheckTasks(params)
        .then(res => {
          const data = (res && res.data) || {}
          const list = data.list || []
          this.tasks = list
          this.pagination.total = data.total || 0
          // 有执行中任务则保持轮询，全部结束后自动停表
          this.syncPolling()
          // 详情弹窗打开且该任务仍在执行时，同步刷新进度
          if (this.detailVisible && this.detail && this.detail.id) {
            const cur = list.find(t => t.id === this.detail.id)
            if (cur && cur.status === 'RUNNING') this.reloadDetail(this.detail.id)
          }
        })
        .finally(() => {
          if (!silent) this.loading = false
          this.polling = false
        })
    },

    /** 切换状态筛选 */
    handleFilterChange() {
      this.pagination.current = 1
      this.loadTasks()
    },

    /** 分页变化 */
    handleTableChange(pagination) {
      this.pagination.current = pagination.current
      this.pagination.pageSize = pagination.pageSize
      this.loadTasks()
    },

    /** 状态文案 */
    statusText(status) {
      const map = { COMPLETED: '已完成', RUNNING: '执行中', FAILED: '失败' }
      return map[status] || status
    },

    /**
     * 状态颜色
     *
     * 2026-09-12：改用实心深色底 + 白字。原实现用 antd 预设色（如 RUNNING 的 'processing'）
     * 是「浅底 + 同类浅色字」，对比度不足 —— 用户反馈"执行中"看不清。
     * 自定义色值时 antd 会把它作为背景色并自动使用白字，对比度 ≥ 4.5:1。
     */
    statusColor(status) {
      const map = {
        COMPLETED: '#389e0d', RUNNING: '#096dd9', FAILED: '#cf1322', CANCELLED: '#595959'
      }
      return map[status] || '#595959'
    },

    /** 是否有正在执行的任务（决定是否开启轮询） */
    hasRunningTask() {
      return (this.tasks || []).some(t => t && t.status === 'RUNNING')
    },

    /**
     * 轮询刷新（列表存在「执行中」任务时每 3 秒一次）
     *
     * 2026-09-12 新增：原实现无自动刷新，用户必须手动刷新页面才能看到状态变化。
     * 用独立方法而非直接调 loadTasks —— 后者以 `@click="loadTasks"` 绑定，
     * 事件对象会被当作第一个参数传入。
     */
    pollRefresh() {
      if (this.polling || this.loading) return
      this.polling = true
      this.fetchTasks(true)
    },

    /** 启动/停止轮询：仅在存在执行中任务时保持定时器 */
    syncPolling() {
      const need = this.hasRunningTask
      if (need && !this.pollTimer) {
        this.pollTimer = setInterval(() => this.pollRefresh(), 3000)
      } else if (!need) {
        this.stopPolling()
      }
    },

    /** 停止轮询（任务结束、组件销毁、页面离开时调用） */
    stopPolling() {
      if (this.pollTimer) {
        clearInterval(this.pollTimer)
        this.pollTimer = null
      }
    },

    /**
     * 发起检查（P1-7；2026-09-12 扩展）
     * @param {Object} e 菜单事件；key 为 MONITOR_CONFIG / ALL / TABLESPACE / TABLE
     *
     * TABLESPACE / TABLE 需先配置范围（表空间、表、可选规则），故打开弹窗二次确认。
     */
    handleStartCheck(e) {
      const key = (e && e.key) || 'MONITOR_CONFIG'
      if (key === 'TABLESPACE' || key === 'TABLE') {
        this.openScopeModal(key)
        return
      }
      const isMonitor = key === 'MONITOR_CONFIG'
      const self = this
      this.$confirm({
        title: isMonitor ? '确认按监控条目执行检查？' : '确认执行全库扫描？',
        content: isMonitor
          ? '只扫描「监控配置 → 监控条目」中启用的对象（配置了才查），不会产生推断噪声。'
          : '将扫描受控库内的全部表，可能产生大量推断类问题，仅建议排查时使用。',
        okType: isMonitor ? 'primary' : 'danger',
        onOk() {
          self.starting = true
          return qualityService
            .check({ scopeType: key, operator: 'admin' })
            .then(res => {
              const d = (res && res.data) || {}
              self.$message.success(`检查已提交（任务 ${d.taskId || '-'}），执行中`)
              self.loadTasks()
            })
            .finally(() => {
              self.starting = false
            })
        }
      })
    },

    /** 打开范围配置弹窗（按表空间 / 按表），并加载表空间与规则选项 */
    openScopeModal(mode) {
      this.scopeMode = mode
      this.scopeTablespaces = []
      this.scopeTableTs = ''
      this.scopeTables = []
      this.scopeFilteredTables = []
      this.scopeRuleTypes = []
      this.scopeModalVisible = true
      this.loadScopeOptions()
    },

    /** 加载弹窗所需选项：表空间列表 + 检查规则列表 */
    loadScopeOptions() {
      schemaService.getTablespaces()
        .then(list => {
          this.tablespaceList = (list || []).map(t => (t && t.name) ? t.name : t)
        })
        .catch(() => { this.tablespaceList = [] })
      qualityService.getRules()
        .then(res => {
          this.ruleList = (res && res.data) ? res.data : (res || [])
        })
        .catch(() => { this.ruleList = [] })
    },

    /** 按表模式：切换表空间时重新加载该空间下的表 */
    onScopeTableTsChange(ts) {
      this.scopeTables = []
      this.scopeFilteredTables = []
      if (!ts) return
      schemaService.getTableNames(ts)
        .then(list => { this.scopeFilteredTables = list || [] })
        .catch(() => { this.scopeFilteredTables = [] })
    },

    /** 提交范围检查（按表空间 / 按表），复用与「发起检查」相同的后端接口 */
    submitScopeCheck() {
      const isTable = this.scopeMode === 'TABLE'
      if (isTable) {
        if (!this.scopeTableTs) { this.$message.warning('请选择表空间'); return }
        if (!this.scopeTables.length) { this.$message.warning('请选择至少一张表'); return }
      } else if (!this.scopeTablespaces.length) {
        this.$message.warning('请选择至少一个表空间')
        return
      }
      let scopeConfig
      if (isTable) {
        scopeConfig = JSON.stringify(this.scopeTables.map(tn => ({ ts: this.scopeTableTs, tn })))
      } else {
        scopeConfig = JSON.stringify(this.scopeTablespaces)
      }
      const ruleConfig = this.scopeRuleTypes.length ? JSON.stringify(this.scopeRuleTypes) : null
      const self = this
      this.starting = true
      qualityService
        .check({
          scopeType: this.scopeMode,
          scopeConfig,
          ruleConfig,
          operator: 'admin'
        })
        .then(res => {
          const d = (res && res.data) || {}
          self.$message.success(`检查已提交（任务 ${d.taskId || '-'}），执行中`)
          self.scopeModalVisible = false
          self.loadTasks()
        })
        .catch(e => {
          self.$message.error('检查提交失败：' + ((e && e.message) || '未知错误'))
        })
        .finally(() => {
          self.starting = false
        })
    },

    /** 打开任务详情（拉取最新状态，避免列表数据滞后） */
    openDetail(record) {
      this.detail = record
      this.detailVisible = true
      this.reloadDetail(record.id)
      this.loadDetailIssues(record.id)
    },

    /** 拉取任务详情（轮询时复用，实时更新进度条/状态） */
    reloadDetail(taskId) {
      qualityService.getCheckTask(taskId).then(res => {
        const d = (res && res.data) || null
        if (d) {
          this.detail = d
        }
      })
    },

    /**
     * 加载「本次命中的问题」清单与统计（方案A，2026-09-12）
     * 统计口径：命中数 = LAST_TASK_ID = 本任务；新增数 = FIRST_TASK_ID = 本任务（且最近命中仍是本任务）；
     *           复现数 = 命中数 − 新增数。
     */
    loadDetailIssues(taskId) {
      this.detailIssuePagination.current = 1
      this.hitTotal = 0
      this.newCount = 0
      this.detailIssues = []
      this.detailIssuePagination.total = 0
      this.fetchDetailIssues(taskId)
    },

    /** 拉取当前页的命中问题 + 统计 */
    fetchDetailIssues(taskId) {
      const id = taskId || (this.detail && this.detail.id)
      if (!id) return
      const p = this.detailIssuePagination
      this.detailIssueLoading = true
      qualityService
        .getIssuesPage({ taskId: id, pageNum: p.current, pageSize: p.pageSize })
        .then(res => {
          this.detailIssues = (res && res.data) || []
          p.total = (res && res.total) || 0
          this.hitTotal = p.total
        })
        .catch(() => {
          this.detailIssues = []
          p.total = 0
          this.hitTotal = 0
        })
        .finally(() => {
          this.detailIssueLoading = false
        })
      // 本次新增：同时限定 LAST 与 FIRST 都等于本任务
      qualityService
        .getIssuesPage({ taskId: id, firstTaskId: id, pageNum: 1, pageSize: 1 })
        .then(res => {
          this.newCount = (res && res.total) || 0
        })
        .catch(() => {
          this.newCount = 0
        })
    },

    handleDetailIssueTableChange(pagination) {
      this.detailIssuePagination.current = pagination.current
      this.fetchDetailIssues()
    },

    /** 问题类型中文名（与问题明细同一字典） */
    issueTypeText(t) {
      const v = getRuleTypeVisual(t)
      return (v && v.text && v.text !== t) ? v.text : (t || '-')
    },

    severityText(s) {
      return { HIGH: '高', MEDIUM: '中', LOW: '低' }[s] || (s || '-')
    },

    severityColor(s) {
      return { HIGH: 'red', MEDIUM: 'orange', LOW: 'green' }[s] || 'default'
    },

    /** 终止任务（P1-7，规则粒度，可能有秒级延迟） */
    handleCancel(record) {
      qualityService.cancelCheckTask(record.id).then(() => {
        this.$message.success('已请求终止，任务将在当前规则执行完成后停止')
        this.loadTasks()
      })
    },

    /** 范围来源中文名（P1-5） */
    scopeSourceText(source) {
      const map = {
        MONITOR_CONFIG: '监控条目',
        MANUAL: '手工指定',
        ALL: '全库'
      }
      return map[source] || source || '-'
    },

    /** 范围来源配色：监控条目为绿色（合规形态），全库为橙色（待收敛） */
    scopeSourceColor(source) {
      const map = { MONITOR_CONFIG: 'green', MANUAL: 'blue', ALL: 'orange' }
      return map[source] || 'default'
    },

    /** 范围类型中文名 */
    scopeTypeText(type) {
      const map = {
        ALL: '全库',
        TABLE: '指定表',
        TABLESPACE: '按表空间',
        MONITOR_CONFIG: '按监控条目'
      }
      return map[type] || type || '-'
    },

    /** 计算耗时（秒） */
    duration(start, end) {
      if (!start || !end) {
        return '-'
      }
      const s = new Date(String(start).replace(/-/g, '/')).getTime()
      const e = new Date(String(end).replace(/-/g, '/')).getTime()
      if (isNaN(s) || isNaN(e) || e < s) {
        return '-'
      }
      return `${Math.round((e - s) / 1000)}s`
    }
  }
}
</script>

<style scoped>
.task-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.task-tip {
  margin-bottom: 12px;
}

.task-name {
  font-weight: 500;
}

.task-tag {
  margin-left: 6px;
}

.task-error-icon {
  margin-left: 6px;
  color: #f5222d;
}

.task-sub-text {
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
}

/* ===== 任务详情：本次命中的问题（方案A） ===== */
.detail-issues {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid #f0f0f0;
}

.detail-issues-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.detail-issues-title {
  font-weight: 500;
}

.detail-issues-stat {
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
}

.detail-issues-empty {
  margin-top: 8px;
  color: rgba(0, 0, 0, 0.45);
  font-size: 12px;
}

.c-green {
  color: #52c41a;
}

.c-orange {
  color: #fa8c16;
}
</style>
