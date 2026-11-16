<!--
  合规审计报告视图组件
  功能：按周/月/季度统计变更、质量、关系、表的审计报告
  样式规范：航枢设计令牌（@brand-primary / @text-color / @shadow-1 / @card-radius）
-->
<template>
  <SubPageLayout group="change" title="合规报告" icon="file-text">
    <div class="audit-report-view">
      <!-- 周期选择工具栏 -->
      <div class="report-toolbar">
        <span class="toolbar-label">统计周期：</span>
        <a-radio-group v-model="period" button-style="solid" size="small" @change="loadReport">
          <a-radio-button value="WEEK">近7天</a-radio-button>
          <a-radio-button value="MONTH">近30天</a-radio-button>
          <a-radio-button value="QUARTER">近90天</a-radio-button>
        </a-radio-group>
        <span class="period-tag">{{ periodLabel }}</span>
        <a-button type="primary" icon="export" @click="exportReport" class="export-btn">
          导出报告
        </a-button>
      </div>

      <!-- 变更统计区域 -->
      <div class="stat-section">
        <h3 class="section-title">
          <span class="title-bar"></span>变更统计
        </h3>
        <a-row :gutter="16">
          <a-col :span="8">
            <a-card :bordered="false" class="stat-card stat-card--blue">
              <a-statistic title="总变更数" :value="report.changeCount || 0" :value-style="valueStyle('blue')">
                <a-icon slot="prefix" type="swap" class="stat-icon stat-icon--blue" />
              </a-statistic>
            </a-card>
          </a-col>
          <a-col :span="8">
            <a-card :bordered="false" class="stat-card stat-card--green">
              <a-statistic title="已确认变更" :value="report.confirmedCount || 0" :value-style="valueStyle('green')">
                <a-icon slot="prefix" type="check-circle" class="stat-icon stat-icon--green" />
              </a-statistic>
            </a-card>
          </a-col>
          <a-col :span="8">
            <a-card :bordered="false" class="stat-card stat-card--amber">
              <a-statistic title="待处理变更" :value="report.pendingCount || 0" :value-style="valueStyle('amber')">
                <a-icon slot="prefix" type="clock-circle" class="stat-icon stat-icon--amber" />
              </a-statistic>
            </a-card>
          </a-col>
        </a-row>
      </div>

      <!-- 质量统计区域 -->
      <div class="stat-section">
        <h3 class="section-title">
          <span class="title-bar"></span>质量统计
        </h3>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-card :bordered="false" class="stat-card stat-card--red">
              <a-statistic title="待处理问题" :value="report.openIssues || 0" :value-style="valueStyle('red')">
                <a-icon slot="prefix" type="warning" class="stat-icon stat-icon--red" />
              </a-statistic>
            </a-card>
          </a-col>
          <a-col :span="12">
            <a-card :bordered="false" class="stat-card stat-card--green">
              <a-statistic title="周期内修复" :value="report.fixedIssues || 0" :value-style="valueStyle('green')">
                <a-icon slot="prefix" type="tool" class="stat-icon stat-icon--green" />
              </a-statistic>
            </a-card>
          </a-col>
        </a-row>
      </div>

      <!-- 关系统计区域 -->
      <div class="stat-section">
        <h3 class="section-title">
          <span class="title-bar"></span>关系统计
        </h3>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-card :bordered="false" class="stat-card stat-card--blue">
              <a-statistic title="总关系数" :value="report.totalRelations || 0" :value-style="valueStyle('blue')">
                <a-icon slot="prefix" type="apartment" class="stat-icon stat-icon--blue" />
              </a-statistic>
            </a-card>
          </a-col>
          <a-col :span="12">
            <a-card :bordered="false" class="stat-card stat-card--green">
              <a-statistic title="已审批关系" :value="report.approvedCount || 0" :value-style="valueStyle('green')">
                <a-icon slot="prefix" type="safety-certificate" class="stat-icon stat-icon--green" />
              </a-statistic>
            </a-card>
          </a-col>
        </a-row>
      </div>

      <!-- 表统计区域 -->
      <div class="stat-section">
        <h3 class="section-title">
          <span class="title-bar"></span>表统计
        </h3>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-card :bordered="false" class="stat-card stat-card--blue">
              <a-statistic title="总表数" :value="report.totalTables || 0" :value-style="valueStyle('blue')">
                <a-icon slot="prefix" type="table" class="stat-icon stat-icon--blue" />
              </a-statistic>
            </a-card>
          </a-col>
          <a-col :span="12">
            <a-card :bordered="false" class="stat-card stat-card--purple">
              <a-statistic title="总表空间数" :value="report.totalTablespaces || 0" :value-style="valueStyle('purple')">
                <a-icon slot="prefix" type="database" class="stat-icon stat-icon--purple" />
              </a-statistic>
            </a-card>
          </a-col>
        </a-row>
      </div>

      <!-- 数据安全统计 V5.3 P0 新增 -->
      <div class="stat-section">
        <h3 class="section-title"><span class="title-bar"></span>安全统计</h3>
        <a-row :gutter="16">
          <a-col :span="8"><a-card :bordered="false" class="stat-card stat-card--red">
            <a-statistic title="分级覆盖率" :value="report.classifyCoverage || 0" suffix="%" :value-style="valueStyle('red')">
              <a-icon slot="prefix" type="lock" class="stat-icon stat-icon--red" />
            </a-statistic>
          </a-card></a-col>
          <a-col :span="8"><a-card :bordered="false" class="stat-card stat-card--amber">
            <a-statistic title="敏感表数" :value="report.sensitiveTables || 0" :value-style="valueStyle('amber')">
              <a-icon slot="prefix" type="eye" class="stat-icon stat-icon--amber" />
            </a-statistic>
          </a-card></a-col>
          <a-col :span="8"><a-card :bordered="false" class="stat-card stat-card--blue">
            <a-statistic title="脱敏策略数" :value="report.maskPolicyCount || 0" :value-style="valueStyle('blue')">
              <a-icon slot="prefix" type="safety" class="stat-icon stat-icon--blue" />
            </a-statistic>
          </a-card></a-col>
        </a-row>
      </div>

      <!-- 数据标准统计 V5.3 P0 新增 -->
      <div class="stat-section">
        <h3 class="section-title"><span class="title-bar"></span>标准统计</h3>
        <a-row :gutter="16">
          <a-col :span="8"><a-card :bordered="false" class="stat-card stat-card--purple">
            <a-statistic title="标准条目数" :value="report.standardItemCount || 0" :value-style="valueStyle('purple')">
              <a-icon slot="prefix" type="tags" class="stat-icon stat-icon--purple" />
            </a-statistic>
          </a-card></a-col>
          <a-col :span="8"><a-card :bordered="false" class="stat-card stat-card--blue">
            <a-statistic title="字段绑定率" :value="report.fieldBindingRate || 0" suffix="%" :value-style="valueStyle('blue')">
              <a-icon slot="prefix" type="link" class="stat-icon stat-icon--blue" />
            </a-statistic>
          </a-card></a-col>
          <a-col :span="8"><a-card :bordered="false" class="stat-card stat-card--green">
            <a-statistic title="符合率" :value="report.complianceRate || 0" suffix="%" :value-style="valueStyle('green')">
              <a-icon slot="prefix" type="check-circle" class="stat-icon stat-icon--green" />
            </a-statistic>
          </a-card></a-col>
        </a-row>
      </div>

      <!-- 主数据MDM统计 V5.3 P0 新增 -->
      <div class="stat-section">
        <h3 class="section-title"><span class="title-bar"></span>主数据统计</h3>
        <a-row :gutter="16">
          <a-col :span="6"><a-card :bordered="false" class="stat-card stat-card--blue">
            <a-statistic title="MDM域数" :value="report.mdmDomainCount || 0" :value-style="valueStyle('blue')">
              <a-icon slot="prefix" type="database" class="stat-icon stat-icon--blue" />
            </a-statistic>
          </a-card></a-col>
          <a-col :span="6"><a-card :bordered="false" class="stat-card stat-card--green">
            <a-statistic title="黄金记录数" :value="report.mdmGoldenCount || 0" :value-style="valueStyle('green')">
              <a-icon slot="prefix" type="star" class="stat-icon stat-icon--green" />
            </a-statistic>
          </a-card></a-col>
          <a-col :span="6"><a-card :bordered="false" class="stat-card stat-card--amber">
            <a-statistic title="重复率" :value="report.mdmDuplicateRate || 0" suffix="%" :value-style="valueStyle('amber')">
              <a-icon slot="prefix" type="copy" class="stat-icon stat-icon--amber" />
            </a-statistic>
          </a-card></a-col>
          <a-col :span="6"><a-card :bordered="false" class="stat-card stat-card--purple">
            <a-statistic title="分发成功率" :value="report.mdmDispatchRate || 0" suffix="%" :value-style="valueStyle('purple')">
              <a-icon slot="prefix" type="send" class="stat-icon stat-icon--purple" />
            </a-statistic>
          </a-card></a-col>
        </a-row>
      </div>

      <!-- 数据服务统计 V5.3 P0 新增 -->
      <div class="stat-section">
        <h3 class="section-title"><span class="title-bar"></span>服务统计</h3>
        <a-row :gutter="16">
          <a-col :span="8"><a-card :bordered="false" class="stat-card stat-card--blue">
            <a-statistic title="活跃API数" :value="report.activeApiCount || 0" :value-style="valueStyle('blue')">
              <a-icon slot="prefix" type="api" class="stat-icon stat-icon--blue" />
            </a-statistic>
          </a-card></a-col>
          <a-col :span="8"><a-card :bordered="false" class="stat-card stat-card--green">
            <a-statistic title="总调用量" :value="report.totalApiCalls || 0" :value-style="valueStyle('green')">
              <a-icon slot="prefix" type="bar-chart" class="stat-icon stat-icon--green" />
            </a-statistic>
          </a-card></a-col>
          <a-col :span="8"><a-card :bordered="false" class="stat-card stat-card--purple">
            <a-statistic title="可用率" :value="report.apiAvailability || 0" suffix="%" :value-style="valueStyle('purple')">
              <a-icon slot="prefix" type="cloud-server" class="stat-icon stat-icon--purple" />
            </a-statistic>
          </a-card></a-col>
        </a-row>
      </div>
    </div>
  </SubPageLayout>
