<template>
  <div class="dp-page">
    <div class="dp-page-head">
      <div>
        <h2>任务管理</h2>
        <p>以冻结的数据集版本 + 已发布模板创建任务；发布后按样本生成工作项。</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="reload" @click="reloadTasks">刷新</a-button>
        <a-button type="primary" icon="plus" @click="openCreate">新建任务</a-button>
      </div>
    </div>

    <a-card :bordered="false" class="dp-card">
      <div class="dp-type-bar">
        <button
          type="button"
          class="dp-type-tab"
          :class="{ active: !taskTypeFilter }"
          @click="selectTaskType(undefined)"
        >
          <a-icon type="appstore" />
          <span>全部题型</span>
          <span class="dp-type-count">{{ totalTaskTypeCount }}</span>
        </button>
        <button
          v-for="t in taskTypeSummaries"
          :key="t.taskType"
          type="button"
          class="dp-type-tab"
          :class="{ active: taskTypeFilter === t.taskType }"
          @click="selectTaskType(t.taskType)"
        >
          <a-icon :type="metaOf(t.taskType).icon" :style="{ color: metaOf(t.taskType).color }" />
          <span>{{ metaOf(t.taskType).name }}</span>
          <span class="dp-type-count">{{ t.cnt }}</span>
        </button>
        <span v-if="!taskTypeSummaries.length && !loading" class="dp-type-empty">暂无任务</span>
      </div>

      <div class="dp-filters">
        <a-input
          v-model="filters.keyword"
          placeholder="搜索任务名称/编码"
          allow-clear
          style="width: 220px"
          @pressEnter="reloadTasks"
        />
        <a-select v-model="filters.dataType" placeholder="数据类型" allow-clear style="width: 130px">
          <a-select-option v-for="t in dataTypes" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
        </a-select>
        <a-select v-model="filters.status" placeholder="状态" allow-clear style="width: 130px">
          <a-select-option v-for="(v, k) in statusMap" :key="k" :value="k">{{ v.text }}</a-select-option>
        </a-select>
        <a-button type="primary" @click="reloadTasks">查询</a-button>
        <a-button @click="resetFilters">重置</a-button>
        <span v-if="taskTypeFilter" class="dp-type-selected">
          当前分类：{{ metaOf(taskTypeFilter).name }}
          <a @click="selectTaskType(undefined)">查看全部</a>
        </span>
      </div>

      <a-table
        :columns="columns"
        :data-source="rows"
        :loading="loading"
        :pagination="pagination"
        row-key="id"
        size="middle"
        @change="onTableChange"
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
        <template slot="progress" slot-scope="text, record">
          <span class="dp-mono">{{ record.claimedItems }}/{{ record.submittedItems }}/{{ record.acceptedItems }}</span>
          <span class="dp-muted"> / {{ record.totalItems }}</span>
        </template>
        <template slot="status" slot-scope="text">
          <span class="dp-status" :class="taskStatusTone(text)">{{ statusText(text) }}</span>
        </template>
        <template slot="actions" slot-scope="text, record">
          <a @click="openDetail(record)">工作项</a>
          <a-divider type="vertical" />
          <a-popconfirm
            v-if="record.status === 'DRAFT'"
            title="发布会按冻结版本样本生成工作项，确认发布？"
            @confirm="publish(record)"
          >
            <a>发布</a>
          </a-popconfirm>
          <a-popconfirm
            v-else-if="record.status === 'PUBLISHED' || record.status === 'IN_PROGRESS'"
            title="关闭后不能再领取，确认关闭？"
            @confirm="close(record)"
          >
            <a class="dp-danger">关闭</a>
          </a-popconfirm>
          <span v-else class="dp-muted">已结束</span>
        </template>
      </a-table>
    </a-card>

    <!-- 新建任务 -->
    <a-modal
      wrap-class-name="dp-ui"
      v-model="createVisible"
      title="新建标注任务"
      :confirm-loading="creating"
      ok-text="创建"
      width="720px"
      @ok="submitCreate"
    >
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="任务名称" required>
              <a-input v-model="form.taskName" placeholder="如：外场设备缺陷框选-第一批" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="任务编码">
              <a-input v-model="form.taskCode" placeholder="留空自动生成" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="数据集" required>
              <a-select v-model="form.datasetId" show-search option-filter-prop="children" @change="onDatasetChange">
                <a-select-option v-for="ds in datasets" :key="ds.id" :value="ds.id">
                  {{ ds.datasetName }}（{{ typeName(ds.dataType) }}）
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="冻结版本" required>
              <a-select v-model="form.datasetVersionId" :loading="versionLoading" placeholder="仅已冻结版本可选">
                <a-select-option v-for="v in versions" :key="v.id" :value="v.id">
                  v{{ v.versionNo }}（{{ v.itemCount }} 条）
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="标注模板" required>
              <a-select v-model="form.templateId" placeholder="请选择与数据集类型匹配的标注模板" @change="onTemplateChange">
                <a-select-option v-for="tpl in availableTemplates" :key="tpl.id" :value="tpl.id">
                  {{ tpl.templateName }}（{{ metaOf(tpl.taskType).name }}）
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="标注规范">
              <a-select v-model="form.guidelineId" allow-clear>
                <a-select-option v-for="g in guidelines" :key="g.id" :value="g.id">
                  {{ g.title }}（{{ g.versionNo }}）
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="题型">
              <a-input
                class="dp-auto-input"
                :value="formTaskType"
                disabled
                placeholder="选择标注模板后自动带出"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="数据类型">
              <a-input
                class="dp-auto-input"
                :value="formDataType"
                disabled
                placeholder="选择数据集后自动带出"
              />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item label="单价 / 条">
              <a-input-number v-model="form.pricePerItem" :min="0" :step="0.1" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="积分 / 条">
              <a-input-number v-model="form.pointPerItem" :min="0" :step="0.5" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="每人领取上限">
              <a-input-number v-model="form.quotaPerUser" :min="0" style="width: 100%" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item label="领取模式">
              <a-select v-model="form.claimMode">
                <a-select-option value="CLAIM">主动领取</a-select-option>
                <a-select-option value="ASSIGN">指派</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="复核模式">
              <a-select v-model="form.reviewMode">
                <a-select-option value="SINGLE">单检</a-select-option>
                <a-select-option value="DOUBLE">双检</a-select-option>
                <a-select-option value="PERCENT">抽检</a-select-option>
                <a-select-option value="GOLD">金标</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="截止时间">
              <a-input v-model="form.deadline" placeholder="2026-12-31 18:00:00" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="任务要求">
          <a-textarea v-model="form.requirement" :rows="3" placeholder="验收口径、注意事项" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 工作项 -->
    <a-drawer :visible="detailVisible" :width="980" title="任务工作项" wrap-class-name="dp-ui" @close="detailVisible = false">
      <div v-if="detail && detail.id" class="dp-detail">
        <div class="dp-detail-head">
          <div>
            <div class="dp-detail-title">{{ detail.taskName }}</div>
            <div class="dp-detail-meta">
              <span class="dp-mono">{{ detail.taskCode }}</span>
              <a-tag color="blue">{{ typeName(detail.dataType) }}</a-tag>
              <span
                class="dp-type-pill"
                :style="{ color: metaOf(detail.taskType).color, background: metaOf(detail.taskType).bg }"
              >
                <a-icon :type="metaOf(detail.taskType).icon" /> {{ metaOf(detail.taskType).name }}
              </span>
              <span class="dp-status" :class="taskStatusTone(detail.status)">{{ statusText(detail.status) }}</span>
            </div>
          </div>
          <div class="dp-detail-stats">
            <b>{{ detail.totalItems }}</b>
            <span>工作项总数</span>
          </div>
        </div>

        <div class="dp-counters">
          <div><b>{{ detail.claimedItems }}</b><span>已领取</span></div>
          <div><b>{{ detail.submittedItems }}</b><span>已提交</span></div>
          <div><b>{{ detail.passedItems }}</b><span>质检通过</span></div>
          <div><b>{{ detail.acceptedItems }}</b><span>已验收</span></div>
          <div><b>{{ detail.totalBudget }}</b><span>预算</span></div>
        </div>

        <div class="dp-section-head">
          <span>工作项</span>
          <span class="dp-section-actions">
            <a-select v-model="wiStatus" placeholder="状态" allow-clear size="small" style="width: 130px" @change="loadWorkItems">
              <a-select-option v-for="(v, k) in wiStatusMap" :key="k" :value="k">{{ v }}</a-select-option>
            </a-select>
            <a-button size="small" icon="reload" @click="loadWorkItems">刷新</a-button>
          </span>
        </div>

        <a-table
          :columns="wiColumns"
          :data-source="workItems"
          :loading="wiLoading"
          :pagination="wiPagination"
          row-key="id"
          size="small"
          @change="onWiTableChange"
        >
          <template slot="sample" slot-scope="text, record">
            <span v-if="record.fileName" class="dp-mono">{{ record.fileName }}</span>
            <span v-else class="dp-content-cell">{{ record.content || '-' }}</span>
          </template>
          <template slot="status" slot-scope="text">
            <span class="dp-status" :class="wiTone(text)">{{ wiStatusMap[text] || text }}</span>
          </template>
        </a-table>
      </div>
    </a-drawer>
  </div>
