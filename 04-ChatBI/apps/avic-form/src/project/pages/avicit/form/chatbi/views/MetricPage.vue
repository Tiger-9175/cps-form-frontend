<template>
  <div class="admin-page-wrap">
    <MetricAdmin />
  </div>
</template>

<script>
import MetricAdmin from '../components/MetricAdmin.vue'

export default {
  name: 'AdminMetricPage',
  components: { MetricAdmin }
}
</script>

<style scoped>
.admin-page-wrap {
  max-width: 1280px;
  background: #fff;
  border-radius: 14px;
  border: 1px solid #e9ebf3;
  padding: 16px 18px 8px;
}
</style>
