<template>
  <div class="an-page">
    <PageHead title="质检中心" subtitle="逐条核对标注结果：通过后进入验收，驳回后标注员可返修重提">
      <template #extra>
        <a-button icon="reload" :loading="loading" @click="reloadAll">刷新队列</a-button>
      </template>
    </PageHead>

    <div class="an-kpi-grid">
      <StatCard label="待质检" :value="stats.pending || 0" icon="audit" color="#7c3aed" hint="按提交时间先到先审" />
      <StatCard label="今日通过" :value="stats.passToday || 0" icon="check-circle" color="#059669" />
      <StatCard label="今日驳回" :value="stats.rejectToday || 0" icon="close-circle" color="#dc2626" />
      <StatCard label="累计合格率" :value="stats.passRate || 0" suffix="%" icon="percentage" color="#2563eb" />
    </div>

    <div class="qc-layout">
      <aside class="qc-list an-card">
        <div class="qc-list-head">
          <span>待质检队列</span>
          <a-tag color="purple">{{ total }}</a-tag>
        </div>
        <div class="qc-search">
          <a-input-search v-model="keyword" placeholder="任务 / 文件 / 标注员" size="small" @search="reloadList" />
        </div>
        <a-spin :spinning="loading">
          <div class="qc-list-body">
            <div
              v-for="it in list"
              :key="it.id"
              class="qc-item"
              :class="{ active: current && current.id === it.id }"
              @click="selectItem(it)"
            >
              <div class="qc-item-top">
                <span class="qc-item-task">{{ it.taskName }}</span>
                <span class="qc-item-no">#{{ it.itemNo }}</span>
              </div>
              <div class="qc-item-sub">
                <a-icon type="user" /> {{ it.assigneeName || it.assigneeId }}
                <span class="qc-item-dot">·</span>
                {{ fmtDate(it.submitTime) }}
              </div>
              <div class="qc-item-tags">
                <a-tag :color="typeOf(it.dataType).color" class="qc-mini-tag">
                  {{ typeOf(it.dataType).name }}
                </a-tag>
                <a-tag class="qc-mini-tag" color="orange">v{{ it.versionNo }}</a-tag>
              </div>
            </div>
            <a-empty v-if="!list.length && !loading" description="队列已清空" :image-style="{ height: '48px' }" />
          </div>
        </a-spin>
        <div class="qc-list-foot">
          <a-pagination
            :current="pageNum"
            :page-size="pageSize"
            :total="total"
            size="small"
            simple
            @change="onPageChange"
          />
        </div>
      </aside>

      <main class="qc-detail an-card">
        <template v-if="current">
          <div class="qc-detail-head">
            <div>
              <div class="qc-detail-title">
                {{ current.taskName }}
                <span class="qc-item-no">#{{ current.itemNo }}</span>
              </div>
              <div class="qc-detail-sub">
                <span class="an-mono">{{ current.taskCode }}</span>
                <span class="qc-item-dot">·</span>
                {{ current.templateName }}
                <span class="qc-item-dot">·</span>
                标注员 {{ current.assigneeName || current.assigneeId }}
                <span class="qc-item-dot">·</span>
                第 {{ current.versionNo }} 版 · {{ fmtDate(current.submitTime) }}
              </div>
            </div>
            <StatusTag type="item" :code="current.status" />
          </div>

          <div class="qc-preview">
            <!-- 图片 -->
            <template v-if="current.taskType === 'FORM'">
              <FormAnnotator :schema="schema" :value="resultFields" :readonly="true" />
            </template>
            <template v-else-if="current.dataType === 'IMAGE'">
              <ImageAnnotator
                v-if="current.taskType === 'BBOX'"
                :src="current.fileUrl"
                :labels="labels"
                :boxes="boxes"
                :readonly="true"
              />
              <PolygonAnnotator
                v-else-if="current.taskType === 'SEG'"
                :src="current.fileUrl"
                :labels="labels"
                :shapes="resultShapes"
                :readonly="true"
              />
              <div v-else class="qc-img-cls">
                <img :src="current.fileUrl" class="qc-img" />
                <div class="qc-cls-side">
                  <div class="qc-label-title">标注结果</div>
                  <a-tag v-for="l in resultLabels" :key="l" :color="colorOf(l)" class="qc-result-tag">
                    {{ nameOf(l) }}
                  </a-tag>
                  <div v-if="!resultLabels.length" class="an-muted">未选择标签</div>
                </div>
              </div>
            </template>

            <!-- 文本 -->
            <template v-else-if="current.dataType === 'TEXT'">
              <div v-if="current.taskType === 'CLS'" class="qc-text-block">
                <div class="qc-label-title">样本文本</div>
                <div class="qc-text">{{ current.content }}</div>
                <div class="qc-label-title" style="margin-top: 14px">标注结果</div>
                <div>
                  <a-tag v-for="l in resultLabels" :key="l" :color="colorOf(l)" class="qc-result-tag">
                    {{ nameOf(l) }}
                  </a-tag>
                  <span v-if="!resultLabels.length" class="an-muted">未选择标签</span>
                </div>
                <div v-if="resultReason" class="qc-reason">理由：{{ resultReason }}</div>
              </div>
              <div v-else class="qc-text-block">
                <div class="qc-label-title">样本文本（实体高亮）</div>
                <div class="qc-text">
                  <span
                    v-for="(seg, i) in nerSegments"
                    :key="i"
                    :class="{ 'qc-entity': !!seg.entity }"
                    :style="seg.entity ? { background: colorOf(seg.entity.label) + '22', borderBottom: '2px solid ' + colorOf(seg.entity.label) } : {}"
                  >{{ seg.text }}</span>
                </div>
                <div class="qc-entity-list">
                  <span v-for="(e, i) in resultEntities" :key="i" class="qc-entity-chip">
                    <b :style="{ color: colorOf(e.label) }">{{ nameOf(e.label) }}</b>
                    {{ e.text }}
                  </span>
                </div>
              </div>
            </template>

            <!-- 音频 -->
            <template v-else-if="current.dataType === 'AUDIO'">
              <audio v-if="current.fileUrl" :src="current.fileUrl" controls class="qc-audio"></audio>
              <div v-else class="qc-nofile">样本未附带音频文件</div>
              <div class="qc-text-block" style="margin-top: 12px">
                <div class="qc-label-title">转写文本</div>
                <div class="qc-text">{{ resultTranscript || '（未填写）' }}</div>
                <div v-if="resultSegments.length" class="qc-seg-list">
                  <div v-for="(s, i) in resultSegments" :key="i" class="qc-seg">
                    <span class="an-mono">{{ Number(s.start).toFixed(1) }}s - {{ Number(s.end).toFixed(1) }}s</span>
                    <a-tag :color="colorOf(s.speaker)" class="qc-mini-tag">{{ nameOf(s.speaker) }}</a-tag>
                    <span>{{ s.text || '（空）' }}</span>
                  </div>
                </div>
              </div>
            </template>

            <!-- 视频 -->
            <template v-else>
              <video v-if="current.fileUrl" :src="current.fileUrl" controls class="qc-video"></video>
              <div v-else class="qc-nofile">样本未附带视频文件</div>
              <div class="qc-tag-list">
                <a-tag v-for="(t, i) in resultTags" :key="i" :color="colorOf(t.label)" class="qc-result-tag">
                  {{ Number(t.time).toFixed(1) }}s · {{ nameOf(t.label) }}
                </a-tag>
                <span v-if="!resultTags.length" class="an-muted">暂无时间点标签</span>
              </div>
            </template>
          </div>

          <div class="qc-form">
            <div class="qc-form-title">质检裁决</div>
            <div class="qc-form-row">
              <span class="qc-form-label">评分</span>
              <a-input-number v-model="review.score" :min="0" :max="100" style="width: 120px" />
              <span class="qc-form-label" style="margin-left: 18px">问题类型</span>
              <a-select v-model="review.issueType" style="width: 150px">
                <a-select-option value="NONE">无问题</a-select-option>
                <a-select-option v-for="t in issueTypes" :key="t" :value="t">{{ t }}</a-select-option>
              </a-select>
            </div>
            <a-textarea
              v-model="review.remark"
              :rows="2"
              placeholder="质检意见：通过可写亮点，驳回必须写清问题与修改建议"
              class="qc-remark"
            />
            <div class="qc-actions">
              <span class="qc-note">
                <a-icon type="info-circle" /> 不可质检本人标注的任务包
              </span>
              <a-button icon="close-circle" class="qc-reject-btn" :loading="reviewing" @click="doReview('REJECT')">
                驳回返修
              </a-button>
              <a-button type="primary" icon="check-circle" :loading="reviewing" @click="doReview('PASS')">
                通过
              </a-button>
            </div>
          </div>

          <div class="qc-history">
            <div class="qc-form-title">历史质检</div>
            <div v-if="records.length" class="qc-history-list">
              <div v-for="r in records" :key="r.id" class="qc-history-item">
                <a-tag :color="r.qcResult === 'PASS' ? 'green' : 'red'" class="qc-mini-tag">
                  {{ r.qcResult === 'PASS' ? '通过' : '驳回' }}
                </a-tag>
                <span class="qc-history-user">{{ r.qcUserName }}</span>
                <span class="qc-history-time">{{ fmtDate(r.createTime) }}</span>
                <span class="qc-history-remark">{{ r.remark || '-' }}</span>
              </div>
            </div>
            <div v-else class="an-muted">暂无历史记录</div>
          </div>
        </template>
        <div v-else class="qc-empty">
          <a-empty description="从左侧队列选择一条标注结果开始质检" />
        </div>
      </main>
    </div>
  </div>
