<!--
  ResultCockpitView —— 管理端：成果管理驾驶舱
  ★ 与业务端「成果概览」同一数据底座（含草稿/下架，仅排除已删除）；
    差异在视角：这里额外下发「待发布 / 待完善」与「采集健康」，并提供刷新与导出
  ★ 数据来源：GET /result-cockpit/snapshot?perspective=ADMIN
  ★ 发布 / 下架后后端会自动让快照失效，也可点「刷新快照」立即重建
-->
<template>
  <div class="page-wrap cockpit-page">
    <!-- 顶部：标题 + 数据截至 + 操作 -->
    <div class="page-card cockpit-hero">
      <div class="hero-left">
        <h2 class="hero-title">成果管理驾驶舱</h2>
        <div class="hero-meta text-muted">
          数据截至 {{ model.statTime || '—' }}
          <a-tag v-if="model.stale" color="orange" style="margin-left: 6px">数据可能滞后</a-tag>
          <span v-if="model.snapshotNo" class="hero-snap">批次 {{ model.snapshotNo }}</span>
        </div>
      </div>
      <div class="hero-right">
        <a-button size="small" :loading="refreshing" @click="onRefresh">
          <a-icon type="reload" /> 刷新快照
        </a-button>
        <a-button size="small" type="primary" :loading="exporting" @click="onExport">
          <a-icon type="download" /> 导出报表
        </a-button>
      </div>
    </div>

    <a-alert v-if="errorMsg" type="error" show-icon :message="errorMsg" class="mb-md">
      <a-button slot="action" size="small" type="link" @click="loadAll">重试</a-button>
    </a-alert>

    <a-spin :spinning="loading">
      <!-- 待办提醒 -->
      <a-alert
        v-if="pendingPub > 0"
        type="warning"
        show-icon
        class="mb-md"
        :message="'有 ' + pendingPub + ' 条草稿待发布'"
        description="采集进来的成果默认是草稿，补全未映射字段后发布，业务端才能看到。"
      >
        <a-button slot="action" size="small" type="primary" ghost @click="goResult">去成果维护</a-button>
      </a-alert>

      <!-- KPI -->
      <div class="stat-cards">
        <div
          v-for="k in model.kpiList"
          :key="k.code"
          class="stat-card kpi-card kpi-card--clickable"
          :class="'kpi-card--' + k.tone"
          @click="onKpiClick(k)"
        >
          <div class="stat-value">{{ formatNum(k.value) }}</div>
          <div class="stat-label">{{ k.label }}<span class="kpi-unit">（{{ k.unit }}）</span></div>
        </div>
      </div>

      <!-- 第一行：趋势 + 类型 -->
      <a-row :gutter="16" class="chart-row">
        <a-col :span="16">
          <div class="page-card chart-card">
            <div class="section-title">
              <span class="section-bar"></span>
              <span>月度新增趋势（近 24 个月）</span>
              <span class="text-muted card-tip">含草稿</span>
            </div>
            <CockpitChart :option="trendOption" :empty="!model.trend.length" height="268px" empty-text="暂无趋势数据" />
          </div>
        </a-col>
        <a-col :span="8">
          <div class="page-card chart-card">
            <div class="section-title">
              <span class="section-bar"></span>
              <span>成果类型分布</span>
            </div>
            <CockpitChart :option="categoryOption" :empty="!model.category.length" height="268px" empty-text="暂无数据" />
          </div>
        </a-col>
      </a-row>

      <!-- 第二行：年度 + 单位 Top + 负责人 Top -->
      <a-row :gutter="16" class="chart-row">
        <a-col :span="8">
          <div class="page-card chart-card">
            <div class="section-title"><span class="section-bar"></span><span>年度分布</span></div>
            <CockpitChart
              :option="yearOption"
              :empty="!model.year.length"
              height="248px"
              empty-text="暂无数据"
              @item-click="p => onChartClick('yearNo', p)"
            />
          </div>
        </a-col>
        <a-col :span="8">
          <div class="page-card chart-card">
            <div class="section-title"><span class="section-bar"></span><span>主承单位 TOP10</span></div>
            <CockpitChart
              :option="orgOption"
              :empty="!model.org.length"
              height="248px"
              empty-text="暂无数据"
              @item-click="p => onChartClick('ownerOrg', p)"
            />
          </div>
        </a-col>
        <a-col :span="8">
          <div class="page-card chart-card">
            <div class="section-title"><span class="section-bar"></span><span>负责人 TOP10</span></div>
            <CockpitChart
              :option="ownerOption"
              :empty="!model.owner.length"
              height="248px"
              empty-text="暂无数据"
              @item-click="p => onChartClick('ownerUser', p)"
            />
          </div>
        </a-col>
      </a-row>

      <!-- 第三行：数据质量 -->
      <a-row :gutter="16" class="chart-row">
        <a-col :span="8">
          <div class="page-card chart-card">
            <div class="section-title"><span class="section-bar"></span><span>关键字段完整度</span></div>
            <div class="bar-list">
              <div v-for="q in model.quality" :key="q.key" class="bar-item">
                <div class="bar-head">
                  <span class="bar-label">{{ q.label }}</span>
                  <span class="bar-value">{{ q.filled }} / {{ q.total }}（{{ q.rate }}%）</span>
                </div>
                <div class="bar-track">
                  <div class="bar-fill" :class="rateClass(q.rate)" :style="{ width: q.rate + '%' }"></div>
                </div>
              </div>
              <a-empty v-if="!model.quality.length" description="暂无数据" />
            </div>
          </div>
        </a-col>

        <a-col :span="8">
          <div class="page-card chart-card">
            <div class="section-title"><span class="section-bar"></span><span>成果来源构成</span></div>
            <div class="bar-list">
              <div v-for="s in model.sourceMix" :key="s.key" class="bar-item">
                <div class="bar-head">
                  <span class="bar-label">{{ s.label }}</span>
                  <span class="bar-value">{{ s.value }} 条（{{ percent(s.value) }}%）</span>
                </div>
                <div class="bar-track">
                  <div
                    class="bar-fill"
                    :class="s.key === 'SYNC' ? 'bar-fill--cyan' : 'bar-fill--blue'"
                    :style="{ width: percent(s.value) + '%' }"
                  ></div>
                </div>
              </div>
              <a-empty v-if="!model.sourceMix.length" description="暂无数据" />
            </div>
          </div>
        </a-col>

        <a-col :span="8">
          <div class="page-card chart-card">
            <div class="section-title"><span class="section-bar"></span><span>采集健康</span></div>
            <div class="health-list">
              <div class="health-row">
                <span class="health-label">近 {{ failDays }} 日失败</span>
                <a-tag :color="failedRecent > 0 ? 'red' : 'green'">{{ failedRecent }} 次</a-tag>
              </div>
              <div class="health-row">
                <span class="health-label">上次成功同步</span>
                <span class="health-value">{{ health.lastSuccessTime || '—' }}</span>
              </div>
              <div class="health-row">
                <span class="health-label">上次执行（含失败）</span>
                <span class="health-value">{{ health.lastRunTime || '—' }}</span>
              </div>
            </div>
            <a-empty v-if="!model.syncHealth" description="暂无同步记录" />
          </div>
        </a-col>
      </a-row>

      <!-- 最近更新（表格式分列） -->
      <div class="page-card chart-card recent-card">
        <div class="section-title">
          <span class="section-bar"></span>
          <span>最近更新</span>
          <a-button type="link" size="small" @click="goDetail(null)">查看全部</a-button>
        </div>
        <div v-if="model.recent.length" class="recent-table">
          <div class="recent-head">
            <span
              class="th-sort"
              :class="{ 'th-sort--active': recentSort.key === 'resultName' }"
              @click="toggleRecentSort('resultName')"
            >
              成果名称
              <a-icon :type="sortIcon('resultName')" />
            </span>
            <span>成果编号</span>
            <span>状态</span>
            <span>主承单位</span>
            <span
              class="th-sort ta-r"
              :class="{ 'th-sort--active': recentSort.key === 'updateTime' }"
              @click="toggleRecentSort('updateTime')"
            >
              更新时间
              <a-icon :type="sortIcon('updateTime')" />
            </span>
          </div>
          <div v-for="item in recentRows" :key="item.id" class="recent-row" @click="goDetail(item)">
            <span class="recent-name" :title="item.resultName">
              <i class="recent-dot" :style="{ background: catDotColor(item) }" :title="item.categoryName || ''"></i>{{ item.resultName }}
            </span>
            <span class="recent-code" :title="item.resultCode">{{ item.resultCode || '—' }}</span>
            <span>
              <a-tag :color="statusColor(item.status)">{{ statusText(item.status) }}</a-tag>
            </span>
            <span class="recent-text" :title="item.ownerOrg">{{ item.ownerOrg || '—' }}</span>
            <span class="recent-time ta-r">{{ item.updateTime }}</span>
          </div>
        </div>
        <a-empty v-else description="暂无成果数据" />
      </div>

      <!-- 种类卡片 -->
      <div class="page-card chart-card">
        <div class="section-title">
          <span class="section-bar"></span>
          <span>按成果种类浏览（末级）</span>
          <span class="text-muted card-tip">共 {{ model.category.length }} 个类型 · 含草稿</span>
        </div>
        <div v-if="model.category.length" class="category-cards">
          <div
            v-for="card in model.category"
            :key="card.id"
            class="category-card"
            :class="{ 'category-card--empty': !card.value }"
            @click="goResult"
          >
            <div class="category-icon"><svg-icon icon-class="folder" /></div>
            <div class="category-name">{{ card.name }}</div>
            <div class="category-desc">
              <span class="category-count">{{ card.value }}</span> 条
              <a-tag v-if="card.kind === 'SELF'" color="orange" style="margin-left: 4px">本级</a-tag>
            </div>
          </div>
        </div>
        <a-empty v-else description="尚未配置成果种类" />
      </div>
    </a-spin>
  </div>
