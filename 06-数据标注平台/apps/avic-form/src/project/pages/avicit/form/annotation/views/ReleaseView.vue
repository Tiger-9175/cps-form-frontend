<!--
  数据集发布：把数据集构建为可复现、可导出的训练集 / 知识库 / 评测集。
  流程：新建 DRAFT → 构建（划分/统计/质量报告/manifest）→ 发布 → 导出。
-->
<template>
  <div class="an-page">
    <PageHead
      title="数据集发布"
      subtitle="构建可复现的训练集 / 知识库 / 评测集，发布后冻结版本并导出给模型或 RAG 消费"
    >
      <template #extra>
        <a-button type="primary" icon="plus" @click="openCreate">新建发布物</a-button>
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
        <a-select v-model="filters.releaseType" style="width: 130px" allow-clear placeholder="类型" @change="reload">
          <a-select-option v-for="t in releaseTypes" :key="t.code" :value="t.code">{{ t.name }}</a-select-option>
        </a-select>
        <a-select v-model="filters.status" style="width: 130px" allow-clear placeholder="状态" @change="reload">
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
        :scroll="{ x: 1030 }"
        row-key="id"
        size="middle"
      >
        <div slot="name" slot-scope="text, record">
          <div class="rl-name">{{ record.releaseName }}</div>
          <div class="rl-code an-mono">{{ record.releaseCode }}</div>
        </div>
        <div slot="type" slot-scope="text">
          <a-tag :color="typeOf(text).color">{{ typeOf(text).name }}</a-tag>
        </div>
        <div slot="version" slot-scope="text, record">
          <span class="an-mono">v{{ record.datasetVersion }}</span>
          <span class="an-muted"> / 数据集 #{{ record.datasetId }}</span>
        </div>
        <div slot="itemCount" slot-scope="text">
          <b class="an-num">{{ text || 0 }}</b> <span class="an-muted">条</span>
        </div>
        <div slot="status" slot-scope="text">
          <a-tag :color="statusOf(text).color">{{ statusOf(text).name }}</a-tag>
        </div>
        <div slot="releasedTime" slot-scope="text">
          <span class="an-muted">{{ text ? fmtDate(text) : '-' }}</span>
        </div>
        <div slot="action" slot-scope="text, record">
          <a @click="openDetail(record)">详情</a>
          <template v-if="record.status === 'DRAFT' || record.status === 'BUILT'">
            <a-divider type="vertical" />
            <a @click="doBuild(record)">{{ record.status === 'BUILT' ? '重新构建' : '构建' }}</a>
          </template>
          <template v-if="record.status === 'BUILT'">
            <a-divider type="vertical" />
            <a @click="doPublish(record)">发布</a>
          </template>
          <template v-if="record.status === 'BUILT' || record.status === 'RELEASED'">
            <a-divider type="vertical" />
            <a @click="openExport(record)">导出</a>
          </template>
          <template v-if="record.status === 'RELEASED'">
            <a-divider type="vertical" />
            <a-popconfirm title="废弃后只读，确认废弃？" ok-text="废弃" cancel-text="取消" @confirm="doDeprecate(record)">
              <a class="rl-danger">废弃</a>
            </a-popconfirm>
          </template>
        </div>
      </a-table>
      <div class="rl-pager">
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

    <!-- 新建发布物 -->
    <a-modal
      v-model="createVisible"
      title="新建发布物"
      :confirm-loading="saving"
      ok-text="创建"
      @ok="save"
    >
      <a-form layout="vertical" class="rl-form">
        <a-form-item label="数据集" required>
          <a-select
            v-model="form.datasetId"
            show-search
            option-filter-prop="children"
            placeholder="选择数据集"
          >
            <a-select-option v-for="d in datasets" :key="d.id" :value="d.id">
              {{ d.datasetName }}（{{ d.dataType }} / {{ d.itemTotal }} 条）
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="发布类型" required>
          <a-radio-group v-model="form.releaseType">
            <a-radio-button value="TRAINING">训练集</a-radio-button>
            <a-radio-button value="KNOWLEDGE">知识库</a-radio-button>
            <a-radio-button value="EVAL">评测集</a-radio-button>
          </a-radio-group>
        </a-form-item>
        <a-row :gutter="12">
          <a-col :span="10">
            <a-form-item label="数据集版本">
              <a-input-number v-model="form.datasetVersion" :min="1" style="width: 100%" />
            </a-form-item>
          </a-col>
          <a-col :span="14">
            <a-form-item label="绑定模板">
              <a-select v-model="form.templateId" allow-clear placeholder="可选" @change="loadGuidelines">
                <a-select-option v-for="t in templates" :key="t.id" :value="t.id">
                  {{ t.templateName }}
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="绑定标注规范">
          <a-select v-model="form.guidelineId" allow-clear placeholder="可选，仅显示已发布规范">
            <a-select-option v-for="g in guidelines" :key="g.id" :value="g.id">
              {{ g.title }} / {{ g.version }}
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="发布物名称">
          <a-input v-model="form.releaseName" placeholder="留空自动生成" />
        </a-form-item>
        <a-form-item label="说明">
          <a-textarea v-model="form.remark" :rows="2" placeholder="数据来源、用途、已知问题等" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 详情 -->
    <a-drawer
      :visible="detailVisible"
      :width="760"
      :title="current ? current.releaseName : '发布物详情'"
      :body-style="{ padding: '18px 22px 24px' }"
      @close="detailVisible = false"
    >
      <div v-if="current" class="rl-detail">
        <div class="rl-detail-head">
          <div>
            <div class="rl-detail-name">{{ current.releaseName }}</div>
            <div class="an-mono an-muted">{{ current.releaseCode }}</div>
          </div>
          <a-tag :color="statusOf(current.status).color">{{ statusOf(current.status).name }}</a-tag>
        </div>

        <div class="rl-grid">
          <div><span>类型</span><b>{{ typeOf(current.releaseType).name }}</b></div>
          <div><span>数据集版本</span><b>v{{ current.datasetVersion }}</b></div>
          <div><span>样本数</span><b>{{ current.itemCount || 0 }}</b></div>
          <div><span>数据集 ID</span><b class="an-mono">{{ current.datasetId }}</b></div>
          <div><span>创建人</span><b>{{ current.createBy || '-' }}</b></div>
          <div><span>发布时间</span><b>{{ current.releasedTime ? fmtDate(current.releasedTime) : '-' }}</b></div>
        </div>

        <a-divider orientation="left">数据划分</a-divider>
        <div v-if="split" class="rl-split">
          <div v-for="(v, k) in split" :key="k" class="rl-split-item">
            <span>{{ splitName(k) }}</span>
            <b class="an-num">{{ v }}</b>
          </div>
        </div>
        <a-empty v-else description="尚未构建" />

        <a-divider orientation="left">数据集统计</a-divider>
        <div v-if="stats" class="rl-grid">
          <div><span>文件样本</span><b>{{ stats.fileCount || 0 }}</b></div>
          <div><span>文本样本</span><b>{{ stats.textCount || 0 }}</b></div>
          <div><span>重复样本</span><b>{{ stats.duplicateCount || 0 }}</b></div>
          <div><span>重复率</span><b>{{ stats.duplicateRate || 0 }}%</b></div>
        </div>
        <a-empty v-else description="尚未构建" />

        <a-divider orientation="left">质量报告</a-divider>
        <pre class="rl-report">{{ current.qualityReport || '尚未构建' }}</pre>

        <a-divider orientation="left">操作</a-divider>
        <div class="rl-actions">
          <a-button
            v-if="current.status === 'DRAFT' || current.status === 'BUILT'"
            type="primary"
            icon="build"
            @click="doBuild(current)"
          >{{ current.status === 'BUILT' ? '重新构建' : '构建' }}</a-button>
          <a-button
            v-if="current.status === 'BUILT'"
            type="primary"
            icon="check-circle"
            @click="doPublish(current)"
          >发布</a-button>
          <a-button
            v-if="current.status === 'BUILT' || current.status === 'RELEASED'"
            icon="download"
            @click="openExport(current)"
          >导出</a-button>
          <a-button v-if="current.status === 'RELEASED'" icon="download" @click="openManifest(current)">
            查看 manifest
          </a-button>
        </div>
      </div>
    </a-drawer>

    <!-- 导出 -->
    <a-modal
      v-model="exportVisible"
      title="导出发布物"
      :confirm-loading="exporting"
      ok-text="开始导出"
      @ok="doExport"
    >
      <a-form layout="vertical">
        <a-form-item label="导出格式">
          <a-radio-group v-model="exportFormat">
            <a-radio-button value="MANIFEST">manifest</a-radio-button>
            <a-radio-button value="JSONL">JSONL</a-radio-button>
            <a-radio-button value="RAG">RAG JSONL</a-radio-button>
            <a-radio-button value="COCO">COCO</a-radio-button>
            <a-radio-button value="QA">QA</a-radio-button>
            <a-radio-button value="SFT">SFT</a-radio-button>
          </a-radio-group>
        </a-form-item>
      </a-form>
      <a-alert
        v-if="exportJob"
        type="success"
        show-icon
        message="导出完成"
        :description="'checksum：' + exportJob.checksum"
      />
      <p v-if="exportJob" class="rl-download">
        <a :href="downloadUrl" target="_blank">下载 {{ exportJob.format }} 文件</a>
        <span class="an-muted">（{{ exportJob.fileSize }} bytes）</span>
      </p>
      <p v-else class="an-muted">导出会生成文件并记录 checksum，可在“导出历史”中追溯。</p>
    </a-modal>

    <!-- manifest -->
    <a-modal v-model="manifestVisible" title="发布物 manifest" :footer="null" width="760">
      <pre class="rl-manifest">{{ manifestText }}</pre>
    </a-modal>
  </div>
