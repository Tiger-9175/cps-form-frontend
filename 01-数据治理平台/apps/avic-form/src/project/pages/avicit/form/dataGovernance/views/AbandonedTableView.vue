<!--
  废弃表识别页面视图组件
  功能：
    1. 展示数据库中识别出的废弃/长期未访问表清单
    2. 支持按表空间筛选、风险评分排序
    3. 显示风险评分（红/橙/蓝三色）和确认状态
    4. 支持确认废弃/恢复操作
    5. 支持分页，避免数据量大时页面无限拉伸
  样式规范：航枢设计令牌（@brand-primary / @bg-color-light / @card-radius / @shadow-1）

  ============================================================
  ★ 当前状态（2026-11-13 登记）：页面已就绪，**未挂菜单**
  ------------------------------------------------------------
  原因：后端尚无对应接口（/abandoned-tables 系列），挂上菜单会 404。
  该页面的数据判据需要：DG_TABLE_ACCESS_STATS（访问统计）+ 未访问天数阈值。

  待办（补后端后再上线）：
    1. 新增 Controller：GET /abandoned-tables（分页 + 表空间/风险等级筛选）
    2. 判据：最后访问时间超过 N 天 且 无下游血缘 且 无质量规则绑定
    3. 确认/恢复操作：POST /abandoned-tables/{id}/confirm | /restore
    4. 挂到「资产目录 → 资产运营」分组下
  在此之前保留本文件，避免重复开发；mock 加载器（mock/index.js: 'AbandonedTableView'）
  仍保留，可用于无后端时的界面预览。
  ============================================================
