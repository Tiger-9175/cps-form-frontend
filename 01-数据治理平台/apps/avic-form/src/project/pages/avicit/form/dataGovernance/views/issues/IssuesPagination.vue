<!--
  质量分页组件
  功能：a-pagination 替代 vxe-pager（vxe-table 3.x 不含分页器）
-->
<template>
  <a-pagination
    :current="current"
    :page-size="pageSize"
    :total="total"
    :page-size-options="['10', '20', '50', '100']"
    :show-size-changer="true"
    :show-quick-jumper="true"
    :show-total="(total, range) => `共 ${total} 条`"
    @change="$emit('change', $event)"
    @showSizeChange="$emit('size-change', $event)"
    style="margin-top: 16px; text-align: right;"
  />
</template>

<script>
export default {
  name: 'IssuesPagination',
  props: {
    current: { type: Number, default: 1 },
    pageSize: { type: Number, default: 20 },
    total: { type: Number, default: 0 }
  }
}
</script>
