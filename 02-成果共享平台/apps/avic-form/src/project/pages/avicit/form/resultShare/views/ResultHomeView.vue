<!--
  ResultHomeView —— 业务端：成果概览（原「成果查询」首页改造）
  ★ 定位：一屏看全局（家底 / 结构 / 趋势 / 最近更新）+ 逐级下钻到成果列表
  ★ 数据来源：GET /result-cockpit/snapshot?perspective=BUSINESS（预聚合快照，一次请求）
  ★ 口径：含草稿与已下架（仅排除已删除），与「成果维护」计数一致；
    「本年新增」与「月度趋势」同源于后端 EFFECTIVE_TIME，两者在结构上不会不一致
-->
<template>
  <div class="page-wrap overview-page">
    <!-- ===== 顶部：标题 / 数据截至 / 检索 / 导出 ===== -->
    <div class="home-hero">
      <div class="hero-head">
        <div>
          <h1 class="hero-title">成果概览</h1>
          <p class="hero-sub">按成果编号 / 名称 / 负责人检索，或从下方图表与种类卡片逐级下钻</p>
        </div>
        <div class="hero-side">
          <div class="hero-meta">
            数据截至 {{ model.statTime || '—' }}
            <a-tag v-if="model.stale" color="orange" style="margin-left: 6px">数据可能滞后</a-tag>
          </div>
          <a-button class="hero-btn" size="small" :loading="exporting" @click="onExport">
            <a-icon type="download" /> 导出报表
          </a-button>
        </div>
      </div>
      <div class="hero-search">
        <a-input-search
          v-model="keyword"
          placeholder="请输入成果编号、名称或负责人"
          size="large"
          enter-button="检索"
          @search="onSearch"
        />
      </div>
    </div>

    <a-alert v-if="errorMsg" type="error" show-icon :message="errorMsg" class="mb-md">
      <a-button slot="action" size="small" type="link" @click="loadAll">重试</a-button>
    </a-alert>

    <a-spin :spinning="loading">
      <!-- ===== KPI ===== -->
      <div class="stat-cards">
        <div
          v-for="k in model.kpiList"
          :key="k.code"
          class="stat-card kpi-card"
          :class="'kpi-card--' + k.tone"
          @click="onKpiClick(k)"
        >
          <div class="stat-value">{{ formatNum(k.value) }}</div>
          <div class="stat-label">{{ k.label }}<span class="kpi-unit">（{{ k.unit }}）</span></div>
        </div>
      </div>

      <!-- ===== 第一行：趋势 + 类型分布 ===== -->
      <a-row :gutter="16" class="chart-row">
        <a-col :span="16">
          <div class="page-card chart-card">
            <div class="section-title">
              <span class="section-bar"></span>
              <span>月度新增趋势（近 24 个月）</span>
              <span class="text-muted card-tip">实线=当月新增，虚线=累计</span>
            </div>
            <CockpitChart
              :option="trendOption"
              :empty="!model.trend.length"
              height="268px"
              empty-text="暂无趋势数据"
            />
          </div>
        </a-col>
        <a-col :span="8">
          <div class="page-card chart-card">
            <div class="section-title">
              <span class="section-bar"></span>
              <span>成果类型分布</span>
            </div>
            <CockpitChart
              :option="categoryOption"
              :empty="!model.category.length"
              height="268px"
              empty-text="暂无成果数据"
              @item-click="onCategorySliceClick"
            />
          </div>
        </a-col>
      </a-row>

      <!-- ===== 第二行：年度 + 完整度 + 来源 ===== -->
      <a-row :gutter="16" class="chart-row">
        <a-col :span="8">
          <div class="page-card chart-card">
            <div class="section-title">
              <span class="section-bar"></span>
              <span>年度分布</span>
            </div>
            <CockpitChart
              :option="yearOption"
              :empty="!model.year.length"
              height="240px"
              empty-text="暂无年度数据"
              @item-click="onYearClick"
            />
          </div>
        </a-col>

        <a-col :span="8">
          <div class="page-card chart-card">
            <div class="section-title">
              <span class="section-bar"></span>
              <span>关键字段完整度</span>
            </div>
            <div class="bar-list">
              <div v-for="q in model.quality" :key="q.key" class="bar-item">
                <div class="bar-head">
                  <span class="bar-label">{{ q.label }}</span>
                  <span class="bar-value">{{ q.filled }} / {{ q.total }}（{{ q.rate }}%）</span>
                </div>
                <div class="bar-track">
                  <div class="bar-fill" :style="{ width: q.rate + '%' }" :class="rateClass(q.rate)"></div>
                </div>
              </div>
              <a-empty v-if="!model.quality.length" description="暂无数据" />
            </div>
          </div>
        </a-col>

        <a-col :span="8">
          <div class="page-card chart-card">
            <div class="section-title">
              <span class="section-bar"></span>
              <span>成果来源构成</span>
            </div>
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
      </a-row>

      <!-- ===== 第三行：最近更新（表格式分列） ===== -->
      <div class="page-card chart-card recent-card">
        <div class="section-title">
          <span class="section-bar"></span>
          <span>最近更新</span>
          <a-button type="link" size="small" @click="goList()">查看全部</a-button>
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
            <span>主承单位</span>
            <span>负责人</span>
            <span
              class="th-sort ta-r"
              :class="{ 'th-sort--active': recentSort.key === 'updateTime' }"
              @click="toggleRecentSort('updateTime')"
            >
              更新时间
              <a-icon :type="sortIcon('updateTime')" />
            </span>
          </div>
          <div
            v-for="item in recentRows"
            :key="item.id"
            class="recent-row"
            @click="goDetail(item)"
          >
            <span class="recent-name" :title="item.resultName">
              <i class="recent-dot" :style="{ background: catDotColor(item) }" :title="item.categoryName || ''"></i>{{ item.resultName }}
            </span>
            <span class="recent-code" :title="item.resultCode">{{ item.resultCode || '—' }}</span>
            <span class="recent-text" :title="item.ownerOrg">{{ item.ownerOrg || '—' }}</span>
            <span class="recent-text" :title="item.ownerUser">{{ item.ownerUser || '—' }}</span>
            <span class="recent-time ta-r">{{ item.updateTime }}</span>
          </div>
        </div>
        <a-empty v-else description="暂无成果数据" />
      </div>

      <!-- ===== 第四行：末级成果种类卡片 ===== -->
      <div class="page-card chart-card">
        <div class="section-title">
          <span class="section-bar"></span>
          <span>按成果种类浏览（末级）</span>
          <span class="text-muted card-tip">共 {{ model.category.length }} 个类型 · 含草稿</span>
          <a-button
            v-if="model.category.length > CARD_LIMIT"
            type="link"
            size="small"
            @click="allCategoryVisible = true"
          >全部 {{ model.category.length }} 个种类</a-button>
        </div>

        <div v-if="categoryCards.length" class="category-cards">
          <div
            v-for="card in categoryCards"
            :key="card.id"
            class="category-card"
            :class="{ 'category-card--empty': !card.value }"
            :title="card.name + '：' + card.value + ' 条'"
            @click="goList(card.id)"
          >
            <div class="category-icon"><svg-icon icon-class="folder" /></div>
            <div class="category-name">{{ card.name }}</div>
            <div class="category-desc">
              <span class="category-count">{{ card.value }}</span> 条
              <a-tag v-if="card.kind === 'SELF'" color="orange" style="margin-left: 4px">本级</a-tag>
            </div>
          </div>
        </div>
        <a-empty v-else description="尚未配置成果种类">
          <a-button v-if="platform === 'admin'" type="primary" @click="$emit('navigate', { path: 'admin-category' })">
            去配置种类
          </a-button>
        </a-empty>
      </div>
    </a-spin>

    <!-- 全部种类 -->
    <a-modal v-model="allCategoryVisible" title="全部成果种类（末级）" :footer="null" :width="760">
      <div class="category-cards category-cards--modal">
        <div
          v-for="card in model.category"
          :key="card.id"
          class="category-card"
          @click="goList(card.id)"
        >
          <div class="category-name">{{ card.name }}</div>
          <div class="category-desc">
            <span class="category-count">{{ card.value }}</span> 条
            <a-tag v-if="card.kind === 'SELF'" color="orange" style="margin-left: 4px">本级</a-tag>
          </div>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script>
