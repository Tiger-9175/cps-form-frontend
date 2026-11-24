<!--
  MDM 属性定义弹窗
  @since 2026-08-06
-->
<template>
  <a-modal
    :visible="visible"
    :title="isEdit ? '编辑属性' : '新增属性'"
    width="640px"
    :confirm-loading="submitting"
    @ok="handleOk"
    @cancel="$emit('close')"
  >
    <a-form-model :model="localForm" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
      <a-form-model-item label="属性编码" required>
        <a-input v-model="localForm.attrCode" placeholder="如 name / tax_id / legal_person" :disabled="isEdit" />
      </a-form-model-item>
      <a-form-model-item label="属性名称" required>
        <a-input v-model="localForm.attrName" placeholder="如 客户名称" />
      </a-form-model-item>
      <a-form-model-item label="数据类型" required>
        <a-select v-model="localForm.dataType" placeholder="选择数据类型">
          <a-select-option value="STRING">STRING 字符串</a-select-option>
          <a-select-option value="NUMBER">NUMBER 数字</a-select-option>
          <a-select-option value="ENUM">ENUM 枚举</a-select-option>
          <a-select-option value="DATE">DATE 日期</a-select-option>
        </a-select>
      </a-form-model-item>
      <a-form-model-item label="长度">
        <a-input-number v-model="localForm.dataLength" :min="1" :max="4000" style="width: 100%" />
      </a-form-model-item>
      <a-form-model-item v-if="localForm.dataType === 'ENUM'" label="枚举值">
        <a-textarea
          v-model="localForm.enumValues"
          :rows="2"
          placeholder="逗号分隔，如 AAA,AA,A,BBB 或 0=活跃,1=暂停,2=注销"
        />
      </a-form-model-item>
      <a-form-model-item label="标记">
        <a-checkbox-group v-model="localFlags">
          <a-checkbox value="isUnique">唯一</a-checkbox>
          <a-checkbox value="isMandatory">必填</a-checkbox>
          <a-checkbox value="isKeyAttr">关键属性</a-checkbox>
          <!-- 2026-11-24 新增：控制该字段在录入表单与导出中的可见性/可编辑性 -->
          <a-checkbox value="isVisible">在表单中显示</a-checkbox>
          <a-checkbox value="isEditable">允许手工编辑</a-checkbox>
        </a-checkbox-group>
        <div class="attr-hint">不勾「显示」时，该字段在录入表单、列表列、CSV 导出中都不出现</div>
      </a-form-model-item>
      <a-form-model-item label="默认值">
        <a-input v-model="localForm.defaultValue" placeholder="新建记录时的默认值" />
      </a-form-model-item>
      <a-form-model-item label="占位提示">
        <a-input v-model="localForm.placeholder" placeholder="表单输入框提示文字" />
      </a-form-model-item>
      <!-- 校验规则：录入 / 导入时按此校验，采集数据则标记 VALIDATION_STATUS -->
      <a-form-model-item label="校验规则">
        <a-select v-model="validationType" style="width: 100%">
          <a-select-option value="NONE">不校验</a-select-option>
          <a-select-option value="REGEX">正则匹配</a-select-option>
          <a-select-option value="RANGE">数值范围</a-select-option>
          <a-select-option value="LENGTH">文本长度</a-select-option>
        </a-select>
      </a-form-model-item>
      <a-form-model-item v-if="validationType === 'REGEX'" label="正则表达式">
        <a-input v-model="validationPattern" placeholder="如 ^[A-Z]{2}\d{6}$" />
      </a-form-model-item>
      <a-form-model-item v-if="validationType === 'RANGE' || validationType === 'LENGTH'" :label="validationType === 'RANGE' ? '最小值' : '最小长度'">
        <a-input-number v-model="validationMin" style="width: 100%" />
      </a-form-model-item>
      <a-form-model-item v-if="validationType === 'RANGE' || validationType === 'LENGTH'" :label="validationType === 'RANGE' ? '最大值' : '最大长度'">
        <a-input-number v-model="validationMax" style="width: 100%" />
      </a-form-model-item>
      <a-form-model-item v-if="validationType !== 'NONE'" label="失败提示">
        <a-input v-model="validationMsg" placeholder="校验不通过时展示给用户的文案" />
      </a-form-model-item>
      <a-form-model-item label="排序">
        <a-input-number v-model="localForm.sortOrder" :min="0" style="width: 100%" />
      </a-form-model-item>
    </a-form-model>
  </a-modal>
</template>

<script>
const EMPTY_FORM = {
  attrCode: '', attrName: '', dataType: 'STRING', dataLength: 200,
  enumValues: '', defaultValue: '', placeholder: '', sortOrder: 0
}

