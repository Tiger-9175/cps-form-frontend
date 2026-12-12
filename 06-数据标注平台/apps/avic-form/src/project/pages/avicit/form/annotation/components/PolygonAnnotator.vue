<!--
  多边形分割标注器：归一化坐标，支持缩放/平移/顶点撤销/闭合/删除。
  结果契约：{ shapes: [{ label, points: [[x,y], ...] }] }
-->
<template>
  <div class="pa-root">
    <div v-if="!readonly" class="pa-toolbar">
      <span class="pa-toolbar-label">当前标签</span>
      <button
        v-for="l in labels"
        :key="l.key"
        class="pa-label-chip"
        :class="{ active: currentLabel === l.key }"
        :style="chipStyle(l)"
        @click="currentLabel = l.key"
      >{{ l.name }}</button>

      <a-radio-group v-model="mode" size="small" button-style="solid" class="pa-mode">
        <a-radio-button value="draw">绘制</a-radio-button>
        <a-radio-button value="pan">平移</a-radio-button>
      </a-radio-group>

      <a-button size="small" icon="undo" :disabled="!draft.length" @click="undoPoint">撤销点</a-button>
      <a-button size="small" icon="close-circle" :disabled="draft.length < 3" @click="closePolygon">闭合</a-button>
      <a-button size="small" icon="delete" :disabled="selected < 0" @click="removeSelected">删除</a-button>
      <a-button size="small" icon="fullscreen-exit" :disabled="scale === 1 && tx === 0 && ty === 0" @click="resetView">复位</a-button>
      <span class="pa-tip">{{ tip }}</span>
    </div>

    <div
      ref="stage"
      class="pa-stage"
      :class="{ readonly: readonly, panning: panning }"
      @wheel.prevent="onWheel"
      @mousedown="onDown"
      @mousemove="onMove"
      @mouseup="onUp"
      @mouseleave="onUp"
    >
      <div class="pa-canvas" :style="canvasStyle">
        <img ref="img" :src="src" class="pa-img" draggable="false" @dragstart.prevent />
        <svg class="pa-svg" viewBox="0 0 1 1" preserveAspectRatio="none">
          <polygon
            v-for="(s, i) in shapes"
            :key="'s' + i"
            :points="pointsAttr(s.points)"
            :class="{ active: selected === i }"
            :style="{ stroke: colorOf(s.label), fill: fillOf(s.label) }"
            vector-effect="non-scaling-stroke"
            @mousedown.stop="select(i)"
          />
          <polyline
            v-if="draft.length"
            :points="pointsAttr(draft)"
            class="pa-draft"
            vector-effect="non-scaling-stroke"
          />
          <circle
            v-for="(p, i) in draft"
            :key="'p' + i"
            :cx="p[0]"
            :cy="p[1]"
            r="0.006"
            class="pa-point"
            vector-effect="non-scaling-stroke"
          />
        </svg>
      </div>
    </div>

    <div class="pa-footer">
      <span>已标注 <b class="an-num">{{ shapes.length }}</b> 个多边形</span>
      <span v-if="selected >= 0" class="an-muted">
        选中：{{ nameOf(shapes[selected].label) }}（{{ shapes[selected].points.length }} 个点）
      </span>
      <span v-if="zoomText" class="an-muted">{{ zoomText }}</span>
    </div>
  </div>
</template>

