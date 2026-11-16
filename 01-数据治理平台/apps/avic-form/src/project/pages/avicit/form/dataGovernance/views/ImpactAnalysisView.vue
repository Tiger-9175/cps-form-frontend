<template>
  <SubPageLayout group="change" title="影响分析" icon="rise">
    <a-alert
      type="info"
      show-icon
      :message="helpMessage"
      style="margin-bottom: 16px"
    />
    <template #filter>
      <div class="filter-row">
        <a-input
          v-model="targetTable"
          placeholder="输入要分析的表名，如 FLIGHT_RECORD"
          style="width: 240px;"
          @pressEnter="analyzeImpact"
        >
          <a-icon slot="prefix" type="search" />
        </a-input>
        <a-radio-group v-model="direction" style="margin-left: 8px;" @change="onDirectionChange">
          <a-radio-button value="downstream">
            <a-icon type="arrow-down" />下游影响
          </a-radio-button>
          <a-radio-button value="upstream">
            <a-icon type="arrow-up" />上游溯源
          </a-radio-button>
        </a-radio-group>
        <a-select v-model="depth" style="width: 120px; margin-left: 8px;">
          <a-select-option :value="1">1层</a-select-option>
          <a-select-option :value="2">2层</a-select-option>
          <a-select-option :value="3">3层</a-select-option>
          <a-select-option :value="0">不限</a-select-option>
        </a-select>
        <a-button type="primary" :loading="loading" @click="analyzeImpact" style="margin-left: 8px;">
          <a-icon type="thunderbolt" />开始分析
        </a-button>
      </div>
    </template>

    <a-empty
      v-if="!hasResult && !loading"
      style="margin-top: 40px;"
      description="请输入目标表名并点击「开始分析」"
    />

    <!-- 分析结果 -->
    <template v-if="hasResult">
      <!-- 影响摘要 V5.3：统一 stat-card 规范 -->
      <a-row :gutter="16" style="margin-bottom: 16px;">
        <a-col :span="6">
          <a-card :bordered="false" class="stat-card stat-card--blue">
            <a-statistic :title="relatedTablesTitle" :value="impactSummary.relatedTables">
              <a-icon slot="prefix" type="table" class="stat-icon stat-icon--blue" />
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card :bordered="false" class="stat-card stat-card--green">
            <a-statistic :title="relatedApisTitle" :value="impactSummary.affectedApis">
              <a-icon slot="prefix" type="api" class="stat-icon stat-icon--green" />
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card :bordered="false" class="stat-card stat-card--purple">
            <a-statistic :title="relatedReportsTitle" :value="impactSummary.affectedReports">
              <a-icon slot="prefix" type="bar-chart" class="stat-icon stat-icon--purple" />
            </a-statistic>
          </a-card>
        </a-col>
        <a-col :span="6">
          <a-card :bordered="false" class="stat-card stat-card--orange">
            <a-statistic
              title="风险等级"
              :value="impactSummary.riskLevel"
            >
              <a-icon slot="prefix" type="warning" class="stat-icon stat-icon--orange" />
            </a-statistic>
          </a-card>
        </a-col>
      </a-row>

      <!-- 关联表列表（共享组件，自动适配方向） -->
      <a-card :bordered="false" class="content-card" :title="relatedTablesTitle">
        <LineageTableList
          :tables="relatedTables"
          :direction="direction"
        />
      </a-card>

      <!-- 受影响API -->
      <a-card
        v-if="affectedApis.length"
        :bordered="false"
        class="content-card"
        :title="relatedApisTitle"
      >
        <a-table
          :columns="apiColumns"
          :data-source="affectedApis"
          :pagination="false"
          row-key="apiPath"
          size="middle"
        >
          <span slot="method" slot-scope="text, record">
            <a-tag :color="getMethodColor(record.method)">{{ record.method }}</a-tag>
          </span>
          <span slot="impactType" slot-scope="text, record">
            <a-tag :color="getImpactTypeColor(record.impactType)">
              {{ getImpactTypeLabel(record.impactType) }}
            </a-tag>
          </span>
        </a-table>
      </a-card>

      <!-- 受影响报表 -->
      <a-card
        v-if="affectedReports.length"
        :bordered="false"
        class="content-card"
        :title="relatedReportsTitle"
      >
        <a-table
          :columns="reportColumns"
          :data-source="affectedReports"
          :pagination="false"
          row-key="reportId"
          size="middle"
        >
          <span slot="impactType" slot-scope="text, record">
            <a-tag :color="getImpactTypeColor(record.impactType)">
              {{ getImpactTypeLabel(record.impactType) }}
            </a-tag>
          </span>
        </a-table>
      </a-card>
    </template>
  </SubPageLayout>
</template>

<script>
import SubPageLayout from './SubPageLayout.vue'
import lineageService from '../data/lineageService'
import LineageTableList from '../components/LineageTableList.vue'
// 导入页面帮助抽屉组件

