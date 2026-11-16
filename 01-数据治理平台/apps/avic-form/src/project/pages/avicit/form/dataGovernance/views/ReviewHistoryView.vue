<!--
  审查历史视图组件
  功能：审查历史页面入口，集成ReviewHistoryPanel组件展示关系审查历史记录
-->
<template>
  <!-- 子页面布局容器：关系分组下的审查历史页面 -->
  <SubPageLayout group="relation" title="审查历史" icon="history" :badge-count="0">
    <!-- 审查历史核心组件 -->
    <ReviewHistoryPanel />
  </SubPageLayout>
</template>
<script>
// 导入子页面布局组件
import SubPageLayout from './SubPageLayout.vue'
// 导入审查历史面板组件
import ReviewHistoryPanel from '../components/ReviewHistoryPanel.vue'
// 导入 Mock 数据加载器

export default {
  // 组件名称
  name: 'ReviewHistoryView',
  // 注册的子组件
  components: { SubPageLayout, ReviewHistoryPanel},
  mounted() {
  }
}
</script>