</template>
<script>
import SubPageLayout from './SubPageLayout.vue'

import { get } from '../utils/request'

export default {
  name: 'AuditReportView',
  components: { SubPageLayout},
  data: function() {
    return {
      period: 'WEEK',
      report: {
        changeCount: 0,
        confirmedCount: 0,
        pendingCount: 0,
        openIssues: 0,
        fixedIssues: 0,
        totalRelations: 0,
        approvedCount: 0,
        totalTables: 0,
        totalTablespaces: 0,
        newRelations: 0,
        brokenRelations: 0,
        newTables: 0,
        deprecatedTables: 0,
        periodLabel: '',
        // V5.3 P0 新增：安全/标准/MDM/服务统计
        classifyCoverage: 0,
        sensitiveTables: 0,
        maskPolicyCount: 0,
        standardItemCount: 0,
        fieldBindingRate: 0,
        complianceRate: 0,
        mdmDomainCount: 0,
        mdmGoldenCount: 0,
        mdmDuplicateRate: 0,
        mdmDispatchRate: 0,
        activeApiCount: 0,
        totalApiCalls: 0,
        apiAvailability: 0
      },
      loading: false
    }
  },
  computed: {
    periodLabel: function() {
      if (this.period === 'QUARTER') return '近90天'
      if (this.period === 'MONTH') return '近30天'
      return '近7天'
    }
  },
  mounted: function() {
    this.loadReport()
  },
  methods: {
    /**
     * 加载审计报告数据
     * Mock 模式下按周期切换本地静态数据，避免触发 HTTP 拦截
     */
    loadReport: function() {
      var self = this
      self.loading = true
      get('/report/audit', { period: self.period }).then(function(r) {
        if (r.data) {
          self.report = r.data
        }
      }).finally(function() {
        self.loading = false
      })
    },
    /**
     * Mock 模式下按周期加载静态数据
     * 通过缩放系数模拟不同周期的数据差异
     */
    loadMockReportByPeriod: function() {
      var baseData = {
        WEEK: {
          changeCount: 2, confirmedCount: 1, pendingCount: 1,
          openIssues: 5, fixedIssues: 38,
          totalRelations: 328, approvedCount: 256,
          totalTables: 605, totalTablespaces: 12,
          newRelations: 3, brokenRelations: 0,
          newTables: 1, deprecatedTables: 0,
          periodLabel: '近7天',
          classifyCoverage: 68, sensitiveTables: 45, maskPolicyCount: 12,
          standardItemCount: 38, fieldBindingRate: 52, complianceRate: 71,
          mdmDomainCount: 5, mdmGoldenCount: 1240, mdmDuplicateRate: 8, mdmDispatchRate: 94,
          activeApiCount: 8, totalApiCalls: 2850, apiAvailability: 98
        },
        MONTH: {
          changeCount: 5, confirmedCount: 3, pendingCount: 2,
          openIssues: 3, fixedIssues: 156,
          totalRelations: 328, approvedCount: 256,
          totalTables: 605, totalTablespaces: 12,
          newRelations: 12, brokenRelations: 2,
          newTables: 3, deprecatedTables: 1,
          periodLabel: '近30天',
          classifyCoverage: 72, sensitiveTables: 48, maskPolicyCount: 15,
          standardItemCount: 42, fieldBindingRate: 55, complianceRate: 74,
          mdmDomainCount: 6, mdmGoldenCount: 1350, mdmDuplicateRate: 7, mdmDispatchRate: 95,
          activeApiCount: 10, totalApiCalls: 12450, apiAvailability: 98
        },
        QUARTER: {
          changeCount: 18, confirmedCount: 14, pendingCount: 4,
          openIssues: 7, fixedIssues: 421,
          totalRelations: 345, approvedCount: 289,
          totalTables: 612, totalTablespaces: 12,
          newRelations: 32, brokenRelations: 5,
          newTables: 8, deprecatedTables: 2,
          periodLabel: '近90天',
          classifyCoverage: 78, sensitiveTables: 52, maskPolicyCount: 18,
          standardItemCount: 48, fieldBindingRate: 60, complianceRate: 78,
          mdmDomainCount: 6, mdmGoldenCount: 1520, mdmDuplicateRate: 5, mdmDispatchRate: 96,
          activeApiCount: 12, totalApiCalls: 38500, apiAvailability: 99
        }
      }
      this.report = Object.assign({}, this.report, baseData[this.period] || baseData.WEEK)
    },
    /**
     * 统计数值样式（按色彩角色返回 valueStyle）
     */
    valueStyle: function(role) {
      var colorMap = {
        blue: '#2563EB',
        green: '#059669',
        amber: '#F59E0B',
        red: '#EF4444',
        purple: '#8B5CF6'
      }
      return { color: colorMap[role] || '#1E293B', fontWeight: 600 }
    },
    exportReport: function() {
      var self = this
      var lines = []
      lines.push('OracleTrac 合规审计报告')
      lines.push('统计周期：' + self.periodLabel + '  |  生成时间：' + new Date().toLocaleString())
      lines.push('')
      lines.push('【变更统计】')
      lines.push('总变更数：' + (self.report.changeCount || 0))
      lines.push('已确认变更：' + (self.report.confirmedCount || 0))
      lines.push('待处理变更：' + (self.report.pendingCount || 0))
      lines.push('')
      lines.push('【质量统计】')
      lines.push('待处理问题：' + (self.report.openIssues || 0))
      lines.push('周期内修复：' + (self.report.fixedIssues || 0))
      lines.push('')
      lines.push('【关系统计】')
      lines.push('总关系数：' + (self.report.totalRelations || 0))
      lines.push('已审批关系：' + (self.report.approvedCount || 0))
      lines.push('')
      lines.push('【表统计】')
      lines.push('总表数：' + (self.report.totalTables || 0))
      lines.push('总表空间数：' + (self.report.totalTablespaces || 0))
      lines.push('')
      lines.push('【安全统计】')
      lines.push('分级覆盖率：' + (self.report.classifyCoverage || 0) + '%')
      lines.push('敏感表数：' + (self.report.sensitiveTables || 0))
      lines.push('脱敏策略数：' + (self.report.maskPolicyCount || 0))
      lines.push('')
      lines.push('【标准统计】')
      lines.push('标准条目数：' + (self.report.standardItemCount || 0))
      lines.push('字段绑定率：' + (self.report.fieldBindingRate || 0) + '%')
      lines.push('符合率：' + (self.report.complianceRate || 0) + '%')
      lines.push('')
      lines.push('【主数据统计】')
      lines.push('MDM域数：' + (self.report.mdmDomainCount || 0))
      lines.push('黄金记录数：' + (self.report.mdmGoldenCount || 0))
      lines.push('重复率：' + (self.report.mdmDuplicateRate || 0) + '%')
      lines.push('分发成功率：' + (self.report.mdmDispatchRate || 0) + '%')
      lines.push('')
      lines.push('【服务统计】')
      lines.push('活跃API数：' + (self.report.activeApiCount || 0))
      lines.push('总调用量：' + (self.report.totalApiCalls || 0))
      lines.push('可用率：' + (self.report.apiAvailability || 0) + '%')
      var blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
      var a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'OracleTrac_审计报告_' + self.period + '_' + new Date().toISOString().substring(0, 10) + '.txt'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      self.$message.success('报告已导出')
    }
  }
}
</script>
<style lang="less" scoped>
@import '../styles/variables.less';

