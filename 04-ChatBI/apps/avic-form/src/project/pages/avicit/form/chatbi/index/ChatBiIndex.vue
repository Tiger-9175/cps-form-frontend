<!--
  智能问数平台入口壳（门户直连组件 COMPONENT=project/pages/avicit/form/chatbi/index/ChatBiIndex）
  形态对齐 AgentMarketIndex / ResultIndex / DbMonitorIndex：
    · currentPlatform: entry-入口页 / admin-运营管理 / business-智能问数
    · embedMode 恒 true（藏侧栏/头部），由门户框架承载导航
  深链（直连）由 MENU_URL 反解：/cbchat → chat、/cbboard → board、
        /cboverview → overview、/cbaudit → audit、/cbmetrics → metrics、
        /cbsuggestions → suggestions、/cbsetting → setting
-->
<template>
  <div class="chatbi-index cb-scope">
    <!-- ===== 平台入口页 ===== -->
    <div v-if="currentPlatform === 'entry'" class="platform-entry">
      <div class="entry-container">
        <div class="entry-header">
          <div class="brand-logo">
            <a-icon type="bar-chart" class="brand-logo-icon" />
            <div class="brand-text">
              <span class="brand-name">智能问数</span>
              <span class="brand-sub">ChatBI</span>
            </div>
          </div>
          <h1 class="main-title">智能问数平台</h1>
          <p class="sub-title">用自然语言提问，直连指标平台取权威口径</p>
        </div>

        <div class="platform-cards">
          <div class="platform-card" @click="enterPlatform('business')">
            <div class="card-icon"><a-icon type="thunderbolt" /></div>
            <h2 class="card-title">智能问数</h2>
            <p class="card-subtitle">面向业务人员 · 问数、看趋势、收藏图表</p>
            <div class="card-features">
              <div class="feature-item"><a-icon type="message" class="feature-icon" /><span>自然语言问数</span></div>
              <div class="feature-item"><a-icon type="dashboard" class="feature-icon" /><span>我的看板</span></div>
            </div>
            <a-button type="primary" size="large" class="enter-btn">
              进入智能问数 <a-icon type="arrow-right" />
            </a-button>
          </div>

          <div class="platform-card" @click="enterPlatform('admin')">
            <div class="card-icon"><a-icon type="setting" /></div>
            <h2 class="card-title">运营管理</h2>
            <p class="card-subtitle">面向管理员 · 指标、预设问法、审计与设置</p>
            <div class="card-features">
              <div class="feature-item"><a-icon type="table" class="feature-icon" /><span>指标字典</span></div>
              <div class="feature-item"><a-icon type="audit" class="feature-icon" /><span>问答审计</span></div>
            </div>
            <a-button type="primary" size="large" class="enter-btn">
              进入运营管理 <a-icon type="arrow-right" />
            </a-button>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== 管理端 / 业务端 ===== -->
    <div v-else class="platform" :class="{ 'embed-mode': embedMode }">
      <div class="platform-layout">
        <div v-if="!embedMode" class="platform-sidebar">
          <div class="platform-logo" @click="backToEntry">
            <a-icon type="bar-chart" class="logo-icon" />
            <span class="logo-text">智能问数</span>
          </div>
          <div class="platform-menu">
            <div class="menu-group" v-for="group in visibleMenuGroups" :key="group.key">
              <div class="menu-group-title">
                <a-icon :type="group.groupIcon" class="group-icon" />
                <span>{{ group.title }}</span>
              </div>
              <div
                class="menu-item"
                v-for="item in group.items"
                :key="item.path"
                :class="{ active: currentPath === item.path }"
                @click="currentPath = item.path"
              >
                <a-icon :type="item.icon" class="menu-icon" />
                <span class="menu-text">{{ item.title }}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="platform-main">
          <header v-if="!embedMode" class="platform-header">
            <a-breadcrumb>
              <a-breadcrumb-item @click="backToEntry" style="cursor:pointer">平台入口</a-breadcrumb-item>
              <a-breadcrumb-item>{{ currentPlatform === 'admin' ? '运营管理' : '智能问数' }}</a-breadcrumb-item>
              <a-breadcrumb-item>{{ pageTitle }}</a-breadcrumb-item>
            </a-breadcrumb>
          </header>
          <div class="platform-content">
            <component
              :is="currentComponent"
              v-if="currentComponent"
              :key="currentPath"
              @navigate="handleNavigate"
            />
            <a-empty v-else description="未找到对应页面" />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { adminMenuGroups, businessMenuGroups } from '../config/menuConfig'