</template>

<script>
import CockpitChart from '../components/CockpitChart.vue'
import resultCockpitService, { PERSPECTIVE } from '../data/resultCockpitService'
import { buildTrendOption, buildCategoryOption, buildYearOption, buildRankOption } from '../utils/cockpitOptions'

/** 类型色点调色板：按 categoryId 稳定取色，同一类型任何页面颜色一致 */
const CAT_DOT_COLORS = [
  '#2563EB', '#06B6D4', '#8B5CF6', '#10B981',
  '#F59E0B', '#EF4444', '#EC4899', '#14B8A6'
]

const EMPTY_MODEL = {
  perspective: PERSPECTIVE.ADMIN,
  snapshotNo: '',
  statTime: '',
  stale: false,
  kpi: {},
  kpiList: [],
  category: [],
  year: [],
  trend: [],
  org: [],
  owner: [],
  quality: [],
  sourceMix: [],
  recent: [],
  syncHealth: null
}

export default {
  name: 'ResultCockpitView',
  components: { CockpitChart },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      loading: false,
      refreshing: false,
      exporting: false,
      errorMsg: '',
      model: Object.assign({}, EMPTY_MODEL),
      // 最近更新排序：默认按更新时间倒序（与后端返回顺序一致）
      recentSort: { key: 'updateTime', dir: 'desc' }
    }
  },
  computed: {
    /** 最近更新排序副本（只有 10 行，前端排序即可） */
    recentRows() {
      const rows = (this.model.recent || []).slice()
      const key = this.recentSort.key
      const dir = this.recentSort.dir === 'asc' ? 1 : -1
      rows.sort((a, b) => {
        const va = a[key] == null ? '' : String(a[key])
        const vb = b[key] == null ? '' : String(b[key])
        return dir * va.localeCompare(vb, 'zh-Hans-CN')
      })
      return rows
    },
    trendOption() {
      return buildTrendOption(this.model.trend)
    },
    categoryOption() {
      return buildCategoryOption(this.model.category)
    },
    yearOption() {
      return buildYearOption(this.model.year)
    },
    orgOption() {
      return buildRankOption((this.model.org || []).slice(0, 10), { color: '#06B6D4' })
    },
    ownerOption() {
      return buildRankOption((this.model.owner || []).slice(0, 10), { color: '#8B5CF6' })
    },
    pendingPub() {
      return (this.model.kpi && this.model.kpi.PENDING_PUB) || 0
    },
    health() {
      return this.model.syncHealth || {}
    },
    failedRecent() {
      return this.health.failedRecent || 0
    },
    failDays() {
      return this.health.failDays || 7
    },
    sourceTotal() {
      return (this.model.sourceMix || []).reduce((s, x) => s + x.value, 0)
    }
  },
  created() {
    this.loadAll()
  },
  methods: {
    /** 表头点击排序：同一列切换升降序，换列默认升序 */
    toggleRecentSort(key) {
      if (this.recentSort.key === key) {
        this.recentSort.dir = this.recentSort.dir === 'asc' ? 'desc' : 'asc'
      } else {
        this.recentSort.key = key
        this.recentSort.dir = 'asc'
      }
    },
    sortIcon(key) {
      if (this.recentSort.key !== key) return 'caret-down'
      return this.recentSort.dir === 'asc' ? 'caret-up' : 'caret-down'
    },
    /** 类型色点：按 categoryId 做稳定散列取色 */
    catDotColor(item) {
      const key = String((item && (item.categoryId || item.categoryName)) || '')
      let h = 0
      for (let i = 0; i < key.length; i++) {
        h = (h * 31 + key.charCodeAt(i)) >>> 0
      }
      return CAT_DOT_COLORS[h % CAT_DOT_COLORS.length]
    },
    async loadAll() {
      this.loading = true
      this.errorMsg = ''
      try {
        this.apply(await resultCockpitService.snapshot(PERSPECTIVE.ADMIN))
      } catch (e) {
        this.errorMsg = '驾驶舱数据加载失败，请稍后重试'
        this.model = Object.assign({}, EMPTY_MODEL)
      } finally {
        this.loading = false
      }
    },
    apply(data) {
      this.model = data ? resultCockpitService.toModel(data) : Object.assign({}, EMPTY_MODEL)
    },
    async onRefresh() {
      this.refreshing = true
      try {
        this.apply(await resultCockpitService.refresh(PERSPECTIVE.ADMIN))
        this.$message.success('快照已刷新')
      } catch (e) {
        // request.js 已提示
      } finally {
        this.refreshing = false
      }
    },
    async onExport() {
      this.exporting = true
      try {
        await resultCockpitService.exportXlsx(PERSPECTIVE.ADMIN)
        this.$message.success('导出成功')
      } catch (e) {
        if (e && e.__rsBiz) this.$message.error(e.message)
      } finally {
        this.exporting = false
      }
    },
    goResult() {
      this.$emit('navigate', { path: 'admin-result' })
    },
    /** 图表点击 → 带维度筛选进「成果维护」 */
    onChartClick(field, p) {
      if (!p || !p.name) return
      const params = {}
      params[field] = p.name
      this.drillToList(params)
    },
    /** KPI 点击：待发布/待完善 走对应筛选，其余看全部 */
    onKpiClick(k) {
      if (!k) return
      if (k.code === 'PENDING_PUB') {
        this.drillToList({ status: 'DRAFT' })
        return
      }
      if (k.code === 'PENDING_FILL') {
        this.drillToList({ incompleteOnly: true })
        return
      }
      this.drillToList({})
    },
    drillToList(params) {
      this.$emit('navigate', { path: 'admin-result', params: params || {} })
    },
    goDetail(item) {
      if (!item || !item.id) {
        this.goResult()
        return
      }
      this.$emit('navigate', { path: 'result-detail', params: { resultId: item.id } })
    },
    percent(v) {
      if (!this.sourceTotal) return 0
      return Math.round((v / this.sourceTotal) * 1000) / 10
    },
    rateClass(rate) {
      if (rate >= 90) return 'bar-fill--green'
      if (rate >= 60) return 'bar-fill--amber'
      return 'bar-fill--red'
    },
    formatNum(v) {
      const n = Number(v || 0)
      return n >= 10000 ? (n / 10000).toFixed(1) + '万' : String(n)
    },
    statusText(s) {
      if (s === 'PUBLISHED') return '已发布'
      if (s === 'UNPUBLISHED') return '已下架'
      return '草稿'
    },
    /** 草稿返回 ''（不传 color），避免 antdv 的 has-color 白字白底 */
    statusColor(s) {
      if (s === 'PUBLISHED') return 'green'
      if (s === 'UNPUBLISHED') return 'orange'
      return ''
    },
    reload() {
      this.loadAll()
    }
  }
}
</script>

