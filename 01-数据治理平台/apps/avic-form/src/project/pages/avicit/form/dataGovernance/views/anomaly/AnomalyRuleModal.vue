<template>
  <a-modal
    :title="ruleForm.id ? '编辑告警规则' : '新增告警规则'"
    :visible="visible"
    :confirm-loading="submitting"
    @ok="onSubmit"
    @cancel="onClose"
    ok-text="保存"
    cancel-text="取消"
  >
    <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
      <a-form-item label="规则名称" required>
        <a-input v-model="ruleForm.ruleName" placeholder="输入规则名称" />
      </a-form-item>
      <a-form-item label="事件类型" required>
        <a-select v-model="ruleForm.eventType">
          <a-select-option value="BURST_ACCESS">突发访问</a-select-option>
          <a-select-option value="OFF_HOURS_ACCESS">非工作时间访问</a-select-option>
          <a-select-option value="EXCESSIVE_DOWNLOAD">大量下载</a-select-option>
          <a-select-option value="UNAUTHORIZED_ATTEMPT">越权尝试</a-select-option>
          <a-select-option value="DATA_EXFILTRATION">数据外泄</a-select-option>
        </a-select>
      </a-form-item>
      <a-form-item label="偏离阈值" required>
        <a-input-number v-model="ruleForm.deviationThreshold" :min="0.1" :max="100" :step="0.1" style="width: 100%;" />
      </a-form-item>
      <a-form-item label="风险权重">
        <a-input-number v-model="ruleForm.riskWeight" :min="0.1" :max="10" :step="0.1" style="width: 100%;" />
      </a-form-item>
      <a-form-item label="通知渠道">
        <a-input v-model="ruleForm.notifyChannels" placeholder="多个渠道用逗号分隔" />
      </a-form-item>
      <a-form-item label="状态">
        <a-select v-model="ruleForm.status">
          <a-select-option value="ACTIVE">启用</a-select-option>
          <a-select-option value="INACTIVE">停用</a-select-option>
        </a-select>
      </a-form-item>
      <a-form-item label="描述">
        <a-textarea v-model="ruleForm.description" placeholder="规则描述" :rows="2" />
      </a-form-item>
    </a-form>
  </a-modal>
</template>

<script>
const DEFAULT_RULE_FORM = {
  id: null,
  ruleName: '',
  eventType: 'BURST_ACCESS',
  deviationThreshold: 2.0,
  riskWeight: 1.0,
  notifyChannels: '',
  status: 'ACTIVE',
  description: ''
}

export default {
  name: 'AnomalyRuleModal',
  props: {
    visible: { type: Boolean, default: false },
    rule: { type: Object, default: function () { return null } },
    submitting: { type: Boolean, default: false }
  },
  data () {
    return {
      ruleForm: { ...DEFAULT_RULE_FORM }
    }
  },
  watch: {
    visible (val) {
      if (val) {
        if (this.rule && this.rule.id) {
          this.ruleForm = { ...this.rule }
        } else {
          this.ruleForm = { ...DEFAULT_RULE_FORM }
        }
      }
    }
  },
  methods: {
    onClose () {
      this.$emit('update:visible', false)
      this.$emit('close')
    },

    onSubmit () {
      if (!this.ruleForm.ruleName) {
        this.$message.warning('请输入规则名称')
        return
      }
      this.$emit('submit', this.ruleForm)
    }
  }
}
</script>
