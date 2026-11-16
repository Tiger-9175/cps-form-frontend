<!--
  DDL 草稿本（V5.4 建模工具升级 → V5.4.1 定位优化）
  定位：轻量草稿工具，临时拼 DDL 用后即走；正式建模走「建模平台」的完整治理流程
  特性：localStorage 自动暂存、清空草稿、复制/下载
-->
<template>
  <div class="ddl-generator-page">
    <!-- 注：页面标题已由 DbMonitorIndex.vue 的 merged-header 第三层统一承接 -->
    <!-- DDL 专用操作按钮保留为内联工具栏 -->
    <div class="ddl-toolbar">
      <a-button icon="delete" :disabled="isEmpty" @click="clearDraft">清空草稿</a-button>
      <a-button type="primary" icon="play-circle" :loading="generating" @click="generateDdl">生成 DDL</a-button>
      <a-button icon="copy" :disabled="!ddlOutput" @click="copyDdl">复制 DDL</a-button>
      <a-button icon="download" :disabled="!ddlOutput" @click="downloadDdl">下载 DDL</a-button>
    </div>

    <!-- 定位提示 -->
    <a-alert
      type="info"
      show-icon
      closable
      class="draft-tip"
      message="DDL 草稿本：临时拼写 Oracle DDL，内容自动暂存本地，用完即走、不存档。正式建模请使用「建模平台」进行分层校验、版本管理和发布。"
    />

    <a-row :gutter="16" style="margin-top: 12px;" :xs="{ gutter: 8 }">
      <!-- 左侧：输入配置 -->
      <a-col :xs="24" :sm="24" :md="12" :lg="12">
        <a-card :bordered="false" title="表信息" size="small">
          <a-form-model :model="tableInfo" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
            <a-form-model-item label="表名" required>
              <a-input v-model="tableInfo.tableName" placeholder="如：TBL_FLIGHT_SCHEDULE" />
            </a-form-model-item>
            <a-form-model-item label="表注释">
              <a-input v-model="tableInfo.tableComment" placeholder="表说明" />
            </a-form-model-item>
          </a-form-model>
        </a-card>

        <a-card :bordered="false" title="列定义" size="small" style="margin-top: 12px">
          <a-table
            :columns="colColumns"
            :data-source="columns"
            :pagination="false"
            size="small"
            row-key="id"
            bordered
            :scroll="{ x: 'max-content' }"
          >
            <!-- 列名 -->
            <template #name="text, record">
              <a-input v-model="record.name" size="small" placeholder="列名" style="width: 100%" />
            </template>
            <!-- 数据类型 -->
            <template #type="text, record">
              <a-select v-model="record.type" size="small" style="width: 100%">
                <a-select-option v-for="dt in dataTypes" :key="dt" :value="dt">{{ dt }}</a-select-option>
              </a-select>
            </template>
            <!-- 长度 -->
            <template #length="text, record">
              <a-input-number v-model="record.length" size="small" :min="0" style="width: 100%" />
            </template>
            <!-- 小数位 -->
            <template #scale="text, record">
              <a-input-number v-model="record.scale" size="small" :min="0" style="width: 100%" />
            </template>
            <!-- 非空 -->
            <template #notNull="text, record">
              <a-switch v-model="record.notNull" size="small" />
            </template>
            <!-- 主键 -->
            <template #isPk="text, record">
              <a-switch v-model="record.isPk" size="small" @change="onPkChange(record)" />
            </template>
            <!-- 默认值 -->
            <template #defaultValue="text, record">
              <a-input v-model="record.defaultValue" size="small" placeholder="默认值" style="width: 100%" />
            </template>
            <!-- 注释 -->
            <template #comment="text, record">
              <a-input v-model="record.comment" size="small" placeholder="列注释" style="width: 100%" />
            </template>
            <!-- 操作 -->
            <template #action="text, record, index">
              <a-button size="small" type="danger" shape="circle" icon="delete" @click="removeColumn(index)" />
            </template>
          </a-table>
          <a-button size="small" type="dashed" style="width: 100%; margin-top: 8px" @click="addColumn">
            <a-icon type="plus" /> 添加列
          </a-button>
        </a-card>

        <!-- 索引配置 -->
        <a-card :bordered="false" title="索引配置" size="small" style="margin-top: 12px">
          <div v-for="(idx, i) in indexes" :key="i" class="index-row">
            <a-input v-model="idx.name" size="small" placeholder="索引名" class="index-field index-name" />
            <a-input v-model="idx.columns" size="small" placeholder="索引列（逗号分隔）" class="index-field index-columns" />
            <a-select v-model="idx.type" size="small" class="index-field index-type">
              <a-select-option value="NORMAL">普通索引</a-select-option>
              <a-select-option value="UNIQUE">唯一索引</a-select-option>
              <a-select-option value="BITMAP">位图索引</a-select-option>
            </a-select>
            <a-button size="small" type="danger" shape="circle" icon="delete" @click="removeIndex(i)" />
          </div>
          <a-button size="small" type="dashed" style="width: 100%; margin-top: 8px" @click="addIndex">
            <a-icon type="plus" /> 添加索引
          </a-button>
        </a-card>
      </a-col>

      <!-- 右侧：DDL 预览 -->
      <a-col :xs="24" :sm="24" :md="12" :lg="12">
        <a-card :bordered="false" title="DDL 预览" size="small" style="height: 100%">
          <div v-if="ddlOutput" class="ddl-preview-wrap">
            <pre>{{ ddlOutput }}</pre>
          </div>
          <a-empty v-else description="点击「生成 DDL」查看结果" :image-style="{ height: '60px' }" />
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script>
var DATA_TYPES = ['VARCHAR2', 'NUMBER', 'DATE', 'CLOB', 'TIMESTAMP', 'INTEGER', 'FLOAT', 'CHAR', 'BLOB']
var STORAGE_KEY = 'ddl_draft_v1'