<style scoped lang="less">
@import '../styles/variables.less';

.cockpit-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: @space-lg;
  margin-bottom: @space-lg;
  padding: @space-lg @space-xl;

  .hero-title {
    margin: 0;
    font-size: @font-size-h2;
    font-weight: @font-weight-semibold;
    color: @text-color;
  }

  .hero-meta {
    font-size: @font-size-sm;
    margin-top: 2px;
  }

  .hero-snap {
    margin-left: @space-md;
    font-family: @font-family-data;
  }

  .hero-right {
    display: flex;
    gap: @space-sm;
    flex: none;
  }
}

/* KPI 卡 */
.kpi-card {
  cursor: default;
  border-top: 3px solid @brand-primary;

  /* 可点击下钻的 KPI 卡 */
  &.kpi-card--clickable {
    cursor: pointer;
    transition: box-shadow @animation-duration @animation-ease;

    &:hover {
      box-shadow: 0 4px 16px rgba(15, 23, 42, 0.12);
    }
  }

  .kpi-unit {
    font-size: @font-size-sm;
    color: @text-color-disabled;
  }
}

.kpi-card--blue { border-top-color: @brand-primary; }
.kpi-card--cyan { border-top-color: @accent-cyan; }
.kpi-card--purple { border-top-color: @accent-purple; }
.kpi-card--green { border-top-color: @success-color; }
.kpi-card--amber { border-top-color: @warning-color; }
.kpi-card--red { border-top-color: @error-color; }

