<!--
  忽略原因弹窗组件
  功能：确认忽略问题并输入忽略原因

  2026-09-12：新增 `count` 属性以支持批量忽略（「整改中心 → 问题处置」）。
  原先只用于单条，文案写死"该问题"。
-->
<template>
  <a-modal
    :visible="visible"
    :title="count > 1 ? `确认忽略选中的 ${count} 条问题` : '确认忽略该问题'"
    @cancel="$emit('cancel')"
    @ok="handleConfirm"
    okText="确认忽略"
    cancelText="取消"
    width="480px"
  >
    <p class="ignore-modal-tip">
      忽略后{{ count > 1 ? '这些' : '该' }}问题将标记为"已忽略"，同时会写入忽略规则，下次质量检查不会再重复报告。
    </p>
    <a-form-model :label-col="{ span: 0 }" :wrapper-col="{ span: 24 }">
      <a-form-model-item label="">
        <a-input
          v-model="reason"
          placeholder="可选：输入忽略原因"
          allow-clear
        />
      </a-form-model-item>
    </a-form-model>
  </a-modal>
</template>

<script>
export default {
  name: 'IssuesIgnoreModal',
  props: {
    visible: { type: Boolean, default: false },
    /** 忽略条数：>1 时文案切换为批量口径 */
    count: { type: Number, default: 1 }
  },
  data() {
    return {
      reason: ''
    }
  },
  watch: {
    visible(val) {
      if (val) {
        this.reason = ''
      }
    }
  },
  methods: {
    handleConfirm() {
      this.$emit('confirm', this.reason)
    }
  }
}
</script>

<style lang="less" scoped>
@import '../../styles/variables.less';

.ignore-modal-tip {
  color: @text-color-muted;
  margin-bottom: @space-md;
  font-size: @font-size-body;
}
</style>
