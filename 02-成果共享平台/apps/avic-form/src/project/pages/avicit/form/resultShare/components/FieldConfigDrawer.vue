<!--
  FieldConfigDrawer —— 字段新增 / 编辑抽屉
  fieldKey 创建后不可改（后端生成）；静态枚举选项仅在编辑模式下可维护（需要 fieldId）
-->
<template>
  <a-drawer
    :title="isEdit ? '编辑字段' : '新增字段'"
    :visible="visible"
    :width="720"
    :mask-closable="false"
    :body-style="{ paddingBottom: '76px' }"
    @close="$emit('close')"
  >
    <a-alert
      v-if="isSyncLocked"
      type="warning"
      show-icon
      class="mb-md"
      message="该字段由数据同步维护"
      description="字段名 / 类型 / 必填 / 校验 / 选项来源已锁定；仅「展示位置、排序、列宽」可调整。如需修改数据语义，请先在「数据同步映射」中解除该字段的映射。"
    />

    <a-form-model
      ref="formRef"
      :model="form"
      :label-col="{ span: 6 }"
      :wrapper-col="{ span: 16 }"
    >
      <a-divider orientation="left">基本信息</a-divider>

      <a-form-model-item label="字段名" prop="fieldName" :required="true"
        :rules="[{ required: true, message: '请输入字段名', trigger: 'blur' }]">
        <a-input v-model="form.fieldName" :disabled="isSyncLocked" placeholder="如：成果编号" />
      </a-form-model-item>

      <a-form-model-item label="字段键">
        <a-input :value="isEdit ? form.fieldKey : '保存后自动生成（field_0001 形式）'" disabled />
      </a-form-model-item>

      <a-form-model-item label="字段类型" prop="fieldType" :required="true"
        :rules="[{ required: true, message: '请选择字段类型', trigger: 'change' }]">
        <a-select
          v-model="form.fieldType"
          :options="typeOptions"
          :disabled="(isEdit && form.isSystem) || isSyncLocked"
        />
        <div v-if="isEdit" class="field-tip">
          <a-icon type="warning" /> 改字段类型为高危操作，需先做影响评估与试转换（后端三步走校验）
        </div>
      </a-form-model-item>

      <a-form-model-item label="排序号">
        <a-input-number v-model="form.sortNo" :min="0" :step="10" style="width: 160px" />
        <span class="field-tip-inline">列表列 / 表单 / 详情的展示顺序</span>
      </a-form-model-item>

      <a-form-model-item label="列表列宽">
        <a-input-number v-model="form.listWidth" :min="60" :max="600" :step="10" style="width: 160px" />
        <span class="field-tip-inline">px，留空按类型默认</span>
      </a-form-model-item>

      <a-divider orientation="left">展示位置</a-divider>

      <a-form-model-item label="列表显示">
        <a-switch v-model="form.showInList" />
      </a-form-model-item>
      <a-form-model-item label="表单显示">
        <a-switch v-model="form.showInForm" />
      </a-form-model-item>
      <a-form-model-item label="详情显示">
        <a-switch v-model="form.showInDetail" />
      </a-form-model-item>
      <a-form-model-item label="可筛选">
        <a-switch v-model="form.isFilterable" />
      </a-form-model-item>
      <a-form-model-item label="参与检索">
        <a-switch v-model="form.isSearchable" />
      </a-form-model-item>

      <template v-if="isDefaultSortType">
        <a-divider orientation="left">默认排序</a-divider>

        <a-form-model-item label="参与排序">
          <a-switch v-model="form.isDefaultSort" />
          <span class="field-tip-inline">列表未手动排序时按该字段排序</span>
        </a-form-model-item>

        <a-form-model-item v-if="form.isDefaultSort" label="排序方向">
          <a-radio-group v-model="form.defaultSortDir">
            <a-radio value="ASC">正序</a-radio>
            <a-radio value="DESC">倒序</a-radio>
          </a-radio-group>
          <div class="field-tip">
            <a-icon type="info-circle" />
            日期/日期时间优先于下拉单选；同类型多个字段按「排序号」先后；下拉单选按选项配置顺序。
            仅在选中具体成果种类时生效。
          </div>
        </a-form-model-item>
      </template>

      <a-divider orientation="left">校验与提示</a-divider>

      <a-form-model-item label="是否必填">
        <a-switch v-model="form.isRequired" :disabled="isSyncLocked" />
        <span class="field-tip-inline">必填只在新增/编辑时校验，存量数据不阻断</span>
      </a-form-model-item>

      <a-form-model-item label="校验正则">
        <a-input v-model="form.validateRule" :disabled="isSyncLocked" placeholder="如：^[0-9]{4}-[0-9]{5}$（可留空）" />
      </a-form-model-item>

      <a-form-model-item label="校验提示">
        <a-input v-model="form.validateMessage" :disabled="isSyncLocked" placeholder="校验失败提示文案" />
      </a-form-model-item>

      <a-form-model-item label="输入提示">
        <a-input v-model="form.placeholder" :disabled="isSyncLocked" placeholder="placeholder" />
      </a-form-model-item>

      <a-form-model-item label="默认值">
        <a-input v-model="form.defaultValue" :disabled="isSyncLocked" placeholder="可留空" />
      </a-form-model-item>

      <template v-if="isSelectType">
        <a-divider orientation="left">选项来源</a-divider>

        <a-form-model-item label="来源">
          <a-select v-model="form.optionsSource" :options="sourceOptions" :disabled="isSyncLocked" />
        </a-form-model-item>

        <a-form-model-item v-if="form.optionsSource === 'DICT'" label="字典">
          <a-select
            v-model="form.dictCode"
            :options="dictOptions"
            :disabled="isSyncLocked"
            placeholder="请选择字典"
            show-search
            option-filter-prop="label"
            allow-clear
          />
        </a-form-model-item>

        <a-form-model-item v-if="form.optionsSource === 'STATIC'" label="静态枚举">
          <div v-if="!isEdit" class="field-tip">
            <a-icon type="info-circle" /> 静态枚举选项请在字段保存后，通过「编辑」维护
          </div>
          <div v-else>
            <div v-for="(opt, i) in staticOptions" :key="i" class="option-row">
              <a-input v-model="opt.optionValue" :disabled="isSyncLocked" placeholder="值" style="width: 40%" />
              <a-input v-model="opt.optionLabel" :disabled="isSyncLocked" placeholder="显示名" style="width: 40%" />
              <a-button type="link" class="danger-link" :disabled="isSyncLocked" @click="removeOption(i)">
                <a-icon type="delete" />
              </a-button>
            </div>
            <a-button type="dashed" size="small" :disabled="isSyncLocked" @click="addOptionRow">
              <a-icon type="plus" /> 添加选项
            </a-button>
            <div class="field-tip">
              <a-icon type="info-circle" /> 选项保存采用「停用优先」，已引用的选项不会被物理删除
            </div>
          </div>
        </a-form-model-item>
      </template>

      <a-divider orientation="left">状态</a-divider>

      <a-form-model-item label="状态">
        <a-radio-group v-model="form.status">
          <a-radio value="ENABLED">启用</a-radio>
          <a-radio value="DISABLED">停用</a-radio>
        </a-radio-group>
        <span class="field-tip-inline">停用 ≠ 删除，数据原样保留</span>
      </a-form-model-item>
    </a-form-model>

    <div class="drawer-footer">
      <a-button @click="$emit('close')">取消</a-button>
      <a-button type="primary" :loading="saving" @click="submit">保存</a-button>
    </div>
  </a-drawer>
