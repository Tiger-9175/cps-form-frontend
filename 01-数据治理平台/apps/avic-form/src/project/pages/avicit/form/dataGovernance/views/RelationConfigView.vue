<!--
  关系配置视图组件
  功能：关系配置页面入口，集成RelationConfigPanel组件实现表关系配置管理
-->
<template>
  <!-- 子页面布局容器：关系分组下的关系配置页面 -->
  <SubPageLayout group="relation" title="关系配置" icon="share-alt" :badge-count="0">
    <!-- 关系配置核心组件，透传 pageParams 用于从 IssuesView 跳转的修复模式 -->
    <RelationConfigPanel :page-params="pageParams" />
  </SubPageLayout>
</template>
<script>
// 导入子页面布局组件
import SubPageLayout from './SubPageLayout.vue'
// 导入关系配置面板组件
import RelationConfigPanel from '../components/RelationConfigPanel.vue'

// 导入 Mock 数据加载器

export default {
  // 组件名称
  name: 'RelationConfigView',
  // 注册的子组件
  components: { SubPageLayout, RelationConfigPanel},
  // 接收父组件传递的参数
  props: {
    pageParams: {
      type: Object,
      default: () => ({})
    }
  },
  mounted() {
  }
}
</script>
