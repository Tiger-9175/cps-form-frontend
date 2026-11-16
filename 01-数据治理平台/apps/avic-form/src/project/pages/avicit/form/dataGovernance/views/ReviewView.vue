<!--
  人工审查视图组件
  功能：人工审查页面入口，集成ReviewPanel组件实现表关系的人工审核功能
-->
<template>
  <SubPageLayout group="relation" title="人工审查" icon="audit" :badge-count="badgeCount">
    <ReviewPanel />
  </SubPageLayout>
</template>
<script>
import SubPageLayout from './SubPageLayout.vue'
import ReviewPanel from '../components/ReviewPanel.vue'

import monitorService from '../data/monitorService'
export default {
  name: 'ReviewView',
  components: { SubPageLayout, ReviewPanel},
  data() { return { badgeCount: 0 } },
  created() {
    this.fetchBadgeCount()
  },
  mounted() {
  },
  methods: {
    async fetchBadgeCount() {
      try {
        const summary = await monitorService.getSummary()
        this.badgeCount = (summary.badgeCounts && summary.badgeCounts.review != null) ? summary.badgeCounts.review : 0 || 0
      } catch {
        this.badgeCount = 0
      }
    }
  }
}
</script>
