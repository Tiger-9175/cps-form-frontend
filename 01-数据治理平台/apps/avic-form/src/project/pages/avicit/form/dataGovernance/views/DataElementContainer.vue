<!--
  数据元管理 — Container 组件（M2）
  合并：数据元目录 + 字段映射 + 合规检查
-->
<template>
  <div class="data-element-container">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false" @change="onTabChange">
        <a-tab-pane key="list" tab="数据元目录">
          <DataElementList ref="dataElementList" v-if="activeTab === 'list' || tabsLoaded.list" />
        </a-tab-pane>
        <a-tab-pane key="mapping" tab="字段映射">
          <DataElementMapping v-if="activeTab === 'mapping' || tabsLoaded.mapping" />
        </a-tab-pane>
        <a-tab-pane key="check" tab="合规检查">
          <DataElementCheck v-if="activeTab === 'check' || tabsLoaded.check" />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import DataElementList from './DataElementList.vue'
import DataElementMapping from './DataElementMapping.vue'
import DataElementCheck from './DataElementCheck.vue'

export default {
  name: 'DataElementContainer',
  components: {
    DataElementList,
    DataElementMapping,
    DataElementCheck
  },
  props: {
    pageParams: { type: Object, default: function() { return {} } }
  },
  data: function() {
    return {
      activeTab: 'list',
      tabsLoaded: {
        list: false,
        mapping: false,
        check: false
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
    // 顶栏「新建数据元」按钮点击：切换到数据元目录 tab 并打开新建弹窗
    handlePrimaryAction: function() {
      if (this.activeTab !== 'list') {
        this.activeTab = 'list'
        this.tabsLoaded.list = true
      }
      var self = this
      this.$nextTick(function() {
        var list = self.$refs.dataElementList
        if (list && typeof list.showAddModal === 'function') {
          list.showAddModal()
        } else {
          self.$message && self.$message.info('数据元目录尚未加载完成，请稍后重试')
        }
      })
    }
  }
}
</script>

<style scoped>
.data-element-container {
  padding: 0;
}
</style>
