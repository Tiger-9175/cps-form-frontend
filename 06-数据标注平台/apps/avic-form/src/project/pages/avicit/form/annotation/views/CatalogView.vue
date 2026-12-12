<!--
  数据资产目录：只读展示已发布版本，提供 manifest/COCO/RAG/QA/SFT 下载。
  面向模型训练与 RAG 消费方，不提供编辑与发布动作。
-->
<template>
  <div class="an-page">
    <PageHead
      title="数据资产目录"
      subtitle="浏览已发布的数据集版本，按训练 / 知识库 / 评测类型下载可消费产物"
    />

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
        :scroll="{ x: 980 }"
        row-key="id"
        size="middle"
      >
        <div slot="name" slot-scope="text, record">
          <div class="ca-name">{{ record.releaseName }}</div>
          <div class="ca-code an-mono">{{ record.releaseCode }}</div>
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
        <div slot="releasedTime" slot-scope="text">
          <span class="an-muted">{{ text ? fmtDate(text) : '-' }}</span>
        </div>
        <div slot="action" slot-scope="text, record">
          <a @click="openDetail(record)">查看与下载</a>
        </div>
      </a-table>
      <div class="ca-pager">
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

    <a-drawer
      :visible="detailVisible"
      :width="820"
      :title="current ? current.releaseName : '资产详情'"
      :body-style="{ padding: '18px 22px 24px' }"
      @close="detailVisible = false"
    >
      <div v-if="current">
        <div class="ca-detail-head">
          <div>
            <div class="ca-detail-name">{{ current.releaseName }}</div>
            <div class="an-mono an-muted">{{ current.releaseCode }}</div>
          </div>
          <a-tag :color="typeOf(current.releaseType).color">{{ typeOf(current.releaseType).name }}</a-tag>
        </div>

        <div class="ca-grid">
          <div><span>数据集版本</span><b>v{{ current.datasetVersion }}</b></div>
          <div><span>样本数</span><b>{{ current.itemCount || 0 }}</b></div>
          <div><span>发布时间</span><b>{{ current.releasedTime ? fmtDate(current.releasedTime) : '-' }}</b></div>
          <div><span>发布人</span><b>{{ current.releasedBy || '-' }}</b></div>
          <div><span>数据集 ID</span><b class="an-mono">{{ current.datasetId }}</b></div>
          <div><span>状态</span><b>{{ current.status === 'DEPRECATED' ? '已废弃' : '已发布' }}</b></div>
        </div>

        <a-divider orientation="left">质量报告</a-divider>
        <pre class="ca-report">{{ current.qualityReport || '暂无质量报告' }}</pre>

        <a-divider orientation="left">可下载产物</a-divider>
        <a-table
          :columns="exportColumns"
          :data-source="exports"
          :pagination="false"
          row-key="id"
          size="small"
        >
          <div slot="size" slot-scope="text">{{ fileSize(text) }}</div>
          <div slot="checksum" slot-scope="text">
            <span class="an-mono ca-checksum">{{ text }}</span>
          </div>
          <div slot="download" slot-scope="text, record">
            <a v-if="record.filePath" :href="downloadUrl(record)" target="_blank">下载</a>
            <span v-else class="an-muted">-</span>
          </div>
        </a-table>
        <a-empty v-if="!exports.length" description="暂无导出产物，请联系数据管理员生成" />

        <div class="ca-feedback">
          <a-button icon="message" @click="openFeedback">提交问题反馈</a-button>
          <span class="an-muted">发现数据错误或模型 badcase，提交给数据管理员分诊。</span>
        </div>
      </div>
    </a-drawer>

    <a-modal
      v-model="feedbackVisible"
      title="提交问题反馈"
      :confirm-loading="feedbackSaving"
      ok-text="提交"
      @ok="submitFeedback"
    >
      <a-form layout="vertical">
        <a-row :gutter="12">
          <a-col :span="12">
            <a-form-item label="来源">
              <a-select v-model="feedbackForm.source">
                <a-select-option value="USER">用户</a-select-option>
                <a-select-option value="MODEL">模型</a-select-option>
                <a-select-option value="RAG">RAG 问答</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="严重程度">
              <a-select v-model="feedbackForm.severity">
                <a-select-option value="LOW">低</a-select-option>
                <a-select-option value="NORMAL">中</a-select-option>
                <a-select-option value="HIGH">高</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="标题" required>
          <a-input v-model="feedbackForm.title" placeholder="如：某条知识块答案错误" />
        </a-form-item>
        <a-form-item label="问题描述">
          <a-textarea
            v-model="feedbackForm.content"
            :rows="4"
            placeholder="样本/用例、期望结果、实际结果、复现方式等"
          />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import PageHead from '../components/PageHead.vue'