.chart-row {
  margin-bottom: @space-lg;
}

.chart-card {
  height: 100%;
}

.card-tip {
  margin-left: auto;
  font-weight: @font-weight-regular;
  font-size: @font-size-sm;
}

/* 进度条组 */
.bar-list {
  padding-top: @space-sm;
}

.bar-item {
  margin-bottom: @space-md;

  .bar-head {
    display: flex;
    justify-content: space-between;
    font-size: @font-size-body;
    margin-bottom: 4px;
  }

  .bar-label { color: @text-color-secondary; }

  .bar-value {
    color: @text-color-muted;
    font-family: @font-family-data;
    font-size: @font-size-sm;
  }

  .bar-track {
    height: 6px;
    background: @bg-color-secondary;
    border-radius: 3px;
    overflow: hidden;
  }

  .bar-fill {
    height: 100%;
    border-radius: 3px;
    transition: width @animation-duration @animation-ease;
  }

  .bar-fill--blue { background: @brand-primary; }
  .bar-fill--cyan { background: @accent-cyan; }
  .bar-fill--green { background: @success-color; }
  .bar-fill--amber { background: @warning-color; }
  .bar-fill--red { background: @error-color; }
}

/* 采集健康 */
.health-list {
  padding: @space-sm 0;
}

.health-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px dashed @border-color-split;

  &:last-child { border-bottom: none; }

  .health-label { color: @text-color-secondary; }

  .health-value {
    font-family: @font-family-data;
    font-size: @font-size-sm;
    color: @text-color-muted;
  }
}

