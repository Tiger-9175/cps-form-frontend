<!--
  数据元合规检查（DE-04/DE-06/DE-07）
  检查按钮 + 自动巡检开关 + 结果表格 + 统计卡片 + 引用关系图谱
-->
<template>
  <div class="data-element-check">
    <!-- 操作栏 -->
    <a-card :bordered="false" size="small">
      <a-space style="margin-bottom: 16px;">
        <a-button type="primary" icon="search" :loading="checking" @click="handleStartCheck">
          执行合规检查
        </a-button>
        <span style="margin-left: 16px;">
          <span style="margin-right: 8px;">自动巡检</span>
          <a-switch v-model="autoCheck" checked-children="开" un-checked-children="关" />
        </span>
        <span v-if="autoCheck" style="color: #999; margin-left: 8px; font-size: 12px;">
          每24小时自动执行一次检查
        </span>
      </a-space>
    </a-card>

    <!-- 统计卡片 -->
    <a-row :gutter="16" style="margin-top: 16px;">
      <a-col :span="6">
        <a-card :bordered="false" size="small">
          <a-statistic title="总检查字段数" :value="checkStats.totalFields" :value-style="{ color: '#1890ff' }">
            <template slot="prefix">
              <a-icon type="database" />
            </template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small">
          <a-statistic title="通过数" :value="checkStats.passCount" :value-style="{ color: '#52c41a' }">
            <template slot="prefix">
              <a-icon type="check-circle" />
            </template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small">
          <a-statistic title="不通过数" :value="checkStats.failCount" :value-style="{ color: '#ff4d4f' }">
            <template slot="prefix">
              <a-icon type="close-circle" />
            </template>
          </a-statistic>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" size="small">
          <a-statistic
            title="合规率"
            :value="checkStats.complianceRate"
            suffix="%"
            :value-style="{ color: checkStats.complianceRate >= 70 ? '#52c41a' : '#ff4d4f' }"
          >
            <template slot="prefix">
              <a-icon type="percentage" />
            </template>
          </a-statistic>
        </a-card>
      </a-col>
    </a-row>

    <!-- 检查结果表格 -->
    <a-card title="检查结果" :bordered="false" size="small" style="margin-top: 16px;">
      <a-table
        :columns="checkColumns"
        :data-source="checkResults"
        :loading="loading"
        :pagination="{ current: 1, pageSize: 10, total: checkResults.length }"
        row-key="id"
        size="middle"
        :scroll="{ x: 1000 }"
      >
        <template slot="result" slot-scope="text">
          <a-tag :color="text === 'pass' ? 'green' : 'red'">
            {{ text === 'pass' ? '通过' : '不通过' }}
          </a-tag>
        </template>
        <template slot="detail" slot-scope="text">
          <span :style="{ color: (text || '').indexOf('不一致') !== -1 || (text || '').indexOf('超过') !== -1 ? '#ff4d4f' : '' }">
            {{ text || '—' }}
          </span>
        </template>
      </a-table>
    </a-card>

    <!-- 引用关系图谱 -->
    <a-card title="数据元引用关系图谱" :bordered="false" size="small" style="margin-top: 16px;">
      <a-tree
        v-if="refTreeData.length > 0"
        :tree-data="refTreeData"
        :default-expand-all="true"
        show-line
      />
      <a-empty v-else description="暂无引用关系数据" />
    </a-card>
  </div>
</template>

<script>
import dataElementMappingService from '@projectPages/avicit/form/dataGovernance/data/dataElementMappingService'

export default {
  name: 'DataElementCheck',
  data: function() {
    return {
      loading: true,
      checking: false,
      autoCheck: false,
      checkResults: [],
      checkStats: {
        totalFields: 0,
        passCount: 0,
        failCount: 0,
        complianceRate: 0
      },
      refTreeData: []
    }
  },
  computed: {
    checkColumns: function() {
      return [
        { title: '字段名', dataIndex: 'fieldName', key: 'fieldName', width: 130 },
        { title: '所属表', dataIndex: 'tableName', key: 'tableName', width: 160 },
        { title: '关联数据元', dataIndex: 'elementName', key: 'elementName', width: 120 },
        { title: '检查项', dataIndex: 'checkItem', key: 'checkItem', width: 100 },
        { title: '结果', dataIndex: 'result', key: 'result', scopedSlots: { customRender: 'result' }, width: 80 },
        { title: '详细说明', dataIndex: 'detail', key: 'detail', scopedSlots: { customRender: 'detail' }, ellipsis: true }
      ]
    }
  },
  mounted: function() {
    this.loadData()
  },
  methods: {
    applyOverview: function(data) {
      var stats = (data && data.stats) || {}
      this.checkStats = {
        totalFields: stats.totalFields || 0,
        passCount: stats.passCount || 0,
        failCount: stats.failCount || 0,
        complianceRate: stats.complianceRate || 0
      }
      this.checkResults = (data && data.results) || []
      this.refTreeData = (data && data.refTree) || []
    },
    loadData: async function() {
      var self = this
      self.loading = true
      try {
        var data = await dataElementMappingService.getOverview()
        self.applyOverview(data)
      } catch (e) {
        // 错误已由 request 拦截器统一提示
      }
      self.loading = false
    },
    handleStartCheck: async function() {
      var self = this
      self.checking = true
      try {
        var data = await dataElementMappingService.runCheck()
        self.applyOverview(data)
        this.$message.success('合规检查完成！总检查 ' + self.checkStats.totalFields + ' 个字段，通过 ' + self.checkStats.passCount + ' 个，不通过 ' + self.checkStats.failCount + ' 个，合规率 ' + self.checkStats.complianceRate + '%')
      } catch (e) {
        // 错误已由 request 拦截器统一提示
      }
      self.checking = false
    }
  }
}
</script>

<style scoped>
.data-element-check {
  padding: 0;
}
</style>
