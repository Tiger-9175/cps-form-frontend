<!--
  指标血缘追溯（IM-05/IM-07）
  功能：展示指标从业务定义到物理字段的完整血缘链路，支持下钻查看表结构和数据质量
-->
<template>
  <div class="indicator-lineage-view">
    <!-- 顶部：指标选择器 -->
    <div class="selector-bar">
      <span class="label">选择指标：</span>
      <a-select
        v-model="selectedIndicatorCode"
        show-search
        placeholder="搜索并选择指标..."
        style="width: 360px"
        :filter-option="filterIndicator"
        @change="handleIndicatorChange"
      >
        <a-select-option v-for="ind in indicatorList" :key="ind.indicatorCode" :value="ind.indicatorCode">
          [{{ ind.domain }}] {{ ind.indicatorName }} ({{ ind.indicatorCode }})
        </a-select-option>
      </a-select>
    </div>

    <!-- 覆盖度统计卡片 -->
    <a-row v-if="selectedIndicatorCode" :gutter="16" style="margin-top: 16px">
      <a-col :span="6">
        <a-card size="small">
          <a-statistic title="已定义指标数" :value="stats.definedCount" />
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card size="small">
          <a-statistic title="已关联口径数" :value="stats.caliberCount" />
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card size="small">
          <a-statistic title="已关联字段数" :value="stats.fieldCount" />
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card size="small">
          <a-statistic title="完整度" :value="stats.completeness" suffix="%" :value-style="{ color: stats.completeness >= 80 ? '#52c41a' : '#faad14' }" />
        </a-card>
      </a-col>
    </a-row>

    <!-- 主体：左侧血缘树 + 右侧节点详情 -->
    <div v-if="selectedIndicatorCode" class="lineage-body" style="margin-top: 16px">
      <div class="lineage-tree-panel">
        <div class="panel-header">
          <span class="panel-title">血缘链路</span>
        </div>
        <a-spin :spinning="lineageLoading">
          <a-tree
            v-if="lineageTree.length > 0"
            :tree-data="lineageTree"
            :default-expand-all="true"
            :selected-keys="selectedNodeKeys"
            @select="handleNodeSelect"
          >
            <template slot="title" slot-scope="{ title, icon }">
              <span class="tree-node">
                <a-icon :type="icon || 'file'" style="margin-right: 4px" />
                {{ title }}
              </span>
            </template>
          </a-tree>
          <a-empty v-else description="未找到血缘数据" />
        </a-spin>
      </div>

      <div class="lineage-detail-panel">
        <div v-if="selectedNode" class="detail-content">
          <div class="panel-header">
            <span class="panel-title">节点详情</span>
          </div>
          <a-descriptions size="small" bordered :column="1" style="margin-top: 12px">
            <a-descriptions-item label="节点类型">{{ selectedNode.nodeType }}</a-descriptions-item>
            <a-descriptions-item label="节点名称">{{ selectedNode.title }}</a-descriptions-item>
            <a-descriptions-item v-if="selectedNode.description" label="描述">{{ selectedNode.description }}</a-descriptions-item>
            <a-descriptions-item v-if="selectedNode.tableName" label="数据表">{{ selectedNode.tableName }}</a-descriptions-item>
            <a-descriptions-item v-if="selectedNode.fieldName" label="字段名">{{ selectedNode.fieldName }}</a-descriptions-item>
            <a-descriptions-item v-if="selectedNode.fieldType" label="字段类型">{{ selectedNode.fieldType }}</a-descriptions-item>
            <a-descriptions-item v-if="selectedNode.qualityStatus" label="数据质量状态">
              <a-badge
                :status="selectedNode.qualityStatus === '正常' ? 'success' : selectedNode.qualityStatus === '警告' ? 'warning' : 'error'"
                :text="selectedNode.qualityStatus"
              />
            </a-descriptions-item>
          </a-descriptions>

          <!-- 下钻表结构 -->
          <div v-if="selectedNode.tableName" style="margin-top: 16px">
            <h4 style="margin-bottom: 8px">表结构信息</h4>
            <a-table
              :columns="fieldColumns"
              :data-source="selectedNode.tableColumns || []"
              :row-key="r => r.fieldName"
              :pagination="false"
              size="small"
            />
          </div>
        </div>
        <a-empty v-else description="请选择血缘节点查看详情" style="margin-top: 80px" />
      </div>
    </div>

    <a-empty v-if="!selectedIndicatorCode" description="请先选择一个指标" style="margin-top: 60px" />
  </div>
