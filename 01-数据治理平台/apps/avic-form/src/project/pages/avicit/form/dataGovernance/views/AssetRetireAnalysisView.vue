<!--
  退役影响分析（AO-04）
  - 退役资产信息 + 影响范围分析 + 拓扑图
  - 退役建议 + 操作按钮
-->
<template>
  <div class="asset-retire-analysis-page"><a-spin :spinning="loading">
      <!-- 退役资产信息卡片 -->
      <a-card :bordered="false" size="small" class="info-card" style="margin-bottom:16px">
        <a-row :gutter="24">
          <a-col :span="4">
            <a-statistic title="资产名称" :value="assetInfo.name" :value-style="{ fontSize: '18px', fontWeight: 600 }" />
          </a-col>
          <a-col :span="4">
            <a-statistic title="所属系统" :value="assetInfo.system" :value-style="{ fontSize: '16px' }" />
          </a-col>
          <a-col :span="4">
            <a-statistic title="当前状态" :value-style="{ fontSize: '16px' }">
              <template #prefix>
                <a-tag color="orange">{{ assetInfo.status }}</a-tag>
              </template>
            </a-statistic>
          </a-col>
          <a-col :span="4">
            <a-statistic title="存储量" :value="assetInfo.storageSize" suffix="GB" :value-style="{ fontSize: '16px' }" />
          </a-col>
          <a-col :span="4">
            <a-statistic title="创建时间" :value="assetInfo.createTime" :value-style="{ fontSize: '14px' }" />
          </a-col>
          <a-col :span="4">
            <a-statistic title="最后访问" :value="assetInfo.lastAccessTime" :value-style="{ fontSize: '14px' }" />
          </a-col>
        </a-row>
      </a-card>

      <!-- 影响范围拓扑图 -->
      <a-card title="影响范围拓扑图" size="small" :bordered="false" style="margin-bottom:16px">
        <div ref="topologyChartRef" class="topology-chart"></div>
      </a-card>

      <!-- 影响范围分析表格 -->
      <a-card title="影响范围分析" size="small" :bordered="false" style="margin-bottom:16px">
        <a-table
          :columns="impactColumns"
          :data-source="impacts"
          :pagination="false"
          size="middle"
          row-key="id"
        >
          <template slot="level" slot-scope="text">
            <a-tag :color="getLevelColor(text)">{{ text }}</a-tag>
          </template>
          <template slot="type" slot-scope="text">
            <a-tag :color="getTypeColor(text)">{{ text }}</a-tag>
          </template>
        </a-table>
      </a-card>

      <!-- 退役建议 -->
      <a-card :bordered="false" size="small" class="suggestion-card" style="margin-bottom:16px">
        <a-row type="flex" align="middle" :gutter="32">
          <a-col :span="16">
            <div class="suggestion-main">
              <span class="suggestion-label">综合评估等级：</span>
              <a-tag :color="suggestion.levelColor" style="font-size:16px;padding:4px 16px">{{ suggestion.level }}</a-tag>
              <span style="margin-left:16px;color:@text-color-secondary">{{ suggestion.reason }}</span>
            </div>
            <div class="suggestion-alt" style="margin-top:8px">
              <span class="suggestion-label">替代方案建议：</span>
              <span>{{ suggestion.alternative }}</span>
            </div>
          </a-col>
          <a-col :span="8" style="text-align:right">
            <a-space>
              <a-button type="primary" size="large" :disabled="submitting"
                icon="check-circle" @click="handleConfirmRetire">
                确认退役申请
              </a-button>
              <a-button size="large" :disabled="submitting" @click="handlePostpone">
                暂缓
              </a-button>
            </a-space>
          </a-col>
        </a-row>
      </a-card>
    </a-spin>

    <!-- 退役确认弹窗 -->
    <a-modal
      title="退役申请确认"
      :visible="retireModalVisible"
      :confirm-loading="submitting"
      @ok="submitRetire"
      @cancel="retireModalVisible = false"
      ok-text="提交审批"
      cancel-text="取消"
    >
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="退役原因" required>
          <a-textarea v-model="retireForm.reason" placeholder="请输入退役原因" :rows="3" />
        </a-form-item>
        <a-form-item label="影响评估备注">
          <a-textarea v-model="retireForm.remark" placeholder="请输入影响评估备注（可选）" :rows="3" />
        </a-form-item>
        <a-form-item label="审批人">
          <a-input v-model="retireForm.approver" placeholder="默认：数据资产管理委员会" disabled />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import * as echarts from 'echarts'

