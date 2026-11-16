<!--
  资产生命周期管理页面
  - 展示资产从创建到归档的全生命周期事件
  - 支持热/温/冷数据分层标识
  - V5.0：适配新Mock数据结构（sourceAssetLifecycleEvents + sourceBusinessObjects）
  - 样式遵循项目设计令牌规范
-->
<template>
  <div class="asset-lifecycle-view">
    <!-- 生命周期阶段总览 --><!-- 阶段统计卡片 -->
    <a-row :gutter="16" style="margin-bottom:16px">
      <a-col :span="4" v-for="s in stageStats" :key="s.stage">
        <a-card :bordered="false" :class="['stat-card', 'stage-stat-card', 'stat-card--' + s.colorMod]">
          <a-statistic :title="s.stage" :value="s.count" :suffix="s.pct + '%'" />
        </a-card>
      </a-col>
    </a-row>

    <!-- 资产操作面板（AO-03：可操作状态流转） -->
    <a-card :bordered="false" class="operation-panel-card" style="margin-bottom:16px">
      <a-row type="flex" align="middle" :gutter="16">
        <a-col>
          <span class="filter-label">选择资产：</span>
          <a-select
            v-model="selectedAssetId"
            show-search
            placeholder="搜索选择具体资产"
            style="width:260px"
            :filter-option="filterAssetOption"
            allow-clear
            @change="onAssetSelect"
          >
            <a-select-option v-for="a in assetSelectList" :key="a.id" :value="a.id">
              {{ a.businessObjectName || a.businessName || a.id }}（{{ a.currentStatus || '运营中' }}）
            </a-select-option>
          </a-select>
        </a-col>
        <a-col v-if="selectedAsset">
          <span class="filter-label">当前状态：</span>
          <a-tag :color="getStatusColor(selectedAsset.currentStatus)">{{ selectedAsset.currentStatus }}</a-tag>
        </a-col>
        <a-col v-if="selectedAsset" flex="auto">
          <a-space>
            <a-button v-if="selectedAsset.currentStatus === '运营中'" type="danger" ghost @click="showFreezeModal">
              <a-icon type="lock" /> 冻结
            </a-button>
            <a-button v-if="selectedAsset.currentStatus === '运营中'" type="warning" @click="showRetireModal">
              <a-icon type="retirement" /> 申请退役
            </a-button>
            <a-button v-if="selectedAsset.currentStatus === '已冻结'" type="primary" @click="showRestoreModal">
              <a-icon type="unlock" /> 恢复运营
            </a-button>
            <a-button v-if="selectedAsset.currentStatus === '已冻结'" type="warning" @click="showRetireModal">
              <a-icon type="retirement" /> 申请退役
            </a-button>
            <a-button v-if="selectedAsset.currentStatus === '已退役'" @click="showAssetDetail">
              <a-icon type="eye" /> 查看详情
            </a-button>
          </a-space>
        </a-col>
      </a-row>
    </a-card>

    <!-- 数据分层统计 -->
    <a-row :gutter="16" style="margin-bottom:16px">
      <a-col :span="8">
        <a-card :bordered="false" class="layer-card">
          <a-statistic title="热数据（频繁访问）" :value="layerStats.HOT" suffix="个"
            :value-style="{ color: '#EF4444' }" />
        </a-card>
      </a-col>
      <a-col :span="8">
        <a-card :bordered="false" class="layer-card">
          <a-statistic title="温数据（偶尔访问）" :value="layerStats.WARM" suffix="个"
            :value-style="{ color: '#F59E0B' }" />
        </a-card>
      </a-col>
      <a-col :span="8">
        <a-card :bordered="false" class="layer-card">
          <a-statistic title="冷数据（很少访问）" :value="layerStats.COLD" suffix="个"
            :value-style="{ color: '#06B6D4' }" />
        </a-card>
      </a-col>
    </a-row>

    <!-- 筛选区 -->
    <a-card :bordered="false" class="filter-card">
      <a-row :gutter="16" type="flex" align="middle">
        <a-col :span="6">
          <span class="filter-label">业务对象：</span>
          <a-select v-model="filters.businessObjectId" placeholder="选择业务对象" allowClear
            style="width:60%" @change="onFilterChange">
            <a-select-option v-for="bo in businessObjects" :key="bo.id" :value="bo.id">
              {{ bo.businessName }}
            </a-select-option>
          </a-select>
        </a-col>
        <a-col :span="5">
          <span class="filter-label">事件类型：</span>
          <a-select v-model="filters.eventType" placeholder="全部" allowClear
            style="width:55%" @change="onFilterChange">
            <a-select-option value="CREATE">创建</a-select-option>
            <a-select-option value="UPDATE">变更</a-select-option>
            <a-select-option value="REVIEW">审查</a-select-option>
            <a-select-option value="ARCHIVE">归档</a-select-option>
            <a-select-option value="RESTORE">恢复</a-select-option>
            <a-select-option value="DEPRECATE">废弃</a-select-option>
          </a-select>
        </a-col>
        <a-col :span="5">
          <span class="filter-label">数据分层：</span>
          <a-select v-model="filters.dataLayer" placeholder="全部" allowClear
            style="width:55%" @change="onFilterChange">
            <a-select-option value="HOT">热数据</a-select-option>
            <a-select-option value="WARM">温数据</a-select-option>
            <a-select-option value="COLD">冷数据</a-select-option>
          </a-select>
        </a-col>
        <a-col :span="4">
          <a-button @click="handleReset">重置</a-button>
        </a-col>
      </a-row>
    </a-card>

    <!-- 生命周期事件表格 -->
    <a-card :bordered="false" class="table-card" style="margin-top:16px">
      <!-- 待审批操作标记 -->
      <div v-if="pendingApprovalCount > 0" style="margin-bottom:12px">
        <a-badge :count="pendingApprovalCount" :overflow-count="99">
          <a-tag color="orange" style="font-size:13px;padding:4px 10px;">
            <a-icon type="exclamation-circle" /> 待审批操作
          </a-tag>
        </a-badge>
        <span style="margin-left:8px;font-size:12px;color:@text-color-secondary">
          有 {{ pendingApprovalCount }} 条待审批的退役/冻结申请
        </span>
      </div>
      <vxe-table :data="pagedList" size="small" max-height="520" show-overflow="title"
        :row-config="{ isHover: true, keyField: 'id' }">
        <vxe-column field="businessObjectName" title="业务对象" min-width="180">
          <template #default="{ row }">{{ row.businessObjectName || '-' }}</template>
        </vxe-column>
        <vxe-column field="eventType" title="事件类型" width="90" align="center">
          <template #default="{ row }">
            <a-tag :color="getEventColor(row.eventType)">{{ getEventLabel(row.eventType) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="eventTime" title="事件时间" width="160">
          <template #default="{ row }">{{ row.eventTime || '-' }}</template>
        </vxe-column>
        <vxe-column field="operatorUserName" title="操作人" width="100">
          <template #default="{ row }">{{ row.operatorUserName || '-' }}</template>
        </vxe-column>
        <vxe-column field="fromStage" title="变更前阶段" width="100" align="center">
          <template #default="{ row }">
            <span v-if="row.fromStage">{{ row.fromStage }}</span>
            <span v-else style="color:rgba(0,0,0,0.25)">—</span>
          </template>
        </vxe-column>
        <vxe-column field="toStage" title="变更后阶段" width="100" align="center">
          <template #default="{ row }">
            <span v-if="row.toStage">{{ row.toStage }}</span>
            <span v-else style="color:rgba(0,0,0,0.25)">—</span>
          </template>
        </vxe-column>
        <vxe-column field="dataLayer" title="数据分层" width="90" align="center">
          <template #default="{ row }">
            <a-tag v-if="row.dataLayer" :color="getLayerColor(row.dataLayer)">
              {{ getLayerLabel(row.dataLayer) }}
            </a-tag>
            <span v-else style="color:rgba(0,0,0,0.25)">—</span>
          </template>
        </vxe-column>
        <vxe-column field="archivePolicy" title="归档策略" width="160">
          <template #default="{ row }">{{ row.archivePolicy || '-' }}</template>
        </vxe-column>
        <vxe-column field="eventDesc" title="事件描述" min-width="200">
          <template #default="{ row }">{{ row.eventDesc || '-' }}</template>
        </vxe-column>
      </vxe-table>

      <div style="margin-top:16px;text-align:right">
        <a-pagination :current="pageNum" :page-size="pageSize" :total="filteredList.length"
          :show-size-changer="true" :show-quick-jumper="true"
          :page-size-options="['10','20','50','100']"
          :show-total="(t) => `共 ${t} 条`"
          @change="onPageChange" @showSizeChange="onSizeChange" />
      </div>
    </a-card>

    <!-- 冻结确认弹窗 -->
    <a-modal
      title="确认冻结资产"
      :visible="freezeModalVisible"
      :confirm-loading="opSubmitting"
      @ok="submitFreeze"
      @cancel="freezeModalVisible = false"
    >
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="冻结原因" required>
          <a-textarea v-model="opForm.reason" placeholder="请输入冻结原因" :rows="3" />
        </a-form-item>
        <a-form-item label="影响评估备注">
          <a-textarea v-model="opForm.remark" placeholder="请输入影响评估备注" :rows="3" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 退役确认弹窗 -->
    <a-modal
      title="确认申请退役"
      :visible="retireModalVisible"
      :confirm-loading="opSubmitting"
      @ok="submitRetire"
      @cancel="retireModalVisible = false"
    >
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="退役原因" required>
          <a-textarea v-model="opForm.reason" placeholder="请输入退役原因" :rows="3" />
        </a-form-item>
        <a-form-item label="影响评估备注">
          <a-textarea v-model="opForm.remark" placeholder="请输入影响评估备注" :rows="3" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 恢复运营确认弹窗 -->
    <a-modal
      title="确认恢复运营"
      :visible="restoreModalVisible"
      :confirm-loading="opSubmitting"
      @ok="submitRestore"
      @cancel="restoreModalVisible = false"
    >
      <p>确定恢复资产 <strong>{{ selectedAsset ? (selectedAsset.businessObjectName || selectedAsset.businessName || '') : '' }}</strong> 到运营中状态吗？</p>
    </a-modal>
  </div>
</template>

<script>
import { get, post } from '../utils/request'
import { normalizePage } from '../utils/pageResult'
import businessObjectService from '../data/businessObjectService'

export default {
  name: 'AssetLifecycleView',
  components: {},
  data() {
    return {
      loading: true,
      lifecycleEvents: [],
      businessObjects: [],
      filters: {
        businessObjectId: undefined,
        eventType: undefined,
        dataLayer: undefined
      },
      pageNum: 1,
      pageSize: 10,
      stageStats: [
        { stage: '创建', count: 0, pct: 0, colorMod: 'blue' },
        { stage: '变更', count: 0, pct: 0, colorMod: 'orange' },
        { stage: '审查', count: 0, pct: 0, colorMod: 'purple' },
        { stage: '归档', count: 0, pct: 0, colorMod: 'cyan' },
        { stage: '恢复', count: 0, pct: 0, colorMod: 'green' },
        { stage: '废弃', count: 0, pct: 0, colorMod: 'red' }
      ],
      // 资产操作面板
      selectedAssetId: undefined,
      selectedAsset: null,
      pendingApprovalCount: 3,
      freezeModalVisible: false,
      retireModalVisible: false,
      restoreModalVisible: false,
      opSubmitting: false,
      opForm: { reason: '', remark: '' }
    }
  },
  computed: {
    /** 资产选择列表（带模拟状态） */
    assetSelectList() {
      var self = this
      var statuses = ['运营中', '运营中', '运营中', '已冻结', '已冻结', '已退役']
      return this.businessObjects.map(function(bo, idx) {
        return { ...bo, currentStatus: statuses[idx % statuses.length] }
      })
    },
    /** 本地筛选后的列表 */
    filteredList() {
      var list = this.lifecycleEvents
      if (this.filters.businessObjectId) {
        list = list.filter(function (e) { return e.businessObjectId === this.filters.businessObjectId }.bind(this))
      }
      if (this.filters.eventType) {
        list = list.filter(function (e) { return e.eventType === this.filters.eventType }.bind(this))
      }
      if (this.filters.dataLayer) {
        list = list.filter(function (e) { return e.dataLayer === this.filters.dataLayer }.bind(this))
      }
      return list
    },
    /** 分页后的列表 */
    pagedList() {
      var start = (this.pageNum - 1) * this.pageSize
      return this.filteredList.slice(start, start + this.pageSize)
    },
    /** 数据分层统计 */
    layerStats() {
      var hot = 0, warm = 0, cold = 0
      this.lifecycleEvents.forEach(function (e) {
        if (e.dataLayer === 'HOT') hot++
        else if (e.dataLayer === 'WARM') warm++
        else if (e.dataLayer === 'COLD') cold++
      })
      return { HOT: hot, WARM: warm, COLD: cold }
    }
  },
  mounted() {
    this.loadEvents()
    this.loadBusinessObjects()
  },
  methods: {
    /**
     * 生命周期事件：GET /asset-lifecycle/page（一次取全，前端筛选 + 分页）
     * 后端 eventType/dataLayer 可能是小写，统一转大写以匹配页面字典
     */
    async loadEvents() {
      this.loading = true
      try {
        const res = await get('/asset-lifecycle/page', { pageNum: 1, pageSize: 500 })
        const page = normalizePage(res)
        this.lifecycleEvents = (page.data || []).map(e => ({
          ...e,
          eventType: (e.eventType || '').toUpperCase(),
          dataLayer: (e.dataLayer || '').toUpperCase()
        }))
        this.calcStageStats()
      } catch (e) {
        this.lifecycleEvents = []
        this.$message.error('生命周期事件加载失败，请稍后重试')
      } finally {
        this.loading = false
      }
    },
    /**
     * 可操作资产列表：与资产目录同源
     */
    async loadBusinessObjects() {
      try {
        const list = await businessObjectService.getCatalog()
        this.businessObjects = (list || []).map(b => ({
          id: b.id,
          businessObjectName: b.businessName,
          businessName: b.businessName,
          businessCode: b.businessCode
        }))
      } catch (e) {
        this.businessObjects = []
      }
    },
    /**
     * 记录一条生命周期事件（冻结 / 退役 / 恢复）
     * @param {string} eventType 事件类型（大写）
     * @param {string} toStage 目标阶段
     * @param {string} desc 事件描述
     * @returns {Promise<boolean>} 是否成功
     */
    async recordEvent(eventType, toStage, desc) {
      const asset = this.selectedAsset
      if (!asset || !asset.id) {
        this.$message.warning('请先选择资产')
        return false
      }
      try {
        await post('/asset-lifecycle', {
          businessObjectId: asset.id,
          eventType,
          toStage,
          eventDesc: desc,
          operatorUserName: '当前用户'
        })
        return true
      } catch (e) {
        return false
      }
    },
    /** 筛选变化时重置分页 */
    onFilterChange() {
      this.pageNum = 1
    },
    /** 重置筛选条件 */
    handleReset() {
      this.filters = { businessObjectId: undefined, eventType: undefined, dataLayer: undefined }
      this.pageNum = 1
    },
    onPageChange(page, pageSize) {
      this.pageNum = page
      this.pageSize = pageSize
    },
    onSizeChange(current, size) {
      this.pageNum = 1
      this.pageSize = size
    },
    /** 计算阶段统计 */
    calcStageStats() {
      var total = this.lifecycleEvents.length || 1
      var counts = {}
      this.lifecycleEvents.forEach(function (e) {
        counts[e.eventType] = (counts[e.eventType] || 0) + 1
      })
      var stageMap = { CREATE: '创建', UPDATE: '变更', REVIEW: '审查', ARCHIVE: '归档', RESTORE: '恢复', DEPRECATE: '废弃' }
      this.stageStats.forEach(function (s) {
        var eventType = ''
        for (var key in stageMap) {
          if (stageMap[key] === s.stage) { eventType = key; break }
        }
        s.count = counts[eventType] || 0
        s.pct = Math.round(s.count / total * 100)
      })
    },
    getEventColor(type) {
      var map = {
        CREATE: 'blue', UPDATE: 'orange', REVIEW: 'purple',
        ARCHIVE: 'cyan', RESTORE: 'green', DEPRECATE: 'red'
      }
      return map[type] || 'default'
    },
    getEventLabel(type) {
      var map = {
        CREATE: '创建', UPDATE: '变更', REVIEW: '审查',
        ARCHIVE: '归档', RESTORE: '恢复', DEPRECATE: '废弃'
      }
      return map[type] || type
    },
    getLayerColor(layer) {
      var map = { HOT: 'red', WARM: 'orange', COLD: 'blue' }
      return map[layer] || 'default'
    },
    getLayerLabel(layer) {
      var map = { HOT: '热数据', WARM: '温数据', COLD: '冷数据' }
      return map[layer] || layer
    },
    // ===== 资产操作面板方法 =====
    filterAssetOption(input, option) {
      var label = (option.componentOptions.children && option.componentOptions.children[0] && option.componentOptions.children[0].text) || ''
      return label.toLowerCase().indexOf(input.toLowerCase()) >= 0
    },
    onAssetSelect(value) {
      if (value) {
        var found = this.assetSelectList.find(function(a) { return a.id === value })
        this.selectedAsset = found || null
      } else {
        this.selectedAsset = null
      }
    },
    getStatusColor(status) {
      var map = { '运营中': 'green', '已冻结': 'orange', '已退役': 'default' }
      return map[status] || 'default'
    },
    showFreezeModal() {
      this.opForm = { reason: '', remark: '' }
      this.freezeModalVisible = true
    },
    showRetireModal() {
      this.opForm = { reason: '', remark: '' }
      this.retireModalVisible = true
    },
    showRestoreModal() {
      this.restoreModalVisible = true
    },
    showAssetDetail() {
      this.$message.info('查看资产详情: ' + (this.selectedAsset ? (this.selectedAsset.businessObjectName || this.selectedAsset.businessName) : ''))
    },
    async submitFreeze() {
      if (!this.opForm.reason) { this.$message.warning('请填写冻结原因'); return }
      this.opSubmitting = true
      try {
        // 冻结属状态变更，记 UPDATE 事件（页面无独立 FROZEN 类型）
        const ok = await this.recordEvent('UPDATE', 'FROZEN',
          '冻结：' + this.opForm.reason + (this.opForm.remark ? '；' + this.opForm.remark : ''))
        if (ok) {
          this.freezeModalVisible = false
          this.$message.success('资产已冻结，事件已记录')
          this.pendingApprovalCount++
          this.loadEvents()
        }
      } finally {
        this.opSubmitting = false
      }
    },
    async submitRetire() {
      if (!this.opForm.reason) { this.$message.warning('请填写退役原因'); return }
      this.opSubmitting = true
      try {
        const ok = await this.recordEvent('DEPRECATE', 'RETIRED',
          '退役：' + this.opForm.reason + (this.opForm.remark ? '；' + this.opForm.remark : ''))
        if (ok) {
          this.retireModalVisible = false
          this.$message.success('退役申请已提交，事件已记录')
          this.pendingApprovalCount++
          this.loadEvents()
        }
      } finally {
        this.opSubmitting = false
      }
    },
    async submitRestore() {
      this.opSubmitting = true
      try {
        const ok = await this.recordEvent('RESTORE', 'ONLINE', '恢复运营')
        if (ok) {
          this.restoreModalVisible = false
          this.$message.success('资产已恢复运营，事件已记录')
          this.loadEvents()
        }
      } finally {
        this.opSubmitting = false
      }
    }
  },
  watch: {
    lifecycleEvents: function () {
      this.calcStageStats()
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.asset-lifecycle-view {
  padding: 0;
}

.layer-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

.filter-card {
  box-shadow: @shadow-1;
  border-radius: @card-radius !important;
}

.operation-panel-card {
  box-shadow: @shadow-1;
  border-radius: @card-radius !important;
  border-left: 4px solid @brand-primary;
}

.filter-label {
  font-size: 13px;
  color: @text-color;
  font-weight: @font-weight-semibold;
}

.table-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

.asset-lifecycle-view ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: 13px;
}
</style>
