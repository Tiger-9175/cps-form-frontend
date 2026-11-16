<!--
  Schema 逆向工程（V5.4 建模工具升级）
  功能：查询表空间/表名 → 展示表结构 → 自动生成 DDL → 复制/下载
-->
<template>
  <div class="schema-reverse-page">
    <!-- 页面标题 --><!-- 查询区 -->
    <a-card :bordered="false" style="margin-top: 8px">
      <div class="query-bar">
        <a-input
          v-model="queryTableName"
          placeholder="输入表名"
          style="width: 280px"
          allow-clear
          @pressEnter="onQuery"
        >
          <a-icon slot="prefix" type="table" />
        </a-input>
        <a-input
          v-model="queryTablespace"
          placeholder="表空间（可选）"
          style="width: 200px; margin-left: 8px"
          allow-clear
          @pressEnter="onQuery"
        >
          <a-icon slot="prefix" type="database" />
        </a-input>
        <a-button type="primary" icon="search" :loading="querying" style="margin-left: 8px" @click="onQuery">
          查询
        </a-button>
      </div>
    </a-card>

    <a-spin :spinning="querying" tip="正在查询表结构...">
      <template v-if="tableData">
        <!-- 表基本信息 -->
        <a-card :bordered="false" title="表基本信息" size="small" style="margin-top: 12px">
          <a-descriptions :column="2" size="small" bordered>
            <a-descriptions-item label="表名">{{ tableData.tableName || '-' }}</a-descriptions-item>
            <a-descriptions-item label="表空间">{{ tableData.tablespace || queryTablespace || '-' }}</a-descriptions-item>
            <a-descriptions-item label="行数估计">{{ formatNumber(tableData.numRows) }}</a-descriptions-item>
            <a-descriptions-item label="最后分析时间">{{ tableData.lastAnalyzed || '-' }}</a-descriptions-item>
          </a-descriptions>
        </a-card>

        <!-- 列信息 -->
        <a-card :bordered="false" title="列信息" size="small" style="margin-top: 12px">
          <a-table
            :columns="columnTableColumns"
            :data-source="tableData.columns"
            :pagination="false"
            size="small"
            row-key="columnName"
            bordered
          >
            <template #dataType="text">
              <a-tag color="blue">{{ text }}</a-tag>
            </template>
            <template #nullable="text">
              {{ text === 0 || text === false ? '否' : '是' }}
            </template>
          </a-table>
        </a-card>

        <!-- 约束信息 -->
        <a-card v-if="tableData.constraints && tableData.constraints.length" :bordered="false" title="约束信息" size="small" style="margin-top: 12px">
          <a-table
            :columns="constraintColumns"
            :data-source="tableData.constraints"
            :pagination="false"
            size="small"
            row-key="constraintName"
            bordered
          >
            <template #constraintType="text">
              <a-tag :color="text === 'P' ? 'blue' : text === 'R' ? 'green' : 'default'">
                {{ text === 'P' ? '主键' : text === 'R' ? '外键' : text === 'U' ? '唯一' : text === 'C' ? '检查' : text }}
              </a-tag>
            </template>
            <template #status="text">
              <a-badge :status="text === 'ENABLED' ? 'success' : 'default'" :text="text === 'ENABLED' ? '启用' : '禁用'" />
            </template>
          </a-table>
        </a-card>

        <!-- 索引信息 -->
        <a-card v-if="tableData.indexes && tableData.indexes.length" :bordered="false" title="索引信息" size="small" style="margin-top: 12px">
          <a-table
            :columns="indexColumns"
            :data-source="tableData.indexes"
            :pagination="false"
            size="small"
            row-key="indexName"
            bordered
          >
            <template #indexType="text">
              <a-tag :color="text === 'UNIQUE' ? 'orange' : text === 'BITMAP' ? 'purple' : 'blue'">{{ text }}</a-tag>
            </template>
          </a-table>
        </a-card>

        <!-- DDL 预览 -->
        <a-card :bordered="false" title="DDL 预览" size="small" style="margin-top: 12px">
          <div v-if="ddlOutput" class="ddl-preview-wrap">
            <pre class="ddl-pre">{{ ddlOutput }}</pre>
          </div>
          <a-empty v-else description="点击「生成 DDL」按钮生成" :image-style="{ height: '50px' }">
            <a-button type="primary" @click="buildDdl" style="margin-top: 12px">
              <a-icon type="code" /> 生成 DDL
            </a-button>
          </a-empty>
        </a-card>
      </template>
      <div v-else-if="!querying" class="empty-query">
        <a-empty description="输入表名点击查询，查看表结构信息" />
      </div>
    </a-spin>

    <!-- 导入到物理模型弹窗 -->
    <a-modal
      :visible="importModalVisible"
      title="导入到物理模型"
      :mask-closable="false"
      width="640px"
      :confirm-loading="importing"
      @ok="executeImport"
      @cancel="importModalVisible = false"
    >
      <a-alert message="将当前逆向查询的表结构和字段导入到指定的物理模型中，约束和索引信息将以注释形式保留" type="info" show-icon style="margin-bottom:16px" />
      <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="目标物理模型" required>
          <a-select v-model="importForm.modelId" placeholder="选择物理模型" show-search option-filter-prop="children">
            <a-select-option v-for="m in modelOptions" :key="m.id" :value="m.id">
              {{ m.modelName }} ({{ m.layerCode }})
            </a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="表名">
          <a-input v-model="importForm.tableName" placeholder="表名" />
        </a-form-item>
        <a-form-item label="表中文名">
          <a-input v-model="importForm.tableAlias" placeholder="可选" />
        </a-form-item>
      </a-form>
      <div v-if="tableData" class="import-field-preview">
        <div class="preview-title">字段映射预览（{{ (tableData.columns || []).length }} 个字段）：</div>
        <div class="preview-fields">
          <div v-for="col in (tableData.columns || []).slice(0, 8)" :key="col.columnName" class="preview-field-row">
            <span class="field-name">{{ col.columnName }}</span>
            <span class="field-arrow">→</span>
            <span class="field-type">{{ col.dataType }}<span v-if="col.dataLength">({{ col.dataLength }})</span></span>
            <span v-if="col.nullable === 0 || col.nullable === false" class="field-notnull">NOT NULL</span>
          </div>
          <div v-if="(tableData.columns || []).length > 8" class="preview-more">...还有 {{ (tableData.columns || []).length - 8 }} 个字段</div>
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script>
import { get } from '../utils/request'
import modelDesignService from '../data/modelDesignService'

