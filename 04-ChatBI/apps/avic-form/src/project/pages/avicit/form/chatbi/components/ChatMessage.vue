<!--
  对话消息行（与智能体市场单智能体对话对齐）
  · user：右对齐，浅色气泡
  · assistant：左对齐，头像 + 名称 + 耗时/时间 + AssistantMessage 卡片
-->
<template>
  <div class="chat-message" :class="isUser ? 'is-user' : 'is-assistant'">
    <div class="msg-avatar" :class="isUser ? 'avatar-user' : 'avatar-agent'">
      {{ isUser ? '我' : '智' }}
    </div>
    <div class="msg-body">
      <div class="msg-meta">
        <span class="msg-role">{{ isUser ? '我' : '智能问数' }}</span>
        <span v-if="!isUser && costText" class="msg-cost">{{ costText }}</span>
        <span v-if="timeText" class="msg-time">{{ timeText }}</span>
      </div>

      <template v-if="isUser">
        <div class="msg-bubble user-bubble">{{ msg.text }}</div>
        <div v-if="typeof msg.id === 'number'" class="user-actions">
          <a @click="$emit('edit', msg)">编辑</a>
        </div>
      </template>
      <AssistantMessage v-else :msg="msg" />
    </div>
  </div>
</template>

<script>
import AssistantMessage from './AssistantMessage.vue'

export default {
  name: 'ChatBiMessage',
  components: { AssistantMessage },
  emits: ['edit'],
  props: {
    msg: { type: Object, required: true }
  },
  computed: {
    isUser() {
      return this.msg.role === 'user'
    },
    costText() {
      const ms = this.msg.result && this.msg.result.elapsedMs
      if (!ms) return ''
      return ms >= 1000 ? (ms / 1000).toFixed(1) + 's' : ms + 'ms'
    },
    timeText() {
      const t = this.msg.time
      if (!t) return ''
      const d = new Date(t)
      if (isNaN(d.getTime())) return String(t)
      const p = n => (n < 10 ? '0' : '') + n
      return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate())
        + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds())
    }
  }
}
</script>

<style scoped>
.chat-message {
  display: flex;
  gap: 10px;
  padding: 10px 4px;
}

.chat-message.is-user {
  flex-direction: row-reverse;
}

.msg-avatar {
  width: 34px;
  height: 34px;
  border-radius: 10px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
}

.avatar-user {
  background: linear-gradient(135deg, #2563eb, #0ea5e9);
}

.avatar-agent {
  background: linear-gradient(135deg, #7c3aed, #06b6d4);
}

.msg-body {
  max-width: min(960px, 86%);
  min-width: 0;
}

.is-user .msg-body {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
}

.msg-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
  font-size: 12px;
  color: #94a3b8;
}

.is-user .msg-meta {
  justify-content: flex-end;
}

.msg-role {
  color: #475569;
  font-weight: 600;
}

.msg-time {
  color: #b1b5c6;
}

.user-actions {
  margin-top: 2px;
  font-size: 11.5px;
  text-align: right;
}

.user-actions a {
  color: #6366f1;
}

.user-bubble {
  padding: 10px 14px;
  border-radius: 12px;
  font-size: 14px;
  line-height: 1.75;
  word-break: break-word;
  white-space: pre-wrap;
  background: #eef2ff;
  border: 1px solid #dbeafe;
  color: #1f2937;
}

/* AssistantMessage 自身是卡片，嵌入消息体后占满可用宽度 */
.msg-body ::v-deep .assistant-message {
  max-width: 100%;
}
</style>
