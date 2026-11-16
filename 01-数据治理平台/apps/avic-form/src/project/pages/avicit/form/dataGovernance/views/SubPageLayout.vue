<!--
  子页面布局组件（统一风格：蓝色竖条 + icon + 标题 + 操作按钮）
-->
<template>
  <div class="sub-page">
    <!-- 统一页面标题栏 -->
    <div class="page-section-header">
      <h3 class="page-title">
        <span class="title-bar"></span>
        <a-icon v-if="icon" :type="icon" class="title-icon" />
        {{ title }}
      </h3>
      <div class="page-section-actions">
        <a-badge v-if="badgeCount > 0" :count="badgeCount" :overflow-count="99" />
        <slot name="title-action" />
      </div>
    </div>
    <!-- 筛选区域 -->
    <div class="sub-page-filter" v-if="$slots.filter">
      <slot name="filter" />
    </div>
    <!-- 主内容区域 -->
    <div class="sub-page-content">
      <slot />
    </div>
  </div>
</template>

<script>
export default {
  name: 'SubPageLayout',
  props: {
    group: { type: String, default: '' },
    title: { type: String, required: true },
    icon: { type: String, default: '' },
    badgeCount: { type: Number, default: 0 }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.sub-page {
  padding: 0;
}

.sub-page-filter {
  margin-bottom: @space-md;
  padding: @space-md @space-lg;
  background: @bg-color;
  border-radius: @card-radius;
  border: 1px solid @border-color;
  box-shadow: @shadow-sm;
}

.sub-page-content {
  background: @bg-color;
  border-radius: @card-radius;
  border: 1px solid @border-color;
  padding: @space-lg;
  box-shadow: @shadow-sm;
  transition: box-shadow @animation-duration @animation-ease;

  &:hover {
    box-shadow: @shadow-1;
  }
}
</style>