</template>

<script>
import dpService from '../data/dpService'
import { taskTypeMeta } from '../utils/dpTaskTypes'

const DATA_TYPES = [
  { code: 'IMAGE', name: '图片' },
  { code: 'TEXT', name: '文本' },
  { code: 'AUDIO', name: '音频' },
  { code: 'VIDEO', name: '视频' },
  { code: 'DOC', name: '文档' }
]

const TASK_STATUS = {
  DRAFT: { text: '草稿', badge: 'warning' },
  PUBLISHED: { text: '已发布', badge: 'processing' },
  IN_PROGRESS: { text: '进行中', badge: 'success' },
  COMPLETED: { text: '已完成', badge: 'success' },
  CLOSED: { text: '已关闭', badge: 'default' }
}

const WI_STATUS = {
  PENDING: '待领取',
  CLAIMED: '已领取',
  IN_PROGRESS: '标注中',
  SUBMITTED: '待质检',
  QC_PASSED: '质检通过',
  QC_REJECTED: '已驳回',
  ACCEPTED: '已验收'
}

export default {
  name: 'DpTaskView',
  data() {
    return {
      dataTypes: DATA_TYPES,
      statusMap: TASK_STATUS,
      wiStatusMap: WI_STATUS,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      loading: false,
      taskTypeFilter: undefined,
      taskTypeSummaries: [],
      filters: { keyword: '', dataType: undefined, status: undefined },
      columns: [
        { title: '编码', dataIndex: 'taskCode', width: 160 },
        { title: '名称', dataIndex: 'taskName', width: 200 },
        { title: '题型', dataIndex: 'taskType', width: 120, scopedSlots: { customRender: 'taskType' } },
        { title: '数据集', dataIndex: 'datasetName', width: 160 },
        { title: '类型', dataIndex: 'dataType', width: 80, scopedSlots: { customRender: 'dataType' } },
        { title: '进度（领/交/收/总）', scopedSlots: { customRender: 'progress' }, width: 170 },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '操作', width: 150, scopedSlots: { customRender: 'actions' } }
      ],
      createVisible: false,
      creating: false,
      form: this.emptyForm(),
      datasets: [],
      versions: [],
      versionLoading: false,
      templates: [],
      guidelines: [],

      detailVisible: false,
      detail: {},
      workItems: [],
      wiTotal: 0,
      wiPageNum: 1,
      wiPageSize: 10,
      wiStatus: undefined,
      wiLoading: false,
      wiColumns: [
        { title: '序号', dataIndex: 'itemNo', width: 70 },
        { title: '样本', dataIndex: 'itemKey', width: 160 },
        { title: '内容/文件', scopedSlots: { customRender: 'sample' } },
        { title: '标注人', dataIndex: 'assigneeName', width: 100 },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '提交次数', dataIndex: 'submitCount', width: 90 }
      ]
    }
  },
  computed: {
    pagination() {
      return {
        current: this.pageNum,
        pageSize: this.pageSize,
        total: this.total,
        showSizeChanger: true,
        showTotal: total => `共 ${total} 个任务`
      }
    },
    wiPagination() {
      return {
        current: this.wiPageNum,
        pageSize: this.wiPageSize,
        total: this.wiTotal,
        showSizeChanger: true,
        showTotal: total => `共 ${total} 个工作项`
      }
    },
    totalTaskTypeCount() {
      return this.taskTypeSummaries.reduce((sum, item) => sum + Number(item.cnt || 0), 0)
    },
    selectedTemplate() {
      return this.templates.find(t => t.id === this.form.templateId) || null
    },
    selectedDataset() {
      return this.datasets.find(d => d.id === this.form.datasetId) || null
    },
    formTaskType() {
      const tpl = this.selectedTemplate
      if (!tpl) return ''
      return this.metaOf(tpl.taskType).name
    },
    formDataType() {
      const ds = this.selectedDataset
      return ds ? this.typeName(ds.dataType) : ''
    },
    availableTemplates() {
      const ds = this.selectedDataset
      if (!ds) return this.templates
      return this.templates.filter(t => !t.dataType || t.dataType === ds.dataType)
    }
  },
  mounted() {
    this.loadTasks()
    this.loadOptions()
  },
  methods: {
    emptyForm() {
      return {
        taskCode: '',
        taskName: '',
        datasetId: undefined,
        datasetVersionId: undefined,
        templateId: undefined,
        guidelineId: undefined,
        pricePerItem: 0.5,
        pointPerItem: 1,
        quotaPerUser: 0,
        claimMode: 'CLAIM',
        reviewMode: 'SINGLE',
        deadline: '',
        requirement: ''
      }
    },
    reloadTasks() {
      this.pageNum = 1
      this.loadTasks()
    },
    loadTasks() {
      this.loading = true
      this.loadTaskTypeSummary()
      dpService
        .taskPage({
          keyword: this.filters.keyword || undefined,
          dataType: this.filters.dataType || undefined,
          status: this.filters.status || undefined,
          taskType: this.taskTypeFilter || undefined,
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        .then(res => {
          const data = res.data || {}
          this.rows = data.items || []
          this.total = data.total || 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    loadTaskTypeSummary() {
      dpService
        .taskTypeSummary({
          keyword: this.filters.keyword || undefined,
          dataType: this.filters.dataType || undefined,
          status: this.filters.status || undefined
        })
        .then(res => {
          this.taskTypeSummaries = res.data || []
        })
        .catch(() => {
          this.taskTypeSummaries = []
        })
    },
    selectTaskType(type) {
      this.taskTypeFilter = type || undefined
      this.pageNum = 1
      this.loadTasks()
    },
    resetFilters() {
      this.filters = { keyword: '', dataType: undefined, status: undefined }
      this.taskTypeFilter = undefined
      this.pageNum = 1
      this.loadTasks()
    },
    metaOf(code) {
      return taskTypeMeta(code)
    },
    onTableChange(pagination) {
      this.pageNum = pagination.current
      this.pageSize = pagination.pageSize
      this.loadTasks()
    },
    loadOptions() {
      dpService.datasetPage({ pageNum: 1, pageSize: 100, status: 'ENABLED' }).then(res => {
        this.datasets = (res.data && res.data.items) || []
      })
      dpService.templatePage({ pageNum: 1, pageSize: 100, status: 'PUBLISHED' }).then(res => {
        this.templates = (res.data && res.data.items) || []
      })
    },
    openCreate() {
      this.form = this.emptyForm()
      this.versions = []
      this.guidelines = []
      this.createVisible = true
    },
    onDatasetChange(datasetId) {
      this.form.datasetVersionId = undefined
      this.versions = []
      const ds = (this.datasets || []).find(d => d.id === datasetId)
      const tpl = (this.templates || []).find(t => t.id === this.form.templateId)
      if (!ds || !tpl || (tpl.dataType && tpl.dataType !== ds.dataType)) {
        this.form.templateId = undefined
        this.form.guidelineId = undefined
        this.guidelines = []
      }
      if (!datasetId) return
      this.versionLoading = true
      dpService
        .datasetVersions(datasetId)
        .then(res => {
          this.versions = ((res.data || [])).filter(v => v.status === 'FROZEN')
        })
        .finally(() => {
          this.versionLoading = false
        })
    },
    onTemplateChange(templateId) {
      this.form.guidelineId = undefined
      this.guidelines = []
      if (!templateId) return
      dpService
        .guidelines(templateId)
        .then(res => {
          this.guidelines = ((res.data || [])).filter(g => g.status === 'PUBLISHED')
        })
    },
    submitCreate() {
      if (!this.form.taskName) {
        this.$message.warning('请填写任务名称')
        return
      }
      if (!this.form.datasetId || !this.form.datasetVersionId) {
        this.$message.warning('请选择数据集与冻结版本')
        return
      }
      if (!this.form.templateId) {
        this.$message.warning('请选择标注模板')
        return
      }
      this.creating = true
      dpService
        .taskCreate(this.form)
        .then(() => {
          this.createVisible = false
          this.$message.success('任务已创建')
          this.loadTasks()
        })
        .finally(() => {
          this.creating = false
        })
    },
    publish(record) {
      dpService.taskPublish(record.id).then(res => {
        this.$message.success('任务已发布，工作项 ' + ((res.data && res.data.totalItems) || 0) + ' 条')
        this.loadTasks()
      })
    },
    close(record) {
      dpService.taskClose(record.id).then(() => {
        this.$message.success('任务已关闭')
        this.loadTasks()
      })
    },
    openDetail(record) {
      this.detail = record
      this.wiStatus = undefined
      this.wiPageNum = 1
      this.workItems = []
      this.detailVisible = true
      dpService.taskDetail(record.id).then(res => {
        this.detail = res.data || record
      })
      this.loadWorkItems()
    },
    loadWorkItems() {
      if (!this.detail.id) return
      this.wiLoading = true
      dpService
        .taskWorkItems(this.detail.id, {
          status: this.wiStatus || undefined,
          pageNum: this.wiPageNum,
          pageSize: this.wiPageSize
        })
        .then(res => {
          const data = res.data || {}
          this.workItems = data.items || []
          this.wiTotal = data.total || 0
        })
        .finally(() => {
          this.wiLoading = false
        })
    },
    onWiTableChange(pagination) {
      this.wiPageNum = pagination.current
      this.wiPageSize = pagination.pageSize
      this.loadWorkItems()
    },
    taskStatusTone(status) {
      const tones = { DRAFT: 'is-warning', PUBLISHED: 'is-info', IN_PROGRESS: 'is-success', COMPLETED: 'is-success', CLOSED: 'is-neutral' }
      return tones[status] || 'is-neutral'
    },
    wiTone(status) {
      const tones = {
        PENDING: 'is-neutral',
        CLAIMED: 'is-info',
        IN_PROGRESS: 'is-info',
        SUBMITTED: 'is-warning',
        QC_PASSED: 'is-success',
        QC_REJECTED: 'is-danger',
        ACCEPTED: 'is-success'
      }
      return tones[status] || 'is-neutral'
    },
    statusText(code) {
      return TASK_STATUS[code] ? TASK_STATUS[code].text : (code || '-')
    },
    typeName(code) {
      const hit = DATA_TYPES.find(t => t.code === code)
      return hit ? hit.name : code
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
  margin-bottom: 12px;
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
  font-size: 20px;
  color: #0b6b5d;
}
.dp-detail-stats span {
  font-size: 11px;
  color: #5c6875;
}
.dp-counters {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}
.dp-counters > div {
  flex: 1;
  padding: 10px 12px;
  background: #f7fafc;
  border: 1px solid #dce3e9;
  border-radius: 10px;
  text-align: center;
}
.dp-counters b {
  display: block;
  font-size: 18px;
  color: #17212b;
}
.dp-counters span {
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
.dp-section-actions {
  display: flex;
  gap: 8px;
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
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
.dp-auto-input[disabled] {
  background: #f4f8f7;
  border-color: #dfe9e7;
  color: #33424f;
  -webkit-text-fill-color: #33424f;
  cursor: not-allowed;
  opacity: 1;
}
</style>