</template>

<script>
import PageHead from '../components/PageHead.vue'
import StatCard from '../components/StatCard.vue'
import StatusTag from '../components/StatusTag.vue'
import ImageAnnotator from '../components/ImageAnnotator.vue'
import FormAnnotator from '../components/FormAnnotator.vue'
import PolygonAnnotator from '../components/PolygonAnnotator.vue'
import annotationService from '../data/annotationService'
import { ISSUE_TYPES, typeMeta } from '../utils/constants'
import { fmtDate, parseJson } from '../utils/format'

export default {
  name: 'QcView',
  components: { PageHead, StatCard, StatusTag, ImageAnnotator, FormAnnotator, PolygonAnnotator },
  data() {
    return {
      loading: false,
      stats: {},
      list: [],
      total: 0,
      pageNum: 1,
      pageSize: 8,
      keyword: '',
      current: null,
      schema: {},
      result: {},
      records: [],
      review: { score: 90, issueType: 'NONE', remark: '' },
      reviewing: false,
      issueTypes: ISSUE_TYPES
    }
  },
  computed: {
    labels() {
      return this.schema.labels || []
    },
    boxes() {
      return this.result.boxes || []
    },
    resultLabels() {
      return this.result.labels || []
    },
    resultReason() {
      return this.result.reason || ''
    },
    resultEntities() {
      return this.result.entities || []
    },
    resultFields() {
      return this.result.fields || {}
    },
    resultShapes() {
      return this.result.shapes || []
    },
    resultTranscript() {
      return this.result.transcript || ''
    },
    resultSegments() {
      return this.result.segments || []
    },
    resultTags() {
      return this.result.tags || []
    },
    nerSegments() {
      const text = (this.current && this.current.content) || ''
      const list = (this.resultEntities || [])
        .filter(e => Number(e.start) >= 0 && Number(e.end) <= text.length && Number(e.end) > Number(e.start))
        .slice()
        .sort((a, b) => a.start - b.start)
      const out = []
      let cursor = 0
      for (const e of list) {
        if (e.start < cursor) continue
        if (e.start > cursor) out.push({ text: text.slice(cursor, e.start) })
        out.push({ text: text.slice(e.start, e.end), entity: e })
        cursor = e.end
      }
      if (cursor < text.length) out.push({ text: text.slice(cursor) })
      return out
    }
  },
  created() {
    this.loadStats()
    this.loadList()
  },
  methods: {
    typeOf(code) {
      return typeMeta(code)
    },
    fmtDate,
    colorOf(key) {
      const l = this.labels.find(x => x.key === key)
      return l ? l.color : '#2563eb'
    },
    nameOf(key) {
      const l = this.labels.find(x => x.key === key)
      return l ? l.name : key
    },
    reloadAll() {
      this.loadStats()
      this.reloadList()
    },
    reloadList() {
      this.pageNum = 1
      this.loadList()
    },
    loadStats() {
      annotationService.qcStats().then(res => {
        this.stats = res.data || {}
      })
    },
    loadList() {
      this.loading = true
      annotationService
        .qcPending({ keyword: this.keyword, pageNum: this.pageNum, pageSize: this.pageSize })
        .then(res => {
          this.list = (res.data && res.data.items) || []
          this.total = (res.data && res.data.total) || 0
          if (this.current && !this.list.some(x => x.id === this.current.id)) {
            this.current = null
          }
          if (!this.current && this.list.length) {
            this.selectItem(this.list[0])
          }
        })
        .finally(() => {
          this.loading = false
        })
    },
    onPageChange(page) {
      this.pageNum = page
      this.loadList()
    },
    selectItem(item) {
      this.current = item
      this.review = { score: 90, issueType: 'NONE', remark: '' }
      annotationService.qcItem(item.id).then(res => {
        this.current = res.data
        this.schema = parseJson(res.data.schemaJson) || {}
        this.result = parseJson(res.data.resultJson) || {}
      })
      annotationService.qcRecords(item.id).then(res => {
        this.records = res.data || []
      })
    },
    doReview(result) {
      if (!this.current) return
      if (result === 'REJECT' && !this.review.remark.trim()) {
        this.$message.warning('驳回必须填写问题说明')
        return
      }
      this.reviewing = true
      annotationService
        .qcReview(this.current.id, {
          result,
          score: this.review.score,
          issueType: this.review.issueType,
          remark: this.review.remark
        })
        .then(() => {
          this.$message.success(result === 'PASS' ? '已通过，进入待验收' : '已驳回，标注员可返修')
          this.current = null
          this.loadStats()
          this.loadList()
        })
        .finally(() => {
          this.reviewing = false
        })
    }
  }
}
</script>

