<template>
  <div class="next-shell">
    <aside class="next-sidebar">
      <div class="next-brand" @click="go('chat')">
        <div class="next-logo">N</div>
        <div>
          <div class="next-brand-title">ChatBI Next</div>
          <div class="next-brand-sub">受控语义问数</div>
        </div>
      </div>

      <div class="next-badge">NEW · 独立平台</div>

      <nav class="next-nav">
        <div
          v-for="item in navItems"
          :key="item.path"
          class="next-nav-item"
          :class="{ active: currentPath === item.path }"
          @click="go(item.path)"
        >
          <a-icon :type="item.icon" />
          <span>{{ item.title }}</span>
          <span v-if="item.tag" class="next-nav-tag">{{ item.tag }}</span>
        </div>
      </nav>

      <div class="next-sidebar-foot">
        <div class="next-foot-line">语义版本</div>
        <div class="next-foot-value">pilot-2026-11</div>
        <div class="next-foot-line">后端</div>
        <div class="next-foot-value">127.0.0.1:11005</div>
      </div>
    </aside>

    <main class="next-main">
      <header class="next-header">
        <div>
          <div class="next-crumb">智能问数 Next / {{ currentPage.title }}</div>
          <div class="next-header-sub">{{ currentPage.subtitle }}</div>
        </div>
        <div class="next-header-right">
          <span class="next-status-dot"></span>
          <span class="next-status-text">新平台 · 独立运行</span>
          <a-button size="small" icon="reload" @click="$refs.page && $refs.page.refresh && $refs.page.refresh()">
            刷新
          </a-button>
        </div>
      </header>

      <section class="next-content">
        <component :is="currentComponent" ref="page" @navigate="go" />
      </section>
    </main>
  </div>
</template>

<script>
import NextChatPage from '../views/NextChatPage.vue'
import NextDatasetsPage from '../views/NextDatasetsPage.vue'
import NextBenchmarkPage from '../views/NextBenchmarkPage.vue'
import NextDiagnosticsPage from '../views/NextDiagnosticsPage.vue'

const NAV = [
  { path: 'chat', title: '智能问答', icon: 'message', subtitle: '自然语言 → 语义数据集 → 受控 SQL', component: NextChatPage, tag: 'NEW' },
  { path: 'datasets', title: '语义数据集', icon: 'database', subtitle: '10 个试点数据集与字段能力', component: NextDatasetsPage },
  { path: 'benchmark', title: '评测中心', icon: 'experiment', subtitle: '独立 Ground Truth 与双跑基线', component: NextBenchmarkPage },
  { path: 'diagnostics', title: 'SQL 诊断', icon: 'safety-certificate', subtitle: 'SQL Guard 与执行边界', component: NextDiagnosticsPage }
]

export default {
  name: 'ChatBiNextIndex',
  components: { NextChatPage, NextDatasetsPage, NextBenchmarkPage, NextDiagnosticsPage },
  data() {
    return {
      currentPath: 'chat',
      navItems: NAV
    }
  },
  computed: {
    currentPage() {
      return NAV.find(x => x.path === this.currentPath) || NAV[0]
    },
    currentComponent() {
      return this.currentPage.component
    }
  },
  watch: {
    '$route': {
      immediate: true,
      handler() {
        this.resolveRoute()
      }
    }
  },
  methods: {
    go(path) {
      if (!path) return
      if (NAV.some(x => x.path === path)) {
        this.currentPath = path
      }
    },
    resolveRoute() {
      let menu = ''
      if (this.$route && this.$route.query && this.$route.query.menu) {
        menu = String(this.$route.query.menu)
      }
      if (!menu && typeof window !== 'undefined' && window.$wujie && window.$wujie.props) {
        menu = String(window.$wujie.props.menu || window.$wujie.props.targetPath || '')
      }
      if (!menu && typeof window !== 'undefined' && window.location && window.location.search) {
        const query = new URLSearchParams(window.location.search)
        menu = query.get('menu') || query.get('targetPath') || ''
      }
      if (!menu && this.$route && this.$route.path) {
        menu = String(this.$route.path).replace(/^\/+/, '').split('?')[0]
      }
      const normalized = menu
        .replace(/^cps-cn\./i, '')
        .replace(/^next-?/i, '')
        .replace(/^cn-?/i, '')
        .replace(/^\/+/, '')
        .toLowerCase()
      const hit = NAV.find(x => x.path === normalized || x.path === normalized.replace(/-/g, ''))
      if (hit) this.currentPath = hit.path
    }
  }
}
</script>

<style scoped>
.next-shell {
  display: flex;
  min-height: calc(100vh - 90px);
  background: #f5f7fb;
  color: #162033;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
}

.next-sidebar {
  width: 224px;
  flex: 0 0 224px;
  background: linear-gradient(180deg, #111827 0%, #172554 100%);
  color: #e5e7eb;
  padding: 18px 14px 14px;
  display: flex;
  flex-direction: column;
}

.next-brand { display: flex; gap: 10px; align-items: center; cursor: pointer; }
.next-logo {
  width: 32px; height: 32px; border-radius: 9px;
  display: flex; align-items: center; justify-content: center;
  background: linear-gradient(135deg, #22d3ee, #6366f1);
  color: #fff; font-weight: 800; font-size: 16px;
}
.next-brand-title { font-size: 14px; font-weight: 700; letter-spacing: 0.3px; }
.next-brand-sub { font-size: 10px; color: #93c5fd; margin-top: 2px; }
.next-badge {
  display: inline-block; align-self: flex-start; margin: 14px 0 18px;
  padding: 2px 7px; border-radius: 10px; font-size: 9px; letter-spacing: 1px;
  color: #67e8f9; background: rgba(34, 211, 238, 0.12); border: 1px solid rgba(34, 211, 238, 0.25);
}
.next-nav { display: flex; flex-direction: column; gap: 4px; }
.next-nav-item {
  display: flex; align-items: center; gap: 10px;
  padding: 10px 11px; border-radius: 8px; color: #cbd5e1;
  font-size: 12px; cursor: pointer; transition: all .15s;
}
.next-nav-item:hover { background: rgba(255,255,255,.06); color: #fff; }
.next-nav-item.active { background: rgba(34, 211, 238, 0.12); color: #67e8f9; font-weight: 600; }
.next-nav-tag { margin-left: auto; font-size: 8px; color: #67e8f9; border: 1px solid rgba(34,211,238,.4); border-radius: 6px; padding: 0 4px; }
.next-sidebar-foot { margin-top: auto; padding-top: 16px; border-top: 1px solid rgba(255,255,255,.08); }
.next-foot-line { font-size: 9px; color: #64748b; margin-top: 7px; }
.next-foot-value { font-size: 10px; color: #cbd5e1; margin-top: 2px; }

.next-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.next-header {
  min-height: 68px; padding: 14px 22px; background: #fff;
  border-bottom: 1px solid #e7ebf3; display: flex; align-items: center; justify-content: space-between;
}
.next-crumb { font-size: 15px; font-weight: 700; color: #111827; }
.next-header-sub { font-size: 11px; color: #8b93a7; margin-top: 4px; }
.next-header-right { display: flex; align-items: center; gap: 8px; color: #64748b; font-size: 11px; }
.next-status-dot { width: 7px; height: 7px; border-radius: 50%; background: #10b981; box-shadow: 0 0 0 3px rgba(16,185,129,.12); }
.next-status-text { margin-right: 8px; }
.next-content { padding: 18px 22px 28px; min-height: 0; }
</style>
