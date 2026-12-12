<template>
  <div class="an-page ws-page">
    <PageHead
      :title="item ? item.taskName : '标注工作台'"
      :subtitle="item ? `任务包 #${item.itemNo} · ${item.templateName || ''} · ${taskTypeName(item.taskType)}` : '正在载入任务包…'"
    >
      <template #extra>
        <a-button icon="arrow-left" @click="goMyTasks">返回我的任务</a-button>
        <a-button icon="reload" :disabled="!item" @click="reload">重新加载</a-button>
      </template>
    </PageHead>

    <a-spin :spinning="loading">
      <div v-if="item" class="ws-layout">
        <div class="ws-main">
          <div class="ws-toolbar an-card">
            <div class="ws-toolbar-left">
              <StatusTag type="item" :code="item.status" />
              <span class="ws-timer"><a-icon type="clock-circle" /> {{ elapsedText }}</span>
              <span v-if="item.submitCount" class="ws-count">已提交 {{ item.submitCount }} 次</span>
              <span v-if="readonly" class="ws-readonly">
                <a-icon type="lock" /> 当前状态不可编辑
              </span>
            </div>
            <div class="ws-toolbar-right">
              <a-button icon="save" :disabled="readonly" :loading="saving" @click="saveDraft">
                保存草稿
              </a-button>
              <a-button
                type="primary"
                icon="check-circle"
                :disabled="readonly"
                :loading="submitting"
                @click="submit"
              >
                提交标注
              </a-button>
            </div>
          </div>

          <div class="ws-canvas an-card">
            <ImageAnnotator
              v-if="item.dataType === 'IMAGE' && item.taskType === 'BBOX'"
              :src="item.fileUrl"
              :labels="labels"
              :boxes="model.boxes"
              :readonly="readonly"
              @input="onBoxes"
            />

            <PolygonAnnotator
              v-else-if="item.dataType === 'IMAGE' && item.taskType === 'SEG'"
              :src="item.fileUrl"
              :labels="labels"
              :shapes="model.shapes"
              :readonly="readonly"
              @input="onShapes"
            />

            <div v-else-if="item.dataType === 'IMAGE'" class="ws-img-cls">
              <img :src="item.fileUrl" class="ws-img" />
              <div class="ws-cls-panel">
                <div class="ws-cls-title">选择分类标签</div>
                <div class="ws-cls-labels">
                  <button
                    v-for="l in labels"
                    :key="l.key"
                    class="ws-cls-chip"
                    :class="{ active: model.labels.indexOf(l.key) !== -1 }"
                    :style="chipStyle(l)"
                    @click="toggleCls(l)"
                  >{{ l.name }}</button>
                </div>
                <div class="ws-cls-tip">点击标签切换选中，支持单选/多选（由模板 rules.multi 决定）</div>
              </div>
            </div>

            <FormAnnotator
              v-else-if="item.taskType === 'FORM'"
              :schema="schema"
              :value="model.fields"
              :readonly="readonly"
              :item-id="item.id"
              @input="onFormModel"
            />

            <TextAnnotator
              v-else-if="item.dataType === 'TEXT'"
              :content="item.content"
              :task-type="item.taskType"
              :labels="labels"
              :value="model"
              :readonly="readonly"
              :multi="multi"
              @input="onTextModel"
            />

            <AudioAnnotator
              v-else-if="item.dataType === 'AUDIO'"
              :src="item.fileUrl"
              :file-name="item.fileName"
              :labels="labels"
              :value="model"
              :readonly="readonly"
              @input="onModel"
            />

            <VideoAnnotator
              v-else-if="item.dataType === 'VIDEO'"
              :src="item.fileUrl"
              :labels="labels"
              :value="model"
              :readonly="readonly"
              @input="onModel"
            />

            <a-empty v-else description="暂不支持的题型" />
          </div>

          <!-- 模板扩展字段 -->
          <div v-if="extraFields.length" class="ws-fields an-card">
            <div class="ws-fields-title">补充信息</div>
            <div class="ws-fields-grid">
              <div v-for="f in extraFields" :key="f.key" class="ws-field">
                <div class="ws-field-label">{{ f.name }}</div>
                <a-radio-group
                  v-if="f.type === 'radio'"
                  :value="model.fields[f.key]"
                  :disabled="readonly"
                  @change="e => setField(f.key, e.target.value)"
                >
                  <a-radio v-for="opt in f.options || []" :key="opt" :value="opt">{{ opt }}</a-radio>
                </a-radio-group>
                <a-select
                  v-else-if="f.type === 'select'"
                  :value="model.fields[f.key]"
                  :disabled="readonly"
                  style="width: 100%"
                  @change="v => setField(f.key, v)"
                >
                  <a-select-option v-for="opt in f.options || []" :key="opt" :value="opt">{{ opt }}</a-select-option>
                </a-select>
                <a-textarea
                  v-else-if="f.type === 'textarea'"
                  :value="model.fields[f.key]"
                  :rows="2"
                  :disabled="readonly"
                  :max-length="f.maxLength || 500"
                  @change="e => setField(f.key, e.target.value)"
                />
                <a-input
                  v-else
                  :value="model.fields[f.key]"
                  :disabled="readonly"
                  @change="e => setField(f.key, e.target.value)"
                />
              </div>
            </div>
          </div>
        </div>

        <aside class="ws-side">
          <div class="an-card ws-side-card">
            <div class="ws-side-title">任务说明</div>
            <div class="ws-info-row"><span>任务编号</span><b class="an-mono">{{ item.taskCode }}</b></div>
            <div class="ws-info-row"><span>标注模板</span><b>{{ item.templateName }}</b></div>
            <div class="ws-info-row"><span>数据集</span><b>{{ item.datasetName }}</b></div>
            <div class="ws-info-row"><span>数据类型</span><b>{{ typeOf(item.dataType).name }}</b></div>
            <div class="ws-info-row"><span>任务包</span><b>#{{ item.itemNo }}</b></div>
            <div class="ws-info-row"><span>截止时间</span><b>{{ fmtDate(item.deadline) }}</b></div>
            <div class="ws-req">{{ item.requirement || '暂无额外要求' }}</div>
          </div>

          <div v-if="item.status === 'QC_REJECTED'" class="an-card ws-side-card ws-reject">
            <div class="ws-side-title">质检驳回</div>
            <p class="ws-reject-text">{{ item.qcRemark || '未填写驳回原因' }}</p>
            <p class="ws-reject-sub">修改后重新提交会生成新版本，历史版本仍保留。</p>
          </div>

          <div class="an-card ws-side-card">
            <div class="ws-side-title">标注提示</div>
            <ul class="ws-tips">
              <li v-for="(tip, i) in tips" :key="i">{{ tip }}</li>
            </ul>
          </div>

          <div class="an-card ws-side-card ws-summary">
            <div class="ws-side-title">本次产出</div>
            <div class="ws-summary-row">
              <span>预估积分</span>
              <b class="ws-point">+{{ fmtPoints(item.pointAmount) }}</b>
            </div>
            <div class="ws-summary-row">
              <span>计价</span>
              <b>¥{{ fmtMoney(item.priceAmount) }}</b>
            </div>
            <div class="ws-summary-hint">验收通过后自动计入积分账户</div>
          </div>
        </aside>
      </div>

      <a-empty v-else description="没有可处理的任务包，先去任务广场领取吧">
        <a-button type="primary" @click="$emit('navigate', { platform: 'business', menu: 'task-market' })">
          去任务广场
        </a-button>
      </a-empty>
    </a-spin>
  </div>
