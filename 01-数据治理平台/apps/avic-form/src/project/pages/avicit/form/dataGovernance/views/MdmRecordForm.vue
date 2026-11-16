<!--
  MDM 记录表单组件
  功能：根据域属性定义动态生成表单，支持新增/编辑主数据记录
  @since 2026-08-04
-->
<template>
  <a-modal
    :visible="visible"
    :title="isEdit ? '编辑主数据记录' : '新增主数据记录'"
    width="720px"
    :confirmLoading="submitting"
    :maskClosable="false"
    @ok="handleSubmit"
    @cancel="handleCancel"
  >
    <a-form-model
      ref="recordForm"
      :model="formData"
      :rules="formRules"
      :label-col="{ span: 6 }"
      :wrapper-col="{ span: 16 }"
    >
      <!-- 记录名称（主键字段，必填） -->
      <a-form-model-item label="记录名称" prop="recordName">
        <a-input
          v-model="formData.recordName"
          placeholder="请输入记录名称（通常为主键字段值）"
          :disabled="isEdit"
        />
      </a-form-model-item>

      <!-- 编码（编辑时显示，新增时自动生成） -->
      <a-form-model-item v-if="isEdit" label="记录编码">
        <a-input :value="formData.recordCode" disabled />
      </a-form-model-item>

      <!-- 状态（编辑时显示） -->
      <a-form-model-item v-if="isEdit" label="状态">
        <a-tag :color="statusColor(formData.status)">{{ statusText(formData.status) }}</a-tag>
        <span style="margin-left: 8px; color: #999">版本：v{{ formData.version }}</span>
      </a-form-model-item>

      <a-divider orientation="left">属性字段</a-divider>

      <!-- 动态属性字段 -->
      <a-form-model-item
        v-for="attr in attributes"
        :key="attr.id || attr.attrCode"
        :label="attr.attrName"
        :prop="'attrs.' + attr.attrCode"
        :rules="buildAttrRules(attr)"
      >
        <!-- STRING 类型 -->
        <a-input
          v-if="attr.dataType === 'STRING'"
          v-model="formData.attrs[attr.attrCode]"
          :placeholder="attr.placeholder || ('请输入' + attr.attrName)"
          :maxLength="attr.dataLength || 200"
        />
        <!-- NUMBER 类型 -->
        <a-input-number
          v-else-if="attr.dataType === 'NUMBER'"
          v-model="formData.attrs[attr.attrCode]"
          :placeholder="attr.placeholder || ('请输入' + attr.attrName)"
          style="width: 100%"
        />
        <!-- ENUM 类型（下拉选择） -->
        <a-select
          v-else-if="attr.dataType === 'ENUM'"
          v-model="formData.attrs[attr.attrCode]"
          :placeholder="attr.placeholder || ('请选择' + attr.attrName)"
          allowClear
        >
          <a-select-option
            v-for="opt in parseEnumOptions(attr.enumValues)"
            :key="opt.value"
            :value="opt.value"
          >
            {{ opt.label }}
          </a-select-option>
        </a-select>
        <!-- DATE 类型 -->
        <a-date-picker
          v-else-if="attr.dataType === 'DATE'"
          v-model="formData.attrs[attr.attrCode]"
          style="width: 100%"
          valueFormat="YYYY-MM-DD"
        />
        <!-- 默认：文本输入 -->
        <a-input
          v-else
          v-model="formData.attrs[attr.attrCode]"
          :placeholder="'请输入' + attr.attrName"
        />
        <!-- 唯一/必填标识 -->
        <span v-if="attr.isUnique || attr.isMandatory || attr.isKeyAttr" style="margin-left: 8px">
          <a-tag v-if="attr.isKeyAttr" color="gold" style="margin: 0">关键</a-tag>
          <a-tag v-if="attr.isUnique" color="blue" style="margin: 0">唯一</a-tag>
          <a-tag v-if="attr.isMandatory" color="red" style="margin: 0">必填</a-tag>
        </span>
      </a-form-model-item>
    </a-form-model>
  </a-modal>
</template>

<script>
import { mdmService } from '../data/mdmService'

