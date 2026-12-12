<!--
  平台入口壳（唯一渲染入口 /result-center）
  功能：作为成果信息共享查询平台的总入口，通过 currentPlatform + 菜单状态
        统一管理管理端 / 业务端所有子页面，支持 embed=1 嵌入模式（藏侧栏/头部）。
  形态完全复刻数据治理前端 DbMonitorIndex.vue（基线 §3.3 / §3.4）。
-->
<template>
  <!--
    ★ 弹层挂载点重定向（2026-11-20）
    App.vue 的全局 getPopupContainer（formatPop）在微前端模式
    （window.__POWERED_BY_WUJIE__）下返回 node.parentNode，弹层因此落进
    a-table 的滚动容器内部，被祖先的 overflow: hidden|auto 裁剪 ——
    表现为「确认框/下拉/提示卡在表格里」，此时 z-index 调多高都无效
    （裁剪发生在祖先的绘制上下文，子元素无法突破）。

    组件级 ConfigProvider 优先级高于根级，只影响本模块，不改 App.vue。
  -->
  <a-config-provider :get-popup-container="popupToBody">
    <div class="result-share-index rs-scope">
    <!-- ===== 平台入口页 ===== -->
    <div v-if="currentPlatform === 'entry'" class="platform-entry">
      <div class="entry-container">
        <div class="entry-header">
          <div class="brand-logo">
            <svg class="brand-logo-svg" viewBox="0 0 64 64" width="64" height="64">
              <circle cx="32" cy="32" r="30" fill="none" stroke="rgba(255,255,255,0.8)" stroke-width="2" />
              <rect x="22" y="16" width="20" height="5" rx="2.5" fill="rgba(255,255,255,0.9)" />
              <rect x="22" y="29.5" width="20" height="5" rx="2.5" fill="rgba(255,255,255,0.9)" />
              <rect x="22" y="43" width="20" height="5" rx="2.5" fill="rgba(255,255,255,0.9)" />
              <circle cx="32" cy="32" r="4" fill="#2563EB" stroke="#fff" stroke-width="1.5" />
            </svg>
            <div class="brand-text">
              <span class="brand-name">科研成果</span>
              <span class="brand-sub">Research Output</span>
            </div>
          </div>
          <h1 class="main-title">科研成果分类配置与查询系统</h1>
          <p class="sub-title">Scientific Research Output Classification, Configuration &amp; Query System</p>
        </div>

        <div class="platform-cards">
          <!-- 成果管理（管理端） -->
          <div class="platform-card" @click="enterPlatform('admin')">
            <div class="card-icon"><svg-icon icon-class="database" /></div>
            <h2 class="card-title">成果配置</h2>
            <p class="card-subtitle">面向成果管理员 · 分类与字段配置、成果维护</p>
            <div class="card-features">
              <div class="feature-item"><svg-icon icon-class="apartment" class-name="feature-icon" /><span>分类配置</span></div>
              <div class="feature-item"><svg-icon icon-class="setting" class-name="feature-icon" /><span>字段配置</span></div>
              <div class="feature-item"><svg-icon icon-class="database" class-name="feature-icon" /><span>成果维护</span></div>
              <div class="feature-item"><svg-icon icon-class="book" class-name="feature-icon" /><span>字典管理</span></div>
            </div>
            <a-button type="primary" size="large" class="enter-btn">
              进入成果配置 <a-icon type="arrow-right" />
            </a-button>
          </div>

          <!-- 成果共享（业务端） -->
          <div class="platform-card" @click="enterPlatform('business')">
            <div class="card-icon"><svg-icon icon-class="search" /></div>
            <h2 class="card-title">成果查询</h2>
            <p class="card-subtitle">面向业务人员 · 成果检索、浏览与附件阅览</p>
            <div class="card-features">
              <div class="feature-item"><svg-icon icon-class="dashboard" class-name="feature-icon" /><span>成果概览</span></div>
              <div class="feature-item"><svg-icon icon-class="unordered-list" class-name="feature-icon" /><span>成果查询</span></div>
              <div class="feature-item"><svg-icon icon-class="file-search" class-name="feature-icon" /><span>成果详情</span></div>
              <div class="feature-item"><svg-icon icon-class="download" class-name="feature-icon" /><span>附件下载</span></div>
            </div>
            <a-button type="primary" size="large" class="enter-btn">
              进入成果查询 <a-icon type="arrow-right" />
            </a-button>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== 管理端（成果管理） ===== -->
    <div v-else-if="currentPlatform === 'admin'" class="admin-platform" :class="{ 'embed-mode': embedMode }">
      <div class="platform-layout">
        <div class="platform-sidebar sidebar-admin" :class="{ collapsed: sidebarCollapsed }">
          <div class="platform-logo" @click="backToEntry">
            <svg class="logo-svg" viewBox="0 0 32 32" width="28" height="28">
              <circle cx="16" cy="16" r="14" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.5" />
              <rect x="11" y="7" width="10" height="3" rx="1.5" fill="rgba(255,255,255,0.7)" />
              <rect x="11" y="14.5" width="10" height="3" rx="1.5" fill="rgba(255,255,255,0.7)" />
              <rect x="11" y="22" width="10" height="3" rx="1.5" fill="rgba(255,255,255,0.7)" />
              <circle cx="16" cy="16" r="3.5" fill="#2563EB" stroke="#fff" stroke-width="1" />
            </svg>
            <span class="logo-text" v-show="!sidebarCollapsed">科研成果</span>
          </div>

          <div class="platform-menu">
            <div class="menu-group" v-for="group in visibleAdminMenuGroups" :key="group.key">
              <div class="menu-group-title" v-show="!sidebarCollapsed">
                <svg-icon v-if="group.groupIcon" :icon-class="group.groupIcon" class-name="group-icon" />
                <span>{{ group.title }}</span>
              </div>
              <div
                class="menu-item"
                v-for="item in group.items"
                :key="item.path"
                :class="{ active: adminCurrentPath === item.path }"
                @click="handleAdminMenuClick(item)"
                :title="sidebarCollapsed ? item.title : ''"
              >
                <svg-icon :icon-class="item.icon" class-name="menu-icon" />
                <span class="menu-text" v-show="!sidebarCollapsed">{{ item.title }}</span>
              </div>
            </div>
          </div>

          <div class="sidebar-toggle" @click="toggleSidebar">
            <span class="toggle-arrow" :class="{ collapsed: sidebarCollapsed }">◀</span>
          </div>
        </div>

        <div class="platform-main" :class="{ 'sidebar-collapsed': sidebarCollapsed }">
          <div class="merged-header" v-if="adminTabStore.state.tabs.length > 0">
            <div class="merged-row-crumb">
              <div class="merged-crumb-left">
                <span class="crumb-item crumb-home" @click="backToEntry" title="返回平台入口">
                  <svg-icon icon-class="home" /> 平台入口
                </span>
                <span class="crumb-sep">/</span>
                <span class="crumb-item">成果配置</span>
                <span class="crumb-sep">/</span>
                <span class="crumb-item crumb-current">{{ adminPageTitle }}</span>
              </div>
              <div class="merged-crumb-right">
                <span class="crumb-updated">最近更新：{{ lastUpdatedLabel }}</span>
              </div>
            </div>

            <div class="merged-row-tabs">
              <div class="merged-tabs-scroll">
                <div
                  v-for="tab in adminTabStore.state.tabs"
                  :key="tab.path"
                  class="merged-tab"
                  :class="{ active: tab.path === adminTabStore.state.activePath }"
                  @click="switchAdminTab(tab.path)"
                >
                  <svg-icon v-if="tab.icon" :icon-class="tab.icon" class="merged-tab-icon" />
                  <span class="merged-tab-title">{{ tab.title }}</span>
                  <span v-if="tab.closable" class="merged-tab-close" @click.stop="closeAdminTab(tab.path)">×</span>
                </div>
              </div>
              <div class="merged-tab-actions">
                <span class="merged-tab-action" @click="clearOtherAdminTabs" title="关闭其他">⇔</span>
                <span class="merged-tab-action" @click="clearAllAdminTabs" title="关闭全部">✕</span>
              </div>
            </div>

            <div class="merged-row-info" v-if="adminTabStore.state.activeTab">
              <div class="merged-info-left">
                <span class="merged-info-bar"></span>
                <span class="merged-info-title">{{ adminTabStore.state.activeTab.title }}</span>
              </div>
              <div class="merged-info-right">
                <a-button size="small" @click="refreshCurrentPage">
                  <a-icon type="reload" /> 刷新
                </a-button>
              </div>
            </div>
          </div>
          <div class="merged-header-empty" v-else>
            <span class="empty-hint">请从左侧菜单选择功能模块开始工作</span>
          </div>

          <div class="platform-content" :class="{ 'content-no-header': adminTabStore.state.tabs.length === 0 }">
            <component
              v-for="tab in adminTabStore.state.tabs"
              v-show="tab.path === adminTabStore.state.activePath"
              :key="tab.path"
              :ref="tab.path"
              :is="getAdminComponent(tab.component)"
              :page-params="tab.params || {}"
              :platform="'admin'"
              @navigate="handleAdminNavigate"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- ===== 业务端（成果共享） ===== -->
    <div v-else-if="currentPlatform === 'business'" class="business-platform" :class="{ 'embed-mode': embedMode }">
      <div class="platform-layout">
        <div class="platform-sidebar sidebar-business" :class="{ collapsed: sidebarCollapsed }">
          <div class="platform-logo" @click="backToEntry">
            <svg class="logo-svg" viewBox="0 0 32 32" width="28" height="28">
              <circle cx="16" cy="16" r="14" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="1.5" />
              <rect x="11" y="7" width="10" height="3" rx="1.5" fill="rgba(255,255,255,0.7)" />
              <rect x="11" y="14.5" width="10" height="3" rx="1.5" fill="rgba(255,255,255,0.7)" />
              <rect x="11" y="22" width="10" height="3" rx="1.5" fill="rgba(255,255,255,0.7)" />
              <circle cx="16" cy="16" r="3.5" fill="#38BDF8" stroke="#fff" stroke-width="1" />
            </svg>
            <span class="logo-text" v-show="!sidebarCollapsed">科研成果</span>
          </div>

          <div class="platform-menu">
            <div class="menu-group" v-for="group in businessMenuGroups" :key="group.key">
              <div class="menu-group-title" v-show="!sidebarCollapsed">
                <svg-icon v-if="group.groupIcon" :icon-class="group.groupIcon" class-name="group-icon" />
                <span>{{ group.title }}</span>
              </div>
              <template v-for="item in group.items">
                <div
                  v-if="!item.hidden"
                  :key="item.path"
                  class="menu-item"
                  :class="{ active: businessCurrentPath === item.path }"
                  @click="handleBusinessMenuClick(item)"
                  :title="sidebarCollapsed ? item.title : ''"
                >
                  <svg-icon :icon-class="item.icon" class-name="menu-icon" />
                  <span class="menu-text" v-show="!sidebarCollapsed">{{ item.title }}</span>
                </div>
              </template>
            </div>
          </div>

          <div class="sidebar-toggle" @click="toggleSidebar">
            <span class="toggle-arrow" :class="{ collapsed: sidebarCollapsed }">◀</span>
          </div>
        </div>

        <div class="platform-main" :class="{ 'sidebar-collapsed': sidebarCollapsed }">
          <div class="platform-header">
            <div class="header-left">
              <span class="page-title">{{ businessPageTitle }}</span>
            </div>
            <div class="header-right">
              <a-breadcrumb>
                <a-breadcrumb-item @click="backToEntry" style="cursor:pointer">平台入口</a-breadcrumb-item>
                <a-breadcrumb-item>科研成果</a-breadcrumb-item>
                <a-breadcrumb-item>{{ businessPageTitle }}</a-breadcrumb-item>
              </a-breadcrumb>
            </div>
          </div>

          <div class="platform-content">
            <component
              :is="businessCurrentComponent"
              v-if="businessCurrentComponent"
              :page-params="businessPageParams"
              :platform="'business'"
              @navigate="handleBusinessNavigate"
            />
            <a-empty v-else description="未找到对应页面" />
          </div>
        </div>
      </div>
    </div>
    </div>
  </a-config-provider>
