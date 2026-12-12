<!--
  数注云台入口壳（门户直连组件 COMPONENT=project/pages/avicit/form/annotation/index/AnnotationIndex）

  · 单壳 + 菜单驱动：门户按 MENU_URL 打开本组件，壳从 path 反解菜单
    （/antaskmarket → task-market），无需为每个栏目单独注册组件。
  · embed 模式（门户内）：隐藏自带侧栏/头部，由 avic 框架承载导航。
  · standalone 模式（独立运行）：显示侧栏/头部，并把菜单写回浏览器地址，便于刷新与分享。
-->
<template>
  <div class="an-index">
    <!-- ===== 平台入口（无参数直达时） ===== -->
    <div v-if="currentPlatform === 'entry'" class="an-entry">
      <div class="an-entry-inner">
        <div class="an-entry-brand">
          <div class="an-entry-logo">数</div>
          <div>
            <div class="an-entry-title">数注云台</div>
            <div class="an-entry-sub">数据标注协作分发平台 · CPS 版</div>
          </div>
        </div>
        <p class="an-entry-desc">
          模板定义 → 任务发布 → 领取标注 → 质检验收 → 结算统计，一条闭环把众包标注的「活」管起来。
        </p>
        <div class="an-entry-cards">
          <div class="an-entry-card" @click="enterPlatform('business')">
            <a-icon type="thunderbolt" class="an-entry-icon" />
            <h3>任务协作</h3>
            <p>面向标注员：任务广场领取、工作台标注、查看积分收益</p>
            <a-button type="primary">进入业务端</a-button>
          </div>
          <div class="an-entry-card" @click="enterPlatform('admin')">
            <a-icon type="control" class="an-entry-icon" />
            <h3>运营管理</h3>
            <p>面向管理员：模板/数据集/任务/质检/结算与运营看板</p>
            <a-button type="primary">进入管理端</a-button>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== 平台主体 ===== -->
    <div v-else class="an-shell" :class="{ 'is-embed': embedMode }">
      <aside v-if="!embedMode" class="an-sidebar">
        <div class="an-logo" @click="backToEntry">
          <span class="an-logo-mark">数</span>
          <div class="an-logo-text">
            <span class="an-logo-name">数注云台</span>
            <span class="an-logo-sub">ANNOTATION CLOUD</span>
          </div>
        </div>
        <div class="an-menu">
          <div v-for="group in visibleGroups" :key="group.key" class="an-menu-group">
            <div class="an-menu-group-title">
              <a-icon :type="group.groupIcon" />
              <span>{{ group.title }}</span>
            </div>
            <div
              v-for="item in group.items"
              :key="item.path"
              class="an-menu-item"
              :class="{ active: currentPath === item.path }"
              @click="handleMenuClick(item)"
            >
              <a-icon :type="item.icon" class="an-menu-icon" />
              <span>{{ item.title }}</span>
            </div>
          </div>
        </div>
        <div class="an-sidebar-foot">
          <span class="an-dot"></span> CPS-FORM · 标注协作
        </div>
      </aside>

      <main class="an-main">
        <header v-if="!embedMode" class="an-topbar">
          <a-breadcrumb>
            <a-breadcrumb-item @click="backToEntry" class="an-crumb-link">平台入口</a-breadcrumb-item>
            <a-breadcrumb-item>{{ currentPlatform === 'admin' ? '运营管理' : '任务协作' }}</a-breadcrumb-item>
            <a-breadcrumb-item>{{ currentMenuItem ? currentMenuItem.title : '' }}</a-breadcrumb-item>
          </a-breadcrumb>
          <div class="an-topbar-right">
            <span class="an-user">
              <a-icon type="user" />
              {{ userName }}
            </span>
            <a-tag :color="currentPlatform === 'admin' ? 'blue' : 'cyan'">
              {{ currentPlatform === 'admin' ? '管理端' : '业务端' }}
            </a-tag>
          </div>
        </header>

        <div class="an-content">
          <component
            :is="currentComponent"
            v-if="currentComponent"
            :key="currentPlatform + '-' + currentPath"
            :query="navQuery"
            @navigate="onNavigate"
          />
          <div v-else class="an-missing">
            <a-empty description="未找到对应页面，请检查菜单配置" />
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<script>
import { businessMenuGroups, adminMenuGroups } from '../config/menuConfig'
import { setPlatform } from '../utils/platformContext'
import { getUserName } from '../utils/userContext'
/* 模块级设计令牌与基础样式：选择器全部收敛在 .an-index 下，避免污染门户 */
import '../styles/annotation.css'

