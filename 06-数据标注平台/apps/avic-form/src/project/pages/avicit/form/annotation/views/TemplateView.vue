<template>
  <div class="an-page">
    <PageHead title="模板管理" subtitle="模板定义题目结构与标签集，任务发布时直接复用">
      <template #extra>
        <a-button type="primary" icon="plus" @click="openCreate">新建模板</a-button>
      </template>
    </PageHead>

    <div class="an-toolbar">
      <div class="an-toolbar-left">
        <a-input-search v-model="filters.keyword" placeholder="模板名称 / 编码" style="width: 220px" @search="reload" />
        <a-select v-model="filters.dataType" style="width: 130px" allow-clear placeholder="数据类型" @change="reload">
          <a-select-option v-for="t in dataTypes" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
        </a-select>
        <a-select v-model="filters.status" style="width: 130px" allow-clear placeholder="状态" @change="reload">
          <a-select-option value="DRAFT">草稿</a-select-option>
          <a-select-option value="PUBLISHED">已发布</a-select-option>
          <a-select-option value="OFFLINE">已下线</a-select-option>
        </a-select>
      </div>
      <div class="an-toolbar-right">
        <a-button icon="reload" @click="load">刷新</a-button>
      </div>
    </div>

    <div class="an-card tv-table">
      <a-table :columns="columns" :data-source="rows" :loading="loading" :pagination="false" row-key="id" size="middle">
        <div slot="name" slot-scope="text, record">
          <div class="tv-name">{{ record.templateName }}</div>
          <div class="tv-code an-mono">{{ record.templateCode }}</div>
        </div>
        <div slot="type" slot-scope="text, record">
          <a-tag :color="typeOf(record.dataType).color" class="tv-tag">
            <a-icon :type="typeOf(record.dataType).icon" /> {{ typeOf(record.dataType).name }}
          </a-tag>
          <span class="tv-task-type">{{ taskTypeName(record.taskType) }}</span>
        </div>
        <div slot="labels" slot-scope="text, record">
          <span class="an-num">{{ record.labelCount }}</span>
          <span class="an-muted"> 个标签</span>
        </div>
        <div slot="status" slot-scope="text">
          <a-tag :color="text === 'PUBLISHED' ? 'green' : text === 'OFFLINE' ? 'default' : 'orange'">
            {{ text === 'PUBLISHED' ? '已发布' : text === 'OFFLINE' ? '已下线' : '草稿' }}
          </a-tag>
        </div>
        <div slot="useCount" slot-scope="text">
          <span class="an-num">{{ text }}</span> <span class="an-muted">次</span>
        </div>
        <div slot="createTime" slot-scope="text">
          <span class="an-muted">{{ fmtDate(text) }}</span>
        </div>
        <div slot="action" slot-scope="text, record">
          <a @click="openEdit(record)">编辑</a>
          <a-divider type="vertical" />
          <a v-if="record.status !== 'PUBLISHED'" @click="changeStatus(record, 'publish')">发布</a>
          <a v-else @click="changeStatus(record, 'offline')">下线</a>
          <a-divider type="vertical" />
          <a-popconfirm title="删除后不可恢复，确认删除？" ok-text="删除" cancel-text="取消" @confirm="remove(record)">
            <a class="tv-danger">删除</a>
          </a-popconfirm>
        </div>
      </a-table>
      <div class="tv-pager">
        <a-pagination
          :current="pageNum"
          :page-size="pageSize"
          :total="total"
          show-less-items
          :show-total="total => '共 ' + total + ' 条'"
          @change="onPageChange"
        />
      </div>
    </div>

    <!-- 编辑抽屉 -->
    <a-drawer
      :visible="drawerVisible"
      :width="760"
      :title="form.id ? '编辑模板' : '新建模板'"
      :body-style="{ padding: '20px 24px 80px' }"
      @close="drawerVisible = false"
    >
      <a-form layout="vertical">
        <div class="tv-grid2">
          <a-form-item label="模板名称" required>
            <a-input v-model="form.templateName" placeholder="如：通用目标框选" />
          </a-form-item>
          <a-form-item label="模板编码">
            <a-input v-model="form.templateCode" placeholder="留空自动生成" :disabled="!!form.id" />
          </a-form-item>
          <a-form-item label="数据类型" required>
            <a-select v-model="form.dataType" @change="onDataTypeChange">
              <a-select-option v-for="t in dataTypes" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item label="任务类型" required>
            <a-select v-model="form.taskType">
              <a-select-option v-for="t in taskTypeOptions" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
            </a-select>
          </a-form-item>
        </div>
        <a-form-item label="模板说明">
          <a-textarea v-model="form.description" :rows="2" placeholder="说明该模板适用的标注场景与规则" />
        </a-form-item>

        <div class="tv-section">
          <div class="tv-section-head">
            <span class="tv-section-title">标签集</span>
            <a-button size="small" type="primary" ghost icon="plus" @click="addLabel">添加标签</a-button>
          </div>
          <div v-for="(l, i) in labels" :key="i" class="tv-label-row">
            <input type="color" v-model="l.color" class="tv-color" />
            <a-input v-model="l.key" size="small" placeholder="key" class="tv-key" />
            <a-input v-model="l.name" size="small" placeholder="显示名称" class="tv-label-name" />
            <a-icon type="delete" class="tv-del" @click="labels.splice(i, 1)" />
          </div>
          <div v-if="!labels.length" class="tv-empty">至少添加一个标签，标注工作台按此渲染标签按钮</div>
        </div>

        <div class="tv-section">
          <div class="tv-section-head">
            <span class="tv-section-title">扩展字段（选填）</span>
            <a-button size="small" icon="plus" @click="addField">添加字段</a-button>
          </div>
          <div v-for="(f, i) in fields" :key="i" class="tv-field-row">
            <a-input v-model="f.key" size="small" placeholder="字段 key" class="tv-key" />
            <a-input v-model="f.name" size="small" placeholder="字段名称" class="tv-label-name" />
            <a-select v-model="f.type" size="small" class="tv-field-type">
              <a-select-option value="radio">单选</a-select-option>
              <a-select-option value="select">下拉</a-select-option>
              <a-select-option value="text">单行文本</a-select-option>
              <a-select-option value="textarea">多行文本</a-select-option>
            </a-select>
            <a-input
              v-model="f.optionsText"
              size="small"
              placeholder="选项，逗号分隔（单选/下拉必填）"
              class="tv-field-options"
            />
            <a-icon type="delete" class="tv-del" @click="fields.splice(i, 1)" />
          </div>
          <div v-if="!fields.length" class="tv-empty">扩展字段用于补充题目（如「图像质量」「判断理由」）</div>
        </div>

        <div class="tv-section">
          <div class="tv-section-head">
            <span class="tv-section-title">校验规则</span>
          </div>
          <div class="tv-rules">
            <label v-if="form.taskType === 'CLS'" class="tv-rule">
              <a-switch v-model="rules.multi" size="small" /> 允许多选
            </label>
            <label v-if="form.taskType === 'BBOX'" class="tv-rule">
              最少框数
              <a-input-number v-model="rules.minBoxes" :min="0" :max="50" size="small" />
            </label>
            <label v-if="form.taskType === 'NER'" class="tv-rule">
              最少实体数
              <a-input-number v-model="rules.minEntities" :min="0" :max="50" size="small" />
            </label>
            <label v-if="form.taskType === 'TRANSCRIPT'" class="tv-rule">
              最少区间数
              <a-input-number v-model="rules.minSegments" :min="0" :max="50" size="small" />
            </label>
          </div>
          <a-textarea v-model="rules.note" :rows="2" placeholder="给标注员的补充说明（会显示在 Schema 中）" />
        </div>

        <div class="tv-section">
          <div class="tv-section-head">
            <span class="tv-section-title">Schema 预览</span>
            <a @click="showJson = !showJson">{{ showJson ? '收起' : '展开' }}</a>
          </div>
          <pre v-if="showJson" class="tv-json">{{ schemaJson }}</pre>
        </div>
      </a-form>

      <div class="tv-drawer-foot">
        <a-button @click="drawerVisible = false">取消</a-button>
        <a-button type="primary" :loading="saving" @click="save">保存模板</a-button>
      </div>
    </a-drawer>
  </div>
