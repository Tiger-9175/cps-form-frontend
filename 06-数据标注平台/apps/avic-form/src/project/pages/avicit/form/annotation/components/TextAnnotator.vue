<template>
  <div class="ta-root">
    <!-- 文本原文 -->
    <div v-if="taskType !== 'NER'" class="ta-text-plain">{{ content }}</div>
    <div
      v-else
      ref="textBox"
      class="ta-text-selectable"
      @mouseup="onSelect"
    >
      <template v-for="(seg, i) in segments">
        <span
          :key="i"
          :class="{ 'ta-entity': !!seg.entity }"
          :style="seg.entity ? entityStyle(seg.color) : {}"
        >{{ seg.text }}</span>
      </template>
    </div>

    <!-- 分类：单/多选标签 -->
    <div v-if="taskType === 'CLS'" class="ta-block">
      <div class="ta-block-title">
        选择标签
        <span class="ta-sub">{{ multi ? '可多选' : '单选' }}</span>
      </div>
      <div class="ta-labels">
        <button
          v-for="l in labels"
          :key="l.key"
          class="ta-chip"
          :class="{ active: selectedLabels.indexOf(l.key) !== -1 }"
          :style="chipStyle(l)"
          @click="toggleLabel(l)"
        >{{ l.name }}</button>
      </div>
    </div>

    <div v-if="taskType === 'CLS'" class="ta-block">
      <div class="ta-block-title">判断理由 <span class="ta-sub">选填，最多 200 字</span></div>
      <a-textarea
        v-model="reason"
        :rows="3"
        :max-length="200"
        placeholder="简述判断依据，便于质检复核"
        @change="emit"
      />
    </div>

    <!-- 实体：选区 + 标签 -->
    <div v-if="taskType === 'NER'" class="ta-block">
      <div class="ta-block-title">
        实体标注
        <span class="ta-sub">选中上方文字后点击标签</span>
      </div>
      <div v-if="pending" class="ta-pending">
        已选中「{{ pending.text }}」，请选择实体类型
      </div>
      <div class="ta-labels">
        <button
          v-for="l in labels"
          :key="l.key"
          class="ta-chip"
          :style="{ borderColor: l.color, color: pending ? '#fff' : l.color, background: pending ? l.color : '#fff' }"
          @click="applyEntity(l)"
        >{{ l.name }}</button>
      </div>
    </div>

    <div v-if="taskType === 'NER' && entities.length" class="ta-block">
      <div class="ta-block-title">已标注实体（{{ entities.length }}）</div>
      <div class="ta-entity-list">
        <div v-for="(e, i) in entities" :key="i" class="ta-entity-item">
          <span class="ta-dot" :style="{ background: colorOf(e.label) }"></span>
          <span class="ta-entity-name">{{ nameOf(e.label) }}</span>
          <span class="ta-entity-text">{{ e.text }}</span>
          <a-icon type="close" class="ta-remove" @click="removeEntity(i)" />
        </div>
      </div>
    </div>

    <div v-if="!readonly && taskType === 'NER'" class="ta-hint">
      提示：拖选文字时若跨行，以浏览器选区为准；重叠实体以先标注的为准。
    </div>
  </div>
</template>

