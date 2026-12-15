<!--
  数据标注平台 V2 入口壳。
  门户直连 COMPONENT=project/pages/avicit/dataproduct/index/DataProductIndex；
  MENU_URL=/dp<去连字符 path>，壳从 path 反解菜单。B1 只渲染占位页。
-->
<template>
  <div class="dp-index dp-ui">
    <div v-if="embedMode" class="dp-embed">
      <component
        :is="currentComponent"
        v-if="currentComponent"
        :key="currentPath"
        :title="currentTitle"
        :subtitle="currentSubtitle"
        :mode="currentPath"
        @navigate="navigateTo"
      />
      <div v-else class="dp-missing">
        <a-empty description="未找到对应页面，请检查菜单配置" />
      </div>
    </div>

    <div v-else class="dp-shell">
      <aside class="dp-sidebar">
        <div class="dp-logo" @click="goHome">
          <span class="dp-logo-mark">DP</span>
          <div>
            <div class="dp-logo-name">数注云台 V2</div>
            <div class="dp-logo-sub">DATA PRODUCT</div>
          </div>
        </div>

        <div class="dp-menu">
          <div v-for="group in menuGroups" :key="group.key" class="dp-menu-group">
            <div class="dp-menu-group-title">
              <a-icon :type="group.icon" />
              <span>{{ group.title }}</span>
            </div>
            <div
              v-for="item in group.items"
              :key="item.path"
              class="dp-menu-item"
              :class="{ active: currentPath === item.path }"
              @click="handleMenuClick(item)"
            >
              <a-icon :type="item.icon" />
              <span>{{ item.title }}</span>
            </div>
          </div>
        </div>

        <div class="dp-sidebar-foot">CPS-FORM · 数据标注 V2</div>
      </aside>

      <main class="dp-main">
        <header class="dp-topbar">
          <a-breadcrumb>
            <a-breadcrumb-item>标注协作 V2</a-breadcrumb-item>
            <a-breadcrumb-item>{{ currentGroupTitle }}</a-breadcrumb-item>
            <a-breadcrumb-item>{{ currentTitle }}</a-breadcrumb-item>
          </a-breadcrumb>
          <div class="dp-topbar-right">
            <span class="dp-user"><a-icon type="user" /> {{ userName }}</span>
            <a-tag :color="currentPlatform === 'admin' ? 'blue' : 'cyan'">
              {{ currentPlatform === 'admin' ? '管理端' : '业务端' }}
            </a-tag>
          </div>
        </header>

        <div class="dp-content">
          <component
            :is="currentComponent"
            v-if="currentComponent"
            :key="currentPath"
            :title="currentTitle"
            :subtitle="currentSubtitle"
            :mode="currentPath"
            @navigate="navigateTo"
          />
          <div v-else class="dp-missing">
            <a-empty description="未找到对应页面，请检查菜单配置" />
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<script>
import { menuGroups, allItems } from '../config/menuConfig'
import { setPlatform, getUserName } from '../utils/dpContext'
import '../styles/dataproduct.css'

const COMPONENT_MAP = {
  PlaceholderView: () => import('../views/PlaceholderView.vue'),
  GuideView: () => import('../views/GuideView.vue'),
  DashboardView: () => import('../views/DashboardView.vue'),
  DatasetView: () => import('../views/DatasetView.vue'),
  SpecView: () => import('../views/SpecView.vue'),
  TaskView: () => import('../views/TaskView.vue'),
  QcView: () => import('../views/QcView.vue'),
  MyTasksView: () => import('../views/MyTasksView.vue'),
  ReleaseView: () => import('../views/ReleaseView.vue'),
  EvalView: () => import('../views/EvalView.vue'),
  PackageView: () => import('../views/PackageView.vue'),
  FeedbackView: () => import('../views/FeedbackView.vue'),
  LineageView: () => import('../views/LineageView.vue'),
  WorkbenchView: () => import('../views/WorkbenchView.vue'),
  WalletView: () => import('../views/WalletView.vue')
}

