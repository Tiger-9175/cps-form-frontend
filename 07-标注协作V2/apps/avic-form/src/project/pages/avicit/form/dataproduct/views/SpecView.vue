<template>
  <div class="dp-page">
    <div class="dp-page-head">
      <div>
        <h2>模板与规范</h2>
        <p>维护标签集、标注模板与标注规范；模板发布后才能被任务引用。</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="reload" @click="reloadAll">刷新</a-button>
      </div>
    </div>

    <a-card :bordered="false" class="dp-card">
      <a-tabs v-model="activeTab" @change="onTabChange">
        <!-- ==================== 模板 ==================== -->
        <a-tab-pane key="templates" tab="标注模板">
          <div class="dp-filters">
            <a-input
              v-model="tplFilters.keyword"
              placeholder="搜索模板名称/编码"
              allow-clear
              style="width: 220px"
              @pressEnter="loadTemplates"
            />
            <a-select v-model="tplFilters.dataType" placeholder="数据类型" allow-clear style="width: 130px">
              <a-select-option v-for="t in dataTypes" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
            </a-select>
            <a-select v-model="tplFilters.taskType" placeholder="题型" allow-clear style="width: 140px">
              <a-select-option v-for="t in taskTypeOptions" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
            </a-select>
            <a-select v-model="tplFilters.status" placeholder="状态" allow-clear style="width: 130px">
              <a-select-option value="DRAFT">草稿</a-select-option>
              <a-select-option value="PUBLISHED">已发布</a-select-option>
              <a-select-option value="OFFLINE">已下线</a-select-option>
            </a-select>
            <a-button type="primary" @click="loadTemplates">查询</a-button>
            <a-button @click="resetTplFilters">重置</a-button>
            <a-button type="primary" icon="plus" @click="openTplCreate">新建模板</a-button>
          </div>

          <a-table
            :columns="tplColumns"
            :data-source="templates"
            :loading="tplLoading"
            :pagination="tplPagination"
            row-key="id"
            size="middle"
            @change="onTplTableChange"
          >
            <template slot="dataType" slot-scope="text">
              <a-tag color="blue">{{ typeName(text) }}</a-tag>
            </template>
            <template slot="taskType" slot-scope="text">
              <span
                class="dp-type-pill"
                :style="{ color: metaOf(text).color, background: metaOf(text).bg }"
              >
                <a-icon :type="metaOf(text).icon" /> {{ metaOf(text).name }}
              </span>
            </template>
            <template slot="status" slot-scope="text">
              <span class="dp-status" :class="statusTone(text)">{{ statusMeta(text).text }}</span>
            </template>
            <template slot="actions" slot-scope="text, record">
              <a @click="openTplDetail(record)">详情</a>
              <a-divider type="vertical" />
              <a v-if="record.status === 'DRAFT'" @click="publishTemplate(record)">发布</a>
              <a-popconfirm
                v-else-if="record.status === 'PUBLISHED'"
                title="下线后任务不能再引用该模板，确认下线？"
                @confirm="offlineTemplate(record)"
              >
                <a class="dp-danger">下线</a>
              </a-popconfirm>
              <span v-else class="dp-muted">已下线</span>
            </template>
          </a-table>
        </a-tab-pane>

        <!-- ==================== 标签集 ==================== -->
        <a-tab-pane key="labelsets" tab="标签集">
          <div class="dp-filters">
            <a-input
              v-model="lsFilters.keyword"
              placeholder="搜索标签集名称/编码"
              allow-clear
              style="width: 220px"
              @pressEnter="loadLabelSets"
            />
            <a-select v-model="lsFilters.dataType" placeholder="数据类型" allow-clear style="width: 130px">
              <a-select-option v-for="t in dataTypes" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
            </a-select>
            <a-select v-model="lsFilters.status" placeholder="状态" allow-clear style="width: 130px">
              <a-select-option value="DRAFT">草稿</a-select-option>
              <a-select-option value="PUBLISHED">已发布</a-select-option>
              <a-select-option value="OFFLINE">已下线</a-select-option>
            </a-select>
            <a-button type="primary" @click="loadLabelSets">查询</a-button>
            <a-button @click="resetLsFilters">重置</a-button>
            <a-button type="primary" icon="plus" @click="openLsCreate">新建标签集</a-button>
          </div>

          <a-table
            :columns="lsColumns"
            :data-source="labelSets"
            :loading="lsLoading"
            :pagination="lsPagination"
            row-key="id"
            size="middle"
            @change="onLsTableChange"
          >
            <template slot="dataType" slot-scope="text">
              <a-tag color="blue">{{ typeName(text) }}</a-tag>
            </template>
            <template slot="status" slot-scope="text">
              <span class="dp-status" :class="statusTone(text)">{{ statusMeta(text).text }}</span>
            </template>
            <template slot="actions" slot-scope="text, record">
              <a @click="openLsDetail(record)">详情</a>
              <a-divider type="vertical" />
              <a v-if="record.status === 'DRAFT'" @click="publishLabelSet(record)">发布</a>
              <a-popconfirm
                v-else-if="record.status === 'PUBLISHED'"
                title="下线后绑定的模板将无法发布，确认下线？"
                @confirm="offlineLabelSet(record)"
              >
                <a class="dp-danger">下线</a>
              </a-popconfirm>
              <span v-else class="dp-muted">已下线</span>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <!-- 新建模板 -->
    <a-modal
      wrap-class-name="dp-ui"
      v-model="tplCreateVisible"
      title="新建模板"
      :confirm-loading="tplCreating"
      ok-text="创建"
      @ok="submitTplCreate"
    >
      <a-form layout="vertical">
        <a-form-item label="模板名称" required>
          <a-input v-model="tplForm.templateName" placeholder="如：设备缺陷框选模板" />
        </a-form-item>
        <a-form-item label="模板编码">
          <a-input v-model="tplForm.templateCode" placeholder="留空自动生成" />
        </a-form-item>
        <a-form-item label="数据类型" required>
          <a-select v-model="tplForm.dataType">
            <a-select-option v-for="t in dataTypes" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="题型" required>
          <a-select v-model="tplForm.taskType" placeholder="请选择题型">
            <a-select-option v-for="t in taskTypeOptions" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="绑定标签集">
          <a-select v-model="tplForm.labelSetId" allow-clear placeholder="发布模板前必须绑定已发布标签集">
            <a-select-option v-for="ls in labelSetOptions" :key="ls.id" :value="ls.id">
              {{ ls.labelSetName }}（{{ ls.status === 'PUBLISHED' ? '已发布' : '草稿' }}）
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="模板 Schema（JSON）">
          <a-textarea v-model="tplForm.schemaJson" :rows="5" placeholder='{"labels":[],"rules":{}}' />
        </a-form-item>
        <a-form-item label="说明">
          <a-textarea v-model="tplForm.description" :rows="3" placeholder="适用场景、边界与限制" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 模板详情 -->
    <a-drawer :visible="tplDetailVisible" :width="880" title="模板详情" wrap-class-name="dp-ui" @close="tplDetailVisible = false">
      <div v-if="tplDetail && tplDetail.id" class="dp-detail">
        <div class="dp-detail-head">
          <div>
            <div class="dp-detail-title">{{ tplDetail.templateName }}</div>
            <div class="dp-detail-meta">
              <span class="dp-mono">{{ tplDetail.templateCode }}</span>
              <a-tag color="blue">{{ typeName(tplDetail.dataType) }}</a-tag>
              <span
                class="dp-type-pill"
                :style="{ color: metaOf(tplDetail.taskType).color, background: metaOf(tplDetail.taskType).bg }"
              >
                <a-icon :type="metaOf(tplDetail.taskType).icon" /> {{ metaOf(tplDetail.taskType).name }}
              </span>
              <span class="dp-status" :class="statusTone(tplDetail.status)">{{ statusMeta(tplDetail.status).text }}</span>
            </div>
          </div>
          <div class="dp-detail-stats">
            <b>{{ tplDetail.labelSetName || '未绑定' }}</b>
            <span>标签集</span>
          </div>
        </div>

        <p v-if="tplDetail.description" class="dp-desc">{{ tplDetail.description }}</p>

        <div class="dp-section-head">
          <span>标签</span>
        </div>
        <div class="dp-label-list">
          <a-tag v-for="label in tplLabels" :key="label.id" :color="label.color || 'blue'">
            {{ label.labelName }}（{{ label.labelKey }}）
          </a-tag>
          <span v-if="!tplLabels.length" class="dp-muted">未绑定标签集或无标签</span>
        </div>

        <div class="dp-section-head dp-mt">
          <span>模板 Schema</span>
        </div>
        <pre class="dp-pre">{{ prettyJson(tplDetail.schemaJson) }}</pre>

        <div class="dp-section-head dp-mt">
          <span>标注规范</span>
          <a-button size="small" type="primary" icon="plus" @click="openGuideCreate">新建规范</a-button>
        </div>
        <a-table
          :columns="guideColumns"
          :data-source="guides"
          :loading="guideLoading"
          row-key="id"
          size="small"
          :pagination="false"
        >
          <template slot="status" slot-scope="text">
            <span class="dp-status" :class="text === 'PUBLISHED' ? 'is-success' : text === 'OFFLINE' ? 'is-neutral' : 'is-warning'">
              {{ statusMeta(text).text }}
            </span>
          </template>
          <template slot="actions" slot-scope="text, record">
            <a v-if="record.status === 'DRAFT'" @click="publishGuide(record)">发布</a>
            <a-popconfirm
              v-else-if="record.status === 'PUBLISHED'"
              title="确认下线该规范？"
              @confirm="offlineGuide(record)"
            >
              <a class="dp-danger">下线</a>
            </a-popconfirm>
            <span v-else class="dp-muted">-</span>
          </template>
          <template slot="content" slot-scope="text">
            <span class="dp-content-cell">{{ text || '-' }}</span>
          </template>
        </a-table>
      </div>
    </a-drawer>

    <!-- 新建规范 -->
    <a-modal
      wrap-class-name="dp-ui"
      v-model="guideVisible"
      title="新建标注规范"
      :confirm-loading="guideSubmitting"
      ok-text="创建"
      @ok="submitGuide"
    >
      <a-form layout="vertical">
        <a-form-item label="版本号" required>
          <a-input v-model="guideForm.versionNo" placeholder="如 v1.0" />
        </a-form-item>
        <a-form-item label="标题" required>
          <a-input v-model="guideForm.title" placeholder="如：框选边界判定规则" />
        </a-form-item>
        <a-form-item label="规范正文">
          <a-textarea v-model="guideForm.content" :rows="8" placeholder="判定规则、正例、反例与仲裁约定" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 新建标签集 -->
    <a-modal
      wrap-class-name="dp-ui"
      v-model="lsCreateVisible"
      title="新建标签集"
      :confirm-loading="lsCreating"
      ok-text="创建"
      @ok="submitLsCreate"
    >
      <a-form layout="vertical">
        <a-form-item label="标签集名称" required>
          <a-input v-model="lsForm.labelSetName" placeholder="如：设备缺陷标签集" />
        </a-form-item>
        <a-form-item label="标签集编码">
          <a-input v-model="lsForm.labelSetCode" placeholder="留空自动生成" />
        </a-form-item>
        <a-form-item label="数据类型" required>
          <a-select v-model="lsForm.dataType">
            <a-select-option v-for="t in dataTypes" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="说明">
          <a-textarea v-model="lsForm.remark" :rows="2" placeholder="适用范围与标签口径" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 标签集详情 -->
    <a-drawer :visible="lsDetailVisible" :width="720" title="标签集详情" wrap-class-name="dp-ui" @close="lsDetailVisible = false">
      <div v-if="lsDetail && lsDetail.id" class="dp-detail">
        <div class="dp-detail-head">
          <div>
            <div class="dp-detail-title">{{ lsDetail.labelSetName }}</div>
            <div class="dp-detail-meta">
              <span class="dp-mono">{{ lsDetail.labelSetCode }}</span>
              <a-tag color="blue">{{ typeName(lsDetail.dataType) }}</a-tag>
              <span class="dp-status" :class="statusTone(lsDetail.status)">{{ statusMeta(lsDetail.status).text }}</span>
            </div>
          </div>
        </div>

        <div class="dp-section-head">
          <span>标签（{{ labels.length }}）</span>
          <a-button
            size="small"
            type="primary"
            icon="plus"
            :disabled="lsDetail.status !== 'DRAFT'"
            @click="openLabelCreate"
          >新增标签</a-button>
        </div>

        <a-table :columns="labelColumns" :data-source="labels" row-key="id" size="small" :pagination="false">
          <template slot="color" slot-scope="text, record">
            <a-tag :color="text || 'blue'">{{ record.labelName }}</a-tag>
          </template>
          <template slot="actions" slot-scope="text, record">
            <a v-if="lsDetail.status === 'DRAFT'" @click="openLabelEdit(record)">编辑</a>
            <a-divider v-if="lsDetail.status === 'DRAFT'" type="vertical" />
            <a-popconfirm
              v-if="lsDetail.status === 'DRAFT'"
              title="确认删除该标签？"
              @confirm="deleteLabel(record)"
            >
              <a class="dp-danger">删除</a>
            </a-popconfirm>
            <span v-if="lsDetail.status !== 'DRAFT'" class="dp-muted">已发布只读</span>
          </template>
        </a-table>
      </div>
    </a-drawer>

    <!-- 标签编辑 -->
    <a-modal
      wrap-class-name="dp-ui"
      v-model="labelVisible"
      :title="labelForm.id ? '编辑标签' : '新增标签'"
      :confirm-loading="labelSubmitting"
      ok-text="保存"
      @ok="submitLabel"
    >
      <a-form layout="vertical">
        <a-form-item label="标签键" required>
          <a-input v-model="labelForm.labelKey" :disabled="!!labelForm.id" placeholder="如 defect" />
        </a-form-item>
        <a-form-item label="标签名称" required>
          <a-input v-model="labelForm.labelName" placeholder="如 缺陷" />
        </a-form-item>
        <a-form-item label="颜色">
          <a-input v-model="labelForm.color" placeholder="#dc2626" />
        </a-form-item>
        <a-form-item label="排序">
          <a-input-number v-model="labelForm.sortNo" :min="0" style="width: 100%" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import dpService from '../data/dpService'