</template>

<script>
import PageHead from '../components/PageHead.vue'
import annotationService from '../data/annotationService'
import { fmtDate, parseJson } from '../utils/format'

const RELEASE_TYPES = [
  { code: 'TRAINING', name: '训练集', color: 'blue' },
  { code: 'KNOWLEDGE', name: '知识库', color: 'cyan' },
  { code: 'EVAL', name: '评测集', color: 'purple' }
]

const RELEASE_STATUS = [
  { code: 'DRAFT', name: '草稿', color: 'default' },
  { code: 'BUILT', name: '已构建', color: 'orange' },
  { code: 'RELEASED', name: '已发布', color: 'green' },
  { code: 'DEPRECATED', name: '已废弃', color: 'red' }
]

function blankForm() {
  return {
    datasetId: undefined,
    datasetVersion: 1,
    releaseType: 'TRAINING',
    releaseName: '',
    templateId: undefined,
    guidelineId: undefined,
    remark: ''
  }
}

export default {
  name: 'ReleaseView',
  components: { PageHead },
  data() {
    return {
      loading: false,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      filters: { keyword: '', releaseType: undefined, status: undefined },
      releaseTypes: RELEASE_TYPES,
      statusOptions: RELEASE_STATUS,
      columns: [
        { title: '发布物', key: 'name', scopedSlots: { customRender: 'name' }, width: 240 },
        { title: '类型', dataIndex: 'releaseType', key: 'type', scopedSlots: { customRender: 'type' }, width: 100 },
        { title: '版本', key: 'version', scopedSlots: { customRender: 'version' }, width: 160 },
        { title: '样本数', dataIndex: 'itemCount', scopedSlots: { customRender: 'itemCount' }, width: 80 },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 100 },
        { title: '发布时间', dataIndex: 'releasedTime', scopedSlots: { customRender: 'releasedTime' }, width: 140 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 210 }
      ],

      datasets: [],
      templates: [],
      guidelines: [],

      createVisible: false,
      saving: false,
      form: blankForm(),

      detailVisible: false,
      current: null,

      exportVisible: false,
      exporting: false,
      exportFormat: 'MANIFEST',
      exportJob: null,

      manifestVisible: false,
      manifestText: ''
    }
  },
  computed: {
    split() {
      return this.current ? parseJson(this.current.splitJson) : null
    },
    stats() {
      return this.current ? parseJson(this.current.statsJson) : null
    },
    downloadUrl() {
      return this.exportJob && this.exportJob.filePath ? '/an-files/' + this.exportJob.filePath : '#'
    }
  },
  created() {
    this.load()
    this.loadOptions()
  },
  methods: {
    fmtDate,
    typeOf(code) {
      if (!code || typeof code !== 'string') return { name: '-', color: 'default' }
      return RELEASE_TYPES.find(t => t.code === code) || { name: code, color: 'default' }
    },
    statusOf(code) {
      return RELEASE_STATUS.find(s => s.code === code) || { name: code || '-', color: 'default' }
    },
    splitName(key) {
      return { train: '训练集', val: '验证集', test: '测试集' }[key] || key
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
        .releasePage({
          keyword: this.filters.keyword,
          releaseType: this.filters.releaseType,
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
    loadOptions() {
      annotationService.datasetList().then(res => {
        this.datasets = res.data || []
      })
      annotationService.templateList().then(res => {
        this.templates = res.data || []
      })
    },
    loadGuidelines() {
      this.form.guidelineId = undefined
      this.guidelines = []
      if (!this.form.templateId) return
      annotationService
        .guidelinePage({ templateId: this.form.templateId, status: 'PUBLISHED', pageSize: 100 })
        .then(res => {
          this.guidelines = (res.data && res.data.items) || []
        })
    },
    openCreate() {
      this.form = blankForm()
      this.guidelines = []
      this.createVisible = true
      if (!this.datasets.length) this.loadOptions()
    },
    save() {
      if (!this.form.datasetId) {
        this.$message.warning('请选择数据集')
        return
      }
      this.saving = true
      annotationService
        .releaseCreate({
          datasetId: this.form.datasetId,
          datasetVersion: this.form.datasetVersion || 1,
          releaseType: this.form.releaseType,
          releaseName: this.form.releaseName,
          templateId: this.form.templateId,
          guidelineId: this.form.guidelineId,
          remark: this.form.remark
        })
        .then(() => {
          this.$message.success('发布物已创建，请继续构建')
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
      this.refreshDetail(record.id)
    },
    refreshDetail(id) {
      annotationService.releaseDetail(id).then(res => {
        this.current = res.data
      })
    },
    doBuild(record) {
      annotationService.releaseBuild(record.id).then(() => {
        this.$message.success('构建完成：已生成划分、统计、质量报告与 manifest')
        this.load()
        if (this.detailVisible) this.refreshDetail(record.id)
      })
    },
    doPublish(record) {
      annotationService.releasePublish(record.id).then(() => {
        this.$message.success('发布成功，版本已冻结')
        this.load()
        if (this.detailVisible) this.refreshDetail(record.id)
      })
    },
    doDeprecate(record) {
      annotationService.releaseDeprecate(record.id).then(() => {
        this.$message.success('已废弃')
        this.load()
        if (this.detailVisible) this.refreshDetail(record.id)
      })
    },
    openExport(record) {
      this.current = record
      this.exportFormat = 'MANIFEST'
      this.exportJob = null
      this.exportVisible = true
    },
    doExport() {
      if (!this.current) return
      this.exporting = true
      annotationService
        .releaseExport(this.current.id, this.exportFormat)
        .then(res => {
          this.exportJob = res.data
          this.$message.success('导出完成')
        })
        .finally(() => {
          this.exporting = false
        })
    },
    openManifest(record) {
      annotationService.releaseManifest(record.id).then(res => {
        this.manifestText = JSON.stringify(res.data && res.data.manifest, null, 2)
        this.manifestVisible = true
      })
    }
  }
}
</script>

<style scoped>
.rl-name {
  font-weight: 600;
  color: var(--an-ink);
}
.rl-code {
  margin-top: 2px;
  font-size: 12px;
  color: var(--an-muted);
}
.rl-danger {
  color: #dc2626;
}
.rl-pager {
  display: flex;
  justify-content: flex-end;
  padding-top: 14px;
}
.rl-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--an-line-soft);
}
.rl-detail-name {
  font-size: 18px;
  font-weight: 600;
  color: var(--an-ink);
}
.rl-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}
.rl-grid > div {
  padding: 10px 12px;
  background: #f8fafc;
  border: 1px solid var(--an-line-soft);
  border-radius: 8px;
}
.rl-grid span {
  display: block;
  font-size: 12px;
  color: var(--an-muted);
}
.rl-grid b {
  display: block;
  margin-top: 4px;
  color: var(--an-ink);
}
.rl-split {
  display: flex;
  gap: 12px;
}
.rl-split-item {
  flex: 1;
  padding: 12px;
  text-align: center;
  background: #f8fafc;
  border: 1px solid var(--an-line-soft);
  border-radius: 8px;
}
.rl-split-item span {
  display: block;
  font-size: 12px;
  color: var(--an-muted);
}
.rl-split-item b {
  display: block;
  margin-top: 4px;
  font-size: 20px;
}
.rl-report,
.rl-manifest {
  max-height: 260px;
  margin: 0;
  padding: 12px;
  overflow: auto;
  font-size: 12px;
  line-height: 1.7;
  white-space: pre-wrap;
  background: #0f172a;
  color: #cbd5e1;
  border-radius: 8px;
}
.rl-manifest {
  max-height: 520px;
}
.rl-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.rl-download {
  margin-top: 12px;
}
.rl-form {
  margin-top: 4px;
}
</style>