</template>

<script>
import PageHead from '../components/PageHead.vue'
import StatusTag from '../components/StatusTag.vue'
import ImageAnnotator from '../components/ImageAnnotator.vue'
import TextAnnotator from '../components/TextAnnotator.vue'
import AudioAnnotator from '../components/AudioAnnotator.vue'
import VideoAnnotator from '../components/VideoAnnotator.vue'
import FormAnnotator from '../components/FormAnnotator.vue'
import PolygonAnnotator from '../components/PolygonAnnotator.vue'
import annotationService from '../data/annotationService'
import { typeMeta, taskTypeName } from '../utils/constants'
import { fmtDate, fmtMoney, fmtPoints, parseJson } from '../utils/format'

function emptyModel(taskType) {
  if (taskType === 'BBOX') return { boxes: [], fields: {} }
  if (taskType === 'CLS') return { labels: [], reason: '', fields: {} }
  if (taskType === 'NER') return { entities: [], fields: {} }
  if (taskType === 'TRANSCRIPT') return { transcript: '', segments: [] }
  if (taskType === 'FRAME_TAG') return { tags: [], remark: '' }
  if (taskType === 'FORM') return { fields: {} }
  if (taskType === 'SEG') return { shapes: [], fields: {} }
  return {}
}

export default {
  name: 'WorkspaceView',
  components: { PageHead, StatusTag, ImageAnnotator, TextAnnotator, AudioAnnotator, VideoAnnotator, FormAnnotator, PolygonAnnotator },
  props: {
    query: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      loading: false,
      loadingDetail: false,
      saving: false,
      submitting: false,
      item: null,
      model: {},
      schema: { labels: [], fields: [], rules: {} },
      startedAt: Date.now(),
      timer: null,
      elapsed: 0
    }
  },
  computed: {
    labels() {
      return this.schema.labels || []
    },
    fields() {
      return this.schema.fields || []
    },
    extraFields() {
      // FORM 的字段由 FormAnnotator 统一渲染
      if (this.item && this.item.taskType === 'FORM') {
        return []
      }
      // CLS 的 reason 由 TextAnnotator 承担，避免重复渲染
      if (this.item && this.item.taskType === 'CLS') {
        return this.fields.filter(f => f.key !== 'reason')
      }
      return this.fields
    },
    multi() {
      return !!(this.schema.rules && this.schema.rules.multi)
    },
    readonly() {
      if (!this.item) return true
      return ['CLAIMED', 'ANNOTATING', 'QC_REJECTED'].indexOf(this.item.status) === -1
    },
    elapsedText() {
      const s = this.elapsed
      const mm = String(Math.floor(s / 60)).padStart(2, '0')
      const ss = String(s % 60).padStart(2, '0')
      return `${mm}:${ss}`
    },
    tips() {
      const t = this.item
      if (!t) return []
      if (t.taskType === 'BBOX') {
        return ['拖拽框选目标，框越贴合越好', '每个目标单独一个框，禁止框整张图', '遮挡超过 70% 的目标不标注']
      }
      if (t.taskType === 'CLS') {
        return ['只选一个最符合的标签（模板开启多选时除外）', '理由用于质检复核，建议填写关键依据', '拿不准时按主要情绪判断']
      }
      if (t.taskType === 'NER') {
        return ['先拖选文字，再点击右侧实体类型', '同一片段只保留一个实体', '时间、机构等边界要完整']
      }
      if (t.taskType === 'TRANSCRIPT') {
        return ['按说话人切分区间，时间点尽量准确', '听不清的内容用「（听不清）」占位', '数字、专有名词需人工校对']
      }
      if (t.taskType === 'SEG') {
        return ['沿缺陷边界逐点单击，回到起点或点「闭合」', '多边形尽量贴合边界，不要框住正常区域', '可切换「平移」查看细节，滚轮缩放']
      }
      if (t.taskType === 'FORM') {
        return ['点击「从文档提取」按字段坐标预填', '逐个核对日期、编号、枚举与签名', '不确定的字段留空并在备注说明']
      }
      return ['播放到目标画面后点击标签记录时间点', '备注里补充事件描述', '同一时间点可打多个标签']
    }
  },
  watch: {
    'query.itemId': {
      handler(val) {
        if (val) this.load(val)
      }
    }
  },
  created() {
    const itemId = this.query && this.query.itemId
    if (itemId) {
      this.load(itemId)
    } else {
      this.loadNext()
    }
    this.timer = setInterval(() => {
      this.elapsed = Math.floor((Date.now() - this.startedAt) / 1000)
    }, 1000)
  },
  beforeDestroy() {
    if (this.timer) clearInterval(this.timer)
  },
  methods: {
    typeOf(code) {
      return typeMeta(code)
    },
    taskTypeName,
    fmtDate,
    fmtMoney,
    fmtPoints,
    chipStyle(l) {
      const active = this.model.labels && this.model.labels.indexOf(l.key) !== -1
      return {
        borderColor: l.color,
        background: active ? l.color : '#fff',
        color: active ? '#fff' : l.color
      }
    },
    loadNext() {
      this.loading = true
      annotationService
        .workNext()
        .then(res => {
          if (res.data) this.applyItem(res.data)
          else this.item = null
        })
        .finally(() => {
          this.loading = false
        })
    },
    load(itemId) {
      this.loading = true
      annotationService
        .workItem(itemId)
        .then(res => {
          this.applyItem(res.data)
        })
        .catch(() => {
          this.item = null
        })
        .finally(() => {
          this.loading = false
        })
    },
    reload() {
      if (this.item) this.load(this.item.id)
      else this.loadNext()
    },
    applyItem(item) {
      this.item = item
      this.schema = parseJson(item.schemaJson) || { labels: [], fields: [], rules: {} }
      const raw = parseJson(item.draftJson) || parseJson(item.resultJson) || {}
      this.model = this.normalize(item.taskType, raw)
      this.startedAt = Date.now()
      this.elapsed = 0
    },
    normalize(taskType, raw) {
      const base = emptyModel(taskType)
      const data = raw || {}
      const model = Object.assign({}, base, data)
      model.fields = Object.assign({}, base.fields || {}, data.fields || {})
      // 兼容种子数据把扩展字段平铺在顶层（如 quality）
      Object.keys(data).forEach(k => {
        if (['boxes', 'labels', 'reason', 'entities', 'transcript', 'segments', 'tags', 'remark', 'fields'].indexOf(k) === -1) {
          if (model.fields[k] === undefined) model.fields[k] = data[k]
        }
      })
      ;(this.schema.fields || []).forEach(f => {
        if (model.fields[f.key] === undefined) {
          model.fields[f.key] = f.default !== undefined ? f.default : ''
        }
      })
      if (taskType === 'CLS') {
        model.labels = Array.isArray(model.labels) ? model.labels : []
        model.reason = model.reason || ''
      }
      return model
    },
    onBoxes(boxes) {
      this.model = Object.assign({}, this.model, { boxes })
    },
    onTextModel(value) {
      this.model = Object.assign({}, this.model, value)
    },
    onFormModel(fields) {
      this.model = Object.assign({}, this.model, { fields: fields || {} })
    },
    onShapes(shapes) {
      this.model = Object.assign({}, this.model, { shapes: shapes || [] })
    },
    onModel(value) {
      this.model = Object.assign({}, this.model, value)
    },
    setField(key, value) {
      const fields = Object.assign({}, this.model.fields, { [key]: value })
      this.model = Object.assign({}, this.model, { fields })
    },
    toggleCls(l) {
      if (this.readonly) return
      const labels = (this.model.labels || []).slice()
      if (this.multi) {
        const idx = labels.indexOf(l.key)
        if (idx === -1) labels.push(l.key)
        else labels.splice(idx, 1)
      } else {
        labels.splice(0, labels.length, l.key)
      }
      this.model = Object.assign({}, this.model, { labels })
    },
    serialize() {
      return JSON.stringify(this.model)
    },
    saveDraft() {
      if (this.readonly) return
      this.saving = true
      annotationService
        .workSaveDraft(this.item.id, this.serialize())
        .then(() => {
          this.$message.success('草稿已保存')
          if (this.item.status === 'CLAIMED') this.item.status = 'ANNOTATING'
        })
        .finally(() => {
          this.saving = false
        })
    },
    validate() {
      const m = this.model
      if (this.item.taskType === 'BBOX' && (!m.boxes || !m.boxes.length)) {
        return '请至少框选一个目标后再提交'
      }
      if (this.item.taskType === 'SEG' && (!m.shapes || !m.shapes.length)) {
        return '请至少绘制一个多边形后再提交'
      }
      if (this.item.taskType === 'CLS' && (!m.labels || !m.labels.length)) {
        return '请选择分类标签后再提交'
      }
      if (this.item.taskType === 'NER' && (!m.entities || !m.entities.length)) {
        return '请至少标注一个实体后再提交'
      }
      if (this.item.taskType === 'TRANSCRIPT') {
        const hasText = m.transcript && m.transcript.trim()
        const hasSeg = m.segments && m.segments.length
        if (!hasText && !hasSeg) return '请填写转写文本或切分区间'
      }
      if (this.item.taskType === 'FRAME_TAG' && (!m.tags || !m.tags.length)) {
        return '请至少记录一个时间点标签'
      }
      if (this.item.taskType === 'FORM') {
        const fields = m.fields || {}
        const missing = (this.schema.fields || []).filter(f => {
          const key = f.code || f.key
          return f.required && key && !String(fields[key] === undefined || fields[key] === null ? '' : fields[key]).trim()
        })
        if (missing.length) {
          return '请补全必填字段：' + missing.slice(0, 3).map(f => f.name || f.code || f.key).join('、')
        }
      }
      return null
    },
    submit() {
      if (this.readonly) return
      const err = this.validate()
      if (err) {
        this.$message.warning(err)
        return
      }
      this.submitting = true
      annotationService
        .workSubmit(this.item.id, this.serialize())
        .then(() => {
          this.$message.success('提交成功，等待质检')
          this.$emit('navigate', { platform: 'business', menu: 'my-tasks' })
        })
        .finally(() => {
          this.submitting = false
        })
    },
    goMyTasks() {
      this.$emit('navigate', { platform: 'business', menu: 'my-tasks' })
    }
  }
}
</script>