</template>

<script>
import businessDomainService from '@projectPages/avicit/form/dataGovernance/data/businessDomainService'

const EMPTY_STATS = Object.freeze({ definedCount: 0, caliberCount: 0, fieldCount: 0, completeness: 0 })

export default {
  name: 'IndicatorLineage',
  data() {
    return {
      loading: true,
      indicatorList: [],
      lineageData: {},
      domainList: [],
      selectedIndicatorCode: undefined,
      lineageTree: [],
      lineageLoading: false,
      selectedNodeKeys: [],
      selectedNode: null,
      stats: Object.assign({}, EMPTY_STATS),
      fieldColumns: [
        { title: '字段名', dataIndex: 'fieldName', key: 'fieldName', width: 140 },
        { title: '字段类型', dataIndex: 'fieldType', key: 'fieldType', width: 100 },
        { title: '是否主键', dataIndex: 'isPk', key: 'isPk', width: 80 },
        { title: '描述', dataIndex: 'fieldDesc', key: 'fieldDesc' }
      ]
    }
  },
  mounted() {
    this.loadDomainList()
  },
  methods: {
    async loadDomainList() {
      try {
        const list = await businessDomainService.getList()
        this.domainList = (list || []).map(function(d) {
          return { name: d.name || '', code: d.code || '' }
        })
      } catch (e) {
        console.warn('[IndicatorLineage] 加载业务域列表失败，使用默认值:', e && e.message)
        this.domainList = []
      }
    },
    filterIndicator(input, option) {
      try {
        if (!input) return true
        var text = ''
        if (option && option.componentOptions && option.componentOptions.children && option.componentOptions.children[0]) {
          text = String(option.componentOptions.children[0].text || '').toLowerCase()
        } else if (option && option.attrs && option.attrs.label) {
          text = String(option.attrs.label || '').toLowerCase()
        }
        return text.indexOf(String(input).toLowerCase()) >= 0
      } catch (e) {
        console.warn('[IndicatorLineage] filterIndicator 异常:', e)
        return true
      }
    },
    handleIndicatorChange() {
      this.selectedNodeKeys = []
      this.selectedNode = null
      if (!this.selectedIndicatorCode) {
        this.lineageTree = []
        this.stats = Object.assign({}, EMPTY_STATS)
        return
      }
      this.lineageLoading = true
      try {
        var code = String(this.selectedIndicatorCode)
        var lineage = this.lineageData && this.lineageData[code]
        if (lineage && typeof lineage === 'object') {
          this.lineageTree = this.buildTree(lineage)
          this.stats = this._computeStats(lineage)
        } else {
          this.lineageTree = this._buildEmptyTree(code)
          this.stats = Object.assign({}, EMPTY_STATS)
        }
      } catch (e) {
        console.error('[IndicatorLineage] 构建血缘树异常:', e)
        this.lineageTree = []
        this.stats = Object.assign({}, EMPTY_STATS)
        this.$message && this.$message.warning('血缘数据解析异常，已显示空视图')
      } finally {
        this.lineageLoading = false
      }
    },
    _computeStats(lineage) {
      try {
        if (lineage.stats && typeof lineage.stats === 'object') {
          return Object.assign({}, EMPTY_STATS, lineage.stats)
        }
        var caliberCount = Array.isArray(lineage.calibers) ? lineage.calibers.length : 0
        var fieldCount = 0
        if (Array.isArray(lineage.calibers)) {
          lineage.calibers.forEach(function(cal) {
            if (Array.isArray(cal.tables)) {
              cal.tables.forEach(function(tbl) {
                if (Array.isArray(tbl.fields)) {
                  fieldCount += tbl.fields.length
                }
              })
            }
          })
        }
        var definedCount = lineage.indicatorCode ? 1 : 0
        var denom = Math.max(1, 1 + caliberCount + fieldCount)
        var numer = definedCount * 1 + caliberCount * 1 + fieldCount * 1
        var completeness = Math.min(100, Math.round((numer / denom) * 60 + 20))
        return {
          definedCount: definedCount,
          caliberCount: caliberCount,
          fieldCount: fieldCount,
          completeness: completeness
        }
      } catch (e) {
        console.warn('[IndicatorLineage] stats 计算异常，返回空值:', e)
        return Object.assign({}, EMPTY_STATS)
      }
    },
    _buildEmptyTree(code) {
      var self = this
      var ind = (self.indicatorList || []).find(function(i) { return String(i.indicatorCode) === String(code) }) || {}
      var title = '业务定义：' + (ind.bizDefinition || ind.indicatorName || '（未提供业务定义）')
      return [{
        key: 'def-empty-' + code,
        title: title,
        icon: 'file-text',
        nodeType: '业务定义',
        description: ind.bizDefinition || '',
        scopedSlots: { title: 'title' },
        children: [{
          key: 'cal-empty-warn-' + code,
          title: '计算口径：暂无口径配置',
          icon: 'exclamation-circle',
          nodeType: '提示',
          description: '请在"口径管理"页为该指标配置计算口径及关联元数据',
          scopedSlots: { title: 'title' },
          children: []
        }]
      }]
    },
    buildTree(lineage) {
      var tree = []
      if (!lineage) return tree
      var indicatorCode = String(lineage.indicatorCode || 'unknown')
      // 业务定义节点
      var defNode = {
        key: 'def-' + indicatorCode,
        title: '业务定义：' + (lineage.bizDefinition || lineage.indicatorName || '未命名指标'),
        icon: 'file-text',
        nodeType: '业务定义',
        description: lineage.bizDefinition || '',
        scopedSlots: { title: 'title' },
        children: []
      }
      // 计算口径节点
      var calibers = Array.isArray(lineage.calibers) ? lineage.calibers : []
      if (calibers.length === 0) {
        defNode.children.push({
          key: 'cal-empty-' + indicatorCode,
          title: '计算口径：（未配置口径）',
          icon: 'exclamation-circle',
          nodeType: '提示',
          description: '建议为指标配置至少一条计算口径，以便形成完整血缘链路',
          scopedSlots: { title: 'title' },
          children: []
        })
      } else {
        calibers.forEach(function(cal, calIdx) {
          if (!cal) return
          var calId = cal.id != null ? cal.id : ('idx-' + calIdx)
          var calNode = {
            key: 'cal-' + indicatorCode + '-' + calId,
            title: '计算口径：' + (cal.caliberName || '未命名口径'),
            icon: 'calculator',
            nodeType: '计算口径',
            description: cal.formula || '',
            scopedSlots: { title: 'title' },
            children: []
          }
          // 物理表节点
          var tables = Array.isArray(cal.tables) ? cal.tables : []
          if (tables.length === 0) {
            calNode.children.push({
              key: 'tbl-empty-' + indicatorCode + '-' + calId,
              title: '物理表：（未关联数据表）',
              icon: 'info-circle',
              nodeType: '提示',
              description: '在口径管理中点击"配置关联元数据"，选择涉及的表和字段',
              scopedSlots: { title: 'title' },
              children: []
            })
          } else {
            tables.forEach(function(tbl, tblIdx) {
              if (!tbl || !tbl.tableName) return
              var tblName = String(tbl.tableName)
              var tblNode = {
                key: 'tbl-' + indicatorCode + '-' + tblName + '-' + tblIdx,
                title: '物理表：' + tblName + (tbl.tableDesc ? '（' + tbl.tableDesc + '）' : ''),
                icon: 'table',
                nodeType: '物理表',
                tableName: tblName,
                description: tbl.tableDesc || '',
                tableColumns: Array.isArray(tbl.columns) ? tbl.columns : [],
                qualityStatus: tbl.qualityStatus || '正常',
                scopedSlots: { title: 'title' },
                children: []
              }
              // 物理字段节点
              var fields = Array.isArray(tbl.fields) ? tbl.fields : []
              if (fields.length === 0) {
                tblNode.children.push({
                  key: 'fld-empty-' + tblName,
                  title: '字段：（未选择具体字段）',
                  icon: 'info-circle',
                  nodeType: '提示',
                  description: '建议为该表选择口径涉及的具体字段',
                  tableName: tblName,
                  scopedSlots: { title: 'title' },
                  children: []
                })
              } else {
                fields.forEach(function(fld, fldIdx) {
                  if (!fld || !fld.fieldName) return
                  tblNode.children.push({
                    key: 'fld-' + tblName + '-' + fld.fieldName + '-' + fldIdx,
                    title: '字段：' + fld.fieldName + (fld.fieldType ? ' (' + fld.fieldType + ')' : ''),
                    icon: 'column-height',
                    nodeType: '物理字段',
                    fieldName: fld.fieldName,
                    fieldType: fld.fieldType || '',
                    description: fld.fieldDesc || '',
                    tableName: tblName,
                    qualityStatus: fld.qualityStatus || '正常',
                    scopedSlots: { title: 'title' },
                    children: []
                  })
                })
              }
              calNode.children.push(tblNode)
            })
          }
          defNode.children.push(calNode)
        })
      }
      tree.push(defNode)
      return tree
    },
    handleNodeSelect(keys, e) {
      try {
        if (!keys || keys.length === 0) {
          this.selectedNodeKeys = []
          this.selectedNode = null
          return
        }
        this.selectedNodeKeys = keys
        var dataRef = null
        if (e && e.node && e.node.dataRef) {
          dataRef = e.node.dataRef
        } else if (e && e.selectedNodes && e.selectedNodes[0] && e.selectedNodes[0].dataRef) {
          dataRef = e.selectedNodes[0].dataRef
        }
        if (dataRef) {
          this.selectedNode = {
            title: dataRef.title || '',
            nodeType: dataRef.nodeType || '',
            description: dataRef.description || '',
            tableName: dataRef.tableName || '',
            fieldName: dataRef.fieldName || '',
            fieldType: dataRef.fieldType || '',
            qualityStatus: dataRef.qualityStatus || '',
            tableColumns: Array.isArray(dataRef.tableColumns) ? dataRef.tableColumns : []
          }
        } else {
          this.selectedNode = null
        }
      } catch (err) {
        console.error('[IndicatorLineage] 节点选择异常:', err)
        this.selectedNode = null
      }
    }
  }
}
</script>

<style scoped>
.selector-bar {
  display: flex;
  align-items: center;
}
.selector-bar .label {
  font-weight: 600;
  margin-right: 8px;
}
.lineage-body {
  display: flex;
  gap: 16px;
}
.lineage-tree-panel {
  width: 320px;
  min-width: 320px;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  padding: 12px;
}
.lineage-tree-panel .panel-header,
.lineage-detail-panel .panel-header {
  font-weight: 600;
  padding-bottom: 8px;
  border-bottom: 1px solid #f0f0f0;
  margin-bottom: 4px;
}
.lineage-detail-panel {
  flex: 1;
  min-width: 0;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  padding: 12px;
}
.tree-node {
  font-size: 13px;
}
</style>
