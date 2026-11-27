<template>
  <div class="next-shell">
    <main class="next-main">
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
      currentPath: 'chat'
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

.next-main { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.next-content { padding: 18px 22px 28px; min-height: 0; }
</style>
