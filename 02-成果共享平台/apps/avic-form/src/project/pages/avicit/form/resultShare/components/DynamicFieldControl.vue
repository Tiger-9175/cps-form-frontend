<!--
  DynamicFieldControl —— 单控件渲染器（按 fieldType 分派）
  严格使用 ant-design-vue 1.7.8 存在的 API（禁用 a-space/a-image/a-typography/#bodyCell/:fieldNames）
  ATTACHMENT 不在此组件内处理（由 AttachmentSlot 独立承载）
-->
<template>
  <!-- 数字 -->
  <a-input-number
    v-if="def.fieldType === 'NUMBER'"
    :value="value"
    :disabled="disabled"
    :placeholder="def.placeholder"
    style="width: 100%"
    @change="v => $emit('input', v)"
  />

  <!-- 日期（1.7.8 用 @change(date, dateString) 取第二个参） -->
  <a-date-picker
    v-else-if="def.fieldType === 'DATE'"
    :value="value"
    :disabled="disabled"
    value-format="YYYY-MM-DD"
    style="width: 100%"
    @change="(d, ds) => $emit('input', ds)"
  />

  <!-- 日期时间 -->
  <a-date-picker
    v-else-if="def.fieldType === 'DATETIME'"
    :value="value"
    :disabled="disabled"
    show-time
    value-format="YYYY-MM-DD HH:mm:ss"
    style="width: 100%"
    @change="(d, ds) => $emit('input', ds)"
  />

  <!-- 下拉单选 -->
  <a-select
    v-else-if="def.fieldType === 'SELECT'"
    :value="value"
    :disabled="disabled"
    :options="options"
    :placeholder="def.placeholder || '请选择'"
    allow-clear
    show-search
    option-filter-prop="label"
    style="width: 100%"
    @change="v => $emit('input', v)"
  />

  <!-- 下拉多选 -->
  <a-select
    v-else-if="def.fieldType === 'MULTI_SELECT'"
    :value="value"
    :disabled="disabled"
    :options="options"
    :placeholder="def.placeholder || '请选择'"
    mode="multiple"
    allow-clear
    option-filter-prop="label"
    style="width: 100%"
    @change="v => $emit('input', v)"
  />

  <!-- 标签 -->
  <a-select
    v-else-if="def.fieldType === 'TAGS'"
    :value="value"
    :disabled="disabled"
    mode="tags"
    :placeholder="def.placeholder || '输入后回车'"
    style="width: 100%"
    @change="v => $emit('input', v)"
  />

  <!-- 人员 / 单位：有数据源用下拉，否则降级为文本输入（架构 §8.6 待确认项 Q10） -->
  <a-select
    v-else-if="(def.fieldType === 'USER' || def.fieldType === 'ORG') && options.length"
    :value="value"
    :disabled="disabled"
    :options="options"
    :placeholder="def.placeholder || '请选择'"
    allow-clear
    show-search
    option-filter-prop="label"
    style="width: 100%"
    @change="v => $emit('input', v)"
  />
  <a-input
    v-else-if="def.fieldType === 'USER' || def.fieldType === 'ORG'"
    :value="value"
    :disabled="disabled"
    :placeholder="def.placeholder || '请输入'"
    @change="e => $emit('input', e.target.value)"
  />

  <!-- 富文本（vue2-editor，依赖已在 package.json；懒加载，避免影响首屏） -->
  <rich-text-editor
    v-else-if="def.fieldType === 'RICH_TEXT'"
    :value="value"
    :disabled="disabled"
    @input="v => $emit('input', v)"
  />

  <!-- 多行文本 -->
  <a-textarea
    v-else-if="def.fieldType === 'TEXTAREA'"
    :value="value"
    :disabled="disabled"
    :rows="4"
    :placeholder="def.placeholder"
    @change="e => $emit('input', e.target.value)"
  />

  <!-- 单行文本（含降级兜底） -->
  <a-input
    v-else
    :value="value"
    :disabled="disabled"
    :placeholder="def.placeholder"
    @change="e => $emit('input', e.target.value)"
  />
</template>

<script>
export default {
  name: 'DynamicFieldControl',
  components: {
    // 异步注册富文本编辑器（含其样式），未用到 RICH_TEXT 时不加载
    RichTextEditor: () => Promise.all([
      import('vue2-editor/dist/vue2-editor.css'),
      import('vue2-editor')
    ]).then(([, m]) => m.VueEditor || m.default)
  },
  props: {
    def: { type: Object, required: true },
    value: { type: [String, Number, Boolean, Array, Object], default: undefined },
    options: { type: Array, default: () => [] },
    disabled: { type: Boolean, default: false }
  }
}
</script>
