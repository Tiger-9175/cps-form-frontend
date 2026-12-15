<template>
  <div class="dp-page">
    <div class="dp-page-head">
      <div>
        <h2>我的任务</h2>
        <p>领取工作项、编辑标注结果并提交；被驳回的工作项会回到这里。</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="reload" @click="reload">刷新</a-button>
      </div>
    </div>

    <a-card :bordered="false" class="dp-card">
      <a-tabs v-model="tab" @change="reload">
        <a-tab-pane key="pool" tab="待领取">
          <div class="dp-filters">
            <a-input
              v-model="keyword"
              placeholder="搜索任务或样本键"
              allow-clear
              style="width: 240px"
              @pressEnter="reload"
            />
            <a-button type="primary" @click="reload">查询</a-button>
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
            <template slot="sample" slot-scope="text, record">
              <span v-if="record.fileName" class="dp-mono">{{ record.fileName }}</span>
              <span v-else class="dp-content-cell">{{ record.content || '-' }}</span>
            </template>
            <template slot="actions" slot-scope="text, record">
              <a @click="claim(record)">领取</a>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="mine" tab="我的工作项">
          <div class="dp-filters">
            <a-select v-model="status" placeholder="状态" allow-clear style="width: 140px" @change="reload">
              <a-select-option v-for="(v, k) in statusMap" :key="k" :value="k">{{ v }}</a-select-option>
            </a-select>
            <a-button type="primary" @click="reload">查询</a-button>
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
              <div class="dp-mono dp-muted">{{ record.taskCode }}</div>
            </template>
            <template slot="sample" slot-scope="text, record">
              <span v-if="record.fileName" class="dp-mono">{{ record.fileName }}</span>
              <span v-else class="dp-content-cell">{{ record.content || '-' }}</span>
            </template>
            <template slot="status" slot-scope="text">
              <a-tag :color="statusColor(text)">{{ statusMap[text] || text }}</a-tag>
            </template>
            <template slot="actions" slot-scope="text, record">
              <a v-if="canEdit(record.status)" @click="openWork(record)">标注</a>
              <a v-else @click="openWork(record)">查看</a>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <a-drawer :visible="workVisible" :width="760" title="标注工作台" @close="workVisible = false">
      <div v-if="current.id" class="dp-work">
        <div class="dp-work-head">
          <div>
            <div class="dp-work-title">{{ current.taskName }} · 第 {{ current.itemNo }} 条</div>
            <div class="dp-detail-meta">
              <a-tag :color="statusColor(current.status)">{{ statusMap[current.status] || current.status }}</a-tag>
              <span class="dp-mono">{{ current.itemKey }}</span>
              <span v-if="current.qcRemark" class="dp-danger">质检意见：{{ current.qcRemark }}</span>
            </div>
          </div>
          <a href="javascript:;" @click="loadHistory">提交历史</a>
        </div>

        <template v-if="editing">
          <div class="dp-section-head"><span>样本</span></div>
          <div class="dp-sample-box">
            <img
              v-if="isImage"
              :src="current.fileUrl"
              class="dp-image"
              alt="sample"
            />
            <a v-else-if="current.fileUrl" :href="current.fileUrl" target="_blank" rel="noopener">
              {{ current.fileName || current.fileUrl }}
            </a>
            <pre v-if="!isImage" class="dp-pre">{{ current.content || '（无文本内容）' }}</pre>
          </div>

          <div class="dp-section-head dp-mt">
            <span>标注结果（JSON）</span>
            <span class="dp-section-actions">
              <a-button size="small" :loading="saving" @click="saveDraft">保存草稿</a-button>
              <a-button size="small" type="primary" :loading="submitting" @click="submit">提交</a-button>
            </span>
          </div>
          <a-textarea
            v-model="resultJson"
            :rows="10"
            placeholder='{"labels":[{"key":"defect","x":10,"y":10,"w":100,"h":80}]}'
          />
          <p class="dp-hint">提交前会校验 JSON 格式；提交后进入质检队列。</p>
        </template>

        <template v-else>
          <div class="dp-section-head"><span>提交结果</span></div>
          <pre class="dp-pre">{{ current.resultJson || '（暂无提交）' }}</pre>
        </template>

        <template v-if="history.length">
          <div class="dp-section-head dp-mt"><span>提交记录</span></div>
          <a-table
            :columns="historyColumns"
            :data-source="history"
            row-key="id"
            size="small"
            :pagination="false"
          >
            <template slot="status" slot-scope="text">
              <a-tag :color="text === 'APPROVED' ? 'green' : text === 'REJECTED' ? 'red' : 'orange'">
                {{ text === 'APPROVED' ? '已通过' : text === 'REJECTED' ? '已驳回' : '待质检' }}
              </a-tag>
            </template>
          </a-table>
        </template>
      </div>
    </a-drawer>
  </div>
</template>

