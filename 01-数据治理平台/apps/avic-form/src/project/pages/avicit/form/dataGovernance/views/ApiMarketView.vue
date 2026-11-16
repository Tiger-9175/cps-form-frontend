<template>
<div class="api-market-container">
  <h2>API 市场</h2>
  <p class="subtitle">浏览已发布的数据 API，一键申请 Key 即可调用</p>

  <!-- 搜索栏 -->
  <div class="search-bar">
    <a-input-search
    v-model="keyword"
    placeholder="搜索 API 名称或路径..."
    enter-button="搜索"
    size="large"
    @search="handleSearch"
    />
  </div>

  <!-- 统计信息 -->
  <div class="result-info" v-if="total > 0">
    共找到 <strong>{{ total }}</strong> 个 API
  </div>

  <!-- API 卡片网格 -->
  <a-spin :spinning="loading">
  <div class="api-card-grid" v-if="apis.length > 0">
    <div class="api-card" v-for="api in apis" :key="api.id" @click="viewDetail(api)">
      <div class="card-header">
        <a-tag :color="api.apiMode === 'GET' ? 'green' : 'blue'">{{ api.apiMode }}</a-tag>
      <span class="card-title">{{ api.apiName }}</span>
    </div>
    <div class="card-path">
      <code>{{ api.apiPath }}</code>
    </div>
    <div class="card-desc">{{ api.description || '暂无描述' }}</div>
    <div class="card-footer">
      <span class="call-count">
        <a-icon type="bar-chart" /> 调用 {{ api.totalCalls || 0 }} 次
      </span>
      <span class="card-arrow">&rarr;</span>
    </div>
  </div>
</div>

<a-empty v-else-if="!loading" description="暂无已发布的 API" />

  <!-- 分页 -->
  <div class="pagination-wrap" v-if="total > size">
    <a-pagination
      :current="page"
      :total="total"
      :page-size="size"
      :page-size-options="['10', '20', '50', '100']"
      :show-size-changer="true"
      :show-quick-jumper="true"
      :show-total="t => `共 ${t} 条`"
      @change="onPageChange"
      />
    </div>
  </a-spin>

  <!-- API 详情抽屉 -->
  <a-drawer
    :visible="detailVisible"
    :title="currentApi ? currentApi.apiName : 'API 详情'"
    width="720"
    @close="detailVisible = false"
    >
    <ApiDetailView v-if="detailVisible" :api="currentApi" />
    </a-drawer>
  </div>
</template>

<script>
import apiMarketService from '../data/apiMarketService'
import ApiDetailView from './ApiDetailView.vue'

export default {
  name: 'ApiMarketView',
  components: { ApiDetailView },
  data() {
    return {
      keyword: '',
      page: 1,
      size: 12,
      total: 0,
      loading: false,
      apis: [],
      detailVisible: false,
      currentApi: null,
      // Mock 模式下全量已发布 API（前端筛选/分页）
      mockAllApis: []
    }
  },
  mounted() {
    this.fetchApis()
  },
  methods: {
    async fetchApis() {
      this.loading = true
      try {
        const res = await apiMarketService.listPublished({
          keyword: this.keyword,
          pageNum: this.page,
          pageSize: this.size
        })
        this.apis = (res.data && Array.isArray(res.data) ? res.data : (res.list || []))
        this.total = res.total || 0
      } finally {
        this.loading = false
      }
    },
    handleSearch() {
      this.page = 1
      this.fetchApis()
    },
    onPageChange(p) {
      this.page = p
      this.fetchApis()
    },
    viewDetail(api) {
      this.currentApi = api
      this.detailVisible = true
    }
  }
}
</script>

<style lang="less">
@import '../styles/variables.less';

.api-market-container {
  padding: 24px;
  max-width: 1200px;
  margin: 0 auto;
}
.subtitle {
  color: @text-color-muted;
  margin: 16px 0 0 0;
}
.search-bar {
  max-width: 520px;
  margin-bottom: 16px;
}
.result-info {
  color: @text-color-secondary;
  margin-bottom: 16px;
}
.api-card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
  margin-bottom: 24px;
}
.api-card {
  border: 1px solid @border-color;
  border-radius: @card-radius;
  padding: 20px;
  cursor: pointer;
  transition: all @animation-duration @animation-ease;
  background: @bg-color;
}
.api-card:hover {
  border-color: @brand-primary;
  box-shadow: 0 4px 12px rgba(37, 99, 235, 0.15);
  transform: translateY(-2px);
}
.card-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}
.card-title {
  font-size: 16px;
  font-weight: 600;
  color: @text-color;
}
.card-path code {
  display: inline-block;
  background: @bg-color-light;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 13px;
  color: @text-color-secondary;
  margin-bottom: 10px;
  word-break: break-all;
}
.card-desc {
  color: @text-color-muted;
  font-size: 13px;
  line-height: 1.5;
  margin-bottom: 12px;
  min-height: 38px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: @text-color-muted;
  font-size: 12px;
}
.card-arrow {
  font-size: 18px;
  opacity: 0;
  transition: opacity @animation-duration @animation-ease;
}
.api-card:hover .card-arrow {
  opacity: 1;
}
.pagination-wrap {
  text-align: center;
  margin-top: 24px;
}
</style>
