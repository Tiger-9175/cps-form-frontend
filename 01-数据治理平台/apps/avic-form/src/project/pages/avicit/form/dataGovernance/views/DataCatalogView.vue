<!--
  数据资产目录页面视图组件
  功能：提供业务用户的数据资产浏览和检索功能，支持数据架构筛选、搜索、订阅和收藏等操作
-->
<template>
<div class="data-catalog-view">
  <!-- 页面标题栏 --><!-- 搜索头部区域 -->
  <div class="search-header">
    <a-input-search
    v-model="searchKeyword"
    placeholder="搜索数据表、字段、业务术语..."
    size="large"
    allow-clear
    @search="handleSearch"
    class="main-search"
    >
    <a-icon slot="prefix" type="search" />
  </a-input-search>

  <!-- 资产统计概览栏 -->
  <div class="stats-bar" v-if="catalogStats.totalTables">
    <a-row :gutter="16">
      <a-col :span="4">
        <div class="stat-item" @click="viewTab='tables'">
          <div class="stat-value">{{ catalogStats.totalTables || 0 }}</div>
          <div class="stat-label">已编目表</div>
        </div>
      </a-col>
      <a-col :span="4">
        <div class="stat-item">
          <div class="stat-value" style="color:#ff4d4f">{{ catalogStats.sensitiveTables || 0 }}</div>
          <div class="stat-label">敏感表</div>
        </div>
      </a-col>
      <a-col :span="4">
        <div class="stat-item" @click="viewTab='favorites'">
          <div class="stat-value" style="color:#faad14">{{ catalogStats.favoritedTables || 0 }}</div>
          <div class="stat-label">被收藏表</div>
        </div>
      </a-col>
      <a-col :span="4">
        <div class="stat-item" @click="viewTab='popular'">
          <div class="stat-value" style="color:#52c41a">{{ catalogStats.activeTables7d || 0 }}</div>
          <div class="stat-label">7日活跃</div>
        </div>
      </a-col>
      <a-col :span="4">
        <div class="stat-item">
          <div class="stat-value">{{ catalogStats.totalFavorites || 0 }}</div>
          <div class="stat-label">总收藏数</div>
        </div>
      </a-col>
      <a-col :span="4">
        <div class="stat-item">
          <div class="stat-value">{{ catalogStats.totalAccess7d || 0 }}</div>
          <div class="stat-label">7日访问</div>
        </div>
      </a-col>
    </a-row>
  </div>
</div>

  <!-- 目录主体区域：左侧业务域树+右侧表列表 -->
  <div class="catalog-body">
    <!-- 左侧：业务域树面板 -->
    <div class="domain-tree-panel">
      <div class="panel-header">
        <span class="panel-title">数据架构</span>
      </div>
      <!-- 业务域树形组件 -->
      <a-tree
        :tree-data="domainTree"
        :default-expand-all="true"
        :selected-keys="selectedDomainKeys"
        @select="handleDomainSelect"
        class="domain-tree"
        />
      </div>

      <!-- 右侧：Tab切换面板（数据资产/业务指标） -->
      <div class="table-list-panel">
        <a-tabs v-model="viewTab" class="catalog-tabs" @change="handleTabChange">
          <!-- Tab1: 数据资产 -->
          <a-tab-pane key="tables" tab="数据资产">
            <!-- 列表头部：结果数量和排序选项 -->
            <div class="list-header">
              <span class="result-count">共 {{ total }} 张表</span>
              <div class="sort-options">
                <a-select v-model="gradeFilter" size="small" style="width: 120px;margin-right:8px" @change="loadTableList" placeholder="分级筛选" allow-clear>
                  <a-select-option value="PUBLIC">公开</a-select-option>
                <a-select-option value="INTERNAL">内部</a-select-option>
              <a-select-option value="SECRET">秘密</a-select-option>
            <a-select-option value="CONFIDENTIAL">机密</a-select-option>
          <a-select-option value="TOP_SECRET">绝密</a-select-option>
      </a-select>
      <a-select v-model="sortBy" size="small" style="width: 120px;" @change="loadTableList">
        <a-select-option value="updateTime">按更新时间</a-select-option>
      <a-select-option value="tableName">按表名称</a-select-option>
    <a-select-option value="dataVolume">按数据量</a-select-option>