<style scoped>
.ws-page {
  background: var(--an-bg);
}
.ws-layout {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}
.ws-main {
  flex: 1;
  min-width: 0;
}
.ws-side {
  width: 320px;
  flex-shrink: 0;
}
.ws-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}
.ws-toolbar-left,
.ws-toolbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
}
.ws-timer {
  font-size: 12px;
  color: var(--an-muted);
  font-variant-numeric: tabular-nums;
}
.ws-count {
  font-size: 12px;
  color: #94a3b8;
}
.ws-readonly {
  font-size: 12px;
  color: #b45309;
  background: #fffbeb;
  border-radius: 10px;
  padding: 2px 10px;
}
.ws-canvas {
  padding: 14px;
}
.ws-img-cls {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}
.ws-img {
  flex: 1;
  min-width: 0;
  width: 100%;
  border-radius: 8px;
  display: block;
}
.ws-cls-panel {
  width: 240px;
  flex-shrink: 0;
}
.ws-cls-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--an-ink);
  margin-bottom: 10px;
}
.ws-cls-labels {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ws-cls-chip {
  border: 1px solid #e2e8f0;
  background: #fff;
  border-radius: 8px;
  padding: 8px 12px;
  text-align: left;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s;
}
.ws-cls-chip:hover {
  transform: translateX(2px);
}
.ws-cls-tip {
  margin-top: 12px;
  font-size: 12px;
  color: #94a3b8;
  line-height: 1.7;
}
.ws-fields {
  margin-top: 12px;
  padding: 14px 16px;
}
.ws-fields-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--an-ink);
  margin-bottom: 12px;
}
.ws-fields-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 14px;
}
.ws-field-label {
  font-size: 12px;
  color: var(--an-muted);
  margin-bottom: 6px;
}
.ws-side-card {
  padding: 16px;
  margin-bottom: 12px;
}
.ws-side-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--an-ink);
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--an-line-soft);
}
.ws-info-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-size: 12.5px;
  color: var(--an-muted);
  padding: 4px 0;
}
.ws-info-row b {
  font-weight: 500;
  color: var(--an-text);
  text-align: right;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.ws-req {
  margin-top: 10px;
  padding: 10px;
  border-radius: 6px;
  background: #f8fafc;
  color: var(--an-muted);
  font-size: 12px;
  line-height: 1.8;
  white-space: pre-wrap;
}
.ws-reject {
  border: 1px solid #fecaca;
  background: #fff7f7;
}
.ws-reject .ws-side-title {
  color: #b91c1c;
  border-bottom-color: #fecaca;
}
.ws-reject-text {
  margin: 0 0 6px;
  color: #b91c1c;
  font-size: 13px;
  line-height: 1.7;
}
.ws-reject-sub {
  margin: 0;
  font-size: 12px;
  color: #ef4444;
}
.ws-tips {
  margin: 0;
  padding-left: 16px;
  color: var(--an-muted);
  font-size: 12.5px;
  line-height: 2;
}
.ws-summary-row {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  padding: 3px 0;
  color: var(--an-muted);
}
.ws-point {
  color: #059669;
}
.ws-summary-hint {
  margin-top: 8px;
  font-size: 11.5px;
  color: #94a3b8;
}
@media (max-width: 1200px) {
  .ws-layout {
    flex-direction: column;
  }
  .ws-side {
    width: 100%;
  }
}
</style>