import annotationService from '../data/annotationService'
import { fmtDate, fileSize } from '../utils/format'

const RELEASE_TYPES = [
  { code: 'TRAINING', name: '训练集', color: 'blue' },
  { code: 'KNOWLEDGE', name: '知识库', color: 'cyan' },
  { code: 'EVAL', name: '评测集', color: 'purple' }
]

export default {
  name: 'CatalogView',
  components: { PageHead },
  data() {
    return {
      loading: false,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      filters: { keyword: '', releaseType: undefined },
      releaseTypes: RELEASE_TYPES,
      columns: [
        { title: '发布物', key: 'name', scopedSlots: { customRender: 'name' }, width: 260 },
        { title: '类型', dataIndex: 'releaseType', key: 'type', scopedSlots: { customRender: 'type' }, width: 100 },
        { title: '版本', key: 'version', scopedSlots: { customRender: 'version' }, width: 180 },
        { title: '样本数', dataIndex: 'itemCount', scopedSlots: { customRender: 'itemCount' }, width: 90 },
        { title: '发布时间', dataIndex: 'releasedTime', scopedSlots: { customRender: 'releasedTime' }, width: 150 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 120 }
      ],

      detailVisible: false,
      current: null,
      exports: [],
      exportColumns: [
        { title: '格式', dataIndex: 'format', width: 90 },
        { title: '文件大小', dataIndex: 'fileSize', scopedSlots: { customRender: 'size' }, width: 100 },
        { title: 'checksum', dataIndex: 'checksum', scopedSlots: { customRender: 'checksum' } },
        { title: '导出时间', dataIndex: 'createTime', width: 150 },
        { title: '下载', key: 'download', scopedSlots: { customRender: 'download' }, width: 80 }
      ],

      feedbackVisible: false,
      feedbackSaving: false,
      feedbackForm: { source: 'USER', severity: 'NORMAL', title: '', content: '' }
    }
  },
  created() {
    this.load()
  },
  methods: {
    fmtDate,
    fileSize,
    typeOf(code) {
      if (!code || typeof code !== 'string') return { name: '-', color: 'default' }
      return RELEASE_TYPES.find(t => t.code === code) || { name: code, color: 'default' }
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
        .catalogPage({
          keyword: this.filters.keyword,
          releaseType: this.filters.releaseType,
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
    openDetail(record) {
      this.current = record
      this.detailVisible = true
      this.exports = []
      annotationService.catalogDetail(record.id).then(res => {
        const data = res.data || {}
        this.current = data.release || record
        this.exports = data.exports || []
      })
    },
    downloadUrl(record) {
      return '/an-files/' + record.filePath
    },
    openFeedback() {
      this.feedbackForm = { source: 'USER', severity: 'NORMAL', title: '', content: '' }
      this.feedbackVisible = true
    },
    submitFeedback() {
      if (!this.feedbackForm.title || !this.feedbackForm.title.trim()) {
        this.$message.warning('请填写反馈标题')
        return
      }
      if (!this.current) return
      this.feedbackSaving = true
      annotationService
        .feedbackCreate({
          releaseId: this.current.id,
          datasetId: this.current.datasetId,
          source: this.feedbackForm.source,
          severity: this.feedbackForm.severity,
          title: this.feedbackForm.title,
          content: this.feedbackForm.content
        })
        .then(() => {
          this.$message.success('反馈已提交')
          this.feedbackVisible = false
        })
        .finally(() => {
          this.feedbackSaving = false
        })
    }
  }
}
</script>

<style scoped>
.ca-name {
  font-weight: 600;
  color: var(--an-ink);
}
.ca-code {
  margin-top: 2px;
  font-size: 12px;
  color: var(--an-muted);
}
.ca-pager {
  display: flex;
  justify-content: flex-end;
  padding-top: 14px;
}
.ca-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--an-line-soft);
}
.ca-detail-name {
  font-size: 18px;
  font-weight: 600;
  color: var(--an-ink);
}
.ca-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
  margin-top: 14px;
}
.ca-grid > div {
  padding: 10px 12px;
  background: #f8fafc;
  border: 1px solid var(--an-line-soft);
  border-radius: 8px;
}
.ca-grid span {
  display: block;
  font-size: 12px;
  color: var(--an-muted);
}
.ca-grid b {
  display: block;
  margin-top: 4px;
  color: var(--an-ink);
}
.ca-report {
  max-height: 220px;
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
.ca-checksum {
  font-size: 11px;
  word-break: break-all;
}
.ca-feedback {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--an-line-soft);
  font-size: 12px;
}
</style>
