<template>
  <div class="governance-score-dashboard">
    <!-- 顶部工具栏 -->
    <div class="page-section-header">
      <h3 class="page-title">治理评分看板</h3>
      <div class="page-section-actions">
        <a-tree-select
          v-model:value="selectedOrgCode"
          :tree-data="orgTreeData"
          placeholder="全部组织"
          allow-clear
          tree-default-expand-all
          :replace-fields="{ label: 'title', value: 'key', children: 'children' }"
          style="min-width: 260px"
          @change="onOrgChange"
        />
        <a-select v-model:value="selectedLevel" style="width: 120px" @change="onLevelChange">
          <a-select-option value="DEPT">部门</a-select-option>
          <a-select-option value="OFFICE">办所</a-select-option>
          <a-select-option value="SECTION">科室</a-select-option>
        </a-select>
        <a-button type="primary" size="small" @click="loadAllData" :loading="loading">
          刷新
        </a-button>
        <a-button size="small" @click="triggerCalc" :loading="calcLoading">
          计算评分
        </a-button>
      </div>
    </div>

    <a-spin :spinning="loading">
      <!-- 概览卡片 -->
      <ScoreOverviewCards
        :summary="summary"
        :rankingData="rankingData"
        :orgCode="selectedOrgCode || 'GLOBAL'"
      />

      <!-- 雷达图 + 排名表 -->
      <div class="equal-height-row" style="margin-top: 16px">
        <div class="equal-height-col">
          <ScoreRadarChart :dimensions="summary?.dimensions || []" />
        </div>
        <div class="equal-height-col">
          <ScoreRankingTable
            :rankings="rankingData?.rankings || []"
            :orgLevel="selectedLevel"
            @drill="onDrillDown"
          />
        </div>
      </div>

      <!-- 维度对比 + 趋势图 -->
      <div class="equal-height-row" style="margin-top: 16px">
        <div class="equal-height-col">
          <ScoreDimBarChart :dimensions="summary?.dimensions || []" />
        </div>
        <div class="equal-height-col">
          <ScoreTrendChart :trendData="trendData?.trend || []" />
        </div>
      </div>

      <!-- 改进建议 -->
      <div style="margin-top: 16px">
        <a-card title="改进建议" size="small" :bordered="false">
          <template #extra>
            <a-badge :count="improvements.filter(i => i.status === 'OPEN').length" :number-style="{ backgroundColor: '#EF4444' }" />
          </template>
          <ImprovementList
            :improvements="improvements"
            @update="onImprovementUpdate"
            @navigate="navigateToModule"
          />
        </a-card>
      </div>

      <!-- [Phase2] 维度得分详情（子指标钻取，V5.3 P0：增加DCMM对齐标注+根因下钻） -->
      <a-card title="维度得分详情" size="small" style="margin-top: 16px" :bordered="false">
        <template #extra>
          <a-tag v-if="dimDetailSnapshotId" color="blue">快照ID: {{ dimDetailSnapshotId }}</a-tag>
        </template>
        <div v-if="dimDetails.length" class="dim-detail-grid">
          <div
            v-for="dim in dimDetails"
            :key="dim.dimCode"
            class="dim-detail-card"
            :style="{ borderLeftColor: dimColor(dim.dimScore), cursor: 'pointer' }"
            @click="navigateToModule(dim.dimCode)"
            :title="'点击跳转到 ' + dimLabel(dim.dimCode) + ' 模块'"
          >
            <div class="dim-header">
              <span class="dim-name">{{ dimLabel(dim.dimCode) }}</span>
              <span class="dim-score" :style="{ color: dimColor(dim.dimScore) }">
                {{ dim.dimScore ?? '--' }}
              </span>
            </div>
            <div class="dim-body">
              <div class="dim-row">
                <span class="dim-meta-key">DCMM 2.0</span>
                <a-tag size="small" color="blue">{{ dcmmAlign(dim.dimCode) }}</a-tag>
              </div>
              <div class="dim-row">
                <span class="dim-meta-key">权重</span>
                <span class="dim-meta-val">{{ dim.dimWeight ?? '--' }}%</span>
              </div>
              <div class="dim-row">
                <span class="dim-meta-key">加权分</span>
                <span class="dim-meta-val">{{ dimWeightedScore(dim) }}</span>
              </div>
              <div class="dim-row">
                <span class="dim-meta-key">等级</span>
                <a-tag :color="dimColor(dim.dimScore)" size="small" style="margin-left: auto">
                  {{ dimGrade(dim.dimScore) }}
                </a-tag>
              </div>
            </div>
            <div v-if="dim.suggestion" class="dim-suggestion">
              {{ dim.suggestion }}
            </div>
          </div>
        </div>
        <a-empty v-else description="暂无维度详情，请先执行评分计算" :image-style="{ height: 60 }" />
      </a-card>
    </a-spin>
  </div>
