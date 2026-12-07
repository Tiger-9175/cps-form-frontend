<template>
  <div class="agent-return">
    <a-spin :spinning="pending" tip="正在完成登录…">
      <div class="agent-return__box">{{ message }}</div>
    </a-spin>
  </div>
</template>

<script>
import { AGENT_LAUNCH_STORAGE_KEY, confirmAgent, isHttpUrl, unwrap } from './api';

export default {
  name: 'AgentMarketReturn',
  data () {
    return { pending: true, message: '正在完成登录，请稍候…' };
  },
  mounted () {
    this.run();
  },
  methods: {
    fail (text) {
      this.pending = false;
      this.message = text + '　请返回超市重新打开该智能体。';
    },
    async run () {
      const query = this.$route.query;
      const launchId = query.launchId;
      const state = query.state;
      const challenge = query.challenge;

      // 只认本标签页发起的那次启动，防止被别人构造的链接带入
      let saved = null;
      try {
        saved = JSON.parse(window.sessionStorage.getItem(AGENT_LAUNCH_STORAGE_KEY) || 'null');
      } catch (e) {
        saved = null;
      }
      if (!saved || !saved.launchId || saved.launchId !== launchId || saved.state !== state) {
        this.fail('本次登录与当前窗口不匹配。');
        return;
      }
      if (typeof challenge !== 'string' || !challenge) {
        this.fail('缺少校验参数。');
        return;
      }

      try {
        // 先清理本标签页记录和地址栏参数，再使用内存中的事务信息完成确认。
        window.sessionStorage.removeItem(AGENT_LAUNCH_STORAGE_KEY);
        if (window.history && window.history.replaceState) {
          window.history.replaceState(null, '', window.location.pathname);
        }
        const data = unwrap(await confirmAgent({ launchId, state, challenge }));
        if (!data || data.action !== 'post' || !isHttpUrl(data.url) || !data.ticket) {
          this.fail('未取得登录票据。');
          return;
        }
        this.submitTicket(data.url, data.ticket);
      } catch (e) {
        this.fail('登录确认失败。');
      }
    },
    // 顶层表单 POST：不依赖跨站 Cookie，也避免票据出现在地址栏
    submitTicket (action, ticket) {
      const form = document.createElement('form');
      form.method = 'POST';
      form.action = action;
      form.style.display = 'none';

      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = 'ticket';
      input.value = ticket;
      form.appendChild(input);

      document.body.appendChild(form);
      form.submit();
    }
  }
};
</script>

<style scoped>
.agent-return {
  padding: 80px 20px;
  text-align: center;
}
.agent-return__box {
  color: rgba(0, 0, 0, 0.45);
  font-size: 14px;
  min-height: 40px;
}
</style>