</template>

<script>
import PageHead from '../components/PageHead.vue'
import annotationService from '../data/annotationService'
import { DATA_TYPES, TASK_TYPES, typeMeta, taskTypeName } from '../utils/constants'
import { fmtDate, parseJson } from '../utils/format'

const COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#0891b2', '#64748b']

function blankForm() {
  return {
    id: null,
    templateCode: '',
    templateName: '',
    dataType: 'IMAGE',
    taskType: 'BBOX',
    description: '',
    version: 'v1.0',
    remark: ''
  }
}

export default {
  name: 'TemplateView',
  components: { PageHead },
  data() {
    return {
      loading: false,
      saving: false,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      filters: { keyword: '', dataType: undefined, status: undefined },
      dataTypes: DATA_TYPES,
      drawerVisible: false,
      showJson: false,
      form: blankForm(),
      labels: [],
      fields: [],
      rules: { multi: false, minBoxes: 1, minEntities: 1, minSegments: 1, note: '' },
      columns: [
        { title: '模板', key: 'name', scopedSlots: { customRender: 'name' }, width: '26%' },
        { title: '类型', key: 'type', scopedSlots: { customRender: 'type' }, width: 190 },
        { title: '标签', key: 'labels', scopedSlots: { customRender: 'labels' }, width: 100 },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 100 },
        { title: '引用', dataIndex: 'useCount', scopedSlots: { customRender: 'useCount' }, width: 90 },
        { title: '创建时间', dataIndex: 'createTime', scopedSlots: { customRender: 'createTime' }, width: 150 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 180 }
      ]
    }
  },
  computed: {
    taskTypeOptions() {
      return TASK_TYPES.filter(t => t.dataType === this.form.dataType)
    },
    schemaJson() {
      const schema = {
        labels: this.labels
          .filter(l => l.key && l.name)
          .map(l => ({ key: l.key.trim(), name: l.name.trim(), color: l.color })),
        fields: this.fields
          .filter(f => f.key && f.name)
          .map(f => {
            const item = { key: f.key.trim(), name: f.name.trim(), type: f.type }
            if (f.optionsText) {
              item.options = f.optionsText.split(/[,，]/).map(s => s.trim()).filter(Boolean)
            }
            return item
          }),
        rules: { ...this.rules }
      }
      return JSON.stringify(schema, null, 2)
    }
  },
  created() {
    this.load()
  },
  methods: {
    typeOf(code) {
      return typeMeta(code)
    },
    taskTypeName,
    fmtDate,
    onDataTypeChange(value) {
      const valid = TASK_TYPES.filter(t => t.dataType === value)
      if (!valid.some(t => t.code === this.form.taskType)) {
        this.form.taskType = valid.length ? valid[0].code : ''
      }
    },
    onPageChange(page) {
      this.pageNum = page
      this.load()
    },
    reload() {
      this.pageNum = 1
      this.load()
    },
    load() {
      this.loading = true
      annotationService
        .templatePage({
          keyword: this.filters.keyword,
          dataType: this.filters.dataType,
          status: this.filters.status,
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        .then(res => {
          this.rows = (res.data && res.data.items) || []
          this.total = (res.data && res.data.total) || 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    openCreate() {
      this.form = blankForm()
      this.labels = [
        { key: 'person', name: '行人', color: COLORS[0] },
        { key: 'car', name: '机动车', color: COLORS[1] }
      ]
      this.fields = []
      this.rules = { multi: false, minBoxes: 1, minEntities: 1, minSegments: 1, note: '' }
      this.showJson = false
      this.drawerVisible = true
    },
    openEdit(record) {
      this.form = {
        id: record.id,
        templateCode: record.templateCode,
        templateName: record.templateName,
        dataType: record.dataType,
        taskType: record.taskType,
        description: record.description,
        version: record.version,
        remark: record.remark
      }
      const schema = parseJson(record.schemaJson) || {}
      this.labels = (schema.labels || []).map((l, i) => ({
        key: l.key,
        name: l.name,
        color: l.color || COLORS[i % COLORS.length]
      }))
      this.fields = (schema.fields || []).map(f => ({
        key: f.key,
        name: f.name,
        type: f.type || 'text',
        optionsText: (f.options || []).join(',')
      }))
      this.rules = Object.assign(
        { multi: false, minBoxes: 1, minEntities: 1, minSegments: 1, note: '' },
        schema.rules || {}
      )
      this.showJson = false
      this.drawerVisible = true
    },
    addLabel() {
      this.labels.push({
        key: 'label' + (this.labels.length + 1),
        name: '',
        color: COLORS[this.labels.length % COLORS.length]
      })
    },
    addField() {
      this.fields.push({ key: '', name: '', type: 'text', optionsText: '' })
    },
    save() {
      if (!this.form.templateName || !this.form.templateName.trim()) {
        this.$message.warning('请填写模板名称')
        return
      }
      const validLabels = this.labels.filter(l => l.key && l.name)
      if (!validLabels.length) {
        this.$message.warning('请至少配置一个标签')
        return
      }
      const dup = {}
      for (const l of validLabels) {
        const key = l.key.trim()
        if (dup[key]) {
          this.$message.warning('标签 key 重复：' + key)
          return
        }
        dup[key] = true
      }
      const payload = {
        templateCode: this.form.templateCode,
        templateName: this.form.templateName,
        dataType: this.form.dataType,
        taskType: this.form.taskType,
        description: this.form.description,
        schemaJson: this.schemaJson,
        version: this.form.version,
        remark: this.form.remark
      }
      this.saving = true
      const request = this.form.id
        ? annotationService.templateUpdate(this.form.id, payload)
        : annotationService.templateCreate(payload)
      request
        .then(() => {
          this.$message.success('模板已保存')
          this.drawerVisible = false
          this.load()
        })
        .finally(() => {
          this.saving = false
        })
    },
    changeStatus(record, action) {
      const request = action === 'publish'
        ? annotationService.templatePublish(record.id)
        : annotationService.templateOffline(record.id)
      request.then(() => {
        this.$message.success(action === 'publish' ? '模板已发布' : '模板已下线')
        this.load()
      })
    },
    remove(record) {
      annotationService.templateRemove(record.id).then(() => {
        this.$message.success('模板已删除')
        this.load()
      })
    }
  }
}
</script>

<style scoped>
.tv-table {
  padding: 4px 4px 0;
}
.tv-name {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--an-ink);
}
.tv-code {
  margin-top: 2px;
  font-size: 11.5px;
  color: #94a3b8;
}
.tv-tag {
  border: none;
  font-size: 11px;
  padding: 0 6px;
  margin: 0;
}
.tv-task-type {
  margin-left: 4px;
  font-size: 12px;
  color: var(--an-muted);
}
.tv-danger {
  color: #dc2626;
}
.tv-pager {
  display: flex;
  justify-content: flex-end;
  padding: 14px 8px;
}
.tv-grid2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;
}
.tv-section {
  margin-bottom: 18px;
  padding: 14px 16px;
  border: 1px solid var(--an-line-soft);
  border-radius: 8px;
}
.tv-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.tv-section-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--an-ink);
}
.tv-label-row,
.tv-field-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.tv-color {
  width: 28px;
  height: 28px;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  padding: 2px;
  background: #fff;
  cursor: pointer;
  flex-shrink: 0;
}
.tv-key {
  width: 110px;
  flex-shrink: 0;
}
.tv-label-name {
  width: 140px;
  flex-shrink: 0;
}
.tv-field-type {
  width: 100px;
  flex-shrink: 0;
}
.tv-field-options {
  flex: 1;
  min-width: 0;
}
.tv-del {
  color: #94a3b8;
  cursor: pointer;
  flex-shrink: 0;
}
.tv-del:hover {
  color: #ef4444;
}
.tv-empty {
  font-size: 12px;
  color: #94a3b8;
  padding: 4px 0;
}
.tv-rules {
  display: flex;
  align-items: center;
  gap: 22px;
  margin-bottom: 10px;
  flex-wrap: wrap;
}
.tv-rule {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--an-muted);
  margin: 0;
}
.tv-json {
  margin: 0;
  padding: 12px;
  background: #0f172a;
  color: #a5f3fc;
  border-radius: 6px;
  font-size: 11.5px;
  line-height: 1.7;
  max-height: 240px;
  overflow: auto;
}
.tv-drawer-foot {
  padding: 12px 0 0;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  background: #fff;
  border-top: 1px solid var(--an-line-soft);
}
</style>
