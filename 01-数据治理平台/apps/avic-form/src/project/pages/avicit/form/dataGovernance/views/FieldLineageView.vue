<!--
  字段级血缘分析视图组件
  功能：
    1. 提供字段级血缘的业务说明（构建策略、查询方式、影响预测）
    2. 支持表空间→表→字段二级联动选择
    3. 构建字段血缘（三层策略：FK约束解析 → 命名推断 → 表关系展开）
    4. 字段级上下游血缘查询
    5. 字段变更影响预测（类型变更/删除/重命名）
    6. 预测审批记录管理
-->
<template>
<div class="field-lineage-view"><!-- 业务说明面板 -->
  <div class="business-intro-panel glass-effect">
    <div class="panel-header">
      <a-icon type="info-circle" class="panel-icon" />
      <span>业务说明</span>
    </div>
    <div class="intro-content">
      <a-row :gutter="16">
        <a-col :span="8">
          <div class="intro-item">
            <div class="intro-title"><a-icon type="build" /> 构建策略</div>
            <div class="intro-text">
              字段级血缘通过三层策略自动构建：
              <ol>
                <li><a-tag color="green">FK约束</a-tag> 解析数据库外键约束（置信度 0.95）</li>
              <li><a-tag color="blue">命名推断</a-tag> 按 _ID 后缀推断外键关系（置信度 0.7）</li>
            <li><a-tag color="orange">表关系展开</a-tag> 基于"关联配置"中已审批的关系（置信度 0.85）</li>
        </ol>
      </div>
    </div>
  </a-col>
  <a-col :span="8">
    <div class="intro-item">
      <div class="intro-title"><a-icon type="search" /> 查询方式</div>
      <div class="intro-text">
        <p>选择表空间 → 选择表 → 选择字段后，按"上游/下游"方向查询字段级血缘链路。</p>
        <p>结果展示每一跳的表名、字段名、深度、关系类型（FK/IMPLICIT/DERIVED）和置信度。</p>
      </div>
    </div>
  </a-col>
  <a-col :span="8">
    <div class="intro-item">
      <div class="intro-title"><a-icon type="warning" /> 影响预测</div>
      <div class="intro-text">
        <p>针对字段变更（类型变更/删除/重命名），基于 BFS 下游遍历预测影响范围：</p>
        <ul>
          <li>风险等级：HIGH（≥5个字段或删除字段）/ MEDIUM（≥2个）/ LOW</li>
          <li>预测结果可审批，支持"批准/拒绝"</li>
        </ul>
      </div>
    </div>
  </a-col>
</a-row>
</div>
</div>

<!-- 构建操作区 -->
<div class="build-section">
  <a-button type="primary" @click="doBuild" :loading="building">
    <a-icon type="build" /> 构建字段血缘
  </a-button>
  <span v-if="buildResult" class="build-result">
    <a-tag color="green">FK: {{ buildResult.fkParsed || 0 }}</a-tag>
  <a-tag color="blue">推断: {{ buildResult.namingInferred || 0 }}</a-tag>
<a-tag color="orange">展开: {{ buildResult.expanded || 0 }}</a-tag>
</span>
</div>

<!-- 查询区：表空间→表→字段二级联动 -->
<div class="query-section">
  <a-row :gutter="8">
    <a-col :span="6">
      <a-select
        v-model="queryTablespace"
        placeholder="选择表空间"
        style="width:100%"
        allow-clear
        @change="onTablespaceChange"
        >
        <a-select-option v-for="ts in tablespaceList" :key="ts" :value="ts">{{ ts }}</a-select-option>
    </a-select>
  </a-col>
  <a-col :span="6">
    <a-select
      v-model="queryTable"
      placeholder="选择表"
      style="width:100%"
      show-search
      :filter-option="false"
      :loading="tableSearchLoading"
      @search="onTableSearch"
      @change="onTableChange"
      >
      <a-select-option v-for="t in filteredTableList" :key="t" :value="t">{{ t }}</a-select-option>
  </a-select>
