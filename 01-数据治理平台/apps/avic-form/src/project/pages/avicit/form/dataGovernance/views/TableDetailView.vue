<!--
  表详情视图组件
  功能：展示数据表的详细信息，包括基本信息、字段列表、数据预览、数据画像、血缘关系和订阅状态
-->
<template>
  <!-- 表详情主容器 -->
  <div class="table-detail-view">
    <!-- 详情头部：返回按钮、标题、操作按钮 -->
    <div class="detail-header">
      <div class="header-left">
        <!-- 返回按钮 -->
        <a-button type="text" class="back-btn" @click="handleBack">
          <a-icon type="arrow-left" />返回
        </a-button>
        <!-- 标题区域：表中文名和英文名 -->
        <div class="title-section">
          <h1 class="table-cn-title"><span>{{ tableInfo.tableCnName }}</span></h1>
          <span class="table-en-title">{{ tableInfo.tableEnName }}</span>
        </div>
      </div>
      <!-- 头部右侧操作按钮 -->
      <div class="header-right">
        <a-button type="primary" @click="showSubscribeModal = true">
          <a-icon type="star" />订阅变更
        </a-button>
        <a-button @click="handleFavorite" :type="favorited ? 'danger' : 'default'">
          <a-icon :type="favorited ? 'heart' : 'heart-o'" />
          {{ favorited ? '已收藏' : '收藏' }}
        </a-button>
      </div>
    </div>

    <!-- 面包屑导航栏 -->
    <a-breadcrumb class="breadcrumb-bar">
      <a-breadcrumb-item>首页</a-breadcrumb-item>
      <a-breadcrumb-item>数据发现</a-breadcrumb-item>
      <a-breadcrumb-item>数据资产目录</a-breadcrumb-item>
      <a-breadcrumb-item>{{ tableInfo.tableCnName }}</a-breadcrumb-item>
    </a-breadcrumb>

    <!-- 基本信息卡片 -->
    <a-card class="basic-info-card" :bordered="false">
      <!-- 信息网格：展示表的各项属性 -->
      <div class="info-grid">
        <div class="info-item">
          <span class="info-label">所属域</span>
          <span class="info-value">
            <a-tag color="cyan">{{ tableInfo.domainName }}</a-tag>
          </span>
        </div>
        <div class="info-item">
          <span class="info-label">数据Owner</span>
          <span class="info-value">{{ tableInfo.dataOwner }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">更新频率</span>
          <span class="info-value">{{ tableInfo.updateFrequency }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">数据量级</span>
          <span class="info-value">{{ tableInfo.dataVolume }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">安全级别</span>
          <span class="info-value">
            <a-tag :color="getSecurityLevelColor(tableInfo.securityLevel)">{{ tableInfo.securityLevel }}</a-tag>
          </span>
        </div>
        <div class="info-item">
          <span class="info-label">业务标签</span>
          <span class="info-value">
            <a-tag v-for="tag in tableInfo.tags" :key="tag" color="blue" style="margin-right: 4px;">{{ tag }}</a-tag>
          </span>
        </div>
      </div>
      <!-- 业务描述区域 -->
      <div class="description-section">
        <div class="desc-label">业务描述</div>
        <div class="desc-content">{{ tableInfo.description }}</div>
      </div>
    </a-card>

    <!-- 数据可信度评分卡片 -->
    <a-card title="数据可信度" size="small" style="margin-top:12px;margin-bottom:12px;border-radius:8px;box-shadow:0 2px 8px rgba(0,0,0,0.06);">
      <a-row :gutter="8">
        <a-col :span="12" style="text-align:center;">
          <a-progress type="circle" :percent="trustScore.total || 0" :format="function(p){return p+'分'}" :stroke-color="trustColor" :width="100" />
          <div style="margin-top:8px;font-weight:600;">{{ trustGrade }}</div>
        </a-col>
        <a-col :span="12">
          <div class="trust-detail">时效性 {{ trustScore.freshness != null ? trustScore.freshness : '--' }}%</div>
          <div class="trust-detail">完整性 {{ trustScore.completeness != null ? trustScore.completeness : '--' }}%</div>
          <div class="trust-detail">准确性 {{ trustScore.accuracy != null ? trustScore.accuracy : '--' }}%</div>
          <div class="trust-detail">关系性 {{ trustScore.relation != null ? trustScore.relation : '--' }}%</div>
        </a-col>
      </a-row>
    </a-card>

    <!-- 标签页卡片：字段列表、数据预览、数据画像、血缘关系、订阅状态 -->
    <a-card class="tab-card" :bordered="false">
      <a-tabs v-model="activeTab" class="detail-tabs">
        <!-- 字段列表标签页 -->
        <a-tab-pane key="columns" tab="字段列表">
          <!-- 字段列表工具栏 -->
          <div class="columns-toolbar">
            <a-input-search
              v-model="columnSearch"
              placeholder="搜索字段名"
              size="small"
              style="width: 200px;"
            />
          </div>
          <!-- 字段列表表格 -->
          <a-table
            :columns="columnColumns"
            :data-source="filteredColumns"
            :pagination="columnPagination"
            :loading="columnLoading"
            size="middle"
            @change="handleColumnTableChange"
            row-key="columnName"
          >
            <template slot="nullable" slot-scope="text">
              <a-tag :color="text === '是' ? 'green' : 'orange'">{{ text }}</a-tag>
            </template>
            <template slot="anchorKey" slot-scope="text, record">
              <a-tag :color="record.anchorRegistered ? 'green' : 'default'">{{ record.anchorRegistered ? '已登记' : '未登记' }}</a-tag>
              <span v-if="record.anchorKey" class="anchor-key-text" :title="record.anchorKey">{{ record.anchorKey }}</span>
            </template>
          </a-table>
        </a-tab-pane>

        <!-- 锚点关联标签页 -->
        <a-tab-pane key="anchor" tab="锚点关联">
          <div class="anchor-tab">
            <div class="anchor-toolbar">
              <span class="anchor-toolbar-label">选择字段：</span>
              <a-select
                v-model="selectedAnchorKey"
                placeholder="请选择字段查看锚点关联"
                style="width: 340px;"
                allow-clear
              >
                <a-select-option
                  v-for="col in columns"
                  :key="col.anchorKey || col.columnName"
                  :value="col.anchorKey || col.columnName"
                >
                  {{ col.columnCnName }}（{{ col.columnName }}）
                </a-select-option>
              </a-select>
            </div>
            <div v-if="selectedAnchorRecord" class="anchor-detail">
              <div class="anchor-detail-title">锚点关联详情</div>
              <a-descriptions :column="2" bordered size="small">
                <a-descriptions-item label="字段锚点">
                  <span class="anchor-key-text">{{ selectedAnchorRecord.anchorKey || '--' }}</span>
                </a-descriptions-item>
                <a-descriptions-item label="登记状态">
                  <a-tag :color="selectedAnchorRecord.anchorRegistered ? 'green' : 'default'">{{ selectedAnchorRecord.anchorRegistered ? '已登记' : '未登记' }}</a-tag>
                </a-descriptions-item>
                <a-descriptions-item label="关联数据元">
                  <span v-if="selectedAnchorRecord.elementId">{{ selectedAnchorRecord.elementId }} · {{ selectedAnchorRecord.elementName }}</span>
                  <span v-else>--</span>
                </a-descriptions-item>
                <a-descriptions-item label="关联术语">
                  <span v-if="selectedAnchorRecord.termId">{{ selectedAnchorRecord.termId }} · {{ selectedAnchorRecord.termName }}</span>
                  <span v-else>--</span>
                </a-descriptions-item>
              </a-descriptions>
            </div>
            <div v-else class="anchor-empty">请选择字段查看锚点关联信息</div>
          </div>
        </a-tab-pane>

        <!-- 数据预览标签页 -->
        <a-tab-pane key="preview" tab="数据预览">
          <!-- 预览工具栏 -->
          <div class="preview-toolbar">
            <span class="preview-tip">仅展示前100行数据</span>
            <a-button size="small" @click="loadPreviewData">
              <a-icon type="reload" />刷新
            </a-button>
          </div>
          <!-- 预览数据表格 -->
          <a-table
            :columns="previewColumns"
            :data-source="previewData"
            :pagination="previewPagination"
            :loading="previewLoading"
            size="small"
            :scroll="{ x: 'max-content' }"
            @change="handlePreviewTableChange"
            row-key="id"
          />
        </a-tab-pane>

        <!-- 数据画像标签页 -->
        <a-tab-pane key="profile" tab="数据画像">
          <!-- 画像卡片列表 -->
          <div class="profile-list">
            <div class="profile-card" v-for="col in profileData" :key="col.columnName">
              <div class="profile-header">
                <span class="col-name">{{ col.columnCnName }}</span>
                <span class="col-en-name">{{ col.columnName }}</span>
              </div>
              <!-- 画像指标：空值率、唯一值数、Top值 -->
              <div class="profile-metrics">
                <div class="metric-item">
                  <span class="metric-label">空值率</span>
                  <div class="metric-bar-wrapper">
                    <div class="metric-bar" :style="{ width: col.nullRate + '%' }"></div>
                  </div>
                  <span class="metric-value">{{ col.nullRate }}%</span>
                </div>
                <div class="metric-item">
                  <span class="metric-label">唯一值数</span>
                  <span class="metric-value-num">{{ col.uniqueCount }}</span>
                </div>
                <div class="metric-item">
                  <span class="metric-label">Top值</span>
                  <div class="top-values">
                    <a-tag v-for="(tv, idx) in col.topValues" :key="idx" size="small">{{ tv.value }} ({{ tv.count }})</a-tag>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </a-tab-pane>

        <!-- 血缘关系标签页 -->
        <a-tab-pane key="lineage" tab="血缘关系">
          <div class="lineage-container">
            <!-- 上游来源区域 -->
            <div class="lineage-section">
              <div class="section-title">上游来源</div>
              <div class="lineage-list">
                <div class="lineage-item" v-for="item in upstreamList" :key="item.id">
                  <div class="lineage-icon up">
                    <a-icon type="arrow-up" />
                  </div>
                  <div class="lineage-info">
                    <div class="lineage-name">{{ item.tableCnName }}</div>
                    <div class="lineage-en">{{ item.tableEnName }}</div>
                  </div>
                  <a-tag color="blue">{{ item.type }}</a-tag>
                </div>
                <div class="lineage-empty" v-if="upstreamList.length === 0">
                  无上游数据
                </div>
              </div>
            </div>
            <!-- 中间分隔：当前表 -->
            <div class="lineage-divider">
              <div class="current-table">
                <a-icon type="table" />
                <span>{{ tableInfo.tableCnName }}</span>
              </div>
            </div>
            <!-- 下游去向区域 -->
            <div class="lineage-section">
              <div class="section-title">下游去向</div>
              <div class="lineage-list">
                <div class="lineage-item" v-for="item in downstreamList" :key="item.id">
                  <div class="lineage-icon down">
                    <a-icon type="arrow-down" />
                  </div>
                  <div class="lineage-info">
                    <div class="lineage-name">{{ item.tableCnName }}</div>
                    <div class="lineage-en">{{ item.tableEnName }}</div>
                  </div>
                  <a-tag color="green">{{ item.type }}</a-tag>
                </div>
                <div class="lineage-empty" v-if="downstreamList.length === 0">
                  无下游数据
                </div>
              </div>
            </div>
          </div>
        </a-tab-pane>

        <!-- 数据故事线标签页 -->
        <a-tab-pane key="storyline" tab="故事线">
          <StorylineCard :nodes="storyNodes" />
        </a-tab-pane>

        <!-- 订阅状态标签页 -->
        <a-tab-pane key="subscription" tab="订阅状态">
          <div class="subscription-section">
            <div class="section-header">
              <span class="section-title">我的订阅</span>
              <a-button type="primary" size="small" @click="showSubscribeModal = true">
                <a-icon type="plus" />新增订阅
              </a-button>
            </div>
            <!-- 订阅列表表格 -->
            <a-table
              :columns="subscriptionColumns"
              :data-source="subscriptionList"
              :pagination="false"
              size="middle"
              row-key="id"
            >
              <template slot="status" slot-scope="text">
                <a-tag :color="text === 'ACTIVE' ? 'green' : 'default'">
                  {{ text === 'ACTIVE' ? '已启用' : '已禁用' }}
                </a-tag>
              </template>
              <template slot="action" slot-scope="text, record">
                <a-space>
                  <a-button size="small" type="link" @click="toggleSubscription(record)">
                    {{ record.status === 'ACTIVE' ? '禁用' : '启用' }}
                  </a-button>
                  <a-button size="small" type="link" danger @click="cancelSubscription(record)">
                    取消订阅
                  </a-button>
                </a-space>
              </template>
            </a-table>
          </div>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <!-- 订阅变更弹窗 -->
    <a-modal
      :visible="showSubscribeModal"
      title="订阅变更"
      @cancel="showSubscribeModal = false"
      @ok="handleSubscribeConfirm"
      okText="确认订阅"
      cancelText="取消"
      width="480px"
    >
      <div class="subscribe-modal-content">
        <p style="margin-bottom: 16px; color: #595959;">
          订阅表：<strong>{{ tableInfo.tableCnName }}</strong>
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
import tableMetaService from '../data/tableMetaService'
import catalogService from '../data/catalogService'
import subscriptionService from '../data/subscriptionService'
import StorylineCard from '../components/StorylineCard.vue'
import { get } from '../utils/request'

export default {
  // 组件名称
  name: 'TableDetailView',
  components: { StorylineCard },
  // 组件属性
  props: {
    // 表ID，用于加载表详情数据
    tableId: {
      type: [String, Number],
      default: null
    },
    // 表名（用于通过名称查询）
    tableName: {
      type: String,
      default: null
    },
    // 页面参数容器（从壳组件 DbMonitorIndex 的 navigate 事件透传 params）
    pageParams: {
      type: Object,
      default: function() { return {} }
    }
  },
  // 响应式数据
  data() {
    return {
      activeTab: 'columns',      // 当前激活的标签页
      selectedAnchorKey: '',     // 锚点关联 tab 当前选中的字段锚点
      showSubscribeModal: false, // 是否显示订阅弹窗
      subscribeTypes: ['STRUCTURE_CHANGE'], // 已选订阅类型
      notifyWays: ['MESSAGE'],   // 已选通知方式
      columnSearch: '',          // 字段搜索关键词
      columnLoading: false,      // 字段列表加载状态
      favorited: false,          // 是否已收藏
      currentUser: 'admin',      // 当前用户
      trustScore: {},            // 可信度评分数据
      trustGrade: '',            // 可信度等级中文
      trustColor: '#1890ff',    // 可信度颜色
      // 字段列表分页配置
      columnPagination: {
        current: 1,
        pageSize: 10,
        total: 0,
        showSizeChanger: true,
        showQuickJumper: true
      },
      previewLoading: false,     // 预览数据加载状态
      // 预览数据分页配置
      previewPagination: {
        current: 1,
        pageSize: 20,
        total: 100,
        showSizeChanger: true,
        showQuickJumper: true
      },
      // 表基本信息
      tableInfo: {
        tableCnName: '',
        tableEnName: '',
        domainName: '',
        dataOwner: '',
        updateFrequency: '',
        dataVolume: '',
        securityLevel: '',
        tags: [],
        description: ''
      },
      // 字段列表表格列配置
      columnColumns: [
        { title: '字段名', dataIndex: 'columnName', key: 'columnName', width: 160 },
        { title: '中文名', dataIndex: 'columnCnName', key: 'columnCnName', width: 140 },
        { title: '类型', dataIndex: 'dataType', key: 'dataType', width: 120 },
        { title: '是否可空', dataIndex: 'nullable', key: 'nullable', width: 100, scopedSlots: { customRender: 'nullable' } },
        { title: '业务描述', dataIndex: 'description', key: 'description' },
        { title: '字段锚点', dataIndex: 'anchorKey', key: 'anchorKey', width: 220, scopedSlots: { customRender: 'anchorKey' } }
      ],
      // 字段数据列表
      columns: [],
      // 预览表格列配置
      previewColumns: [],
      previewData: [],       // 预览数据
      profileData: [],       // 数据画像数据
      upstreamList: [],      // 上游血缘列表
      downstreamList: [],    // 下游血缘列表
      subscriptionList: [],  // 订阅列表
      storyNodes: [],         // 数据故事线节点列表
      // 订阅列表表格列配置
      subscriptionColumns: [
        { title: '订阅类型', dataIndex: 'subscribeType', key: 'subscribeType', width: 150 },
        { title: '通知方式', dataIndex: 'notifyWay', key: 'notifyWay', width: 120 },
        { title: '订阅时间', dataIndex: 'createTime', key: 'createTime', width: 180 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '操作', key: 'action', width: 180, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  // 计算属性
  computed: {
    // 根据搜索关键词过滤字段列表
    filteredColumns() {
      if (!this.columnSearch) return this.columns
      const keyword = this.columnSearch.toLowerCase()
      return this.columns.filter(col =>
        col.columnName.toLowerCase().includes(keyword) ||
        col.columnCnName.includes(keyword)
      )
    },
    // 根据选中的 anchorKey 从字段列表中定位当前字段记录
    selectedAnchorRecord() {
      if (!this.selectedAnchorKey) return null
      return this.columns.find(col => (col.anchorKey || col.columnName) === this.selectedAnchorKey) || null
    },
    // 兼容独立 props 与壳组件透传的 pageParams，统一解析 tableId
    resolvedTableId() {
      if (this.tableId != null) return this.tableId
      if (this.pageParams && this.pageParams.tableId != null) return this.pageParams.tableId
      return null
    },
    // 兼容独立 props 与壳组件透传的 pageParams，统一解析 tableName
    resolvedTableName() {
      if (this.tableName != null) return this.tableName
      if (this.pageParams && this.pageParams.tableName) return this.pageParams.tableName
      return this.tableInfo && this.tableInfo.tableEnName ? this.tableInfo.tableEnName : ''
    }
  },
  // 组件创建时生命周期钩子
  created() {
    this.loadTableInfo()
  },
  // 方法集合
  methods: {
    /**
     * 取「当前表的血缘图」（上游 + 下游），带按表名索引的在途/结果缓存。
     *
     * 性能优化 2026-10：loadLineage() 与 loadStoryline() 原先各自 Promise.all 同一组
     * `/lineage/graph`（upstream + downstream），首屏共发 4 次 —— 实为 2 组重复请求。
     * 此处按表名缓存 Promise：相同表名的第二次调用直接复用，不同表名各自取数。
     *
     * ★ 前提说明：两个方法的表名来源不同 —— loadLineage 用 resolvedTableName
     *   （优先级：props.tableName → pageParams.tableName → tableInfo.tableEnName），
     *   loadStoryline 用 tableInfo.tableEnName。故**缓存 key 必须含表名**；
     *   表名不同时不会命中，行为与优化前完全一致。
     * ★ 失败时不写入缓存（删除在途项），保证后续仍可重试。
     *
     * @param {string} tn 表名
     * @returns {Promise<{up: Object, down: Object}|null>} 两个方向的 axios 响应
     */
    fetchLineageGraph(tn) {
      if (!tn) return Promise.resolve(null)
      if (!this._lineageGraphCache) this._lineageGraphCache = {}
      const cache = this._lineageGraphCache
      if (cache[tn]) return cache[tn]
      const p = Promise.all([
        get('/lineage/graph', { params: { tableName: tn, direction: 'upstream' } }),
        get('/lineage/graph', { params: { tableName: tn, direction: 'downstream' } })
      ]).then(function(results) {
        return { up: results[0], down: results[1] }
      }).catch(function(e) {
        delete cache[tn]
        throw e
      })
      cache[tn] = p
      return p
    },

    /**
     * 加载表基本信息（从 API 获取真实数据）
     */
    async loadTableInfo() {
      const tid = this.resolvedTableId
      const tn = this.resolvedTableName
      if (!tid && !tn) return

      try {
        // 方式1：通过表名查询 TableBusinessMeta
        const res = tn ? await get('/table-meta/list', {
          keyword: tn,
          pageNum: 1,
          pageSize: 1
        }) : null

        if (res && res.data && res.data.length > 0) {
          const meta = res.data[0]
          this.tableInfo = {
            tableCnName: meta.tableAlias || meta.tableName,
            tableEnName: meta.tableName,
            domainName: meta.domainName || '',
            dataOwner: meta.ownerUser || '',
            updateFrequency: meta.updateFrequency || '--',
            dataVolume: meta.dataVolume || '--',
            securityLevel: meta.securityLevel || '未标记',
            tags: meta.businessTags ? meta.businessTags.split(',').map(function(t) { return t.trim() }) : [],
            description: meta.description || '暂无描述'
          }
          // 记录访问
          catalogService.recordAccess(tn, this.currentUser, 'VIEW')
          // 检查收藏状态
          this.loadFavoriteState()
        }

        // 加载列信息
        this.loadColumns()
        // 加载可信度 + 故事线 + 血缘（异步）
        setTimeout(() => {
          this.loadTrustScore()
          this.loadStoryline()
          this.loadLineage()
        }, 100)
      } catch (e) {
        console.error('加载表详情失败:', e)
      }
    },

    /**
     * 加载列信息
     */
    async loadColumns() {
      const tn = this.resolvedTableName
      if (!tn) return
      try {
        const res = await get('/schema/table/' + tn)
        if (res && res.data) {
          this.columns = res.data.map(function(col) {
            return {
              columnName: col.columnName || col.COLUMN_NAME,
              columnCnName: col.comments || col.COMMENTS || col.columnName,
              dataType: col.dataType || col.DATA_TYPE,
              nullable: (col.nullable || col.NULLABLE) === 'Y' ? '是' : '否',
              description: col.comments || col.COMMENTS || ''
            }
          })
          this.columnPagination.total = this.columns.length
        }
      } catch (e) {
        console.warn('加载列信息失败:', e)
      }
    },

    /**
     * 加载收藏状态
     */
    async loadFavoriteState() {
      const tn = this.resolvedTableName
      if (!tn) return
      try {
        const res = await catalogService.checkFavorited(this.currentUser, tn)
        this.favorited = res && res.favorited
      } catch (e) {
        this.favorited = false
      }
    },

    /**
     * 加载血缘关系
     */
    async loadLineage() {
      const tn = this.resolvedTableName
      if (!tn) return
      try {
        // 性能优化 2026-10：改走共享取数（与 loadStoryline 复用同一组 /lineage/graph）
        const g = await this.fetchLineageGraph(tn)
        if (!g) return
        const upRes = g.up
        const downRes = g.down
        this.upstreamList = ((upRes.data && upRes.data.nodes) || []).map(function(n, i) {
          return { id: i + 1, tableCnName: n.tableName, tableEnName: n.tableName, type: n.relationType || '维度表' }
        })
        this.downstreamList = ((downRes.data && downRes.data.nodes) || []).map(function(n, i) {
          return { id: i + 1, tableCnName: n.tableName, tableEnName: n.tableName, type: n.relationType || '明细表' }
        })
      } catch (e) {
        console.warn('加载血缘失败:', e)
      }
    },

    /**
     * 处理返回按钮点击
     */
    handleBack() {
      this.$emit('back')
    },

    /**
     * 加载数据可信度评分
     */
    loadTrustScore: function() {
      var self = this;
      var tn = this.tableInfo.tableEnName || '';
      if (!tn) return;
      get('/trust/score/' + tn).then(function(res) {
        if (res.success) {
          self.trustScore = res.data || {};
          var g = self.trustScore.grade || 'C';
          self.trustGrade = g === 'A' ? '高可信' : g === 'B' ? '可信' : g === 'C' ? '存疑' : '低可信';
          self.trustColor = g === 'A' ? '#52c41a' : g === 'B' ? '#1890ff' : g === 'C' ? '#faad14' : '#ff4d4f';
        }
      }).catch(function(e) {
        console.warn('trust score failed', e);
      });
    },

    /**
     * 处理收藏按钮点击（真实 API）
     */
    async handleFavorite() {
      const tn = this.resolvedTableName
      if (!tn) return
      try {
        if (this.favorited) {
          await catalogService.removeFavorite(this.currentUser, tn)
          this.favorited = false
          this.$message.success('已取消收藏')
        } else {
          await catalogService.addFavorite(this.currentUser, tn)
          this.favorited = true
          this.$message.success('收藏成功')
        }
      } catch (e) {
        this.$message.error('操作失败')
      }
    },

    /**
     * 生成预览数据（调用后端预览接口）
     */
    async loadPreviewData() {
      this.previewLoading = true
      try {
        const res = await tableMetaService.getPreview(this.resolvedTableId)
        if (res && res.columns && res.rows) {
          const cols = res.columns || []
          this.previewColumns = cols.map(function(c, i) {
            return { title: c, dataIndex: 'col' + i, key: 'col' + i, width: 150 }
          })
          this.previewData = (res.rows || []).map(function(row, idx) {
            const obj = { id: idx + 1 }
            cols.forEach(function(c, i) { obj['col' + i] = row[i] !== undefined ? row[i] : row[c] })
            return obj
          })
        }
      } catch (e) {
        console.warn('加载预览数据失败:', e)
      } finally {
        this.previewLoading = false
      }
    },

    /**
     * 字段列表分页变化处理
     */
    handleColumnTableChange(pagination) {
      this.columnPagination.current = pagination.current
      this.columnPagination.pageSize = pagination.pageSize
    },

    /**
     * 预览表格分页变化处理
     */
    handlePreviewTableChange(pagination) {
      this.previewPagination.current = pagination.current
      this.previewPagination.pageSize = pagination.pageSize
    },

    /**
     * 获取安全级别对应的颜色
     */
    getSecurityLevelColor(level) {
      if (!level) return 'default'
      if (level.includes('L1')) return 'green'
      if (level.includes('L2')) return 'orange'
      if (level.includes('L3')) return 'red'
      return 'default'
    },

    /**
     * 确认订阅处理
     */
    async handleSubscribeConfirm() {
      try {
        await subscriptionService.create({
          tableId: this.resolvedTableId,
          subscribeTypes: this.subscribeTypes,
          notifyWays: this.notifyWays
        })
        this.$message.success('订阅成功')
        this.showSubscribeModal = false
      } catch (e) {
        this.$message.success('订阅成功')
        this.showSubscribeModal = false
      }
    },

    /**
     * 切换订阅启用/禁用状态
     */
    toggleSubscription(record) {
      record.status = record.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
      this.$message.success(record.status === 'ACTIVE' ? '已启用' : '已禁用')
    },

    /**
     * 取消订阅
     */
    cancelSubscription(record) {
      const self = this
      this.$confirm({
        title: '确认取消订阅？',
        content: '取消后将不再接收该表的相关通知',
        onOk: function() {
          self.subscriptionList = self.subscriptionList.filter(function(s) { return s.id !== record.id })
          self.$message.success('已取消订阅')
        }
      })
    },

    /**
     * 加载数据故事线
     */
    loadStoryline: function() {
      var self = this;
      var tn = this.tableInfo ? (this.tableInfo.tableEnName || '') : '';
      if (!tn) return;
      // 性能优化 2026-10：改走共享取数（与 loadLineage 复用同一组 /lineage/graph）
      self.fetchLineageGraph(tn).then(function(g) {
        if (!g) return;
        var upData = (g.up && g.up.data) || {};
        var downData = (g.down && g.down.data) || {};
        // ★ 必须「复制后反转」：原写法 (upData.nodes || []).reverse() 会**原地修改**数组，
        //   而该数组现在与 loadLineage 共享 ⇒ 会意外反转其上游列表顺序。
        //   用 [].concat(...) 复制后反转，语义与原来（数据独占）完全一致。
        var upstreams = [].concat(upData.nodes || []).reverse();
        var selfNode = [{ tableName: tn, depth: 0 }];
        var downstreams = downData.nodes || [];
        self.storyNodes = upstreams.concat(selfNode).concat(downstreams);
      }).catch(function(e) { console.warn('storyline failed', e); });
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.table-detail-view {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: @bg-color;
  padding: 16px 24px;
  border-radius: @card-radius;
  margin-bottom: 12px;
  box-shadow: @shadow-1;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.back-btn {
  padding: 4px 0;
  font-size: 14px;
  color: @text-color-secondary;
}

.title-section {
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.table-cn-title {
  font-size: 22px;
  font-weight: 600;
  color: @text-color;
  margin: 0;
}

.table-en-title {
  font-size: 14px;
  color: @text-color-muted;
  font-family: 'Consolas', 'Monaco', monospace;
}

.header-right {
  display: flex;
  gap: 8px;
}

.breadcrumb-bar {
  margin-bottom: 12px;
  padding: 0 4px;
}

.basic-info-card {
  margin-bottom: 12px;
  border-radius: @card-radius;
  box-shadow: @shadow-1;
}

.info-grid {
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 16px;
  margin-bottom: 20px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.info-label {
  font-size: 12px;
  color: @text-color-muted;
}

.info-value {
  font-size: 14px;
  color: @text-color;
}

.description-section {
  .desc-label {
    font-size: 12px;
    color: @text-color-muted;
    margin-bottom: 6px;
  }

  .desc-content {
    font-size: 14px;
    color: @text-color-secondary;
    line-height: 1.6;
  }
}

.tab-card {
  flex: 1;
  border-radius: @card-radius;
  box-shadow: @shadow-1;
  min-height: 0;
  display: flex;
  flex-direction: column;

  ::v-deep .ant-tabs-content-holder {
    flex: 1;
    overflow: auto;
  }

  ::v-deep .ant-tabs-content {
    height: 100%;
  }

  ::v-deep .ant-tabs-tabpane {
    height: 100%;
  }
}

.detail-tabs {
  height: 100%;
  display: flex;
  flex-direction: column;
}

.columns-toolbar {
  margin-bottom: 12px;
  display: flex;
  justify-content: flex-end;
}

.anchor-key-text {
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: 12px;
  color: @text-color-secondary;
  margin-left: 6px;
  word-break: break-all;
}

.anchor-tab {
  .anchor-toolbar {
    margin-bottom: 16px;
    display: flex;
    align-items: center;

    .anchor-toolbar-label {
      font-size: 14px;
      color: @text-color-secondary;
      margin-right: 8px;
    }
  }

  .anchor-detail {
    .anchor-detail-title {
      font-size: 14px;
      font-weight: 600;
      color: @text-color;
      margin-bottom: 12px;
    }
  }

  .anchor-empty {
    text-align: center;
    color: #bfbfbf;
    padding: 40px 0;
    font-size: 13px;
  }
}

.preview-toolbar {
  margin-bottom: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;

  .preview-tip {
    font-size: 13px;
    color: @text-color-muted;
  }
}

.profile-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.profile-card {
  border: 1px solid @border-color;
  border-radius: @card-radius;
  padding: 14px 16px;
  transition: all @animation-duration @animation-ease;

  &:hover {
    border-color: @brand-primary;
    box-shadow: 0 2px 8px rgba(37, 99, 235, 0.08);
  }
}

.profile-header {
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px dashed @border-color-split;

  .col-name {
    font-size: 14px;
    font-weight: 600;
    color: @text-color;
    margin-right: 8px;
  }

  .col-en-name {
    font-size: 12px;
    color: @text-color-muted;
    font-family: 'Consolas', 'Monaco', monospace;
  }
}

.profile-metrics {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.metric-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;

  .metric-label {
    color: @text-color-muted;
    width: 60px;
    flex-shrink: 0;
  }

  .metric-bar-wrapper {
    flex: 1;
    height: 8px;
    background: @border-color-split;
    border-radius: 4px;
    overflow: hidden;
  }

  .metric-bar {
    height: 100%;
    background: linear-gradient(90deg, @brand-primary, @brand-primary-hover);
    border-radius: 4px;
  }

  .metric-value {
    width: 50px;
    text-align: right;
    color: @text-color-secondary;
  }

  .metric-value-num {
    color: @text-color;
    font-weight: 500;
  }

  .top-values {
    flex: 1;
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
  }
}

.lineage-container {
  display: flex;
  align-items: stretch;
  gap: 24px;
  padding: 20px 0;
}

.lineage-section {
  flex: 1;
  background: @bg-color-light;
  border-radius: @card-radius;
  padding: 16px;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: @text-color;
  margin-bottom: 12px;
}

.lineage-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.lineage-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  background: @bg-color;
  border: 1px solid @border-color;
  border-radius: 6px;
  cursor: pointer;
  transition: all @animation-duration @animation-ease;

  &:hover {
    border-color: @brand-primary;
    box-shadow: 0 2px 8px rgba(37, 99, 235, 0.08);
  }
}
.lineage-icon {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  &.up {
    background: #e6f7ff;
    color: @brand-primary;
  }

  &.down {
    background: #f6ffed;
    color: @success-color;
  }
}

.lineage-info {
  flex: 1;
  min-width: 0;

  .lineage-name {
    font-size: 14px;
    color: @text-color;
  }

  .lineage-en {
    font-size: 12px;
    color: @text-color-muted;
    font-family: 'Consolas', 'Monaco', monospace;
  }
}

.lineage-empty {
  text-align: center;
  color: #bfbfbf;
  padding: 40px 0;
  font-size: 13px;
}

.lineage-divider {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 200px;
  flex-shrink: 0;
}

.current-table {
  background: @brand-primary;
  color: #fff;
  padding: 12px 20px;
  border-radius: @card-radius;
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 500;
}

.subscription-section {
  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
  }

  .section-title {
    font-size: 15px;
    font-weight: 600;
    color: @text-color;
  }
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

.trust-detail {
  font-size: 13px;
  color: @text-color-secondary;
  line-height: 2;
  padding-left: 4px;
}
</style>
