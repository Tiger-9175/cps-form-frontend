<template>
  <div class="chat-page">
    <section class="chat-section">
      <ChatView />
    </section>
  </div>
</template>

<script>
import ChatView from '../components/ChatView.vue'

export default {
  name: 'PortalChatPage',
  components: { ChatView }
}
</script>

<style scoped>
.chat-page {
  display: flex;
  height: 100%;
  min-height: 0;
}

.chat-section {
  flex: 1;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
</style>