import { taskTypeMeta, TASK_TYPE_OPTIONS } from '../utils/dpTaskTypes'

const DATA_TYPES = [
  { code: 'IMAGE', name: '图片' },
  { code: 'TEXT', name: '文本' },
  { code: 'AUDIO', name: '音频' },
  { code: 'VIDEO', name: '视频' },
  { code: 'DOC', name: '文档' }
]

const STATUS_META = {
  DRAFT: { text: '草稿', badge: 'warning' },
  PUBLISHED: { text: '已发布', badge: 'success' },
  OFFLINE: { text: '已下线', badge: 'default' }
}

export default {
  name: 'DpSpecView',
  data() {
    return {
      dataTypes: DATA_TYPES,
      taskTypeOptions: TASK_TYPE_OPTIONS,
      activeTab: 'templates',

      templates: [],
      tplTotal: 0,
      tplPageNum: 1,
      tplPageSize: 10,
      tplLoading: false,
      tplFilters: { keyword: '', dataType: undefined, taskType: undefined, status: undefined },
      tplColumns: [
        { title: '编码', dataIndex: 'templateCode', width: 170 },
        { title: '名称', dataIndex: 'templateName', width: 200 },
        { title: '类型', dataIndex: 'dataType', width: 90, scopedSlots: { customRender: 'dataType' } },
        { title: '题型', dataIndex: 'taskType', width: 120, scopedSlots: { customRender: 'taskType' } },
        { title: '标签集', dataIndex: 'labelSetName', width: 160 },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '操作', width: 130, scopedSlots: { customRender: 'actions' } }
      ],
      tplCreateVisible: false,
      tplCreating: false,
      tplForm: this.emptyTplForm(),

      tplDetailVisible: false,
      tplDetail: {},
      tplLabels: [],
      guides: [],
      guideLoading: false,
      guideColumns: [
        { title: '版本', dataIndex: 'versionNo', width: 90 },
        { title: '标题', dataIndex: 'title', width: 180 },
        { title: '正文摘要', dataIndex: 'content', scopedSlots: { customRender: 'content' } },
        { title: '状态', dataIndex: 'status', width: 90, scopedSlots: { customRender: 'status' } },
        { title: '操作', width: 100, scopedSlots: { customRender: 'actions' } }
      ],
      guideVisible: false,
      guideSubmitting: false,
      guideForm: { versionNo: 'v1.0', title: '', content: '' },

      labelSets: [],
      lsOptions: [],
      lsTotal: 0,
      lsPageNum: 1,
      lsPageSize: 10,
      lsLoading: false,
      lsFilters: { keyword: '', dataType: undefined, status: undefined },
      lsColumns: [
        { title: '编码', dataIndex: 'labelSetCode', width: 180 },
        { title: '名称', dataIndex: 'labelSetName', width: 220 },
        { title: '类型', dataIndex: 'dataType', width: 90, scopedSlots: { customRender: 'dataType' } },
        { title: '标签数', dataIndex: 'labelCount', width: 80 },
        { title: '版本', dataIndex: 'versionNo', width: 70 },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '操作', width: 130, scopedSlots: { customRender: 'actions' } }
      ],
      lsCreateVisible: false,
      lsCreating: false,
      lsForm: this.emptyLsForm(),

      lsDetailVisible: false,
      lsDetail: {},
      labels: [],
      labelColumns: [
        { title: '标签键', dataIndex: 'labelKey', width: 140 },
        { title: '名称', dataIndex: 'color', width: 140, scopedSlots: { customRender: 'color' } },
        { title: '排序', dataIndex: 'sortNo', width: 80 },
        { title: '操作', width: 120, scopedSlots: { customRender: 'actions' } }
      ],
      labelVisible: false,
      labelSubmitting: false,
      labelForm: this.emptyLabelForm()
    }
  },
  computed: {
    tplPagination() {
      return {
        current: this.tplPageNum,
        pageSize: this.tplPageSize,
        total: this.tplTotal,
        showSizeChanger: true,
        showTotal: total => `共 ${total} 个模板`
      }
    },
    lsPagination() {
      return {
        current: this.lsPageNum,
        pageSize: this.lsPageSize,
        total: this.lsTotal,
        showSizeChanger: true,
        showTotal: total => `共 ${total} 个标签集`
      }
    },
    labelSetOptions() {
      return this.lsOptions
    }
  },
  mounted() {
    this.loadTemplates()
    this.loadLabelSets()
    this.loadLabelSetOptions()
  },
  methods: {
    emptyTplForm() {
      return {
        templateCode: '',
        templateName: '',
        dataType: 'IMAGE',
        taskType: 'BBOX',
        labelSetId: undefined,
        schemaJson: '',
        description: ''
      }
    },
    emptyLsForm() {
      return { labelSetCode: '', labelSetName: '', dataType: 'IMAGE', remark: '' }
    },
    emptyLabelForm() {
      return { id: null, labelKey: '', labelName: '', color: '', sortNo: 0 }
    },
    reloadAll() {
      this.loadTemplates()
      this.loadLabelSets()
    },
    onTabChange() {
      if (this.activeTab === 'labelsets') {
        this.loadLabelSets()
      } else {
        this.loadTemplates()
      }
    },
    loadTemplates() {
      this.tplLoading = true
      dpService
        .templatePage({
          keyword: this.tplFilters.keyword || undefined,
          dataType: this.tplFilters.dataType || undefined,
          taskType: this.tplFilters.taskType || undefined,
          status: this.tplFilters.status || undefined,
          pageNum: this.tplPageNum,
          pageSize: this.tplPageSize
        })
        .then(res => {
          const data = res.data || {}
          this.templates = data.items || []
          this.tplTotal = data.total || 0
        })
        .finally(() => {
          this.tplLoading = false
        })
    },
    resetTplFilters() {
      this.tplFilters = { keyword: '', dataType: undefined, taskType: undefined, status: undefined }
      this.tplPageNum = 1
      this.loadTemplates()
    },
    onTplTableChange(pagination) {
      this.tplPageNum = pagination.current
      this.tplPageSize = pagination.pageSize
      this.loadTemplates()
    },
    openTplCreate() {
      this.tplForm = this.emptyTplForm()
      this.tplCreateVisible = true
    },
    submitTplCreate() {
      if (!this.tplForm.templateName) {
        this.$message.warning('请填写模板名称')
        return
      }
      if (!this.tplForm.taskType) {
        this.$message.warning('请填写题型')
        return
      }
      this.tplCreating = true
      dpService
        .templateCreate(this.tplForm)
        .then(() => {
          this.tplCreateVisible = false
          this.$message.success('模板已创建')
          this.loadTemplates()
        })
        .finally(() => {
          this.tplCreating = false
        })
    },
    publishTemplate(record) {
      dpService.templatePublish(record.id).then(() => {
        this.$message.success('模板已发布')
        this.loadTemplates()
      })
    },
    offlineTemplate(record) {
      dpService.templateOffline(record.id).then(() => {
        this.$message.success('模板已下线')
        this.loadTemplates()
      })
    },
    openTplDetail(record) {
      this.tplDetail = record
      this.tplLabels = []
      this.guides = []
      this.tplDetailVisible = true
      dpService.templateDetail(record.id).then(res => {
        const data = res.data || {}
        this.tplDetail = data.template || record
        this.tplLabels = data.labels || []
        this.guides = data.guidelines || []
      })
    },
    openGuideCreate() {
      this.guideForm = { versionNo: 'v1.0', title: '', content: '' }
      this.guideVisible = true
    },
    submitGuide() {
      if (!this.guideForm.title) {
        this.$message.warning('请填写规范标题')
        return
      }
      this.guideSubmitting = true
      dpService
        .guidelineCreate(this.tplDetail.id, this.guideForm)
        .then(() => {
          this.guideVisible = false
          this.$message.success('规范已创建')
          this.refreshGuides()
        })
        .finally(() => {
          this.guideSubmitting = false
        })
    },
    refreshGuides() {
      if (!this.tplDetail.id) return
      this.guideLoading = true
      dpService
        .guidelines(this.tplDetail.id)
        .then(res => {
          this.guides = res.data || []
        })
        .finally(() => {
          this.guideLoading = false
        })
    },
    publishGuide(record) {
      dpService.guidelinePublish(record.id).then(() => {
        this.$message.success('规范已发布')
        this.refreshGuides()
      })
    },
    offlineGuide(record) {
      dpService.guidelineOffline(record.id).then(() => {
        this.$message.success('规范已下线')
        this.refreshGuides()
      })
    },

    loadLabelSets() {
      this.lsLoading = true
      dpService
        .labelSetPage({
          keyword: this.lsFilters.keyword || undefined,
          dataType: this.lsFilters.dataType || undefined,
          status: this.lsFilters.status || undefined,
          pageNum: this.lsPageNum,
          pageSize: this.lsPageSize
        })
        .then(res => {
          const data = res.data || {}
          this.labelSets = data.items || []
          this.lsTotal = data.total || 0
        })
        .finally(() => {
          this.lsLoading = false
        })
    },
    resetLsFilters() {
      this.lsFilters = { keyword: '', dataType: undefined, status: undefined }
      this.lsPageNum = 1
      this.loadLabelSets()
    },
    loadLabelSetOptions() {
      dpService.labelSetPage({ pageNum: 1, pageSize: 200 }).then(res => {
        this.lsOptions = (res.data && res.data.items) || []
      })
    },
    onLsTableChange(pagination) {
      this.lsPageNum = pagination.current
      this.lsPageSize = pagination.pageSize
      this.loadLabelSets()
    },
    openLsCreate() {
      this.lsForm = this.emptyLsForm()
      this.lsCreateVisible = true
    },
    submitLsCreate() {
      if (!this.lsForm.labelSetName) {
        this.$message.warning('请填写标签集名称')
        return
      }
      this.lsCreating = true
      dpService
        .labelSetCreate(this.lsForm)
        .then(() => {
          this.lsCreateVisible = false
          this.$message.success('标签集已创建')
          this.loadLabelSets()
          this.loadLabelSetOptions()
        })
        .finally(() => {
          this.lsCreating = false
        })
    },
    publishLabelSet(record) {
      dpService.labelSetPublish(record.id).then(() => {
        this.$message.success('标签集已发布')
        this.loadLabelSets()
        this.loadLabelSetOptions()
      })
    },
    offlineLabelSet(record) {
      dpService.labelSetOffline(record.id).then(() => {
        this.$message.success('标签集已下线')
        this.loadLabelSets()
        this.loadLabelSetOptions()
      })
    },
    openLsDetail(record) {
      this.lsDetail = record
      this.labels = []
      this.lsDetailVisible = true
      dpService.labelSetDetail(record.id).then(res => {
        const data = res.data || {}
        this.lsDetail = data.labelSet || record
        this.labels = data.labels || []
      })
    },
    openLabelCreate() {
      this.labelForm = this.emptyLabelForm()
      this.labelVisible = true
    },
    openLabelEdit(record) {
      this.labelForm = {
        id: record.id,
        labelKey: record.labelKey,
        labelName: record.labelName,
        color: record.color,
        sortNo: record.sortNo || 0
      }
      this.labelVisible = true
    },
    submitLabel() {
      if (!this.labelForm.labelName) {
        this.$message.warning('请填写标签名称')
        return
      }
      if (!this.labelForm.id && !this.labelForm.labelKey) {
        this.$message.warning('请填写标签键')
        return
      }
      this.labelSubmitting = true
      const request = this.labelForm.id
        ? dpService.labelUpdate(this.labelForm.id, this.labelForm)
        : dpService.labelAdd(this.lsDetail.id, this.labelForm)
      request
        .then(() => {
          this.labelVisible = false
          this.$message.success('标签已保存')
          this.refreshLabels()
        })
        .finally(() => {
          this.labelSubmitting = false
        })
    },
    deleteLabel(record) {
      dpService.labelDelete(record.id).then(() => {
        this.$message.success('标签已删除')
        this.refreshLabels()
      })
    },
    refreshLabels() {
      if (!this.lsDetail.id) return
      dpService.labelSetDetail(this.lsDetail.id).then(res => {
        const data = res.data || {}
        this.labels = data.labels || []
        this.loadLabelSets()
      })
    },
    metaOf(code) {
      return taskTypeMeta(code)
    },
    typeName(code) {
      const hit = DATA_TYPES.find(t => t.code === code)
      return hit ? hit.name : code
    },
    statusMeta(status) {
      return STATUS_META[status] || { text: status || '-', badge: 'default' }
    },
    statusTone(status) {
      const tones = { DRAFT: 'is-warning', PUBLISHED: 'is-success', OFFLINE: 'is-neutral' }
      return tones[status] || 'is-neutral'
    },
    prettyJson(value) {
      if (!value) return '（未配置）'
      try {
        return JSON.stringify(JSON.parse(value), null, 2)
      } catch (e) {
        return value
      }
    }
  }
}
</script>

