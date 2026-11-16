<!--
  对话输入区
  · Enter 发送、Shift+Enter 换行（与主流对话产品一致）
  · 分析中禁用输入，避免重复提交
-->
<template>
  <div class="chat-composer">
    <div class="composer-box" :class="{ 'is-disabled': disabled }">
      <a-textarea
        v-model="text"
        class="composer-input"
        :auto-size="{ minRows: 2, maxRows: 6 }"
        :placeholder="placeholder"
        :disabled="disabled"
        :max-length="4000"
        @keydown="onKeydown"
      />
      <div class="composer-bar">
        <span class="composer-tip">
          <template v-if="streaming">正在分析，可点击停止</template>
          <template v-else-if="disabled">{{ disabledTip }}</template>
          <template v-else>Enter 发送 · Shift + Enter 换行</template>
        </span>
        <div class="composer-actions">
          <span class="composer-count">{{ text.length }}/4000</span>
          <a-button
            v-if="streaming"
            size="small"
            icon="stop"
            @click="$emit('stop')"
          >停止</a-button>
          <a-button
            v-else
            type="primary"
            size="small"
            icon="send"
            :disabled="disabled || !text.trim()"
            @click="submit"
          >发送</a-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'ChatComposer',
  props: {
    /** 是否禁止输入（分析中 / 无可用会话） */
    disabled: {
      type: Boolean,
      default: false
    },
    /** 是否正在生成，展示“停止”按钮 */
    streaming: {
      type: Boolean,
      default: false
    },
    placeholder: {
      type: String,
      default: '输入你的问题，Enter 发送'
    },
    disabledTip: {
      type: String,
      default: '当前不可发送'
    }
  },
  data() {
    return {
      text: ''
    }
  },
  methods: {
    onKeydown(e) {
      // Enter 发送；Shift+Enter / 输入法组合键保持换行
      if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229) return
      e.preventDefault()
      this.submit()
    },
    submit() {
      if (this.disabled) return
      const value = (this.text || '').trim()
      if (!value) return
      this.$emit('send', value)
      this.text = ''
    },
    /** 供父组件回填（如点击推荐问题） */
    setText(value) {
      this.text = value || ''
    },
    focus() {
      const el = this.$el && this.$el.querySelector('textarea')
      if (el) el.focus()
    }
  }
}
</script>

<style scoped>
.chat-composer {
  flex-shrink: 0;
  padding: 10px 16px 12px;
  background: #fff;
  border-top: 1px solid #f0f2f5;
}
.composer-box {
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 8px 10px 6px;
  background: #fff;
  transition: border-color 0.2s, box-shadow 0.2s;
}
.composer-box:focus-within {
  border-color: #8b5cf6;
  box-shadow: 0 0 0 3px rgba(139, 92, 246, 0.12);
}
.composer-box.is-disabled {
  background: #f8fafc;
}
.composer-input {
  border: none !important;
  box-shadow: none !important;
  padding: 0;
  resize: none;
  font-size: 14px;
}
.composer-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 4px;
}
.composer-tip {
  font-size: 12px;
  color: #94a3b8;
}
.composer-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.composer-count {
  font-size: 12px;
  color: #cbd5e1;
}
</style>