const AsyncTaskMarketView = () => import('../views/TaskMarketView.vue')
const AsyncMyTasksView = () => import('../views/MyTasksView.vue')
const AsyncWorkspaceView = () => import('../views/WorkspaceView.vue')
const AsyncWalletView = () => import('../views/WalletView.vue')
const AsyncDashboardView = () => import('../views/DashboardView.vue')
const AsyncTaskManageView = () => import('../views/TaskManageView.vue')
const AsyncTemplateView = () => import('../views/TemplateView.vue')
const AsyncDatasetView = () => import('../views/DatasetView.vue')
const AsyncReleaseView = () => import('../views/ReleaseView.vue')
const AsyncCatalogView = () => import('../views/CatalogView.vue')
const AsyncQcView = () => import('../views/QcView.vue')
const AsyncEvalView = () => import('../views/EvalView.vue')
const AsyncFeedbackView = () => import('../views/FeedbackView.vue')
const AsyncSettlementView = () => import('../views/SettlementView.vue')

const COMPONENT_MAP = {
  TaskMarketView: AsyncTaskMarketView,
  MyTasksView: AsyncMyTasksView,
  WorkspaceView: AsyncWorkspaceView,
  WalletView: AsyncWalletView,
  DashboardView: AsyncDashboardView,
  TaskManageView: AsyncTaskManageView,
  TemplateView: AsyncTemplateView,
  DatasetView: AsyncDatasetView,
  ReleaseView: AsyncReleaseView,
  CatalogView: AsyncCatalogView,
  QcView: AsyncQcView,
  EvalView: AsyncEvalView,
  FeedbackView: AsyncFeedbackView,
  SettlementView: AsyncSettlementView
}

