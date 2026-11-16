<template>
  <a-modal
    title="指标语义资产"
    :visible="visible"
    :width="980"
    :footer="null"
    centered
    :body-style="{ maxHeight: '72vh', overflowY: 'auto' }"
    @cancel="close"
  >
    <div v-if="!metric || !metric.metricCode" class="empty-tip">
      该指标缺少 metricCode，无法维护语义资产。
    </div>
    <div v-else>
      <div class="semantic-head">
        <b>{{ metric.metricName }}</b>
        <span class="code-tag">{{ metric.metricCode }}</span>
        <span class="hint">别名 / 典型问法 / 负样本 / 字段角色 / 维度值，保存后立即刷新召回。</span>
      </div>

      <a-alert
        v-if="conflicts.length"
        type="warning"
        show-icon
        :message="`发现 ${conflicts.length} 个别名冲突`"
        :description="conflicts.map(x => x.value + '：' + x.message).join('；')"
        style="margin-bottom: 12px"
      />

      <a-tabs v-model="activeTab">
        <a-tab-pane key="aliases" tab="别名">
          <div class="asset-add">
            <a-input v-model="aliasInput" placeholder="新增别名，如：员工花名册" :maxlength="200" @pressEnter="addAlias" />
            <a-button type="primary" @click="addAlias">添加</a-button>
          </div>
          <div class="asset-list">
            <div v-for="item in assets.aliases" :key="item.id" class="asset-item">
              <span>{{ item.alias }}</span>
              <a-popconfirm title="删除该别名？" @confirm="removeAlias(item)">
                <a class="danger-link">删除</a>
              </a-popconfirm>
            </div>
            <div v-if="!assets.aliases.length" class="empty-tip">暂无别名</div>
          </div>
        </a-tab-pane>

        <a-tab-pane key="phrases" tab="典型问法">
          <div class="asset-add">
            <a-input v-model="phraseInput" placeholder="新增问法，如：各车间计划完成率" :maxlength="1000" @pressEnter="addPhrase" />
            <a-input v-model="phraseIntent" placeholder="意图（可选）" :maxlength="50" style="width: 180px" />
            <a-button type="primary" @click="addPhrase">添加</a-button>
          </div>
          <div class="asset-list">
            <div v-for="item in assets.phrases" :key="item.id" class="asset-item">
              <span>{{ item.question }}</span>
              <a-popconfirm title="删除该问法？" @confirm="removePhrase(item)">
                <a class="danger-link">删除</a>
              </a-popconfirm>
            </div>
            <div v-if="!assets.phrases.length" class="empty-tip">暂无典型问法</div>
          </div>
        </a-tab-pane>

        <a-tab-pane key="negatives" tab="负样本">
          <div class="asset-add">
            <a-input v-model="negativeInput" placeholder="相似但不应命中的问法" :maxlength="1000" />
            <a-input v-model="negativeReason" placeholder="原因（可选）" :maxlength="500" style="width: 220px" />
            <a-button type="primary" @click="addNegative">添加</a-button>
          </div>
          <div class="asset-list">
            <div v-for="item in assets.negatives" :key="item.id" class="asset-item">
              <span>{{ item.question }}<small v-if="item.reason"> · {{ item.reason }}</small></span>
              <a-popconfirm title="删除该负样本？" @confirm="removeNegative(item)">
                <a class="danger-link">删除</a>
              </a-popconfirm>
            </div>
            <div v-if="!assets.negatives.length" class="empty-tip">暂无负样本</div>
          </div>
        </a-tab-pane>

        <a-tab-pane key="fields" tab="字段角色">
          <div class="field-form">
            <a-input v-model="fieldForm.fieldName" placeholder="字段名" style="width: 160px" />
            <a-select v-model="fieldForm.fieldType" style="width: 110px">
              <a-select-option value="STRING">STRING</a-select-option>
              <a-select-option value="NUMBER">NUMBER</a-select-option>
              <a-select-option value="DATE">DATE</a-select-option>
              <a-select-option value="BOOLEAN">BOOLEAN</a-select-option>
            </a-select>
            <a-select v-model="fieldForm.role" style="width: 130px">
              <a-select-option v-for="r in roles" :key="r" :value="r">{{ r }}</a-select-option>
            </a-select>
            <a-input v-model="fieldForm.unit" placeholder="单位" style="width: 90px" />
            <a-input v-model="fieldForm.aliases" placeholder="字段别名，逗号分隔" style="width: 220px" />
            <a-button type="primary" @click="saveField">{{ fieldForm.editing ? '更新' : '添加' }}</a-button>
            <a-button v-if="fieldForm.editing" @click="resetField">取消</a-button>
          </div>
          <a-table
            :columns="fieldColumns"
            :data-source="assets.fields"
            row-key="id"
            size="small"
            :pagination="false"
          >
            <template slot="actions" slot-scope="text, record">
              <a class="op-link" @click="editField(record)">编辑</a>
              <a-divider type="vertical" />
              <a-popconfirm title="删除该字段？" @confirm="removeField(record)">
                <a class="danger-link">删除</a>
              </a-popconfirm>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="values" tab="维度值">
          <div class="field-form">
            <a-select v-model="valueForm.fieldName" placeholder="选择字段" style="width: 180px">
              <a-select-option v-for="f in assets.fields" :key="f.fieldName" :value="f.fieldName">
                {{ f.fieldName }}
              </a-select-option>
            </a-select>
            <a-input v-model="valueForm.value" placeholder="维度值，如：黄俊虎" style="width: 220px" />
            <a-input v-model="valueForm.aliases" placeholder="别名，逗号分隔" style="width: 220px" />
            <a-button type="primary" @click="addValue">添加</a-button>
          </div>
          <a-table
            :columns="valueColumns"
            :data-source="assets.values"
            row-key="id"
            size="small"
            :pagination="false"
          >
            <template slot="actions" slot-scope="text, record">
              <a-popconfirm title="删除该维度值？" @confirm="removeValue(record)">
                <a class="danger-link">删除</a>
              </a-popconfirm>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </div>
  </a-modal>
