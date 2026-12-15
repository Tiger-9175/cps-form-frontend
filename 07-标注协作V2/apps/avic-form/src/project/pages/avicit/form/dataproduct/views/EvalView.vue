<template>
  <div class="dp-page">
    <div class="dp-page-head">
      <div>
        <h2>评测集</h2>
        <p>从 EVAL 发布物生成评测用例；用例的 ground truth 来自质检通过的标注结果。</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="reload" @click="load">刷新</a-button>
        <a-button type="primary" icon="plus" @click="openCreate">生成评测集</a-button>
      </div>
    </div>

    <a-card :bordered="false" class="dp-card">
      <div class="dp-filters">
        <a-input
          v-model="filters.keyword"
          placeholder="搜索评测集名称/编码"
          allow-clear
          style="width: 220px"
          @pressEnter="reload"
        />
        <a-select v-model="filters.evalType" placeholder="评测类型" allow-clear style="width: 130px">
          <a-select-option value="CV">CV</a-select-option>
          <a-select-option value="RAG">RAG</a-select-option>
          <a-select-option value="SFT">SFT</a-select-option>
        </a-select>
        <a-button type="primary" @click="reload">查询</a-button>
        <a-button @click="resetFilters">重置</a-button>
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
        <template slot="evalType" slot-scope="text">
          <a-tag color="purple">{{ text }}</a-tag>
        </template>
        <template slot="status" slot-scope="text">
          <span class="dp-status" :class="text === 'PUBLISHED' ? 'is-success' : text === 'DRAFT' ? 'is-warning' : 'is-neutral'">
            {{ text === 'PUBLISHED' ? '已发布' : text === 'DRAFT' ? '草稿' : '已下线' }}
          </span>
        </template>
        <template slot="actions" slot-scope="text, record">
          <a @click="openDetail(record)">用例</a>
          <a-divider type="vertical" />
          <a v-if="record.status === 'DRAFT'" @click="publish(record)">发布</a>
          <span v-else class="dp-muted">-</span>
        </template>
      </a-table>
    </a-card>

    <a-modal
      wrap-class-name="dp-ui"
      v-model="createVisible"
      title="生成评测集"
      :confirm-loading="creating"
      ok-text="生成"
      @ok="submitCreate"
    >
      <a-form layout="vertical">
        <a-form-item label="评测集名称" required>
          <a-input v-model="form.evalName" placeholder="如：缺陷识别回归评测集" />
        </a-form-item>
        <a-form-item label="EVAL 发布物" required>
          <a-select v-model="form.releaseId" show-search option-filter-prop="children">
            <a-select-option v-for="rel in releases" :key="rel.id" :value="rel.id">
              {{ rel.releaseName }}（{{ rel.itemCount }} 条 / {{ rel.status }}）
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="评测类型">
          <a-select v-model="form.evalType">
            <a-select-option value="CV">CV</a-select-option>
            <a-select-option value="RAG">RAG</a-select-option>
            <a-select-option value="SFT">SFT</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="指标配置（JSON）">
          <a-textarea v-model="form.metricJson" :rows="3" placeholder='{"metric":"ACC","threshold":0.8}' />
        </a-form-item>
      </a-form>
    </a-modal>

    <a-drawer :visible="detailVisible" :width="900" title="评测集用例" wrap-class-name="dp-ui" @close="detailVisible = false">
      <div v-if="detail && detail.id" class="dp-detail">
        <div class="dp-detail-head">
          <div>
            <div class="dp-detail-title">{{ detail.evalName }}</div>
            <div class="dp-detail-meta">
              <span class="dp-mono">{{ detail.evalCode }}</span>
              <a-tag color="purple">{{ detail.evalType }}</a-tag>
              <span class="dp-status" :class="detail.status === 'PUBLISHED' ? 'is-success' : 'is-warning'">
                {{ detail.status === 'PUBLISHED' ? '已发布' : '草稿' }}
              </span>
            </div>
          </div>
          <div class="dp-detail-stats">
            <b>{{ cases.length }}</b>
            <span>用例数</span>
          </div>
        </div>

        <a-table
          :columns="caseColumns"
          :data-source="cases"
          row-key="id"
          size="small"
          :pagination="{ pageSize: 10, showTotal: total => `共 ${total} 条用例` }"
        >
          <template slot="question" slot-scope="text">
            <span class="dp-content-cell">{{ text || '-' }}</span>
          </template>
          <template slot="truth" slot-scope="text">
            <span class="dp-mono dp-content-cell">{{ text || '-' }}</span>
          </template>
        </a-table>

        <div class="dp-section-head dp-mt">
          <span>评测运行</span>
          <a-button size="small" type="primary" icon="play-circle" @click="openRun">执行评测</a-button>
        </div>
        <a-table
          :columns="runColumns"
          :data-source="runs"
          :loading="runLoading"
          row-key="id"
          size="small"
          :pagination="false"
        >
          <template slot="passRate" slot-scope="text, record">
            <span class="dp-mono">{{ record.passedCases }}/{{ record.totalCases }}（{{ text }}%）</span>
          </template>
          <template slot="status" slot-scope="text">
            <span class="dp-status" :class="text === 'COMPLETED' ? 'is-success' : text === 'FAILED' ? 'is-danger' : 'is-info'">{{ text }}</span>
          </template>
          <template slot="actions" slot-scope="text, record">
            <a @click="openResults(record)">结果</a>
          </template>
        </a-table>
      </div>
    </a-drawer>

    <a-modal v-model="runVisible" title="执行评测" wrap-class-name="dp-ui" :confirm-loading="running" ok-text="开始" @ok="submitRun">
      <a-form layout="vertical">
        <a-form-item label="运行名称">
          <a-input v-model="runForm.runName" placeholder="留空自动生成" />
        </a-form-item>
        <a-form-item label="评测目标（可选）">
          <a-select v-model="runForm.targetId" allow-clear placeholder="不选则 dry-run（用标注结果回填）">
            <a-select-option v-for="t in targets" :key="t.id" :value="t.id">
              {{ t.targetName }}（{{ t.targetType }}）
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="模型名称">
              <a-input v-model="runForm.modelName" placeholder="如 Qwen-Image-2.1" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="模型版本">
              <a-input v-model="runForm.modelVersion" placeholder="如 2026-12" />
            </a-form-item>
          </a-col>
        </a-row>
        <p class="dp-hint">配置了目标的模型会真实调用 HTTP 端点；未配置时按 dry-run 跑通流程。</p>
      </a-form>
    </a-modal>

    <a-modal v-model="resultsVisible" title="评测结果" wrap-class-name="dp-ui" :footer="null" width="900px">
      <a-table :columns="resultColumns" :data-source="results" row-key="id" size="small"
               :pagination="{ pageSize: 10 }">
        <template slot="passed" slot-scope="text">
          <span class="dp-status" :class="text === '1' ? 'is-success' : 'is-danger'">{{ text === '1' ? '通过' : '未通过' }}</span>
        </template>
        <template slot="question" slot-scope="text">
          <span class="dp-content-cell">{{ text || '-' }}</span>
        </template>
        <template slot="prediction" slot-scope="text">
          <span class="dp-mono dp-content-cell">{{ text || '-' }}</span>
        </template>
      </a-table>
    </a-modal>
  </div>