</template>

<script>
import { message } from 'ant-design-vue'
import governanceScoreService from '../data/governanceScoreService'
import ScoreOverviewCards from './governance/ScoreOverviewCards.vue'
import ScoreRadarChart from './governance/ScoreRadarChart.vue'
import ScoreRankingTable from './governance/ScoreRankingTable.vue'
import ScoreDimBarChart from './governance/ScoreDimBarChart.vue'
import ScoreTrendChart from './governance/ScoreTrendChart.vue'
import ImprovementList from './governance/ImprovementList.vue'

export default {
  name: 'GovernanceScoreDashboard',
  components: {
    ScoreOverviewCards, ScoreRadarChart, ScoreRankingTable,
    ScoreDimBarChart, ScoreTrendChart, ImprovementList
  },
  data() {
    return {
      loading: false,
      calcLoading: false,
      selectedOrgCode: undefined,
      selectedLevel: 'DEPT',
      orgTreeData: [],
      summary: null,
      rankingData: null,
      trendData: null,
      improvements: [],
      /** [Phase2] 维度详情 */
      dimDetails: [],
      dimDetailSnapshotId: null
    }
  },
  mounted() {
    this.loadOrgTree()
    this.loadAllData()
  },
  methods: {
    async loadOrgTree() {
      try {
        const tree = await governanceScoreService.getOrgTree()
        this.orgTreeData = this.transformTree(tree)
      } catch (e) {
        console.error('加载组织树失败', e)
        this.orgTreeData = [
          { key: 'FLIGHT', title: '飞行部', children: [
            { key: 'FLIGHT-1', title: '一大队', orgType: 'OFFICE' },
            { key: 'FLIGHT-2', title: '二大队', orgType: 'OFFICE' },
            { key: 'FLIGHT-3', title: '三大队', orgType: 'OFFICE' }
          ]},
          { key: 'ENGINE', title: '发动机中心', orgType: 'DEPT', children: [
            { key: 'ENGINE-1', title: '涡轴发动机所', orgType: 'OFFICE' },
            { key: 'ENGINE-2', title: '燃油系统所', orgType: 'OFFICE' }
          ]},
          { key: 'MAINT', title: '维修厂', orgType: 'DEPT' },
          { key: 'AVIONICS', title: '航电系统部', orgType: 'DEPT', children: [
            { key: 'AVIONICS-1', title: '飞控系统所', orgType: 'OFFICE' }
          ]},
          { key: 'QUALITY', title: '质量管理部', orgType: 'DEPT' }
        ]
      }
    },
    transformTree(nodes) {
      if (!nodes || !nodes.length) return []
      return nodes.map(n => ({
        key: n.orgCode,
        title: n.orgName || n.orgCode,
        orgType: n.orgType,
        children: n.children ? this.transformTree(n.children) : undefined
      }))
    },
    async loadAllData() {
      this.loading = true
      try {
        const orgCode = this.selectedOrgCode
        const orgLevel = this.selectedLevel

        const [summary, ranking, trend, improvements] = await Promise.all([
          governanceScoreService.getSummary(orgCode ? { orgCode, orgLevel } : {}),
          governanceScoreService.getRanking({ orgLevel, parentOrgCode: orgCode }),
          governanceScoreService.getTrend({ orgCode: orgCode || '', orgLevel: orgCode ? orgLevel : 'GLOBAL' }),
          governanceScoreService.getImprovements(orgCode ? { orgCode } : {})
        ])
        this.summary = summary
        this.rankingData = ranking
        this.trendData = trend
        this.improvements = improvements

        // [Phase2] 加载维度详情
        if (summary?.snapshotId) {
          this.loadDimensionDetail(summary.snapshotId)
        }
      } catch (e) {
        console.error('加载数据失败', e)
      } finally {
        this.loading = false
      }
    },
    async triggerCalc() {
      this.calcLoading = true
      try {
        await governanceScoreService.triggerCalculate({
          orgType: this.selectedLevel,
          snapshotType: 'MANUAL'
        })
        message.success('评分计算完成')
        await this.loadAllData()
      } catch (e) {
        message.error('评分计算失败')
      } finally {
        this.calcLoading = false
      }
    },
    onOrgChange() { this.loadAllData() },
    onLevelChange() { this.loadAllData() },
    onDrillDown(orgCode) {
      this.selectedOrgCode = orgCode
      // 下钻时自动切换层级
      const org = this.findOrgInTree(this.orgTreeData, orgCode)
      if (org) {
        if (org.orgType === 'DEPT') this.selectedLevel = 'OFFICE'
        else if (org.orgType === 'OFFICE') this.selectedLevel = 'SECTION'
      }
      this.loadAllData()
    },
    findOrgInTree(nodes, code) {
      for (const n of nodes) {
        if (n.key === code) return n
        if (n.children) {
          const found = this.findOrgInTree(n.children, code)
          if (found) return found
        }
      }
      return null
    },
    async onImprovementUpdate(id, data) {
      try {
        await governanceScoreService.updateImprovement(id, data)
        message.success('更新成功')
        this.loadAllData()
      } catch (e) {
        message.error('更新失败')
      }
    },

    // ==================== [Phase2] 维度详情 ====================

    async loadDimensionDetail(snapshotId) {
      try {
        const details = await governanceScoreService.getDimensionDetail(snapshotId)
        this.dimDetails = details || []
        this.dimDetailSnapshotId = snapshotId
      } catch (e) {
        console.error('加载维度详情失败', e)
        this.dimDetails = []
      }
    },

    dimLabel(dimCode) {
      // V5.3 P0：6维 → 8维，对齐 DCMM 2.0
      const map = {
        META: '元数据管理', QUALITY: '数据质量', SECURITY: '数据安全', STANDARD: '数据标准',
        ASSET: '数据资产', LINEAGE: '数据血缘', SERVICE: '数据服务', GOVOPS: '治理运营'
      }
      return map[dimCode] || dimCode
    },
    /** V5.3 P0：获取维度对应的 DCMM 域 */
    dcmmAlign(dimCode) {
      const map = {
        META: '数据架构', QUALITY: '数据质量', SECURITY: '数据安全', STANDARD: '数据标准',
        ASSET: '数据资产', LINEAGE: '数据架构', SERVICE: '数据应用', GOVOPS: '数据治理'
      }
      return map[dimCode] || ''
    },
    /** V5.3 P0：根因下钻——点击低分维度跳转到对应模块 */
    navigateToModule(dimCode) {
      const routeMap = {
        META: 'meta-workspace', QUALITY: 'quality-monitor', SECURITY: 'security-overview',
        STANDARD: 'standard-manage', ASSET: 'asset-overview', LINEAGE: 'lineage-analysis',
        SERVICE: 'api-management', GOVOPS: 'governance-calendar'
      }
      const target = routeMap[dimCode]
      if (target) {
        this.$emit('navigate', { path: target })
      }
    },

    dimColor(score) {
      if (score == null) return '#94A3B8'
      if (score >= 85) return '#059669'
      if (score >= 70) return '#2563EB'
      if (score >= 55) return '#F59E0B'
      if (score >= 40) return '#F59E0B'
      return '#EF4444'
    },

    dimGrade(score) {
      if (score == null) return '--'
      if (score >= 90) return 'A'
      if (score >= 75) return 'B'
      if (score >= 60) return 'C'
      if (score >= 40) return 'D'
      return 'E'
    },

    dimWeightedScore(dim) {
      if (dim.dimScore == null || dim.dimWeight == null) return '--'
      return ((dim.dimScore * dim.dimWeight) / 100).toFixed(1)
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.governance-score-dashboard {
  padding: 16px;
  min-height: 100%;
  background: @bg-color-page;
}

/* 等高双栏布局：替换 a-row/a-col 实现左右卡片等高 */
.equal-height-row {
  display: flex;
  gap: 16px;
}
.equal-height-col {
  flex: 1;
  min-width: 0;
  display: flex;
}
.equal-height-col > * {
  flex: 1;
  display: flex;
  min-height: 320px;
}
/* 穿透子组件的 a-card 强制等高 */
.equal-height-col ::v-deep .ant-card {
  flex: 1;
  display: flex;
  flex-direction: column;
}
.equal-height-col ::v-deep .ant-card-body {
  flex: 1;
  overflow: hidden;
}

/* [Phase2] 维度详情网格 */
.dim-detail-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}

.dim-detail-card {
  border: 1px solid @border-color-split;
  border-left: 4px solid;
  border-radius: @card-radius;
  padding: 12px 16px;
  background: @bg-color;
  transition: box-shadow @animation-duration @animation-ease;
}
.dim-detail-card:hover {
  box-shadow: 0 2px 8px rgba(0,0,0,.09);
}

.dim-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.dim-name {
  font-size: 14px;
  font-weight: 600;
  color: @text-color;
}

.dim-score {
  font-size: 24px;
  font-weight: 700;
}

.dim-body {
  border-top: 1px dashed @border-color-split;
  padding-top: 8px;
}

.dim-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 3px 0;
}

.dim-meta-key {
  font-size: 12px;
  color: @text-color-muted;
}

.dim-meta-val {
  font-size: 13px;
  font-weight: 500;
  color: @text-color-secondary;
}

.dim-suggestion {
  margin-top: 8px;
  padding: 6px 8px;
  font-size: 12px;
  color: @text-color-muted;
  background: @bg-color-light;
  border-radius: 4px;
  border-left: 2px solid @border-color;
  line-height: 1.5;
}
</style>
