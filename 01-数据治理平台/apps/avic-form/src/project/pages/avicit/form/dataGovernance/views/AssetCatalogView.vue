<!--
  资产目录页面（V5.1 重构：业务对象发布目录）
  功能：
    1. 4个统计卡片（目录总数/已发布/核心资产/已认领）
    2. 多重筛选（数据架构/资产等级/发布状态/标签/关键词）
    3. 业务对象目录表格（面向业务端，只读浏览）
    4. 资产详情抽屉（业务定义/适用场景/关联表/关联API/标签）
  定位：业务端资产发现入口，不含审批/标签管理操作（审批移到审批中心，标签移到分级打标）
  样式规范：航枢设计令牌（@brand-primary / @bg-color-page / @card-radius / @shadow-1）
-->
<template>
  <div class="asset-catalog-view">
    <!-- 页面标题栏 --><!-- 统计卡片行 -->
    <div class="stats-row">
      <a-card :bordered="false" size="small" class="stat-card stat-card--blue">
        <a-statistic title="目录总数" :value="stats.totalCatalog || 0">
          <template #prefix><a-icon type="appstore" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--green">
        <a-statistic title="已发布" :value="stats.publishedCount || 0">
          <template #prefix><a-icon type="check-circle" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--red">
        <a-statistic title="核心资产" :value="stats.coreCount || 0">
          <template #prefix><a-icon type="fire" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" size="small" class="stat-card stat-card--purple">
        <a-statistic title="已认领" :value="stats.claimedCount || 0">
          <template #prefix><a-icon type="team" /></template>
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
        <a-col>
          <span class="filter-label">发布状态：</span>
          <a-select
            v-model="filters.publishStatus"
            placeholder="全部"
            style="width: 120px;"
            allowClear
            @change="onFilterChange"
          >
            <a-select-option value="PUBLISHED">已发布</a-select-option>
            <a-select-option value="UNPUBLISHED">未发布</a-select-option>
          </a-select>
        </a-col>
        <a-col>
          <a-input
            v-model="filters.keyword"
            placeholder="搜索业务名称/编码/定义"
            style="width: 200px;"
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
      <!-- 2026-11-06 移除「按数据类型 / 按系统来源 / 按热度」导航组：
           这三组维度在 DG_BUSINESS_OBJECT 中没有对应字段（原为演示数据占位），
           点击后只给 filters 赋值、filteredList 并不消费，属于“点了没反应”的假控件。 -->
    </a-card>

    <!-- 全文检索 -->
    <a-card :bordered="false" size="small" class="search-card">
      <a-row type="flex" align="middle" justify="end">
        <a-col>
          <a-input-search
            v-model="filters.fulltextKeyword"
            placeholder="全文检索：资产名称、描述、标签"
            style="width:360px"
            enter-button="搜索"
            allow-clear
            @search="onFilterChange"
          />
        </a-col>
      </a-row>
    </a-card>

    <!-- 表格区 -->
    <a-card :bordered="false" size="small" class="table-card">
      <vxe-table
        ref="catalogTable"
        :data="pagedList"
        size="small"
        width="100%"
        max-height="520"
        :row-config="{ isHover: true, keyField: 'id' }"
      >
        <vxe-column field="businessName" title="业务名称" min-width="180">
          <template #default="{ row }">
            <a @click="showDetail(row)">{{ row.businessName || '-' }}</a>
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
        <vxe-column field="publishStatus" title="发布状态" width="90" align="center">
          <template #default="{ row }">
            <a-badge :status="row.publishStatus === 'PUBLISHED' ? 'success' : 'default'" :text="row.publishStatus === 'PUBLISHED' ? '已发布' : '未发布'" />
          </template>
        </vxe-column>
        <vxe-column field="tags" title="标签" min-width="160">
          <template #default="{ row }">
            <template v-if="row.tags && row.tags.length">
              <a-tag v-for="tag in row.tags.slice(0, 3)" :key="tag.id" :color="tag.tagColor || 'blue'">{{ tag.tagName }}</a-tag>
              <a-tooltip v-if="row.tags.length > 3">
                <a-tag color="blue">+{{ row.tags.length - 3 }}</a-tag>
                <template #title>
                  <a-tag v-for="tag in row.tags" :key="tag.id" :color="tag.tagColor || 'blue'">{{ tag.tagName }}</a-tag>
                </template>
              </a-tooltip>
            </template>
            <span v-else style="color:#bfbfbf">暂无</span>
          </template>
        </vxe-column>
        <vxe-column field="visitCount" title="访问量" width="90" align="right">
          <template #default="{ row }">{{ row.visitCount || 0 }}</template>
        </vxe-column>
        <vxe-column title="操作" width="100" fixed="right" align="center">
          <template #default="{ row }">
            <a-button size="small" type="link" @click="showDetail(row)">
              <a-icon type="eye" />详情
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

    <!-- 资产详情抽屉 -->
    <a-drawer
      :title="currentDetail.businessName ? '资产详情 - ' + currentDetail.businessName : '资产详情'"
      :visible="drawerVisible"
      width="640"
      @close="drawerVisible = false"
    >
      <a-spin :spinning="detailLoading">
      <template v-if="currentDetail.id">
        <a-descriptions :column="2" bordered size="small">
          <a-descriptions-item label="业务名称">{{ currentDetail.businessName }}</a-descriptions-item>
          <a-descriptions-item label="业务编码">{{ currentDetail.businessCode }}</a-descriptions-item>
          <a-descriptions-item label="数据架构">{{ currentDetail.domainName || '-' }}</a-descriptions-item>
          <a-descriptions-item label="资产等级">
            <a-tag :color="getLevelTagColor(currentDetail.assetLevel)">{{ getLevelLabel(currentDetail.assetLevel) }}</a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="负责人">{{ currentDetail.ownerUserName || '-' }}</a-descriptions-item>
          <a-descriptions-item label="归属部门">{{ currentDetail.ownerDeptName || '-' }}</a-descriptions-item>
          <a-descriptions-item label="数据管家">{{ currentDetail.stewardUserName || '-' }}</a-descriptions-item>
          <a-descriptions-item label="发布状态">
            <a-badge :status="currentDetail.publishStatus === 'PUBLISHED' ? 'success' : 'default'" :text="currentDetail.publishStatus === 'PUBLISHED' ? '已发布' : '未发布'" />
          </a-descriptions-item>
          <a-descriptions-item label="质量评分">{{ currentDetail.qualityScore || '-' }}</a-descriptions-item>
          <a-descriptions-item label="信任评分">{{ currentDetail.trustScore || '-' }}</a-descriptions-item>
          <a-descriptions-item label="访问量">{{ currentDetail.visitCount || 0 }}</a-descriptions-item>
          <a-descriptions-item label="认领状态">
            <a-tag :color="currentDetail.ownershipStatus === 'CONFIRMED' ? 'green' : 'orange'">
              {{ currentDetail.ownershipStatus === 'CONFIRMED' ? '已认领' : '待认领' }}
            </a-tag>
          </a-descriptions-item>
          <a-descriptions-item label="业务定义" :span="2">{{ currentDetail.businessDefinition || '-' }}</a-descriptions-item>
          <a-descriptions-item label="适用场景" :span="2">{{ currentDetail.applicableScenarios || '-' }}</a-descriptions-item>
        </a-descriptions>

        <a-divider orientation="left">关联物理表（{{ currentDetail.tableCount || 0 }}）</a-divider>
        <template v-if="currentDetail.mappedTables && currentDetail.mappedTables.length">
          <a-table
            :data-source="currentDetail.mappedTables"
            :columns="tableColumns"
            :pagination="false"
            size="small"
            row-key="tableName"
          >
            <template #businessRole="role">
              <a-tag :color="role === 'MAIN' ? 'blue' : role === 'RELATED' ? 'green' : 'default'">
                {{ role === 'MAIN' ? '主表' : role === 'RELATED' ? '相关表' : '字典表' }}
              </a-tag>
            </template>
          </a-table>
        </template>
        <span v-else style="color:#bfbfbf">暂无关联物理表</span>

        <a-divider orientation="left">关联API（{{ currentDetail.apiCount || 0 }}）</a-divider>
        <template v-if="currentDetail.mappedApis && currentDetail.mappedApis.length">
          <a-table
            :data-source="currentDetail.mappedApis"
            :columns="apiColumns"
            :pagination="false"
            size="small"
            row-key="apiName"
          />
        </template>
        <span v-else style="color:#bfbfbf">暂无关联API</span>

        <a-divider orientation="left">标签信息</a-divider>
        <template v-if="currentDetail.tags && currentDetail.tags.length">
          <a-tag v-for="tag in currentDetail.tags" :key="tag.id" :color="tag.tagColor || 'blue'">{{ tag.tagName }}</a-tag>
        </template>
        <span v-else style="color:#bfbfbf">暂无标签</span>

        <!-- 资产 360（P1-3）：质量 / 安全 / 血缘 / 使用 四维摘要，按关联物理表聚合 -->
        <a-divider orientation="left">资产 360</a-divider>
        <a-descriptions v-if="current360" :column="2" size="small" bordered>
          <a-descriptions-item label="质量评分">{{ val360(current360.qualitySummary, 'overallScore') }}</a-descriptions-item>
          <a-descriptions-item label="未解决问题数">{{ val360(current360.qualitySummary, 'issueCount') }}</a-descriptions-item>
          <a-descriptions-item label="安全等级">{{ (current360.securitySummary && current360.securitySummary.securityLevel) || '-' }}</a-descriptions-item>
          <a-descriptions-item label="未解决风险数">{{ val360(current360.securitySummary, 'riskCount') }}</a-descriptions-item>
          <a-descriptions-item label="脱敏策略数">{{ val360(current360.securitySummary, 'maskPolicyCount') }}</a-descriptions-item>
          <a-descriptions-item label="上游 / 下游表数">
            {{ val360(current360.lineageSummary, 'upstreamCount') }} / {{ val360(current360.lineageSummary, 'downstreamCount') }}
          </a-descriptions-item>
          <a-descriptions-item label="表级关系数">{{ val360(current360.lineageSummary, 'tableRelationCount') }}</a-descriptions-item>
          <a-descriptions-item label="访问量">{{ val360(current360.usageStats, 'visitCount') }}</a-descriptions-item>
          <a-descriptions-item label="收藏数">{{ val360(current360.usageStats, 'favoriteCount') }}</a-descriptions-item>
        </a-descriptions>
        <span v-else style="color:#bfbfbf">暂无 360 数据</span>
      </template>
      </a-spin>
    </a-drawer>
  </div>
