<!--
  关系发现视图组件
  功能：关系发现页面入口，集成RelationDiscoveryPanel组件实现自动发现表间关系
-->
<template>
  <SubPageLayout group="relation" title="关系发现" icon="apartment" :badge-count="badgeCount">
    <RelationDiscoveryPanel />
  </SubPageLayout>
</template>
<script>
import SubPageLayout from './SubPageLayout.vue'
import RelationDiscoveryPanel from '../components/RelationDiscoveryPanel.vue'

import monitorService from '../data/monitorService'
export default {
  name: 'RelationDiscoveryView',
  components: { SubPageLayout, RelationDiscoveryPanel},
  data() { return { badgeCount: 0 } },
  created() {
    this.fetchBadgeCount()
  },
  mounted() {
  },
  // keep-alive 激活时刷新Badge计数
  activated() {
    this.fetchBadgeCount()
  },
  methods: {
    async fetchBadgeCount() {
      try {
        const summary = await monitorService.getSummary()
        this.badgeCount = (summary.badgeCounts && summary.badgeCounts.relationDiscovery != null) ? summary.badgeCounts.relationDiscovery : 0 || 0
      } catch {
        this.badgeCount = 0
      }
    }
  }
}
</script>
