<!--
  ResultDetailView —— 成果详情（动态字段 + 附件按材料类别分组）
  由列表页 @navigate 携带 resultId 进入（pageParams.resultId）
-->
<template>
  <div class="page-wrap">
    <a-empty v-if="!resultId" description="请从成果列表选择一条成果查看详情">
      <a-button type="primary" @click="$emit('navigate', { path: 'result-list' })">去成果列表</a-button>
    </a-empty>

    <a-spin v-else :spinning="loading">
      <a-alert v-if="errorMsg" type="error" show-icon :message="errorMsg" class="mb-md">
        <a-button slot="action" size="small" type="link" @click="loadDetail">重试</a-button>
      </a-alert>

      <template v-if="detail">
        <!-- 头部 -->
        <div class="detail-header">
          <a-breadcrumb class="mb-sm">
            <a-breadcrumb-item @click="$emit('navigate', { path: 'result-list' })" style="cursor:pointer">成果共享</a-breadcrumb-item>
            <a-breadcrumb-item>{{ detail.categoryName || '成果' }}</a-breadcrumb-item>
            <a-breadcrumb-item>{{ detail.resultCode || detail.resultName || '-' }}</a-breadcrumb-item>
          </a-breadcrumb>

          <div class="detail-title-row">
            <h2 class="detail-title">{{ detail.resultName || '(未命名成果)' }}</h2>
            <a-tag :color="statusColor">{{ statusText }}</a-tag>
            <span class="detail-code">{{ detail.resultCode }}</span>
          </div>

          <div class="detail-actions">
            <a-button :disabled="!attachments.length" @click="downloadAll">
              <a-icon type="download" /> 下载全部附件
            </a-button>
            <a-button v-if="canUpload" @click="uploadVisible = true">
              <a-icon type="upload" /> 上传附件
            </a-button>
            <a-button @click="$emit('navigate', { path: 'result-list' })">
              <a-icon type="rollback" /> 返回列表
            </a-button>
          </div>
        </div>

        <!-- 基本信息（按 showInDetail 动态） -->
        <div class="detail-section">
          <div class="section-title">
            <span class="section-bar"></span>
            <span>基本信息</span>
          </div>

          <a-empty v-if="!detailDefs.length" description="该类成果尚未配置展示字段" />
          <a-descriptions v-else :column="2" bordered>
            <a-descriptions-item
              v-for="def in detailDefs"
              :key="def.fieldKey"
              :label="def.fieldName"
            >
              <!-- 多值 -->
              <template v-if="isMulti(def.fieldType)">
                <a-tag v-for="v in arrayOf(def.fieldKey)" :key="String(v)" class="cell-tag">
                  {{ labelFor(def, v) }}
                </a-tag>
                <span v-if="!arrayOf(def.fieldKey).length">-</span>
              </template>
              <!-- 选项型 -->
              <template v-else-if="def.fieldType === 'SELECT' || def.fieldType === 'USER' || def.fieldType === 'ORG'">
                {{ labelFor(def, values[def.fieldKey]) || '-' }}
              </template>
              <!-- 富文本 -->
              <span v-else-if="def.fieldType === 'RICH_TEXT'" v-html="richText(def)"></span>
              <template v-else>{{ display(def) }}</template>
            </a-descriptions-item>
          </a-descriptions>
        </div>

        <!-- 材料附件（按附件类字段 / 材料类别分组） -->
        <div class="detail-section">
          <div class="section-title">
            <span class="section-bar"></span>
            <span>材料附件</span>
          </div>

          <a-empty v-if="!attachmentGroups.length" description="暂无附件" />

          <div v-for="group in attachmentGroups" :key="group.fieldKey" class="attachment-group">
            <div class="attachment-group-title">
              <a-icon type="folder-open" />
              {{ group.materialName }}
              <a-tag>{{ group.items.length }}</a-tag>
            </div>

            <div v-for="att in group.items" :key="att.id" class="attachment-item">
              <a-icon :type="iconOf(att)" />
              <span class="attachment-name" :title="att.fileName">{{ att.fileName }}</span>
              <span class="attachment-meta">{{ formatSize(att.fileSize) }}</span>
              <span class="attachment-meta">{{ att.uploadBy || '' }}</span>
              <span class="attachment-meta">{{ att.uploadTime || '' }}</span>
              <a-button v-if="previewable(att)" type="link" size="small" @click="openPreview(att)">预览</a-button>
              <a-button type="link" size="small" @click="onDownload(att)">下载</a-button>
            </div>
          </div>
        </div>
      </template>
    </a-spin>

    <!-- 上传附件弹窗（管理端 / 允许用户上传时） -->
    <a-modal
      v-if="canUpload"
      title="上传附件"
      :visible="uploadVisible"
      :footer="null"
      :width="640"
      @cancel="uploadVisible = false"
    >
      <a-empty v-if="!attachmentFieldDefs.length" description="该类成果未配置附件类字段（材料类别）" />
      <template v-else>
        <div v-for="def in attachmentFieldDefs" :key="def.fieldKey" class="mb-lg">
          <AttachmentSlot
            :result-id="resultId"
            :field-key="def.fieldKey"
            :material-name="def.fieldName"
            @uploaded="loadDetail"
            @removed="loadDetail"
            @preview="openPreview"
          />
        </div>
      </template>
    </a-modal>

    <AttachmentPreviewDrawer
      :visible="previewVisible"
      :attachment="previewAttachment"
      @close="previewVisible = false"
    />
  </div>