</template>

<script>
import resultFieldDefService from '../data/resultFieldDefService'
import { FIELD_TYPE_OPTIONS, OPTIONS_SOURCE_OPTIONS } from '../utils/fieldType'

export default {
  name: 'FieldConfigDrawer',
  props: {
    visible: { type: Boolean, default: false },
    categoryId: { type: [Number, String], default: null },
    /** 编辑目标；为空表示新增 */
    field: { type: Object, default: null },
    /** 字典下拉数据 [{value,label}] */
    dicts: { type: Array, default: () => [] }
  },
  data() {
    return {
      saving: false,
      form: this.emptyForm(),
      staticOptions: [],
      typeOptions: FIELD_TYPE_OPTIONS,
      sourceOptions: OPTIONS_SOURCE_OPTIONS
    }
  },
  computed: {
    isEdit() {
      return !!(this.field && this.field.id)
    },
    /** 该字段是否由数据同步维护（定义锁 + 值只读） */
    isSyncLocked() {
      return !!(this.form && this.form.syncLocked)
    },
    isSelectType() {
      return this.form.fieldType === 'SELECT' || this.form.fieldType === 'MULTI_SELECT'
    },
    /** 仅日期 / 日期时间 / 下拉单选可配置默认排序 */
    isDefaultSortType() {
      return ['DATE', 'DATETIME', 'SELECT'].indexOf(this.form.fieldType) !== -1
    },
    dictOptions() {
      return (this.dicts || []).map(d => ({
        value: d.dictCode || d.value,
        label: d.dictName || d.label || d.dictCode
      }))
    }
  },
  watch: {
    visible(v) {
      if (v) this.init()
    },
    /** 类型改为不支持默认排序时，同步关掉开关，避免提交失效配置 */
    'form.fieldType'(val) {
      if (['DATE', 'DATETIME', 'SELECT'].indexOf(val) === -1) {
        this.form.isDefaultSort = false
      }
    }
  },
  methods: {
    emptyForm() {
      return {
        fieldKey: '',
        fieldName: '',
        fieldType: 'TEXT',
        isRequired: false,
        showInList: true,
        showInForm: true,
        showInDetail: true,
        isFilterable: false,
        isSearchable: false,
        isDefaultSort: false,
        defaultSortDir: 'ASC',
        listWidth: null,
        sortNo: 0,
        placeholder: '',
        defaultValue: '',
        validateRule: '',
        validateMessage: '',
        optionsSource: 'NONE',
        dictCode: null,
        status: 'ENABLED',
        isSystem: false,
        sourceType: '0',
        syncLocked: false
      }
    },
    init() {
      if (this.isEdit) {
        this.form = { ...this.emptyForm(), ...this.field }
      } else {
        this.form = this.emptyForm()
        this.form.sortNo = 10
      }
      this.staticOptions = []
      if (this.isEdit) this.loadOptions()
    },
    async loadOptions() {
      try {
        const opts = await resultFieldDefService.listOptions(this.field.id)
        this.staticOptions = opts.map(o => ({
          id: o.id,
          optionValue: o.optionValue != null ? o.optionValue : o.value,
          optionLabel: o.optionLabel != null ? o.optionLabel : o.label
        }))
      } catch (e) {
        this.staticOptions = []
      }
    },
    addOptionRow() {
      this.staticOptions.push({ optionValue: '', optionLabel: '' })
    },
    removeOption(i) {
      this.staticOptions.splice(i, 1)
    },
    async submit() {
      const formRef = this.$refs.formRef
      formRef.validate(async ok => {
        if (!ok) return
        this.saving = true
        try {
          const payload = { ...this.form, categoryId: this.categoryId }
          if (this.isEdit) {
            await resultFieldDefService.update(this.field.id, payload)
            await this.saveStaticOptions()
          } else {
            const res = await resultFieldDefService.create(payload)
            // 新增后若配了静态枚举，用返回的 id 继续写入选项
            const created = res && res.data ? res.data : null
            if (created && created.id && this.form.optionsSource === 'STATIC' && this.staticOptions.length) {
              this.form.id = created.id
              await this.saveStaticOptions()
            }
          }
          this.$message.success('保存成功')
          this.$emit('saved')
        } catch (e) {
          // request.js 已统一提示
        } finally {
          this.saving = false
        }
      })
    },
    async saveStaticOptions() {
      if (this.form.optionsSource !== 'STATIC') return
      const valid = this.staticOptions.filter(o => o.optionValue)
      for (let i = 0; i < valid.length; i++) {
        const o = valid[i]
        const payload = {
          fieldId: this.form.id,
          optionValue: o.optionValue,
          optionLabel: o.optionLabel || o.optionValue,
          sortNo: (i + 1) * 10,
          status: 'ENABLED'
        }
        if (o.id) await resultFieldDefService.updateOption(o.id, payload)
        else await resultFieldDefService.createOption(payload)
      }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.field-tip {
  color: @text-color-muted;
  font-size: @font-size-sm;
  margin-top: 4px;
}

.field-tip-inline {
  margin-left: 10px;
  color: @text-color-muted;
  font-size: @font-size-sm;
}

.option-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.danger-link {
  color: @error-color;
}
</style>