<script>
import dpService from '../data/dpService'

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
  data() {
    return {
      tab: 'pool',
      statusMap: STATUS,
      keyword: '',
      status: undefined,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      loading: false,
      poolColumns: [
        { title: '任务', scopedSlots: { customRender: 'task' }, width: 200 },
        { title: '序号', dataIndex: 'itemNo', width: 70 },
        { title: '样本', scopedSlots: { customRender: 'sample' } },
        { title: '操作', width: 90, scopedSlots: { customRender: 'actions' } }
      ],
      mineColumns: [
        { title: '任务', scopedSlots: { customRender: 'task' }, width: 200 },
        { title: '序号', dataIndex: 'itemNo', width: 70 },
        { title: '样本', scopedSlots: { customRender: 'sample' } },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '提交次数', dataIndex: 'submitCount', width: 90 },
        { title: '操作', width: 80, scopedSlots: { customRender: 'actions' } }
      ],
      workVisible: false,
      current: {},
      resultJson: '',
      saving: false,
      submitting: false,
      history: [],
      historyColumns: [
        { title: '版本', dataIndex: 'versionNo', width: 70 },
        { title: '状态', dataIndex: 'status', width: 110, scopedSlots: { customRender: 'status' } },
        { title: '提交人', dataIndex: 'submitBy', width: 110 },
        { title: '质检意见', dataIndex: 'qcRemark' }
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
    editing() {
      return this.canEdit(this.current.status)
    },
    isImage() {
      return this.current.dataType === 'IMAGE' && !!this.current.fileUrl
    }
  },
  mounted() {
    this.reload()
  },
  methods: {
    reload() {
      this.pageNum = 1
      this.load()
    },
    load() {
      this.loading = true
      const params = { pageNum: this.pageNum, pageSize: this.pageSize }
      let request
      if (this.tab === 'pool') {
        params.keyword = this.keyword || undefined
        request = dpService.poolWorkItems(params)
      } else {
        params.status = this.status || undefined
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
    onTableChange(pagination) {
      this.pageNum = pagination.current
      this.pageSize = pagination.pageSize
      this.load()
    },
    claim(record) {
      dpService
        .claimWorkItem(record.id)
        .then(() => {
          this.$message.success('已领取')
          this.tab = 'mine'
          this.status = undefined
          this.reload()
        })
    },
    openWork(record) {
      this.current = record
      this.resultJson = this.pretty(record.draftJson || record.resultJson || '')
      this.history = []
      this.workVisible = true
      this.loadHistory()
    },
    loadHistory() {
      if (!this.current.id) return
      dpService.workItemSubmissions(this.current.id).then(res => {
        this.history = res.data || []
      })
    },
    saveDraft() {
      this.saving = true
      dpService
        .saveDraft(this.current.id, this.resultJson)
        .then(res => {
          this.current = (res.data || this.current)
          this.$message.success('草稿已保存')
        })
        .finally(() => {
          this.saving = false
        })
    },
    submit() {
      if (!this.resultJson || !this.resultJson.trim()) {
        this.$message.warning('请填写标注结果')
        return
      }
      try {
        JSON.parse(this.resultJson)
      } catch (e) {
        this.$message.error('标注结果必须是合法 JSON')
        return
      }
      this.submitting = true
      dpService
        .submitWorkItem(this.current.id, this.resultJson)
        .then(() => {
          this.$message.success('已提交，等待质检')
          this.workVisible = false
          this.load()
        })
        .finally(() => {
          this.submitting = false
        })
    },
    pretty(value) {
      if (!value) return ''
      try {
        return JSON.stringify(JSON.parse(value), null, 2)
      } catch (e) {
        return value
      }
    },
    canEdit(status) {
      return status === 'CLAIMED' || status === 'IN_PROGRESS' || status === 'QC_REJECTED'
    },
    statusColor(status) {
      if (status === 'ACCEPTED' || status === 'QC_PASSED') return 'green'
      if (status === 'QC_REJECTED') return 'red'
      if (status === 'SUBMITTED') return 'orange'
      if (status === 'PENDING') return 'default'
      return 'blue'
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
.dp-work-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid #dce3e9;
  margin-bottom: 12px;
}
.dp-work-title {
  font-size: 18px;
  font-weight: 600;
  color: #17212b;
}
.dp-detail-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
  font-size: 12px;
  color: #5c6875;
}
.dp-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 4px 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: #17212b;
}
.dp-section-actions {
  display: flex;
  gap: 8px;
}
.dp-mt {
  margin-top: 18px;
}
.dp-sample-box {
  padding: 10px;
  background: #f7fafc;
  border: 1px solid #dce3e9;
  border-radius: 10px;
}
.dp-image {
  max-width: 100%;
  max-height: 320px;
  border-radius: 8px;
}
.dp-pre {
  margin: 0;
  padding: 10px;
  max-height: 220px;
  overflow: auto;
  background: #ffffff;
  border: 1px solid #dce3e9;
  border-radius: 8px;
  font-family: "JetBrains Mono", Consolas, monospace;
  font-size: 12px;
  color: #17212b;
  white-space: pre-wrap;
}
.dp-hint {
  margin: 6px 0 0;
  font-size: 12px;
  color: #5c6875;
}
.dp-muted {
  color: #5c6875;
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
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
</style>