export default {
  name: 'MdmAttributeModal',
  props: {
    visible: { type: Boolean, default: false },
    attribute: { type: Object, default: null },
    submitting: { type: Boolean, default: false },
    defaultSortOrder: { type: Number, default: 0 }
  },
  data() {
    return {
      localForm: { ...EMPTY_FORM },
      localFlags: [],
      // 校验规则（2026-11-24 新增）：类型 + 参数 + 提示，提交时组装成 JSON 存 VALIDATION_RULE
      validationType: 'NONE',
      validationPattern: '',
      validationMin: null,
      validationMax: null,
      validationMsg: ''
    }
  },
  computed: {
    isEdit() {
      return !!(this.attribute && (this.attribute.attrCode || this.attribute.ATTR_CODE))
    }
  },
  watch: {
    attribute: {
      immediate: true,
      handler(val) {
        if (val && (val.attrCode || val.ATTR_CODE)) {
          this.localForm = {
            attrCode: val.attrCode || val.ATTR_CODE || '',
            attrName: val.attrName || val.ATTR_NAME || '',
            dataType: val.dataType || val.DATA_TYPE || 'STRING',
            dataLength: val.dataLength || val.DATA_LENGTH || 200,
            enumValues: val.enumValues || val.ENUM_VALUES || '',
            defaultValue: val.defaultValue || val.DEFAULT_VALUE || '',
            placeholder: val.placeholder || val.PLACEHOLDER || '',
            sortOrder: val.sortOrder || val.SORT_ORDER || 0
          }
          this.localFlags = []
          if (val.isUnique || val.IS_UNIQUE) this.localFlags.push('isUnique')
          if (val.isMandatory || val.IS_MANDATORY) this.localFlags.push('isMandatory')
          if (val.isKeyAttr || val.IS_KEY_ATTR) this.localFlags.push('isKeyAttr')
          // isVisible / isEditable：为空视为「显示 / 可编辑」，与后端口径一致
          if (!(Number(val.isVisible !== undefined ? val.isVisible : val.IS_VISIBLE) === 0)) this.localFlags.push('isVisible')
          if (!(Number(val.isEditable !== undefined ? val.isEditable : val.IS_EDITABLE) === 0)) this.localFlags.push('isEditable')
          // 回填校验规则
          this.parseValidation(val.validationRule || val.VALIDATION_RULE, val.validationMsg || val.VALIDATION_MSG)
        } else {
          this.localForm = {
            ...EMPTY_FORM,
            sortOrder: this.defaultSortOrder
          }
          // 新建时默认「显示 + 可编辑」，校验规则为空
          this.localFlags = ['isVisible', 'isEditable']
          this.validationType = 'NONE'
          this.validationPattern = ''
          this.validationMin = null
          this.validationMax = null
          this.validationMsg = ''
        }
      }
    }
  },
  methods: {
    handleOk() {
      this.$emit('save', {
        form: {
          ...this.localForm,
          validationRule: this.buildValidationRule(),
          validationMsg: this.validationType === 'NONE' ? '' : this.validationMsg
        },
        flags: [...this.localFlags]
      })
    },
    /** 组装校验规则 JSON；类型为 NONE 时返回空串 */
    buildValidationRule() {
      if (this.validationType === 'NONE') return ''
      const rule = { type: this.validationType }
      if (this.validationType === 'REGEX') {
        rule.pattern = this.validationPattern
      } else {
        if (this.validationMin !== null && this.validationMin !== undefined) rule.min = this.validationMin
        if (this.validationMax !== null && this.validationMax !== undefined) rule.max = this.validationMax
      }
      if (this.validationMsg) rule.message = this.validationMsg
      return JSON.stringify(rule)
    },
    /** 解析已存的校验规则 JSON，回填到表单 */
    parseValidation(raw, msg) {
      this.validationType = 'NONE'
      this.validationPattern = ''
      this.validationMin = null
      this.validationMax = null
      this.validationMsg = msg || ''
      if (!raw) return
      try {
        const r = JSON.parse(raw)
        this.validationType = r.type || 'NONE'
        this.validationPattern = r.pattern || ''
        this.validationMin = r.min === undefined ? null : r.min
        this.validationMax = r.max === undefined ? null : r.max
        this.validationMsg = r.message || msg || ''
      } catch (e) {
        // 非法 JSON 则按「不校验」处理
      }
    }
  }
}
</script>

<style lang="less" scoped>
.attr-hint {
  margin-top: 4px;
  font-size: 12px;
  color: #bfbfbf;
  line-height: 1.6;
}
</style>
