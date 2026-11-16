<!--
  元数据配置中心 — Container 组件（V5.4 术语审核已迁至业务术语管理模块）
  合并 5 个子视图为 Tab 页面：
    资产分类目录 / 数据架构管理 / 业务标签字典 / 数仓分层架构 / 安全分类字典
  遵循 §26 Container 模式，子视图保持独立不修改

  2026-09-12 下线：「画像指标管理」页签（key=profile-metric）
  原因（实测结论）：该配置是一处"孤岛配置"，没有任何模块消费它 ——
    · 表 PROFILE_METRIC_DEF（3 条：完整性/唯一性/一致性）仅由自己的 CRUD 四件套读写，
      ProfileMetricService.getAllEnabledMetrics() 无任何调用方；
    · 唯一的外部读取方是 DataCatalogView 的「业务指标」页签，但该页面不在 menuConfig.js
      的 54 个菜单组件中（业务端角色已由 DataShopView「数据超市」取代）→ 页面不可达；
    · 定义里的 SQL_TEMPLATE 占位符 ${table}/${column} 在全后端出现 0 次 → 模板从未被执行，
      不参与任何计算；「数据画像」栏目用的是另一套 PROFILING_TASK / PROFILING_COLUMN_RESULT。
  ★ 只摘入口，不做物理删除（可逆）：
    - 组件 ProfileMetricView.vue 保留
    - 服务 data/profileMetricService.js 保留
    - mock 数据保留
    - 后端 Table/DAO/Service/Controller/接口 全部保留
  恢复方式：把本文件下方被注释的 tab-pane 与 import/注册还原即可。
-->
<template>
  <div class="meta-config-center">
    <!-- 注：页面标题已由 DbMonitorIndex.vue 的 merged-header 第三层统一承接 -->

    <a-card :bordered="false">
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="asset-category" tab="资产分类目录">
          <AssetCategoryView />
        </a-tab-pane>
        <a-tab-pane key="business-domain" tab="数据架构管理">
          <BusinessDomainView />
        </a-tab-pane>
        <a-tab-pane key="business-tag" tab="业务标签字典">
          <BusinessTagView />
        </a-tab-pane>
        <a-tab-pane key="warehouse-layer" tab="数仓分层架构">
          <WarehouseLayerView />
        </a-tab-pane>
        <a-tab-pane key="security-dict" tab="安全分类字典">
          <SecurityDictView />
        </a-tab-pane>
        <!-- 2026-09-12 下线（见文件头说明），恢复时还原以下 3 行 + 对应 import/注册：
        <a-tab-pane key="profile-metric" tab="画像指标管理">
          <ProfileMetricView />
        </a-tab-pane>
        -->
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import AssetCategoryView from './AssetCategoryView.vue'
import BusinessDomainView from './BusinessDomainView.vue'
import BusinessTagView from './BusinessTagView.vue'
import WarehouseLayerView from './WarehouseLayerView.vue'
import SecurityDictView from './SecurityDictView.vue'
// 2026-09-12 下线「画像指标管理」时一并注释（恢复时取消注释 + 在 components 中注册）
// import ProfileMetricView from './ProfileMetricView.vue'

export default {
  name: 'MetaConfigCenter',
  components: {
    AssetCategoryView,
    BusinessDomainView,
    BusinessTagView,
    WarehouseLayerView,
    SecurityDictView
    // ProfileMetricView
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'asset-category',
      /**
       * 在线页签 key 白名单
       *
       * 用于守卫 checkAutoTabFromParams：旧链接 / 书签若仍带 activeTab=profile-metric，
       * a-tabs 找不到该 key 会渲染**空白面板**（静默失败，不报错），此处回退到默认页签。
       * 新增/下线页签时需同步维护本数组。
       */
      validTabs: ['asset-category', 'business-domain', 'business-tag', 'warehouse-layer', 'security-dict']
    }
  },
  mounted() {
    this.checkAutoTabFromParams()
  },
  activated() {
    this.checkAutoTabFromParams()
  },
  methods: {
    /**
     * 按导航参数（pageParams.activeTab）切换到指定页签
     *
     * 2026-09-12：加白名单校验 —— 已下线页签（如 profile-metric）若被旧链接带入，
     * a-tabs 找不到 key 会渲染空白面板且不报错，这里直接忽略并保留当前页签。
     */
    checkAutoTabFromParams() {
      var params = this.pageParams || {}
      var t = params.activeTab
      if (t && this.validTabs.indexOf(t) >= 0) {
        this.activeTab = t
      }
    }
  }
}
</script>

<style scoped>
.meta-config-center {
  padding: 0;
}
</style>
