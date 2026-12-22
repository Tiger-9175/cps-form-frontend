<template>
  <div class="agent-tab-frame">
    <iframe
      v-if="url"
      :key="url"
      :src="url"
      class="agent-tab-iframe"
      frameborder="0"
      allow="clipboard-read; clipboard-write; fullscreen"
      allowfullscreen
    ></iframe>
    <div v-else class="agent-tab-empty">
      <a-empty description="该智能体未配置访问地址" />
    </div>
  </div>
</template>

<script>
/**
 * 门户页卡方式打开的智能体容器。
 * 路由 meta 携带 agentName / agentUrl，由 portal 页签框架承载；
 * 每个智能体使用独立的路由名与 componentName，切换页签时互不串页。
 */
export default {
  name: 'AgentTabFrame',
  computed: {
    url() {
      const meta = (this.$route && this.$route.meta) || {}
      return meta.agentUrl || ''
    }
  }
}
</script>

<style scoped>
.agent-tab-frame {
  width: 100%;
  height: calc(100vh - 140px);
  min-height: 520px;
  background: #fff;
}
.agent-tab-iframe {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
}
.agent-tab-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
}
</style>
