<template>
  <div class="dp-page">
    <div class="dp-page-head">
      <div>
        <h2>标注工作台</h2>
        <p>按模板题型渲染标注器：图片框选、多边形分割、分类、文本实体、表单元数据；支持草稿与提交。</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="reload" @click="refresh">刷新</a-button>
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
        <span v-if="!typeSummaries.length && !loading" class="dp-type-empty">当前状态下暂无工作项</span>
      </div>

      <div class="dp-filters">
        <a-select v-model="status" placeholder="状态" allow-clear style="width: 140px" @change="onFilterChange">
          <a-select-option value="CLAIMED">已领取</a-select-option>
          <a-select-option value="IN_PROGRESS">标注中</a-select-option>
          <a-select-option value="QC_REJECTED">已驳回</a-select-option>
        </a-select>
        <a-button type="primary" @click="refresh">查询</a-button>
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
          <div class="dp-mono dp-muted">{{ record.taskCode }} · 槽位 {{ record.annotatorSlot }}</div>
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
          <span class="dp-status" :class="text === 'QC_REJECTED' ? 'is-danger' : text === 'IN_PROGRESS' ? 'is-info' : 'is-neutral'">
            {{ statusMap[text] || text }}
          </span>
        </template>
        <template slot="actions" slot-scope="text, record">
          <a @click="openWork(record)">{{ editableStatus(record.status) ? '标注' : '查看' }}</a>
        </template>
      </a-table>
    </a-card>

    <workbench-modal ref="workbench" @saved="refresh" @submitted="refresh" />
  </div>
</template>

<script>
import dpService from '../data/dpService'
import WorkbenchModal from '../components/WorkbenchModal.vue'
import { taskTypeMeta } from '../utils/dpTaskTypes'

const STATUS = { CLAIMED: '已领取', IN_PROGRESS: '标注中', QC_REJECTED: '已驳回' }

export default {
  name: 'DpWorkbenchView',
  components: { WorkbenchModal },
  data() {
    return {
      statusMap: STATUS,
      status: 'CLAIMED',
      taskTypeFilter: undefined,
      typeSummaries: [],
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      loading: false,
      columns: [
        { title: '任务', scopedSlots: { customRender: 'task' }, width: 230 },
        { title: '题型', dataIndex: 'taskType', width: 120, scopedSlots: { customRender: 'taskType' } },
        { title: '序号', dataIndex: 'itemNo', width: 70 },
        { title: '样本', scopedSlots: { customRender: 'sample' } },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '操作', width: 80, scopedSlots: { customRender: 'actions' } }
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
        showTotal: total => `共 ${total} 条`
      }
    },
    totalTypeCount() {
      return this.typeSummaries.reduce((sum, item) => sum + Number(item.cnt || 0), 0)
    }
  },
  mounted() {
    this.refresh()
  },
  methods: {
    refresh() {
      this.loadMine()
      this.loadTypeSummary()
    },
    loadMine() {
      this.loading = true
      dpService
        .myWorkItems({
          status: this.status || undefined,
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
        .myWorkItemsSummary({ status: this.status || undefined })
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
      this.loadMine()
    },
    onFilterChange() {
      this.pageNum = 1
      this.taskTypeFilter = undefined
      this.refresh()
    },
    onTableChange(pagination) {
      this.pageNum = pagination.current
      this.pageSize = pagination.pageSize
      this.loadMine()
    },
    openWork(record) {
      this.$refs.workbench.open(record)
    },
    editableStatus(status) {
      return status === 'CLAIMED' || status === 'IN_PROGRESS' || status === 'QC_REJECTED'
    },
    metaOf(code) {
      return taskTypeMeta(code)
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
.dp-muted {
  color: #5c6875;
  font-weight: 400;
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
