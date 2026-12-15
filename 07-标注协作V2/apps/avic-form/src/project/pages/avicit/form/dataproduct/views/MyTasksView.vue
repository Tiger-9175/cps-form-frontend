<template>
  <div class="dp-page">
    <div class="dp-page-head">
      <div>
        <h2>我的任务</h2>
        <p>领取工作项、在可视化标注工作台完成标注并提交；被驳回的工作项会回到这里。</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="reload" @click="reload">刷新</a-button>
      </div>
    </div>

    <a-card :bordered="false" class="dp-card">
      <a-tabs v-model="tab" @change="reload">
        <a-tab-pane key="pool" tab="待领取">
          <div class="dp-type-bar">
            <button
              type="button"
              class="dp-type-tab"
              :class="{ active: !poolTypeFilter }"
              @click="selectPoolType(undefined)"
            >
              <a-icon type="appstore" />
              <span>全部题型</span>
              <span class="dp-type-count">{{ totalPoolTypeCount }}</span>
            </button>
            <button
              v-for="t in poolTypeSummaries"
              :key="t.taskType"
              type="button"
              class="dp-type-tab"
              :class="{ active: poolTypeFilter === t.taskType }"
              @click="selectPoolType(t.taskType)"
            >
              <a-icon :type="metaOf(t.taskType).icon" :style="{ color: metaOf(t.taskType).color }" />
              <span>{{ metaOf(t.taskType).name }}</span>
              <span class="dp-type-count">{{ t.cnt }}</span>
            </button>
            <span v-if="!poolTypeSummaries.length && !loading" class="dp-type-empty">暂无可领取工作项</span>
          </div>

          <div class="dp-filters">
            <a-input
              v-model="keyword"
              placeholder="搜索任务或样本键"
              allow-clear
              style="width: 240px"
              @pressEnter="reload"
            />
            <a-button type="primary" @click="reload">查询</a-button>
            <span v-if="poolTypeFilter" class="dp-type-selected">
              当前分类：{{ metaOf(poolTypeFilter).name }}
              <a @click="selectPoolType(undefined)">查看全部</a>
            </span>
          </div>
          <a-table
            :columns="poolColumns"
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
            <template slot="actions" slot-scope="text, record">
              <a class="dp-claim-link" @click="claim(record)">领取</a>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="mine" tab="我的工作项">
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
            <span v-if="!typeSummaries.length && !loading" class="dp-type-empty">暂无分配给我的工作项</span>
          </div>

          <div class="dp-filters">
            <a-select v-model="status" placeholder="状态" allow-clear style="width: 140px" @change="reload">
              <a-select-option v-for="(v, k) in statusMap" :key="k" :value="k">{{ v }}</a-select-option>
            </a-select>
            <a-button type="primary" @click="reload">查询</a-button>
            <span v-if="taskTypeFilter" class="dp-type-selected">
              当前分类：{{ metaOf(taskTypeFilter).name }}
              <a @click="selectType(undefined)">查看全部</a>
            </span>
          </div>
          <a-table
            :columns="mineColumns"
            :data-source="rows"
            :loading="loading"
            :pagination="pagination"
            row-key="id"
            size="middle"
            @change="onTableChange"
          >
            <template slot="task" slot-scope="text, record">
              <div>{{ record.taskName }}</div>
              <div class="dp-mono dp-muted">
                {{ record.taskCode }} · {{ dataTypeName(record.dataType) }}
              </div>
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
              <span class="dp-status" :class="statusTone(text)">{{ statusMap[text] || text }}</span>
            </template>
            <template slot="actions" slot-scope="text, record">
              <a v-if="canEdit(record.status)" @click="openWork(record)">标注</a>
              <a v-else @click="openWork(record)">查看</a>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <workbench-modal ref="workbench" @saved="onWorkSaved" @submitted="onWorkSubmitted" />
  </div>
</template>

<script>
import dpService from '../data/dpService'
import WorkbenchModal from '../components/WorkbenchModal.vue'
import { taskTypeMeta, dataTypeText } from '../utils/dpTaskTypes'

const STATUS = {
  PENDING: '待领取',
  CLAIMED: '已领取',
  IN_PROGRESS: '标注中',
  SUBMITTED: '待质检',
  QC_PASSED: '质检通过',
  QC_REJECTED: '已驳回',
  ACCEPTED: '已验收'
}

