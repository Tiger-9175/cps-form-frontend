<!--
  评测集：CV / RAG / SFT 的标准答案与回归用例。
  发布后作为模型或 RAG 的评测基线，不随数据集变化。
-->
<template>
  <div class="an-page">
    <PageHead
      title="评测集"
      subtitle="维护问题与标准答案，作为模型训练、RAG 检索与版本回归的评测基线"
    >
      <template #extra>
        <a-button type="primary" icon="plus" @click="openCreate">新建评测集</a-button>
      </template>
    </PageHead>

    <div class="an-toolbar">
      <div class="an-toolbar-left">
        <a-input-search
          v-model="filters.keyword"
          placeholder="名称 / 编码"
          style="width: 220px"
          @search="reload"
        />
        <a-select v-model="filters.evalType" style="width: 120px" allow-clear placeholder="类型" @change="reload">
          <a-select-option v-for="t in evalTypes" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
        </a-select>
        <a-select v-model="filters.status" style="width: 120px" allow-clear placeholder="状态" @change="reload">
          <a-select-option v-for="s in statusOptions" :key="s.code" :value="s.code">{{ s.name }}</a-select-option>
        </a-select>
      </div>
      <div class="an-toolbar-right">
        <a-button icon="reload" @click="load">刷新</a-button>
      </div>
    </div>

    <div class="an-card">
      <a-table
        :columns="columns"
        :data-source="rows"
        :loading="loading"
        :pagination="false"
        :scroll="{ x: 940 }"
        row-key="id"
        size="middle"
      >
        <div slot="name" slot-scope="text, record">
          <div class="ev-name">{{ record.evalName }}</div>
          <div class="ev-code an-mono">{{ record.evalCode }}</div>
        </div>
        <div slot="type" slot-scope="text">
          <a-tag :color="typeOf(text).color">{{ typeOf(text).name }}</a-tag>
        </div>
        <div slot="caseCount" slot-scope="text">
          <b class="an-num">{{ text || 0 }}</b> <span class="an-muted">条</span>
        </div>
        <div slot="status" slot-scope="text">
          <a-tag :color="statusOf(text).color">{{ statusOf(text).name }}</a-tag>
        </div>
        <div slot="createTime" slot-scope="text">
          <span class="an-muted">{{ fmtDate(text) }}</span>
        </div>
        <div slot="action" slot-scope="text, record">
          <a @click="openDetail(record)">详情</a>
          <template v-if="record.status === 'DRAFT'">
            <a-divider type="vertical" />
            <a @click="doPublish(record)">发布</a>
          </template>
          <template v-if="record.status === 'PUBLISHED'">
            <a-divider type="vertical" />
            <a-popconfirm title="下线后不再作为评测基线，确认？" @confirm="doOffline(record)">
              <a class="ev-danger">下线</a>
            </a-popconfirm>
          </template>
        </div>
      </a-table>
      <div class="ev-pager">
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

    <!-- 新建 -->
    <a-modal
      v-model="createVisible"
      title="新建评测集"
      :confirm-loading="saving"
      ok-text="创建"
      @ok="save"
    >
      <a-form layout="vertical">
        <a-form-item label="名称" required>
          <a-input v-model="form.evalName" placeholder="如：外场维修知识库检索评测 v1" />
        </a-form-item>
        <a-form-item label="类型" required>
          <a-radio-group v-model="form.evalType">
            <a-radio-button value="RAG">RAG</a-radio-button>
            <a-radio-button value="CV">CV</a-radio-button>
            <a-radio-button value="SFT">SFT</a-radio-button>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="关联发布物">
          <a-select v-model="form.releaseId" allow-clear placeholder="可选">
            <a-select-option v-for="r in releases" :key="r.id" :value="r.id">
              {{ r.releaseName }}（{{ r.releaseCode }}）
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="指标配置">
          <a-textarea
            v-model="form.metricJson"
            :rows="4"
            placeholder='可选 JSON，例如 {"recallAt":5,"threshold":0.8}'
          />
        </a-form-item>
        <a-form-item label="说明">
          <a-textarea v-model="form.remark" :rows="2" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 详情 -->
    <a-drawer
      :visible="detailVisible"
      :width="820"
      :title="current ? current.evalName : '评测集详情'"
      :body-style="{ padding: '18px 22px 24px' }"
      @close="detailVisible = false"
    >
      <div v-if="current">
        <div class="ev-detail-head">
          <div>
            <div class="ev-detail-name">{{ current.evalName }}</div>
            <div class="an-mono an-muted">{{ current.evalCode }}</div>
          </div>
          <a-tag :color="statusOf(current.status).color">{{ statusOf(current.status).name }}</a-tag>
        </div>

        <div class="ev-grid">
          <div><span>类型</span><b>{{ typeOf(current.evalType).name }}</b></div>
          <div><span>用例数</span><b>{{ current.caseCount || cases.length }}</b></div>
          <div><span>关联发布物</span><b>{{ current.releaseId || '-' }}</b></div>
          <div><span>创建人</span><b>{{ current.createBy || '-' }}</b></div>
          <div><span>创建时间</span><b>{{ fmtDate(current.createTime) }}</b></div>
          <div><span>状态</span><b>{{ statusOf(current.status).name }}</b></div>
        </div>

        <div class="ev-actions">
          <a-button
            v-if="current.status === 'DRAFT'"
            type="primary"
            icon="plus"
            @click="openAddCases"
          >追加用例</a-button>
          <a-button
            v-if="current.status === 'DRAFT'"
            icon="check-circle"
            @click="doPublish(current)"
          >发布</a-button>
          <a-button
            v-if="cases.length"
            icon="history"
            @click="openRuns"
          >评测记录</a-button>
          <a-button
            v-if="current.status === 'PUBLISHED'"
            type="primary"
            icon="play-circle"
            @click="openRunForm"
          >登记评测</a-button>
        </div>

        <a-divider orientation="left">用例</a-divider>
        <a-table
          :columns="caseColumns"
          :data-source="cases"
          :pagination="false"
          row-key="id"
          size="small"
        >
          <div slot="question" slot-scope="text">
            <span v-if="text">{{ text }}</span>
            <span v-else class="an-muted">-</span>
          </div>
          <div slot="groundTruth" slot-scope="text">
            <span class="an-mono ev-gt">{{ text }}</span>
          </div>
          <div slot="tags" slot-scope="text">
            <a-tag v-if="text" color="blue">{{ text }}</a-tag>
            <span v-else class="an-muted">-</span>
          </div>
        </a-table>
      </div>
    </a-drawer>

    <!-- 追加用例 -->
    <a-modal
      v-model="casesVisible"
      title="追加评测用例"
      :confirm-loading="adding"
      ok-text="导入"
      @ok="submitCases"
    >
      <p class="ev-tip">
        每行一条，字段用 <b>||</b> 分隔：问题 || 标准答案 || 标签 || 难度（EASY/NORMAL/HARD）。
        CV 评测可只填标准答案。
      </p>
      <a-textarea
        v-model="caseText"
        :rows="10"
        placeholder="尾桨叶异常振动如何排查？||检查尾桨叶动平衡与紧固件力矩||维修|NORMAL"
      />
    </a-modal>

    <!-- 登记评测 -->
    <a-modal
      v-model="runFormVisible"
      title="登记本次评测"
      width="880"
      :confirm-loading="runSaving"
      ok-text="保存并生成报告"
      @ok="saveRun"
    >
      <a-form layout="vertical">
        <a-row :gutter="12">
          <a-col :span="12">
            <a-form-item label="运行名称">
              <a-input v-model="runForm.runName" placeholder="如：RAG baseline 2026-12" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="模型 / 版本">
              <a-input v-model="runForm.modelName" placeholder="如：deepseek-v4 / 智能体 v1" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="说明">
          <a-input v-model="runForm.remark" placeholder="可选" />
        </a-form-item>
        <a-form-item label="评分方式">
          <a-radio-group v-model="runMode">
            <a-radio-button value="manual">人工判定</a-radio-button>
            <a-radio-button value="auto">模型答案自动评分</a-radio-button>
          </a-radio-group>
        </a-form-item>
      </a-form>
      <p class="ev-tip">
        {{ runMode === 'manual'
          ? '未单独设置的用例按「未通过」计；得分可留空。'
          : '填写模型答案后由平台按精确匹配/字符 F1 自动判定。' }}
      </p>
      <a-table
        :columns="runMode === 'manual' ? runCaseColumns : autoRunColumns"
        :data-source="cases"
        :pagination="false"
        :scroll="{ x: 820 }"
        row-key="id"
        size="small"
      >
        <div slot="runPassed" slot-scope="text, record">
          <a-select
            :value="runResults[record.id] ? runResults[record.id].passed : false"
            size="small"
            style="width: 100%"
            @change="v => setRunResult(record.id, 'passed', v)"
          >
            <a-select-option :value="true">通过</a-select-option>
            <a-select-option :value="false">未通过</a-select-option>
          </a-select>
        </div>
        <div slot="runScore" slot-scope="text, record">
          <a-input-number
            :value="runResults[record.id] ? runResults[record.id].score : undefined"
            :min="0"
            :max="100"
            size="small"
            style="width: 100%"
            @change="v => setRunResult(record.id, 'score', v)"
          />
        </div>
        <div slot="autoAnswer" slot-scope="text, record">
          <a-input
            :value="runResults[record.id] ? runResults[record.id].answer : ''"
            size="small"
            placeholder="填写模型答案"
            @change="e => setRunResult(record.id, 'answer', e.target.value)"
          />
        </div>
        <div slot="runRemark" slot-scope="text, record">
          <a-input
            :value="runResults[record.id] ? runResults[record.id].remark : ''"
            size="small"
            placeholder="错误原因 / 说明"
            @change="e => setRunResult(record.id, 'remark', e.target.value)"
          />
        </div>
      </a-table>
    </a-modal>

    <!-- 评测记录与报告 -->
    <a-drawer
      :visible="runsVisible"
      :width="900"
      title="评测记录"
      :body-style="{ padding: '18px 22px 24px' }"
      @close="runsVisible = false"
    >
      <template v-if="!runReport">
        <a-table
          :columns="runListColumns"
          :data-source="runs"
          :pagination="false"
          :scroll="{ x: 820 }"
          row-key="id"
          size="small"
        >
          <div slot="name" slot-scope="text, record">
            <div class="ev-name">{{ record.runName }}</div>
            <div class="ev-code an-mono">{{ record.runCode }}</div>
          </div>
          <div slot="cases" slot-scope="text, record">
            {{ record.passedCases || 0 }} / {{ record.totalCases || 0 }}
          </div>
          <div slot="rate" slot-scope="text">
            <b class="an-num">{{ text || 0 }}%</b>
          </div>
          <div slot="runAction" slot-scope="text, record">
            <a @click="loadRunReport(record)">查看报告</a>
          </div>
        </a-table>
        <a-empty v-if="!runs.length" description="暂无评测记录" />
      </template>

      <template v-else>
        <a-button icon="arrow-left" @click="runReport = null">返回运行列表</a-button>
        <div class="ev-grid" style="margin-top: 12px">
          <div><span>运行</span><b>{{ runReport.run.runName }}</b></div>
          <div><span>模型 / 版本</span><b>{{ runReport.run.modelName || '-' }}</b></div>
          <div><span>通过率</span><b>{{ runReport.summary.passRate }}%</b></div>
          <div><span>通过 / 总数</span><b>{{ runReport.summary.passedCases }} / {{ runReport.summary.totalCases }}</b></div>
          <div><span>平均分</span><b>{{ runReport.summary.avgScore }}</b></div>
          <div><span>运行时间</span><b>{{ fmtDate(runReport.run.createTime) }}</b></div>
        </div>

        <a-divider orientation="left">按难度</a-divider>
        <a-table
          :columns="dimColumns"
          :data-source="runReport.byDifficulty"
          :pagination="false"
          row-key="key"
          size="small"
        >
          <div slot="dimCount" slot-scope="text, record">
            {{ record.passed }} / {{ record.total }}
          </div>
          <div slot="dimRate" slot-scope="text">
            <b class="an-num">{{ text || 0 }}%</b>
          </div>
        </a-table>

        <a-divider orientation="left">按标签</a-divider>
        <a-table
          :columns="dimColumns"
          :data-source="runReport.byTag"
          :pagination="false"
          row-key="key"
          size="small"
        >
          <div slot="dimCount" slot-scope="text, record">
            {{ record.passed }} / {{ record.total }}
          </div>
          <div slot="dimRate" slot-scope="text">
            <b class="an-num">{{ text || 0 }}%</b>
          </div>
        </a-table>

        <a-divider orientation="left">逐用例结果</a-divider>
        <a-table
          :columns="runResultColumns"
          :data-source="runReport.results"
          :pagination="false"
          :scroll="{ x: 840 }"
          row-key="caseId"
          size="small"
        >
          <div slot="resultPassed" slot-scope="text">
            <a-tag :color="text ? 'green' : 'red'">{{ text ? '通过' : '未通过' }}</a-tag>
          </div>
        </a-table>
      </template>
    </a-drawer>
  </div>