-->
<template>
  <div class="abandoned-table-view">
    <!-- 操作栏 -->
    <div class="page-section-actions">
      <a-button type="primary" size="small" @click="loadData" :loading="loading">
        <a-icon type="reload" /> 刷新
      </a-button>
    </div>

    <!-- 统计卡片 -->
    <div class="stats-row">
      <a-card :bordered="false" class="stat-card stat-card--red">
        <a-statistic title="高风险" :value="stats.high" :value-style="{ color: '#EF4444' }">
          <template #prefix><a-icon type="warning" style="color:#EF4444" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" class="stat-card stat-card--orange">
        <a-statistic title="中风险" :value="stats.medium" :value-style="{ color: '#F59E0B' }">
          <template #prefix><a-icon type="exclamation-circle" style="color:#F59E0B" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" class="stat-card stat-card--blue">
        <a-statistic title="低风险" :value="stats.low" :value-style="{ color: '#2563EB' }">
          <template #prefix><a-icon type="info-circle" style="color:#2563EB" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" class="stat-card stat-card--green">
        <a-statistic title="已确认废弃" :value="stats.confirmed" :value-style="{ color: '#059669' }">
          <template #prefix><a-icon type="check-circle" style="color:#059669" /></template>
        </a-statistic>
      </a-card>
      <a-card :bordered="false" class="stat-card stat-card--gray">
        <a-statistic title="候选总数" :value="stats.total" :value-style="{ color: '#475569' }">
          <template #prefix><a-icon type="database" style="color:#475569" /></template>
        </a-statistic>
      </a-card>
    </div>

    <!-- 筛选工具栏 -->
    <a-card :bordered="false" size="small" class="filter-card">
      <a-row type="flex" align="middle" :gutter="12">
        <a-col>
          <span class="filter-label">表空间：</span>
          <a-select
            v-model="tspace"
            placeholder="全部表空间"
            style="width:200px;"
            allowClear
            @change="onFilterChange"
          >
            <a-select-option v-for="t in tablespaceList" :key="t" :value="t">{{ t }}</a-select-option>
          </a-select>
        </a-col>
        <a-col>
          <span class="filter-label">风险等级：</span>
          <a-radio-group v-model="riskFilter" @change="onFilterChange" button-style="solid" size="small">
            <a-radio-button value="">全部</a-radio-button>
            <a-radio-button value="high">高风险</a-radio-button>
            <a-radio-button value="medium">中风险</a-radio-button>
            <a-radio-button value="low">低风险</a-radio-button>
          </a-radio-group>
        </a-col>
        <a-col>
          <span class="filter-label">状态：</span>
          <a-radio-group v-model="statusFilter" @change="onFilterChange" button-style="solid" size="small">
            <a-radio-button value="">全部</a-radio-button>
            <a-radio-button value="PENDING">待确认</a-radio-button>
            <a-radio-button value="CONFIRMED">已确认</a-radio-button>
          </a-radio-group>
        </a-col>
        <a-col flex="auto" style="text-align:right;">
          <span class="result-count">共 {{ filteredList.length }} 个候选</span>
        </a-col>
      </a-row>
    </a-card>

    <!-- 废弃表清单 -->
    <a-card :bordered="false" size="small" class="table-card">
      <vxe-table
        :data="pagedList"
        size="small"
        width="100%"
        max-height="520"
        show-overflow="title"
        :row-config="{ isHover: true }"
      >
        <vxe-column field="tableName" title="表名" min-width="180">
          <template #default="{ row }">
            <span class="table-name-cell">{{ row.tableName }}</span>
          </template>
        </vxe-column>
        <vxe-column field="tablespace" title="表空间" width="140">
          <template #default="{ row }">
            <a-tag color="blue">{{ row.tablespace }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="numRows" title="数据量" width="120" align="right">
          <template #default="{ row }">
            <span class="num-cell">{{ formatNumber(row.numRows) }}</span>
          </template>
        </vxe-column>
        <vxe-column field="lastAnalyzed" title="最后分析" width="130" />
        <vxe-column field="riskScore" title="风险评分" width="110" align="center" sortable>
          <template #default="{ row }">
            <a-tag :color="getRiskColor(row.riskScore)" class="risk-tag">
              <a-icon :type="getRiskIcon(row.riskScore)" style="margin-right:2px;" />
              {{ row.riskScore }}
            </a-tag>
          </template>
        </vxe-column>
        <vxe-column field="confirmStatus" title="状态" width="100" align="center">
          <template #default="{ row }">
            <a-badge
              :status="row.confirmStatus === 'CONFIRMED' ? 'success' : 'processing'"
              :text="row.confirmStatus === 'CONFIRMED' ? '已确认' : '待确认'"
            />
          </template>
        </vxe-column>
        <vxe-column title="废弃原因" min-width="280" show-overflow="title">
          <template #default="{ row }">
            <span v-if="row.reason1" class="reason-item">
              <a-icon type="close-circle" style="color:#EF4444;margin-right:4px;" />{{ row.reason1 }}
            </span>
            <span v-if="row.reason2" class="reason-item">
              <a-icon type="close-circle" style="color:#EF4444;margin-right:4px;" />{{ row.reason2 }}
            </span>
            <span v-if="row.reason3" class="reason-item">
              <a-icon type="close-circle" style="color:#EF4444;margin-right:4px;" />{{ row.reason3 }}
            </span>
            <span v-if="!row.reason1 && !row.reason2 && !row.reason3" style="color:#94A3B8;">--</span>
          </template>
        </vxe-column>
        <vxe-column field="description" title="说明" min-width="180" show-overflow="title" />
        <vxe-column title="操作" width="200" fixed="right">
          <template #default="{ row }">
            <a-space>
              <a-button
                size="small"
                type="primary"
                ghost
                v-if="row.confirmStatus === 'PENDING'"
                @click="confirmAbandon(row)"
              >
                <a-icon type="check" />确认
              </a-button>
              <a-button
                size="small"
                v-if="row.confirmStatus === 'CONFIRMED'"
                @click="restoreTable(row)"
              >
                <a-icon type="undo" />恢复
              </a-button>
              <a-button size="small" type="link" @click="viewDetail(row)">
                <a-icon type="eye" />详情
              </a-button>
            </a-space>
          </template>
        </vxe-column>
      </vxe-table>

      <!-- 分页器：所有统计报表统一显示分页器 -->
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

    <!-- 详情弹窗 -->
    <a-modal
      :visible="detailVisible"
      title="废弃表详情"
      @cancel="detailVisible = false"
      :footer="null"
      width="640px"
    >
      <a-descriptions v-if="currentRow" :column="2" bordered size="small">
        <a-descriptions-item label="表名">{{ currentRow.tableName }}</a-descriptions-item>
        <a-descriptions-item label="表空间">{{ currentRow.tablespace }}</a-descriptions-item>
        <a-descriptions-item label="数据量">{{ formatNumber(currentRow.numRows) }}</a-descriptions-item>
        <a-descriptions-item label="风险评分">
          <a-tag :color="getRiskColor(currentRow.riskScore)">{{ currentRow.riskScore }}</a-tag>
        </a-descriptions-item>
        <a-descriptions-item label="最后分析">{{ currentRow.lastAnalyzed }}</a-descriptions-item>
        <a-descriptions-item label="创建时间">{{ currentRow.createTime }}</a-descriptions-item>
        <a-descriptions-item label="确认状态">
          <a-badge
            :status="currentRow.confirmStatus === 'CONFIRMED' ? 'success' : 'processing'"
            :text="currentRow.confirmStatus === 'CONFIRMED' ? '已确认废弃' : '待确认'"
          />
        </a-descriptions-item>
        <a-descriptions-item label="最后访问">{{ currentRow.lastAccessTime || '--' }}</a-descriptions-item>
        <a-descriptions-item label="废弃原因" :span="2">
          <div v-if="currentRow.reason1"><a-icon type="close-circle" style="color:#EF4444;margin-right:6px;" />{{ currentRow.reason1 }}</div>
          <div v-if="currentRow.reason2" style="margin-top:4px;"><a-icon type="close-circle" style="color:#EF4444;margin-right:6px;" />{{ currentRow.reason2 }}</div>
          <div v-if="currentRow.reason3" style="margin-top:4px;"><a-icon type="close-circle" style="color:#EF4444;margin-right:6px;" />{{ currentRow.reason3 }}</div>
        </a-descriptions-item>
        <a-descriptions-item label="说明" :span="2">{{ currentRow.description || '--' }}</a-descriptions-item>
      </a-descriptions>
    </a-modal>
  </div>
</template>

<script>
import { get, post } from '../utils/request'

export default {
  name: 'AbandonedTableView',
  components: {},
  data: function() {
    return {
      // 全量废弃表列表
      list: [],
      // 加载状态
      loading: false,
      // 表空间筛选
      tspace: '',
      // 表空间列表
      tablespaceList: [],
      // 风险等级筛选
      riskFilter: '',
      // 确认状态筛选
      statusFilter: '',
      // 分页参数
      pageNum: 1,
      pageSize: 10,
      // 详情弹窗
      detailVisible: false,
      currentRow: null
    }
  },
  computed: {
    /**
     * 按筛选条件过滤后的列表（未分页）
     */
    filteredList: function() {
      var result = this.list
      // 表空间筛选
      if (this.tspace) {
        result = result.filter(function(t) { return t.tablespace === this.tspace }.bind(this))
      }
      // 风险等级筛选
      if (this.riskFilter === 'high') {
        result = result.filter(function(t) { return t.riskScore >= 80 })
      } else if (this.riskFilter === 'medium') {
        result = result.filter(function(t) { return t.riskScore >= 60 && t.riskScore < 80 })
      } else if (this.riskFilter === 'low') {
        result = result.filter(function(t) { return t.riskScore < 60 })
      }
      // 确认状态筛选
      if (this.statusFilter) {
        result = result.filter(function(t) { return t.confirmStatus === this.statusFilter }.bind(this))
      }
      // 按风险评分降序
      return result.slice().sort(function(a, b) { return b.riskScore - a.riskScore })
    },
    /**
     * 当前页展示的列表
     */
    pagedList: function() {
      var startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredList.slice(startIdx, startIdx + this.pageSize)
    },
    /**
     * 统计信息
     */
    stats: function() {
      return {
        total: this.list.length,
        high: this.list.filter(function(t) { return t.riskScore >= 80 }).length,
        medium: this.list.filter(function(t) { return t.riskScore >= 60 && t.riskScore < 80 }).length,
        low: this.list.filter(function(t) { return t.riskScore < 60 }).length,
        confirmed: this.list.filter(function(t) { return t.confirmStatus === 'CONFIRMED' }).length
      }
    }
  },
  mounted: function() {
    this.loadData()
    this.loadTablespaces()
  },
  methods: {
    /**
     * 加载废弃表候选（GET /abandoned-tables）
     */
    loadData: function() {
      var self = this
      self.loading = true
      try {
        var params = {}
        if (self.tspace) params.tablespace = self.tspace
        get('/abandoned-tables', params).then(function(r) {
          self.list = r.data || []
          self.pageNum = 1
        }).catch(function() {
          self.list = []
        }).then(function() {
          self.loading = false
        })
      } finally {
        self.loading = false
      }
    },
    /**
     * 加载表空间列表（GET /schema/tree）
     */
    loadTablespaces: function() {
      var self = this
      get('/schema/tree').then(function(r) {
        self.tablespaceList = (r.data || []).map(function(n) { return n.name })
      }).catch(function() {
        self.tablespaceList = []
      })
    },
    /**
     * 筛选条件变化时重置页码并重新加载（生产模式）
     */
    onFilterChange: function() {
      this.pageNum = 1
      this.loadData()
    },
    /**
     * 分页页码变化
     */
    onPageChange: function(page, pageSize) {
      this.pageNum = page
      this.pageSize = pageSize
    },
    /**
     * 分页每页条数变化
     */
    onSizeChange: function(current, size) {
      this.pageNum = 1
      this.pageSize = size
    },
    /**
     * 获取风险评分对应颜色
     */
    getRiskColor: function(score) {
      if (score >= 80) return 'red'
      if (score >= 60) return 'orange'
      return 'blue'
    },
    /**
     * 获取风险评分对应图标
     */
    getRiskIcon: function(score) {
      if (score >= 80) return 'warning'
      if (score >= 60) return 'exclamation-circle'
      return 'info-circle'
    },
    /**
     * 格式化数字（千分位）
     */
    formatNumber: function(num) {
      if (num == null) return '--'
      return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    },
    /**
     * 确认废弃
     */
    confirmAbandon: function(row) {
      var self = this
      this.$confirm({
        title: '确认废弃',
        content: '确认将表 ' + row.tableName + ' 标记为废弃吗？废弃后可恢复。',
        okText: '确认废弃',
        cancelText: '取消',
        onOk: function() {
          post('/abandoned-tables/' + row.id + '/confirm').then(function() {
            self.$message.success('已确认废弃：' + row.tableName)
            self.loadData()
          }).catch(function() {
            self.$message.error('操作失败')
          })
        }
      })
    },
    /**
     * 恢复表
     */
    restoreTable: function(row) {
      var self = this
      this.$confirm({
        title: '恢复表',
        content: '确认恢复表 ' + row.tableName + ' 吗？恢复后将从废弃候选中移除。',
        okText: '确认恢复',
        cancelText: '取消',
        onOk: function() {
          post('/abandoned-tables/' + row.id + '/restore').then(function() {
            self.$message.success('已恢复：' + row.tableName)
            self.loadData()
          }).catch(function() {
            self.$message.error('操作失败')
          })
        }
      })
    },
    /**
     * 查看详情
     */
    viewDetail: function(row) {
      this.currentRow = row
      this.detailVisible = true
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.abandoned-table-view {
  padding: @space-lg;
}

/* 统计卡片行 */
.stats-row {
  display: flex;
  gap: @space-md;
  margin-bottom: @space-lg;
  flex-wrap: wrap;
}

/* 筛选工具栏 */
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

/* 表格卡片 */
.table-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

.table-name-cell {
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-family: @font-family-data;
}

.num-cell {
  color: @text-color-secondary;
  font-family: @font-family-data;
}

.risk-tag {
  font-weight: @font-weight-semibold;
  font-family: @font-family-data;
}

.reason-item {
  display: inline-block;
  margin-right: @space-sm;
  color: @text-color-secondary;
  font-size: @font-size-body;
}

/* vxe-table 表头样式（设计令牌） */
.abandoned-table-view ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.abandoned-table-view ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}

.abandoned-table-view ::v-deep .vxe-table .vxe-header--column .vxe-cell {
  font-weight: @font-weight-semibold;
}
</style>
