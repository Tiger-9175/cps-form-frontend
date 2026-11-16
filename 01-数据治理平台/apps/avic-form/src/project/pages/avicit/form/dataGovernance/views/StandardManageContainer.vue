<!--
  标准管理 — Container 组件（V5.3 数据标准模块精简）
  合并：标准条目（含左侧目录树）+ 文档导入
-->
<template>
  <div class="standard-manage">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="items" tab="标准条目">
          <StandardItemList />
        </a-tab-pane>
        <a-tab-pane key="import" tab="文档导入">
          <StandardImport />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import StandardItemList from './StandardItemList.vue'
import StandardImport from './StandardImport.vue'

export default {
  name: 'StandardManageContainer',
  components: {
    StandardItemList,
    StandardImport
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'items'
    }
  },
  mounted() {
    this.checkAutoTabFromParams()
  },
  activated() {
    this.checkAutoTabFromParams()
  },
  methods: {
    checkAutoTabFromParams() {
      var params = this.pageParams || {}
      if (params.activeTab) {
        this.activeTab = params.activeTab
      }
    }
  }
}
</script>

<style scoped>
.standard-manage {
  padding: 0;
}
</style>