<script>
export default {
  name: 'PolygonAnnotator',
  props: {
    src: { type: String, default: '' },
    labels: { type: Array, default: () => [] },
    shapes: { type: Array, default: () => [] },
    readonly: { type: Boolean, default: false }
  },
  data() {
    return {
      items: [],
      currentLabel: '',
      mode: 'draw',
      draft: [],
      selected: -1,
      scale: 1,
      tx: 0,
      ty: 0,
      panning: false,
      panStart: null
    }
  },
  computed: {
    canvasStyle() {
      return {
        transform: `translate(${this.tx}px, ${this.ty}px) scale(${this.scale})`
      }
    },
    tip() {
      if (this.mode === 'pan') return '拖拽平移，滚轮缩放'
      return '依次点击落点，回到起点或点「闭合」完成多边形'
    },
    zoomText() {
      if (this.scale === 1 && this.tx === 0 && this.ty === 0) return ''
      return `缩放 ${Math.round(this.scale * 100)}%`
    }
  },
  watch: {
    shapes: {
      immediate: true,
      deep: true,
      handler(val) {
        this.items = (val || []).map(s => ({
          label: s.label,
          points: (s.points || []).map(p => [Number(p[0]), Number(p[1])])
        }))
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
      return l ? l.color : '#38bdf8'
    },
    fillOf(key) {
      const c = this.colorOf(key)
      return c + '33'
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
    pointsAttr(points) {
      return (points || []).map(p => `${p[0]},${p[1]}`).join(' ')
    },
    point(e) {
      const img = this.$refs.img
      if (!img) return { x: 0, y: 0 }
      const rect = img.getBoundingClientRect()
      const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
      const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height))
      return { x, y }
    },
    onDown(e) {
      if (this.readonly) return
      const pan = this.mode === 'pan' || e.button === 1 || e.altKey
      if (pan) {
        this.panning = true
        this.panStart = { x: e.clientX, y: e.clientY, tx: this.tx, ty: this.ty }
        return
      }
      if (e.button !== 0) return
      if (!this.currentLabel) {
        this.$message.warning('请先在模板中配置标签')
        return
      }
      const p = this.point(e)
      if (this.draft.length >= 3) {
        const first = this.draft[0]
        const dx = p.x - first[0]
        const dy = p.y - first[1]
        if (Math.sqrt(dx * dx + dy * dy) < 0.02) {
          this.closePolygon()
          return
        }
      }
      this.draft.push([+p.x.toFixed(4), +p.y.toFixed(4)])
    },
    onMove(e) {
      if (!this.panning || !this.panStart) return
      this.tx = this.panStart.tx + (e.clientX - this.panStart.x)
      this.ty = this.panStart.ty + (e.clientY - this.panStart.y)
    },
    onUp() {
      this.panning = false
      this.panStart = null
    },
    onWheel(e) {
      if (this.readonly) return
      const next = this.scale * (e.deltaY < 0 ? 1.12 : 0.89)
      this.scale = Math.max(1, Math.min(6, next))
      if (this.scale === 1) {
        this.tx = 0
        this.ty = 0
      }
    },
    resetView() {
      this.scale = 1
      this.tx = 0
      this.ty = 0
    },
    undoPoint() {
      this.draft.pop()
    },
    closePolygon() {
      if (this.draft.length < 3) return
      this.items.push({
        label: this.currentLabel,
        points: this.draft.slice()
      })
      this.draft = []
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
      this.$emit('input', this.items.map(s => ({
        label: s.label,
        points: s.points.map(p => [p[0], p[1]])
      })))
    }
  }
}
</script>

<style scoped>
.pa-root {
  width: 100%;
}
.pa-toolbar {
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
.pa-toolbar-label {
  font-size: 12px;
  color: var(--an-muted);
}
.pa-label-chip {
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 2px 12px;
  font-size: 12px;
  cursor: pointer;
  outline: none;
  transition: all 0.15s;
}
.pa-mode {
  margin-left: 4px;
}
.pa-tip {
  margin-left: auto;
  font-size: 12px;
  color: #94a3b8;
}
.pa-stage {
  position: relative;
  overflow: hidden;
  min-height: 320px;
  background: #0b1c30;
  border-radius: 8px;
  cursor: crosshair;
  user-select: none;
}
.pa-stage.readonly {
  cursor: default;
}
.pa-stage.panning {
  cursor: grabbing;
}
.pa-canvas {
  position: relative;
  width: 100%;
  transform-origin: 0 0;
  transition: transform 0.08s ease-out;
}
.pa-img {
  display: block;
  width: 100%;
  height: auto;
  pointer-events: none;
}
.pa-svg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.pa-svg polygon {
  cursor: pointer;
  stroke-width: 2;
}
.pa-svg polygon.active {
  stroke-width: 3;
  fill-opacity: 0.35;
}
.pa-draft {
  fill: none;
  stroke: #fbbf24;
  stroke-width: 2;
  stroke-dasharray: 5 4;
}
.pa-point {
  fill: #fbbf24;
  stroke: #0b1c30;
  stroke-width: 1;
}
.pa-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 8px;
  font-size: 12px;
  color: var(--an-muted);
}
</style>
