<template>
  <div class="an-page">
    <PageHead title="任务管理" subtitle="三步发布任务：选模板 → 选数据集 → 定价与配额">
      <template #extra>
        <a-button icon="team" @click="openWorkload">工作负载</a-button>
        <a-button type="primary" icon="plus" @click="openCreate">新建任务</a-button>
      </template>
    </PageHead>

    <div class="an-toolbar">
      <div class="an-toolbar-left">
        <a-input-search v-model="filters.keyword" placeholder="任务名称 / 编号" style="width: 220px" @search="reload" />
        <a-select v-model="filters.status" style="width: 140px" allow-clear placeholder="任务状态" @change="reload">
          <a-select-option v-for="(v, k) in taskStatusMap" :key="k" :value="k">{{ v.name }}</a-select-option>
        </a-select>
      </div>
      <div class="an-toolbar-right">
        <a-button icon="reload" @click="load">刷新</a-button>
      </div>
    </div>

    <div class="an-card tk-table">
      <a-table :columns="columns" :data-source="rows" :loading="loading" :pagination="false" row-key="id" size="middle">
        <div slot="name" slot-scope="text, record">
          <div class="tk-name">{{ record.taskName }}</div>
          <div class="tk-sub">
            <span class="an-mono">{{ record.taskCode }}</span>
            <span class="tk-dot">·</span>
            <span>{{ taskTypeName(record.taskType) }}</span>
          </div>
        </div>
        <div slot="status" slot-scope="text, record">
          <StatusTag type="task" :code="text" />
          <div v-if="record.deadline" class="tk-deadline">截止 {{ fmtDay(record.deadline) }}</div>
        </div>
        <div slot="progress" slot-scope="text, record">
          <div class="tk-progress">
            <a-progress
              :percent="pct(record.claimedItems, record.totalItems)"
              :show-info="false"
              :stroke-width="5"
              stroke-color="#2563eb"
            />
            <div class="tk-progress-text an-num">
              {{ record.claimedItems }}/{{ record.totalItems }} 领取 · {{ record.doneItems }} 提交 · {{ record.passedItems }} 通过
            </div>
          </div>
        </div>
        <div slot="price" slot-scope="text, record">
          <div class="tk-price">¥{{ fmtMoney(record.pricePerItem) }}</div>
          <div class="tk-point">{{ fmtPoints(record.pointPerItem) }} 积分</div>
        </div>
        <div slot="action" slot-scope="text, record">
          <a @click="openItems(record)">任务包</a>
          <a-divider type="vertical" />
          <a v-if="record.status === 'DRAFT'" @click="publish(record)">发布</a>
          <a v-else-if="canAccept(record)" @click="accept(record)">验收</a>
          <a v-else @click="openItems(record)">查看</a>
          <template v-if="['PUBLISHED', 'IN_PROGRESS', 'QC'].indexOf(record.status) !== -1">
            <a-divider type="vertical" />
            <a-popconfirm
              title="关闭后任务包不再可领取，确认关闭？"
              ok-text="关闭"
              cancel-text="取消"
              @confirm="close(record)"
            >
              <a class="tk-danger">关闭</a>
            </a-popconfirm>
          </template>
        </div>
      </a-table>
      <div class="tk-pager">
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

    <!-- 新建任务 -->
    <a-modal
      v-model="createVisible"
      title="新建标注任务"
      width="720px"
      :confirm-loading="creating"
      ok-text="创建草稿"
      @ok="create"
    >
      <div class="tk-steps">
        <div class="tk-step"><span>1</span> 选模板</div>
        <div class="tk-step"><span>2</span> 选数据集</div>
        <div class="tk-step"><span>3</span> 定价与配额</div>
      </div>
      <a-form layout="vertical">
        <a-form-item label="任务名称" required>
          <a-input v-model="form.taskName" placeholder="如：城市道路目标框选（二期）" />
        </a-form-item>
        <div class="tk-grid2">
          <a-form-item label="标注模板" required>
            <a-select v-model="form.templateId" placeholder="仅显示已发布模板" @change="onTemplateChange">
              <a-select-option v-for="t in templates" :key="t.id" :value="t.id">
                {{ t.templateName }}（{{ t.dataType }} / {{ t.labelCount }} 标签）
              </a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item label="数据集" required>
            <a-select v-model="form.datasetId" placeholder="与模板数据类型一致">
              <a-select-option v-for="d in datasetOptions" :key="d.id" :value="d.id">
                {{ d.datasetName }}（{{ d.itemTotal }} 条）
              </a-select-option>
            </a-select>
          </a-form-item>
        </div>
        <div v-if="selectedTemplate" class="tk-hint">
          模板题型：<b>{{ taskTypeName(selectedTemplate.taskType) }}</b>
          · 数据类型：<b>{{ typeOf(selectedTemplate.dataType).name }}</b>
          · 发布后将按数据集<b>全部样本</b>生成任务包
        </div>
        <div class="tk-grid3">
          <a-form-item label="难度">
            <a-select v-model="form.difficulty">
              <a-select-option value="EASY">简单</a-select-option>
              <a-select-option value="NORMAL">普通</a-select-option>
              <a-select-option value="HARD">困难</a-select-option>
            </a-select>
          </a-form-item>
          <a-form-item label="单价（元/包）">
            <a-input-number v-model="form.pricePerItem" :min="0" :step="0.1" style="width: 100%" />
          </a-form-item>
          <a-form-item label="积分（分/包）">
            <a-input-number v-model="form.pointPerItem" :min="0" :step="1" style="width: 100%" />
          </a-form-item>
        </div>
        <div class="tk-grid2">
          <a-form-item label="每人领取上限（0=不限）">
            <a-input-number v-model="form.quotaPerUser" :min="0" :step="1" style="width: 100%" />
          </a-form-item>
          <a-form-item label="截止时间">
            <a-date-picker
              v-model="form.deadline"
              show-time
              format="YYYY-MM-DD HH:mm"
              style="width: 100%"
              placeholder="选择截止时间"
            />
          </a-form-item>
        </div>
        <a-form-item label="任务说明">
          <a-textarea v-model="form.description" :rows="2" placeholder="介绍任务背景与用途" />
        </a-form-item>
        <a-form-item label="标注要求">
          <a-textarea v-model="form.requirement" :rows="3" placeholder="逐条写明标注规范，会展示在标注工作台" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 任务包抽屉 -->
    <a-drawer
      :visible="itemDrawer"
      :width="820"
      :title="currentTask ? `任务包 · ${currentTask.taskName}` : '任务包'"
      :body-style="{ padding: '16px 20px' }"
      @close="itemDrawer = false"
    >
      <div class="tk-item-toolbar">
        <a-radio-group v-model="itemStatus" size="small" button-style="solid" @change="loadItems">
          <a-radio-button value="">全部</a-radio-button>
          <a-radio-button value="PENDING">待领取</a-radio-button>
          <a-radio-button value="SUBMITTED">待质检</a-radio-button>
          <a-radio-button value="QC_PASSED">质检通过</a-radio-button>
          <a-radio-button value="QC_REJECTED">已驳回</a-radio-button>
          <a-radio-button value="ACCEPTED">已验收</a-radio-button>
        </a-radio-group>
        <a-button
          v-if="currentTask && canAccept(currentTask)"
          type="primary"
          size="small"
          icon="check"
          @click="accept(currentTask)"
        >一键验收</a-button>
      </div>
      <a-table
        :columns="itemColumns"
        :data-source="items"
        :loading="itemLoading"
        :pagination="false"
        row-key="id"
        size="small"
      >
        <div slot="status" slot-scope="text">
          <StatusTag type="item" :code="text" />
        </div>
        <div slot="assignee" slot-scope="text, record">
          <span v-if="record.assigneeName">{{ record.assigneeName }}</span>
          <span v-else class="an-muted">未领取</span>
        </div>
        <div slot="qcRemark" slot-scope="text, record">
          <span v-if="record.status === 'QC_REJECTED'" class="tk-danger">{{ shortText(text, 20) }}</span>
          <span v-else class="an-muted">{{ text ? shortText(text, 20) : '-' }}</span>
        </div>
      </a-table>
      <div class="tk-pager">
        <a-pagination
          :current="itemPageNum"
          :page-size="itemPageSize"
          :total="itemTotal"
          show-less-items
          size="small"
          @change="onItemPage"
        />
      </div>
    </a-drawer>

    <!-- 工作负载总览 -->
    <a-drawer
      :visible="workloadVisible"
      :width="820"
      title="标注员工作负载"
      :body-style="{ padding: '18px 22px 24px' }"
      @close="workloadVisible = false"
    >
      <div class="tk-wl-summary">
        <div class="tk-wl-stat">
          <span>待标注</span><b>{{ workloadSummary.claimed }}</b>
        </div>
        <div class="tk-wl-stat">
          <span>待质检</span><b>{{ workloadSummary.submitted }}</b>
        </div>
        <div class="tk-wl-stat">
          <span>已通过</span><b>{{ workloadSummary.approved }}</b>
        </div>
        <div class="tk-wl-stat">
          <span>驳回</span><b>{{ workloadSummary.rejected }}</b>
        </div>
        <div class="tk-wl-stat tk-wl-total">
          <span>合计</span><b>{{ workloadSummary.total }}</b>
        </div>
      </div>

      <div class="tk-wl-toolbar">
        <a-select
          v-model="workloadFilter.assigneeId"
          allow-clear
          placeholder="按标注员筛选"
          style="width: 220px"
          @change="loadWorkload"
        >
          <a-select-option v-for="u in workloadUsers" :key="u.assigneeId" :value="u.assigneeId">
            {{ u.assigneeName || u.assigneeId }}（{{ u.assigneeId }}）
          </a-select-option>
        </a-select>
        <a-button icon="reload" @click="loadWorkload">刷新</a-button>
      </div>

      <a-table
        :columns="workloadColumns"
        :data-source="workloads"
        :loading="workloadLoading"
        :pagination="false"
        row-key="assigneeId"
        size="middle"
      >
        <div slot="assigneeName" slot-scope="text, record">
          <div>{{ record.assigneeName || record.assigneeId }}</div>
          <div class="tk-wl-id an-muted">{{ record.assigneeId }}</div>
        </div>
      </a-table>
    </a-drawer>
  </div>
