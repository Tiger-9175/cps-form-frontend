<template>
  <div class="dp-page">
    <div class="dp-page-head">
      <div>
        <h2>标注工作台</h2>
        <p>按模板题型渲染标注器：图片框选、分类、文本实体、表单元数据；支持草稿与提交。</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="reload" @click="loadMine">刷新</a-button>
      </div>
    </div>

    <a-card :bordered="false" class="dp-card">
      <div class="dp-filters">
        <a-select v-model="status" placeholder="状态" allow-clear style="width: 140px" @change="loadMine">
          <a-select-option value="CLAIMED">已领取</a-select-option>
          <a-select-option value="IN_PROGRESS">标注中</a-select-option>
          <a-select-option value="QC_REJECTED">已驳回</a-select-option>
        </a-select>
        <a-button type="primary" @click="loadMine">查询</a-button>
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
        <template slot="sample" slot-scope="text, record">
          <span v-if="record.fileName" class="dp-mono">{{ record.fileName }}</span>
          <span v-else class="dp-content-cell">{{ record.content || '-' }}</span>
        </template>
        <template slot="status" slot-scope="text">
          <a-tag :color="text === 'QC_REJECTED' ? 'red' : text === 'IN_PROGRESS' ? 'blue' : 'default'">
            {{ statusMap[text] || text }}
          </a-tag>
        </template>
        <template slot="actions" slot-scope="text, record">
          <a @click="openWork(record)">标注</a>
        </template>
      </a-table>
    </a-card>

    <a-modal
      v-model="workVisible"
      :title="schema.taskName || '标注工作台'"
      :width="1080"
      :footer="null"
      @cancel="workVisible = false"
    >
      <div v-if="current.id" class="dp-work">
        <div class="dp-work-head">
          <div>
            <div class="dp-detail-meta">
              <a-tag>{{ schema.taskType }}</a-tag>
              <a-tag color="blue">{{ typeName(schema.dataType) }}</a-tag>
              <span>槽位 {{ current.annotatorSlot }}</span>
              <span class="dp-mono">{{ current.itemKey }}</span>
            </div>
            <div v-if="current.qcRemark" class="dp-danger">质检意见：{{ current.qcRemark }}</div>
          </div>
          <div class="dp-work-actions">
            <a-button @click="saveDraft" :loading="saving">保存草稿</a-button>
            <a-button type="primary" @click="submit" :loading="submitting">提交</a-button>
          </div>
        </div>

        <a-collapse v-if="schema.guidelineContent" class="dp-guide">
          <a-collapse-panel key="g" :header="'标注规范：' + (schema.guidelineTitle || '')">
            <div class="dp-guide-text">{{ schema.guidelineContent }}</div>
          </a-collapse-panel>
        </a-collapse>

        <div class="dp-work-body">
          <div class="dp-sample-pane">
            <img
              v-if="isImage"
              ref="sampleImage"
              :src="current.fileUrl"
              class="dp-image"
              @load="onImageLoad"
            />
            <div
              v-if="isImage && isBoxMode"
              class="dp-draw-layer"
              @mousedown="onDrawStart"
              @mousemove="onDrawMove"
              @mouseup="onDrawEnd"
              @mouseleave="onDrawEnd"
            >
              <div
                v-for="(box, index) in boxes"
                :key="index"
                class="dp-box"
                :style="boxStyle(box)"
                :title="box.label"
                @click.stop="removeBox(index)"
              >
                <span class="dp-box-label">{{ box.label }}</span>
              </div>
              <div v-if="tempBox" class="dp-box dp-box-temp" :style="boxStyle(tempBox)"></div>
            </div>
            <svg
              v-if="isImage && isPolygonMode"
              class="dp-poly-layer"
              viewBox="0 0 1 1"
              preserveAspectRatio="none"
              @click="onPolygonClick"
              @dblclick="closePolygon"
            >
              <polygon
                v-for="(poly, index) in polygons"
                :key="poly.key"
                :points="polygonPoints(poly)"
                fill="rgba(11,107,93,0.16)"
                stroke="#0b6b5d"
                stroke-width="0.003"
                vector-effect="non-scaling-stroke"
                @click.stop="removePolygon(index)"
              />
              <polyline
                v-if="currentPoints.length"
                :points="draftPoints"
                fill="rgba(194,65,12,0.10)"
                stroke="#c2410c"
                stroke-width="0.003"
                stroke-dasharray="0.01,0.006"
                vector-effect="non-scaling-stroke"
              />
              <circle
                v-for="(point, index) in currentPoints"
                :key="'p' + index"
                :cx="point.x"
                :cy="point.y"
                r="0.006"
                fill="#c2410c"
              />
            </svg>
            <template v-if="isAudioMode">
              <audio ref="audio" :src="current.fileUrl" controls class="dp-audio" @timeupdate="onAudioTime"></audio>
              <canvas ref="waveCanvas" class="dp-waveform" @mousedown="onWaveDown" @mousemove="onWaveMove" @mouseup="onWaveUp"></canvas>
              <div class="dp-wave-meta">
                <span>{{ formatTime(currentTime) }} / {{ formatTime(audioDuration) }}</span>
                <span v-if="waveError" class="dp-danger">波形解码失败，可用下方按钮按播放位置标记</span>
                <span v-else class="dp-muted">在波形上拖拽选择区间，点击跳转</span>
              </div>
              <div class="dp-segment-form">
                <a-select v-model="segmentLabel" size="small" style="width: 140px" placeholder="说话人/标签">
                  <a-select-option v-for="label in labels" :key="label.labelKey" :value="label.labelKey">
                    {{ label.labelName }}
                  </a-select-option>
                </a-select>
                <span class="dp-mono">{{ formatTime(pendingStart) }} - {{ formatTime(pendingEnd) }}</span>
                <a-button size="small" @click="setStartHere">起点</a-button>
                <a-button size="small" @click="setEndHere">终点</a-button>
                <a-button size="small" type="primary" @click="addSegment">添加片段</a-button>
              </div>
            </template>
            <template v-if="!isImage && !isAudioMode">
              <a v-if="current.fileUrl" :href="current.fileUrl" target="_blank" rel="noopener">
                {{ current.fileName || current.fileUrl }}
              </a>
              <pre class="dp-pre">{{ current.content || '（无文本内容）' }}</pre>
            </template>
          </div>

          <div class="dp-editor-pane">
            <template v-if="isBoxMode">
              <div class="dp-section-head"><span>标签</span></div>
              <a-radio-group v-model="selectedLabel" size="small">
                <a-radio-button v-for="label in labels" :key="label.labelKey" :value="label.labelKey">
                  {{ label.labelName }}
                </a-radio-button>
              </a-radio-group>
              <p class="dp-hint">在图片上拖拽画框，点击框可删除。已画 {{ boxes.length }} 个。</p>
              <a-table
                :columns="boxColumns"
                :data-source="boxes"
                row-key="key"
                size="small"
                :pagination="false"
              >
                <template slot="coord" slot-scope="text, record">
                  <span class="dp-mono">
                    {{ pct(record.x) }}, {{ pct(record.y) }} · {{ pct(record.w) }}×{{ pct(record.h) }}
                  </span>
                </template>
                <template slot="actions" slot-scope="text, record">
                  <a class="dp-danger" @click="removeBoxByKey(record.key)">删除</a>
                </template>
              </a-table>
            </template>

            <template v-else-if="isClassify">
              <div class="dp-section-head"><span>分类标签</span></div>
              <a-radio-group v-model="selectedLabel" class="dp-vertical">
                <a-radio v-for="label in labels" :key="label.labelKey" :value="label.labelKey">
                  {{ label.labelName }}
                </a-radio>
              </a-radio-group>
              <div class="dp-section-head dp-mt"><span>判断理由（可选）</span></div>
              <a-textarea v-model="reason" :rows="3" placeholder="说明判断依据" />
            </template>

            <template v-else-if="isPolygonMode">
              <div class="dp-section-head"><span>标签</span></div>
              <a-radio-group v-model="selectedLabel" size="small">
                <a-radio-button v-for="label in labels" :key="label.labelKey" :value="label.labelKey">
                  {{ label.labelName }}
                </a-radio-button>
              </a-radio-group>
              <p class="dp-hint">在图片上逐点单击绘制多边形，双击或点回起点闭合；点击已有多边形可删除。已画 {{ polygons.length }} 个。</p>
              <a-table
                :columns="polygonColumns"
                :data-source="polygons"
                row-key="key"
                size="small"
                :pagination="false"
              >
                <template slot="points" slot-scope="text, record">{{ record.points.length }} 个点</template>
                <template slot="actions" slot-scope="text, record">
                  <a class="dp-danger" @click="removePolygonByKey(record.key)">删除</a>
                </template>
              </a-table>
            </template>

            <template v-else-if="isAudioMode">
              <div class="dp-section-head"><span>语音片段（{{ segments.length }}）</span></div>
              <a-table
                :columns="segmentColumns"
                :data-source="segments"
                row-key="key"
                size="small"
                :pagination="false"
              >
                <template slot="time" slot-scope="text, record">
                  <span class="dp-mono">{{ formatTime(record.start) }} - {{ formatTime(record.end) }}</span>
                </template>
                <template slot="text" slot-scope="text, record">
                  <a-input v-model="record.text" size="small" placeholder="片段文本" />
                </template>
                <template slot="actions" slot-scope="text, record">
                  <a @click="playSegment(record)">播放</a>
                  <a-divider type="vertical" />
                  <a class="dp-danger" @click="removeSegment(record.key)">删除</a>
                </template>
              </a-table>
              <div class="dp-section-head dp-mt"><span>整段转写（可选）</span></div>
              <a-textarea v-model="freeText" :rows="5" placeholder="可选：整段转写文本" />
            </template>

            <template v-else-if="isForm">
              <div class="dp-section-head"><span>表单字段</span></div>
              <a-form layout="vertical">
                <a-form-item
                  v-for="field in formFields"
                  :key="field.code"
                  :label="field.name + (field.required ? ' *' : '')"
                >
                  <a-select
                    v-if="field.type === 'enum'"
                    v-model="formValues[field.code]"
                    allow-clear
                  >
                    <a-select-option v-for="opt in field.options || []" :key="opt" :value="opt">
                      {{ opt }}
                    </a-select-option>
                  </a-select>
                  <a-select
                    v-else-if="field.type === 'multi_enum'"
                    v-model="formValues[field.code]"
                    mode="multiple"
                    allow-clear
                  >
                    <a-select-option v-for="opt in field.options || []" :key="opt" :value="opt">
                      {{ opt }}
                    </a-select-option>
                  </a-select>
                  <a-switch
                    v-else-if="field.type === 'boolean'"
                    v-model="formValues[field.code]"
                  />
                  <a-textarea
                    v-else-if="field.type === 'text' || field.split === 'paragraph'"
                    v-model="formValues[field.code]"
                    :rows="3"
                  />
                  <a-input
                    v-else
                    v-model="formValues[field.code]"
                    :placeholder="field.type === 'signature' ? '签名占位（OCR 接入后自动填充）' : ''"
                  />
                </a-form-item>
              </a-form>
            </template>

            <template v-else>
              <div class="dp-section-head"><span>标签（多选）</span></div>
              <a-checkbox-group v-model="selectedLabels" class="dp-vertical">
                <a-checkbox v-for="label in labels" :key="label.labelKey" :value="label.labelKey">
                  {{ label.labelName }}
                </a-checkbox>
              </a-checkbox-group>
              <div class="dp-section-head dp-mt"><span>{{ schema.taskType === 'TRANSCRIPT' ? '转写文本' : '标注内容' }}</span></div>
              <a-textarea v-model="freeText" :rows="8" placeholder="输入转写/实体说明等内容" />
            </template>
          </div>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script>
