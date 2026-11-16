<!--
  安全策略 — Container 组件（V5.3 数据安全模块精简）
  合并：脱敏策略管理 + 行列级访问控制 + 数据水印管理
  遵循 MetaConfigCenter 的 a-tabs 模式
-->
<template>
  <div class="security-policy">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="mask" tab="脱敏策略管理">
          <DataMaskPolicyManage />
        </a-tab-pane>
        <a-tab-pane key="access" tab="行列级访问控制">
          <DataAccessControlView />
        </a-tab-pane>
        <a-tab-pane key="watermark" tab="数据水印管理">
          <DataWatermarkView />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import DataMaskPolicyManage from './DataMaskPolicyManage.vue'
import DataAccessControlView from './DataAccessControlView.vue'
import DataWatermarkView from './DataWatermarkView.vue'

export default {
  name: 'SecurityPolicyContainer',
  components: {
    DataMaskPolicyManage,
    DataAccessControlView,
    DataWatermarkView
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'mask'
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
.security-policy {
  padding: 0;
}
</style>