var nextId = 1
function newColumn() {
  return {
    id: nextId++,
    name: '',
    type: 'VARCHAR2',
    length: null,
    scale: null,
    notNull: false,
    isPk: false,
    defaultValue: '',
    comment: ''
  }
}

function getEmptyDraft() {
  return {
    tableInfo: { tableName: '', tableComment: '' },
    columns: [newColumn()],
    indexes: []
  }
}

export default {
  name: 'DdlGeneratorPanel',
  data() {
    return {
      tableInfo: { tableName: '', tableComment: '' },
      columns: [newColumn()],
      indexes: [],
      dataTypes: DATA_TYPES,
      ddlOutput: '',
      generating: false,
      colColumns: [
        { title: '列名', dataIndex: 'name', width: 130, scopedSlots: { customRender: 'name' } },
        { title: '数据类型', dataIndex: 'type', width: 110, scopedSlots: { customRender: 'type' } },
        { title: '长度', dataIndex: 'length', width: 70, scopedSlots: { customRender: 'length' } },
        { title: '小数位', dataIndex: 'scale', width: 70, scopedSlots: { customRender: 'scale' } },
        { title: '非空', dataIndex: 'notNull', width: 55, align: 'center', scopedSlots: { customRender: 'notNull' } },
        { title: '主键', dataIndex: 'isPk', width: 55, align: 'center', scopedSlots: { customRender: 'isPk' } },
        { title: '默认值', dataIndex: 'defaultValue', width: 90, scopedSlots: { customRender: 'defaultValue' } },
        { title: '注释', dataIndex: 'comment', width: 110, scopedSlots: { customRender: 'comment' } },
        { title: '操作', width: 50, align: 'center', scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    isEmpty: function() {
      var ti = this.tableInfo
      if (ti.tableName || ti.tableComment) return false
      if (this.columns.length > 1) return false
      var c = this.columns[0]
      if (c && (c.name || c.comment || c.defaultValue || c.isPk || c.notNull || c.length !== null)) return false
      if (this.indexes.length) return false
      return true
    }
  },
  watch: {
    tableInfo: { deep: true, handler: 'saveDraft' },
    columns: { deep: true, handler: 'saveDraft' },
    indexes: { deep: true, handler: 'saveDraft' }
  },
  mounted: function() {
    this.loadDraft()
  },
  methods: {
    addColumn() {
      this.columns.push(newColumn())
    },
    removeColumn(index) {
      if (this.columns.length <= 1) return
      this.columns.splice(index, 1)
    },
    onPkChange(record) {
      // 如果取消主键，需要同步更新
    },
    addIndex() {
      this.indexes.push({ name: '', columns: '', type: 'NORMAL' })
    },
    removeIndex(index) {
      this.indexes.splice(index, 1)
    },
    generateDdl() {
      var self = this
      if (!self.tableInfo.tableName) {
        self.$message.error('请输入表名')
        return
      }
      self.generating = true
      try {
        var tableName = self.tableInfo.tableName
        var tableComment = self.tableInfo.tableComment
        var cols = self.columns.filter(function(c) { return c.name })

        if (cols.length === 0) {
          self.$message.error('至少定义一个列')
          self.generating = false
          return
        }

        var primaryKeys = cols.filter(function(c) { return c.isPk }).map(function(c) { return c.name })

        var ddl = 'CREATE TABLE ' + tableName + ' (\n'
        var colDefs = cols.map(function(col) {
          var def = '    ' + col.name + ' ' + col.type
          if (col.type === 'VARCHAR2' && !col.length) {
            def += '(255)'
          } else if (col.length) {
            def += '(' + col.length
            if (col.scale) def += ',' + col.scale
            def += ')'
          }
          if (col.notNull) def += ' NOT NULL'
          if (col.defaultValue) {
            var dv = col.defaultValue
            if (col.type === 'VARCHAR2' || col.type === 'CHAR' || col.type === 'CLOB' || col.type === 'DATE' || col.type === 'TIMESTAMP') {
              dv = "'" + dv.replace(/'/g, "''") + "'"
            }
            def += ' DEFAULT ' + dv
          }
          return def
        })
        ddl += colDefs.join(',\n')

        // 主键约束
        if (primaryKeys.length) {
          ddl += ',\n    CONSTRAINT PK_' + tableName + ' PRIMARY KEY (' + primaryKeys.join(', ') + ')'
        }

        ddl += '\n)'

        // 表注释
        if (tableComment) {
          ddl += '\n/\nCOMMENT ON TABLE ' + tableName + " IS '" + tableComment.replace(/'/g, "''") + "'"
        }

        // 列注释
        cols.filter(function(c) { return c.comment }).forEach(function(c) {
          ddl += '\n/\nCOMMENT ON COLUMN ' + tableName + '.' + c.name + " IS '" + c.comment.replace(/'/g, "''") + "'"
        })

        // 索引
        self.indexes.filter(function(idx) { return idx.name && idx.columns }).forEach(function(idx) {
          var uniquePrefix = idx.type === 'UNIQUE' ? 'UNIQUE ' : idx.type === 'BITMAP' ? 'BITMAP ' : ''
          ddl += '\n/\nCREATE ' + uniquePrefix + 'INDEX ' + idx.name + ' ON ' + tableName + ' (' + idx.columns + ')'
        })

        self.ddlOutput = ddl
      } finally {
        self.generating = false
      }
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

    // ====== 草稿暂存（localStorage） ======
    saveDraft: function() {
      var data = {
        tableInfo: this.tableInfo,
        columns: this.columns,
        indexes: this.indexes
      }
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
      } catch (e) {
        // localStorage 满或不可用，静默忽略
      }
    },
    loadDraft: function() {
      try {
        var raw = localStorage.getItem(STORAGE_KEY)
        if (!raw) return
        var data = JSON.parse(raw)
        if (data.tableInfo) this.tableInfo = data.tableInfo
        if (data.columns && data.columns.length) {
          // 恢复 id 计数器避免冲突
          var maxId = 0
          data.columns.forEach(function(c) { if (c.id > maxId) maxId = c.id })
          nextId = maxId + 1
          this.columns = data.columns
        }
        if (data.indexes) this.indexes = data.indexes
      } catch (e) {
        // 解析失败则忽略
      }
    },
    clearDraft: function() {
      var self = this
      self.$confirm({
        title: '确认清空草稿？',
        content: '将清除当前表名、所有列定义和索引配置，草稿本恢复为空白状态。',
        okType: 'danger',
        onOk: function() {
          var empty = getEmptyDraft()
          self.tableInfo = empty.tableInfo
          self.columns = empty.columns
          self.indexes = empty.indexes
          self.ddlOutput = ''
          nextId = 1
          self.columns = [newColumn()]
          try { localStorage.removeItem(STORAGE_KEY) } catch (e) {}
          self.$message.success('草稿已清空')
        }
      })
    },

    // ====== 下载 DDL 文件 ======
    downloadDdl: function() {
      if (!this.ddlOutput) return
      var filename = (this.tableInfo.tableName || 'ddl_output') + '.sql'
      var blob = new Blob([this.ddlOutput], { type: 'text/plain' })
      var url = URL.createObjectURL(blob)
      var a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      this.$message.success('DDL 文件已下载')
    }
  }
}
</script>

<style scoped>
.ddl-generator-page {
  padding: 0;
}
.draft-tip {
  margin-top: 12px;
}

/* 索引配置行 - 响应式布局 */
.index-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
  width: 100%;
}
.index-field {
  flex: 1 1 auto;
  min-width: 100px;
}
.index-name {
  flex-basis: 160px;
}
.index-columns {
  flex-basis: 200px;
  flex-grow: 2;
}
.index-type {
  flex-basis: 120px;
}

/* 列定义表格 - 保证在窄屏下仍可横向滚动，不挤压单元格 */
::v-deep .ant-table {
  font-size: 12px;
}
::v-deep .ant-table .ant-input,
::v-deep .ant-table .ant-select,
::v-deep .ant-table .ant-input-number {
  font-size: 12px;
}

/* DDL 预览区（对标项目统一样式：ModelDesignerView .ddl-content） */
.ddl-preview-wrap {
  background: #f5f5f5;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  padding: 12px;
  min-height: 400px;
  max-height: calc(100vh - 260px);
  overflow-y: auto;
}
.ddl-preview-wrap pre {
  margin: 0;
  font-family: 'Consolas', 'Monaco', 'Courier New', monospace;
  font-size: 13px;
  line-height: 1.6;
  color: #262626;
  white-space: pre-wrap;
  word-break: break-all;
}

/* 平板及以下：紧凑表格字体与间距 */
@media (max-width: 1280px) {
  .index-name { flex-basis: 140px; }
  .index-columns { flex-basis: 160px; }
  .index-type { flex-basis: 100px; }
}

/* 移动端：单列堆叠 + 紧凑控件 */
@media (max-width: 768px) {
  .index-row {
    gap: 6px;
  }
  .index-name,
  .index-columns,
  .index-type {
    flex-basis: 100%;
  }
  .ddl-preview-wrap {
    min-height: 260px;
    max-height: none;
  }
  .ddl-preview-wrap pre {
    font-size: 12px;
  }
}
</style>
