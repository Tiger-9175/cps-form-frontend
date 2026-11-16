<!--
  资产搜索页面（V5.1 重构：业务对象全文搜索）
  功能：
    1. 全文搜索框（搜索业务名称/编码/业务定义/适用场景/标签/负责人）
    2. 搜索结果列表（展示匹配的业务对象，含匹配度高亮）
    3. 高级筛选（数据架构/资产等级/状态）
    4. 点击结果跳转到资产目录详情
  定位：业务端资产发现入口，基于业务语义搜索而非物理表名
  样式规范：航枢设计令牌（@brand-primary / @bg-color-page / @card-radius / @shadow-1）
-->
<template>
  <div class="asset-search-view">
    <!-- 页面标题栏 --><a-alert
      type="info"
      show-icon
      message="资产搜索功能已整合到「资产目录」页面，可在目录页顶部使用搜索框。此页面后续将废弃。"
      style="margin-bottom: 16px"
    />

    <!-- 搜索区 -->
    <div class="search-hero">
      <a-input-search
        v-model="keyword"
        placeholder="搜索业务名称、编码、业务定义、标签、负责人..."
        size="large"
        enter-button="搜索"
        style="max-width: 720px; width: 100%;"
        @search="onSearch"
      />
      <div class="search-suggestions">
        <span class="suggestion-label">热门搜索：</span>
        <a-tag
          v-for="s in hotKeywords"
          :key="s"
          class="suggestion-tag"
          @click="searchBySuggestion(s)"
        >{{ s }}</a-tag>
      </div>
      <a-collapse :bordered="false" style="max-width: 720px; margin-top: 12px; background: transparent;">
        <a-collapse-panel key="adv" header="高级筛选">
          <a-row :gutter="12" type="flex" align="middle">
            <a-col>
              <span class="filter-label">数据架构：</span>
              <a-select
                v-model="filters.businessDomainId"
                placeholder="全部"
                style="width: 150px;"
                allowClear
                @change="onSearch"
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
                style="width: 110px;"
                allowClear
                @change="onSearch"
              >
                <a-select-option value="CORE">核心</a-select-option>
                <a-select-option value="IMPORTANT">重要</a-select-option>
                <a-select-option value="NORMAL">一般</a-select-option>
              </a-select>
            </a-col>
            <a-col>
              <span class="filter-label">状态：</span>
              <a-select
                v-model="filters.status"
                placeholder="全部"
                style="width: 100px;"
                allowClear
                @change="onSearch"
              >
                <a-select-option value="ACTIVE">活跃</a-select-option>
                <a-select-option value="INACTIVE">停用</a-select-option>
              </a-select>
            </a-col>
          </a-row>
        </a-collapse-panel>
      </a-collapse>
    </div>

    <!-- 搜索结果 -->
    <a-card v-if="searched" :bordered="false" class="result-card">
      <div slot="title">
        <span>搜索结果（{{ filteredResults.length }} 条）</span>
        <span v-if="keyword" class="search-keyword">关键词："{{ keyword }}"</span>
      </div>
      <a-spin :spinning="loading">
        <a-list
          :data-source="pagedResults"
          :pagination="false"
          item-layout="vertical"
        >
          <a-list-item slot="renderItem" slot-scope="item">
            <a-list-item-meta>
              <span slot="title">
                <a @click="goToCatalog(item)">{{ item.businessName }}</a>
                <a-tag :color="getLevelTagColor(item.assetLevel)" style="margin-left: 8px;">{{ getLevelLabel(item.assetLevel) }}</a-tag>
                <a-tag :color="item.status === 'ACTIVE' ? 'green' : 'red'">{{ item.status === 'ACTIVE' ? '活跃' : '停用' }}</a-tag>
              </span>
              <span slot="description">
                <a-space>
                  <a-tag color="blue">{{ item.domainName || '未分类' }}</a-tag>
                  <span class="meta-text">编码：{{ item.businessCode || '-' }}</span>
                  <span class="meta-text">负责人：{{ item.ownerUserName || '-' }}</span>
                </a-space>
              </span>
            </a-list-item-meta>
            <div class="match-info">
              <div class="definition-text" v-html="highlightText(item.businessDefinition, keyword)"></div>
              <div class="meta-row">
                <a-icon type="eye" />
                <span class="meta-text">访问量 {{ item.visitCount || 0 }}</span>
                <a-icon type="tag" style="margin-left: 16px;" />
                <a-tag v-for="t in (item.tags || []).slice(0, 3)" :key="t.id || t.tagName" size="small" color="geekblue">{{ t.tagName || t }}</a-tag>
                <span v-if="item.tags && item.tags.length > 3" class="meta-text">+{{ item.tags.length - 3 }}</span>
              </div>
              <!-- 服务端检索按访问量排序，不再展示前端臆测的“匹配度”评分 -->
            </div>
          </a-list-item>
        </a-list>

        <!-- 分页器 -->
        <a-pagination
          :current="pageNum"
          :page-size="pageSize"
          :total="total"
          :page-size-options="['10', '20', '50']"
          :show-size-changer="true"
          :show-quick-jumper="true"
          :show-total="(total, range) => `共 ${total} 条`"
          @change="onPageChange"
          @showSizeChange="onSizeChange"
          style="margin-top: 16px; text-align: right;"
        />
      </a-spin>
    </a-card>

    <!-- 空状态 -->
    <a-empty
      v-if="searched && filteredResults.length === 0 && !loading"
      description="未找到匹配的业务对象"
      style="margin-top: 80px;"
    >
      <template #image>
        <a-icon type="search" style="font-size: 48px; color: #bfbfbf;" />
      </template>
    </a-empty>
  </div>