</a-col>
<a-col :span="6">
  <a-select
    v-model="queryColumn"
    placeholder="选择字段"
    style="width:100%"
    show-search
    :filter-option="filterOption"
    >
    <a-select-option v-for="c in filteredColumnList" :key="c.columnName" :value="c.columnName">
    {{ c.columnName }} <span class="column-type">({{ c.dataType }})</span>
  </a-select-option>
</a-select>
</a-col>
<a-col :span="3">
  <a-select v-model="queryDirection" style="width:100%">
    <a-select-option value="downstream">下游</a-select-option>
  <a-select-option value="upstream">上游</a-select-option>
</a-select>
</a-col>
<a-col :span="3">
  <a-button type="primary" @click="doQuery" :loading="loading" style="width:100%">
    <a-icon type="search" /> 查询
  </a-button>
</a-col>
</a-row>
</div>

<!-- 血缘链路结果区 -->
<a-card title="血缘链路" size="small" class="result-card" v-if="lineageList.length || queried">
  <div slot="extra">
    <span class="result-summary">共 {{ lineageList.length }} 条血缘记录</span>
  </div>
  <a-empty v-if="!lineageList.length && queried" description="未找到字段级血缘关系，请先构建" />
    <vxe-table
      v-else
      :data="lineageList"
      size="small"
      max-height="400"
      border
      stripe
      :row-config="{ isHover: true }"
      >
      <vxe-column field="tableName" title="表名" min-width="140">
      <template #default="{ row }">
        <span class="table-name-cell">{{ row.tableName }}</span>
        <br>
        <a-tag v-if="row.tablespace && row.tablespace !== 'UNKNOWN' && row.tablespace !== '-'" :color="getTablespaceColor(row.tablespace)">{{ row.tablespace }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="columnName" title="字段名" min-width="140">
          <template #default="{ row }">
            <span class="column-name-cell">{{ row.columnName }}</span>
            <br>
            <span class="column-type">{{ row.dataType || '' }}</span>
          </template>
        </vxe-column>
        <vxe-column field="anchorKey" title="字段锚点" min-width="200">
          <template #default="{ row }">
            <a-tag :class="row.anchorRegistered ? 'anchor-tag-registered' : 'anchor-tag-pending'">{{ row.anchorRegistered ? '已登记' : '未登记' }}</a-tag>
            <span v-if="row.anchorKey" class="anchor-key-text" :title="row.anchorKey">{{ row.anchorKey }}</span>
          </template>
        </vxe-column>
        <vxe-column field="depth" title="深度" width="70" align="center" />
        <vxe-column field="relationType" title="关系类型" width="110" align="center">
          <template #default="{ row }">
            <a-tag :color="getRelationTypeColor(row.relationType)">{{ row.relationType }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="confidence" title="置信度" width="100" align="center">
          <template #default="{ row }">
            <a-progress
              :percent="Math.round((row.confidence || 0) * 100)"
              size="small"
              :stroke-color="getConfidenceColor(row.confidence)"
            />
          </template>
        </vxe-column>
      </vxe-table>
    </a-card>

    <!-- 影响预测区 -->
    <a-card title="影响预测" size="small" class="result-card" v-if="lineageList.length">
      <a-row :gutter="8" style="margin-bottom:12px;">
        <a-col :span="6">
          <a-select v-model="predictChangeType" placeholder="变更类型" style="width:100%">
            <a-select-option value="MODIFY_TYPE">类型变更</a-select-option>
            <a-select-option value="DROP_COLUMN">删除字段</a-select-option>
            <a-select-option value="RENAME_COLUMN">重命名字段</a-select-option>
          </a-select>
        </a-col>
        <a-col :span="4">
          <a-button type="primary" @click="doPredict" :loading="predicting" style="width:100%">
            <a-icon type="warning" /> 影响评估
          </a-button>
        </a-col>
      </a-row>

      <div v-if="prediction" class="prediction-result">
        <a-alert :type="alertType" show-icon>
          <div slot="message">
            <a-tag :color="prediction.impactLevel === 'HIGH' ? 'red' : prediction.impactLevel === 'MEDIUM' ? 'orange' : 'blue'">
              {{ prediction.impactLevel }} 风险
            </a-tag>
            影响 {{ prediction.affectedTables || 0 }} 张表 {{ prediction.affectedFields || 0 }} 个字段 | 最大深度 {{ prediction.maxDepth || 0 }}
          </div>
          <div slot="description">{{ prediction.suggestion }}</div>
        </a-alert>

        <vxe-table
          v-if="prediction.affectedList && prediction.affectedList.length"
          :data="prediction.affectedList"
          size="small"
          max-height="200"
          style="margin-top:8px;"
          border
          stripe
        >
          <vxe-column field="tableName" title="受影响表" min-width="140" />
          <vxe-column field="columnName" title="受影响字段" min-width="140" />
          <vxe-column field="depth" title="深度" width="70" align="center" />
          <vxe-column field="relationType" title="类型" width="90" align="center">
            <template #default="{ row }">
              <a-tag :color="getRelationTypeColor(row.relationType)">{{ row.relationType }}</a-tag>
            </template>
          </vxe-column>
        </vxe-table>
      </div>
    </a-card>

    <!-- 预测审批记录区 -->
    <a-card title="预测审批记录" size="small" class="result-card">
      <div slot="extra">
        <a-radio-group v-model="filterStatus" size="small" @change="loadPredictions">
          <a-radio-button value="">全部</a-radio-button>
          <a-radio-button value="PENDING">待处理</a-radio-button>
          <a-radio-button value="NOTIFIED">已通知</a-radio-button>
          <a-radio-button value="APPROVED">已批准</a-radio-button>
          <a-radio-button value="REJECTED">已拒绝</a-radio-button>
        </a-radio-group>
      </div>
      <vxe-table :data="predictionList" size="small" max-height="300" border stripe>
        <vxe-column field="sourceTable" title="源表" min-width="130" />
        <vxe-column field="sourceColumn" title="源字段" min-width="120" />
        <vxe-column field="impactTable" title="受影响表" min-width="130" />
        <vxe-column field="impactColumn" title="受影响字段" min-width="120" />
        <vxe-column field="changeType" title="变更类型" width="110" align="center">
          <template #default="{ row }">
            <a-tag :color="getChangeTypeColor(row.changeType)">{{ getChangeTypeText(row.changeType) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="impactLevel" title="风险" width="80" align="center">
          <template #default="{ row }">
            <a-tag :color="row.impactLevel === 'HIGH' ? 'red' : row.impactLevel === 'MEDIUM' ? 'orange' : 'blue'">
              {{ row.impactLevel }}
            </a-tag>
          </template>
        </vxe-column>
        <vxe-column field="status" title="状态" width="90" align="center">
          <template #default="{ row }">
            <a-tag :color="getPredictStatusColor(row.status)">{{ getPredictStatusText(row.status) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="predictTime" title="预测时间" width="150" />
        <vxe-column title="操作" width="140" align="center" fixed="right">
          <template #default="{ row }">
            <span v-if="row.status === 'PENDING' || row.status === 'NOTIFIED'">
              <a @click="doReview(row, 'approve')">批准</a>
              <a-divider type="vertical" />
              <a @click="doReview(row, 'reject')" style="color:#ff4d4f;">拒绝</a>
            </span>
            <span v-else style="color:#999;">-</span>
          </template>
        </vxe-column>
      </vxe-table>
    </a-card>
  </div>
</template>

<script>
import columnLineageService from '../data/columnLineageService'
import schemaService from '../data/schemaService'
import { TABLESPACE_COLORS } from '../utils/status-visual'

/** 关系类型 → 颜色映射 */
const RELATION_TYPE_COLORS = {
  FK: 'green',
  IMPLICIT: 'blue',
  DERIVED: 'orange'
}

/** 变更类型 → 颜色映射 */
const CHANGE_TYPE_COLORS = {
  MODIFY_TYPE: 'orange',
  DROP_COLUMN: 'red',
  RENAME_COLUMN: 'blue'
}

/** 变更类型 → 中文文本映射 */
const CHANGE_TYPE_TEXTS = {
  MODIFY_TYPE: '类型变更',
  DROP_COLUMN: '删除字段',
  RENAME_COLUMN: '重命名字段'
}

/** 预测状态 → 颜色映射 */
const PREDICT_STATUS_COLORS = {
  PENDING: 'orange',
  NOTIFIED: 'blue',
  APPROVED: 'green',
  REJECTED: 'red',
  REVIEWED: 'default'
}

/** 预测状态 → 中文文本映射 */
const PREDICT_STATUS_TEXTS = {
  PENDING: '待处理',
  NOTIFIED: '已通知',
  APPROVED: '已批准',
  REJECTED: '已拒绝',
  REVIEWED: '已审核'
}

export default {
  name: 'FieldLineageView',
  components: { },
  data() {
    return {
      // 查询条件
      queryTablespace: undefined,
      queryTable: undefined,
      queryColumn: undefined,
      queryDirection: 'downstream',
      // 表空间/表/字段数据（由 mock 加载器注入）
      tablespaceList: [],
      tableList: [],          // 真实模式当前表空间/搜索结果的表列表 [{ tableName, tablespace }]
      tableSearchLoading: false, // 表远程搜索加载中
      allColumns: {},          // 表名 → 字段列表 { 'FLIGHT_RECORD': [{ columnName, dataType, ... }] }
      // 查询结果
      lineageList: [],
      loading: false,
      queried: false,
      // 构建
      building: false,
      buildResult: null,
      // 影响预测
      predictChangeType: 'MODIFY_TYPE',
      predicting: false,
      prediction: null,
      // 审批记录
      filterStatus: '',
      predictionList: [],
      loadingPredictions: false
    }
  },
  computed: {
    /**
     * 按表空间过滤的表列表（二级联动）
     * 统一以 tableList 为数据源：真实模式按表空间/搜索按需加载；mock 模式由 allTables 派生
     */
    filteredTableList() {
      return this.tableList.map(t => t.tableName)
    },
    /**
     * 按表过滤的字段列表（三级联动）
     */
    filteredColumnList() {
      if (!this.queryTable) return []
      return this.allColumns[this.queryTable] || []
    },
    /**
     * 影响预测告警类型
     */
    alertType() {
      if (!this.prediction) return 'info'
      if (this.prediction.impactLevel === 'HIGH') return 'error'
      if (this.prediction.impactLevel === 'MEDIUM') return 'warning'
      return 'info'
    }
  },
  watch: {
    // 选表后懒加载该表字段列表
    queryTable(newVal) {
      if (newVal) this.loadColumnsForTable(newVal)
    }
  },
  mounted() {
    this.loadRealFilterData()
    this.loadPredictions()
  },
  methods: {
    /**
     * 真实模式下从后端加载表空间列表（表列表改为按表空间按需加载）
     */
    async loadRealFilterData() {
      try {
        this.tablespaceList = await schemaService.getTablespaces()
      } catch (e) {
        console.error('[FieldLineageView] 加载表空间列表失败', e)
      }
    },

    /**
     * 按表空间按需加载表列表（轻量端点，替代全量 getAllTables 本地过滤）
     * mock 模式从注入的 allTables 本地派生
     * @param {string} tablespace - 表空间名
     * @returns {Promise<void>} 无返回值
     */
    async loadTablesForTablespace(tablespace) {
      if (!tablespace) {
        this.tableList = []
        return
      }
      try {
        const list = await schemaService.getTableNames(tablespace)
        this.tableList = (list || []).map(t => ({
          tableName: t.tableName,
          tablespace: t.tablespace || tablespace
        }))
      } catch (e) {
        console.warn('[FieldLineageView] 加载表列表失败', e)
        this.tableList = []
      }
    },

    /**
     * 表下拉搜索（真实模式远程搜索，mock 模式本地过滤；输入≥2字符触发）
     * @param {string} keyword - 搜索关键词
     * @returns {Promise<void>} 无返回值
     */
    async onTableSearch(keyword) {
      const kw = (keyword || '').trim()
      if (kw.length < 2) {
        // 清空搜索时回退到当前表空间下的表列表
        if (this.queryTablespace) {
          this.loadTablesForTablespace(this.queryTablespace)
        } else {
          this.tableList = []
        }
        return
      }
      this.tableSearchLoading = true
      try {
        const list = await schemaService.searchTables(kw, this.queryTablespace)
        this.tableList = (list || []).map(t => ({
          tableName: t.tableName,
          tablespace: t.tablespace
        }))
      } catch (e) {
        this.tableList = []
      } finally {
        this.tableSearchLoading = false
      }
    },

    /**
     * 懒加载指定表的字段列表（写入 allColumns 供三级联动）
     */
    async loadColumnsForTable(tableName) {
      if (!tableName || (this.allColumns && this.allColumns[tableName])) return
      try {
        const cols = await schemaService.getColumns(tableName, this.queryTablespace)
        this.$set(this.allColumns, tableName, (cols || []).map(c => ({
          columnName: c.columnName || c.name,
          dataType: c.dataType || '',
          comments: c.comments
        })))
      } catch (e) {
        console.warn(`[FieldLineageView] 加载字段列表失败 ${tableName}`, e)
      }
    },

    /**
     * 下拉搜索过滤函数
     */
    filterOption(input, option) {
      return option.componentOptions.children[0].text.toLowerCase().indexOf(input.toLowerCase()) >= 0
    },

    /**
     * 表空间切换：清空表和字段选择，按需加载该空间下的表列表
     */
    onTablespaceChange() {
      this.queryTable = undefined
      this.queryColumn = undefined
      this.tableList = []
      if (this.queryTablespace) {
        this.loadTablesForTablespace(this.queryTablespace)
      }
    },

    /**
     * 表切换：清空字段选择，并回填表空间（远程搜索跨空间选中时保证字段加载正确）
     */
    onTableChange(value) {
      this.queryColumn = undefined
      const t = this.tableList.find(i => i.tableName === value)
      if (t && t.tablespace) {
        this.queryTablespace = t.tablespace
      }
    },

    /**
     * 构建字段血缘（三层策略）
     */
    async doBuild() {
      this.building = true
      try {
        const result = await columnLineageService.build()
        this.buildResult = result
        this.$message.success('构建完成：FK ' + (result.fkParsed || 0) + ' 条，推断 ' + (result.namingInferred || 0) + ' 条，展开 ' + (result.expanded || 0) + ' 条')
      } catch (e) {
        this.$message.error('构建失败')
      } finally {
        this.building = false
      }
    },

    /**
     * 查询字段血缘链路（上游/下游）
     */
    async doQuery() {
      if (!this.queryTable || !this.queryColumn) {
        this.$message.warning('请选择表和字段')
        return
      }
      this.loading = true
      this.queried = true
      try {
        this.lineageList = await columnLineageService.getLineage(
          this.queryTable,
          this.queryColumn,
          this.queryDirection,
          3
        )
      } catch (e) {
        this.lineageList = []
      } finally {
        this.loading = false
      }
    },

    /**
     * 影响预测
     */
    async doPredict() {
      if (!this.queryTable || !this.queryColumn) {
        this.$message.warning('请先选择表和字段')
        return
      }
      this.predicting = true
      try {
        this.prediction = await columnLineageService.predictImpact(
          this.queryTable,
          this.queryColumn,
          this.predictChangeType
        )
        this.$message.success('影响预测完成')
        this.loadPredictions()
      } catch (e) {
        this.$message.error('预测失败')
      } finally {
        this.predicting = false
      }
    },

    /**
     * 加载预测审批记录
     */
    async loadPredictions() {
      this.loadingPredictions = true
      try {
        const result = await columnLineageService.getPredictImpactPage(1, 50, this.filterStatus)
        this.predictionList = result.list || []
      } catch (e) {
        this.predictionList = []
      } finally {
        this.loadingPredictions = false
      }
    },

    /**
     * 审核预测记录
     */
    async doReview(row, action) {
      try {
        await columnLineageService.reviewPrediction(row.id, action)
        this.$message.success(action === 'approve' ? '已批准' : '已拒绝')
        this.loadPredictions()
      } catch (e) {
        this.$message.error('操作失败')
      }
    },

    // ===== 样式工具方法 =====

    getTablespaceColor(tablespace) {
      return TABLESPACE_COLORS[tablespace] || 'blue'
    },

    getRelationTypeColor(type) {
      return RELATION_TYPE_COLORS[type] || 'default'
    },

    getConfidenceColor(confidence) {
      if (confidence >= 0.85) return '#10B981'
      if (confidence >= 0.7) return '#F59E0B'
      return '#EF4444'
    },

    getChangeTypeColor(type) {
      return CHANGE_TYPE_COLORS[type] || 'default'
    },

    getChangeTypeText(type) {
      return CHANGE_TYPE_TEXTS[type] || type
    },

    getPredictStatusColor(status) {
      return PREDICT_STATUS_COLORS[status] || 'default'
    },

    getPredictStatusText(status) {
      return PREDICT_STATUS_TEXTS[status] || status
    }
  }
}
</script>

<style lang="less">
@import '../styles/variables.less';

.field-lineage-view {
  padding: @space-lg;
}

// 业务说明面板
.business-intro-panel {
  border: 1px solid @border-color;
  border-radius: @card-radius;
  background: @bg-color;
  box-shadow: @shadow-sm;
  margin-bottom: @space-md;
}
.panel-header {
  display: flex;
  align-items: center;
  gap: @space-sm;
  padding: 12px 16px;
  border-bottom: 1px solid @border-color-split;
  font-size: @font-size-h2;
  font-weight: @font-weight-semibold;
  color: @text-color;
  background: @bg-color-light;
  border-radius: @card-radius @card-radius 0 0;

  > span:first-of-type {
    padding-left: @space-sm;
    border-left: 3px solid @primary-color;
  }
}
.panel-icon {
  color: @primary-color;
  font-size: 18px;
}
.intro-content {
  padding: @space-lg;
}
.intro-item {
  height: 100%;
}
.intro-title {
  font-size: @font-size-body;
  font-weight: @font-weight-semibold;
  color: @text-color;
  margin-bottom: @space-sm;
  i {
    margin-right: 6px;
    color: @primary-color;
  }
}
.intro-text {
  font-size: @font-size-sm;
  color: @text-color-secondary;
  line-height: 1.6;
  p {
    margin-bottom: 6px;
  }
  ol, ul {
    padding-left: 20px;
    margin: 0;
    li {
      margin-bottom: 4px;
    }
  }
}

// 构建区
.build-section {
  display: flex;
  align-items: center;
  gap: @space-md;
  margin-bottom: @space-md;
}
.build-result {
  display: flex;
  gap: 6px;
}

// 查询区
.query-section {
  margin-bottom: @space-md;
}

// 结果卡片
.result-card {
  margin-bottom: @space-md;
  /deep/ .ant-card-head {
    min-height: 40px;
    padding: 0 12px;
  }
  /deep/ .ant-card-body {
    padding: 12px;
  }
}
.result-summary {
  font-size: @font-size-sm;
  color: @text-color-secondary;
}

// 表格单元格
.table-name-cell {
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}
.column-name-cell {
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
  color: @primary-color;
}
.column-type {
  font-size: @font-size-sm;
  color: @text-color-secondary;
}

.anchor-key-text {
  font-family: 'Consolas', 'Monaco', monospace;
  font-size: @font-size-sm;
  color: @text-color-secondary;
  margin-left: 6px;
  word-break: break-all;
}

// 预测结果
.prediction-result {
  margin-top: @space-sm;
}

::v-deep .ant-tag {
  margin-bottom: 2px;
  font-size: @font-size-sm;
}

/* 字段锚点 tag 配色："未登记"用高对比橙金色系，确保在浅色背景上清晰可读 */
.anchor-tag-pending.ant-tag {
  background: #fff7e6;
  border: 1px solid #ffd591;
  color: #ad6800;
  font-weight: 600;
}
/* "已登记"保留绿色语义，加深文字保证对比 */
.anchor-tag-registered.ant-tag {
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  color: #237804;
  font-weight: 600;
}
</style>
