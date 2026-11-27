<template>
  <div class="va-root">
    <div class="va-player">
      <video
        v-if="src"
        ref="video"
        :src="src"
        controls
        class="va-video"
        @timeupdate="onTimeUpdate"
      ></video>
      <div v-else class="va-no-file">该样本未附带视频文件</div>
      <div class="va-controls">
        <span class="va-time">当前 <b class="an-num">{{ currentTime.toFixed(1) }}s</b></span>
        <template v-if="!readonly">
          <button
            v-for="l in labels"
            :key="l.key"
            class="va-chip"
            :style="{ borderColor: l.color, color: l.color }"
            @click="addTag(l)"
          >记录「{{ l.name }}」</button>
        </template>
      </div>
    </div>

    <div class="va-block">
      <div class="va-block-title">时间点标签（{{ tags.length }}）</div>
      <div v-if="!tags.length" class="va-empty">播放视频后点击上方标签，记录该时间点的分类</div>
      <div v-for="(t, i) in tags" :key="i" class="va-tag-item">
        <a class="va-tag-time" @click="seek(t.time)">{{ Number(t.time).toFixed(1) }}s</a>
        <a-tag :color="colorOf(t.label)">{{ nameOf(t.label) }}</a-tag>
        <a-input
          v-model="t.remark"
          size="small"
          placeholder="备注（选填）"
          :disabled="readonly"
          class="va-tag-remark"
          @change="emit"
        />
        <a-icon v-if="!readonly" type="delete" class="va-tag-del" @click="removeTag(i)" />
      </div>
    </div>

    <div class="va-block">
      <div class="va-block-title">整体备注</div>
      <a-textarea
        v-model="remark"
        :rows="3"
        :disabled="readonly"
        placeholder="记录画面质量、事件描述等"
        @change="emit"
      />
    </div>
  </div>
</template>

<script>
export default {
  name: 'VideoAnnotator',
  props: {
    src: { type: String, default: '' },
    labels: { type: Array, default: () => [] },
    value: { type: Object, default: () => ({}) },
    readonly: { type: Boolean, default: false }
  },
  data() {
    return {
      currentTime: 0,
      tags: [],
      remark: ''
    }
  },
  watch: {
    value: {
      immediate: true,
      deep: true,
      handler(val) {
        if (!val) return
        this.tags = (val.tags || []).map(t => ({ ...t }))
        this.remark = val.remark || ''
      }
    }
  },
  methods: {
    onTimeUpdate(e) {
      this.currentTime = e.target.currentTime || 0
    },
    colorOf(key) {
      const l = this.labels.find(x => x.key === key)
      return l ? l.color : '#2563eb'
    },
    nameOf(key) {
      const l = this.labels.find(x => x.key === key)
      return l ? l.name : key
    },
    addTag(l) {
      if (this.readonly) return
      this.tags.push({ time: +this.currentTime.toFixed(1), label: l.key, remark: '' })
      this.emit()
    },
    removeTag(i) {
      if (this.readonly) return
      this.tags.splice(i, 1)
      this.emit()
    },
    seek(t) {
      const video = this.$refs.video
      if (video) {
        video.currentTime = Number(t) || 0
        video.play()
      }
    },
    emit() {
      this.$emit('input', {
        tags: this.tags.map(t => ({ time: Number(t.time || 0), label: t.label, remark: t.remark })),
        remark: this.remark
      })
    }
  }
}
</script>

<style scoped>
.va-player {
  padding: 14px;
  background: #0b1c30;
  border-radius: 8px;
}
.va-video {
  width: 100%;
  max-height: 480px;
  border-radius: 6px;
  background: #000;
}
.va-no-file {
  padding: 40px;
  text-align: center;
  color: #94a3b8;
  font-size: 13px;
}
.va-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 10px;
}
.va-time {
  color: #cbd5e1;
  font-size: 12px;
  margin-right: 6px;
}
.va-chip {
  border: 1px solid #5eead4;
  background: transparent;
  border-radius: 14px;
  padding: 2px 12px;
  font-size: 12px;
  cursor: pointer;
}
.va-block {
  margin-top: 14px;
  padding: 14px 16px;
  background: #fff;
  border: 1px solid var(--an-line-soft);
  border-radius: 8px;
}
.va-block-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--an-ink);
  margin-bottom: 10px;
}
.va-empty {
  font-size: 12px;
  color: #94a3b8;
}
.va-tag-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
  border-bottom: 1px dashed #eef2f7;
}
.va-tag-time {
  font-family: monospace;
  font-size: 13px;
  color: var(--an-primary);
  width: 62px;
  flex-shrink: 0;
}
.va-tag-remark {
  flex: 1;
  min-width: 0;
}
.va-tag-del {
  color: #94a3b8;
  cursor: pointer;
}
.va-tag-del:hover {
  color: #ef4444;
}
</style>
