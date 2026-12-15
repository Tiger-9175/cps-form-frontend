<template>
  <div class="dp-page">
    <div class="dp-page-head">
      <div>
        <h2>质检中心</h2>
        <p>待质检：通过/驳回提交结果；待验收：对质检通过的工作项做最终验收。</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="reload" @click="load">刷新</a-button>
      </div>
    </div>

    <a-card :bordered="false" class="dp-card">
      <div class="dp-type-bar">
        <button
          type="button"
          class="dp-type-tab"
          :class="{ active: !taskTypeFilter }"
          @click="selectType(undefined)"
        >
          <a-icon type="appstore" />
          <span>全部题型</span>
          <span class="dp-type-count">{{ totalTypeCount }}</span>
        </button>
        <button
          v-for="t in typeSummaries"
          :key="t.taskType"
          type="button"
          class="dp-type-tab"
          :class="{ active: taskTypeFilter === t.taskType }"
          @click="selectType(t.taskType)"
        >
          <a-icon :type="metaOf(t.taskType).icon" :style="{ color: metaOf(t.taskType).color }" />
          <span>{{ metaOf(t.taskType).name }}</span>
          <span class="dp-type-count">{{ t.cnt }}</span>
        </button>
        <span v-if="!typeSummaries.length && !loading" class="dp-type-empty">暂无待处理工作项</span>
      </div>

      <div class="dp-filters">
        <a-select v-model="taskId" placeholder="按任务筛选" allow-clear show-search style="width: 260px" @change="reload">
          <a-select-option v-for="task in tasks" :key="task.id" :value="task.id">
            {{ task.taskName }}
          </a-select-option>
        </a-select>
        <a-button type="primary" @click="reload">查询</a-button>
        <span v-if="taskTypeFilter" class="dp-type-selected">
          当前分类：{{ metaOf(taskTypeFilter).name }}
          <a @click="selectType(undefined)">查看全部</a>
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
        <template slot="task" slot-scope="text, record">
          <div>{{ record.taskName }}</div>
          <div class="dp-mono dp-muted">{{ record.taskCode }}</div>
        </template>
        <template slot="taskType" slot-scope="text">
          <span
            class="dp-type-pill"
            :style="{ color: metaOf(text).color, background: metaOf(text).bg }"
          >
            <a-icon :type="metaOf(text).icon" /> {{ metaOf(text).name }}
          </span>
        </template>
        <template slot="sample" slot-scope="text, record">
          <span v-if="record.fileName" class="dp-mono">{{ record.fileName }}</span>
          <span v-else class="dp-content-cell">{{ record.content || '-' }}</span>
        </template>
        <template slot="status" slot-scope="text">
          <span class="dp-status" :class="text === 'QC_PASSED' ? 'is-success' : 'is-warning'">
            {{ text === 'QC_PASSED' ? '待验收' : '待质检' }}
          </span>
        </template>
        <template slot="actions" slot-scope="text, record">
          <a v-if="record.status === 'SUBMITTED'" @click="openReview(record)">质检</a>
          <a-popconfirm v-else title="确认验收通过该工作项？" @confirm="accept(record)">
            <a>验收</a>
          </a-popconfirm>
          <a-divider type="vertical" />
          <a @click="openArbitrate(record)">仲裁</a>
        </template>
      </a-table>
    </a-card>

    <a-modal
      wrap-class-name="dp-ui"
      v-model="reviewVisible"
      title="工作项质检"
      :confirm-loading="reviewing"
      ok-text="提交质检"
      @ok="submitReview"
    >
      <div v-if="current.id" class="dp-review-target">
        <div class="dp-mono">{{ current.taskName }} · 第 {{ current.itemNo }} 条</div>
        <div class="dp-sample">{{ current.fileName || current.content || '-' }}</div>
      </div>
      <a-form layout="vertical">
        <a-form-item label="质检结果" required>
          <a-radio-group v-model="reviewForm.result">
            <a-radio-button value="PASS">通过</a-radio-button>
            <a-radio-button value="REJECT">驳回</a-radio-button>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="质量分">
          <a-input-number v-model="reviewForm.score" :min="0" :max="100" style="width: 100%" />
        </a-form-item>
        <a-form-item label="问题类型">
          <a-select v-model="reviewForm.issueType" allow-clear placeholder="如：漏标 / 错标 / 边界不准">
            <a-select-option value="MISS">漏标</a-select-option>
            <a-select-option value="WRONG">错标</a-select-option>
            <a-select-option value="BOUNDARY">边界不准</a-select-option>
            <a-select-option value="FORMAT">格式错误</a-select-option>
            <a-select-option value="OTHER">其他</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item :label="reviewForm.result === 'REJECT' ? '驳回原因（必填）' : '质检备注'">
          <a-textarea v-model="reviewForm.remark" :rows="3" placeholder="驳回时必须说明具体问题" />
        </a-form-item>
      </a-form>
    </a-modal>

    <a-modal v-model="arbVisible" title="双检仲裁" wrap-class-name="dp-ui" :footer="null" width="820px">
      <p class="dp-hint">对照同一样本各槽提交，采纳其一后其余槽自动驳回。</p>
      <a-table
        :columns="arbColumns"
        :data-source="peers"
        :loading="arbLoading"
        row-key="workItemId"
        size="small"
        :pagination="false"
      >
        <template slot="result" slot-scope="text">
          <span class="dp-mono dp-content-cell">{{ text || '-' }}</span>
        </template>
        <template slot="arb" slot-scope="text, record">
          <a-popconfirm title="采纳该提交？其余槽将驳回。" @confirm="doArbitrate(record)">
            <a>采纳</a>
          </a-popconfirm>
        </template>
      </a-table>
    </a-modal>
  </div>
