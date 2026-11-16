<!--
  参考数据/码表管理 — Container 组件（M3）
  合并：码表目录 + 码值管理 + 码值映射 + 统计分析
  遵循 SecurityOverviewContainer 的 a-tabs 模式
-->
<template>
  <div class="reference-data-container">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false" @change="onTabChange">
        <a-tab-pane key="dict" tab="码表目录">
          <ReferenceDictView ref="referenceDictView" v-if="activeTab === 'dict' || tabsLoaded.dict" />
        </a-tab-pane>
        <a-tab-pane key="value" tab="码值管理">
          <ReferenceValueView v-if="activeTab === 'value' || tabsLoaded.value" />
        </a-tab-pane>
        <a-tab-pane key="mapping" tab="码值映射">
          <ReferenceMappingView v-if="activeTab === 'mapping' || tabsLoaded.mapping" />
        </a-tab-pane>
        <a-tab-pane key="stats" tab="统计分析">
          <ReferenceStatsView v-if="activeTab === 'stats' || tabsLoaded.stats" />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import ReferenceDictView from './ReferenceDictView.vue'
import ReferenceValueView from './ReferenceValueView.vue'
import ReferenceMappingView from './ReferenceMappingView.vue'
import ReferenceStatsView from './ReferenceStatsView.vue'

export default {
  name: 'ReferenceDataContainer',
  components: {
    ReferenceDictView,
    ReferenceValueView,
    ReferenceMappingView,
    ReferenceStatsView
  },
  props: {
    pageParams: { type: Object, default: function() { return {} } }
  },
  data: function() {
    return {
      activeTab: 'dict',
      tabsLoaded: {
        dict: false,
        value: false,
        mapping: false,
        stats: false
      },
      loading: true
    }
  },
  mounted: function() {
    this.checkAutoTabFromParams()
  },
  activated: function() {
    this.checkAutoTabFromParams()
  },
  methods: {
    checkAutoTabFromParams: function() {
      var params = this.pageParams || {}
      if (params.activeTab) {
        this.activeTab = params.activeTab
      }
      // 容器本身不取数，子组件各自加载；此处仅复位 loading
      this.loading = false
      this.onTabChange(this.activeTab)
    },
    onTabChange: function(key) {
      this.tabsLoaded[key] = true
    },
    // 顶栏「新建码表」按钮点击：切换到码表目录 tab 并打开新增弹窗
    handlePrimaryAction: function() {
      if (this.activeTab !== 'dict') {
        this.activeTab = 'dict'
        this.tabsLoaded.dict = true
      }
      var self = this
      this.$nextTick(function() {
        var view = self.$refs.referenceDictView
        if (view && typeof view.showAddModal === 'function') {
          view.showAddModal()
        } else {
          self.$message && self.$message.info('码表目录尚未加载完成，请稍后重试')
        }
      })
    }
  }
}
</script>

<style scoped>
.reference-data-container {
  padding: 0;
}
</style>
