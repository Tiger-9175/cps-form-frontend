<template>
  <div class="ia-root">
    <div v-if="!readonly" class="ia-toolbar">
      <span class="ia-toolbar-label">当前标签</span>
      <button
        v-for="l in labels"
        :key="l.key"
        class="ia-label-chip"
        :class="{ active: currentLabel === l.key }"
        :style="chipStyle(l)"
        @click="currentLabel = l.key"
      >
        {{ l.name }}
      </button>
      <a-button size="small" icon="delete" :disabled="selected < 0" @click="removeSelected">
        删除选中框
      </a-button>
      <span class="ia-tip">在图片上按住鼠标拖拽即可框选</span>
    </div>

    <div
      ref="stage"
      class="ia-stage"
      :class="{ readonly: readonly }"
      @mousedown="onDown"
      @mousemove="onMove"
      @mouseup="onUp"
      @mouseleave="onUp"
    >
      <img ref="img" :src="src" class="ia-img" draggable="false" @dragstart.prevent />
      <div
        v-for="(box, i) in items"
        :key="i"
        class="ia-box"
        :class="{ active: i === selected }"
        :style="boxStyle(box)"
        @mousedown.stop="select(i)"
      >
        <span class="ia-box-label" :style="{ background: colorOf(box.label) }">
          {{ nameOf(box.label) }}
        </span>
      </div>
      <div v-if="drawing" class="ia-box ia-drawing" :style="boxStyle(draft)"></div>
      <div v-if="!items.length && !readonly" class="ia-empty-tip">
        <a-icon type="select" /> 拖拽框选目标
      </div>
    </div>
    <div class="ia-footer">
      <span>已标注 <b class="an-num">{{ items.length }}</b> 个目标</span>
      <span v-if="selected >= 0" class="an-muted">
        选中：{{ nameOf(items[selected].label) }}（{{ pct(items[selected].w) }} × {{ pct(items[selected].h) }}）
      </span>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ImageAnnotator',
  props: {
    src: { type: String, default: '' },
    labels: { type: Array, default: () => [] },
    boxes: { type: Array, default: () => [] },
    readonly: { type: Boolean, default: false }
  },
  data() {
    return {
      items: [],
      currentLabel: '',
      drawing: false,
      startX: 0,
      startY: 0,
      draft: { x: 0, y: 0, w: 0, h: 0 },
      selected: -1
    }
  },
  watch: {
    boxes: {
      immediate: true,
      handler(val) {
        this.items = (val || []).map(b => ({ ...b }))
      }
    },
    labels: {
      immediate: true,
      handler(val) {
        if (!this.currentLabel && val && val.length) {
          this.currentLabel = val[0].key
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
      const active = this.currentLabel === l.key
      return {
        borderColor: active ? l.color : '#e2e8f0',
        color: active ? '#fff' : '#334155',
        background: active ? l.color : '#fff'
      }
    },
    pct(v) {
      return Math.round(Number(v || 0) * 100) + '%'
    },
    boxStyle(box) {
      return {
        left: Number(box.x) * 100 + '%',
        top: Number(box.y) * 100 + '%',
        width: Number(box.w) * 100 + '%',
        height: Number(box.h) * 100 + '%',
        borderColor: this.colorOf(box.label)
      }
    },
    point(e) {
      const rect = this.$refs.stage.getBoundingClientRect()
      const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
      const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))
      return { x, y }
    },
    onDown(e) {
      if (this.readonly || e.button !== 0) return
      if (!this.currentLabel) {
        this.$message.warning('请先在模板中配置标签')
        return
      }
      const p = this.point(e)
      this.startX = p.x
      this.startY = p.y
      this.draft = { x: p.x, y: p.y, w: 0, h: 0 }
      this.drawing = true
      this.selected = -1
    },
    onMove(e) {
      if (!this.drawing) return
      const p = this.point(e)
      this.draft = {
        x: Math.min(this.startX, p.x),
        y: Math.min(this.startY, p.y),
        w: Math.abs(p.x - this.startX),
        h: Math.abs(p.y - this.startY)
      }
    },
    onUp() {
      if (!this.drawing) return
      this.drawing = false
      const d = this.draft
      if (d.w < 0.015 || d.h < 0.015) return
      this.items.push({
        label: this.currentLabel,
        x: +d.x.toFixed(4),
        y: +d.y.toFixed(4),
        w: +d.w.toFixed(4),
        h: +d.h.toFixed(4)
      })
      this.selected = this.items.length - 1
      this.emit()
    },
    select(i) {
      this.selected = i
    },
    removeSelected() {
      if (this.selected < 0) return
      this.items.splice(this.selected, 1)
      this.selected = -1
      this.emit()
    },
    emit() {
      this.$emit('input', this.items.map(b => ({ ...b })))
    }
  }
}
</script>

<style scoped>
.ia-root {
  width: 100%;
}
.ia-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 12px;
  margin-bottom: 10px;
  background: #fff;
  border: 1px solid var(--an-line-soft);
  border-radius: 8px;
}
.ia-toolbar-label {
  font-size: 12px;
  color: var(--an-muted);
  margin-right: 2px;
}
.ia-label-chip {
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 2px 12px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.15s;
  outline: none;
}
.ia-tip {
  margin-left: auto;
  font-size: 12px;
  color: #94a3b8;
}
.ia-stage {
  position: relative;
  width: 100%;
  border-radius: 8px;
  overflow: hidden;
  background: #0b1c30;
  cursor: crosshair;
  user-select: none;
}
.ia-stage.readonly {
  cursor: default;
}
.ia-img {
  display: block;
  width: 100%;
  height: auto;
  pointer-events: none;
}
.ia-box {
  position: absolute;
  border: 2px solid #2563eb;
  background: rgba(37, 99, 235, 0.06);
  border-radius: 2px;
  cursor: pointer;
}
.ia-box.active {
  box-shadow: 0 0 0 2px rgba(37, 99, 235, 0.25);
  background: rgba(37, 99, 235, 0.12);
}
.ia-drawing {
  border-style: dashed;
  pointer-events: none;
}
.ia-box-label {
  position: absolute;
  left: -2px;
  top: -20px;
  height: 18px;
  line-height: 18px;
  padding: 0 6px;
  border-radius: 3px 3px 0 0;
  color: #fff;
  font-size: 11px;
  white-space: nowrap;
}
.ia-empty-tip {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  padding: 8px 14px;
  border-radius: 18px;
  color: #cbd5e1;
  background: rgba(15, 39, 68, 0.55);
  font-size: 12px;
  pointer-events: none;
}
.ia-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 12px;
  color: var(--an-muted);
}
</style>