const AsyncChatPage = () => import('../views/ChatPage.vue')
const AsyncBoardPage = () => import('../views/BoardPage.vue')
const AsyncSharePage = () => import('../views/SharePage.vue')
const AsyncSubscriptionPage = () => import('../views/SubscriptionPage.vue')
const AsyncBoardSharePage = () => import('../views/BoardSharePage.vue')
const AsyncLearningPage = () => import('../views/LearningPage.vue')
const AsyncSourceContractPage = () => import('../views/SourceContractPage.vue')
const AsyncBenchmarkPage = () => import('../views/BenchmarkPage.vue')
const AsyncOverviewPage = () => import('../views/OverviewPage.vue')
const AsyncAuditPage = () => import('../views/AuditPage.vue')
const AsyncMetricPage = () => import('../views/MetricPage.vue')
const AsyncSuggestionPage = () => import('../views/SuggestionPage.vue')
const AsyncAlertPage = () => import('../views/AlertPage.vue')
const AsyncBadCasePage = () => import('../views/BadCasePage.vue')
const AsyncCandidatePage = () => import('../views/CandidatePage.vue')
const AsyncGoldenCasePage = () => import('../views/GoldenCasePage.vue')
const AsyncSettingPage = () => import('../views/SettingPage.vue')

const COMPONENT_MAP = {
  ChatPage: AsyncChatPage,
  BoardPage: AsyncBoardPage,
  SharePage: AsyncSharePage,
  BoardSharePage: AsyncBoardSharePage,
  SubscriptionPage: AsyncSubscriptionPage,
  LearningPage: AsyncLearningPage,
  SourceContractPage: AsyncSourceContractPage,
  BenchmarkPage: AsyncBenchmarkPage,
  OverviewPage: AsyncOverviewPage,
  AuditPage: AsyncAuditPage,
  MetricPage: AsyncMetricPage,
  SuggestionPage: AsyncSuggestionPage,
  AlertPage: AsyncAlertPage,
  BadCasePage: AsyncBadCasePage,
  CandidatePage: AsyncCandidatePage,
  GoldenCasePage: AsyncGoldenCasePage,
  SettingPage: AsyncSettingPage
}

