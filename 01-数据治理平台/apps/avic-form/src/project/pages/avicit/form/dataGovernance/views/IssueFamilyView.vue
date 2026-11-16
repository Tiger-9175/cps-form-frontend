<!--
  问题族 — 「质量问题」栏目的族视图（P0-8 新增）
  功能：把万级问题明细按"问题类型@所属库"聚合为个位数问题族，解决"看不了"的问题。
  设计依据：同一根因的批量问题（如 253 张表缺外键）应作为一族统一处置，
  而不是逐条派单——这是"可读 + 可管"的前提。
  数据来源：GET /api/form/quality/issues/families
-->
<template>
  <div class="issue-family">
    <!-- 族概览 -->
    <a-row :gutter="16" class="family-stats">
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">问题族</div>
          <div class="stat-value">{{ stats.familyCount }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">影响对象</div>
          <div class="stat-value">{{ stats.affectedTotal }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">涉及表</div>
          <div class="stat-value">{{ stats.tableTotal }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">待处理</div>
          <div class="stat-value warning">{{ stats.openTotal }}</div>
        </a-card>
      </a-col>
    </a-row>

    <a-card :bordered="false">
      <!-- 工具栏 -->
      <div class="family-toolbar">
        <a-space>
          <a-button icon="sync" :loading="loading" @click="loadFamilies">刷新列表</a-button>
          <a-button type="primary" icon="calculator" :loading="refreshing" @click="handleRefresh">
            重算问题族
          </a-button>
        </a-space>
        <span class="toolbar-tip">共 {{ families.length }} 个问题族</span>
      </div>

      <a-alert
        class="family-tip"
        type="info"
        show-icon
        message="问题族说明"
        description="同一问题类型在同一库内的大批量问题会归为一族（例如“CPS_MDS 全库缺外键”是一个族），统一确定整改模式后批量处置，无需逐条处理。"
      />

      <a-table
        row-key="groupId"
        :columns="columns"
        :data-source="families"
        :loading="loading"
        :pagination="pagination"
        :scroll="{ x: 1900 }"
        size="middle"
      >
        <template slot="issueType" slot-scope="text, record">
          <a-tag color="blue">{{ record.issueTypeText }}</a-tag>
        </template>
        <template slot="fixMode" slot-scope="text, record">
          <a-tag :color="fixModeColor(record.fixMode)">{{ record.fixModeText }}</a-tag>
        </template>
        <template slot="severity" slot-scope="text, record">
          <a-tag v-if="record.highCount > 0" color="red">高 {{ record.highCount }}</a-tag>
          <a-tag v-if="record.mediumCount > 0" color="orange">中 {{ record.mediumCount }}</a-tag>
          <a-tag v-if="record.lowCount > 0" color="green">低 {{ record.lowCount }}</a-tag>
        </template>
        <template slot="action" slot-scope="text, record">
          <a-button type="link" size="small" @click="handleDrill(record)">明细</a-button>
          <!-- 问题族统一整改路径（2026-09-12 变更）
               不管什么整改模式的问题族，一律用「派发工单」解决 —— 原因是后端的
               createOrdersByFamily 按 ROOT_CAUSE_KEY 展开该族全部「未闭环」问题后建单，
               并不按 FIX_MODE 过滤（实测确认），因此 L1/L2/L3 各族都能走工单；
               而原先按模式分档（L1→生成脚本 / L2→派发工单 / L3→仅告警按钮禁用）会让
               「缺少索引」这类族在问题族页只能生成脚本、无法派单，路径不统一。
               生成脚本能力仍在「整改中心 → 脚本待审（L1）」中保留（选择问题生成脚本）。

               历史沿革：
                 - 2026-09-12 移除 L0「自动整改」按钮（要求任何问题都不得被自动整改）
                 - 2026-09-12 移除「生成脚本」/「仅告警」，所有族统一「派发工单」 -->
          <a-button type="link" size="small" @click="handleCreateOrders(record)">派发工单</a-button>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script>
import { getIssueFamilies, refreshIssueFamilies } from '../data/qualityService'
// 2026-09-12：不再引入 autoTriage（L0 自动整改已移除）
// 2026-09-12：不再引入 generateScriptsByFamily（问题族统一走派发工单；
//             生成脚本能力保留在「整改中心 → 脚本待审（L1）」）
import { createOrdersByFamily } from '../data/qualityFixService'

export default {
  name: 'IssueFamilyView',
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      loading: false,
      refreshing: false,
      // C2：族级批量动作进行中标记
      actionLoading: false,
      families: [],
      // 表格分页：族数量虽少，但保留分页以便族数增长后仍可读
      pagination: {
        pageSize: 10,
        showSizeChanger: true,
        pageSizeOptions: ['10', '20', '50'],
        showTotal: total => `共 ${total} 个问题族`
      },
      columns: [
        { title: '问题族编号', dataIndex: 'groupId', width: 110 },
        { title: '根因键', dataIndex: 'rootCauseKey', width: 240, ellipsis: true },
        { title: '问题类型', dataIndex: 'issueType', width: 120, scopedSlots: { customRender: 'issueType' } },
        { title: '所属库', dataIndex: 'tableOwner', width: 110 },
        { title: '影响对象', dataIndex: 'affectedCount', width: 100 },
        { title: '涉及表', dataIndex: 'tableCount', width: 90 },
        { title: '建议整改模式', dataIndex: 'fixMode', width: 130, scopedSlots: { customRender: 'fixMode' } },
        { title: '严重度分布', dataIndex: 'severity', width: 200, scopedSlots: { customRender: 'severity' } },
        { title: '待处理', dataIndex: 'openCount', width: 90 },
        { title: '样例说明', dataIndex: 'sampleDescription', ellipsis: true },
        { title: '操作', width: 160, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    /** 族级汇总指标 */
    stats() {
      const result = { familyCount: 0, affectedTotal: 0, tableTotal: 0, openTotal: 0 }
      this.families.forEach(item => {
        result.familyCount += 1
        result.affectedTotal += Number(item.affectedCount || 0)
        result.tableTotal += Number(item.tableCount || 0)
        result.openTotal += Number(item.openCount || 0)
      })
      return result
    }
  },
  created() {
    this.loadFamilies()
  },
  methods: {
    /** 加载问题族列表 */
    loadFamilies() {
      this.loading = true
      getIssueFamilies()
        .then(res => {
          this.families = (res && res.data) || []
        })
        .finally(() => {
          this.loading = false
        })
    },

    /** 重算问题族（刷新编号/规模/整改模式） */
    handleRefresh() {
      this.refreshing = true
      refreshIssueFamilies()
        .then(res => {
          const data = (res && res.data) || {}
          this.$message.success(`问题族已重算：共 ${data.familyCount || 0} 族，更新 ${data.updated || 0} 条`)
          this.loadFamilies()
        })
        .finally(() => {
          this.refreshing = false
        })
    },

    /** 下钻到明细：向上抛事件，由容器切换到「质量问题」页签 */
    handleDrill(record) {
      this.$emit('drill', { rootCauseKey: record.rootCauseKey, issueType: record.issueType })
    },

    // ==================== C2：问题族一键整改 ====================

    // 2026-09-12 移除 handleAutoTriage（L0 自动整改）——
    // 要求任何问题都不得被自动整改：责任人回填改在「整改中心 → 责任人映射」人工维护，
    // 问题状态推进改在「整改中心 → 问题处置」人工处置。后端 /quality-fix/auto-triage 接口保留未删。

    // 2026-09-12 移除 handleGenerateScripts（L1 按族生成脚本）——
    // 问题族统一走「派发工单」，不再按整改模式分档；生成脚本能力保留在
    // 「整改中心 → 脚本待审（L1）」的「选择问题生成脚本」中。

    /** 按族批量派发整改工单（所有整改模式统一走此路径） */
    handleCreateOrders(record) {
      this.$confirm({
        title: '按问题族派发整改工单',
        content: `将对「${record.rootCauseKey}」族内全部未闭环的问题（约 ${record.affectedCount || 0} 个）派发工单，`
          + `默认整改期限 15 天。责任人按「表业务元数据 → 库责任映射 → 人工指派」三层解析，未解析到的显示"待指派"。是否继续？`,
        okText: '确认派发',
        cancelText: '取消',
        onOk: () => {
          this.actionLoading = true
          return createOrdersByFamily({ familyKey: record.rootCauseKey, dueDays: 15 })
            .then(res => {
              const d = (res && res.data) || {}
              const un = d.unassigned || 0
              if (un > 0) {
                this.$message.warning(
                  `派单完成：请求 ${d.requested || 0}，创建 ${d.created || 0}，待人工指派 ${un} —— 可在「整改中心 → 责任人映射」补录责任人`)
              } else {
                this.$message.success(
                  `派单完成：请求 ${d.requested || 0}，创建 ${d.created || 0}`)
              }
              this.loadFamilies()
            })
            .catch(err => {
              this.$message.error('派单失败：' + ((err && err.message) || '未知错误'))
            })
            .finally(() => { this.actionLoading = false })
        }
      })
    },

    /** 整改模式配色：L0 自动（绿）/ L1 脚本（蓝）/ L2 工单（橙）/ L3 告警（灰） */
    fixModeColor(mode) {
      switch (mode) {
        case 'L0': return 'green'
        case 'L1': return 'blue'
        case 'L2': return 'orange'
        case 'L3': return 'default'
        default:   return 'default'
      }
    }
  }
}
</script>

<style scoped>
.issue-family {
  padding: 0;
}
.family-stats {
  margin-bottom: 16px;
}
.stat-card {
  text-align: center;
}
.stat-label {
  color: rgba(0, 0, 0, 0.45);
  font-size: 13px;
}
.stat-value {
  margin-top: 6px;
  font-size: 24px;
  font-weight: 600;
}
.stat-value.warning {
  color: #fa8c16;
}
.family-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}
.toolbar-tip {
  color: rgba(0, 0, 0, 0.45);
  font-size: 13px;
}
.family-tip {
  margin-bottom: 12px;
}
</style>