</template>

<script>
// ★ 改造点 13：兼容性补丁必须最先导入（幂等）—— 修 ant-design-vue 1.x 依赖的 Vue.nextTick
import '../utils/vue2-compat'

import SvgIcon from '../components/SvgIcon.vue'
import { adminMenuGroups, businessMenuGroups } from '../config/menuConfig'
import { adminTabStore } from '../store/tabStore'
import { setPlatform } from '../utils/platformContext'

// ===== 视图组件：动态懒加载（照抄 dg 的 AsyncXxx 模式）=====
const AsyncResultHomeView = () => import('../views/ResultHomeView.vue')
const AsyncResultListView = () => import('../views/ResultListView.vue')
const AsyncResultDetailView = () => import('../views/ResultDetailView.vue')
const AsyncResultCategoryView = () => import('../views/ResultCategoryView.vue')
const AsyncResultFieldConfigView = () => import('../views/ResultFieldConfigView.vue')
const AsyncResultAdminListView = () => import('../views/ResultAdminListView.vue')
const AsyncResultDictView = () => import('../views/ResultDictView.vue')
const AsyncResultLogView = () => import('../views/ResultLogView.vue')
const AsyncResultCockpitView = () => import('../views/ResultCockpitView.vue')

// 组件映射表（菜单项 component 字符串 → 异步组件）
const COMPONENT_MAP = {
  ResultHomeView: AsyncResultHomeView,
  ResultListView: AsyncResultListView,
  ResultDetailView: AsyncResultDetailView,
  ResultCategoryView: AsyncResultCategoryView,
  ResultFieldConfigView: AsyncResultFieldConfigView,
  ResultAdminListView: AsyncResultAdminListView,
  ResultDictView: AsyncResultDictView,
  ResultLogView: AsyncResultLogView,
  ResultCockpitView: AsyncResultCockpitView
}

