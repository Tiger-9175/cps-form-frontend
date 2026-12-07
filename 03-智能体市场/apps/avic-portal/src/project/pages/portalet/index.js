import { defineAsyncComponent } from 'vue';

// 扩展自定义门户小页组件，请在此处导出
// 参考 apps\avic-template\src\platform\pages\portalet\portletCards\index.js
// 注册后可在「门户配置设计器」里拖到首页，作为门户部件使用。
export default {
  AgentMarketPanel: defineAsyncComponent(() => import('../agentMarket/Panel.vue'))
};