export default {
  name: 'ChatBiIndex',
  components: { ...COMPONENT_MAP },
  props: {
    entryParams: {
      type: Object,
      default: () => ({})
    }
  },
  errorCaptured(err, vm, info) {
    console.error('[ChatBiIndex] 子组件错误:',
      (vm && vm.$options && vm.$options.name) || '未知组件', info, err)
    return false
  },
  data() {
    return {
      embedMode: true,
      currentPlatform: 'entry',
      currentPath: 'chat',
      adminMenuGroups,
      businessMenuGroups
    }
  },
  computed: {
    activeMenuGroups() {
      return this.currentPlatform === 'admin' ? this.adminMenuGroups : this.businessMenuGroups
    },
    visibleMenuGroups() {
      return this.activeMenuGroups
        .map(group => ({ ...group, items: (group.items || []).filter(i => !i.hidden) }))
        .filter(group => group.items.length > 0)
    },
    currentMenuItem() {
      for (const group of this.activeMenuGroups) {
        const item = (group.items || []).find(i => i.path === this.currentPath)
        if (item) return item
      }
      return null
    },
    currentComponent() {
      const item = this.currentMenuItem
      return item && item.component ? COMPONENT_MAP[item.component] || null : null
    },
    pageTitle() {
      return this.currentMenuItem ? this.currentMenuItem.title : '智能问数'
    }
  },
  watch: {
    '$route': {
      immediate: true,
      handler() {
        this.resolveEntryParams()
      }
    }
  },
  methods: {
    enterPlatform(platform) {
      this.currentPlatform = platform
      this.currentPath = platform === 'admin' ? 'overview' : 'chat'
    },
    backToEntry() {
      this.currentPlatform = 'entry'
    },
    handleNavigate(path) {
      if (!path) return
      const adminHit = this.findMenuItem(this.adminMenuGroups, path)
      if (adminHit) {
        this.currentPlatform = 'admin'
        this.currentPath = adminHit.path
        return
      }
      const businessHit = this.findMenuItem(this.businessMenuGroups, path)
      if (businessHit) {
        this.currentPlatform = 'business'
        this.currentPath = businessHit.path
      }
    },
    findMenuItem(groups, path) {
      for (const group of groups) {
        const item = (group.items || []).find(i => i.path === path)
        if (item) return item
      }
      const compact = String(path || '').replace(/-/g, '').toLowerCase()
      if (compact) {
        for (const group of groups) {
          const item = (group.items || []).find(
            i => String(i.path || '').replace(/-/g, '').toLowerCase() === compact)
          if (item) return item
        }
      }
      return null
    },
    /** 直连规范：MENU_URL='/cb<去连字符path>'，兼容带连字符写法 */
    deriveMenuFromPath(path) {
      if (!path) return null
      const clean = String(path).split('?')[0].replace(/^\/+/, '').replace(/\/+$/, '')
      if (!clean) return null
      const known = []
      this.adminMenuGroups.forEach(g => (g.items || []).forEach(i => known.push(i.path)))
      this.businessMenuGroups.forEach(g => (g.items || []).forEach(i => known.push(i.path)))
      if (known.indexOf(clean) !== -1) return clean
      const stripped = clean.replace(/^cps-cb\./i, '').replace(/^cb-?/i, '')
      if (known.indexOf(stripped) !== -1) return stripped
      const cp = clean.replace(/-/g, '').toLowerCase()
      const cs = stripped.replace(/-/g, '').toLowerCase()
      const hit = known.find(m => {
        const mc = m.replace(/-/g, '').toLowerCase()
        return mc === cp || mc === cs
      })
      return hit || null
    },
    resolveEntryParams() {
      let source = {}
      if (this.entryParams && Object.keys(this.entryParams).length > 0) {
        source = Object.assign({}, this.entryParams)
      } else if (typeof window !== 'undefined' && window.$wujie && window.$wujie.props) {
        source = Object.assign({}, window.$wujie.props)
      } else if (this.$route && this.$route.query && Object.keys(this.$route.query).length > 0) {
        source = Object.assign({}, this.$route.query)
      } else if (typeof window !== 'undefined' && window.location && window.location.search) {
        const sp = new URLSearchParams(window.location.search)
        sp.forEach((v, k) => { source[k] = v })
      }

      this.embedMode = true

      const platform = source.platform || source.mode
      if (platform === 'admin' || platform === 'business') {
        this.currentPlatform = platform
      }

      let menu = source.menu || source.targetPath
      if (!menu) menu = this.deriveMenuFromPath(this.$route && this.$route.path)
      if (menu) {
        // 门户可能传 cps-cb.badcases / cbbadcases，统一还原为壳内 path
        const derivedMenu = this.deriveMenuFromPath(menu)
        if (derivedMenu) menu = derivedMenu
        const adminHit = this.findMenuItem(this.adminMenuGroups, menu)
        if (adminHit) {
          if (this.currentPlatform === 'entry') this.currentPlatform = 'admin'
          this.currentPath = adminHit.path
        } else {
          const businessHit = this.findMenuItem(this.businessMenuGroups, menu)
          if (businessHit) {
            if (this.currentPlatform === 'entry') this.currentPlatform = 'business'
            this.currentPath = businessHit.path
          }
        }
      }
    }
  }
}
</script>

<!-- 非 scoped：Antd 覆写必须能命中子组件内部节点；已整体收敛在 .cb-scope 内 -->
<style lang="less" src="../styles/common.less"></style>

<style lang="less" scoped>
/*
 * 高度口径与宿主 .theme-content-wrapper 对齐：
 *   内容区可用高度 = 100vh - 110px（56 页头 + 36 页签 + 余量）。
 * 不能写 100vh —— 会高出 110px，把问数输入框顶到可视区之外。
 */