</template>

<script>
import {
  fetchMetricSemantic,
  fetchMetricSemanticConflicts,
  addMetricAlias,
  deleteMetricAlias,
  addMetricPhrase,
  deleteMetricPhrase,
  addMetricNegative,
  deleteMetricNegative,
  saveMetricField,
  deleteMetricField,
  addMetricValue,
  deleteMetricValue
} from '../data/chatbiMetaService'

export default {
  name: 'MetricSemanticDialog',
  props: {
    visible: { type: Boolean, default: false },
    metric: { type: Object, default: null }
  },
  data() {
    return {
      loading: false,
      activeTab: 'aliases',
      assets: { aliases: [], phrases: [], negatives: [], fields: [], values: [] },
      conflicts: [],
      aliasInput: '',
      phraseInput: '',
      phraseIntent: '',
      negativeInput: '',
      negativeReason: '',
      fieldForm: this.emptyField(),
      valueForm: { fieldName: undefined, value: '', aliases: '' },
      roles: ['NAME', 'ID', 'ORG', 'MEASURE', 'TIME', 'DIMENSION', 'OTHER'],
      fieldColumns: [
        { title: '字段', dataIndex: 'fieldName', key: 'fieldName' },
        { title: '类型', dataIndex: 'fieldType', key: 'fieldType', width: 90 },
        { title: '角色', dataIndex: 'role', key: 'role', width: 100 },
        { title: '单位', dataIndex: 'unit', key: 'unit', width: 70 },
        { title: '别名', dataIndex: 'aliases', key: 'aliases', ellipsis: true },
        { title: '操作', key: 'actions', width: 110, scopedSlots: { customRender: 'actions' } }
      ],
      valueColumns: [
        { title: '字段', dataIndex: 'fieldName', key: 'fieldName', width: 150 },
        { title: '值', dataIndex: 'value', key: 'value' },
        { title: '别名', dataIndex: 'aliases', key: 'aliases', ellipsis: true },
        { title: '操作', key: 'actions', width: 90, scopedSlots: { customRender: 'actions' } }
      ]
    }
  },
  watch: {
    visible(value) {
      if (value) {
        this.activeTab = 'aliases'
        this.load()
      }
    }
  },
  methods: {
    emptyField() {
      return { editing: false, fieldName: '', fieldType: 'STRING', role: 'DIMENSION', unit: '', aliases: '' }
    },
    resetField() {
      this.fieldForm = this.emptyField()
    },
    close() {
      this.$emit('close')
    },
    async load() {
      if (!this.metric || !this.metric.metricCode) return
      this.loading = true
      try {
        this.assets = await fetchMetricSemantic(this.metric.metricCode)
        this.conflicts = (await fetchMetricSemanticConflicts(this.metric.metricCode)).conflicts || []
        if (!this.valueForm.fieldName && this.assets.fields.length) {
          this.valueForm.fieldName = this.assets.fields[0].fieldName
        }
      } catch (e) {
        this.$message.error('语义资产加载失败: ' + e.message)
      } finally {
        this.loading = false
      }
    },
    async addAlias() {
      const value = (this.aliasInput || '').trim()
      if (!value) return
      try {
        await addMetricAlias(this.metric.metricCode, value, 'MANUAL')
        this.aliasInput = ''
        await this.load()
        this.$message.success('别名已保存')
      } catch (e) {
        this.$message.error(e.message)
      }
    },
    async removeAlias(item) {
      try {
        await deleteMetricAlias(this.metric.metricCode, item.id)
        await this.load()
      } catch (e) {
        this.$message.error(e.message)
      }
    },
    async addPhrase() {
      const value = (this.phraseInput || '').trim()
      if (!value) return
      try {
        await addMetricPhrase(this.metric.metricCode, value, this.phraseIntent, '')
        this.phraseInput = ''
        await this.load()
        this.$message.success('典型问法已保存')
      } catch (e) {
        this.$message.error(e.message)
      }
    },
    async removePhrase(item) {
      try {
        await deleteMetricPhrase(this.metric.metricCode, item.id)
        await this.load()
      } catch (e) {
        this.$message.error(e.message)
      }
    },
    async addNegative() {
      const value = (this.negativeInput || '').trim()
      if (!value) return
      try {
        await addMetricNegative(this.metric.metricCode, value, this.negativeReason)
        this.negativeInput = ''
        this.negativeReason = ''
        await this.load()
        this.$message.success('负样本已保存')
      } catch (e) {
        this.$message.error(e.message)
      }
    },
    async removeNegative(item) {
      try {
        await deleteMetricNegative(this.metric.metricCode, item.id)
        await this.load()
      } catch (e) {
        this.$message.error(e.message)
      }
    },
    editField(record) {
      this.fieldForm = {
        editing: true,
        fieldName: record.fieldName,
        fieldType: record.fieldType || 'STRING',
        role: record.role || 'DIMENSION',
        unit: record.unit || '',
        aliases: record.aliases || ''
      }
    },
    async saveField() {
      if (!this.fieldForm.fieldName) {
        this.$message.warning('字段名必填')
        return
      }
      try {
        await saveMetricField(this.metric.metricCode, this.fieldForm)
        this.resetField()
        await this.load()
        this.$message.success('字段已保存')
      } catch (e) {
        this.$message.error(e.message)
      }
    },
    async removeField(record) {
      try {
        await deleteMetricField(this.metric.metricCode, record.id)
        await this.load()
      } catch (e) {
        this.$message.error(e.message)
      }
    },
    async addValue() {
      if (!this.valueForm.fieldName || !(this.valueForm.value || '').trim()) {
        this.$message.warning('字段和值必填')
        return
      }
      try {
        await addMetricValue(this.metric.metricCode, this.valueForm.fieldName,
          this.valueForm.value.trim(), this.valueForm.aliases)
        this.valueForm.value = ''
        this.valueForm.aliases = ''
        await this.load()
        this.$message.success('维度值已保存')
      } catch (e) {
        this.$message.error(e.message)
      }
    },
    async removeValue(record) {
      try {
        await deleteMetricValue(this.metric.metricCode, record.id)
        await this.load()
      } catch (e) {
        this.$message.error(e.message)
      }
    }
  }
}
</script>

<style scoped>
.semantic-head { margin-bottom: 12px; }
.code-tag { margin-left: 8px; padding: 1px 6px; border-radius: 4px; background: #eef2ff; color: #4f46e5; font-size: 12px; }
.hint { margin-left: 12px; color: #8c8c8c; font-size: 12px; }
.asset-add, .field-form { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 12px; }
.asset-list { max-height: 340px; overflow-y: auto; }
.asset-item { display: flex; justify-content: space-between; padding: 8px 4px; border-bottom: 1px solid #f0f0f0; }
.asset-item small { color: #8c8c8c; }
.danger-link { color: #ff4d4f; }
.empty-tip { padding: 24px; text-align: center; color: #8c8c8c; }
.op-link { margin-right: 4px; }
</style>