import CockpitChart from '../components/CockpitChart.vue'
import resultCockpitService, { CHART_COLORS, PERSPECTIVE } from '../data/resultCockpitService'

/**
 * 种类卡片上限：默认全部平铺（末级种类通常 10~30 个），
 * 超过 24 个才收进弹层，避免底部长得离谱
 */
const CARD_LIMIT = 24

/** 类型色点调色板：按 categoryId 稳定取色，同一类型任何页面颜色一致 */
const CAT_DOT_COLORS = [
  '#2563EB', '#06B6D4', '#8B5CF6', '#10B981',
  '#F59E0B', '#EF4444', '#EC4899', '#14B8A6'
]

const EMPTY_MODEL = {
  perspective: PERSPECTIVE.BUSINESS,
  snapshotNo: '',
  statTime: '',
  stale: false,
  kpi: {},
  kpiList: [],
  category: [],
  year: [],
  trend: [],
  quality: [],
  sourceMix: [],
  recent: []
}

export default {
  name: 'ResultHomeView',
  components: { CockpitChart },
  props: {
    pageParams: { type: Object, default: () => ({}) },
    platform: { type: String, default: 'business' }
  },
  data() {
    return {
      CARD_LIMIT,
      keyword: '',
      loading: false,
      exporting: false,
      errorMsg: '',
      model: Object.assign({}, EMPTY_MODEL),
      allCategoryVisible: false,
      // 最近更新排序：默认按更新时间倒序（与后端返回顺序一致）
      recentSort: { key: 'updateTime', dir: 'desc' }
    }
  },
  computed: {
    /**
     * 最近更新排序副本。
     * 只有 10 行，纯前端排序即可，不必为排序再打一次后端。
     */
    recentRows() {
      const rows = (this.model.recent || []).slice()
      const key = this.recentSort.key
      const dir = this.recentSort.dir === 'asc' ? 1 : -1
      rows.sort((a, b) => {
        const va = a[key] == null ? '' : String(a[key])
        const vb = b[key] == null ? '' : String(b[key])
        // 名称按中文排序；时间字符串格式统一，字典序即可
        return dir * va.localeCompare(vb, 'zh-Hans-CN')
      })
      return rows
    },
    /** 首页只展示 Top N（后端已按数量倒序） */
    categoryCards() {
      return this.model.category.slice(0, CARD_LIMIT)
    },
    /** 图表：类型分布（环形） */
    categoryOption() {
      if (!this.model.category.length) return null
      return {
        color: CHART_COLORS,
        tooltip: { trigger: 'item', formatter: '{b}<br/>{c} 条（{d}%）' },
        legend: {
          type: 'scroll',
          orient: 'vertical',
          right: 4,
          top: 10,
          bottom: 10,
          itemWidth: 10,
          itemHeight: 10,
          textStyle: { fontSize: 11, color: '#475569' }
        },
        series: [{
          type: 'pie',
          radius: ['46%', '70%'],
          center: ['32%', '50%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: '#fff', borderWidth: 2 },
          label: { show: false },
          data: this.model.category.map(c => ({ name: c.name, value: c.value, id: c.id }))
        }]
      }
    },
    /** 图表：年度分布（柱） */
    yearOption() {
      if (!this.model.year.length) return null
      return {
        grid: { left: 8, right: 12, top: 20, bottom: 8, containLabel: true },
        tooltip: { trigger: 'axis' },
        xAxis: {
          type: 'category',
          data: this.model.year.map(y => y.label),
          axisLine: { lineStyle: { color: '#E2E8F0' } },
          axisTick: { show: false },
          axisLabel: { fontSize: 11, color: '#64748B' }
        },
        yAxis: {
          type: 'value',
          splitLine: { lineStyle: { color: '#F1F5F9' } },
          axisLabel: { fontSize: 11, color: '#94A3B8' }
        },
        series: [{
          type: 'bar',
          barMaxWidth: 28,
          data: this.model.year.map(y => y.value),
          itemStyle: { color: '#2563EB', borderRadius: [4, 4, 0, 0] }
        }]
      }
    },
    /** 图表：月度趋势（新增面积线 + 累计虚线） */
    trendOption() {
      if (!this.model.trend.length) return null
      const months = this.model.trend.map(t => t.month)
      return {
        tooltip: { trigger: 'axis' },
        legend: { data: ['当月新增', '累计'], right: 8, top: 0, itemWidth: 12, textStyle: { fontSize: 11, color: '#475569' } },
        grid: { left: 8, right: 12, top: 36, bottom: 8, containLabel: true },
        xAxis: {
          type: 'category',
          data: months,
          boundaryGap: false,
          axisLine: { lineStyle: { color: '#E2E8F0' } },
          axisTick: { show: false },
          axisLabel: { fontSize: 11, color: '#64748B' }
        },
        yAxis: [
          {
            type: 'value',
            name: '新增',
            nameTextStyle: { fontSize: 10, color: '#94A3B8' },
            splitLine: { lineStyle: { color: '#F1F5F9' } },
            axisLabel: { fontSize: 11, color: '#94A3B8' }
          },
          {
            type: 'value',
            name: '累计',
            nameTextStyle: { fontSize: 10, color: '#94A3B8' },
            splitLine: { show: false },
            axisLabel: { fontSize: 11, color: '#94A3B8' }
          }
        ],
        series: [
          {
            name: '当月新增',
            type: 'line',
            smooth: true,
            data: this.model.trend.map(t => t.add),
            lineStyle: { color: '#2563EB', width: 2 },
            itemStyle: { color: '#2563EB' },
            areaStyle: {
              color: {
                type: 'linear', x: 0, y: 0, x2: 0, y2: 1,
                colorStops: [
                  { offset: 0, color: 'rgba(37, 99, 235, 0.35)' },
                  { offset: 1, color: 'rgba(37, 99, 235, 0.04)' }
                ]
              }
            }
          },
          {
            name: '累计',
            type: 'line',
            smooth: true,
            yAxisIndex: 1,
            data: this.model.trend.map(t => t.cum),
            lineStyle: { color: '#8B5CF6', width: 2, type: 'dashed' },
            itemStyle: { color: '#8B5CF6' }
          }
        ]
      }
    },
    /** 来源构成合计（算百分比） */
    sourceTotal() {
      return this.model.sourceMix.reduce((s, x) => s + x.value, 0)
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
        const data = await resultCockpitService.snapshot(PERSPECTIVE.BUSINESS)
        this.model = data ? resultCockpitService.toModel(data) : Object.assign({}, EMPTY_MODEL)
      } catch (e) {
        this.errorMsg = '概览数据加载失败，请稍后重试'
        this.model = Object.assign({}, EMPTY_MODEL)
      } finally {
        this.loading = false
      }
    },
    onSearch(v) {
      this.$emit('navigate', { path: 'result-list', params: { keyword: v || this.keyword } })
    },
    goList(categoryId) {
      const params = categoryId == null ? {} : { categoryId }
      this.allCategoryVisible = false
      this.$emit('navigate', { path: 'result-list', params })
    },
    goDetail(item) {
      if (!item || !item.id) return
      this.$emit('navigate', { path: 'result-detail', params: { resultId: item.id } })
    },
    /** 年度柱点击 → 列表按年度筛选 */
    onYearClick(p) {
      if (!p || !p.name) return
      this.$emit('navigate', { path: 'result-list', params: { yearNo: p.name } })
    },
    /** KPI 点击：总量/本年新增 直接下钻到列表 */
    onKpiClick(k) {
      if (k.code === 'TOTAL' || k.code === 'NEW_YEAR') {
        this.goList()
      }
    },
    /** 类型环形图点击：按该类型下钻 */
    onCategorySliceClick(params) {
      if (params && params.data && params.data.id) {
        this.goList(params.data.id)
      }
    },
    async onExport() {
      this.exporting = true
      try {
        await resultCockpitService.exportXlsx(PERSPECTIVE.BUSINESS)
        this.$message.success('导出成功')
      } catch (e) {
        if (e && e.__rsBiz) this.$message.error(e.message)
      } finally {
        this.exporting = false
      }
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
    reload() {
      this.loadAll()
    }
  }
}
</script>

<style scoped lang="less">
@import '../styles/variables.less';

.hero-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: @space-lg;
}

