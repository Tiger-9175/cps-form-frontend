<!--
  表结构浏览视图组件
  功能：表结构浏览页面入口，集成SchemaBrowser组件实现数据表结构浏览和查询
-->
<template>
  <!-- 子页面布局容器：表结构分组下的表结构浏览页面 -->
  <SubPageLayout group="schema" title="表结构浏览" icon="table" :badge-count="0">
    <!-- 表结构浏览核心组件 -->
    <SchemaBrowser :highlight-type="highlightType" />
  </SubPageLayout>
</template>
<script>
// 导入子页面布局组件
import SubPageLayout from './SubPageLayout.vue'
// 导入表结构浏览组件
import SchemaBrowser from '../components/SchemaBrowser.vue'

export default {
  // 组件名称
  name: 'SchemaView',
  // 注册的子组件
  components: { SubPageLayout, SchemaBrowser},
  // 接收父组件传递的参数
  props: {
    pageParams: {
      type: Object,
      default: () => ({})
    }
  },
  // 计算属性：提取 highlightType 参数
  computed: {
    highlightType() {
      return this.pageParams.highlightType || ''
    }
  },
  // 监听 pageParams 变化，触发子组件重新加载高亮数据
  // 注意：highlightType 是 props，通过父组件传递，子组件内部会自动响应变化
}
</script>