import dpService from '../data/dpService'

const STATUS = { CLAIMED: '已领取', IN_PROGRESS: '标注中', QC_REJECTED: '已驳回' }
const DATA_TYPES = [
  { code: 'IMAGE', name: '图片' },
  { code: 'TEXT', name: '文本' },
  { code: 'AUDIO', name: '音频' },
  { code: 'VIDEO', name: '视频' },
  { code: 'DOC', name: '文档' }
]

export default {
  name: 'DpWorkbenchView',
  data() {
    return {
      statusMap: STATUS,
      status: 'CLAIMED',
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      loading: false,
      columns: [
        { title: '任务', scopedSlots: { customRender: 'task' }, width: 240 },
        { title: '序号', dataIndex: 'itemNo', width: 70 },
        { title: '样本', scopedSlots: { customRender: 'sample' } },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '操作', width: 80, scopedSlots: { customRender: 'actions' } }
      ],
      workVisible: false,
      current: {},
      schema: {},
      labels: [],
      boxes: [],
      polygons: [],
      currentPoints: [],
      selectedLabel: undefined,
      selectedLabels: [],
      reason: '',
      freeText: '',
      formValues: {},
      segments: [],
      segmentLabel: undefined,
      audioDuration: 0,
      currentTime: 0,
      peaks: [],
      waveError: false,
      pendingStart: null,
      pendingEnd: null,
      waveDragging: false,
      waveDragStart: null,
      tempBox: null,
      drawing: false,
      imageSize: { width: 0, height: 0 },
      saving: false,
      submitting: false,
      boxColumns: [
        { title: '标签', dataIndex: 'label', width: 110 },
        { title: '坐标（归一化）', scopedSlots: { customRender: 'coord' } },
        { title: '操作', width: 70, scopedSlots: { customRender: 'actions' } }
      ],
      polygonColumns: [
        { title: '标签', dataIndex: 'label', width: 110 },
        { title: '点数', scopedSlots: { customRender: 'points' } },
        { title: '操作', width: 70, scopedSlots: { customRender: 'actions' } }
      ],
      segmentColumns: [
        { title: '标签', dataIndex: 'label', width: 100 },
        { title: '区间', scopedSlots: { customRender: 'time' } },
        { title: '文本', dataIndex: 'text', scopedSlots: { customRender: 'text' } },
        { title: '操作', width: 110, scopedSlots: { customRender: 'actions' } }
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
    isImage() {
      return this.schema.dataType === 'IMAGE' && !!this.current.fileUrl
    },
    isBoxMode() {
      return this.schema.taskType === 'BBOX' || this.schema.taskType === 'KEYPOINT'
    },
    isPolygonMode() {
      return this.schema.taskType === 'SEG'
    },
    isAudioMode() {
      return this.schema.dataType === 'AUDIO'
    },
    isClassify() {
      return this.schema.taskType === 'CLS' || this.schema.taskType === 'CLASSIFY'
    },
    isForm() {
      return this.schema.taskType === 'FORM' || this.schema.dataType === 'DOC'
    },
    formFields() {
      if (!this.schema.schemaJson) return []
      try {
        return JSON.parse(this.schema.schemaJson).fields || []
      } catch (e) {
        return []
      }
    },
    draftPoints() {
      return this.currentPoints.map(point => `${point.x},${point.y}`).join(' ')
    }
  },
  mounted() {
    this.loadMine()
  },
  methods: {
    loadMine() {
      this.loading = true
      dpService
        .myWorkItems({ status: this.status || undefined, pageNum: this.pageNum, pageSize: this.pageSize })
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
      this.loadMine()
    },
    openWork(record) {
      this.current = record
      this.labels = []
      this.boxes = []
      this.polygons = []
      this.currentPoints = []
      this.segments = []
      this.selectedLabels = []
      this.selectedLabel = undefined
      this.reason = ''
      this.freeText = ''
      this.formValues = {}
      this.tempBox = null
      this.pendingStart = null
      this.pendingEnd = null
      this.peaks = []
      this.waveError = false
      this.audioDuration = 0
      this.currentTime = 0
      dpService.workbenchSchema(record.id).then(res => {
        this.schema = res.data || {}
        this.labels = this.schema.labels || []
        if (this.labels.length && !this.selectedLabel) {
          this.selectedLabel = this.labels[0].labelKey
          this.segmentLabel = this.labels[0].labelKey
        }
        this.applyDraft(this.schema.draftJson)
        this.workVisible = true
        if (this.isAudioMode && record.fileUrl) {
          this.$nextTick(() => this.loadWaveform(record.fileUrl))
        }
      })
    },
    applyDraft(raw) {
      if (!raw) return
      try {
        const draft = JSON.parse(raw)
        if (Array.isArray(draft.boxes)) {
          this.boxes = draft.boxes.map((b, i) => Object.assign({ key: i + 1 }, b))
          if (draft.boxes.length && draft.boxes[0].label) {
            this.selectedLabel = draft.boxes[0].label
          }
        }
        if (Array.isArray(draft.polygons)) {
          this.polygons = draft.polygons.map((p, i) => Object.assign({ key: i + 1 }, p))
          if (draft.polygons.length && draft.polygons[0].label) {
            this.selectedLabel = draft.polygons[0].label
          }
        }
        if (Array.isArray(draft.segments)) {
          this.segments = draft.segments.map((s, i) => Object.assign({ key: i + 1 }, s))
          if (draft.segments.length && draft.segments[0].label) {
            this.segmentLabel = draft.segments[0].label
          }
        }
        if (Array.isArray(draft.labels)) {
          this.selectedLabels = draft.labels
          if (draft.labels.length && (this.isClassify)) {
            this.selectedLabel = draft.labels[0]
          }
        }
        this.reason = draft.reason || ''
        this.freeText = draft.text || ''
        this.formValues = draft.fields || {}
      } catch (e) {
        this.$message.warning('草稿 JSON 解析失败，已忽略')
      }
    },
    onImageLoad(event) {
      this.imageSize.width = event.target.naturalWidth || event.target.width
      this.imageSize.height = event.target.naturalHeight || event.target.height
    },
    onDrawStart(event) {
      if (!this.selectedLabel) {
        this.$message.warning('请先选择标签')
        return
      }
      this.drawing = true
      const point = this.relativePoint(event)
      this.tempBox = { key: -1, label: this.selectedLabel, x: point.x, y: point.y, w: 0, h: 0 }
    },
    onDrawMove(event) {
      if (!this.drawing || !this.tempBox) return
      const point = this.relativePoint(event)
      this.tempBox.w = Math.max(0, point.x - this.tempBox.x)
      this.tempBox.h = Math.max(0, point.y - this.tempBox.y)
    },
    onDrawEnd() {
      if (!this.drawing || !this.tempBox) return
      this.drawing = false
      if (this.tempBox.w > 0.01 && this.tempBox.h > 0.01) {
        this.boxes.push({
          key: Date.now(),
          label: this.tempBox.label,
          x: this.tempBox.x,
          y: this.tempBox.y,
          w: this.tempBox.w,
          h: this.tempBox.h
        })
      }
      this.tempBox = null
    },
    relativePoint(event) {
      const rect = event.currentTarget.getBoundingClientRect()
      const x = (event.clientX - rect.left) / rect.width
      const y = (event.clientY - rect.top) / rect.height
      return { x: Math.min(1, Math.max(0, x)), y: Math.min(1, Math.max(0, y)) }
    },
    boxStyle(box) {
      return {
        left: box.x * 100 + '%',
        top: box.y * 100 + '%',
        width: box.w * 100 + '%',
        height: box.h * 100 + '%'
      }
    },
    removeBox(index) {
      this.boxes.splice(index, 1)
    },
    removeBoxByKey(key) {
      this.boxes = this.boxes.filter(box => box.key !== key)
    },
    onPolygonClick(event) {
      if (!this.selectedLabel) {
        this.$message.warning('请先选择标签')
        return
      }
      const rect = event.currentTarget.getBoundingClientRect()
      const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
      const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))
      if (this.currentPoints.length >= 3
          && this.distance(this.currentPoints[0], { x, y }) < 0.02) {
        this.closePolygon()
        return
      }
      this.currentPoints.push({ x, y })
    },
    closePolygon() {
      if (this.currentPoints.length < 3) {
        this.$message.warning('多边形至少需要 3 个点')
        return
      }
      this.polygons.push({
        key: Date.now(),
        label: this.selectedLabel,
        points: this.currentPoints.slice()
      })
      this.currentPoints = []
    },
    polygonPoints(poly) {
      return poly.points.map(point => `${point.x},${point.y}`).join(' ')
    },
    removePolygon(index) {
      this.polygons.splice(index, 1)
    },
    removePolygonByKey(key) {
      this.polygons = this.polygons.filter(poly => poly.key !== key)
    },
    distance(a, b) {
      return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y))
    },
    async loadWaveform(url) {
      try {
        const resp = await fetch(url)
        if (!resp.ok) throw new Error('fetch ' + resp.status)
        const buffer = await resp.arrayBuffer()
        const AudioCtx = window.AudioContext || window.webkitAudioContext
        const ctx = new AudioCtx()
        const audioBuffer = await ctx.decodeAudioData(buffer)
        this.audioDuration = audioBuffer.duration
        const data = audioBuffer.getChannelData(0)
        const buckets = 480
        const step = Math.max(1, Math.floor(data.length / buckets))
        const peaks = []
        for (let i = 0; i < buckets; i++) {
          let max = 0
          const start = i * step
          const end = Math.min(start + step, data.length)
          for (let j = start; j < end; j += 4) {
            const value = Math.abs(data[j])
            if (value > max) max = value
          }
          peaks.push(max)
        }
        this.peaks = peaks
        if (ctx.close) ctx.close()
        this.$nextTick(this.drawWaveform)
      } catch (e) {
        this.waveError = true
        this.drawWaveform()
      }
    },
    drawWaveform() {
      const canvas = this.$refs.waveCanvas
      if (!canvas) return
      const width = canvas.clientWidth || 480
      const height = 90
      const dpr = window.devicePixelRatio || 1
      canvas.width = width * dpr
      canvas.height = height * dpr
      const ctx = canvas.getContext('2d')
      ctx.scale(dpr, dpr)
      ctx.fillStyle = '#f7fafc'
      ctx.fillRect(0, 0, width, height)
      const peaks = this.peaks.length ? this.peaks : new Array(480).fill(0.02)
      const barWidth = width / peaks.length
      ctx.fillStyle = '#0b6b5d'
      peaks.forEach((peak, index) => {
        const barHeight = Math.max(1, peak * height * 0.9)
        ctx.fillRect(index * barWidth, (height - barHeight) / 2,
          Math.max(1, barWidth - 0.5), barHeight)
      })
      if (this.pendingStart != null && this.pendingEnd != null && this.audioDuration > 0) {
        const x1 = this.pendingStart / this.audioDuration * width
        const x2 = this.pendingEnd / this.audioDuration * width
        ctx.fillStyle = 'rgba(194,65,12,0.18)'
        ctx.fillRect(Math.min(x1, x2), 0, Math.abs(x2 - x1), height)
      }
      if (this.audioDuration > 0) {
        const x = this.currentTime / this.audioDuration * width
        ctx.fillStyle = '#c2410c'
        ctx.fillRect(x, 0, 1.5, height)
      }
    },
    onAudioTime() {
      const audio = this.$refs.audio
      if (audio) {
        this.currentTime = audio.currentTime
        this.drawWaveform()
      }
    },
    waveRatio(event) {
      const rect = event.currentTarget.getBoundingClientRect()
      return Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    },
    onWaveDown(event) {
      if (!this.audioDuration) return
      this.waveDragging = true
      const ratio = this.waveRatio(event)
      this.waveDragStart = ratio
      this.pendingStart = ratio * this.audioDuration
      this.pendingEnd = this.pendingStart
      this.drawWaveform()
    },
    onWaveMove(event) {
      if (!this.waveDragging) return
      this.pendingEnd = this.waveRatio(event) * this.audioDuration
      this.drawWaveform()
    },
    onWaveUp(event) {
      if (!this.waveDragging) return
      this.waveDragging = false
      this.pendingEnd = this.waveRatio(event) * this.audioDuration
      if (Math.abs(this.pendingEnd - this.pendingStart) < 0.2) {
        const seek = this.pendingStart
        this.pendingStart = null
        this.pendingEnd = null
        const audio = this.$refs.audio
        if (audio && this.audioDuration > 0) {
          audio.currentTime = Math.min(seek, this.audioDuration - 0.1)
        }
      } else if (this.pendingStart > this.pendingEnd) {
        const temp = this.pendingStart
        this.pendingStart = this.pendingEnd
        this.pendingEnd = temp
      }
      this.drawWaveform()
    },
    setStartHere() {
      this.pendingStart = this.currentTime
      if (this.pendingEnd == null || this.pendingEnd < this.pendingStart) {
        this.pendingEnd = this.audioDuration
      }
      this.drawWaveform()
    },
    setEndHere() {
      this.pendingEnd = this.currentTime
      if (this.pendingStart == null || this.pendingStart > this.pendingEnd) {
        this.pendingStart = 0
      }
      this.drawWaveform()
    },
    addSegment() {
      if (!this.segmentLabel) {
        this.$message.warning('请选择片段标签')
        return
      }
      if (this.pendingStart == null || this.pendingEnd == null
          || this.pendingEnd - this.pendingStart < 0.2) {
        this.$message.warning('请先在波形上选择有效区间，或用起点/终点按钮标记')
        return
      }
      this.segments.push({
        key: Date.now(),
        label: this.segmentLabel,
        start: Math.round(this.pendingStart * 100) / 100,
        end: Math.round(this.pendingEnd * 100) / 100,
        text: ''
      })
      this.pendingStart = null
      this.pendingEnd = null
      this.drawWaveform()
    },
    removeSegment(key) {
      this.segments = this.segments.filter(seg => seg.key !== key)
    },
    playSegment(segment) {
      const audio = this.$refs.audio
      if (!audio) return
      audio.currentTime = segment.start
      audio.play()
      const duration = Math.max(0.3, segment.end - segment.start)
      setTimeout(() => {
        if (audio.currentTime >= segment.end) {
          audio.pause()
        }
      }, Math.min(30000, duration * 1000 + 200))
    },
    formatTime(value) {
      if (value == null || isNaN(value)) return '00:00.0'
      const minutes = Math.floor(value / 60)
      const seconds = (value % 60).toFixed(1)
      return String(minutes).padStart(2, '0') + ':' + (Number(seconds) < 10 ? '0' + seconds : seconds)
    },
    buildResult() {
      if (this.isBoxMode) {
        const used = Array.from(new Set(this.boxes.map(box => box.label)))
        return { taskType: this.schema.taskType, boxes: this.boxes, labels: used }
      }
      if (this.isPolygonMode) {
        const used = Array.from(new Set(this.polygons.map(poly => poly.label)))
        return { taskType: 'SEG', polygons: this.polygons, labels: used }
      }
      if (this.isAudioMode) {
        const used = Array.from(new Set(this.segments.map(seg => seg.label)))
        return { taskType: this.schema.taskType, segments: this.segments, text: this.freeText, labels: used }
      }
      if (this.isClassify) {
        return { labels: this.selectedLabel ? [this.selectedLabel] : [], reason: this.reason }
      }
      if (this.isForm) {
        return { fields: this.formValues, labels: [] }
      }
      return { labels: this.selectedLabels, text: this.freeText }
    },
    saveDraft() {
      this.saving = true
      const draft = JSON.stringify(this.buildResult())
      dpService
        .saveDraft(this.current.id, draft)
        .then(res => {
          this.current = res.data || this.current
          this.$message.success('草稿已保存')
        })
        .finally(() => {
          this.saving = false
        })
    },
    submit() {
      if (this.isBoxMode && !this.boxes.length) {
        this.$message.warning('请至少画一个框')
        return
      }
      if (this.isPolygonMode && !this.polygons.length) {
        this.$message.warning('请至少画一个多边形')
        return
      }
      if (this.isAudioMode && !this.segments.length) {
        this.$message.warning('请至少标注一个语音片段')
        return
      }
      if (this.isClassify && !this.selectedLabel) {
        this.$message.warning('请选择分类标签')
        return
      }
      this.submitting = true
      dpService
        .submitWorkItem(this.current.id, JSON.stringify(this.buildResult()))
        .then(() => {
          this.$message.success('已提交，等待质检')
          this.workVisible = false
          this.loadMine()
        })
        .finally(() => {
          this.submitting = false
        })
    },
    pct(value) {
      return (Math.round((value || 0) * 1000) / 10) + '%'
    },
    typeName(code) {
      const hit = DATA_TYPES.find(t => t.code === code)
      return hit ? hit.name : code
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
.dp-work-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding-bottom: 10px;
  border-bottom: 1px solid #dce3e9;
  margin-bottom: 12px;
}
.dp-work-actions {
  display: flex;
  gap: 8px;
}
.dp-work-body {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}
.dp-sample-pane {
  flex: 1.2;
  min-width: 0;
  position: relative;
}
.dp-editor-pane {
  flex: 1;
  min-width: 0;
}
.dp-image {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 8px;
  background: #f7fafc;
  user-select: none;
  pointer-events: none;
}
.dp-poly-layer {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  cursor: crosshair;
}
.dp-audio {
  width: 100%;
  margin-top: 10px;
}
.dp-waveform {
  display: block;
  width: 100%;
  height: 90px;
  margin-top: 8px;
  background: #f7fafc;
  border: 1px solid #dce3e9;
  border-radius: 8px;
  cursor: crosshair;
}
.dp-wave-meta {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-top: 6px;
  font-size: 12px;
  color: #5c6875;
}
.dp-segment-form {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}
.dp-draw-layer {
  position: absolute;
  left: 0;
  top: 0;
  width: 100%;
  height: 100%;
  cursor: crosshair;
}
.dp-box {
  position: absolute;
  border: 2px solid #0b6b5d;
  background: rgba(11, 107, 93, 0.12);
  border-radius: 2px;
  cursor: pointer;
}
.dp-box-temp {
  border-style: dashed;
  pointer-events: none;
}
.dp-box-label {
  position: absolute;
  left: 0;
  top: -20px;
  padding: 0 6px;
  background: #0b6b5d;
  color: #fff;
  font-size: 11px;
  border-radius: 3px;
  white-space: nowrap;
}
.dp-pre {
  margin: 0;
  padding: 10px;
  max-height: 420px;
  overflow: auto;
  background: #f7fafc;
  border: 1px solid #dce3e9;
  border-radius: 8px;
  font-size: 12px;
  white-space: pre-wrap;
}
.dp-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 2px 0 10px;
  font-size: 13px;
  font-weight: 600;
  color: #17212b;
}
.dp-mt {
  margin-top: 16px;
}
.dp-hint {
  margin: 8px 0;
  font-size: 12px;
  color: #5c6875;
}
.dp-vertical {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.dp-guide {
  margin-bottom: 12px;
}
.dp-guide-text {
  font-size: 12px;
  color: #5c6875;
  white-space: pre-wrap;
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