export default {
  name: 'AssetRetireAnalysisView',
  data() {
    return {
      loading: true,
      submitting: false,
      assetInfo: { name: '', system: '', status: '', storageSize: 0, createTime: '', lastAccessTime: '' },
      impacts: [],
      graphNodes: [],
      graphLinks: [],
      suggestion: { level: '', levelColor: '', reason: '', alternative: '' },
      retireModalVisible: false,
      retireForm: { reason: '', remark: '', approver: '数据资产管理委员会' },
      topologyChart: null,
      impactColumns: [
        { title: '影响类型', dataIndex: 'type', key: 'type', width: 120, scopedSlots: { customRender: 'type' } },
        { title: '受影响对象名称', dataIndex: 'objectName', key: 'objectName', ellipsis: true },
        { title: '受影响对象负责人', dataIndex: 'owner', key: 'owner', width: 120 },
        { title: '影响等级', dataIndex: 'level', key: 'level', width: 100, scopedSlots: { customRender: 'level' } },
        { title: '详细说明', dataIndex: 'description', key: 'description', ellipsis: true }
      ]
    }
  },
  mounted() {
    this.$nextTick(function() { this.renderTopologyChart() }.bind(this))
    window.addEventListener('resize', this.handleResize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.handleResize)
    if (this.topologyChart) { this.topologyChart.dispose(); this.topologyChart = null }
  },
  methods: {
    handleResize() {
      if (this.topologyChart) this.topologyChart.resize()
    },
    getLevelColor(level) {
      var map = { '高': 'red', '中': 'orange', '低': 'green' }
      return map[level] || 'default'
    },
    getTypeColor(type) {
      var map = { '下游任务': 'blue', '关联报表': 'purple', '数据API': 'cyan', '数据同步': 'orange' }
      return map[type] || 'default'
    },
    renderTopologyChart() {
      var ref = this.$refs.topologyChartRef
      if (!ref || !this.graphNodes || !this.graphNodes.length) return
      if (this.topologyChart) this.topologyChart.dispose()
      this.topologyChart = echarts.init(ref)
      var self = this
      this.topologyChart.setOption({
        tooltip: {
          trigger: 'item',
          formatter: function(params) {
            if (params.dataType === 'edge') return params.data.label || ''
            return params.data.name
          }
        },
        series: [{
          type: 'graph',
          layout: 'force',
          force: { repulsion: 350, edgeLength: 180, gravity: 0.1 },
          roam: true,
          draggable: true,
          data: this.graphNodes,
          links: this.graphLinks,
          label: { show: true, fontSize: 12, color: '#333' },
          lineStyle: { color: '#aaa', curveness: 0.1 },
          itemStyle: { borderColor: '#fff', borderWidth: 2 }
        }]
      })
    },
    handleConfirmRetire() {
      this.retireForm = { reason: '', remark: '', approver: '数据资产管理委员会' }
      this.retireModalVisible = true
    },
    handlePostpone() {
      this.$message.info('已暂缓退役申请')
    },
    submitRetire() {
      if (!this.retireForm.reason) {
        this.$message.warning('请填写退役原因')
        return
      }
      this.submitting = true
      var self = this
      setTimeout(function() {
        self.submitting = false
        self.retireModalVisible = false
        self.$message.success('退役申请已提交审批')
      }, 1000)
    }
  }
}
</script>

<style scoped lang="less">
@import '../styles/variables.less';

.asset-retire-analysis-page {
  padding: 0;
}

.info-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
  border-left: 4px solid @warning-color;
}

.topology-chart {
  width: 100%;
  height: 420px;
}

.suggestion-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
  border-left: 4px solid @brand-primary;
  .suggestion-main {
    display: flex;
    align-items: center;
  }
  .suggestion-label {
    font-weight: @font-weight-semibold;
    color: @text-color;
  }
  .suggestion-alt {
    color: @text-color-secondary;
  }
}

::v-deep .ant-card-head {
  background: @bg-color-table-header;
}
</style>
