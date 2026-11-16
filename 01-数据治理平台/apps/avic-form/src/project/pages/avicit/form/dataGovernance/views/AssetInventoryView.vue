<!--
  资产盘点页面视图组件
  功能：
    1. 6 个统计卡片（总资产/核心/重要/一般/待盘点/上次盘点时间）
    2. 多重筛选（数据架构/资产等级/标签/关键词/更新时间）
    3. 资产盘点表格（支持分页，新增/变更资产高亮标记）
    4. 一键盘点入口：多数据源扫描 → 快照对比 → 差异报告
  样式规范：航枢设计令牌（@brand-primary / @bg-color-page / @card-radius / @shadow-1）
-->
<template>
  <div class="asset-inventory-view">
    <!-- 页面标题栏 --><!-- 统计卡片行 -->
    <div class="stats-row">
      <a-card :bordered="false" size="small" class="stat-card stat-card--blue">
        <a-statistic title="总资产" :value="stats.totalCount || 0">
          <template #prefix><a-icon type="appstore" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--red">
        <a-statistic title="核心资产" :value="stats.coreCount || 0">
          <template #prefix><a-icon type="fire" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--orange">
        <a-statistic title="重要资产" :value="stats.importantCount || 0">
          <template #prefix><a-icon type="star" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--green">
        <a-statistic title="一般资产" :value="stats.normalCount || 0">
          <template #prefix><a-icon type="database" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--purple">
        <a-statistic title="待盘点" :value="stats.pendingCount || 0">
          <template #prefix><a-icon type="clock-circle" /></template>
        </a-statistic>
      </a-card>
    </div>

    <!-- 筛选区 -->
    <a-card :bordered="false" size="small" class="filter-card">
      <a-row type="flex" align="middle" :gutter="12">
        <a-col>
          <span class="filter-label">数据架构：</span>
          <a-select
            v-model="filters.businessDomainId"
            placeholder="全部"
            style="width: 160px;"
            allowClear
            @change="onFilterChange"
          >
            <a-select-option v-for="d in domainList" :key="d.id" :value="d.id">
              {{ d.name }}
            </a-select-option>
          </a-select>
        </a-col>
        <a-col>
          <span class="filter-label">资产等级：</span>
          <a-select
            v-model="filters.assetLevel"
            placeholder="全部"
            style="width: 120px;"
            allowClear
            @change="onFilterChange"
          >
            <a-select-option value="CORE">核心</a-select-option>
            <a-select-option value="IMPORTANT">重要</a-select-option>
            <a-select-option value="NORMAL">一般</a-select-option>
          </a-select>
        </a-col>
        <!-- 2026-11-06 暂时隐藏「标签」筛选：
             /business-object/catalog 返回的业务对象不含 tags，前端按 tags 过滤会直接筛成空表。
             后端 catalog 接口已支持 tagId 参数，若要恢复该筛选，应改为服务端过滤（配合服务端分页）。 -->
        <a-col>
          <span class="filter-label">更新时间：</span>
          <NativeDateRangePicker
            v-model="filters.dateRange"
            :placeholder="['开始时间', '结束时间']"
            style="width: 280px;"
            @change="onFilterChange"
          />
        </a-col>
        <a-col>
          <a-input
            v-model="filters.keyword"
            placeholder="搜索业务名称/编码"
            style="width: 180px;"
            allow-clear
            @pressEnter="onFilterChange"
          >
            <a-icon slot="prefix" type="search" />
          </a-input>
        </a-col>
        <a-col>
          <a-button size="small" @click="handleReset">重置</a-button>
        </a-col>
        <a-col flex="auto" style="text-align:right;">
          <span class="result-count">共 {{ filteredList.length }} 条记录</span>
        </a-col>
      </a-row>
    </a-card>

    <!-- 表格区 -->
    <a-card :bordered="false" size="small" class="table-card">
      <vxe-table
        ref="inventoryTable"
        :data="pagedList"
        size="small"
        width="100%"
        max-height="520"
        :row-config="{ isHover: true, keyField: 'id' }"
      >
        <vxe-column field="businessName" title="业务名称" min-width="180">
          <template #default="{ row }">
            <span>{{ row.businessName || '-' }}</span>
            <a-tag v-if="getDiffTag(row)" :color="getDiffTag(row).color" style="margin-left:6px">
              {{ getDiffTag(row).label }}
            </a-tag>
          </template>
        </vxe-column>
        <vxe-column field="businessCode" title="业务编码" width="140">
          <template #default="{ row }">{{ row.businessCode || '-' }}</template>
        </vxe-column>
        <vxe-column field="domainName" title="数据架构" width="120">
          <template #default="{ row }">{{ row.domainName || '-' }}</template>
        </vxe-column>
        <vxe-column field="assetLevel" title="资产等级" width="90" align="center">
          <template #default="{ row }">
            <a-tag :color="getLevelTagColor(row.assetLevel)">{{ getLevelLabel(row.assetLevel) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="ownerUserName" title="负责人" width="100">
          <template #default="{ row }">{{ row.ownerUserName || '-' }}</template>
        </vxe-column>
        <vxe-column field="qualityScore" title="质量评分" width="100" align="center">
          <template #default="{ row }">
            <a-progress
              :percent="Number(row.qualityScore || 0)"
              size="small"
              :stroke-color="getLevelColor(row.assetLevel)"
              :format="() => (row.qualityScore || 0) + '分'"
            />
          </template>
        </vxe-column>
        <vxe-column field="visitCount" title="访问量" width="90" align="right">
          <template #default="{ row }">{{ row.visitCount || 0 }}</template>
        </vxe-column>
        <vxe-column field="status" title="状态" width="80" align="center">
          <template #default="{ row }">
            <a-tag :color="row.status === 'ACTIVE' ? 'green' : 'red'">
              {{ getStatusLabel(row.status) }}
            </a-tag>
          </template>
        </vxe-column>
        <vxe-column field="updateTime" title="更新时间" width="160">
          <template #default="{ row }">{{ formatDate(row.updateTime) }}</template>
        </vxe-column>
        <vxe-column title="操作" width="220" fixed="right" align="center">
          <template #default="{ row }">
            <a-button size="small" type="link" @click="showDetail(row)">
              <a-icon type="eye" />详情
            </a-button>
            <a-button size="small" type="link" @click="editAsset(row)">
              <a-icon type="edit" />编辑
            </a-button>
          </template>
        </vxe-column>
      </vxe-table>

      <!-- 分页器 -->
      <a-pagination
        :current="pageNum"
        :page-size="pageSize"
        :total="filteredList.length"
        :page-size-options="['10', '20', '50', '100']"
        :show-size-changer="true"
        :show-quick-jumper="true"
        :show-total="(total, range) => `共 ${total} 条`"
        @change="onPageChange"
        @showSizeChange="onSizeChange"
        style="margin-top: 16px; text-align: right;"
      />
    </a-card>

    <!-- 资产详情弹窗 -->
    <a-modal
      :visible="detailVisible"
      title="资产详情"
      :footer="null"
      width="640px"
      @cancel="detailVisible = false"
    >
      <a-spin :spinning="detailLoading">
      <a-descriptions v-if="currentDetail" :column="2" size="small" bordered>
        <a-descriptions-item label="业务名称">{{ currentDetail.businessName }}</a-descriptions-item>
        <a-descriptions-item label="业务编码">{{ currentDetail.businessCode }}</a-descriptions-item>
        <a-descriptions-item label="数据架构">{{ currentDetail.domainName || '-' }}</a-descriptions-item>
        <a-descriptions-item label="资产等级">
          <a-tag :color="getLevelTagColor(currentDetail.assetLevel)">
            {{ getLevelLabel(currentDetail.assetLevel) }}
          </a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="负责人">{{ currentDetail.ownerUserName || '-' }}</a-descriptions-item>
        <a-descriptions-item label="归属部门">{{ currentDetail.ownerDeptName || '-' }}</a-descriptions-item>
        <a-descriptions-item label="质量评分">{{ currentDetail.qualityScore || '-' }}</a-descriptions-item>
        <a-descriptions-item label="信任评分">{{ currentDetail.trustScore || '-' }}</a-descriptions-item>
        <a-descriptions-item label="访问量">{{ currentDetail.visitCount || 0 }}</a-descriptions-item>
        <a-descriptions-item label="状态">
          <a-tag :color="currentDetail.status === 'ACTIVE' ? 'green' : 'red'">
            {{ getStatusLabel(currentDetail.status) }}
          </a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="认领状态">
          {{ currentDetail.ownershipStatus === 'CONFIRMED' ? '已认领' : '待认领' }}
        </a-descriptions-item>
        <a-descriptions-item label="更新时间">{{ formatDate(currentDetail.updateTime) }}</a-descriptions-item>
        <a-descriptions-item label="标签" :span="2">
          <template v-if="currentDetail.tags && currentDetail.tags.length">
            <a-tag
              v-for="tag in currentDetail.tags"
              :key="tag.id"
              :color="tag.tagColor || 'blue'"
            >{{ tag.tagName }}</a-tag>
          </template>
          <span v-else style="color:#bfbfbf">暂无标签</span>
        </a-descriptions-item>
      </a-descriptions>
      </a-spin>
    </a-modal>

    <!-- 盘点结果差异弹窗 -->
    <a-modal
      :visible="diffModalVisible"
      title="盘点结果报告"
      width="640px"
      :footer="null"
      @cancel="diffModalVisible = false"
    >
      <template v-if="diffResult">
        <!-- 摘要 -->
        <a-row :gutter="16" style="margin-bottom:16px">
          <a-col :span="8">
            <a-statistic title="扫描总数" :value="diffResult.totalCount" suffix="项">
              <template #prefix><a-icon type="scan" /></template>
            </a-statistic>
          </a-col>
          <a-col :span="8">
            <a-statistic title="新增资产" :value="diffResult.newItems.length" suffix="项"
              :value-style="{ color: diffResult.newItems.length ? '#52c41a' : '#bfbfbf' }">
              <template #prefix><a-icon type="plus-circle" /></template>
            </a-statistic>
          </a-col>
          <a-col :span="8">
            <a-statistic title="发生变更" :value="diffResult.changedItems.length" suffix="项"
              :value-style="{ color: diffResult.changedItems.length ? '#fa8c16' : '#bfbfbf' }">
              <template #prefix><a-icon type="exclamation-circle" /></template>
            </a-statistic>
          </a-col>
        </a-row>

        <a-alert
          v-if="!diffResult.previousSnapshot"
          message="首次盘点"
          description="已建立资产基线快照。下次盘点将自动对比本次快照，发现新增、变更和删除的资产。"
          type="info"
          show-icon
          style="margin-bottom:16px"
        />

        <template v-else>
          <!-- 新增资产列表 -->
          <div v-if="diffResult.newItems.length" style="margin-bottom:16px">
            <a-divider orientation="left" style="font-size:13px;color:#52c41a">
              <a-icon type="plus-circle" /> 新增资产（{{ diffResult.newItems.length }} 项）
            </a-divider>
            <a-tag v-for="item in diffResult.newItems" :key="item.id" color="green" style="margin-bottom:4px">
              {{ item.businessName }}
            </a-tag>
          </div>

          <!-- 变更资产列表 -->
          <div v-if="diffResult.changedItems.length" style="margin-bottom:16px">
            <a-divider orientation="left" style="font-size:13px;color:#fa8c16">
              <a-icon type="exclamation-circle" /> 发生变更（{{ diffResult.changedItems.length }} 项）
            </a-divider>
            <div v-for="item in diffResult.changeDetails" :key="item.businessName" style="margin-bottom:8px">
              <p style="margin:0;font-weight:bold">{{ item.businessName }}</p>
              <p style="margin:2px 0;color:#8c8c8c;font-size:12px">
                变更维度：{{ item.changes.join('、') }}
              </p>
            </div>
          </div>

          <!-- 无变化 -->
          <a-alert
            v-if="!diffResult.newItems.length && !diffResult.changedItems.length"
            message="无变化"
            description="本次盘点未发现资产新增、变更或删除，所有资产状态与上次盘点一致。"
            type="success"
            show-icon
            style="margin-bottom:16px"
          />
        </template>

        <div style="text-align:right;padding-top:16px;border-top:1px solid #f0f0f0">
          <span style="color:#8c8c8c;font-size:12px;margin-right:16px">
            盘点时间：{{ formatDate(diffResult.timestamp) }}
          </span>
          <a-button size="small" type="primary" @click="goToGovernance">
            前往资产治理
          </a-button>
        </div>
      </template>
    </a-modal>
  </div>
</template>

<script>
import { formatDate as formatDateUtil } from '../utils/format'
import { post } from '../utils/request'
import businessObjectService from '../data/businessObjectService'
import NativeDateRangePicker from '../components/NativeDateRangePicker.vue'

const SNAPSHOT_KEY = 'asset_inventory_snapshot'

export default {
  name: 'AssetInventoryView',
  components: { NativeDateRangePicker },
  data() {
    return {
      loading: true,
      inventoryRunning: false,
      // 全量资产列表（从mock加载）
      inventoryList: [],
      // 统计概览
      stats: {},
      // 标签字典 {BUSINESS:[], TECHNICAL:[], SECURITY:[]}
      tagDict: {},
      // 业务域列表（从 inventoryList 派生）
      domainList: [],
      // 筛选条件
      filters: {
        businessDomainId: undefined,
        assetLevel: undefined,
        tagId: undefined,
        keyword: '',
        dateRange: []
      },
      // 分页参数
      pageNum: 1,
      pageSize: 10,
      // 详情弹窗
      detailVisible: false,
      detailLoading: false,
      currentDetail: null,
      // 盘点快照与差异
      lastInventoryTime: null,
      inventoryDiff: {},          // { [id]: 'new' | 'changed' }
      diffResult: null,
      diffModalVisible: false
    }
  },
  computed: {
    filteredList() {
      let list = [...this.inventoryList]
      if (this.filters.businessDomainId !== undefined) {
        list = list.filter(l => l.businessDomainId === this.filters.businessDomainId)
      }
      if (this.filters.assetLevel) {
        list = list.filter(l => l.assetLevel === this.filters.assetLevel)
      }
      if (this.filters.tagId !== undefined) {
        list = list.filter(l => (l.tags || []).some(t => t.tagId === this.filters.tagId))
      }
      if (this.filters.keyword) {
        const kw = this.filters.keyword.toLowerCase()
        list = list.filter(l => {
          return (l.businessName || '').toLowerCase().includes(kw)
            || (l.businessCode || '').toLowerCase().includes(kw)
        })
      }
      if (this.filters.dateRange && this.filters.dateRange.length === 2) {
        const start = this.formatDate(this.filters.dateRange[0], 'YYYY-MM-DD HH:mm:ss')
        const end = this.formatDate(this.filters.dateRange[1], 'YYYY-MM-DD HH:mm:ss')
        list = list.filter(l => {
          const t = this.formatDate(l.updateTime, 'YYYY-MM-DD HH:mm:ss')
          return t >= start && t <= end
        })
      }
      return list
    },
    pagedList() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredList.slice(startIdx, startIdx + this.pageSize)
    }
  },
  mounted() {
    this.loadInventory()
    this.loadStats()
    // 加载上次盘点时间
    const prev = this.loadLastSnapshot()
    if (prev) {
      this.lastInventoryTime = prev.timestamp
    }
  },
  methods: {
    /**
     * 资产清单：GET /business-object/catalog（一次取全，前端筛选 + 分页）
     * 字段归一：status 统一转大写（库中可能为 draft/published）。
     */
    async loadInventory() {
      this.loading = true
      try {
        const rows = await businessObjectService.getCatalog()
        this.inventoryList = (rows || []).map(r => ({
          ...r,
          assetLevel: (r.assetLevel || '').toUpperCase(),
          status: (r.status || '').toUpperCase(),
          updateTime: r.updateTime || r.lastUpdatedTime || ''
        }))
        this.domainList = this.buildDomainList()
      } catch (e) {
        this.inventoryList = []
        this.domainList = []
        this.$message.error('资产清单加载失败，请稍后重试')
      } finally {
        this.loading = false
      }
    },
    /**
     * 统计卡片：GET /business-object/stats（真实计数，替代原 mock 统计）
     */
    async loadStats() {
      try {
        this.stats = await businessObjectService.getStats()
      } catch (e) {
        this.stats = {}
      }
    },
    /**
     * 真实盘点：POST /asset-inventory/run 生成盘点快照，随后刷新清单与统计
     */
    async runInventoryReal() {
      this.inventoryRunning = true
      try {
        await post('/asset-inventory/run')
        await this.loadInventory()
        await this.loadStats()
        const prev = this.loadLastSnapshot()
        if (prev) this.lastInventoryTime = prev.timestamp
        this.$message.success('盘点完成')
      } catch (e) {
        this.$message.error('盘点执行失败，请稍后重试')
      } finally {
        this.inventoryRunning = false
      }
    },
    buildDomainList() {
      const map = {}
      this.inventoryList.forEach(item => {
        if (item.businessDomainId !== undefined && !map[item.businessDomainId]) {
          map[item.businessDomainId] = {
            id: item.businessDomainId,
            name: item.domainName || ('域' + item.businessDomainId)
          }
        }
      })
      return Object.values(map).sort((a, b) => a.id - b.id)
    },
    onFilterChange() {
      this.pageNum = 1
    },
    handleReset() {
      this.filters = {
        businessDomainId: undefined,
        assetLevel: undefined,
        tagId: undefined,
        keyword: '',
        dateRange: []
      }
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
    getLevelColor(level) {
      const map = { CORE: '#EF4444', IMPORTANT: '#F59E0B', NORMAL: '#2F54EB' }
      return map[level] || '#2F54EB'
    },
    getLevelLabel(level) {
      const map = { CORE: '核心', IMPORTANT: '重要', NORMAL: '一般' }
      return map[level] || level || '未知'
    },
    getLevelTagColor(level) {
      const map = { CORE: 'red', IMPORTANT: 'orange', NORMAL: 'geekblue' }
      return map[level] || 'default'
    },
    getStatusLabel(status) {
      const map = { ACTIVE: '启用', DEPRECATED: '已废弃', DRAFT: '草稿', INACTIVE: '停用' }
      return map[status] || status || '未知'
    },

    // ======================== 一键盘点核心逻辑 ========================

    /**
     * 从当前 inventoryList 生成资产快照
     * 模拟从元数据模块、质量模块、标签模块、权属模块多源聚合扫描
     */
    generateSnapshot() {
      const items = {}
      this.inventoryList.forEach(item => {
        items[item.id] = {
          businessName: item.businessName || '',
          businessCode: item.businessCode || '',
          assetLevel: item.assetLevel,
          qualityScore: item.qualityScore || 0,
          ownershipStatus: item.ownershipStatus,
          status: item.status,
          tagCount: (item.tags || []).length,
          updateTime: item.updateTime || ''
        }
      })
      return { timestamp: new Date().toISOString(), items }
    },

    /**
     * 从 localStorage 加载上次盘点快照
     */
    loadLastSnapshot() {
      try {
        const raw = localStorage.getItem(SNAPSHOT_KEY)
        return raw ? JSON.parse(raw) : null
      } catch (e) {
        return null
      }
    },

    /**
     * 保存快照到 localStorage
     */
    saveSnapshot(snapshot) {
      try {
        localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(snapshot))
      } catch (e) { /* 忽略存储配额异常 */ }
    },

    /**
     * 对比当前快照与历史快照，返回差异报告
     */
    compareSnapshots(current, previous) {
      const newItems = []
      const changedItems = []
      const removedItems = []
      const changeDetails = []

      const currentIds = new Set(Object.keys(current.items))
      const previousIds = new Set(Object.keys(previous.items))

      // 新增：当前有、上次没有
      for (const id of currentIds) {
        if (!previousIds.has(id)) {
          newItems.push(current.items[id])
        }
      }

      // 变更：两边都有，但关键字段不同
      const compareFields = ['assetLevel', 'qualityScore', 'ownershipStatus', 'status', 'tagCount']
      const fieldLabels = {
        assetLevel: '资产等级',
        qualityScore: '质量评分',
        ownershipStatus: '权属状态',
        status: '启用状态',
        tagCount: '标签覆盖'
      }
      for (const id of currentIds) {
        if (previousIds.has(id)) {
          const prev = previous.items[id]
          const curr = current.items[id]
          const changes = []
          compareFields.forEach(f => {
            if (prev[f] !== curr[f]) changes.push(fieldLabels[f])
          })
          if (changes.length > 0) {
            changedItems.push(curr)
            changeDetails.push({
              businessName: curr.businessName,
              changes
            })
          }
        }
      }

      // 删除：上次有、当前没有
      for (const id of previousIds) {
        if (!currentIds.has(id)) {
          removedItems.push(previous.items[id])
        }
      }

      return { newItems, changedItems, removedItems, changeDetails }
    },

    /**
     * 获取表格行差异标记（新增/变更 标签）
     */
    getDiffTag(row) {
      const tag = this.inventoryDiff[row.id]
      if (tag === 'new') return { label: '新增', color: 'green' }
      if (tag === 'changed') return { label: '变更', color: 'orange' }
      return null
    },

    /**
     * 一键盘点
     * 流程：多数据源扫描 → 重建快照 → 对比历史快照 → 标记差异 → 弹出报告
     */
    runInventory() {
      // 统一走真实盘点接口（生成快照并刷新清单/统计）
      this.runInventoryReal()
    },

    /**
     * 重新加载资产列表（供演示流程使用）
     * 基于当前真实列表副本，不再依赖 mock 数据源
     */
    reloadFromSources() {
      return (this.inventoryList || []).map(item => ({ ...item }))
    },

    /**
     * 跳转到资产治理页（分级打标 + 权属登记）
     */
    goToGovernance() {
      this.diffModalVisible = false
      this.$emit('navigate', { path: 'asset-governance' })
    },

    // ======================== 详情与编辑 ========================

    /**
     * 打开资产详情弹窗（P0-2）：先展示列表行摘要，再异步拉详情合并；
     * 失败时保留摘要并提示，不白屏。
     * @param {Object} record - 列表行
     */
    async showDetail(record) {
      this.currentDetail = { ...record }
      this.detailVisible = true
      if (!record || record.id == null) return
      this.detailLoading = true
      try {
        const detail = await businessObjectService.getDetail(record.id)
        if (detail) this.currentDetail = { ...record, ...detail }
      } catch (e) {
        this.$message.error('资产详情加载失败，请稍后重试')
      } finally {
        this.detailLoading = false
      }
    },
    /**
     * 编辑资产：盘点页不承载编辑能力，跳转到资产治理页维护（原实现在生产模式下点击无任何反应）
     */
    editAsset(record) {
      this.diffModalVisible = false
      this.$emit('navigate', { path: 'asset-governance' })
    },
    /** 通用日期格式化（统一实现见 utils/format.js） */
    formatDate(val, pattern) {
      return formatDateUtil(val, pattern)
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.asset-inventory-view {
  padding: @space-lg;
  background: @bg-color-page;
  min-height: 100%;
}

/* 统计卡片行 */
.stats-row {
  display: flex;
  gap: @space-md;
  margin-bottom: @space-lg;
  flex-wrap: wrap;
}

.filter-card {
  margin-bottom: @space-md;
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

.filter-label {
  color: @text-color-secondary;
  font-size: @font-size-body;
  margin-right: @space-xs;
}

.result-count {
  color: @text-color-muted;
  font-size: @font-size-body;
  font-weight: @font-weight-semibold;
}

.last-inventory-time {
  font-size: 12px;
  color: @text-color-muted;
  margin-right: @space-md;
}

/* 表格区 */
.table-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

/* vxe-table 表头穿透样式 */
.asset-inventory-view ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.asset-inventory-view ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}

.asset-inventory-view ::v-deep .vxe-table .vxe-header--column .vxe-cell {
  font-weight: @font-weight-semibold;
}
</style>
