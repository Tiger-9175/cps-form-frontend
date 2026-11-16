<!--
  MDM 编码规则弹窗
  @since 2026-08-06
-->
<template>
  <a-modal
    :visible="visible"
    :title="isEdit ? '编辑编码规则' : '配置编码规则'"
    width="680px"
    :confirm-loading="submitting"
    @ok="handleOk"
    @cancel="$emit('close')"
  >
    <a-alert type="info" showIcon style="margin-bottom: 16px">
      <template slot="message">编码模式说明</template>
      <template slot="description">
        支持占位符：<code>{PREFIX}</code> 前缀、<code>{DOMAIN}</code> 域编码、<code>{SEQ:n}</code> n位序列号、<code>{DATE:n}</code> 日期、<code>{RANDOM:n}</code> 随机数。
        <br />示例：<code>{PREFIX}{DOMAIN}{SEQ:6}</code> → CUSCUSTOMER000001
      </template>
    </a-alert>
    <a-form-model :model="localForm" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
      <a-form-model-item label="规则名称" required>
        <a-input v-model="localForm.ruleName" placeholder="如 客户编码规则" />
      </a-form-model-item>
      <a-form-model-item label="编码模式" required>
        <a-input v-model="localForm.rulePattern" placeholder="{PREFIX}{DOMAIN}{SEQ:6}" style="font-family: monospace" />
      </a-form-model-item>
      <a-form-model-item label="前缀">
        <a-input v-model="localForm.prefix" placeholder="如 CUS" />
      </a-form-model-item>
      <a-form-model-item label="包含域码">
        <a-switch v-model="localForm.includeDomain" />
      </a-form-model-item>
      <a-form-model-item label="序列长度">
        <a-input-number v-model="localForm.seqLength" :min="1" :max="12" style="width: 100%" />
      </a-form-model-item>
      <a-form-model-item label="当前序列号">
        <a-input-number v-model="localForm.currentSeq" :min="0" style="width: 100%" />
      </a-form-model-item>
      <a-form-model-item label="包含日期">
        <a-switch v-model="localForm.includeDate" />
      </a-form-model-item>
      <a-form-model-item v-if="localForm.includeDate" label="日期格式">
        <a-select v-model="localForm.dateFormat">
          <a-select-option value="YYYYMMDD">YYYYMMDD</a-select-option>
          <a-select-option value="yyMMdd">yyMMdd</a-select-option>
          <a-select-option value="YYYY">YYYY</a-select-option>
          <a-select-option value="YY">YY</a-select-option>
        </a-select>
      </a-form-model-item>
      <a-form-model-item label="随机数长度">
        <a-input-number v-model="localForm.randomLength" :min="0" :max="8" style="width: 100%" />
      </a-form-model-item>
      <a-form-model-item label="描述">
        <a-textarea v-model="localForm.description" :rows="2" placeholder="规则用途说明" />
      </a-form-model-item>
    </a-form-model>
  </a-modal>
</template>

<script>
const EMPTY_FORM = {
  ruleName: '', rulePattern: '{PREFIX}{SEQ:6}', prefix: '',
  includeDomain: false, seqLength: 6, currentSeq: 1,
  includeDate: false, dateFormat: 'YYYYMMDD', randomLength: 0,
  description: ''
}

export default {
  name: 'MdmCodeRuleModal',
  props: {
    visible: { type: Boolean, default: false },
    codeRule: { type: Object, default: null },
    submitting: { type: Boolean, default: false }
  },
  data() {
    return {
      localForm: { ...EMPTY_FORM }
    }
  },
  computed: {
    isEdit() {
      return !!(this.codeRule && (this.codeRule.ruleName || this.codeRule.RULE_NAME))
    }
  },
  watch: {
    codeRule: {
      immediate: true,
      handler(val) {
        if (val && (val.ruleName || val.RULE_NAME)) {
          this.localForm = {
            id: val.id || val.ID,
            ruleName: val.ruleName || val.RULE_NAME || '',
            rulePattern: val.rulePattern || val.RULE_PATTERN || '{PREFIX}{SEQ:6}',
            prefix: val.prefix || val.PREFIX || '',
            includeDomain: !!(val.includeDomain || val.INCLUDE_DOMAIN),
            seqLength: val.seqLength || val.SEQ_LENGTH || 6,
            currentSeq: val.currentSeq || val.CURRENT_SEQ || 1,
            includeDate: !!(val.includeDate || val.INCLUDE_DATE),
            dateFormat: val.dateFormat || val.DATE_FORMAT || 'YYYYMMDD',
            randomLength: val.randomLength || val.RANDOM_LENGTH || 0,
            description: val.description || val.DESCRIPTION || ''
          }
        } else {
          this.localForm = { ...EMPTY_FORM }
        }
      }
    }
  },
  methods: {
    handleOk() {
      this.$emit('save', { ...this.localForm })
    }
  }
}
</script>
