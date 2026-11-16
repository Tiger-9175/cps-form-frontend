<template>
  <div class="classification-main-view">
    <!-- 页面标题 -->
    <div class="page-section-header">
      <h3 class="page-title">
        <span class="title-bar"></span>
        <a-icon type="safety-certificate" class="title-icon" /> 数据分类分级管理
      </h3>
      <span style="color:#888;font-size:12px;max-width:480px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
        两套正交维度：①密级（保密法5级）③安全分类分级（GB/T 43697）
      </span>
    </div>
    <div class="content-card">
      <a-tabs v-model="activeTab" type="card" :animated="false" @change="onTabChange">
          <a-tab-pane key="grade" tab="① 密级定义（保密法5级）">
            <ClassificationGradeManage ref="gradeRef" />
          </a-tab-pane>
          <a-tab-pane key="gbt43697" tab="③ 安全分类分级（GB/T 43697）">
            <ClassificationGbt43697View ref="gbtRef" />
          </a-tab-pane>
          <a-tab-pane key="rule" tab="识别规则">
            <ClassificationRuleManage ref="ruleRef" />
          </a-tab-pane>
          <a-tab-pane key="scan" tab="扫描任务">
            <ClassificationScanManage ref="scanRef" />
          </a-tab-pane>
          <a-tab-pane key="audit" tab="审计日志">
            <ClassificationAuditLogView ref="auditRef" />
          </a-tab-pane>
          <a-tab-pane key="dashboard" tab="分级看板">
            <ClassificationDashboard ref="dashRef" />
          </a-tab-pane>
          <a-tab-pane key="derived" tab="派生打标">
            <DerivedSecurityMarkingView />
          </a-tab-pane>
        </a-tabs>
    </div>
  </div>
</template>

<script>
import ClassificationGradeManage from './ClassificationGradeManage.vue'
import ClassificationGbt43697View from './ClassificationGbt43697View.vue'
import ClassificationRuleManage from './ClassificationRuleManage.vue'
import ClassificationScanManage from './ClassificationScanManage.vue'
import ClassificationAuditLogView from './ClassificationAuditLogView.vue'
import ClassificationDashboard from './ClassificationDashboard.vue'
import DerivedSecurityMarkingView from './DerivedSecurityMarkingView.vue'

export default {
  name: 'ClassificationMainView',
  components: {
    ClassificationGradeManage,
    ClassificationGbt43697View,
    ClassificationRuleManage,
    ClassificationScanManage,
    ClassificationAuditLogView,
    ClassificationDashboard,
    DerivedSecurityMarkingView
  },
  data() {
    return {
      activeTab: 'grade'
    }
  },
  mounted() {
  },
  methods: {
    onTabChange(key) {
      // Tab 切换时触发对应子组件的数据加载
      const refMap = {
        grade: 'gradeRef',
        gbt43697: 'gbtRef',
        rule: 'ruleRef',
        scan: 'scanRef',
        audit: 'auditRef',
        dashboard: 'dashRef'
      }
      const refKey = refMap[key]
      if (refKey && this.$refs[refKey] && typeof this.$refs[refKey].loadData === 'function') {
        this.$refs[refKey].loadData()
      }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.classification-main-view {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: @space-lg;
  .content-card {
    flex: 1;
    display: flex;
    flex-direction: column;
    background: @bg-color;
    border-radius: @card-radius;
    overflow: hidden;
    box-shadow: @shadow-sm;
  }
  // 标签栏：固定高度不随内容变化
  ::v-deep .ant-tabs-card {
    .ant-tabs-nav {
      margin: 0;
      flex-shrink: 0;
    }
    .ant-tabs-tab {
      min-width: 90px;                 // 统一标签最小宽度
      text-align: center;
    }
    .ant-tabs-content-holder {
      flex: 1;
      overflow: hidden;
    }
    .ant-tabs-content {
      height: 100%;
    }
  }
}
</style>