export default {
  name: 'AnnotationIndex',
  components: { ...COMPONENT_MAP },
  props: {
    entryParams: { type: Object, default: () => ({}) },
    standalone: { type: Boolean, default: false },
    standaloneBase: { type: String, default: '' }
  },
  data() {
    return {
      embedMode: !this.standalone,
      currentPlatform: 'entry',
      currentPath: '',
      navQuery: {},
      businessMenuGroups,
      adminMenuGroups
    }
  },
  computed: {
    userName() {
      return getUserName()
    },
    groups() {
      return this.currentPlatform === 'admin' ? this.adminMenuGroups : this.businessMenuGroups
    },
    visibleGroups() {
      return this.groups
        .map(g => ({ ...g, items: (g.items || []).filter(i => !i.hidden) }))
        .filter(g => g.items.length > 0)
    },
    currentMenuItem() {
      for (const g of this.groups) {
        const hit = (g.items || []).find(i => i.path === this.currentPath)
        if (hit) return hit
      }
      return null
    },
    currentComponent() {
      const item = this.currentMenuItem
      return item && item.component ? COMPONENT_MAP[item.component] || null : null
    }
  },
  watch: {
    entryParams: {
      immediate: true,
      deep: true,
      handler() {
        this.resolveEntry()
      }
    },
    /**
     * 门户直连：avic-form 动态路由把 MENU_URL（/anxxx）挂到本组件，
     * 叶子菜单之间切换时同一个壳实例的 $route 变化，需要重新反解平台/菜单。
     * 独立运行时没有 router，该 watcher 不会触发。
     */
    '$route': {
      immediate: true,
      handler() {
        this.resolveEntry()
      }
    },
    currentPlatform: {
      immediate: true,
      handler(val) {
        setPlatform(val === 'admin' ? 'admin' : 'business')
      }
    }
  },
  mounted() {
    window.addEventListener('hashchange', this.onHashChange)
  },
  beforeDestroy() {
    window.removeEventListener('hashchange', this.onHashChange)
  },
  methods: {
    onHashChange() {
      if (this.standalone) {
        this.resolveEntry()
      }
    },
    /**
     * 解析入参。优先级：
     * props(entryParams) > wujie props > $route.query > window.location.search
     * 菜单缺省时从 $route.path / location.pathname 反解。
     */
    resolveEntry() {
      let source = {}
      const params = this.entryParams || {}
      if (Object.keys(params).length > 0) {
        source = Object.assign({}, params)
      } else if (typeof window !== 'undefined' && window.$wujie && window.$wujie.props) {
        source = Object.assign({}, window.$wujie.props)
      } else if (this.$route && this.$route.query && Object.keys(this.$route.query).length > 0) {
        source = Object.assign({}, this.$route.query)
      } else if (typeof window !== 'undefined' && window.location && window.location.search) {
        const sp = new URLSearchParams(window.location.search)
        sp.forEach((v, k) => {
          source[k] = v
        })
      }

      const platform = source.platform || source.mode
      if (platform === 'admin' || platform === 'business') {
        this.currentPlatform = platform
      }

      let menu = source.menu || source.targetPath
      if (!menu) {
        menu = this.deriveMenuFromPath((this.$route && this.$route.path) || window.location.pathname)
      }
      if (!menu && typeof window !== 'undefined' && window.location.hash) {
        menu = this.deriveMenuFromPath(window.location.hash.replace(/^#/, ''))
      }
      if (menu) {
        const item = this.findItem(menu)
        if (item) {
          this.currentPath = item.path
          if (this.currentPlatform === 'entry') {
            this.currentPlatform = this.isAdminMenu(item.path) ? 'admin' : 'business'
          }
        }
      }
      if (source.itemId) {
        this.navQuery = Object.assign({}, this.navQuery, { itemId: source.itemId })
      }
      if (this.currentPlatform !== 'entry' && !this.currentPath) {
        const first = this.groups[0] && this.groups[0].items[0]
        this.currentPath = first ? first.path : ''
      }
      this.embedMode = !this.standalone
    },
    isAdminMenu(path) {
      return this.adminMenuGroups.some(g => (g.items || []).some(i => i.path === path))
    },
    findItem(path) {
      const normalized = String(path || '').replace(/-/g, '').toLowerCase()
      const all = this.adminMenuGroups.concat(this.businessMenuGroups)
      for (const g of all) {
        for (const i of g.items || []) {
          if (i.path === path) return i
          if (i.path.replace(/-/g, '').toLowerCase() === normalized) return i
        }
      }
      return null
    },
    /**
     * MENU_URL 规范：/an<去连字符 path>，如 /anqc → qc、/antaskmarket → task-market。
     * 取路径最后一段，兼容门户可能加的前缀；同时兼容带连字符的旧写法。
     */
    deriveMenuFromPath(pathname) {
      const clean = String(pathname || '').split('?')[0].replace(/^\/+/, '').replace(/\/+$/, '')
      if (!clean) return null
      const seg = clean.split('/').pop() || ''
      if (!/^an/i.test(seg)) return null
      const compact = seg.replace(/^an-?/i, '').replace(/-/g, '').toLowerCase()
      if (!compact) return null
      const all = this.adminMenuGroups.concat(this.businessMenuGroups)
      for (const g of all) {
        for (const i of g.items || []) {
          if (i.path.replace(/-/g, '').toLowerCase() === compact) return i.path
        }
      }
      return null
    },
    enterPlatform(platform) {
      this.currentPlatform = platform === 'admin' ? 'admin' : 'business'
      const first = this.groups[0] && this.groups[0].items[0]
      this.currentPath = first ? first.path : ''
      this.syncUrl()
    },
    backToEntry() {
      this.currentPlatform = 'entry'
      this.currentPath = ''
      if (this.standalone) window.history.replaceState({}, '', '/')
    },
    handleMenuClick(item) {
      if (!item || !item.path) return
      this.currentPath = item.path
      this.navQuery = {}
      this.syncUrl()
    },
    onNavigate(payload) {
      if (!payload) return
      if (payload.platform && payload.platform !== this.currentPlatform) {
        this.currentPlatform = payload.platform
      }
      if (payload.menu) {
        const item = this.findItem(payload.menu)
        this.currentPath = item ? item.path : payload.menu
      }
      this.navQuery = payload.query || {}
      this.syncUrl()
    },
    /**
     * 门户内：把当前页写回门户路由，保证菜单高亮/浏览器地址/刷新位置一致；
     * 独立运行：只更新地址栏。
     */
    syncUrl() {
      if (!this.currentPath) return
      const path = '/an' + this.currentPath.replace(/-/g, '')
      if (this.standalone) {
        const base = this.standaloneBase || ''
        window.history.replaceState({}, '', base ? base + '#' + path : path)
        return
      }
      if (!this.$router) return
      const query = {}
      Object.keys(this.navQuery || {}).forEach(k => {
        const v = this.navQuery[k]
        if (v !== undefined && v !== null && v !== '') query[k] = v
      })
      const currentPath = this.$route && this.$route.path
      const currentQuery = (this.$route && this.$route.query) || {}
      if (currentPath === path && JSON.stringify(currentQuery) === JSON.stringify(query)) {
        return
      }
      this.$router.push({ path, query }).catch(() => {})
    }
  }
}
</script>

<style scoped>
.an-index {
  min-height: 100%;
  height: 100%;
  background: var(--an-bg);
}

/* ===== 入口页 ===== */
.an-entry {
  min-height: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
  background: radial-gradient(circle at 15% 10%, #16375c 0%, #0b1c30 55%, #071322 100%);
}
.an-entry-inner {
  width: 100%;
  max-width: 960px;
  color: #fff;
}
.an-entry-brand {
  display: flex;
  align-items: center;
  gap: 14px;
  justify-content: center;
}
.an-entry-logo {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  font-weight: 700;
  color: #062033;
  background: linear-gradient(135deg, #5eead4, #38bdf8);
  box-shadow: 0 8px 24px rgba(56, 189, 248, 0.25);
}
.an-entry-title {
  font-size: 26px;
  font-weight: 600;
  letter-spacing: 3px;
}
.an-entry-sub {
  font-size: 12px;
  color: #94a3b8;
  letter-spacing: 1px;
}
.an-entry-desc {
  margin: 22px auto 34px;
  max-width: 620px;
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
  line-height: 1.9;
}
.an-entry-cards {
  display: flex;
  gap: 20px;
  justify-content: center;
  flex-wrap: wrap;
}
.an-entry-card {
  flex: 1;
  min-width: 300px;
  max-width: 420px;
  padding: 26px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  cursor: pointer;
  transition: all 0.25s;
}
.an-entry-card:hover {
  transform: translateY(-4px);
  border-color: rgba(94, 234, 212, 0.45);
  background: rgba(255, 255, 255, 0.06);
}
.an-entry-icon {
  font-size: 28px;
  color: #5eead4;
}
.an-entry-card h3 {
  margin: 12px 0 6px;
  font-size: 18px;
  color: #fff;
}
.an-entry-card p {
  margin: 0 0 18px;
  font-size: 13px;
  color: #94a3b8;
  line-height: 1.7;
  min-height: 44px;
}

/* ===== 主框架 ===== */
.an-shell {
  display: flex;
  height: 100%;
  min-height: 560px;
  overflow: hidden;
}
.an-shell.is-embed {
  height: 100%;
}
.an-sidebar {
  width: 212px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  background: linear-gradient(180deg, #0b1c30 0%, #102a45 100%);
  color: #cbd5e1;
}
.an-logo {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 16px 16px 14px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
  cursor: pointer;
}
.an-logo-mark {
  width: 30px;
  height: 30px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  color: #062033;
  background: linear-gradient(135deg, #5eead4, #38bdf8);
}
.an-logo-text {
  display: flex;
  flex-direction: column;
  line-height: 1.2;
}
.an-logo-name {
  font-size: 15px;
  font-weight: 600;
  color: #fff;
  letter-spacing: 1px;
}
.an-logo-sub {
  font-size: 9px;
  color: #64748b;
  letter-spacing: 1px;
}
.an-menu {
  flex: 1;
  overflow-y: auto;
  padding: 10px 10px 16px;
}
.an-menu-group {
  margin-bottom: 10px;
}
.an-menu-group-title {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px;
  font-size: 11px;
  color: #64748b;
  letter-spacing: 1px;
}
.an-menu-item {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 9px 12px;
  margin: 2px 0;
  border-radius: 7px;
  font-size: 13.5px;
  color: #cbd5e1;
  cursor: pointer;
  transition: all 0.16s;
}
.an-menu-item:hover {
  background: rgba(255, 255, 255, 0.06);
  color: #fff;
}
.an-menu-item.active {
  background: linear-gradient(90deg, rgba(94, 234, 212, 0.18), rgba(56, 189, 248, 0.06));
  color: #5eead4;
  font-weight: 500;
  box-shadow: inset 2px 0 0 #5eead4;
}
.an-menu-icon {
  font-size: 14px;
  opacity: 0.9;
}
.an-sidebar-foot {
  padding: 12px 16px;
  font-size: 11px;
  color: #64748b;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
  display: flex;
  align-items: center;
  gap: 6px;
}
.an-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #34d399;
  box-shadow: 0 0 6px #34d399;
}
.an-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.an-topbar {
  height: 50px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 22px;
  background: #fff;
  border-bottom: 1px solid var(--an-line-soft);
}
.an-crumb-link {
  cursor: pointer;
  color: var(--an-primary);
}
.an-topbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}
.an-user {
  font-size: 12px;
  color: var(--an-muted);
  display: flex;
  align-items: center;
  gap: 5px;
}
.an-content {
  flex: 1;
  min-height: 0;
  overflow: auto;
}
.an-missing {
  padding: 80px 0;
}
</style>