/* 最近更新 */
.recent-list {
  display: flex;
  flex-direction: column;
}

.recent-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: @space-md;
  padding: 9px 4px;
  border-bottom: 1px dashed @border-color-split;
  cursor: pointer;

  &:last-child { border-bottom: none; }
  &:hover { background: @brand-primary-bg; }

  .recent-main {
    display: flex;
    align-items: center;
    gap: @space-sm;
    min-width: 0;
  }

  .recent-name {
    font-weight: @font-weight-medium;
    color: @text-color;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .recent-code {
    font-family: @font-family-data;
    font-size: @font-size-sm;
  }

  .recent-meta {
    display: flex;
    align-items: center;
    gap: @space-md;
    font-size: @font-size-sm;
    flex: none;
  }

  .recent-time { font-family: @font-family-data; }
}

/* 种类卡片 */
.cockpit-page .category-cards {
  .category-card {
    flex: 0 0 auto;
    width: 180px;
    text-align: center;
    padding: @space-lg @space-md;
  }

  .category-count {
    font-family: @font-family-data;
    font-size: @font-size-h2;
    font-weight: @font-weight-semibold;
    color: @brand-primary;
  }

  .category-card--empty {
    opacity: 0.55;

    .category-count { color: @text-color-disabled; }
  }
}

