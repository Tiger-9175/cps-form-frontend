<!--
  DynamicFormDrawer —— 动态表单抽屉（a-form-model 驱动）
  ★ prop + :rules 驱动必填/正则校验
  ★ ATTACHMENT 类型字段走 AttachmentSlot，不绑进 formData
-->
<template>
  <a-drawer
    :title="title"
    :visible="visible"
    :width="760"
    :mask-closable="false"
    :body-style="{ paddingBottom: '76px' }"
    @close="handleCancel"
  >
    <a-spin :spinning="loading">
      <a-form-model
        ref="formRef"
        :model="formData"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <!-- 基本信息（非附件字段） -->
        <a-divider orientation="left">基本信息</a-divider>

        <a-empty
          v-if="!formDefs.length && !loading"
          description="该类成果尚未配置可填写字段，请先到「字段配置」维护"
        />

        <a-form-model-item
          v-for="def in nonAttachmentDefs"
          :key="def.fieldKey"
          :label="def.fieldName"
          :prop="def.fieldKey"
          :required="def.isRequired"
          :rules="buildRules(def)"
        >
          <template #label>
            {{ def.fieldName }}
            <a-tag v-if="def.syncLocked" color="blue" style="margin-left: 4px">采集</a-tag>
          </template>
          <DynamicFieldControl
            :def="def"
            :value="formData[def.fieldKey]"
            :options="optionsOf(def)"
            :disabled="saving || def.syncLocked"
            @input="v => onInput(def.fieldKey, v)"
          />
        </a-form-model-item>

        <!-- 材料附件（附件类字段 → 槽位） -->
        <template v-if="attachmentDefs.length">
          <a-divider orientation="left">材料附件</a-divider>

          <a-form-model-item
            v-for="def in attachmentDefs"
            :key="def.fieldKey"
            :label="def.fieldName"
            :wrapper-col="{ span: 18 }"
          >
            <AttachmentSlot
              :result-id="resultId"
              :field-key="def.fieldKey"
              :material-name="def.fieldName"
              @preview="onPreview"
            />
          </a-form-model-item>

          <a-alert
            v-if="!resultId"
            type="info"
            show-icon
            message="附件将在成果保存后上传"
            description="请先点击「保存草稿」保存成果，再回到本抽屉上传各材料类别的附件。"
            class="mb-md"
          />
        </template>
      </a-form-model>
    </a-spin>

    <div class="drawer-footer">
      <a-button @click="handleCancel">取消</a-button>
      <a-button type="primary" :loading="saving" @click="submit">
        <a-icon type="save" /> {{ mode === 'edit' ? '保存' : '保存草稿' }}
      </a-button>
    </div>

    <!-- 附件预览（抽屉内可直接预览，避免来回跳页） -->
    <AttachmentPreviewDrawer
      :visible="previewVisible"
      :attachment="previewAttachment"
      @close="previewVisible = false"
    />
  </a-drawer>
</template>

<script>
import DynamicFieldControl from './DynamicFieldControl.vue'
import AttachmentSlot from './AttachmentSlot.vue'
import AttachmentPreviewDrawer from './AttachmentPreviewDrawer.vue'

export default {
  name: 'DynamicFormDrawer',
  components: { DynamicFieldControl, AttachmentSlot, AttachmentPreviewDrawer },
  props: {
    visible: { type: Boolean, default: false },
    mode: { type: String, default: 'create' }, // create | edit
    /** 字段定义（本组件内部按 showInForm 过滤） */
    fieldDefs: { type: Array, default: () => [] },
    /** 编辑时的成果数据（含 valuesMap） */
    record: { type: Object, default: null },
    /** { fieldKey: [{value,label}] } */
    optionsMap: { type: Object, default: () => ({}) },
    saving: { type: Boolean, default: false },
    loading: { type: Boolean, default: false }
  },
  data() {
    return {
      formData: {},
      previewVisible: false,
      previewAttachment: null,
      _snapshot: ''
    }
  },
  computed: {
    title() {
      return this.mode === 'edit' ? '编辑成果' : '新增成果'
    },
    formDefs() {
      return (this.fieldDefs || [])
        .filter(d => d.status === 'ENABLED' && d.showInForm)
        .sort((a, b) => a.sortNo - b.sortNo)
    },
    nonAttachmentDefs() {
      return this.formDefs.filter(d => d.fieldType !== 'ATTACHMENT')
    },
    attachmentDefs() {
      return this.formDefs.filter(d => d.fieldType === 'ATTACHMENT')
    },
    resultId() {
      return this.record && this.record.id ? this.record.id : null
    }
  },
  watch: {
    visible(v) {
      if (v) this.initForm()
    }
  },
  methods: {
    initForm() {
      const source = (this.record && this.record.valuesMap) ? this.record.valuesMap : {}
      const data = {}
      this.nonAttachmentDefs.forEach(def => {
        let v = source[def.fieldKey]
        if (v === undefined || v === null) {
          v = def.defaultValue !== undefined && def.defaultValue !== null ? def.defaultValue : ''
        }
        if (def.fieldType === 'MULTI_SELECT' || def.fieldType === 'TAGS') {
          if (!Array.isArray(v)) v = (v === '' || v == null) ? [] : String(v).split(',').filter(Boolean)
        }
        data[def.fieldKey] = v
      })
      this.formData = data
      this._snapshot = JSON.stringify(data)
    },
    onInput(fieldKey, value) {
      this.$set(this.formData, fieldKey, value)
    },
    optionsOf(def) {
      return (this.optionsMap && this.optionsMap[def.fieldKey]) || def.options || []
    },
    /** 必填 + 正则校验规则 */
    buildRules(def) {
      const rules = []
      if (def.isRequired) {
        rules.push({
          required: true,
          message: '请输入' + def.fieldName,
          trigger: def.fieldType === 'SELECT' || def.fieldType === 'MULTI_SELECT' ? 'change' : 'blur'
        })
      }
      if (def.validateRule) {
        rules.push({
          pattern: new RegExp(def.validateRule),
          message: def.validateMessage || (def.fieldName + '格式不正确'),
          trigger: 'blur'
        })
      }
      return rules
    },
    submit() {
      const formRef = this.$refs.formRef
      if (!formRef) {
        this.$emit('save', this.buildPayload())
        return
      }
      formRef.validate(ok => {
        if (!ok) {
          this.$message.error('请检查表单中的必填项与格式')
          return
        }
        this._snapshot = JSON.stringify(this.formData)
        this.$emit('save', this.buildPayload())
      })
    },
    /**
     * 提交载荷：
     * ★ 附件字段不在此提交（已单独落 RESULT_ATTACHMENT）；
     * ★ 采集字段（syncLocked）不提交 —— 后端即使收到也会拒绝/剔除，
     *   前端主动剔除可避免"用陈旧值覆盖同步结果"。
     */
    buildPayload() {
      const payload = { ...this.formData }
      this.nonAttachmentDefs.forEach(def => {
        if (def.syncLocked) delete payload[def.fieldKey]
      })
      return payload
    },
    handleCancel() {
      const dirty = JSON.stringify(this.formData) !== this._snapshot
      if (dirty) {
        this.$confirm({
          title: '放弃未保存的修改？',
          content: '当前表单有未保存的内容，关闭后将丢失。',
          okText: '放弃',
          cancelText: '继续编辑',
          onOk: () => this.$emit('close')
        })
        return
      }
      this.$emit('close')
    },
    onPreview(att) {
      this.previewAttachment = att
      this.previewVisible = true
    }
  }
}
</script>
