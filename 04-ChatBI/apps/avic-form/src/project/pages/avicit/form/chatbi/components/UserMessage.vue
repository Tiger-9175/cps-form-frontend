<template>
  <div class="user-message">
    <div class="bubble">{{ text }}</div>
  </div>
</template>

<script>
export default {
  name: 'UserMessage',
  props: {
    text: { type: String, default: '' }
  }
}
</script>

<style scoped>
.user-message {
  display: flex;
  justify-content: flex-end;
}

.bubble {
  background: linear-gradient(135deg, #4f46e5, #8b5cf6);
  color: #fff;
  padding: 10px 16px;
  border-radius: 16px 16px 4px 16px;
  max-width: 72%;
  font-size: 14px;
  line-height: 1.6;
  word-break: break-word;
  box-shadow: 0 4px 14px rgba(99, 102, 241, 0.28);
}
</style>