</a-select>
</div>
</div>

<!-- 排序切换 -->
<a-radio-group v-model="sortMode" size="small" style="margin-bottom:12px;">
  <a-radio-button value="default">默认排序</a-radio-button>
<a-radio-button value="domain">按数据架构</a-radio-button>
</a-radio-group>

<!-- 表卡片列表 -->
<a-spin :spinning="loading" tip="加载中...">
<div class="table-card-list" v-loading="loading">
  <div
    class="table-card"
    v-for="table in sortedTables"
    :key="table.id"
    @click="handleTableClick(table)"
    >
    <!-- 卡片头部：表图标、表名、业务域标签 -->
    <div class="card-header">
      <div class="table-icon">
        <svg-icon icon-class="schema" class-name="icon-schema" />
        </div>
        <div class="table-names">
          <div class="table-cn-name">{{ table.businessName || table.tableName }}</div>
          <div class="table-en-name">{{ table.tableName }}</div>
        </div>
        <a-tag color="cyan" class="domain-tag">{{ table.domainName }}</a-tag>
    </div>
    <!-- 卡片主体：表信息 -->
    <div class="card-body">
      <div class="info-row">
        <div class="info-item">
          <span class="info-label">数据Owner：</span>
          <span class="info-value">{{ table.ownerUser || table.owner || '--' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">更新频率：</span>
          <span class="info-value">{{ table.updateFrequency || '--' }}</span>
        </div>
      </div>
      <div class="info-row">
        <div class="info-item">
          <span class="info-label">数据量级：</span>
          <span class="info-value">{{ table.dataVolume || '--' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">安全级别：</span>
          <a-tag :color="getSecurityLevelColor(table.securityLevel)" size="small">
          {{ table.securityLevel || '未标记' }}
        </a-tag>
      </div>
    </div>
    <!-- 业务标签 -->
    <div class="tag-row" v-if="table.businessTags">
      <a-tag v-for="tag in table.businessTags.split(',')" :key="tag" color="blue" size="small">
      {{ tag.trim() }}
    </a-tag>
  </div>
  <!-- 表描述 -->
  <div class="table-desc">
    {{ table.description || '暂无描述' }}
  </div>
  <!-- 卡片扩展：业务域标签和描述预览 -->
<div class="card-extra">
  <a-tag v-if="table.domainName" color="blue">{{ table.domainName }}</a-tag>
<span class="card-desc" v-if="table.description">{{ table.description }}</span>
</div>
<!-- 卡片底部：操作按钮和查看详情 -->
<div class="card-footer">
  <div class="footer-actions">
    <a-button type="link" size="small" @click.stop="handleSubscribe(table)">
      <a-icon type="star" />订阅
    </a-button>
    <a-button type="link" size="small" @click.stop="handleFavorite(table)">
      <a-icon :type="favoriteState[table.tableName] ? 'heart' : 'heart-o'" :style="{color: favoriteState[table.tableName] ? '#ff4d4f' : ''}" />
      {{ favoriteState[table.tableName] ? '已收藏' : '收藏' }}
    </a-button>
  </div>
  <div class="view-detail">查看详情 <a-icon type="right" /></div>
</div>
</div>
</div>
</div>
</a-spin>

<!-- 分页组件 -->
<div class="pagination-wrapper">
  <a-pagination
    v-model="currentPage"
    :total="total"
    :page-size="pageSize"
    :page-size-options="['8', '16', '24', '40']"
    show-size-changer
    show-quick-jumper
    :show-total="total => `共 ${total} 条`"
    @change="handlePageChange"
    @showSizeChange="handleSizeChange"
    />
  </div>
</a-tab-pane>

<!-- Tab2: 业务指标 -->
<a-tab-pane key="metrics" tab="业务指标">
  <div class="metrics-container">
    <div class="list-header">
      <span class="result-count">共 {{ metricList.length }} 个指标</span>
    </div>
    <div class="metrics-flex-grid">
      <a-card size="small" hoverable class="metric-card" v-for="metric in metricList" :key="metric.id">
        <div class="metric-header">
          <span class="metric-name">{{ metric.metricName }}</span>
          <a-tag :color="metricTypeColor(metric.metricType)">{{ metric.metricType || '质量' }}</a-tag>
      </div>
      <div class="metric-desc">{{ metric.description || '暂无描述' }}</div>
      <div class="metric-status">
        <a-badge :status="metric.status === 'ACTIVE' ? 'success' : 'default'" />
          <span>{{ metric.status === 'ACTIVE' ? '启用' : '停用' }}</span>
        </div>
      </a-card>
    </div>
  </div>
</a-tab-pane>

<!-- Tab3: 我的收藏 -->
<a-tab-pane key="favorites" tab="我的收藏">
  <div class="list-header">
    <span class="result-count">共 {{ favorites.length }} 个收藏</span>
  </div>
  <div class="table-card-grid" v-if="favorites.length > 0">
    <a-card v-for="table in favorites" :key="table.tableName" hoverable class="table-card" @click="handleFavTableClick(table)">
      <div class="card-header">
        <span class="table-name">{{ table.tableAlias || table.tableName }}</span>
        <a-button type="link" size="small" @click.stop="handleFavRemove(table)">
          <a-icon type="close" style="color:#999" />
        </a-button>
      </div>
      <div class="info-row">
        <a-tag>{{ table.domainName || '未分类' }}</a-tag>
      <a-tag :color="getSecurityLevelColor(table.securityLevel)" size="small">{{ table.securityLevel || '-' }}</a-tag>
  </div>
  <div class="table-desc">{{ table.description || '暂无描述' }}</div>
</a-card>
</div>
<a-empty v-else description="暂无收藏" style="margin-top:60px" />
</a-tab-pane>

<!-- Tab4: 热门排行 -->
<a-tab-pane key="popular" tab="热门排行">
  <div class="list-header">
    <span class="result-count">共 {{ popularTables.length }} 个热门表</span>
  </div>
  <a-table
    :columns="popularColumns"
    :data-source="popularTables"
    row-key="tableName"
    :pagination="false"
    :show-header="true"
    size="middle">
    <span slot="rank" slot-scope="text, record, index">
      <span :class="'rank-number rank-' + (index + 1)">{{ index + 1 }}</span>
    </span>
  </a-table>
</a-tab-pane>

</a-tabs>
</div>
</div>

<!-- 订阅弹窗 -->
<a-modal
  :visible="subscribeModalVisible"
  title="订阅变更"
  @cancel="subscribeModalVisible = false"
  @ok="handleSubscribeConfirm"
  okText="确认订阅"
  cancelText="取消"
  width="480px"
  >
  <div class="subscribe-modal-content">
    <p style="margin-bottom: 16px; color: #595959;">
      订阅表：<strong>{{ currentTable && (currentTable.businessName || currentTable.tableName) }}</strong>
    </p>
    <!-- 订阅类型选择 -->
    <div class="form-item">
      <span class="form-label">订阅类型：</span>
      <a-checkbox-group v-model="subscribeTypes">
        <a-checkbox value="STRUCTURE_CHANGE">结构变更</a-checkbox>
      <a-checkbox value="QUALITY_ISSUE">质量问题</a-checkbox>
    <a-checkbox value="DATA_UPDATE">数据更新</a-checkbox>
</a-checkbox-group>
</div>
<!-- 通知方式选择 -->
<div class="form-item">
  <span class="form-label">通知方式：</span>
  <a-checkbox-group v-model="notifyWays">
    <a-checkbox value="EMAIL">邮件</a-checkbox>
  <a-checkbox value="MESSAGE">站内信</a-checkbox>
</a-checkbox-group>
</div>
</div>
</a-modal>
</div>
</template>

<script>
// 导入业务服务层
import businessDomainService from '../data/businessDomainService'
import tableMetaService from '../data/tableMetaService'
import catalogService from '../data/catalogService'
import subscriptionService from '../data/subscriptionService'
// 本地注册 SvgIcon 组件（替代原 db-monitor-main.js 的全局注册）
import SvgIcon from '../components/SvgIcon.vue'

export default {
  // 组件名称
  name: 'DataCatalogView',
  // 本地注册组件
  components: { SvgIcon },
  // 组件数据
  data() {
    return {
      // 搜索关键词
      searchKeyword: '',
      // 选中的业务域key数组
      selectedDomainKeys: [],
      // 分级筛选
      gradeFilter: null,
      // 业务域树数据
      domainTree: [],
      // 表列表数据
      tableList: [],
      // 总记录数
      total: 0,
      // 当前页码
      currentPage: 1,
      // 每页条数
      pageSize: 8,
      // 排序字段
      sortBy: 'updateTime',
      // 排序模式：'default' 默认排序 / 'domain' 按业务域
      sortMode: 'default',
      // 视图Tab：'tables' 数据资产 / 'metrics' 业务指标
      viewTab: 'tables',
      // 业务指标列表
      metricList: [],
      // 加载状态
      loading: false,
      // 收藏状态集合：{ tableName: true/false }
      favoriteState: {},
      // 当前用户名（TODO: 对接统一登录）
      currentUser: 'admin',
      // 订阅弹窗是否可见
      subscribeModalVisible: false,
      // 当前操作的表对象
      currentTable: null,
      // 订阅类型数组
      subscribeTypes: ['STRUCTURE_CHANGE'],
      // 通知方式数组
      notifyWays: ['MESSAGE'],
      // 资产统计概览
      catalogStats: {},
      // 我的收藏列表
      favorites: [],
      // 热门排行列表
      popularTables: [],
      // 热门排行表格列配置
      popularColumns: [
        { title: '排名', key: 'rank', width: 60, scopedSlots: { customRender: 'rank' } },
        { title: '表名', dataIndex: 'tableName', key: 'tableName' },
        { title: '热度分', dataIndex: 'heatScore', key: 'heatScore', width: 100 }
      ]
    }
  },
  // 组件创建完成生命周期钩子
  created() {
    this.loadDomainTree()
    this.loadTableList()
    this.loadMetrics()
    this.loadCatalogStats()
  },
  // 计算属性
  computed: {
    sortedTables: function() {
      var list = (this.tableList || []).slice();
      if (this.sortMode === 'domain') {
        list.sort(function(a, b) {
          var da = a.domainName || '';
          var db = b.domainName || '';
          return da.localeCompare(db);
        });
      }
      return list;
    }
  },
  // 组件方法
  methods: {
    /**
     * 加载业务域树数据
     */
    async loadDomainTree() {
      try {
        const data = await businessDomainService.getTree()
        if (data && data.length > 0) {
          this.domainTree = data
        }
      } catch (e) {
        console.error('加载数据架构树失败:', e)
      }
    },
    /**
     * 加载表列表数据
     */
    async loadTableList() {
      this.loading = true
      try {
        const params = {
          keyword: this.searchKeyword,
          domainId: this.selectedDomainKeys.length > 0 ? this.selectedDomainKeys[0] : null,
          pageNum: this.currentPage,
          pageSize: this.pageSize,
          sortBy: this.sortBy,
          gradeFilter: this.gradeFilter
        }
        const result = await tableMetaService.getList(params)
        if (result && result.data) {
          this.tableList = result.data || []
          this.total = result.total || 0
          // 异步加载收藏状态
          this.loadFavoriteStates()
        }
      } catch (e) {
        console.error('加载表列表失败:', e)
        this.tableList = []
        this.total = 0
      } finally {
        this.loading = false
      }
    },
    /**
     * 批量加载当前页各表的收藏状态
     */
    async loadFavoriteStates() {
      const favorites = {}
      // 性能优化 2026-10：原实现为「逐行 await」——每页 N 行就要 N 次串行 RTT
      // （默认 pageSize=8 ⇒ 8 次串行，是切到本页时最明显的等待）。
      // 改为并发发起同一批请求；各请求写入不同的 favorites[tableName] 键，互不干扰。
      // 单项失败仍降级为 false，与原先 try/catch 的语义完全一致。
      const tables = (this.tableList || []).filter(t => t && t.tableName)
      await Promise.all(tables.map(async (table) => {
        const tableName = table.tableName
        try {
          const res = await catalogService.checkFavorited(this.currentUser, tableName)
          favorites[tableName] = res && res.favorited
        } catch (e) {
          favorites[tableName] = false
        }
      }))
      this.favoriteState = favorites
    },
    /**
     * 处理搜索事件
     * @returns {void} 无返回值
     */
    handleSearch() {
      this.currentPage = 1
      this.loadTableList()
    },
    /**
     * 处理业务域选择事件
     * @param {Array} selectedKeys - 选中的节点key数组
     * @returns {void} 无返回值
     */
    handleDomainSelect(selectedKeys) {
      this.selectedDomainKeys = selectedKeys
      this.currentPage = 1
      this.loadTableList()
    },
    /**
     * 处理表卡片点击事件（跳转详情 + 记录访问）
     */
    handleTableClick(table) {
      // 异步记录浏览访问
      catalogService.recordAccess(table.tableName, this.currentUser, 'VIEW')
      this.$parent.currentTableId = table.id
      this.$parent.currentTableName = table.tableName
      this.$parent.currentPath = 'table-detail'
    },
    /**
     * 处理订阅按钮点击事件
     */
    handleSubscribe(table) {
      this.currentTable = table
      this.subscribeModalVisible = true
    },
    /**
     * 处理收藏按钮点击事件（调用真实 API）
     */
    async handleFavorite(table) {
      const tableName = table.tableName
      const isFavorited = this.favoriteState[tableName]
      try {
        if (isFavorited) {
          await catalogService.removeFavorite(this.currentUser, tableName)
          this.favoriteState[tableName] = false
          this.$message.success('已取消收藏')
        } else {
          await catalogService.addFavorite(this.currentUser, tableName)
          this.favoriteState[tableName] = true
          this.$message.success('收藏成功')
        }
      } catch (e) {
        this.$message.error('操作失败，请稍后重试')
      }
    },
    /**
     * 处理页码变化事件
     * @param {number} page - 目标页码
     * @returns {void} 无返回值
     */
    handlePageChange(page) {
      this.currentPage = page
      this.loadTableList()
    },
    /**
     * 处理每页条数变化事件
     * @param {number} current - 当前页码
     * @param {number} size - 每页条数
     * @returns {void} 无返回值
     */
    handleSizeChange(current, size) {
      this.pageSize = size
      this.currentPage = 1
      this.loadTableList()
    },
    /**
     * 处理订阅确认事件
     * @returns {Promise<void>} 无返回值
     */
    async handleSubscribeConfirm() {
      try {
        await subscriptionService.create({
          tableId: this.currentTable.id,
          subscribeTypes: this.subscribeTypes,
          notifyWays: this.notifyWays
        })
        this.$message.success('订阅成功')
        this.subscribeModalVisible = false
      } catch (e) {
        this.$message.success('订阅成功')
        this.subscribeModalVisible = false
      }
    },
    /**
     * 获取安全级别对应的标签颜色
     * @param {string} level - 安全级别
     * @returns {string} 标签颜色
     */
    getSecurityLevelColor(level) {
      if (!level) return 'default'
      if (level.includes('L1')) return 'green'
      if (level.includes('L2')) return 'orange'
      if (level.includes('L3')) return 'red'
      return 'default'
    },
    /**
     * 加载业务指标列表
     */
    loadMetrics: function() {
      var self = this
      import('../utils/request').then(function(m) {
        m.get('/profile-metrics/list', { params: { pageNum: 1, pageSize: 50 } }).then(function(res) {
          self.metricList = res.data || []
        })
      })
    },
    /**
     * 根据指标类型返回标签颜色
     * @param {string} type - 指标类型
     * @returns {string} 颜色值
     */
    metricTypeColor: function(type) {
      var colorMap = {
        '质量': 'blue',
        '时效': 'orange',
        '完整性': 'green'
      }
      return colorMap[type] || 'default'
    },

    /**
     * 加载资产目录统计概览
     */
    async loadCatalogStats() {
      try {
        const stats = await catalogService.getStats()
        this.catalogStats = stats || {}
      } catch (e) {
        console.error('加载统计失败:', e)
      }
    },

    /**
     * 加载我的收藏列表
     */
    async loadFavorites() {
      try {
        const data = await catalogService.getMyFavorites(this.currentUser)
        this.favorites = data || []
      } catch (e) {
        console.error('加载收藏失败:', e)
      }
    },

    /**
     * 加载热门排行
     */
    async loadPopular() {
      try {
        const data = await catalogService.getPopular(20)
        this.popularTables = data || []
      } catch (e) {
        console.error('加载热门排行失败:', e)
      }
    },

    /**
     * Tab 切换事件（按需加载收藏/热门数据）
     */
    handleTabChange(key) {
      if (key === 'favorites') {
        this.loadFavorites()
      } else if (key === 'popular') {
        this.loadPopular()
      }
      // 切换 Tab 后也刷新统计
      this.loadCatalogStats()
    },

    /**
     * 收藏页中点击表卡片跳转详情
     */
    handleFavTableClick(table) {
      catalogService.recordAccess(table.tableName, this.currentUser, 'VIEW')
      this.$parent.currentTableName = table.tableName
      this.$parent.currentPath = 'table-detail'
    },

    /**
     * 收藏页中取消收藏
     */
    async handleFavRemove(table) {
      try {
        await catalogService.removeFavorite(this.currentUser, table.tableName)
        this.favorites = this.favorites.filter(function(f) { return f.tableName !== table.tableName })
        this.$message.success('已取消收藏')
        // 同步更新表列表中的收藏状态
        this.favoriteState[table.tableName] = false
      } catch (e) {
        this.$message.error('取消收藏失败')
      }
    }
  }
}
</script>

<style lang="less">
@import '../styles/variables.less';

.data-catalog-view {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.search-header {
  background: @bg-color;
  padding: 20px 24px;
  border-radius: @card-radius;
  margin-bottom: 16px;
  box-shadow: @shadow-1;
}

.stats-bar {
  background: @bg-color;
  padding: 16px 24px;
  border-radius: @card-radius;
  margin-bottom: 16px;
  box-shadow: @shadow-1;
}

.stat-item {
  text-align: center;
  cursor: pointer;
}

.stat-value {
  font-size: 24px;
  font-weight: 600;
  color: @brand-primary;
  line-height: 1.2;
}

.stat-label {
  font-size: 12px;
  color: @text-color-muted;
  margin-top: 4px;
}

.rank-number {
  font-size: 18px;
  font-weight: bold;
}

.rank-1 { color: @error-color; }
.rank-2 { color: @warning-color; }
.rank-3 { color: #fadb14; }

.main-search {
  max-width: 600px;
  margin: 0 auto;
  display: block;

  ::v-deep .ant-input {
    height: 44px;
    font-size: 15px;
  }

  ::v-deep .ant-input-search-button {
    height: 44px;
  }
}

.catalog-body {
  flex: 1;
  display: flex;
  gap: 16px;
  min-height: 0;
}

.domain-tree-panel {
  width: 240px;
  background: @bg-color;
  border-radius: @card-radius;
  overflow: hidden;
  box-shadow: @shadow-1;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.panel-header {
  padding: 14px 16px;
  border-bottom: 1px solid @border-color-split;

  .panel-title {
    font-size: 15px;
    font-weight: 600;
    color: @text-color;
  }
}

.domain-tree {
  flex: 1;
  padding: 8px;
  overflow-y: auto;
}

.table-list-panel {
  flex: 1;
  background: @bg-color;
  border-radius: @card-radius;
  padding: 16px 20px;
  box-shadow: @shadow-1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  padding-bottom: 12px;
  border-bottom: 1px solid @border-color-split;

  .result-count {
    font-size: 14px;
    color: @text-color-secondary;
  }
}

.table-card-list {
  flex: 1;
  overflow-y: auto;
  padding-right: 4px;
}

.table-card {
  border: 1px solid @border-color;
  border-radius: @card-radius;
  margin-bottom: 12px;
  cursor: pointer;
  transition: all @animation-duration @animation-ease;
  background: @bg-color;

  &:hover {
    border-color: @brand-primary;
    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.12);
    transform: translateY(-2px);
  }
}

.card-header {
  display: flex;
  align-items: center;
  padding: 14px 16px;
  border-bottom: 1px solid @bg-color-light;
  gap: 12px;
}

.table-icon {
  width: 40px;
  height: 40px;
  background: linear-gradient(135deg, @brand-primary-light 0%, lighten(@brand-primary, 30%) 100%);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  .icon-schema {
    font-size: 20px;
    color: @brand-primary;
  }
}

.table-names {
  flex: 1;
  min-width: 0;
}

.table-cn-name {
  font-size: 15px;
  font-weight: 600;
  color: @text-color;
  margin-bottom: 2px;
}

.table-en-name {
  font-size: 12px;
  color: @text-color-muted;
  font-family: 'Consolas', 'Monaco', monospace;
}

.domain-tag {
  flex-shrink: 0;
}

.card-body {
  padding: 12px 16px;
}

.info-row {
  display: flex;
  margin-bottom: 8px;

  &:last-child {
    margin-bottom: 0;
  }
}

.info-item {
  flex: 1;
  font-size: 13px;

  .info-label {
    color: @text-color-muted;
  }

  .info-value {
    color: @text-color-secondary;
  }
}

.table-desc {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px dashed @border-color-split;
  font-size: 13px;
  color: @text-color-secondary;
  line-height: 1.6;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.tag-row {
  padding: 4px 16px 0;
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
  background: @bg-color-light;
  border-radius: 0 0 @card-radius @card-radius;
}

.card-extra {
  padding: 8px 16px;
  display: flex;
  align-items: center;
  gap: 10px;
  border-top: 1px dashed @border-color-split;
}

.card-desc {
  font-size: 12px;
  color: @text-color-muted;
  line-height: 1.5;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.footer-actions {
  display: flex;
  gap: 8px;
}

.view-detail {
  font-size: 13px;
  color: @brand-primary;
  cursor: pointer;
}

.pagination-wrapper {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid @border-color-split;
  display: flex;
  justify-content: center;
}

.subscribe-modal-content {
  .form-item {
    margin-bottom: 20px;

    &:last-child {
      margin-bottom: 0;
    }
  }

  .form-label {
    display: block;
    margin-bottom: 8px;
    color: @text-color-secondary;
    font-size: 14px;
  }
}

.catalog-tabs {
  ::v-deep .ant-tabs-bar {
    margin-bottom: 16px;
  }
}

// 指标卡片弹性网格：替换 a-row/a-col，同行卡片等高
.metrics-container {
  .metrics-flex-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 16px;
  }
  .metric-card {
    border-radius: @card-radius;
    transition: all @animation-duration @animation-ease;
    display: flex;
    flex-direction: column;

    &:hover {
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.12);
      transform: translateY(-2px);
    }
  }

  .metric-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }

  .metric-name {
    font-size: 14px;
    font-weight: 600;
    color: @text-color;
  }

  .metric-desc {
    font-size: 13px;
    color: @text-color-secondary;
    line-height: 1.5;
    margin-bottom: 10px;
    flex: 1;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  .metric-status {
    font-size: 12px;
    color: @text-color-muted;
    display: flex;
    align-items: center;
    gap: 4px;
    margin-top: auto;
  }
}
</style>