export default {
  name: 'MdmRecordForm',
  props: {
    visible: { type: Boolean, default: false },
    domain: { type: Object, default: null },
    record: { type: Object, default: null },
    attributes: { type: Array, default: () => [] }
  },
  data() {
    return {
      submitting: false,
      formData: {
        recordName: '',
        recordCode: '',
        status: 'DRAFT',
        version: 1,
        attrs: {}
      }
    }
  },
  computed: {
    isEdit() {
      return this.record && this.record.id
    },
    formRules() {
      return {
        recordName: [
          { required: true, message: '请输入记录名称', trigger: 'blur' },
          { max: 200, message: '长度不能超过 200', trigger: 'blur' }
        ]
      }
    }
  },
  watch: {
    visible(val) {
      if (val) {
        this.initForm()
      }
    }
  },
  methods: {
    initForm() {
      if (this.isEdit) {
        // 编辑模式：填充现有数据
        this.formData.recordName = this.record.recordName || this.record.RECORD_NAME || ''
        this.formData.recordCode = this.record.recordCode || this.record.RECORD_CODE || ''
        this.formData.status = this.record.status || this.record.STATUS || 'DRAFT'
        this.formData.version = this.record.version || this.record.VERSION || 1
        // 解析 attributesJson
        try {
          const attrs = JSON.parse(this.record.attributesJson || this.record.ATTRIBUTES_JSON || '{}')
          this.formData.attrs = { ...attrs }
        } catch (e) {
          this.formData.attrs = {}
        }
      } else {
        // 新增模式：初始化默认值
        this.formData.recordName = ''
        this.formData.recordCode = ''
        this.formData.status = 'DRAFT'
        this.formData.version = 1
        this.formData.attrs = {}
        // 为所有属性初始化 key（确保 Vue 2 响应式），并应用默认值
        this.attributes.forEach(attr => {
          const code = attr.attrCode || attr.ATTR_CODE
          if (code) {
            this.$set(this.formData.attrs, code, attr.defaultValue || '')
          }
        })
      }
    },

    /** 构建属性字段的校验规则 */
    buildAttrRules(attr) {
      const rules = []
      if (attr.isMandatory) {
        rules.push({ required: true, message: attr.attrName + '为必填项', trigger: 'change' })
      }
      if (attr.dataType === 'STRING' && attr.dataLength) {
        rules.push({ max: attr.dataLength, message: '长度不能超过 ' + attr.dataLength, trigger: 'blur' })
      }
      return rules
    },

    /** 解析 ENUM 类型的选项 */
    parseEnumOptions(enumValues) {
      if (!enumValues) return []
      return enumValues.split(',').map(item => {
        const trimmed = item.trim()
        const eqIdx = trimmed.indexOf('=')
        if (eqIdx > 0) {
          return { value: trimmed.substring(0, eqIdx), label: trimmed.substring(eqIdx + 1) }
        }
        return { value: trimmed, label: trimmed }
      })
    },

    statusText(status) {
      const map = { DRAFT: '草稿', APPROVED: '已审批', EFFECTIVE: '已生效', DEPRECATED: '已作废' }
      return map[status] || status
    },

    statusColor(status) {
      const map = { DRAFT: 'default', APPROVED: 'blue', EFFECTIVE: 'green', DEPRECATED: 'red' }
      return map[status] || 'default'
    },

    async handleSubmit() {
      console.log('[MdmRecordForm] handleSubmit 被调用')
      // 表单校验
      try {
        await this.$refs.recordForm.validate()
        console.log('[MdmRecordForm] 表单校验通过')
      } catch (e) {
        console.log('[MdmRecordForm] 表单校验失败:', e)
        this.$message.warning('请完善必填字段')
        return
      }

      this.submitting = true
      try {
        // 构造提交数据
        const data = {
          domainId: this.domain.id || this.domain.ID,
          recordName: this.formData.recordName,
          attributesJson: JSON.stringify(this.formData.attrs),
          status: this.formData.status,
          updateBy: 'admin'
        }
        console.log('[MdmRecordForm] 提交数据:', data)

        if (this.isEdit) {
          data.id = this.record.id
          data.recordCode = this.formData.recordCode
          data.version = this.formData.version
          await mdmService.updateRecord(data.id, data)
          this.$message.success('记录更新成功')
        } else {
          data.createBy = 'admin'
          console.log('[MdmRecordForm] 调用 mdmService.createRecord')
          const result = await mdmService.createRecord(data)
          console.log('[MdmRecordForm] createRecord 返回:', result)
          this.$message.success('记录创建成功')
        }
        this.$emit('success')
        this.$emit('update:visible', false)
      } catch (e) {
        console.error('[MdmRecordForm] 保存失败:', e)
        this.$message.error('保存失败：' + (e.message || ''))
      } finally {
        this.submitting = false
      }
    },

    handleCancel() {
      this.$emit('update:visible', false)
    }
  }
}
</script>
