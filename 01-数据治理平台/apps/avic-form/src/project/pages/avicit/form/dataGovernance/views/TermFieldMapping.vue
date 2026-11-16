<!--
  术语-字段映射（TM-03）
  功能：左栏术语列表 + 右栏选表 → 加载字段 → 批量映射/解除映射
  数据源（2026-11-09 接入真实接口，M1 统一绑定模型）：
    · 术语列表      GET /business-term/list
    · 表搜索        schemaService.searchTables
    · 字段列表      schemaService.getColumns
    · 已映射字段    GET /standard-binding/term/{termId}/fields
    · 批量映射      POST /standard-binding/term/bind
    · 解除映射      DELETE /standard-binding/{id}
  说明：术语映射与标准绑定、数据元映射共用 DG_DATA_STANDARD_BINDING，
        以 BIND_TYPE='TERM' 区分，绑定记录可被「字段锚点」查询一并读到。
-->
<template>
  <div class="term-field-mapping">
    <a-row :gutter="16">
      <!-- 统计卡片 -->
      <a-col :span="24" style="margin-bottom: 16px;">
        <a-row :gutter="16">
          <a-col :span="6">
            <a-card size="small" :body-style="{ padding: '16px' }">
              <a-statistic title="已发布术语" :value="termList.length" />
            </a-card>
          </a-col>
          <a-col :span="6">
            <a-card size="small" :body-style="{ padding: '16px' }">
              <a-statistic title="当前术语已映射字段" :value="mappedCount" />
            </a-card>
          </a-col>
          <a-col :span="6">
            <a-card size="small" :body-style="{ padding: '16px' }">
              <a-statistic title="当前表字段数" :value="columnList.length" />
            </a-card>
          </a-col>
          <a-col :span="6">
            <a-card size="small" :body-style="{ padding: '16px' }">
              <a-statistic title="本表映射率" :value="coverage + '%'" />
            </a-card>
          </a-col>
        </a-row>
      </a-col>

      <!-- 左栏：术语列表 -->
      <a-col :span="10">
        <a-card :bordered="false" size="small" title="已发布术语">
          <a-input-search
            v-model="termSearch"
            placeholder="搜索术语名称/编码"
            style="margin-bottom: 12px;"
            allow-clear
          />
          <a-table
            :columns="termColumns"
            :data-source="filteredTermList"
            :loading="loading"
            :pagination="false"
            :row-key="record => record.id"
            size="small"
            :row-class-name="(record) => selectedTerm && selectedTerm.id === record.id ? 'selected-row' : ''"
            :customRow="(record) => ({ on: { click: () => onSelectTerm(record) } })"
            style="cursor: pointer;"
          />
        </a-card>
      </a-col>

      <!-- 右栏：字段映射列表 -->
      <a-col :span="14">
        <a-card :bordered="false" size="small" :title="selectedTerm ? '映射字段 - ' + selectedTerm.termName : '请选择左侧术语'">
          <template v-if="selectedTerm">
            <div class="map-toolbar">
              <a-select
                show-search
                :value="selectedTable"
                placeholder="选择表（输入表名搜索）"
                :filter-option="false"
                :not-found-content="tableSearching ? '搜索中...' : '输入至少 2 个字符'"
                style="width: 280px; margin-right: 8px;"
                @search="onTableSearch"
                @change="onTableChange"
                allow-clear
              >
                <a-select-option v-for="t in tableOptions" :key="t" :value="t">{{ t }}</a-select-option>
              </a-select>
              <a-button
                type="primary"
                size="small"
                @click="doBind"
                :disabled="!selectedTable || selectedFieldKeys.length === 0"
                style="margin-right: 8px;"
              >
                批量映射 ({{ selectedFieldKeys.length }})
              </a-button>
              <a-button size="small" @click="doUnmap" :disabled="selectedFieldKeys.length === 0">
                解除映射
              </a-button>
            </div>

            <a-alert
              v-if="!selectedTable"
              type="info"
              show-icon
              message="请先选择要映射的表，再勾选字段进行映射"
              style="margin-bottom: 12px;"
            />

            <a-table
              :columns="fieldColumns"
              :data-source="columnList"
              :loading="fieldLoading"
              :pagination="false"
              size="small"
              :scroll="{ x: 620 }"
              :row-key="record => record.columnName"
              :row-selection="{ selectedRowKeys: selectedFieldKeys, onChange: onFieldSelectChange }"
            >
              <template slot="mapStatus" slot-scope="text, record">
                <a-tag v-if="record.mapped" color="green">已映射</a-tag>
                <a-tag v-else color="default">未映射</a-tag>
              </template>
            </a-table>
          </template>
          <template v-else>
            <div style="text-align: center; padding: 40px 0; color: #999;">
              请从左侧选择一个术语查看可关联的字段
            </div>
          </template>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script>
