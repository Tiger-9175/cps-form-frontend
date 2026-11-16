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
        </a-checkbox-group>
      </a-form-model-item>
      <a-form-model-item label="默认值">
        <a-input v-model="localForm.defaultValue" placeholder="新建记录时的默认值" />
      </a-form-model-item>
      <a-form-model-item label="占位提示">
        <a-input v-model="localForm.placeholder" placeholder="表单输入框提示文字" />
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
      localFlags: []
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
        } else {
          this.localForm = {
            ...EMPTY_FORM,
            sortOrder: this.defaultSortOrder
          }
          this.localFlags = []
        }
      }
    }
  },
  methods: {
    handleOk() {
      this.$emit('save', {
        form: { ...this.localForm },
        flags: [...this.localFlags]
      })
    }
  }
}
</script>