.hero-side {
  display: flex;
  align-items: center;
  gap: @space-md;
  white-space: nowrap;
}

.hero-meta {
  font-size: @font-size-sm;
  color: rgba(255, 255, 255, 0.7);
}

.hero-btn {
  background: transparent;
  color: #fff;
  border-color: rgba(255, 255, 255, 0.45);

  &:hover,
  &:focus {
    background: rgba(255, 255, 255, 0.12);
    color: #fff;
    border-color: #fff;
  }
}

/* ===== KPI 卡 ===== */
.kpi-card {
  cursor: pointer;
  border-top: 3px solid @brand-primary;
  transition: all @animation-duration @animation-ease;

  &:hover {
    box-shadow: @shadow-2;
    transform: translateY(-2px);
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

/* ===== 图表区 ===== */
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

/* ===== 进度条组 ===== */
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

  .bar-label {
    color: @text-color-secondary;
  }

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

/* ===== 最近更新 ===== */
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

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: @brand-primary-bg;
  }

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

  .recent-time {
    font-family: @font-family-data;
  }
}

/* ===== 种类卡片 =====
   全局 .rs-scope 下已定义 .category-cards / .category-card，
   这里用 .overview-page 前缀提高特异性，保证宽高三处覆盖稳定生效 */
.overview-page .category-cards {
  .category-card {
    flex: 0 0 auto;
    width: 190px;
    text-align: center;
    padding: @space-lg @space-md;
  }

  .category-count {
    font-family: @font-family-data;
    font-size: @font-size-h2;
    font-weight: @font-weight-semibold;
    color: @brand-primary;
  }

  /* 0 条的末级种类仍然列出（保持"全部种类可见"），但视觉弱化 */
  .category-card--empty {
    opacity: 0.55;

    .category-count {
      color: @text-color-disabled;
    }
  }
}