</template>

<script>
import PageHead from '../components/PageHead.vue'
import annotationService from '../data/annotationService'
import { fmtDate } from '../utils/format'

const EVAL_TYPES = [
  { code: 'RAG', name: 'RAG', color: 'cyan' },
  { code: 'CV', name: 'CV', color: 'blue' },
  { code: 'SFT', name: 'SFT', color: 'purple' }
]

const EVAL_STATUS = [
  { code: 'DRAFT', name: '草稿', color: 'default' },
  { code: 'PUBLISHED', name: '已发布', color: 'green' },
  { code: 'OFFLINE', name: '已下线', color: 'red' }
]

function blankForm() {
  return {
    evalName: '',
    evalType: 'RAG',
    releaseId: undefined,
    metricJson: '',
    remark: ''
  }
}

export default {
  name: 'EvalView',
  components: { PageHead },
  data() {
    return {
      loading: false,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      filters: { keyword: '', evalType: undefined, status: undefined },
      evalTypes: EVAL_TYPES,
      statusOptions: EVAL_STATUS,
      columns: [
        { title: '评测集', key: 'name', scopedSlots: { customRender: 'name' }, width: 240 },
        { title: '类型', dataIndex: 'evalType', key: 'type', scopedSlots: { customRender: 'type' }, width: 100 },
        { title: '用例数', dataIndex: 'caseCount', scopedSlots: { customRender: 'caseCount' }, width: 90 },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 100 },
        { title: '创建时间', dataIndex: 'createTime', scopedSlots: { customRender: 'createTime' }, width: 150 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 140 }
      ],

      releases: [],
      createVisible: false,
      saving: false,
      form: blankForm(),

      detailVisible: false,
      current: null,
      cases: [],
      caseColumns: [
        { title: '问题', dataIndex: 'question', key: 'question', scopedSlots: { customRender: 'question' }, width: '38%' },
        { title: '标准答案', dataIndex: 'groundTruth', key: 'groundTruth', scopedSlots: { customRender: 'groundTruth' } },
        { title: '标签', dataIndex: 'tags', key: 'tags', scopedSlots: { customRender: 'tags' }, width: 120 },
        { title: '难度', dataIndex: 'difficulty', width: 80 }
      ],

      casesVisible: false,
      adding: false,
      caseText: '',

      runFormVisible: false,
      runSaving: false,
      runMode: 'manual',
      runForm: { runName: '', modelName: '', remark: '' },
      runResults: {},
      runCaseColumns: [
        { title: '问题', dataIndex: 'question', width: 240, ellipsis: true },
        { title: '标准答案', dataIndex: 'groundTruth', width: 260, ellipsis: true },
        { title: '通过', key: 'runPassed', scopedSlots: { customRender: 'runPassed' }, width: 100 },
        { title: '得分', key: 'runScore', scopedSlots: { customRender: 'runScore' }, width: 90 },
        { title: '备注', key: 'runRemark', scopedSlots: { customRender: 'runRemark' }, width: 160 }
      ],
      autoRunColumns: [
        { title: '问题', dataIndex: 'question', width: 240, ellipsis: true },
        { title: '标准答案', dataIndex: 'groundTruth', width: 240, ellipsis: true },
        { title: '模型答案', key: 'autoAnswer', scopedSlots: { customRender: 'autoAnswer' } },
        { title: '备注', key: 'runRemark', scopedSlots: { customRender: 'runRemark' }, width: 150 }
      ],

      runsVisible: false,
      runs: [],
      runReport: null,
      runListColumns: [
        { title: '运行', key: 'name', scopedSlots: { customRender: 'name' }, width: 220 },
        { title: '模型 / 版本', dataIndex: 'modelName', width: 160 },
        { title: '通过率', dataIndex: 'passRate', scopedSlots: { customRender: 'rate' }, width: 100 },
        { title: '通过 / 总数', key: 'cases', scopedSlots: { customRender: 'cases' }, width: 120 },
        { title: '平均分', dataIndex: 'avgScore', width: 90 },
        { title: '时间', dataIndex: 'createTime', width: 150 },
        { title: '操作', key: 'runAction', scopedSlots: { customRender: 'runAction' }, width: 100 }
      ],
      dimColumns: [
        { title: '维度', dataIndex: 'key', key: 'key', width: 220 },
        { title: '通过 / 总数', key: 'dimCount', scopedSlots: { customRender: 'dimCount' } },
        { title: '通过率', dataIndex: 'passRate', scopedSlots: { customRender: 'dimRate' }, width: 120 }
      ],
      runResultColumns: [
        { title: '问题', dataIndex: 'question', width: 280 },
        { title: '标准答案', dataIndex: 'groundTruth', width: 240 },
        { title: '难度', dataIndex: 'difficulty', width: 90 },
        { title: '结果', dataIndex: 'passed', scopedSlots: { customRender: 'resultPassed' }, width: 90 },
        { title: '得分', dataIndex: 'score', width: 80 },
        { title: '备注', dataIndex: 'remark', width: 160 }
      ]
    }
  },
  created() {
    this.load()
    this.loadReleases()
  },
  methods: {
    fmtDate,
    typeOf(code) {
      if (!code || typeof code !== 'string') return { name: '-', color: 'default' }
      return EVAL_TYPES.find(t => t.code === code) || { name: code, color: 'default' }
    },
    statusOf(code) {
      return EVAL_STATUS.find(s => s.code === code) || { name: code || '-', color: 'default' }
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
        .evalSetPage({
          keyword: this.filters.keyword,
          evalType: this.filters.evalType,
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
    loadReleases() {
      annotationService.releasePage({ status: 'RELEASED', pageSize: 100 }).then(res => {
        this.releases = (res.data && res.data.items) || []
      })
    },
    openCreate() {
      this.form = blankForm()
      this.createVisible = true
      if (!this.releases.length) this.loadReleases()
    },
    save() {
      if (!this.form.evalName || !this.form.evalName.trim()) {
        this.$message.warning('请填写评测集名称')
        return
      }
      this.saving = true
      annotationService
        .evalSetCreate({
          evalName: this.form.evalName,
          evalType: this.form.evalType,
          releaseId: this.form.releaseId,
          metricJson: this.form.metricJson,
          remark: this.form.remark
        })
        .then(() => {
          this.$message.success('评测集已创建')
          this.createVisible = false
          this.load()
        })
        .finally(() => {
          this.saving = false
        })
    },
    openDetail(record) {
      this.current = record
      this.detailVisible = true
      annotationService.evalSetDetail(record.id).then(res => {
        const data = res.data || {}
        this.current = data.evalSet || record
        this.cases = data.cases || []
      })
    },
    openAddCases() {
      this.caseText = ''
      this.casesVisible = true
    },
    submitCases() {
      const lines = (this.caseText || '')
        .split(/\r?\n/)
        .map(s => s.trim())
        .filter(Boolean)
      if (!lines.length) {
        this.$message.warning('请至少输入一条用例')
        return
      }
      const payload = lines.map(line => {
        const parts = line.split('||').map(s => s.trim())
        return {
          question: parts[0] || '',
          groundTruth: parts[1] || '',
          tags: parts[2] || '',
          difficulty: parts[3] || ''
        }
      })
      this.adding = true
      annotationService
        .evalSetAddCases(this.current.id, payload)
        .then(res => {
          this.$message.success(res.message || '用例已追加')
          this.casesVisible = false
          this.openDetail(this.current)
          this.load()
        })
        .finally(() => {
          this.adding = false
        })
    },
    openRuns() {
      this.runReport = null
      this.runsVisible = true
      this.loadRuns()
    },
    loadRuns() {
      if (!this.current) return
      annotationService.evalSetRuns(this.current.id).then(res => {
        this.runs = res.data || []
      })
    },
    loadRunReport(record) {
      annotationService.evalRunReport(record.id).then(res => {
        this.runReport = res.data
      })
    },
    openRunForm() {
      this.runMode = 'manual'
      this.runForm = { runName: '', modelName: '', remark: '' }
      const results = {}
      ;(this.cases || []).forEach(c => {
        results[c.id] = { passed: false, score: undefined, remark: '', answer: '' }
      })
      this.runResults = results
      this.runFormVisible = true
    },
    setRunResult(caseId, key, value) {
      const prev = this.runResults[caseId] || { passed: false, score: undefined, remark: '' }
      this.runResults = Object.assign({}, this.runResults, {
        [caseId]: Object.assign({}, prev, { [key]: value })
      })
    },
    saveRun() {
      if (!this.current) return
      const ids = Object.keys(this.runResults)
      if (!ids.length) {
        this.$message.warning('当前评测集没有用例')
        return
      }
      this.runSaving = true
      let request
      if (this.runMode === 'auto') {
        const predictions = ids.map(id => {
          const item = this.runResults[id] || {}
          return { caseId: Number(id), answer: item.answer || '' }
        })
        request = annotationService.evalSetRunAuto(this.current.id, {
          runName: this.runForm.runName,
          modelName: this.runForm.modelName,
          remark: this.runForm.remark,
          predictions
        })
      } else {
        const results = ids.map(id => {
          const item = this.runResults[id] || {}
          return {
            caseId: Number(id),
            passed: !!item.passed,
            score: item.score,
            remark: item.remark
          }
        })
        request = annotationService.evalSetRunCreate(this.current.id, {
          runName: this.runForm.runName,
          modelName: this.runForm.modelName,
          remark: this.runForm.remark,
          results
        })
      }
      request
        .then(res => {
          this.$message.success(this.runMode === 'auto' ? '自动评分完成' : '评测已登记')
          this.runFormVisible = false
          this.runsVisible = true
          this.runReport = res.data
          this.loadRuns()
        })
        .finally(() => {
          this.runSaving = false
        })
    },
    doPublish(record) {
      annotationService.evalSetPublish(record.id).then(() => {
        this.$message.success('评测集已发布')
        this.load()
        if (this.detailVisible) this.openDetail(record)
      })
    },
    doOffline(record) {
      annotationService.evalSetOffline(record.id).then(() => {
        this.$message.success('评测集已下线')
        this.load()
        if (this.detailVisible) this.openDetail(record)
      })
    }
  }
}
</script>

<style scoped>
.ev-name {
  font-weight: 600;
  color: var(--an-ink);
}
.ev-code {
  margin-top: 2px;
  font-size: 12px;
  color: var(--an-muted);
}
.ev-danger {
  color: #dc2626;
}
.ev-pager {
  display: flex;
  justify-content: flex-end;
  padding-top: 14px;
}
.ev-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--an-line-soft);
}
.ev-detail-name {
  font-size: 18px;
  font-weight: 600;
  color: var(--an-ink);
}
.ev-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}
.ev-grid > div {
  padding: 10px 12px;
  background: #f8fafc;
  border: 1px solid var(--an-line-soft);
  border-radius: 8px;
}
.ev-grid span {
  display: block;
  font-size: 12px;
  color: var(--an-muted);
}
.ev-grid b {
  display: block;
  margin-top: 4px;
  color: var(--an-ink);
}
.ev-actions {
  display: flex;
  gap: 8px;
  margin-top: 16px;
}
.ev-gt {
  font-size: 12px;
  word-break: break-all;
}
.ev-tip {
  margin-bottom: 10px;
  color: var(--an-muted);
}
</style>
