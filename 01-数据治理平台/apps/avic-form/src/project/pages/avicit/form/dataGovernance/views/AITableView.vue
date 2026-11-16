<!--
  AI建表页面视图组件
  功能：提供AI智能建表功能的页面入口，集成AITableCreator组件实现AI辅助创建数据表
-->
<template>
  <!-- 子页面布局容器：表结构分组下的AI建表页面 -->
  <SubPageLayout group="schema" title="AI建表" icon="robot" :badge-count="0">
    <!-- AI建表核心组件 -->
    <AITableCreator />
  </SubPageLayout>
</template>
<script>
// 导入子页面布局组件
import SubPageLayout from './SubPageLayout.vue'
// 导入AI建表核心组件
import AITableCreator from '../components/AITableCreator.vue'

export default {
  // 组件名称
  name: 'AITableView',
  // 注册的子组件
  components: { SubPageLayout, AITableCreator },
  mounted() {
  }
}
</script>