/* ============================================================
   视觉重构（2026-11-04）
   目标：卡片界线清晰、同行等高、列表行对齐、配色有语义
   ============================================================ */
.overview-page {
  /* ---- 卡片基线：白底 + 边框 + 轻阴影，解决"卡片漂在背景上" ---- */
  .page-card {
    background: @bg-color;
    border: 1px solid @border-color;
    border-radius: 12px;
    box-shadow: 0 1px 2px rgba(16, 24, 40, 0.04), 0 2px 8px rgba(16, 24, 40, 0.05);
  }

  /* ---- 行间距 + 同行等高 ---- */
  .chart-row {
    margin-bottom: 16px;

    > .ant-col {
      display: flex;
    }
  }

  .chart-card {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  /* ---- 卡片标题栏：底部细线，与内容区分离 ---- */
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

  /* ---- KPI 卡 ---- */
  .stat-cards {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(176px, 1fr));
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

  /* KPI 顶部色条：必须声明在 .stat-card 之后，否则被 border 简写覆盖 */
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

  /* ---- 进度条：统一品牌蓝，去掉无图例的红/橙/绿混色 ---- */
  .bar-item {
    margin-bottom: 18px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  .bar-head {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 6px;
  }

  .bar-label {
    font-size: 13px;
    color: @text-color-secondary;
  }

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

  /* ---- 最近更新：单行网格，超长省略，右侧元信息不挤压 ---- */
  .recent-item {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 20px;
    padding: 11px 6px;
    border-bottom: 1px solid @border-color-split;

    &:last-child {
      border-bottom: none;
    }

    &:hover {
      background: @brand-primary-bg;
    }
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

    .ant-tag {
      margin: 0;
    }
  }

  .recent-time {
    font-size: 12px;
    color: @text-color-muted;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  /* ---- 种类卡片：自适应网格 + 明确边框 ---- */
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

  /* ---- 0 条：浅灰底，边界依然清晰（不再用半透明） ---- */
  .category-card--empty {
    opacity: 1;
    background: @bg-color-secondary;

    .category-count {
      color: @text-color-disabled;
    }
  }

  /* ============================================================
     最近更新：表格式分列
     · 固定 6 列，行与表头共用同一套栅格，保证上下对齐
     · 名称列自适应并省略，其余列定宽，不会互相挤压
     ============================================================ */
  .recent-card {
    margin-bottom: 16px; /* 与下方「按种类浏览」卡片拉开距离 */
  }

  .recent-table {
    width: 100%;
  }

  .recent-head,
  .recent-row {
    display: grid;
    grid-template-columns:
      minmax(0, 1fr)   /* 成果名称（含类型色点） */
      130px            /* 成果编号 */
      150px            /* 主承单位 */
      100px            /* 负责人 */
      148px;           /* 更新时间 */
    align-items: center;
    gap: 16px;
    padding: 0 6px;
  }

  /* 类型色点：替代原先右侧的蓝色类型标签，横向更省空间 */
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

    &:last-child {
      border-bottom: none;
    }

    &:hover {
      background: @brand-primary-bg;
    }
  }

  /* 单元格统一省略，避免长短不一撑破列宽 */
  .recent-head > span,
  .recent-row > span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    min-width: 0;
  }

  .recent-name {
    font-size: 13px;
    color: @text-color;
  }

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

  .recent-text {
    font-size: 12px;
    color: @text-color-secondary;
  }

  .recent-time {
    font-size: 12px;
    color: @text-color-muted;
    font-variant-numeric: tabular-nums;
  }

  .cell-empty {
    color: @text-color-disabled;
  }

  .ta-r {
    text-align: right;
  }
}

.overview-page .category-cards--modal {
  display: flex;
  flex-wrap: wrap;
  gap: @space-md;

  .category-card {
    width: 170px;
  }
}
</style>