export default {
  name: 'SchemaReverseView',
  data() {
    return {
      queryTableName: '',
      queryTablespace: '',
      querying: false,
      tableData: null,
      ddlOutput: '',
      // 导入到物理模型
      importModalVisible: false,
      importing: false,
      modelOptions: [],
      importForm: { modelId: null, tableName: '', tableAlias: '' },
      columnTableColumns: [
        { title: '列名', dataIndex: 'columnName', width: 180 },
        { title: '数据类型', dataIndex: 'dataType', width: 120, scopedSlots: { customRender: 'dataType' } },
        { title: '长度', dataIndex: 'dataLength', width: 70 },
        { title: '可空', dataIndex: 'nullable', width: 60, scopedSlots: { customRender: 'nullable' } },
        { title: '默认值', dataIndex: 'dataDefault', width: 120, ellipsis: true },
        { title: '注释', dataIndex: 'comments', ellipsis: true }
      ],
      constraintColumns: [
        { title: '约束名', dataIndex: 'constraintName', width: 180 },
        { title: '类型', dataIndex: 'constraintType', width: 80, scopedSlots: { customRender: 'constraintType' } },
        { title: '列', dataIndex: 'columnName', width: 180 },
        { title: '状态', dataIndex: 'status', width: 80, scopedSlots: { customRender: 'status' } }
      ],
      indexColumns: [
        { title: '索引名', dataIndex: 'indexName', width: 180 },
        { title: '类型', dataIndex: 'indexType', width: 100, scopedSlots: { customRender: 'indexType' } },
        { title: '列', dataIndex: 'columnName', ellipsis: true }
      ]
    }
  },
  methods: {
    async onQuery() {
      if (!this.queryTableName) {
        this.$message.error('请输入表名')
        return
      }
      this.querying = true
      this.ddlOutput = ''
      try {
        var res = await get('/schema/table/' + encodeURIComponent(this.queryTableName))
        var data = res.data || {}
        // 标准化数据
        var columns = (data.columns || []).map(function(c) {
          return {
            columnName: c.columnName || c.name || c.COLUMN_NAME,
            dataType: c.dataType || c.DATA_TYPE,
            dataLength: c.dataLength || c.DATA_LENGTH,
            nullable: c.nullable !== undefined ? c.nullable : (c.NULLABLE === 'Y' ? 1 : 0),
            dataDefault: c.dataDefault || c.DATA_DEFAULT,
            comments: c.comments || c.COMMENTS
          }
        })
        this.tableData = {
          tableName: data.tableName || this.queryTableName,
          tablespace: data.tablespace || data.TABLESPACE || this.queryTablespace,
          numRows: data.numRows || data.NUM_ROWS,
          lastAnalyzed: data.lastAnalyzed || data.LAST_ANALYZED,
          columns: columns,
          constraints: data.constraints || [],
          indexes: data.indexes || []
        }
      } catch (e) {
        this.tableData = null
      } finally {
        this.querying = false
      }
    },
    buildDdl() {
      var td = this.tableData
      if (!td || !td.columns || !td.columns.length) return

      var tableName = td.tableName
      var cols = td.columns

      var ddl = 'CREATE TABLE ' + tableName + ' (\n'
      var colDefs = cols.map(function(col) {
        var def = '    ' + col.columnName + ' ' + col.dataType
        if (col.dataLength && col.dataLength > 0) {
          def += '(' + col.dataLength + ')'
        }
        if (col.nullable === 0 || col.nullable === false) {
          def += ' NOT NULL'
        }
        if (col.dataDefault) {
          def += ' DEFAULT ' + col.dataDefault
        }
        return def
      })
      ddl += colDefs.join(',\n')

      // 主键约束
      var pkCols = []
      if (td.constraints) {
        td.constraints.forEach(function(c) {
          if (c.constraintType === 'P') {
            pkCols.push(c.columnName)
          }
        })
      }
      if (pkCols.length) {
        ddl += ',\n    CONSTRAINT PK_' + tableName + ' PRIMARY KEY (' + pkCols.join(', ') + ')'
      }

      ddl += '\n)'

      // 列注释
      cols.filter(function(c) { return c.comments }).forEach(function(c) {
        ddl += '\n/\nCOMMENT ON COLUMN ' + tableName + '.' + c.columnName + " IS '" + (c.comments || '').replace(/'/g, "''") + "'"
      })

      // 索引
      if (td.indexes) {
        td.indexes.forEach(function(idx) {
          if (idx.unique === true && idx.indexType === 'UNIQUE') {
            ddl += '\n/\nCREATE UNIQUE INDEX ' + idx.indexName + ' ON ' + tableName + ' (' + idx.columnName + ')'
          } else if (idx.indexType === 'BITMAP') {
            ddl += '\n/\nCREATE BITMAP INDEX ' + idx.indexName + ' ON ' + tableName + ' (' + idx.columnName + ')'
          } else {
            ddl += '\n/\nCREATE INDEX ' + idx.indexName + ' ON ' + tableName + ' (' + idx.columnName + ')'
          }
        })
      }

      this.ddlOutput = ddl
    },
    copyDdl() {
      var self = this
      if (!self.ddlOutput) return
      if (navigator.clipboard) {
        navigator.clipboard.writeText(self.ddlOutput).then(function() {
          self.$message.success('DDL 已复制到剪贴板')
        }).catch(function() {
          self.fallbackCopy()
        })
      } else {
        self.fallbackCopy()
      }
    },
    fallbackCopy() {
      var textarea = document.createElement('textarea')
      textarea.value = this.ddlOutput
      textarea.style.position = 'fixed'
      textarea.style.left = '-9999px'
      document.body.appendChild(textarea)
      textarea.select()
      try {
        document.execCommand('copy')
        this.$message.success('DDL 已复制到剪贴板')
      } catch (e) {
        this.$message.error('复制失败，请手动复制')
      }
      document.body.removeChild(textarea)
    },
    downloadDdl() {
      if (!this.ddlOutput) return
      var blob = new Blob([this.ddlOutput], { type: 'text/plain;charset=utf-8' })
      var url = URL.createObjectURL(blob)
      var a = document.createElement('a')
      a.href = url
      a.download = (this.queryTableName || 'table') + '_ddl.sql'
      a.click()
      URL.revokeObjectURL(url)
      this.$message.success('DDL 文件下载中')
    },
    formatNumber(num) {
      if (!num && num !== 0) return '-'
      return num.toLocaleString ? num.toLocaleString() : String(num)
    },

    // ====== 导入到物理模型 ======

    async openImportModal() {
      if (!this.tableData) return
      this.importForm = {
        modelId: null,
        tableName: this.tableData.tableName || this.queryTableName,
        tableAlias: ''
      }
      this.importModalVisible = true
      try {
        this.modelOptions = await modelDesignService.list()
      } catch (e) {
        this.modelOptions = []
      }
    },

    async executeImport() {
      if (!this.importForm.modelId) { this.$message.warning('请选择目标物理模型'); return }
      if (!this.importForm.tableName) { this.$message.warning('请输入表名'); return }
      if (!this.tableData || !this.tableData.columns || !this.tableData.columns.length) {
        this.$message.warning('无字段可导入')
        return
      }
      this.importing = true
      try {
        // 创建物理表
        const newTable = await modelDesignService.addTable(this.importForm.modelId, {
          tableName: this.importForm.tableName,
          tableAlias: this.importForm.tableAlias || '',
          tableDesc: '从 Schema 逆向导入',
          partitionCol: ''
        })

        // 转换字段
        const pkColNames = []
        if (this.tableData.constraints) {
          this.tableData.constraints.forEach(c => {
            if (c.constraintType === 'P') pkColNames.push(c.columnName)
          })
        }

        const fields = this.tableData.columns.map((col, idx) => {
          const isPk = pkColNames.includes(col.columnName) ? 1 : 0
          const isNullable = (col.nullable === 0 || col.nullable === false) ? 0 : 1
          return {
            id: null,
            tableId: newTable.id,
            fieldName: col.columnName,
            fieldType: col.dataType || 'VARCHAR2',
            fieldLength: col.dataLength || null,
            fieldScale: null,
            isNullable: isNullable,
            isPk: isPk,
            defaultValue: col.dataDefault || '',
            fieldComment: col.comments || '',
            sortOrder: idx + 1
          }
        })

        await modelDesignService.saveFields(newTable.id, fields)

        this.$message.success(`导入成功：${fields.length} 个字段已导入到物理模型`)
        this.importModalVisible = false
      } catch (e) {
        this.$message.error('导入失败：' + (e.message || '未知错误'))
      } finally {
        this.importing = false
      }
    }
  }
}
</script>

<style scoped>
.schema-reverse-page {
  padding: 0;
}
.query-bar {
  display: flex;
  align-items: center;
}
.ddl-preview-wrap {
  background: #f6f8fa;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  padding: 12px;
  max-height: 500px;
  overflow-y: auto;
}
.ddl-pre {
  margin: 0;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.6;
  color: #262626;
  white-space: pre-wrap;
  word-break: break-all;
}
.empty-query {
  padding: 60px 0;
  text-align: center;
}

/* 导入弹窗 */
.import-field-preview {
  margin-top: 16px;
  padding: 12px;
  background: #fafafa;
  border-radius: 4px;
  border: 1px solid #e8e8e8;
}
.import-field-preview .preview-title {
  font-size: 12px;
  font-weight: 600;
  margin-bottom: 8px;
  color: #666;
}
.import-field-preview .preview-fields {
  max-height: 240px;
  overflow-y: auto;
}
.import-field-preview .preview-field-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  margin-bottom: 4px;
  background: #fff;
  border-radius: 3px;
  border: 1px solid #f0f0f0;
  font-size: 12px;
}
.import-field-preview .field-name {
  font-weight: 600;
  min-width: 100px;
}
.import-field-preview .field-arrow {
  color: #999;
}
.import-field-preview .field-type {
  color: #1890ff;
  font-family: 'Consolas', monospace;
}
.import-field-preview .field-notnull {
  color: #f5222d;
  font-size: 10px;
  margin-left: auto;
}
.import-field-preview .preview-more {
  text-align: center;
  color: #999;
  font-size: 11px;
  padding: 4px;
}
</style>
