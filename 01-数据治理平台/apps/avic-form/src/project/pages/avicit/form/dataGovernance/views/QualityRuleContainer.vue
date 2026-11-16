<!--
  监控配置 — Container 组件（2026-09-11 质量模块重构 P0-4 / P1-4）
  页签：监控范围 + 监控条目 + 忽略规则 + 检查规则
  （2026-09-11 清理：下线 质量门禁 / 预警规则 / 标准派生规则——均为 6 栏目方案外的遗留功能）

  页签职责边界（避免重叠）：
    监控范围  —— 管"扫哪些库"（粗粒度，受控库清单）
    监控条目  —— 管"库里的哪些对象、查什么"（细粒度，检查任务的唯一范围来源）
    检查规则  —— 管"怎么查"（算法与阈值）
-->
<template>
  <div class="quality-rule">

    <a-card :bordered="false" >
      <a-tabs v-model="activeTab" type="card" :animated="false">
        <a-tab-pane key="monitor-scope" tab="监控范围">
          <MonitorScopeView />
        </a-tab-pane>
        <a-tab-pane key="monitor-item" tab="监控条目">
          <MonitorItemView />
        </a-tab-pane>
        <a-tab-pane key="ignore-rule" tab="忽略规则">
          <IgnoreRuleView />
        </a-tab-pane>
        <a-tab-pane key="check-rules" tab="检查规则">
          <CheckRulesView />
        </a-tab-pane>
        <!-- M2（2026-11-09）：派生规则 / 数仓规则原为独立菜单，三者共用 /quality/rules 同一资源，
             收敛为「监控配置」内的规则来源页签，避免同一规则在三处各改一遍 -->
        <a-tab-pane key="derived-rules" tab="派生规则">
          <DerivedQualityRulesView />
        </a-tab-pane>
        <a-tab-pane key="warehouse-rules" tab="数仓规则">
          <WarehouseQualityRuleView />
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import MonitorScopeView from './MonitorScopeView.vue'
import MonitorItemView from './MonitorItemView.vue'
import IgnoreRuleView from './IgnoreRuleView.vue'
import CheckRulesView from './CheckRulesView.vue'
import DerivedQualityRulesView from './DerivedQualityRulesView.vue'
import WarehouseQualityRuleView from './WarehouseQualityRuleView.vue'

export default {
  name: 'QualityRuleContainer',
  components: {
    MonitorScopeView,
    MonitorItemView,
    IgnoreRuleView,
    CheckRulesView,
    DerivedQualityRulesView,
    WarehouseQualityRuleView
  },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'monitor-scope'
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
    }
  }
}
</script>

<style scoped>
.quality-rule {
  padding: 0;
}
</style>
