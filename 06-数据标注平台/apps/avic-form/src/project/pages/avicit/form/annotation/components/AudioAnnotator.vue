<template>
  <div class="aa-root">
    <div class="aa-player">
      <div class="aa-player-head">
        <a-icon type="audio" class="aa-player-icon" />
        <div>
          <div class="aa-player-title">{{ fileName || '音频样本' }}</div>
          <div class="aa-player-sub">播放后按说话人切分区间，并录入转写文本</div>
        </div>
      </div>
      <audio
        v-if="src"
        ref="audio"
        :src="src"
        controls
        class="aa-audio"
        @timeupdate="onTimeUpdate"
      ></audio>
      <div v-else class="aa-no-file">该样本未附带音频文件（可通过数据集上传后重新发布任务）</div>
      <div class="aa-time">
        当前时间 <b class="an-num">{{ currentTime.toFixed(1) }}s</b>
        <a-button v-if="!readonly" size="small" type="primary" ghost icon="plus" @click="addSegment">
          从当前时间切分
        </a-button>
      </div>
    </div>

    <div class="aa-block">
      <div class="aa-block-title">转写文本</div>
      <a-textarea
        v-model="transcript"
        :rows="4"
        :max-length="2000"
        :disabled="readonly"
        placeholder="请输入完整转写文本（可只填写关键内容）"
        @change="emit"
      />
    </div>

    <div class="aa-block">
      <div class="aa-block-title">
        说话人区间
        <span class="aa-sub">共 {{ segments.length }} 段</span>
      </div>
      <div v-if="!segments.length" class="aa-empty">还没有区间，播放到目标位置后点击「从当前时间切分」</div>
      <div v-for="(seg, i) in segments" :key="i" class="aa-seg">
        <div class="aa-seg-row">
          <span class="aa-seg-index">#{{ i + 1 }}</span>
          <a-input-number
            v-model="seg.start"
            :min="0"
            :step="0.1"
            size="small"
            :disabled="readonly"
            class="aa-seg-time"
            @change="emit"
          />
          <span class="aa-seg-sep">→</span>
          <a-input-number
            v-model="seg.end"
            :min="0"
            :step="0.1"
            size="small"
            :disabled="readonly"
            class="aa-seg-time"
            @change="emit"
          />
          <a-select
            v-model="seg.speaker"
            size="small"
            class="aa-seg-speaker"
            :disabled="readonly"
            @change="emit"
          >
            <a-select-option v-for="l in labels" :key="l.key" :value="l.key">{{ l.name }}</a-select-option>
          </a-select>
          <a-input
            v-model="seg.text"
            size="small"
            placeholder="该区间的文本"
            :disabled="readonly"
            @change="emit"
          />
          <a-icon v-if="!readonly" type="delete" class="aa-seg-del" @click="removeSegment(i)" />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'AudioAnnotator',
  props: {
    src: { type: String, default: '' },
    fileName: { type: String, default: '' },
    labels: { type: Array, default: () => [] },
    value: { type: Object, default: () => ({}) },
    readonly: { type: Boolean, default: false }
  },
  data() {
    return {
      currentTime: 0,
      transcript: '',
      segments: []
    }
  },
  watch: {
    value: {
      immediate: true,
      deep: true,
      handler(val) {
        if (!val) return
        this.transcript = val.transcript || ''
        this.segments = (val.segments || []).map(s => ({ ...s }))
      }
    }
  },
  methods: {
    onTimeUpdate(e) {
      this.currentTime = e.target.currentTime || 0
    },
    addSegment() {
      if (this.readonly) return
      this.segments.push({
        start: +this.currentTime.toFixed(1),
        end: +(this.currentTime + 3).toFixed(1),
        speaker: this.labels.length ? this.labels[0].key : '',
        text: ''
      })
      this.emit()
    },
    removeSegment(i) {
      if (this.readonly) return
      this.segments.splice(i, 1)
      this.emit()
    },
    emit() {
      this.$emit('input', {
        transcript: this.transcript,
        segments: this.segments.map(s => ({
          start: Number(s.start || 0),
          end: Number(s.end || 0),
          speaker: s.speaker,
          text: s.text
        }))
      })
    }
  }
}
</script>

<style scoped>
.aa-player {
  padding: 16px;
  background: #fff;
  border: 1px solid var(--an-line-soft);
  border-radius: 8px;
}
.aa-player-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.aa-player-icon {
  font-size: 26px;
  color: #7c3aed;
}
.aa-player-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--an-ink);
}
.aa-player-sub {
  font-size: 12px;
  color: var(--an-muted);
}
.aa-audio {
  width: 100%;
}
.aa-no-file {
  padding: 18px;
  text-align: center;
  color: var(--an-muted);
  background: #f8fafc;
  border-radius: 6px;
  font-size: 13px;
}
.aa-time {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 10px;
  font-size: 13px;
  color: var(--an-muted);
}
.aa-block {
  margin-top: 14px;
  padding: 14px 16px;
  background: #fff;
  border: 1px solid var(--an-line-soft);
  border-radius: 8px;
}
.aa-block-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--an-ink);
  margin-bottom: 10px;
}
.aa-sub {
  margin-left: 8px;
  font-size: 12px;
  font-weight: 400;
  color: var(--an-muted);
}
.aa-empty {
  font-size: 12px;
  color: #94a3b8;
  padding: 8px 0;
}
.aa-seg {
  padding: 6px 0;
  border-bottom: 1px dashed #eef2f7;
}
.aa-seg:last-child {
  border-bottom: none;
}
.aa-seg-row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.aa-seg-index {
  width: 32px;
  font-size: 12px;
  color: #94a3b8;
  flex-shrink: 0;
}
.aa-seg-time {
  width: 88px;
  flex-shrink: 0;
}
.aa-seg-sep {
  color: #94a3b8;
}
.aa-seg-speaker {
  width: 100px;
  flex-shrink: 0;
}
.aa-seg-del {
  color: #94a3b8;
  cursor: pointer;
  flex-shrink: 0;
}
.aa-seg-del:hover {
  color: #ef4444;
}
</style>