<script>
export default {
  name: 'TextAnnotator',
  props: {
    content: { type: String, default: '' },
    taskType: { type: String, default: 'CLS' },
    labels: { type: Array, default: () => [] },
    value: { type: Object, default: () => ({}) },
    readonly: { type: Boolean, default: false },
    multi: { type: Boolean, default: false }
  },
  data() {
    return {
      selectedLabels: [],
      reason: '',
      entities: [],
      pending: null
    }
  },
  computed: {
    segments() {
      const text = this.content || ''
      const list = (this.entities || [])
        .filter(e => Number(e.start) >= 0 && Number(e.end) <= text.length && Number(e.end) > Number(e.start))
        .slice()
        .sort((a, b) => a.start - b.start)
      const out = []
      let cursor = 0
      for (const e of list) {
        if (e.start < cursor) continue
        if (e.start > cursor) out.push({ text: text.slice(cursor, e.start) })
        out.push({ text: text.slice(e.start, e.end), entity: e, color: this.colorOf(e.label) })
        cursor = e.end
      }
      if (cursor < text.length) out.push({ text: text.slice(cursor) })
      return out
    }
  },
  watch: {
    value: {
      immediate: true,
      deep: true,
      handler(val) {
        if (!val) return
        if (this.taskType === 'NER') {
          this.entities = (val.entities || []).map(e => ({ ...e }))
        } else {
          this.selectedLabels = (val.labels || []).slice()
          this.reason = val.reason || ''
        }
      }
    }
  },
  methods: {
    colorOf(key) {
      const l = this.labels.find(x => x.key === key)
      return l ? l.color : '#2563eb'
    },
    nameOf(key) {
      const l = this.labels.find(x => x.key === key)
      return l ? l.name : key
    },
    chipStyle(l) {
      const active = this.selectedLabels.indexOf(l.key) !== -1
      return {
        borderColor: l.color,
        color: active ? '#fff' : l.color,
        background: active ? l.color : '#fff'
      }
    },
    entityStyle(color) {
      return {
        background: color + '22',
        borderBottom: `2px solid ${color}`,
        borderRadius: '2px',
        padding: '1px 0'
      }
    },
    toggleLabel(l) {
      if (this.readonly) return
      if (this.multi) {
        const idx = this.selectedLabels.indexOf(l.key)
        if (idx === -1) this.selectedLabels.push(l.key)
        else this.selectedLabels.splice(idx, 1)
      } else {
        this.selectedLabels = [l.key]
      }
      this.emit()
    },
    onSelect() {
      if (this.readonly) return
      const sel = window.getSelection()
      if (!sel || sel.isCollapsed) return
      const box = this.$refs.textBox
      if (!box) return
      const range = sel.getRangeAt(0)
      if (!box.contains(range.commonAncestorContainer)) return
      const pre = document.createRange()
      pre.selectNodeContents(box)
      pre.setEnd(range.startContainer, range.startOffset)
      const start = pre.toString().length
      const text = sel.toString()
      if (!text.trim()) return
      this.pending = { start, end: start + text.length, text }
    },
    applyEntity(l) {
      if (this.readonly) return
      if (!this.pending) {
        this.$message.info('请先在上方文字中拖选需要标注的片段')
        return
      }
      this.entities.push({
        start: this.pending.start,
        end: this.pending.end,
        text: this.pending.text,
        label: l.key
      })
      this.pending = null
      const sel = window.getSelection()
      if (sel) sel.removeAllRanges()
      this.emit()
    },
    removeEntity(index) {
      if (this.readonly) return
      this.entities.splice(index, 1)
      this.emit()
    },
    emit() {
      if (this.taskType === 'NER') {
        this.$emit('input', { entities: this.entities.map(e => ({ ...e })) })
      } else {
        this.$emit('input', { labels: this.selectedLabels.slice(), reason: this.reason })
      }
    }
  }
}
</script>

<style scoped>
.ta-root {
  width: 100%;
}
.ta-text-plain,
.ta-text-selectable {
  padding: 18px 20px;
  background: #fff;
  border: 1px solid var(--an-line-soft);
  border-radius: 8px;
  font-size: 15px;
  line-height: 1.9;
  color: var(--an-ink);
  white-space: pre-wrap;
  word-break: break-word;
}
.ta-text-selectable {
  cursor: text;
  user-select: text;
}
.ta-entity {
  color: inherit;
}
.ta-block {
  margin-top: 14px;
  padding: 14px 16px;
  background: #fff;
  border: 1px solid var(--an-line-soft);
  border-radius: 8px;
}
.ta-block-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--an-ink);
  margin-bottom: 10px;
}
.ta-sub {
  margin-left: 8px;
  font-size: 12px;
  font-weight: 400;
  color: var(--an-muted);
}
.ta-labels {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.ta-chip {
  border: 1px solid #e2e8f0;
  border-radius: 15px;
  padding: 3px 14px;
  font-size: 13px;
  cursor: pointer;
  background: #fff;
  transition: all 0.15s;
  outline: none;
}
.ta-chip:hover {
  transform: translateY(-1px);
}
.ta-pending {
  margin-bottom: 10px;
  padding: 8px 10px;
  border-radius: 6px;
  background: #eff6ff;
  color: #1d4ed8;
  font-size: 12px;
}
.ta-entity-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ta-entity-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 6px;
  background: #f8fafc;
  font-size: 13px;
}
.ta-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}
.ta-entity-name {
  color: var(--an-muted);
  font-size: 12px;
  flex-shrink: 0;
}
.ta-entity-text {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--an-ink);
}
.ta-remove {
  color: #94a3b8;
  cursor: pointer;
}
.ta-remove:hover {
  color: #ef4444;
}
.ta-hint {
  margin-top: 10px;
  font-size: 12px;
  color: #94a3b8;
}
</style>