<style scoped>
.dp-page {
  padding: 2px;
}
.dp-page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 16px;
}
.dp-page-head h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  color: #17212b;
}
.dp-page-head p {
  margin: 6px 0 0;
  color: #5c6875;
  font-size: 13px;
}
.dp-page-actions {
  display: flex;
  gap: 8px;
}
.dp-card {
  background: #ffffff;
  border: 1px solid #dce3e9;
  border-radius: 12px;
}
.dp-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
}
.dp-detail-head {
  display: flex;
  justify-content: space-between;
  padding: 4px 0 16px;
  border-bottom: 1px solid #dce3e9;
  margin-bottom: 8px;
}
.dp-detail-title {
  font-size: 20px;
  font-weight: 600;
  color: #17212b;
}
.dp-detail-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
  font-size: 12px;
  color: #5c6875;
}
.dp-detail-stats {
  text-align: right;
}
.dp-detail-stats b {
  display: block;
  font-size: 16px;
  color: #0b6b5d;
}
.dp-detail-stats span {
  font-size: 11px;
  color: #5c6875;
}
.dp-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 4px 0 12px;
  font-size: 13px;
  font-weight: 600;
  color: #17212b;
}
.dp-mt {
  margin-top: 18px;
}
.dp-label-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 4px;
}
.dp-pre {
  margin: 0;
  padding: 12px;
  max-height: 260px;
  overflow: auto;
  background: #f7fafc;
  border: 1px solid #dce3e9;
  border-radius: 8px;
  font-family: "JetBrains Mono", Consolas, monospace;
  font-size: 12px;
  color: #17212b;
  white-space: pre-wrap;
}
.dp-desc {
  margin: 12px 0 0;
  color: #5c6875;
  font-size: 13px;
}
.dp-muted {
  color: #5c6875;
  font-weight: 400;
}
.dp-danger {
  color: #c2410c;
}
.dp-mono {
  font-family: "JetBrains Mono", Consolas, monospace;
  font-size: 12px;
}
.dp-content-cell {
  display: inline-block;
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
</style>