</template>

<script>
import businessObjectService from '../data/businessObjectService'
import businessDomainService from '../data/businessDomainService'

export default {
  name: 'AssetSearchView',
  components: {},
  data() {
    return {
      keyword: '',
      searched: false,
      loading: false,
      // 服务端搜索结果（GET /business-object/search，分页在服务端）
      searchResults: [],
      total: 0,
      domainList: [],
      hotKeywords: ['航班', '发动机', '维修', '机组', '航线', '燃油'],
      filters: {
        businessDomainId: undefined,
        assetLevel: undefined,
        status: undefined
      },
      pageNum: 1,
      pageSize: 10
    }
  },
  computed: {
    // 过滤与分页均由服务端完成，此处直接返回结果集
    filteredResults() {
      return this.searchResults
    },
    pagedResults() {
      return this.searchResults
    }
  },
  mounted() {
    this.loadDomainList()
    // 接收外部传入的关键词（从资产目录跳转来）
    const preset = this.$attrs.pageParams && this.$attrs.pageParams.keyword
    if (preset) this.keyword = preset
    this.onSearch()
  },
  methods: {
    /**
     * 业务域下拉：与「数据架构管理」同一接口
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
     * 搜索（筛选变化或点击搜索）：重置到第一页后请求服务端
     */
    onSearch() {
      this.searched = true
      this.pageNum = 1
      this.doSearch()
    },
    /**
     * 服务端统一检索：GET /business-object/search
     * 多字段匹配（名称/编码/定义/场景/标签名/关联表名）在数据库完成，避免“一次取 500 条再前端过滤”。
     */
    async doSearch() {
      this.loading = true
      try {
        const page = await businessObjectService.searchAssets({
          keyword: (this.keyword || '').trim(),
          domainId: this.filters.businessDomainId,
          assetLevel: this.filters.assetLevel,
          status: this.filters.status,
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        this.searchResults = (page.data || []).map(item => ({
          ...item,
          assetLevel: (item.assetLevel || '').toUpperCase(),
          status: (item.status || '').toUpperCase()
        }))
        this.total = page.total || 0
      } catch (e) {
        this.searchResults = []
        this.total = 0
        this.$message.error('资产搜索失败，请稍后重试')
      } finally {
        this.loading = false
      }
    },
    searchBySuggestion(s) {
      this.keyword = s
      this.onSearch()
    },
    onPageChange(page) {
      this.pageNum = page
      this.doSearch()
    },
    onSizeChange(current, size) {
      this.pageNum = 1
      this.pageSize = size
      this.doSearch()
    },
    goToCatalog(item) {
      this.$emit('navigate', { path: 'asset-overview', params: { activeTab: 'catalog' } })
    },
    highlightText(text, kw) {
      if (!text || !kw) return text || '-'
      const reg = new RegExp('(' + kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi')
      return (text || '').replace(reg, '<span style="color:#2563EB;font-weight:600;background:#DBEAFE;padding:0 2px;border-radius:2px;">$1</span>')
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

.asset-search-view {
  padding: 0;
}

.search-hero {
  background: linear-gradient(135deg, #EFF6FF 0%, #DBEAFE 100%);
  border-radius: @card-radius;
  padding: 32px 24px;
  text-align: center;
  margin-bottom: @space-lg;
  box-shadow: @shadow-1;
}
.search-suggestions {
  margin-top: 12px;
  max-width: 720px;
  margin-left: auto;
  margin-right: auto;
}
.suggestion-label {
  font-size: 13px;
  color: @text-color-secondary;
}
.suggestion-tag {
  cursor: pointer;
  margin-right: 4px;
}
.suggestion-tag:hover {
  opacity: 0.85;
}
.filter-label {
  font-size: 13px;
  color: @text-color-secondary;
  white-space: nowrap;
}
.result-card {
  border-radius: @card-radius;
  box-shadow: @shadow-1;
}
.search-keyword {
  margin-left: 12px;
  font-size: 13px;
  color: @text-color-secondary;
}
.match-info {
  margin-top: 8px;
  padding-top: 8px;
  border-top: 1px solid @border-color-split;
}
.definition-text {
  color: @text-color-secondary;
  font-size: 13px;
  margin-bottom: 8px;
  line-height: 1.6;
}
.meta-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}
.meta-text {
  font-size: 12px;
  color: @text-color-secondary;
  margin: 0 4px;
}
.match-score {
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