export default {
  name: 'DataProductIndex',
  props: {
    entryParams: { type: Object, default: () => ({}) },
    standalone: { type: Boolean, default: false },
    standaloneBase: { type: String, default: '' }
  },
  data() {
    return {
      embedMode: !this.standalone,
      currentPath: '',
      currentPlatform: 'admin',
      menuGroups
    }
  },
  computed: {
    userName() {
      return getUserName() || '未登录'
    },
    currentMenuItem() {
      return allItems().find(item => item.path === this.currentPath) || null
    },
    currentComponent() {
      const item = this.currentMenuItem
      return item && item.component ? COMPONENT_MAP[item.component] || null : null
    },
    currentTitle() {
      return this.currentMenuItem ? this.currentMenuItem.title : '数据标注平台 V2'
    },
    currentSubtitle() {
      return this.currentMenuItem ? this.currentMenuItem.subtitle : ''
    },
    currentGroup() {
      for (const group of menuGroups) {
        if ((group.items || []).some(item => item.path === this.currentPath)) return group
      }
      return null
    },
    currentGroupTitle() {
      return this.currentGroup ? this.currentGroup.title : ''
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
    '$route': {
      immediate: true,
      handler() {
        this.resolveEntry()
      }
    },
    currentPlatform: {
      immediate: true,
      handler(value) {
        setPlatform(value)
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
      if (this.standalone) this.resolveEntry()
    },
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
        sp.forEach((value, key) => {
          source[key] = value
        })
      }

      let menu = source.menu || source.targetPath
      if (!menu) {
        menu = this.deriveMenuFromPath(
          (this.$route && this.$route.path) || (typeof window !== 'undefined' ? window.location.pathname : '')
        )
      }
      if (!menu && typeof window !== 'undefined' && window.location.hash) {
        menu = this.deriveMenuFromPath(window.location.hash.replace(/^#/, ''))
      }

      const item = menu ? this.findItem(menu) : null
      if (item) {
        this.currentPath = item.path
        this.applyPlatform(item.path)
      }
      if (!this.currentPath) {
        const first = allItems()[0]
        this.currentPath = first ? first.path : ''
        if (first) this.applyPlatform(first.path)
      }
      this.embedMode = !this.standalone
    },
    applyPlatform(path) {
      for (const group of menuGroups) {
        if ((group.items || []).some(item => item.path === path)) {
          this.currentPlatform = group.platform === 'business' ? 'business' : 'admin'
          return
        }
      }
    },
    findItem(path) {
      const normalized = String(path || '').replace(/-/g, '').toLowerCase()
      return allItems().find(item => {
        return item.path === path || item.path.replace(/-/g, '').toLowerCase() === normalized
      }) || null
    },
    deriveMenuFromPath(pathname) {
      const clean = String(pathname || '').split('?')[0].replace(/^\/+/, '').replace(/\/+$/, '')
      if (!clean) return null
      const segment = clean.split('/').pop() || ''
      if (!/^dp/i.test(segment)) return null
      const compact = segment.replace(/^dp-?/i, '').replace(/-/g, '').toLowerCase()
      if (!compact) return null
      const item = allItems().find(x => x.path.replace(/-/g, '').toLowerCase() === compact)
      return item ? item.path : null
    },
    handleMenuClick(item) {
      if (!item || !item.path) return
      this.currentPath = item.path
      this.applyPlatform(item.path)
      this.syncUrl()
    },
    navigateTo(path) {
      if (!path) return
      const item = allItems().find(x => x.path === path)
      if (item) this.handleMenuClick(item)
    },
    goHome() {
      const first = allItems()[0]
      if (first) this.handleMenuClick(first)
    },
    syncUrl() {
      if (!this.standalone) return
      const path = this.currentPath ? '/dp' + this.currentPath.replace(/-/g, '') : '/'
      window.history.replaceState({}, '', path)
    }
  }
}
</script>
