<!--
  质量问题 — Container 组件（V5.3 数据质量模块精简；P0-8 增加「问题族」页签）
  合并：问题族（聚合视图，解决万级明细"看不了"）+ 质量问题（明细列表）
  2026-08-31 下线"废弃表识别"tab：后端无 /abandoned-tables 接口，生产模式空页
-->
<template>
  <div class="quality-govern">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="families" tab="问题族">
          <IssueFamilyView @drill="handleDrill" />
        </a-tab-pane>
        <a-tab-pane key="issues" tab="问题明细">
          <!-- P1-3：透传 pageParams，供仪表盘卡片下钻时携带 status/issueType 等筛选条件
               （导航不会改写路由 query，故必须经 props 传递）
               2026-09-12：合并问题族下钻参数 —— 从「问题族」点"明细"时，
               携带 rootCauseKey 让明细直接落到该族，用户不必再手工配筛选 -->
          <IssuesView :page-params="effectiveParams" @navigate="handleNavigate" />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import IssuesView from './IssuesView.vue'
import IssueFamilyView from './IssueFamilyView.vue'

export default {
  name: 'QualityGovernContainer',
  components: {
    IssuesView,
    IssueFamilyView
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'families',
      /** 问题族下钻参数：非空时优先于 pageParams（用户此刻的意图是"只看这一族"）。 */
      drillParams: null
    }
  },
  computed: {
    /**
     * 传给明细页的筛选条件。
     * 下钻态（drillParams 非空）优先：从问题族进来时不再叠加仪表盘带来的 status 等条件，
     * 避免"只看这一族"的意图被额外条件收窄；用户在明细页手动改动后可通过页内提示条移除。
     */
    effectiveParams() {
      return this.drillParams || this.pageParams || {}
    }
  },
  mounted() {
    this.checkAutoTabFromParams()
  },
  activated() {
    this.checkAutoTabFromParams()
  },
  methods: {
    checkAutoTabFromParams() {
      var params = this.pageParams || {}
      if (params.activeTab) {
        this.activeTab = params.activeTab
      }
    },
    handleNavigate(payload) {
      this.$emit('navigate', payload)
    },
    /**
     * 问题族下钻：切到「问题明细」并携带该族的筛选条件。
     *
     * 2026-09-12 修复：原实现只切页签 + 弹提示，没有把参数传给明细页
     * （注释自认"暂不支持按根因键精确过滤（P1 补）"）→ 用户仍需手工配筛选。
     * 现改为下发 rootCauseKey（后端已支持精确过滤），落在明细页即自动筛选。
     *
     * 只传 rootCauseKey，不再附带 issueType：根因键本身已含"问题类型@所属库"，
     * 若同时设置「问题类型」下拉，用户点"清除该族筛选"后会残留一个自己没选过的类型条件。
     */
    handleDrill(payload) {
      var p = payload || {}
      this.drillParams = { rootCauseKey: p.rootCauseKey }
      this.activeTab = 'issues'
      this.$message.success('已按问题族「' + (p.rootCauseKey || '') + '」筛选明细')
    }
  }
}
</script>

<style scoped>
.quality-govern {
  padding: 0;
}
</style>
