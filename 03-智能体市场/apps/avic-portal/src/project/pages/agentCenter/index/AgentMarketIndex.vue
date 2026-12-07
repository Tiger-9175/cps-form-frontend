<!--
  智能体中心平台入口壳（门户直连组件 COMPONENT=project/pages/avicit/form/agentMarket/index/AgentMarketIndex）
  功能：作为智能体市场子项目的总入口，通过 currentPlatform 统一管理
        管理端（我的智能体）/ 业务端（智能体市场）两个子页面。
  形态对齐成果共享 ResultIndex.vue / 数据治理 DbMonitorIndex.vue：
    · currentPlatform: entry-入口页 / admin-管理端 / business-业务端
    · embedMode 恒 true（藏侧栏/头部），由门户框架承载导航
  深链（直连）由 MENU_URL 反解：/acagentmarket → agent-market(业务端)、
        /acmyagents → my-agents(管理端)；也可显式 ?platform=admin&menu=my-agents。
-->
<template>
  <div class="agent-market-index am-scope">
    <!-- ===== 平台入口页 ===== -->
    <div v-if="currentPlatform === 'entry'" class="platform-entry">
      <div class="entry-container">
        <div class="entry-header">
          <div class="brand-logo">
            <a-icon type="robot" class="brand-logo-icon" />
            <div class="brand-text">
              <span class="brand-name">智能体中心</span>
              <span class="brand-sub">Agent Market</span>
            </div>
          </div>
          <h1 class="main-title">智能体中心平台</h1>
          <p class="sub-title">Agent Center &amp; Market Platform</p>
        </div>

        <div class="platform-cards">
          <!-- 智能体中心管理（管理端） -->
          <div class="platform-card" @click="enterPlatform('admin')">
            <div class="card-icon"><a-icon type="user" /></div>
            <h2 class="card-title">智能体中心管理</h2>
            <p class="card-subtitle">面向管理员 · 新建、编辑、发布、下架与标签维护</p>
            <div class="card-features">
              <div class="feature-item"><a-icon type="plus-circle" class="feature-icon" /><span>新建智能体</span></div>
              <div class="feature-item"><a-icon type="tags" class="feature-icon" /><span>标签维护</span></div>
              <div class="feature-item"><a-icon type="cloud-upload" class="feature-icon" /><span>发布 / 下架</span></div>
            </div>
            <a-button type="primary" size="large" class="enter-btn">
              进入智能体中心管理 <a-icon type="arrow-right" />
            </a-button>
          </div>

          <!-- 智能体市场（业务端） -->
          <div class="platform-card" @click="enterPlatform('business')">
            <div class="card-icon"><a-icon type="thunderbolt" /></div>
            <h2 class="card-title">智能体市场</h2>
            <p class="card-subtitle">面向业务人员 · 发现、试用、订阅智能体</p>
            <div class="card-features">
              <div class="feature-item"><a-icon type="search" class="feature-icon" /><span>智能体检索</span></div>
              <div class="feature-item"><a-icon type="heart" class="feature-icon" /><span>收藏订阅</span></div>
            </div>
            <a-button type="primary" size="large" class="enter-btn">
              进入智能体市场 <a-icon type="arrow-right" />
            </a-button>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== 管理端（我的智能体） ===== -->
    <div v-else-if="currentPlatform === 'admin'" class="admin-platform" :class="{ 'embed-mode': embedMode }">
      <div class="platform-layout">
        <div v-if="!embedMode" class="platform-sidebar sidebar-admin">
          <div class="platform-logo" @click="backToEntry">
            <a-icon type="robot" class="logo-icon" />
            <span class="logo-text">智能体中心</span>
          </div>
          <div class="platform-menu">
            <div class="menu-group" v-for="group in visibleAdminMenuGroups" :key="group.key">
              <div class="menu-group-title">
                <a-icon :type="group.groupIcon" class="group-icon" />
                <span>{{ group.title }}</span>
              </div>
              <div
                class="menu-item"
                v-for="item in group.items"
                :key="item.path"
                :class="{ active: adminCurrentPath === item.path }"
                @click="handleAdminMenuClick(item)"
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
              <a-breadcrumb-item>智能体中心管理</a-breadcrumb-item>
              <a-breadcrumb-item>{{ adminPageTitle }}</a-breadcrumb-item>
            </a-breadcrumb>
          </header>
          <div class="platform-content">
            <component
              :is="adminCurrentComponent"
              v-if="adminCurrentComponent"
              :key="adminCurrentPath"
              :platform="'admin'"
              v-bind="adminPageProps"
            />
            <a-empty v-else description="未找到对应页面" />
          </div>
        </div>
      </div>
    </div>

    <!-- ===== 业务端（智能体市场） ===== -->
    <div v-else-if="currentPlatform === 'business'" class="business-platform" :class="{ 'embed-mode': embedMode }">
      <div class="platform-layout">
        <div v-if="!embedMode" class="platform-sidebar sidebar-business">
          <div class="platform-logo" @click="backToEntry">
            <a-icon type="robot" class="logo-icon" />
            <span class="logo-text">智能体中心</span>
          </div>
          <div class="platform-menu">
            <div class="menu-group" v-for="group in visibleBusinessMenuGroups" :key="group.key">
              <div class="menu-group-title">
                <a-icon :type="group.groupIcon" class="group-icon" />
                <span>{{ group.title }}</span>
              </div>
              <div
                class="menu-item"
                v-for="item in group.items"
                :key="item.path"
                :class="{ active: businessCurrentPath === item.path }"
                @click="handleBusinessMenuClick(item)"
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
              <a-breadcrumb-item>智能体市场</a-breadcrumb-item>
              <a-breadcrumb-item>{{ businessPageTitle }}</a-breadcrumb-item>
            </a-breadcrumb>
          </header>
          <div class="platform-content">
            <component
              :is="businessCurrentComponent"
              v-if="businessCurrentComponent"
              :key="businessCurrentPath"
              :platform="'business'"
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
import { setPlatform } from '../utils/platformContext'