/* ============================================================
   视觉重构（2026-11-04）—— 与业务端「成果概览」共用同一套卡片系统
   ============================================================ */
.cockpit-page {
  /* ---- 卡片基线：白底 + 边框 + 轻阴影 ---- */
  .page-card {
    background: @bg-color;
    border: 1px solid @border-color;
    border-radius: 12px;
    box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04), 0 2px 8px rgba(16, 24, 40, 0.05);
  }

  /* ---- 行间距 + 同行等高 ---- */
  .chart-row {
    margin-bottom: 16px;

    > .ant-col { display: flex; }
  }

  .chart-card {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  /* ---- 卡片标题栏 ---- */
  .section-title {
    display: flex;
    align-items: center;
    gap: 8px;
    padding-bottom: 12px;
    margin-bottom: 14px;
    border-bottom: 1px solid @border-color-split;
    font-size: 15px;
    font-weight: 600;
    color: @text-color;
  }

  .section-bar {
    width: 3px;
    height: 14px;
    border-radius: 2px;
    background: @brand-primary;
  }

  .card-tip {
    margin-left: auto;
    font-size: 12px;
    font-weight: 400;
    color: @text-color-muted;
  }

  /* ---- KPI ---- */
  .stat-cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(168px, 1fr));
    gap: 16px;
    margin-bottom: 16px;
  }

  .stat-card {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-height: 92px;
    padding: 18px 20px;
    background: @bg-color;
    border: 1px solid @border-color;
    border-radius: 12px;
    box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04);
  }

  .stat-value {
    font-size: 28px;
    font-weight: 600;
    line-height: 1.15;
    color: @text-color;
    font-variant-numeric: tabular-nums;
  }

  .stat-label {
    margin-top: 6px;
    font-size: 13px;
    color: @text-color-secondary;
  }

  /* KPI 顶部色条：在 .stat-card 的边框之后声明，保证 3px 与配色不被覆盖 */
  .kpi-card {
    border-top-width: 3px;
    border-top-style: solid;
  }

  .kpi-card--blue   { border-top-color: @brand-primary; }
  .kpi-card--cyan   { border-top-color: #06B6D4; }
  .kpi-card--purple { border-top-color: #8B5CF6; }
  .kpi-card--green  { border-top-color: @success-color; }
  .kpi-card--amber  { border-top-color: @warning-color; }
  .kpi-card--red    { border-top-color: @error-color; }

  .kpi-card--clickable {
    cursor: pointer;

    &:hover { box-shadow: 0 6px 16px rgba(15, 23, 42, 0.12); }
  }

  /* ---- 进度条：统一品牌蓝 ---- */
  .bar-item {
    margin-bottom: 18px;

    &:last-child { margin-bottom: 0; }
  }

  .bar-head {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 6px;
  }

  .bar-label { font-size: 13px; color: @text-color-secondary; }

  .bar-value {
    font-size: 12px;
    color: @text-color-muted;
    font-variant-numeric: tabular-nums;
  }

  .bar-track {
    height: 8px;
    background: @bg-color-secondary;
    border-radius: 4px;
    overflow: hidden;
  }

  .bar-fill {
    height: 100%;
    border-radius: 4px;
    background: linear-gradient(90deg, lighten(@brand-primary, 12%), @brand-primary) !important;
    transition: width 0.4s ease;
  }

  /* ---- 采集健康 ---- */
  .health-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 11px 0;
    border-bottom: 1px solid @border-color-split;

    &:last-child { border-bottom: none; }
  }

  .health-label { font-size: 13px; color: @text-color-secondary; }

  .health-value {
    font-size: 12px;
    color: @text-color-muted;
    font-variant-numeric: tabular-nums;
  }

  /* ---- 最近更新 ---- */
  .recent-item {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 20px;
    padding: 11px 6px;
    border-bottom: 1px solid @border-color-split;

    &:last-child { border-bottom: none; }
    &:hover { background: @brand-primary-bg; }
  }

  .recent-main {
    display: flex;
    align-items: baseline;
    gap: 10px;
    min-width: 0;
  }

  .recent-name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .recent-code {
    flex: none;
    white-space: nowrap;
    font-size: 12px;
    color: @text-color-muted;
    font-family: @font-family-data;
  }

  .recent-meta {
    display: flex;
    align-items: center;
    gap: 14px;
    flex: none;

    .ant-tag { margin: 0; }
  }

  .recent-time {
    font-size: 12px;
    color: @text-color-muted;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  /* ---- 种类卡片 ---- */
  .category-cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(164px, 1fr));
    gap: 12px;
  }

  .category-card {
    width: auto;
    padding: 18px 12px;
    text-align: center;
    background: @bg-color;
    border: 1px solid @border-color;
    border-radius: 10px;
    cursor: pointer;
    transition: border-color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;

    &:hover {
      border-color: @brand-primary;
      box-shadow: 0 6px 16px rgba(37, 99, 235, 0.12);
      transform: translateY(-2px);
    }
  }

  .category-name {
    margin: 8px 0 6px;
    font-size: 13px;
    color: @text-color-secondary;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .category-count {
    font-size: 20px;
    font-weight: 600;
    color: @brand-primary;
  }

  .category-card--empty {
    opacity: 1;
    background: @bg-color-secondary;

    .category-count { color: @text-color-disabled; }
  }

  /* ============================================================
     最近更新：表格式分列（管理端多一列「状态」）
     ============================================================ */
  .recent-card {
    margin-bottom: 16px; /* 与下方种类卡片拉开距离，边界清晰 */
  }

  .recent-table {
    width: 100%;
  }

  .recent-head,
  .recent-row {
    display: grid;
    grid-template-columns:
      minmax(0, 1fr)   /* 成果名称（含类型色点） */
      126px            /* 成果编号 */
      82px             /* 状态 */
      150px            /* 主承单位 */
      148px;           /* 更新时间 */
    align-items: center;
    gap: 16px;
    padding: 0 6px;
  }

  /* 类型色点：替代原先右侧的蓝色类型标签 */
  .recent-dot {
    display: inline-block;
    width: 6px;
    height: 6px;
    margin-right: 8px;
    border-radius: 50%;
    vertical-align: middle;
    position: relative;
    top: -1px;
  }

  /* 可排序表头 */
  .th-sort {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    cursor: pointer;
    user-select: none;
    transition: color 0.16s ease;

    .anticon {
      font-size: 11px;
      opacity: 0.35;
    }

    &:hover {
      color: @brand-primary;
    }
  }

  .th-sort--active {
    color: @brand-primary;

    .anticon {
      opacity: 1;
    }
  }

  .recent-head {
    height: 36px;
    margin-bottom: 2px;
    background: @bg-color-table-header;
    border-radius: 6px;
    font-size: 12px;
    font-weight: 600;
    color: @text-color-muted;
  }

  .recent-row {
    height: 42px;
    border-bottom: 1px solid @border-color-split;
    cursor: pointer;
    transition: background 0.16s ease;

    &:last-child { border-bottom: none; }
    &:hover { background: @brand-primary-bg; }
  }

  .recent-head > span,
  .recent-row > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }

  .recent-name { font-size: 13px; color: @text-color; }

  .recent-code {
    font-family: @font-family-data;
    font-size: 12px;
    color: @text-color-muted;
  }

  .recent-cat .ant-tag {
    margin: 0;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    vertical-align: middle;
  }

  .recent-text { font-size: 12px; color: @text-color-secondary; }

  .recent-time {
    font-size: 12px;
    color: @text-color-muted;
    font-variant-numeric: tabular-nums;
  }

  .cell-empty { color: @text-color-disabled; }

  .ta-r { text-align: right; }
}
</style>