export default {
  name: 'ImpactAnalysisView',
  components: { SubPageLayout, LineageTableList},
  computed: {
    relatedTablesTitle() {
      return this.direction === 'upstream' ? '上游依赖表' : '受影响下游表'
    },
    relatedApisTitle() {
      return this.direction === 'upstream' ? '依赖的上游API' : '受影响API'
    },
    relatedReportsTitle() {
      return this.direction === 'upstream' ? '依赖的上游报表' : '受影响报表'
    },
    helpMessage() {
      return '本页定位为\u201C变更影响评估\u201D（受影响表/API/报表/风险等级），如需查看血缘树和逐级路径请使用\u300C血缘与关系 \u2192 血缘影响分析\u300D。'
    }
  },
  data() {
    return {
      loading: false,
      targetTable: '',
      direction: 'downstream',
      depth: 2,
      hasResult: false,
      impactSummary: {
        relatedTables: 0,
        affectedApis: 0,
        affectedReports: 0,
        riskLevel: '-'
      },
      relatedTables: [],
      affectedApis: [],
      affectedReports: [],
      apiColumns: [
        { title: 'API路径', dataIndex: 'apiPath', key: 'apiPath', width: 280, ellipsis: true },
        { title: '方法', key: 'method', width: 70, scopedSlots: { customRender: 'method' } },
        { title: '影响类型', key: 'impactType', width: 110, scopedSlots: { customRender: 'impactType' } },
        { title: 'API名称', dataIndex: 'apiName', key: 'apiName', ellipsis: true }
      ],
      reportColumns: [
        { title: '报表名称', dataIndex: 'reportName', key: 'reportName', width: 200 },
        { title: '影响类型', key: 'impactType', width: 110, scopedSlots: { customRender: 'impactType' } },
        { title: '报表类型', dataIndex: 'reportType', key: 'reportType', width: 100 },
        { title: '负责人', dataIndex: 'owner', key: 'owner', width: 100 }
      ]
    }
  },

  mounted() {
  },

  methods: {
    /**
     * 方向切换处理（如果已有结果，则自动重新分析）
     */
    onDirectionChange() {
      if (this.hasResult && this.targetTable.trim()) {
        this.analyzeImpact()
      }
    },

    /**
     * 执行影响分析
     */
    async analyzeImpact() {
      if (!this.targetTable.trim()) {
        this.$message.warning('请输入目标表名')
        return
      }
      this.loading = true
      this.hasResult = false
      try {
        const nodes = await lineageService.getLineage(
          this.targetTable.trim(),
          this.direction.toUpperCase(),
          this.depth || 3
        )
        this.parseLineageResult({ nodes: nodes || [] })
        this.hasResult = true
      } catch (e) {
        this.$message.error('影响分析查询失败')
      } finally {
        this.loading = false
      }
    },

    /**
     * 解析血缘分析结果
     * @param {Object} data - 接口返回数据
     */
    parseLineageResult(data) {
      const nodes = data.nodes || data.downstreamNodes || data.downstream || data.upstreamNodes || data.upstream || []
      // 关联表（排除 depth=0 的源表自身）
      this.relatedTables = nodes.filter(n =>
        (n.type === 'TABLE' || n.nodeType === 'TABLE') && (n.depth || 0) > 0
      ).map(n => ({
        tableName: n.tableName || n.name || '-',
        impactType: n.impactType || (n.depth === 1 ? 'DIRECT' : 'INDIRECT'),
        severity: n.severity || 'MEDIUM',
        depth: n.depth || 1,
        description: n.description || n.impact || '-'
      }))
      // 受影响API
      this.affectedApis = (nodes.filter(n => n.type === 'API' || n.nodeType === 'API') || []).map(n => ({
        apiPath: n.apiPath || n.path || '-',
        method: n.method || 'GET',
        impactType: n.impactType || 'DIRECT',
        apiName: n.apiName || n.name || '-'
      }))
      // 受影响报表
      this.affectedReports = (nodes.filter(n => n.type === 'REPORT' || n.nodeType === 'REPORT') || []).map(n => ({
        reportId: n.reportId || n.id || '-',
        reportName: n.reportName || n.name || '-',
        impactType: n.impactType || 'INDIRECT',
        reportType: n.reportType || '-',
        owner: n.owner || '-'
      }))
      // 摘要
      this.impactSummary = {
        relatedTables: this.relatedTables.length,
        affectedApis: this.affectedApis.length,
        affectedReports: this.affectedReports.length,
        riskLevel: this.calcOverallRisk()
      }
    },

    /**
     * 计算整体风险等级
     * @returns {string} 风险等级
     */
    calcOverallRisk() {
      const total = this.relatedTables.length + this.affectedApis.length + this.affectedReports.length
      if (total >= 10) return '高'
      if (total >= 5) return '中'
      if (total >= 1) return '低'
      return '无影响'
    },

    /**
     * 获取影响类型颜色
     * @param {string} type - 影响类型
     * @returns {string} 颜色名称
     */
    getImpactTypeColor(type) {
      const map = { DIRECT: 'red', INDIRECT: 'orange', POTENTIAL: 'blue' }
      return map[type] || 'default'
    },

    /**
     * 获取影响类型中文标签
     * @param {string} type - 影响类型
     * @returns {string} 中文标签
     */
    getImpactTypeLabel(type) {
      const map = { DIRECT: '直接影响', INDIRECT: '间接影响', POTENTIAL: '潜在影响' }
      return map[type] || type || '未知'
    },

    /**
     * 获取HTTP方法颜色
     * @param {string} method - HTTP方法
     * @returns {string} 颜色名称
     */
    getMethodColor(method) {
      const map = { GET: 'blue', POST: 'green', PUT: 'orange', DELETE: 'red' }
      return map[method] || 'default'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.filter-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.content-card {
  margin-bottom: @space-lg;
  box-shadow: @shadow-sm;
  border-radius: @card-radius;
}
</style>
