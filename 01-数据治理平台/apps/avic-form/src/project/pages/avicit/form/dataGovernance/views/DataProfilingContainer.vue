<!--
  数据画像 — Container 组件（V5.3 数据质量模块精简）
  独立展示数据画像功能
-->
<template>
  <div class="data-profiling">

    <a-card :bordered="false" >
      <DataProfilingView />
    </a-card>
  </div>
</template>

<script>
import DataProfilingView from './DataProfilingView.vue'

export default {
  name: 'DataProfilingContainer',
  components: {
    DataProfilingView
  }
}
</script>

<style scoped>
.data-profiling {
  padding: 0;
}
</style>