export default {
  name: 'ResultIndex',
  components: { SvgIcon, ...COMPONENT_MAP },
  // 宿主（门户 iframe / wujie）可通过 props 注入初始参数
  props: {
    entryParams: {
      type: Object,
      default: () => ({})
    }
  },
  // 错误边界：单个子组件崩溃不导致整页白屏
  errorCaptured(err, vm, info) {
    console.error('[ResultIndex] 子组件错误:', (vm && vm.$options && vm.$options.name) || '未知组件', info, err)
    return false
  },
  data() {
    return {
      // ★ 改造点 6：嵌入模式恒为 true —— avic 门户框架承载导航，壳内隐藏自带侧栏/头部
      embedMode: true,
      // 当前平台模式：entry-入口页，admin-管理端，business-业务端
      currentPlatform: 'entry',
      adminCurrentPath: 'admin-cockpit',
      adminPageParams: {},
      businessCurrentPath: 'result-home',
      businessPageParams: {},
      sidebarCollapsed: false,
      adminMenuGroups,
      businessMenuGroups,
      adminTabStore
    }
  },
  computed: {
    visibleAdminMenuGroups() {
      return this.adminMenuGroups
        .map(group => ({ ...group, items: (group.items || []).filter(i => !i.hidden) }))
        .filter(group => group.items.length > 0)
    },
    adminCurrentMenuItem() {
      for (const group of this.adminMenuGroups) {
        const item = group.items.find(i => i.path === this.adminCurrentPath)
        if (item) return item
      }
      return null
    },
    adminPageTitle() {
      return this.adminCurrentMenuItem ? this.adminCurrentMenuItem.title : '成果配置'
    },
    lastUpdatedLabel() {
      const now = new Date()
      const hh = String(now.getHours()).padStart(2, '0')
      const mm = String(now.getMinutes()).padStart(2, '0')
      return `${hh}:${mm}`
    },
    businessCurrentMenuItem() {
      for (const group of this.businessMenuGroups) {
        const item = group.items.find(i => i.path === this.businessCurrentPath)
        if (item) return item
      }
      return null
    },
    businessCurrentComponent() {
      const item = this.businessCurrentMenuItem
      if (item && item.component) return COMPONENT_MAP[item.component] || null
      return null
    },
    businessPageTitle() {
      return this.businessCurrentMenuItem ? this.businessCurrentMenuItem.title : '成果概览'
    },
    /** 全部菜单项（管理端 + 业务端），供 path → menu 反解使用 */
    allMenuItems() {
      const list = []
      const push = arr => {
        (arr || []).forEach(group => (group.items || []).forEach(item => list.push(item)))
      }
      push(this.adminMenuGroups)
      push(this.businessMenuGroups)
      return list
    }
  },
  watch: {
    /**
     * ★ 把端角色同步给全局请求上下文（request.js 依此下发 X-Platform 头）。
     * 不同步的后果：后端 RequestContext 一律按 business 处理，
     * 管理端写操作会被 RESULT_CATEGORY.ALLOW_USER_CREATE / ALLOW_USER_UPLOAD 权限门拒绝。
     * immediate 保证「深链带 platform=admin 直达」时也在首个请求前写入。
     */
    currentPlatform: {
      immediate: true,
      handler(val) {
        setPlatform(val)
      }
    },
    /**
     * ★ 改造点 7：路由驱动入口参数。immediate 保证首次挂载即生效；
     *   avic 门户在叶子菜单间切换时，同一壳实例上的 $route 变化会重新解析平台/菜单。
     */
    '$route': {
      immediate: true,
      handler() {
        this.resolveEntryParams()
      }
    }
  },
  methods: {
    /**
     * 弹层统一挂到 document.body。
     *
     * <p>覆盖 App.vue 的全局 formatPop：后者在 wujie 微前端模式下返回
     * {@code node.parentNode}，会让 popconfirm / dropdown / tooltip 落进
     * a-table 的滚动容器，被祖先 overflow 裁剪，z-index 无法补救。</p>
     *
     * @returns {HTMLElement} body 节点
     */
    popupToBody() {
      return document.body
    },

    getAdminComponent(componentName) {
      return COMPONENT_MAP[componentName] || null
    },

    // ===== 平台切换 =====
    enterPlatform(platform) {
      this.currentPlatform = platform
      if (platform === 'admin') {
        this.openAdminTab(this.adminCurrentPath)
      }
    },
    backToEntry() {
      this.currentPlatform = 'entry'
    },
    toggleSidebar() {
      this.sidebarCollapsed = !this.sidebarCollapsed
    },

    // ===== 菜单点击 =====
    handleAdminMenuClick(item) {
      if (!item || !item.path) return
      this.adminCurrentPath = item.path
      this.openAdminTab(item.path)
    },
    openAdminTab(path) {
      const item = this.findAdminMenuItem(path)
      if (!item) return
      this.adminTabStore.actions.openTab({
        path: item.path,
        title: item.title,
        icon: item.icon,
        component: item.component,
        closable: true,
        params: this.adminPageParams || {}
      })
    },
    handleBusinessMenuClick(item) {
      if (!item || !item.path) return
      this.businessCurrentPath = item.path
      this.businessPageParams = {}
    },

    // ===== 标签页操作 =====
    switchAdminTab(path) {
      this.adminTabStore.actions.switchTab(path)
      this.adminCurrentPath = path
    },
    closeAdminTab(path) {
      const next = this.adminTabStore.actions.closeTab(path)
      if (next) this.adminCurrentPath = next
    },
    clearOtherAdminTabs() {
      this.adminTabStore.actions.clearOthers(this.adminTabStore.state.activePath)
    },
    clearAllAdminTabs() {
      this.adminTabStore.actions.clearAll()
    },
    refreshCurrentPage() {
      const path = this.adminTabStore.state.activePath
      const vm = this.$refs[path]
      const inst = Array.isArray(vm) ? vm[0] : vm
      if (inst && typeof inst.reload === 'function') inst.reload()
      else this.$message.info('已刷新')
    },

    // ===== 子页面导航事件 =====
    handleAdminNavigate(data) {
      if (!data || !data.path) return
      // ★ 钻取参数必须落到 adminPageParams，否则切换标签后目标页拿不到筛选条件
      this.adminPageParams = data.params || {}
      // 管理端子页跳转（如新增成果后刷新）统一走标签参数更新
      if (data.path === this.adminCurrentPath) {
        this.adminTabStore.actions.updateParams(data.path, this.adminPageParams)
        const inst = this.getActiveInstance(data.path)
        if (inst && typeof inst.reload === 'function') inst.reload()
        return
      }
      this.handleAdminMenuClick({ path: data.path })
      this.adminTabStore.actions.updateParams(data.path, this.adminPageParams)
    },
    handleBusinessNavigate(data) {
      if (!data || !data.path) return
      this.businessCurrentPath = data.path
      this.businessPageParams = data.params || {}
    },
    getActiveInstance(path) {
      const vm = this.$refs[path]
      return Array.isArray(vm) ? vm[0] : vm
    },

    // ===== 菜单查找 =====
    findAdminMenuItem(path) {
      for (const group of this.adminMenuGroups) {
        const item = group.items.find(i => i.path === path)
        if (item) return item
      }
      return null
    },
    findBusinessMenuItem(path) {
      for (const group of this.businessMenuGroups) {
        const item = group.items.find(i => i.path === path)
        if (item) return item
      }
      return null
    },

    /**
     * ★ 改造点 7：path → menu 反解。
     *   门户菜单 MENU_URL（路由 path）→ 壳内菜单 path：
     *     新规范（MENU_URL 不带连字符，平台口径）：/rsresultlist → compact 兜底命中 result-list；
     *     旧形态向后兼容：/rs-result-list → result-list（去平台前缀 rs-，连字符可选）；/admin-category → 直接命中。
     *   query.menu 存在时优先走 query 分支，不经过这里。
     * @param {string} path vue-router 当前 path
     * @returns {string|null} 命中返回菜单 path（kebab 原值），否则 null
     */
    deriveMenuFromPath(path) {
      if (!path) return null
      const clean = String(path).split('?')[0].replace(/^\/+/, '').replace(/\/+$/, '')
      if (!clean) return null
      const known = this.allMenuItems.map(item => item.path)
      if (known.indexOf(clean) !== -1) return clean
      const stripped = clean.replace(/^(rs|result-share|resultcenter)-?/i, '')
      if (known.indexOf(stripped) !== -1) return stripped
      let hit = known.find(menuPath => {
        if (clean === menuPath) return true
        if (clean.length <= menuPath.length) return false
        const tail = clean.slice(clean.length - menuPath.length)
        const prev = clean.charAt(clean.length - menuPath.length - 1)
        return tail === menuPath && (prev === '-' || prev === '/')
      })
      if (!hit) {
        // compact 兜底：去连字符小写比对（MENU_URL 规范不带连字符，如 rsresultlist → result-list）
        // stripped 在无前缀可去时可能等于 clean，两个候选都试
        const cp = clean.replace(/-/g, '').toLowerCase()
        const cs = stripped.replace(/-/g, '').toLowerCase()
        hit = known.find(m => m.replace(/-/g, '').toLowerCase() === cp || m.replace(/-/g, '').toLowerCase() === cs)
      }
      return hit || null
    },

    /**
     * 解析宿主（门户 iframe / wujie）透传的入口参数
     * 优先级：组件 props(entryParams) > wujie 注入(window.$wujie.props) > URL query > location.search
     * 约定字段：platform(admin/business)、menu(目标菜单 path)，其余作为业务参数下发
     */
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

      // ★ 改造点 6：恒为嵌入模式，不再依赖 URL embed=1 / iframe 嵌套判定
      this.embedMode = true

      // 目标平台
      const platform = source.platform || source.mode
      if (platform === 'admin' || platform === 'business') {
        this.currentPlatform = platform
      }

      // 目标菜单（改造点 7：优先 query.menu / targetPath，其次按当前路由 path 反解）
      let menu = source.menu || source.targetPath
      if (!menu) menu = this.deriveMenuFromPath(this.$route && this.$route.path)
      if (menu) {
        if (this.findAdminMenuItem(menu)) {
          if (this.currentPlatform === 'entry') this.currentPlatform = 'admin'
          this.adminCurrentPath = menu
          this.openAdminTab(menu)
        } else if (this.findBusinessMenuItem(menu)) {
          if (this.currentPlatform === 'entry') this.currentPlatform = 'business'
          this.businessCurrentPath = menu
        }
      } else if (this.currentPlatform === 'admin') {
        // 只给了 platform 没给 menu：落到默认管理页，避免空内容
        this.openAdminTab(this.adminCurrentPath)
      }

      // 透传业务参数给功能页（排除平台/菜单/嵌入控制字段）
      const reserved = ['platform', 'mode', 'menu', 'targetPath', 'embed']
      const bizParams = {}
      Object.keys(source).forEach(k => {
        if (reserved.indexOf(k) === -1) bizParams[k] = source[k]
      })
      if (Object.keys(bizParams).length > 0) {
        this.adminPageParams = bizParams
        this.businessPageParams = bizParams
        if (this.currentPlatform === 'admin' && this.adminCurrentPath) {
          this.adminTabStore.actions.updateParams(this.adminCurrentPath, bizParams)
        }
      }
    }
  }
}
</script>

<style lang="less">
/* ★ 改造点 9：平台全局样式唯一引入点（仅壳入口引入，且已被 .rs-scope 包裹；
   禁止挂到 src/main.less）。 */
@import '../styles/common.less';
@import '../styles/layout.less';
</style>