import businessTermService from '../data/businessTermService'
import schemaService from '../data/schemaService'
import { get, post, del } from '../utils/request'

export default {
  name: 'TermFieldMapping',
  data() {
    return {
      loading: false,
      fieldLoading: false,
      // 左栏
      termSearch: '',
      termList: [],
      selectedTerm: null,
      termColumns: [
        { title: '编码', dataIndex: 'termCode', key: 'termCode', width: 100 },
        { title: '名称', dataIndex: 'termName', key: 'termName' },
        { title: '分类', dataIndex: 'category', key: 'category', width: 80 }
      ],
      // 右栏
      tableOptions: [],
      tableSearching: false,
      selectedTable: undefined,
      columnList: [],
      selectedFieldKeys: [],
      fieldColumns: [
        { title: '字段名', dataIndex: 'columnName', key: 'columnName', width: 200 },
        { title: '字段类型', dataIndex: 'dataType', key: 'dataType', width: 160 },
        { title: '映射状态', key: 'mapStatus', scopedSlots: { customRender: 'mapStatus' }, width: 110 }
      ]
    }
  },
  computed: {
    filteredTermList() {
      var list = this.termList || []
      var kw = (this.termSearch || '').toLowerCase()
      if (kw) {
        list = list.filter(function (item) {
          return (item.termName || '').toLowerCase().indexOf(kw) !== -1 ||
                 (item.termCode || '').toLowerCase().indexOf(kw) !== -1
        })
      }
      return list
    },
    mappedCount() {
      return (this.columnList || []).filter(function (c) { return c.mapped }).length
    },
    coverage() {
      var total = (this.columnList || []).length
      return total > 0 ? Math.round(this.mappedCount / total * 100) : 0
    }
  },
  mounted() {
    this.loadTerms()
  },
  activated() {
    // keep-alive 切回时若尚未加载过术语，重新拉取
    if (!this.termList.length) this.loadTerms()
  },
  methods: {
    /** 加载术语列表（GET /business-term/list） */
    async loadTerms() {
      this.loading = true
      try {
        const page = await businessTermService.getList({ pageNum: 1, pageSize: 200 })
        this.termList = (page && page.data) || []
      } catch (e) {
        this.termList = []
        this.$message.error('术语列表加载失败，请稍后重试')
      } finally {
        this.loading = false
      }
    },
    /** 选中术语：重置右侧表与字段 */
    onSelectTerm(record) {
      this.selectedTerm = record
      this.selectedTable = undefined
      this.tableOptions = []
      this.columnList = []
      this.selectedFieldKeys = []
    },
    /** 远程搜索表名（至少 2 个字符） */
    async onTableSearch(keyword) {
      const kw = (keyword || '').trim()
      if (kw.length < 2) {
        this.tableOptions = []
        return
      }
      this.tableSearching = true
      try {
        const list = await schemaService.searchTables(kw)
        this.tableOptions = (list || [])
          .map(t => (typeof t === 'string' ? t : (t.tableName || t.TABLE_NAME)))
          .filter(Boolean)
          .slice(0, 50)
      } catch (e) {
        this.tableOptions = []
      } finally {
        this.tableSearching = false
      }
    },
    /** 选定表后加载字段与已映射状态 */
    async onTableChange(tableName) {
      this.selectedTable = tableName || undefined
      this.selectedFieldKeys = []
      if (!this.selectedTable) {
        this.columnList = []
        return
      }
      await this.loadColumns()
    },
    /**
     * 加载字段并合并映射状态：
     * 字段来源 schemaService.getColumns；映射状态来自统一绑定表（BIND_TYPE='TERM'）。
     */
    async loadColumns() {
      if (!this.selectedTerm || !this.selectedTable) return
      this.fieldLoading = true
      try {
        const [cols, mappedRes] = await Promise.all([
          schemaService.getColumns(this.selectedTable).catch(() => []),
          get('/standard-binding/term/' + this.selectedTerm.id + '/fields').catch(() => null)
        ])
        const mappedRows = (mappedRes && (mappedRes.data || mappedRes)) || []
        const bindingByColumn = {}
        mappedRows.forEach(function (m) {
          const key = String(m.COLUMN_NAME || m.columnName || '').toUpperCase()
          if (key) bindingByColumn[key] = m.ID || m.id
        })
        this.columnList = (cols || []).map(c => {
          const name = c.columnName || c.COLUMN_NAME || ''
          const up = String(name).toUpperCase()
          return {
            columnName: name,
            dataType: c.dataType || c.DATA_TYPE || '',
            mapped: Object.prototype.hasOwnProperty.call(bindingByColumn, up),
            bindingId: bindingByColumn[up]
          }
        })
      } catch (e) {
        this.columnList = []
        this.$message.error('字段加载失败，请稍后重试')
      } finally {
        this.fieldLoading = false
      }
    },
    onFieldSelectChange(selectedRowKeys) {
      this.selectedFieldKeys = selectedRowKeys || []
    },
    /** 批量映射（POST /standard-binding/term/bind，服务端幂等去重） */
    async doBind() {
      if (!this.selectedTerm || !this.selectedTable || !this.selectedFieldKeys.length) return
      const fields = this.selectedFieldKeys.map(k => ({
        tableName: this.selectedTable,
        columnName: k
      }))
      try {
        const res = await post('/standard-binding/term/bind', {
          termId: this.selectedTerm.id,
          fields: fields
        })
        const data = (res && res.data) || {}
        const inserted = data.inserted || 0
        const requested = data.requested || fields.length
        this.$message.success(
          '映射完成：提交 ' + requested + ' 条，新增 ' + inserted + ' 条' +
          (inserted < requested ? '（' + (requested - inserted) + ' 条已存在，未重复写入）' : '')
        )
        this.selectedFieldKeys = []
        await this.loadColumns()
      } catch (e) {
        this.$message.error('映射失败，请稍后重试')
      }
    },
    /** 解除映射（DELETE /standard-binding/{id}，仅处理已映射项） */
    async doUnmap() {
      const targets = (this.columnList || []).filter(
        c => c.mapped && this.selectedFieldKeys.indexOf(c.columnName) !== -1 && c.bindingId
      )
      if (!targets.length) {
        this.$message.warning('所选字段中没有已映射项')
        return
      }
      let ok = 0
      for (const t of targets) {
        try {
          await del('/standard-binding/' + t.bindingId)
          ok++
        } catch (e) {
          // 单条失败不影响其余
        }
      }
      this.$message.success('已解除 ' + ok + ' 条映射' + (ok < targets.length ? '（' + (targets.length - ok) + ' 条失败）' : ''))
      this.selectedFieldKeys = []
      await this.loadColumns()
    }
  }
}
</script>

<style scoped>
.term-field-mapping {
  padding: 0;
}
.map-toolbar {
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
::v-deep .selected-row {
  background-color: #e6f7ff;
}
</style>