</template>

<script>
import businessObjectService from '../data/businessObjectService'
import businessDomainService from '../data/businessDomainService'

export default {
  name: 'AssetCatalogView',
  components: {},
  data() {
    return {
      loading: true,
      catalogList: [],
      stats: {},
      domainList: [],
      filters: {
        businessDomainId: undefined,
        assetLevel: undefined,
        publishStatus: undefined,
        keyword: '',
        dataType: undefined,
        systemSource: undefined,
        heatLevel: undefined,
        fulltextKeyword: ''
      },
      pageNum: 1,
      pageSize: 10,
      drawerVisible: false,
      detailLoading: false,
      currentDetail: {},
      // 资产 360 四维摘要（P1-3）：质量/安全/血缘/使用
      current360: null,
      tableColumns: [
        { title: '表名', dataIndex: 'tableName', key: 'tableName', ellipsis: true },
        { title: '表空间', dataIndex: 'tablespaceName', key: 'tablespaceName', ellipsis: true },
        { title: '角色', dataIndex: 'businessRole', key: 'businessRole', width: 80, scopedSlots: { customRender: 'businessRole' } }
      ],
      apiColumns: [
        { title: 'API名称', dataIndex: 'apiName', key: 'apiName', ellipsis: true },
        { title: '路径', dataIndex: 'apiPath', key: 'apiPath', ellipsis: true }
      ]
    }
  },
  computed: {
    filteredList() {
      let list = [...this.catalogList]
      if (this.filters.businessDomainId !== undefined) {
        list = list.filter(l => l.businessDomainId === this.filters.businessDomainId)
      }
      if (this.filters.assetLevel) {
        list = list.filter(l => l.assetLevel === this.filters.assetLevel)
      }
      if (this.filters.publishStatus) {
        list = list.filter(l => l.publishStatus === this.filters.publishStatus)
      }
      if (this.filters.keyword) {
        const kw = this.filters.keyword.toLowerCase()
        list = list.filter(l => {
          return (l.businessName || '').toLowerCase().includes(kw)
            || (l.businessCode || '').toLowerCase().includes(kw)
            || (l.businessDefinition || '').toLowerCase().includes(kw)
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
    this.loadDomainList()
    this.loadCatalog()
    this.loadStats()
  },
  methods: {
    /**
     * 业务域下拉：与【配置与字典 → 数据架构管理】同一接口（GET /business-domain/list）
     */
    async loadDomainList() {
      try {
        const list = await businessDomainService.getList()
        this.domainList = (list || []).map(d => ({ id: d.id, name: d.name }))
      } catch (e) {
        this.domainList = []
      }
    },
    /**
     * 资产目录列表：GET /business-object/catalog（一次取全，前端做多维筛选与分页）
     * 字段归一：status → publishStatus（库中可能为小写 draft/published）。
     */
    async loadCatalog() {
      this.loading = true
      try {
        const rows = await businessObjectService.getCatalog()
        this.catalogList = (rows || []).map(r => ({
          ...r,
          assetLevel: (r.assetLevel || '').toUpperCase(),
          publishStatus: (r.status || '').toUpperCase()
        }))
      } catch (e) {
        this.catalogList = []
        this.$message.error('资产目录加载失败，请稍后重试')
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
    onFilterChange() {
      this.pageNum = 1
    },
    handleReset() {
      this.filters = {
        businessDomainId: undefined,
        assetLevel: undefined,
        publishStatus: undefined,
        keyword: '',
        dataType: undefined,
        systemSource: undefined,
        heatLevel: undefined,
        fulltextKeyword: ''
      }
      this.pageNum = 1
    },
    onPageChange(page) {
      this.pageNum = page
    },
    onSizeChange(current, size) {
      this.pageNum = 1
      this.pageSize = size
    },
    /**
     * 打开资产详情抽屉
     * P0-2：先渲染列表行摘要，再异步拉取详情（标签/关联表/关联API/权属）合并展示；
     * 详情接口失败时保留列表行并提示，不白屏。
     * @param {Object} row - 列表行
     */
    async showDetail(row) {
      this.currentDetail = { ...row }
      this.current360 = null
      this.drawerVisible = true
      if (!row || row.id == null) return
      this.detailLoading = true
      try {
        // 详情与 360 摘要并行拉取：任一失败不阻断另一块的展示
        const [detail, asset360] = await Promise.all([
          businessObjectService.getDetail(row.id).catch(() => null),
          businessObjectService.getAsset360(row.id).catch(() => null)
        ])
        if (detail) this.currentDetail = { ...row, ...detail }
        this.current360 = asset360
        if (!detail) this.$message.error('资产详情加载失败，请稍后重试')
      } finally {
        this.detailLoading = false
      }
    },
    /**
     * 360 摘要取值：后端统计失败时返回 null，此处显示 '-'（不能显示成 0，避免误读为“无问题”）
     */
    val360(obj, key) {
      if (!obj || obj[key] === null || obj[key] === undefined) return '-'
      return obj[key]
    },
    getLevelTagColor(level) {
      const map = { CORE: 'red', IMPORTANT: 'orange', NORMAL: 'geekblue' }
      return map[level] || 'default'
    },
    getLevelLabel(level) {
      const map = { CORE: '核心', IMPORTANT: '重要', NORMAL: '一般' }
      return map[level] || '未分级'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.asset-catalog-view {
  padding: 0;
}

.stats-row {
  display: flex;
  gap: @space-md;
  margin-bottom: @space-lg;
}
.filter-card {
  margin-bottom: @space-lg;
  border-radius: @card-radius;
  box-shadow: @shadow-1;
}
.search-card {
  margin-bottom: @space-lg;
  border-radius: @card-radius;
  box-shadow: @shadow-1;
}
.table-card {
  border-radius: @card-radius;
  box-shadow: @shadow-1;
}
.filter-label {
  font-size: 13px;
  color: @text-color-secondary;
  white-space: nowrap;
}
.result-count {
  font-size: 13px;
  color: @text-color-secondary;
}
</style>
