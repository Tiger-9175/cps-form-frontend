<template>
  <div class="agent-launch">
    <a-spin :spinning="true" tip="正在打开…">
      <div class="agent-launch__box">{{ message }}</div>
    </a-spin>
  </div>
</template>

<script>
import { AGENT_LAUNCH_STORAGE_KEY, launchAgent, readLaunch } from './api';

export default {
  name: 'AgentMarketLaunch',
  data () {
    return { message: '正在打开智能体，请稍候…' };
  },
  mounted () {
    this.run();
  },
  methods: {
    async run () {
      const code = this.$route.query.code;
      if (!code) {
        this.message = '缺少应用参数，请返回超市重新打开。';
        return;
      }
      try {
        const data = readLaunch(await launchAgent(code));
        if (!data) {
          this.message = '未取得打开地址，请返回超市重试。';
          return;
        }
        if (data.action === 'open') {
          // 共享工具或普通登录：直接替换当前标签页
          window.location.replace(data.url);
          return;
        }
        // 免密启动：记下本次事务，回跳页要核对
        window.sessionStorage.setItem(AGENT_LAUNCH_STORAGE_KEY, JSON.stringify({
          launchId: data.launchId,
          state: data.state,
          code,
          ts: Date.now()
        }));
        window.location.replace(data.url);
      } catch (e) {
        // 平台拦截器已弹出后端文案，这里只兜底提示
        this.message = '打开失败，请返回超市重试。';
      }
    }
  }
};
</script>

<style scoped>
.agent-launch {
  padding: 80px 20px;
  text-align: center;
}
.agent-launch__box {
  color: rgba(0, 0, 0, 0.45);
  font-size: 14px;
  min-height: 40px;
}
</style>