// ===== 视图组件：动态懒加载（对齐 resultShare 的 AsyncXxx 模式）=====
const AsyncAgentMarketView = () => import('../views/AgentMarketView.vue')
const AsyncMyAgentsView = () => import('../views/MyAgentsView.vue')
const AsyncUsageDashboard = () => import('../views/UsageDashboard.vue')

// 组件映射表（菜单项 component 字符串 → 异步组件）
const COMPONENT_MAP = {
  AgentMarketView: AsyncAgentMarketView,
  MyAgentsView: AsyncMyAgentsView,
  UsageDashboard: AsyncUsageDashboard
}

export default {
  name: 'AgentMarketIndex',
  components: { ...COMPONENT_MAP },
  // 宿主（门户 iframe / wujie）可通过 props 注入初始参数
  props: {
    entryParams: {
      type: Object,
      default: () => ({})
    }
  },
  // 错误边界：单个子组件崩溃不导致整页白屏
  errorCaptured(err, vm, info) {
    console.error('[AgentMarketIndex] 子组件错误:', (vm && vm.$options && vm.$options.name) || '未知组件', info, err)
    return false
  },
  data() {
    return {
      // 嵌入模式恒为 true —— avic 门户框架承载导航，壳内隐藏自带侧栏/头部
      embedMode: true,
      // 当前平台模式：entry-入口页，admin-管理端，business-业务端
      currentPlatform: 'entry',
      adminCurrentPath: 'my-agents',
      businessCurrentPath: 'agent-market',
      sidebarCollapsed: false,
      adminMenuGroups,
      businessMenuGroups
    }
  },
  computed: {
    visibleAdminMenuGroups() {
      return this.adminMenuGroups
        .map(group => ({ ...group, items: (group.items || []).filter(i => !i.hidden) }))
        .filter(group => group.items.length > 0)
    },
    visibleBusinessMenuGroups() {
      return this.businessMenuGroups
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
    adminCurrentComponent() {
      const item = this.adminCurrentMenuItem
      return item && item.component ? COMPONENT_MAP[item.component] || null : null
    },
    adminPageTitle() {
      return this.adminCurrentMenuItem ? this.adminCurrentMenuItem.title : '智能体中心管理'
    },
    /** 按菜单给页面传参：用量看板作为独立页时启用页头与全宽布局 */
    adminPageProps() {
      return this.adminCurrentPath === 'usage-dashboard' ? { standalone: true } : {}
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
      return item && item.component ? COMPONENT_MAP[item.component] || null : null
    },
    businessPageTitle() {
      return this.businessCurrentMenuItem ? this.businessCurrentMenuItem.title : '智能体市场'
    }
  },
  watch: {
    /**
     * 路由驱动入口参数。immediate 保证首次挂载即生效；
     * 门户在叶子菜单间切换时，同一壳实例上的 $route 变化会重新解析平台/菜单。
     */
    '$route': {
      immediate: true,
      handler() {
        this.resolveEntryParams()
      }
    },
    /**
     * 把端角色同步给全局请求上下文（request.js 依此下发 X-Platform 头）。
     * 不同步的后果：后端 RequestContext 一律按 business 处理，管理端写操作会被拒绝。
     * immediate 保证「深链带 platform=admin 直达」时也在首个请求前写入。
     */
    currentPlatform: {
      immediate: true,
      handler(val) {
        setPlatform(val)
      }
    }
  },
  methods: {
    // ===== 平台切换 =====
    enterPlatform(platform) {
      this.currentPlatform = platform
    },
    backToEntry() {
      this.currentPlatform = 'entry'
    },

    // ===== 菜单点击 =====
    handleAdminMenuClick(item) {
      if (!item || !item.path) return
      this.adminCurrentPath = item.path
    },
    handleBusinessMenuClick(item) {
      if (!item || !item.path) return
      this.businessCurrentPath = item.path
    },

    // ===== 菜单查找（精确 + compact 兜底，对齐 DbMonitorIndex/ResultIndex）=====
    findAdminMenuItem(path) {
      for (const group of this.adminMenuGroups) {
        const item = group.items.find(i => i.path === path)
        if (item) return item
      }
      const cp = String(path || '').replace(/-/g, '').toLowerCase()
      if (cp) {
        for (const group of this.adminMenuGroups) {
          const item = group.items.find(i => String(i.path || '').replace(/-/g, '').toLowerCase() === cp)
          if (item) return item
        }
      }
      return null
    },
    findBusinessMenuItem(path) {
      for (const group of this.businessMenuGroups) {
        const item = group.items.find(i => i.path === path)
        if (item) return item
      }
      const cp = String(path || '').replace(/-/g, '').toLowerCase()
      if (cp) {
        for (const group of this.businessMenuGroups) {
          const item = group.items.find(i => String(i.path || '').replace(/-/g, '').toLowerCase() === cp)
          if (item) return item
        }
      }
      return null
    },

    /**
     * 从当前路由 path 反解 menu（对齐 ResultIndex.deriveMenuFromPath）
     * 直连规范：MENU_URL='/ac<去连字符path>'，如 /acagentmarket → agent-market
     * 兼容旧带连字符：/ac-agent-market → agent-market
     */
    deriveMenuFromPath(path) {
      if (!path) return null
      const clean = String(path).split('?')[0].replace(/^\/+/, '').replace(/\/+$/, '')
      if (!clean) return null
      const known = []
      this.adminMenuGroups.forEach(g => (g.items || []).forEach(i => known.push(i.path)))
      this.businessMenuGroups.forEach(g => (g.items || []).forEach(i => known.push(i.path)))
      if (known.indexOf(clean) !== -1) return clean
      const stripped = clean.replace(/^(ac|agent-market|agentmarket)-?/i, '')
      if (known.indexOf(stripped) !== -1) return stripped
      const cp = clean.replace(/-/g, '').toLowerCase()
      const cs = stripped.replace(/-/g, '').toLowerCase()
      const hit = known.find(m => {
        const mc = m.replace(/-/g, '').toLowerCase()
        return mc === cp || mc === cs
      })
      return hit || null
    },

    /**
     * 解析宿主（门户 iframe / wujie）透传的入口参数
     * 优先级：组件 props(entryParams) > wujie 注入(window.$wujie.props) > URL query > location.search
     * 约定字段：platform(admin/business)、menu(目标菜单 path)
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

      // 嵌入模式恒为 true，不再依赖 URL embed=1 / iframe 嵌套判定
      this.embedMode = true

      // 目标平台
      const platform = source.platform || source.mode
      if (platform === 'admin' || platform === 'business') {
        this.currentPlatform = platform
      }

      // 目标菜单（优先 query.menu / targetPath，其次按当前路由 path 反解）
      let menu = source.menu || source.targetPath
      if (!menu) menu = this.deriveMenuFromPath(this.$route && this.$route.path)
      if (menu) {
        const adminItem = this.findAdminMenuItem(menu)
        if (adminItem) {
          if (this.currentPlatform === 'entry') this.currentPlatform = 'admin'
          this.adminCurrentPath = adminItem.path
        } else {
          const businessItem = this.findBusinessMenuItem(menu)
          if (businessItem) {
            if (this.currentPlatform === 'entry') this.currentPlatform = 'business'
            this.businessCurrentPath = businessItem.path
          }
        }
      }
    }
  }
}
</script>

<style scoped>
.agent-market-index {
  height: 100%;
  min-height: 100vh;
  background: #f1f5f9;
}

/* ===== 平台入口页 ===== */
.platform-entry {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #0f2438 0%, #16324f 45%, #1e3a5f 100%);
  padding: 40px 24px;
}
.entry-container {
  width: 100%;
  max-width: 980px;
}
.entry-header {
  text-align: center;
  color: #ffffff;
  margin-bottom: 40px;
}
.brand-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 18px;
}
.brand-logo-icon {
  font-size: 40px;
  color: #5eead4;
  margin-right: 12px;
}
.brand-text {
  display: flex;
  flex-direction: column;
  text-align: left;
  line-height: 1.15;
}
.brand-name {
  font-size: 22px;
  font-weight: 600;
}
.brand-sub {
  font-size: 13px;
  color: #94a3b8;
  letter-spacing: 1px;
}
.main-title {
  font-size: 30px;
  font-weight: 600;
  margin: 0 0 6px;
  letter-spacing: 2px;
}
.sub-title {
  font-size: 14px;
  color: #94a3b8;
  letter-spacing: 1px;
}
.platform-cards {
  display: flex;
  gap: 24px;
  justify-content: center;
}
.platform-card {
  flex: 1;
  max-width: 420px;
  background: #ffffff;
  border-radius: 14px;
  padding: 28px 24px;
  cursor: pointer;
  transition: all 0.25s;
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.18);
}
.platform-card:hover {
  transform: translateY(-6px);
  box-shadow: 0 16px 40px rgba(0, 0, 0, 0.28);
}
.card-icon {
  font-size: 36px;
  color: #2563eb;
  margin-bottom: 12px;
}
.card-title {
  font-size: 20px;
  font-weight: 600;
  color: #16324f;
  margin: 0 0 6px;
}
.card-subtitle {
  font-size: 13px;
  color: #64748b;
  margin: 0 0 16px;
}
.card-features {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  margin-bottom: 20px;
}
.feature-item {
  display: flex;
  align-items: center;
  font-size: 13px;
  color: #334155;
}
.feature-icon {
  margin-right: 6px;
  color: #2563eb;
}
.enter-btn {
  width: 100%;
}

/* ===== 平台布局（管理端 / 业务端共用） ===== */
.platform-layout {
  display: flex;
  height: 100%;
  min-height: 100vh;
}
.platform-sidebar {
  width: 220px;
  flex-shrink: 0;
  background: linear-gradient(180deg, #16324f 0%, #0f2438 100%);
  color: #e2e8f0;
  display: flex;
  flex-direction: column;
}
.platform-logo {
  display: flex;
  align-items: center;
  padding: 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  cursor: pointer;
}
.logo-icon {
  font-size: 20px;
  color: #5eead4;
  margin-right: 10px;
}
.logo-text {
  font-size: 16px;
  font-weight: 600;
  color: #ffffff;
}
.platform-menu {
  flex: 1;
  padding: 12px 10px;
  overflow-y: auto;
}
.menu-group {
  margin-bottom: 8px;
}
.menu-group-title {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  font-size: 12px;
  color: #7c93ad;
  letter-spacing: 0.5px;
}
.group-icon {
  margin-right: 6px;
}
.menu-item {
  display: flex;
  align-items: center;
  padding: 10px 14px;
  margin: 2px 0;
  border-radius: 6px;
  font-size: 14px;
  color: #cbd5e1;
  cursor: pointer;
  transition: all 0.2s;
}
.menu-item:hover {
  background: rgba(255, 255, 255, 0.06);
  color: #ffffff;
}
.menu-item.active {
  background: rgba(94, 234, 212, 0.16);
  color: #5eead4;
  font-weight: 500;
}
.menu-icon {
  margin-right: 10px;
}
.platform-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}
.platform-header {
  height: 48px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  padding: 0 24px;
  background: #ffffff;
  border-bottom: 1px solid #e2e8f0;
  font-size: 14px;
}
.platform-content {
  flex: 1;
  min-height: 0;
}
/* 嵌入模式：无侧栏/头部，直接铺满 */
.platform.embed-mode .platform-layout {
  min-height: 100vh;
}
.embed-mode .platform-main {
  width: 100%;
}
</style>