</template>

<script>
import PageHead from '../components/PageHead.vue'
import StatusTag from '../components/StatusTag.vue'
import annotationService from '../data/annotationService'
import { TASK_STATUS, typeMeta, taskTypeName } from '../utils/constants'
import { fmtDay, fmtMoney, fmtPoints, pct, shortText } from '../utils/format'
import moment from 'moment'

function blankForm() {
  return {
    taskName: '',
    templateId: undefined,
    datasetId: undefined,
    difficulty: 'NORMAL',
    pricePerItem: 0.5,
    pointPerItem: 5,
    quotaPerUser: 0,
    deadline: null,
    description: '',
    requirement: ''
  }
}

export default {
  name: 'TaskManageView',
  components: { PageHead, StatusTag },
  data() {
    return {
      loading: false,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      filters: { keyword: '', status: undefined },
      taskStatusMap: TASK_STATUS,
      columns: [
        { title: '任务', key: 'name', scopedSlots: { customRender: 'name' }, width: '26%' },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 140 },
        { title: '进度', key: 'progress', scopedSlots: { customRender: 'progress' } },
        { title: '计价', key: 'price', scopedSlots: { customRender: 'price' }, width: 110 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 190 }
      ],

      createVisible: false,
      creating: false,
      form: blankForm(),
      templates: [],
      datasets: [],
      selectedTemplate: null,

      itemDrawer: false,
      currentTask: null,
      items: [],
      itemTotal: 0,
      itemPageNum: 1,
      itemPageSize: 10,
      itemStatus: '',
      itemLoading: false,
      itemColumns: [
        { title: '序号', dataIndex: 'itemNo', width: 70 },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 100 },
        { title: '领取人', key: 'assignee', scopedSlots: { customRender: 'assignee' }, width: 100 },
        { title: '提交时间', dataIndex: 'submitTime', width: 150, customRender: v => (v ? String(v).slice(0, 16) : '-') },
        { title: '质检意见', dataIndex: 'qcRemark', scopedSlots: { customRender: 'qcRemark' } }
      ],

      workloadVisible: false,
      workloadLoading: false,
      workloads: [],
      workloadUsers: [],
      workloadFilter: { assigneeId: undefined },
      workloadColumns: [
        { title: '标注员', key: 'assignee', scopedSlots: { customRender: 'assigneeName' } },
        { title: '待标注', dataIndex: 'claimed', width: 90 },
        { title: '待质检', dataIndex: 'submitted', width: 90 },
        { title: '已通过', dataIndex: 'approved', width: 90 },
        { title: '驳回', dataIndex: 'rejected', width: 80 },
        { title: '合计', dataIndex: 'total', width: 80 }
      ]
    }
  },
  computed: {
    datasetOptions() {
      if (!this.selectedTemplate) return this.datasets
      return this.datasets.filter(d => d.dataType === this.selectedTemplate.dataType)
    },
    workloadSummary() {
      return this.workloads.reduce(
        (acc, row) => {
          acc.claimed += row.claimed || 0
          acc.submitted += row.submitted || 0
          acc.approved += row.approved || 0
          acc.rejected += row.rejected || 0
          acc.total += row.total || 0
          return acc
        },
        { claimed: 0, submitted: 0, approved: 0, rejected: 0, total: 0 }
      )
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
    fmtDay,
    fmtMoney,
    fmtPoints,
    pct,
    shortText,
    canAccept(task) {
      return ['IN_PROGRESS', 'QC', 'PUBLISHED'].indexOf(task.status) !== -1 && task.passedItems > 0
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
        .taskPage({
          keyword: this.filters.keyword,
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
      this.selectedTemplate = null
      this.createVisible = true
      Promise.all([
        annotationService.templateList({ onlyPublished: true }),
        annotationService.datasetList()
      ]).then(([tpl, ds]) => {
        this.templates = tpl.data || []
        this.datasets = ds.data || []
      })
    },
    onTemplateChange(id) {
      this.selectedTemplate = this.templates.find(t => t.id === id) || null
      const valid = this.datasetOptions
      if (!valid.some(d => d.id === this.form.datasetId)) {
        this.form.datasetId = valid.length ? valid[0].id : undefined
      }
    },
    create() {
      if (!this.form.taskName || !this.form.taskName.trim()) {
        this.$message.warning('请填写任务名称')
        return
      }
      if (!this.form.templateId || !this.form.datasetId) {
        this.$message.warning('请选择模板与数据集')
        return
      }
      const payload = {
        taskName: this.form.taskName,
        templateId: this.form.templateId,
        datasetId: this.form.datasetId,
        difficulty: this.form.difficulty,
        pricePerItem: this.form.pricePerItem,
        pointPerItem: this.form.pointPerItem,
        quotaPerUser: this.form.quotaPerUser,
        claimMode: 'CLAIM',
        startTime: moment().format('YYYY-MM-DD HH:mm:ss'),
        deadline: this.form.deadline
          ? moment(this.form.deadline).format('YYYY-MM-DD HH:mm:ss')
          : moment().add(14, 'days').format('YYYY-MM-DD HH:mm:ss'),
        description: this.form.description,
        requirement: this.form.requirement
      }
      this.creating = true
      annotationService
        .taskCreate(payload)
        .then(() => {
          this.$message.success('任务草稿已创建，可在列表中发布')
          this.createVisible = false
          this.load()
        })
        .finally(() => {
          this.creating = false
        })
    },
    publish(record) {
      annotationService.taskPublish(record.id).then(() => {
        this.$message.success('任务已发布')
        this.load()
      })
    },
    close(record) {
      annotationService.taskClose(record.id).then(() => {
        this.$message.success('任务已关闭')
        this.load()
      })
    },
    accept(record) {
      this.$confirm({
        title: '验收任务',
        content: `将把「${record.taskName}」中所有质检通过的任务包置为已验收，并立即发放积分。确认继续？`,
        okText: '确认验收',
        cancelText: '取消',
        onOk: () =>
          annotationService.taskAccept(record.id).then(res => {
            this.$message.success(`验收 ${res.data.accepted} 个任务包，发放积分 ${res.data.points}`)
            this.load()
            if (this.itemDrawer && this.currentTask && this.currentTask.id === record.id) {
              this.loadItems()
            }
          })
      })
    },
    openWorkload() {
      this.workloadVisible = true
      this.workloadFilter.assigneeId = undefined
      this.loadWorkload()
    },
    loadWorkload() {
      this.workloadLoading = true
      annotationService
        .taskWorkload({ assigneeId: this.workloadFilter.assigneeId })
        .then(res => {
          this.workloads = res.data || []
          if (!this.workloadFilter.assigneeId) {
            this.workloadUsers = res.data || []
          }
        })
        .finally(() => {
          this.workloadLoading = false
        })
    },
    openItems(record) {
      this.currentTask = record
      this.itemStatus = ''
      this.itemPageNum = 1
      this.itemDrawer = true
      this.loadItems()
    },
    loadItems() {
      if (!this.currentTask) return
      this.itemLoading = true
      annotationService
        .taskItems(this.currentTask.id, {
          status: this.itemStatus,
          pageNum: this.itemPageNum,
          pageSize: this.itemPageSize
        })
        .then(res => {
          this.items = (res.data && res.data.items) || []
          this.itemTotal = (res.data && res.data.total) || 0
        })
        .finally(() => {
          this.itemLoading = false
        })
    },
    onItemPage(page) {
      this.itemPageNum = page
      this.loadItems()
    }
  }
}
</script>

<style scoped>
.tk-table {
  padding: 4px 4px 0;
}
.tk-name {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--an-ink);
}
.tk-sub {
  margin-top: 2px;
  font-size: 11.5px;
  color: #94a3b8;
}
.tk-dot {
  margin: 0 4px;
}
.tk-deadline {
  margin-top: 3px;
  font-size: 11px;
  color: #94a3b8;
}
.tk-progress-text {
  margin-top: 2px;
  font-size: 11px;
  color: #94a3b8;
}
.tk-price {
  font-size: 13px;
  color: #dc2626;
  font-weight: 600;
}
.tk-point {
  font-size: 11px;
  color: #94a3b8;
}
.tk-danger {
  color: #dc2626;
}
.tk-pager {
  display: flex;
  justify-content: flex-end;
  padding: 14px 8px;
}
.tk-steps {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
}
.tk-step {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--an-muted);
  background: #f8fafc;
  border-radius: 14px;
  padding: 3px 12px;
}
.tk-step span {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--an-primary);
  color: #fff;
  font-size: 10px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.tk-grid2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0 16px;
}
.tk-grid3 {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 0 16px;
}
.tk-hint {
  margin: -4px 0 14px;
  padding: 8px 12px;
  border-radius: 6px;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 12px;
  line-height: 1.7;
}
.tk-item-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.tk-wl-summary {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 16px;
}
.tk-wl-stat {
  padding: 10px 12px;
  background: #f8fafc;
  border: 1px solid var(--an-line-soft);
  border-radius: 8px;
}
.tk-wl-stat span {
  display: block;
  font-size: 12px;
  color: var(--an-muted);
}
.tk-wl-stat b {
  display: block;
  margin-top: 2px;
  font-size: 20px;
  color: var(--an-ink);
}
.tk-wl-total b {
  color: var(--an-primary);
}
.tk-wl-toolbar {
  display: flex;
  gap: 10px;
  margin-bottom: 12px;
}
.tk-wl-id {
  margin-top: 2px;
  font-size: 11px;
}
</style>
