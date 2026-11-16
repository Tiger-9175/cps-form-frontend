<!--
  水印配置弹窗组件
  功能：新增/编辑水印配置表单弹窗
-->
<template>
  <a-modal
    :title="localForm.id ? '编辑水印配置' : '新增水印配置'"
    :visible="visible"
    :confirm-loading="submitting"
    @ok="handleSubmit"
    @cancel="handleClose"
    ok-text="保存"
    cancel-text="取消"
  >
    <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
      <a-form-item label="数据表" required>
        <a-input v-model="localForm.tableName" placeholder="输入数据表名" />
      </a-form-item>
      <a-form-item label="字段名称" required>
        <a-input v-model="localForm.columnName" placeholder="输入字段名" />
      </a-form-item>
      <a-form-item label="水印类型" required>
        <a-select v-model="localForm.watermarkType">
          <a-select-option value="TEXT">文本水印</a-select-option>
          <a-select-option value="NUMBER">数字水印</a-select-option>
        </a-select>
      </a-form-item>
      <a-form-item label="水印内容" required>
        <a-textarea v-model="localForm.watermarkContent" placeholder="水印内容模板" :rows="2" />
      </a-form-item>
      <a-form-item label="用户标识">
        <a-input v-model="localForm.userId" placeholder="用户ID" />
      </a-form-item>
      <a-form-item label="角色编码">
        <a-input v-model="localForm.roleCode" placeholder="角色编码" />
      </a-form-item>
      <a-form-item label="有效期(天)">
        <a-input-number v-model="localForm.expireDays" :min="1" :max="365" style="width: 100%;" />
      </a-form-item>
      <a-form-item label="状态">
        <a-select v-model="localForm.status">
          <a-select-option value="ACTIVE">启用</a-select-option>
          <a-select-option value="INACTIVE">停用</a-select-option>
        </a-select>
      </a-form-item>
      <a-form-item label="描述">
        <a-textarea v-model="localForm.description" placeholder="描述信息" :rows="2" />
      </a-form-item>
    </a-form>
  </a-modal>
</template>

<script>
const DEFAULT_FORM = {
  id: null,
  tableName: '',
  columnName: '',
  watermarkType: 'TEXT',
  watermarkContent: '',
  userId: '',
  roleCode: '',
  expireDays: 30,
  status: 'ACTIVE',
  description: ''
}

export default {
  name: 'WatermarkConfigModal',
  props: {
    visible: { type: Boolean, default: false },
    form: { type: Object, default: () => ({ ...DEFAULT_FORM }) },
    submitting: { type: Boolean, default: false }
  },
  data() {
    return {
      localForm: { ...DEFAULT_FORM }
    }
  },
  watch: {
    form: {
      handler(val) {
        if (val) {
          this.localForm = { ...DEFAULT_FORM, ...val }
        }
      },
      immediate: true,
      deep: true
    }
  },
  created() {
    if (this.form) {
      this.localForm = { ...DEFAULT_FORM, ...this.form }
    }
  },
  methods: {
    handleSubmit() {
      this.$emit('submit', this.localForm)
    },
    handleClose() {
      this.$emit('update:visible', false)
      this.$emit('close')
    }
  }
}
</script>