.audit-report-view {
  padding: 0;
}

/* 工具栏 — 浅背景 + 圆角 + 设计令牌 */
.report-toolbar {
  display: flex;
  align-items: center;
  margin-bottom: @space-xl;
  padding: @space-md @space-lg;
  background: @bg-color-light;
  border-radius: @card-radius;
  border: 1px solid @border-color;
}

.toolbar-label {
  font-size: @font-size-body;
  font-weight: @font-weight-semibold;
  color: @text-color;
  margin-right: @space-sm;
}

.period-tag {
  margin-left: @space-lg;
  padding: 2px @space-sm;
  font-size: @font-size-sm;
  color: @text-color-muted;
  background: @bg-color-secondary;
  border-radius: 4px;
}

.export-btn {
  margin-left: auto;
}

/* 统计区块 */
.stat-section {
  margin-bottom: @space-xl;
}

/* 区块标题 — 左侧主色指示条 + H2字号 */
.section-title {
  display: flex;
  align-items: center;
  font-size: @font-size-h2;
  font-weight: @font-weight-semibold;
  color: @text-color;
  margin-bottom: @space-md;
  letter-spacing: @letter-spacing-h2;
}

.title-bar {
  display: inline-block;
  width: 4px;
  height: 16px;
  background: @brand-primary;
  border-radius: 2px;
  margin-right: @space-sm;
}

/* 统计卡片 — 设计令牌阴影 + hover上浮 */
.stat-card {
  border-radius: @card-radius;
  box-shadow: @shadow-1;
  transition: transform @animation-duration @animation-ease,
              box-shadow @animation-duration @animation-ease;
}

.stat-card:hover {
  transform: translateY(-4px);
  box-shadow: @shadow-2;
}

.stat-card ::v-deep .ant-card-body {
  padding: @space-lg;
}

.stat-card ::v-deep .ant-statistic-title {
  font-size: @font-size-body;
  color: @text-color-secondary;
  margin-bottom: @space-sm;
}

.stat-card ::v-deep .ant-statistic-content {
  font-size: @font-size-h1;
  font-family: @font-family-data;
  letter-spacing: @letter-spacing-data;
}

/* 统计图标 — 色彩角色 */
.stat-icon {
  font-size: 18px;
  margin-right: @space-xs;
}

.stat-icon--blue { color: @brand-primary; }
.stat-icon--green { color: @success-color; }
.stat-icon--amber { color: @warning-color; }
.stat-icon--red { color: @error-color; }
.stat-icon--purple { color: @accent-purple; }
</style>