<style scoped>
.qc-layout {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}
.qc-list {
  width: 330px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  max-height: calc(100vh - 340px);
  min-height: 420px;
}
.qc-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px;
  border-bottom: 1px solid var(--an-line-soft);
  font-size: 13px;
  font-weight: 600;
  color: var(--an-ink);
}
.qc-search {
  padding: 10px 12px;
  border-bottom: 1px solid var(--an-line-soft);
}
.qc-list-body {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}
.qc-item {
  padding: 10px 12px;
  border-radius: 8px;
  cursor: pointer;
  border: 1px solid transparent;
  transition: all 0.15s;
  margin-bottom: 6px;
}
.qc-item:hover {
  background: #f8fafc;
}
.qc-item.active {
  background: #eff6ff;
  border-color: #bfdbfe;
}
.qc-item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.qc-item-task {
  font-size: 13px;
  font-weight: 500;
  color: var(--an-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.qc-item-no {
  font-size: 11px;
  color: #94a3b8;
  flex-shrink: 0;
}
.qc-item-sub {
  margin-top: 4px;
  font-size: 11.5px;
  color: var(--an-muted);
}
.qc-item-dot {
  margin: 0 4px;
  color: #cbd5e1;
}
.qc-item-tags {
  margin-top: 6px;
}
.qc-mini-tag {
  border: none;
  font-size: 10.5px;
  line-height: 17px;
  padding: 0 6px;
  margin: 0 4px 0 0;
}
.qc-list-foot {
  padding: 8px 12px;
  border-top: 1px solid var(--an-line-soft);
  text-align: right;
}
.qc-detail {
  flex: 1;
  min-width: 0;
  padding: 18px 20px;
}
.qc-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--an-line-soft);
}
.qc-detail-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--an-ink);
}
.qc-detail-sub {
  margin-top: 5px;
  font-size: 12px;
  color: var(--an-muted);
}
.qc-preview {
  padding: 14px 0;
  border-bottom: 1px solid var(--an-line-soft);
}
.qc-img-cls {
  display: flex;
  gap: 16px;
}
.qc-img {
  flex: 1;
  min-width: 0;
  width: 100%;
  border-radius: 8px;
}
.qc-cls-side {
  width: 200px;
  flex-shrink: 0;
}
.qc-label-title {
  font-size: 12px;
  color: var(--an-muted);
  margin-bottom: 8px;
}
.qc-result-tag {
  border: none;
  margin-bottom: 4px;
}
.qc-text-block {
  padding: 14px 16px;
  background: #f8fafc;
  border-radius: 8px;
}
.qc-text {
  font-size: 14px;
  line-height: 1.9;
  color: var(--an-ink);
  white-space: pre-wrap;
}
.qc-reason {
  margin-top: 10px;
  font-size: 12.5px;
  color: var(--an-muted);
}
.qc-entity-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}
.qc-entity-chip {
  padding: 4px 10px;
  border-radius: 6px;
  background: #fff;
  border: 1px solid var(--an-line);
  font-size: 12px;
}
.qc-entity-chip b {
  margin-right: 4px;
}
.qc-audio {
  width: 100%;
}
.qc-video {
  width: 100%;
  max-height: 320px;
  border-radius: 8px;
  background: #000;
}
.qc-nofile {
  padding: 24px;
  text-align: center;
  color: var(--an-muted);
  background: #f8fafc;
  border-radius: 8px;
  font-size: 13px;
}
.qc-seg-list {
  margin-top: 10px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.qc-seg {
  font-size: 12.5px;
  color: var(--an-text);
  display: flex;
  align-items: center;
  gap: 8px;
}
.qc-tag-list {
  margin-top: 10px;
}
.qc-form {
  padding: 14px 0;
  border-bottom: 1px solid var(--an-line-soft);
}
.qc-form-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--an-ink);
  margin-bottom: 10px;
}
.qc-form-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
  flex-wrap: wrap;
}
.qc-form-label {
  font-size: 12.5px;
  color: var(--an-muted);
}
.qc-remark {
  margin-bottom: 10px;
}
.qc-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
}
.qc-note {
  margin-right: auto;
  font-size: 11.5px;
  color: #94a3b8;
}
.qc-reject-btn {
  color: #dc2626;
  border-color: #fecaca;
}
.qc-reject-btn:hover {
  color: #fff;
  background: #dc2626;
  border-color: #dc2626;
}
.qc-history {
  padding-top: 14px;
}
.qc-history-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.qc-history-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  color: var(--an-muted);
  padding: 6px 10px;
  background: #f8fafc;
  border-radius: 6px;
}
.qc-history-user {
  color: var(--an-text);
}
.qc-history-time {
  color: #94a3b8;
}
.qc-history-remark {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.qc-empty {
  padding: 100px 0;
}
@media (max-width: 1300px) {
  .qc-layout {
    flex-direction: column;
  }
  .qc-list {
    width: 100%;
    max-height: 320px;
  }
}
</style>