export default {
  name: 'DpMyTasksView',
  components: { WorkbenchModal },
  data() {
    return {
      tab: 'pool',
      statusMap: STATUS,
      keyword: '',
      status: undefined,
      taskTypeFilter: undefined,
      typeSummaries: [],
      poolTypeFilter: undefined,
      poolTypeSummaries: [],
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      loading: false,
      poolColumns: [
        { title: '任务', scopedSlots: { customRender: 'task' }, width: 220 },
        { title: '题型', dataIndex: 'taskType', width: 120, scopedSlots: { customRender: 'taskType' } },
        { title: '序号', dataIndex: 'itemNo', width: 70 },
        { title: '样本', scopedSlots: { customRender: 'sample' } },
        { title: '操作', width: 90, scopedSlots: { customRender: 'actions' } }
      ],
      mineColumns: [
        { title: '任务', scopedSlots: { customRender: 'task' }, width: 220 },
        { title: '题型', dataIndex: 'taskType', width: 120, scopedSlots: { customRender: 'taskType' } },
        { title: '序号', dataIndex: 'itemNo', width: 70 },
        { title: '样本', scopedSlots: { customRender: 'sample' } },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '提交次数', dataIndex: 'submitCount', width: 90 },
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
    },
    totalPoolTypeCount() {
      return this.poolTypeSummaries.reduce((sum, item) => sum + Number(item.cnt || 0), 0)
    }
  },
  mounted() {
    this.reload()
  },
  methods: {
    reload() {
      this.pageNum = 1
      this.load()
      if (this.tab === 'pool') {
        this.loadPoolSummary()
      } else {
        this.loadTypeSummary()
      }
    },
    load() {
      this.loading = true
      const params = { pageNum: this.pageNum, pageSize: this.pageSize }
      let request
      if (this.tab === 'pool') {
        params.keyword = this.keyword || undefined
        params.taskType = this.poolTypeFilter || undefined
        request = dpService.poolWorkItems(params)
      } else {
        params.status = this.status || undefined
        params.taskType = this.taskTypeFilter || undefined
        request = dpService.myWorkItems(params)
      }
      request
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
    loadPoolSummary() {
      dpService
        .poolWorkItemsSummary({ keyword: this.keyword || undefined })
        .then(res => {
          this.poolTypeSummaries = res.data || []
        })
        .catch(() => {
          this.poolTypeSummaries = []
        })
    },
    selectType(type) {
      this.taskTypeFilter = type || undefined
      this.pageNum = 1
      this.load()
    },
    selectPoolType(type) {
      this.poolTypeFilter = type || undefined
      this.pageNum = 1
      this.load()
    },
    onTableChange(pagination) {
      this.pageNum = pagination.current
      this.pageSize = pagination.pageSize
      this.load()
    },
    claim(record) {
      dpService
        .claimWorkItem(record.id)
        .then(res => {
          const claimed = res.data || record
          this.$message.success('已领取，进入可视化标注工作台')
          this.tab = 'mine'
          this.status = undefined
          this.taskTypeFilter = undefined
          this.reload()
          this.$nextTick(() => {
            this.openWork(claimed)
          })
        })
    },
    openWork(record) {
      this.$refs.workbench.open(record)
    },
    onWorkSaved() {
      this.load()
      this.loadTypeSummary()
    },
    onWorkSubmitted() {
      this.load()
      this.loadTypeSummary()
    },
    canEdit(status) {
      return status === 'CLAIMED' || status === 'IN_PROGRESS' || status === 'QC_REJECTED'
    },
    metaOf(code) {
      return taskTypeMeta(code)
    },
    dataTypeName(code) {
      return dataTypeText(code)
    },
    statusTone(status) {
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
.dp-type-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}
.dp-type-tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 12px;
  border-radius: 999px;
  border: 1px solid #dfe8ec;
  background: #ffffff;
  color: #45525d;
  font-size: 12.5px;
  cursor: pointer;
  transition: all 0.16s ease;
}
.dp-type-tab:hover {
  border-color: #0b6b5d;
  color: #075247;
}
.dp-type-tab.active {
  border-color: #0b6b5d;
  background: #e7f2ef;
  color: #075247;
  font-weight: 600;
}
.dp-type-count {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 999px;
  background: #f1f5f7;
  color: #5c6875;
  font-size: 11px;
  line-height: 17px;
  text-align: center;
}
.dp-type-tab.active .dp-type-count {
  background: #0b6b5d;
  color: #ffffff;
}
.dp-type-empty {
  font-size: 12px;
  color: #7b8794;
}
.dp-type-selected {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 3px 10px;
  border-radius: 999px;
  background: #f4faf8;
  color: #45605b;
  font-size: 12px;
}
.dp-type-pill {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
.dp-claim-link {
  font-weight: 600;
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
  max-width: 340px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
</style>