</template>

<script>
import dpService from '../data/dpService'
import { taskTypeMeta } from '../utils/dpTaskTypes'

export default {
  name: 'DpQcView',
  data() {
    return {
      tasks: [],
      taskId: undefined,
      taskTypeFilter: undefined,
      typeSummaries: [],
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      loading: false,
      columns: [
        { title: '任务', scopedSlots: { customRender: 'task' }, width: 200 },
        { title: '题型', dataIndex: 'taskType', width: 120, scopedSlots: { customRender: 'taskType' } },
        { title: '序号', dataIndex: 'itemNo', width: 70 },
        { title: '槽位', dataIndex: 'annotatorSlot', width: 70 },
        { title: '样本', scopedSlots: { customRender: 'sample' } },
        { title: '标注人', dataIndex: 'assigneeName', width: 100 },
        { title: '提交时间', dataIndex: 'submitTime', width: 170 },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '操作', width: 150, scopedSlots: { customRender: 'actions' } }
      ],
      reviewVisible: false,
      reviewing: false,
      current: {},
      currentArb: {},
      reviewForm: { result: 'PASS', score: 100, issueType: undefined, remark: '' },
      arbVisible: false,
      arbLoading: false,
      arbitrating: false,
      peers: [],
      arbColumns: [
        { title: '槽位', dataIndex: 'annotatorSlot', width: 70 },
        { title: '标注人', dataIndex: 'assigneeName', width: 110 },
        { title: '结果', dataIndex: 'resultJson', scopedSlots: { customRender: 'result' } },
        { title: '操作', width: 90, scopedSlots: { customRender: 'arb' } }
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
        showTotal: total => `共 ${total} 条待处理`
      }
    },
    totalTypeCount() {
      return this.typeSummaries.reduce((sum, item) => sum + Number(item.cnt || 0), 0)
    }
  },
  mounted() {
    this.load()
    this.loadTasks()
  },
  methods: {
    load() {
      this.loading = true
      this.loadTypeSummary()
      dpService
        .qcPending({
          taskId: this.taskId || undefined,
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
    loadTypeSummary() {
      dpService
        .qcPendingSummary({ taskId: this.taskId || undefined })
        .then(res => {
          this.typeSummaries = res.data || []
        })
        .catch(() => {
          this.typeSummaries = []
        })
    },
    selectType(type) {
      this.taskTypeFilter = type || undefined
      this.pageNum = 1
      this.load()
    },
    metaOf(code) {
      return taskTypeMeta(code)
    },
    reload() {
      this.pageNum = 1
      this.load()
    },
    loadTasks() {
      dpService.taskPage({ pageNum: 1, pageSize: 100 }).then(res => {
        this.tasks = (res.data && res.data.items) || []
      })
    },
    onTableChange(pagination) {
      this.pageNum = pagination.current
      this.pageSize = pagination.pageSize
      this.load()
    },
    openReview(record) {
      this.current = record
      this.reviewForm = { result: 'PASS', score: 100, issueType: undefined, remark: '' }
      this.reviewVisible = true
    },
    submitReview() {
      if (this.reviewForm.result === 'REJECT' && !this.reviewForm.remark) {
        this.$message.warning('驳回必须填写原因')
        return
      }
      this.reviewing = true
      dpService
        .qcReview(this.current.id, this.reviewForm)
        .then(() => {
          this.reviewVisible = false
          this.$message.success('质检已提交')
          this.load()
        })
        .finally(() => {
          this.reviewing = false
        })
    },
    accept(record) {
      dpService.qcAccept(record.id).then(() => {
        this.$message.success('已验收')
        this.load()
      })
    },
    openArbitrate(record) {
      this.currentArb = record
      this.peers = []
      this.arbVisible = true
      this.arbLoading = true
      dpService
        .workItemPeers(record.id)
        .then(res => {
          this.peers = res.data || []
        })
        .finally(() => {
          this.arbLoading = false
        })
    },
    doArbitrate(peer) {
      if (!peer.submissionId) {
        this.$message.warning('该槽位没有提交记录')
        return
      }
      this.arbitrating = true
      dpService
        .arbitrate(this.currentArb.id, {
          submissionId: peer.submissionId,
          remark: '仲裁采纳槽位 ' + peer.annotatorSlot
        })
        .then(() => {
          this.arbVisible = false
          this.$message.success('仲裁完成')
          this.load()
        })
        .finally(() => {
          this.arbitrating = false
        })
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
.dp-review-target {
  padding: 10px 12px;
  margin-bottom: 16px;
  background: #f7fafc;
  border: 1px solid #dce3e9;
  border-radius: 10px;
}
.dp-sample {
  margin-top: 6px;
  font-size: 13px;
  color: #17212b;
  word-break: break-all;
}
.dp-muted {
  color: #5c6875;
}
.dp-hint {
  margin: 0 0 12px;
  font-size: 12px;
  color: #5c6875;
}
.dp-mono {
  font-family: "JetBrains Mono", Consolas, monospace;
  font-size: 12px;
}
.dp-content-cell {
  display: inline-block;
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
</style>