</template>

<script>
import dpService from '../data/dpService'

export default {
  name: 'DpEvalView',
  data() {
    return {
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      loading: false,
      filters: { keyword: '', evalType: undefined },
      columns: [
        { title: '编码', dataIndex: 'evalCode', width: 170 },
        { title: '名称', dataIndex: 'evalName', width: 220 },
        { title: '类型', dataIndex: 'evalType', width: 90, scopedSlots: { customRender: 'evalType' } },
        { title: '用例数', dataIndex: 'caseCount', width: 90 },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '操作', width: 120, scopedSlots: { customRender: 'actions' } }
      ],
      createVisible: false,
      creating: false,
      form: { evalName: '', releaseId: undefined, evalType: 'CV', metricJson: '' },
      releases: [],
      detailVisible: false,
      detail: {},
      cases: [],
      caseColumns: [
        { title: '问题/样本', dataIndex: 'question', scopedSlots: { customRender: 'question' } },
        { title: 'Ground Truth', dataIndex: 'groundTruth', scopedSlots: { customRender: 'truth' } },
        { title: '类型', dataIndex: 'caseType', width: 100 }
      ],
      runs: [],
      runLoading: false,
      runVisible: false,
      running: false,
      runForm: { runName: '', targetId: undefined, modelName: '', modelVersion: '' },
      targets: [],
      runColumns: [
        { title: '运行', dataIndex: 'runCode', width: 180 },
        { title: '模型', dataIndex: 'modelName', width: 150 },
        { title: '通过率', dataIndex: 'passRate', width: 140, scopedSlots: { customRender: 'passRate' } },
        { title: '均分', dataIndex: 'avgScore', width: 80 },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '操作', width: 70, scopedSlots: { customRender: 'actions' } }
      ],
      resultsVisible: false,
      results: [],
      resultColumns: [
        { title: '问题', dataIndex: 'question', scopedSlots: { customRender: 'question' } },
        { title: '预测', dataIndex: 'prediction', scopedSlots: { customRender: 'prediction' } },
        { title: '结果', dataIndex: 'passed', width: 90, scopedSlots: { customRender: 'passed' } }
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
        showTotal: total => `共 ${total} 个评测集`
      }
    }
  },
  mounted() {
    this.load()
    this.loadReleases()
    this.loadTargets()
  },
  methods: {
    load() {
      this.loading = true
      dpService
        .evalSetPage({
          keyword: this.filters.keyword || undefined,
          evalType: this.filters.evalType || undefined,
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
    reload() {
      this.pageNum = 1
      this.load()
    },
    resetFilters() {
      this.filters = { keyword: '', evalType: undefined }
      this.reload()
    },
    onTableChange(pagination) {
      this.pageNum = pagination.current
      this.pageSize = pagination.pageSize
      this.load()
    },
    loadReleases() {
      dpService.releasePage({ pageNum: 1, pageSize: 100, releaseType: 'EVAL' }).then(res => {
        this.releases = (res.data && res.data.items) || []
      })
    },
    openCreate() {
      this.form = { evalName: '', releaseId: undefined, evalType: 'CV', metricJson: '' }
      this.createVisible = true
    },
    submitCreate() {
      if (!this.form.evalName) {
        this.$message.warning('请填写评测集名称')
        return
      }
      if (!this.form.releaseId) {
        this.$message.warning('请选择 EVAL 发布物')
        return
      }
      this.creating = true
      dpService
        .evalSetCreate(this.form)
        .then(() => {
          this.createVisible = false
          this.$message.success('评测集已生成')
          this.load()
        })
        .finally(() => {
          this.creating = false
        })
    },
    publish(record) {
      dpService.evalSetPublish(record.id).then(() => {
        this.$message.success('评测集已发布')
        this.load()
      })
    },
    openDetail(record) {
      this.detail = record
      this.cases = []
      this.runs = []
      this.detailVisible = true
      dpService.evalSetDetail(record.id).then(res => {
        const data = res.data || {}
        this.detail = data.evalSet || record
        this.cases = data.cases || []
      })
      this.loadRuns()
    },
    loadTargets() {
      dpService.evalTargets().then(res => {
        this.targets = res.data || []
      })
    },
    loadRuns() {
      if (!this.detail.id) return
      this.runLoading = true
      dpService
        .evalSetRuns(this.detail.id)
        .then(res => {
          this.runs = res.data || []
        })
        .finally(() => {
          this.runLoading = false
        })
    },
    openRun() {
      this.runForm = { runName: '', targetId: undefined, modelName: '', modelVersion: '' }
      this.runVisible = true
    },
    submitRun() {
      this.running = true
      dpService
        .evalRunCreate(this.detail.id, this.runForm)
        .then(res => {
          this.runVisible = false
          this.$message.success('评测完成：通过率 ' + ((res.data && res.data.passRate) || 0) + '%')
          this.loadRuns()
        })
        .finally(() => {
          this.running = false
        })
    },
    openResults(record) {
      dpService.evalRunResults(record.id).then(res => {
        this.results = res.data || []
        this.resultsVisible = true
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
  flex-wrap: wrap;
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
.dp-muted {
  color: #5c6875;
}
.dp-mt {
  margin-top: 18px;
}
.dp-hint {
  margin: 0;
  font-size: 12px;
  color: #5c6875;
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
</style>