.chatbi-index {
  height: calc(100vh - 110px);
  min-height: calc(100vh - 110px);
  background: #f1f5f9;
}

/* ===== 平台入口页 ===== */
.platform-entry {
  height: 100%;
  min-height: calc(100vh - 110px);
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #0f2438 0%, #16324f 45%, #1e3a5f 100%);
  padding: 40px 24px;
  overflow-y: auto;
}
.entry-container { width: 100%; max-width: 980px; }
.entry-header { text-align: center; color: #ffffff; margin-bottom: 40px; }
.brand-logo { display: flex; align-items: center; justify-content: center; margin-bottom: 18px; }
.brand-logo-icon { font-size: 40px; color: #5eead4; margin-right: 12px; }
.brand-text { display: flex; flex-direction: column; text-align: left; line-height: 1.15; }
.brand-name { font-size: 22px; font-weight: 600; }
.brand-sub { font-size: 13px; color: #94a3b8; letter-spacing: 1px; }
.main-title { font-size: 30px; font-weight: 600; margin: 0 0 6px; letter-spacing: 2px; }
.sub-title { font-size: 14px; color: #94a3b8; letter-spacing: 1px; }
.platform-cards { display: flex; gap: 24px; justify-content: center; }
.platform-card {
  flex: 1; max-width: 420px; background: #ffffff; border-radius: 14px;
  padding: 28px 24px; cursor: pointer; transition: all 0.25s;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.18);
}
.platform-card:hover { transform: translateY(-6px); box-shadow: 0 16px 40px rgba(0, 0, 0, 0.28); }
.card-icon { font-size: 36px; color: #2563eb; margin-bottom: 12px; }
.card-title { font-size: 20px; font-weight: 600; color: #16324f; margin: 0 0 6px; }
.card-subtitle { font-size: 13px; color: #64748b; margin: 0 0 16px; }
.card-features { display: flex; flex-wrap: wrap; gap: 8px 16px; margin-bottom: 20px; }
.feature-item { display: flex; align-items: center; font-size: 13px; color: #334155; }
.feature-icon { margin-right: 6px; color: #2563eb; }
.enter-btn { width: 100%; }

/* ===== 平台布局 ===== */
.platform { height: 100%; min-height: 0; overflow: hidden; }
.platform-layout { display: flex; height: 100%; min-height: 0; }
.platform-sidebar {
  width: 220px; flex-shrink: 0;
  background: linear-gradient(180deg, #16324f 0%, #0f2438 100%);
  color: #e2e8f0; display: flex; flex-direction: column;
}
.platform-logo {
  display: flex; align-items: center; padding: 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08); cursor: pointer;
}
.logo-icon { font-size: 20px; color: #5eead4; margin-right: 10px; }
.logo-text { font-size: 16px; font-weight: 600; color: #ffffff; }
.platform-menu { flex: 1; padding: 12px 10px; overflow-y: auto; }
.menu-group { margin-bottom: 8px; }
.menu-group-title {
  display: flex; align-items: center; padding: 8px 12px;
  font-size: 12px; color: #7c93ad; letter-spacing: 0.5px;
}
.group-icon { margin-right: 6px; }
.menu-item {
  display: flex; align-items: center; padding: 10px 14px; margin: 2px 0;
  border-radius: 6px; font-size: 14px; color: #cbd5e1; cursor: pointer; transition: all 0.2s;
}
.menu-item:hover { background: rgba(255, 255, 255, 0.06); color: #ffffff; }
.menu-item.active { background: rgba(94, 234, 212, 0.16); color: #5eead4; font-weight: 500; }
.menu-icon { margin-right: 10px; }
.platform-main { flex: 1; min-width: 0; min-height: 0; display: flex; flex-direction: column; }
.platform-header {
  height: 48px; flex-shrink: 0; display: flex; align-items: center;
  padding: 0 24px; background: #ffffff; border-bottom: 1px solid #e2e8f0; font-size: 14px;
}
/* 管理端长页面（审计/概览等）在内容区滚动；问数页自身高度 100% + 列表内滚，不会出现双滚动条 */
.platform-content { flex: 1; min-height: 0; overflow-y: auto; }
.embed-mode .platform-main { width: 100%; }
</style>