</template>

<script>
import resultRecordService from '../data/resultRecordService'
import resultFieldDefService from '../data/resultFieldDefService'
import resultAttachmentService from '../data/resultAttachmentService'
import AttachmentSlot from '../components/AttachmentSlot.vue'
import AttachmentPreviewDrawer from '../components/AttachmentPreviewDrawer.vue'
import { normalizeFieldDef, isMultiValue, labelOf, formatSize, recordStatusLabel, recordStatusColor } from '../utils/fieldType'

export default {
  name: 'ResultDetailView',
  components: { AttachmentSlot, AttachmentPreviewDrawer },
  props: {
    pageParams: { type: Object, default: () => ({}) },
    platform: { type: String, default: 'business' }
  },
  data() {
    return {
      loading: false,
      errorMsg: '',
      detail: null,
      fieldDefs: [],
      values: {},
      valuesMap: {},
      attachments: [],
      optionsMap: {},
      uploadVisible: false,
      previewVisible: false,
      previewAttachment: null
    }
  },
  computed: {
    resultId() {
      const p = this.pageParams || {}
      return p.resultId || p.id || null
    },
    detailDefs() {
      return this.fieldDefs
        .filter(d => d.status === 'ENABLED' && d.showInDetail && d.fieldType !== 'ATTACHMENT')
        .sort((a, b) => a.sortNo - b.sortNo)
    },
    attachmentFieldDefs() {
      return this.fieldDefs
        .filter(d => d.status === 'ENABLED' && d.fieldType === 'ATTACHMENT')
        .sort((a, b) => a.sortNo - b.sortNo)
    },
    /**
     * 附件按 fieldKey（材料类别）分组；空 fieldKey / 未匹配到字段定义的归入「其它附件」兜底分组。
     * 数据源为平台 OSS（resultAttachmentService.listByResult，fieldKey=elementId），
     * 空 fieldKey 项（如历史数据或未指定槽位的附件）仍须出现，不丢弃、不抛错。
     */
    attachmentGroups() {
      const groups = []
      const byField = {}
      const list = Array.isArray(this.attachments) ? this.attachments : []
      list.forEach(att => {
        if (!att || typeof att !== 'object') return
        let key = ''
        try {
          key = (att.fieldKey === null || att.fieldKey === undefined) ? '' : String(att.fieldKey).trim()
        } catch (e) {
          key = ''
        }
        const bucket = key || '__OTHER__'
        if (!byField[bucket]) byField[bucket] = []
        byField[bucket].push(att)
      })
      Object.keys(byField).forEach(bucket => {
        const def = bucket === '__OTHER__'
          ? null
          : this.fieldDefs.find(d => d && d.fieldKey === bucket)
        groups.push({
          fieldKey: bucket,
          materialName: def ? def.fieldName : '其它附件',
          items: byField[bucket]
        })
      })
      return groups
    },
    canUpload() {
      if (this.platform === 'admin') return true
      const flag = this.detail && (this.detail.allowUserUpload || this.detail.categoryAllowUserUpload)
      return flag === '1' || flag === 1 || flag === true
    },
    statusText() {
      return this.detail ? recordStatusLabel(this.detail.status) : ''
    },
    statusColor() {
      // 兜底也要返回 ''：传 'default' 会被 antdv 当作自定义色，导致白字白底
      return this.detail ? recordStatusColor(this.detail.status) : ''
    }
  },
  watch: {
    resultId: {
      immediate: true,
      handler() { this.loadDetail() }
    }
  },
  methods: {
    formatSize,
    isMulti: isMultiValue,
    async loadDetail() {
      if (!this.resultId) return
      this.loading = true
      this.errorMsg = ''
      try {
        const data = await resultRecordService.getDetail(this.resultId)
        this.detail = data
        // 字段定义：后端详情接口（ResultRecordServiceImpl.detail）返回的键名是 fields，
        // 历史/兼容命名 fieldDefs、fieldDefinitions 一并识别。
        // ★ 之前只认 fieldDefs/fieldDefinitions，导致详情页永远拿不到字段定义，
        //   「基本信息」被误判为“该类成果尚未配置展示字段”。
        const defs = data.fieldDefs || data.fieldDefinitions || data.fields || []
        this.fieldDefs = (defs || []).map(normalizeFieldDef)
        if (!this.fieldDefs.length && data.categoryId) {
          // 兜底：详情接口未携带字段定义时，回退到分类字段接口
          try {
            this.fieldDefs = await resultFieldDefService.listByCategory(data.categoryId)
          } catch (e) {
            this.fieldDefs = []
          }
        }
        this.valuesMap = data.valuesMap || data.values || {}
        this.values = this.valuesMap
        // 附件：主链路走平台 OSS（与 AttachmentSlot 同一数据源），
        // OSS 调用异常或返回空时才回退到详情接口的旧形态。
        // 兜底单独 try/catch，确保 OSS 失败不会冒泡到外层 catch（否则 detail 置 null、整页白屏）。
        let atts = []
        try {
          atts = (await resultAttachmentService.listByResult(this.resultId)) || []
        } catch (ossErr) {
          atts = []
        }
        if (!atts.length) {
          // 兜底：兼容详情接口 attachments / attachmentList / attachmentsByField 三种旧形态
          const legacy = data.attachments || data.attachmentList || []
          if (legacy.length) {
            atts = legacy
          } else if (data.attachmentsByField) {
            Object.keys(data.attachmentsByField).forEach(k => {
              (data.attachmentsByField[k] || []).forEach(a => atts.push({ ...a, fieldKey: a.fieldKey || k }))
            })
          }
        }
        this.attachments = atts
        this.optionsMap = data.optionsMap || {}
      } catch (e) {
        this.detail = null
        this.errorMsg = '成果详情加载失败'
      } finally {
        this.loading = false
      }
    },
    valueOf(fieldKey) {
      if (this.valuesMap && this.valuesMap[fieldKey] !== undefined) return this.valuesMap[fieldKey]
      return this.detail ? this.detail[fieldKey] : ''
    },
    arrayOf(fieldKey) {
      const v = this.valueOf(fieldKey)
      if (Array.isArray(v)) return v
      if (v === null || v === undefined || v === '') return []
      return String(v).split(',').filter(Boolean)
    },
    labelFor(def, value) {
      return labelOf(def, value, this.optionsMap)
    },
    display(def) {
      const v = this.valueOf(def.fieldKey)
      if (v === null || v === undefined || v === '') return '-'
      return v
    },
    richText(def) {
      const v = this.valueOf(def.fieldKey)
      return v || '-'
    },
    openPreview(att) {
      this.previewAttachment = att
      this.previewVisible = true
    },
    onDownload(att) {
      resultAttachmentService.download(att.id, att.fileName)
    },
    downloadAll() {
      this.attachments.forEach((att, i) => {
        setTimeout(() => resultAttachmentService.download(att.id, att.fileName), i * 300)
      })
    },
    previewable(att) {
      return resultAttachmentService.isPreviewable(att)
    },
    iconOf(att) {
      const kind = resultAttachmentService.previewKind(att)
      if (kind === 'pdf') return 'file-pdf'
      if (kind === 'image') return 'file-image'
      return 'file'
    },
    reload() {
      this.loadDetail()
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.cell-tag {
  margin: 0 4px 2px 0;
}
</style>
