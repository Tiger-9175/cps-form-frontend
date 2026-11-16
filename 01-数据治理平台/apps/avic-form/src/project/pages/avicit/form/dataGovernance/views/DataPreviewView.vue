<template>
  <div class="data-preview-page"><!-- 表选择区 -->
    <a-card :bordered="false" style="margin-top: 16px;" title="选择数据表">
      <a-row :gutter="16" align="middle">
        <a-col :span="10">
          <a-form-item label="Schema" :colon="false" style="margin-bottom: 0;">
            <a-input
              v-model="schemaName"
              placeholder="如 SCOTT、HR（可选）"
              allow-clear
            />
          </a-form-item>
        </a-col>
        <a-col :span="10">
          <a-form-item label="表名" :colon="false" style="margin-bottom: 0;">
            <a-input
              v-model="tableName"
              placeholder="输入表名，如 SYS_USER"
              allow-clear
            />
          </a-form-item>
        </a-col>
      </a-row>
    </a-card>

    <!-- 表信息 -->
    <a-card
      v-if="previewData.tableName"
      :bordered="false"
      style="margin-top: 16px;"
      title="表信息"
      size="small"
    >
      <a-descriptions :column="3" size="small">
        <a-descriptions-item label="表名">{{ previewData.tableName }}</a-descriptions-item>
        <a-descriptions-item label="字段数">{{ previewData.columnCount }}</a-descriptions-item>
        <a-descriptions-item label="预览行数">
          {{ previewData.rows ? previewData.rows.length : 0 }}
        </a-descriptions-item>
      </a-descriptions>
    </a-card>

    <!-- 数据表格 -->
    <a-card
      v-if="previewData.tableName"
      :bordered="false"
      style="margin-top: 16px;"
      title="数据预览（只读）"
    >
      <a-alert
        v-if="previewData.truncated"
        type="info"
        show-icon
        message="数据已截断，仅显示前N条记录"
        style="margin-bottom: 12px;"
      />

      <a-table
        :columns="dynamicColumns"
        :data-source="previewData.rows"
        :loading="loading"
        :pagination="false"
        :scroll="{ x: 'max-content' }"
        size="small"
        row-key="__rowIndex"
      >
        <span slot="__null" slot-scope="text">
          <span class="null-value">NULL</span>
        </span>
      </a-table>
    </a-card>

    <a-empty
      v-if="!previewData.tableName && !loading"
      style="margin-top: 60px;"
      description="请选择表并点击「加载数据」查看预览"
    />
  </div>
</template>

<script>
import tableMetaService from '../data/tableMetaService'

export default {
  name: 'DataPreviewView',
  components: {},

  data() {
    return {
      loading: false,
      schemaName: '',
      tableName: '',
      rowLimit: 100,
      previewData: {
        tableName: '',
        columnCount: 0,
        columns: [],
        rows: [],
        truncated: false
      },
      dynamicColumns: []
    }
  },

  mounted() {
  },

  methods: {
    /**
     * 加载数据预览
     * 三步调用链：解析表ID → 获取表结构 → 获取数据预览
     */
    async loadPreview() {
      if (!this.tableName.trim()) {
        this.$message.warning('请输入表名')
        return
      }
      this.loading = true
      this.previewData = { tableName: '', columnCount: 0, columns: [], rows: [], truncated: false }
      this.dynamicColumns = []
      try {
        const limit = Number(this.rowLimit) || 100
        const schema = this.schemaName.trim() || ''

        // Step 1: 查找表元数据，获取 tableId
        const tableMeta = await tableMetaService.findBySchemaName(schema, this.tableName.trim())
        if (!tableMeta) {
          this.$message.warning(`未找到表: ${this.tableName.trim()}`)
          return
        }
        const tableId = tableMeta.id

        // Step 2: 获取表结构（列定义）
        const columns = await tableMetaService.getTableSchema(tableId)
        if (!columns || !columns.length) {
          this.$message.warning('该表无可预览的列信息')
          return
        }

        // Step 3: 获取数据预览行
        const preview = await tableMetaService.getPreview(tableId, 1, limit)
        const rows = (preview.rows || []).map((row, idx) => ({
          ...row,
          __rowIndex: idx
        }))

        this.previewData = {
          tableName: this.tableName.trim(),
          columnCount: columns.length,
          columns: columns,
          rows: rows,
          truncated: rows.length >= limit
        }

        // 构建动态列
        this.dynamicColumns = columns.map(col => {
          const colName = col.columnName || col.name || ''
          return {
            title: colName,
            dataIndex: colName,
            key: colName,
            width: Math.max(120, Math.min(200, colName.length * 14 + 40)),
            ellipsis: true,
            scopedSlots: { customRender: colName },
            customRender: (text) => {
              if (text === null || text === undefined) {
                return '<span class="null-value">NULL</span>'
              }
              return String(text)
            }
          }
        })
      } catch (e) {
        this.$message.error('数据预览加载失败: ' + (e.message || ''))
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style lang="less" scoped>
.data-preview-page {
  padding: 0;

  .null-value {
    color: #bbb;
    font-style: italic;
    font-size: 12px;
  }
}
</style>
