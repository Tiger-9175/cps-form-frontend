<template>
  <div class="mdm-source-view">
    <!-- 工具条 -->
    <div class="sv-toolbar">
      <span class="sv-label">主数据域</span>
      <a-select
        v-model="domainId"
        placeholder="请选择主数据域"
        style="width: 220px"
        show-search
        option-filter-prop="children"
        @change="onDomainChange"
      >
        <a-select-option v-for="d in domains" :key="d.id" :value="d.id">
          {{ d.domainName }}（{{ d.domainCode }}）
        </a-select-option>
      </a-select>
      <div class="sv-actions">
        <a-button type="primary" icon="plus" :disabled="!domainId" @click="openCreate">新建采集</a-button>
        <a-button icon="reload" :loading="loading" @click="loadViews">刷新</a-button>
      </div>
    </div>

    <!-- 采集视图列表 -->
    <a-card :bordered="false" size="small" class="sv-card">
      <a-table
        :columns="columns"
        :data-source="views"
        :loading="loading"
        :pagination="false"
        row-key="id"
        size="small"
      >
        <template slot="sqlCell" slot-scope="text">
          <a-tooltip :title="text">
            <span class="sv-sql">{{ text }}</span>
          </a-tooltip>
        </template>
        <template slot="statusCell" slot-scope="text">
          <a-tag :color="statusColor(text)">{{ statusText(text) }}</a-tag>
        </template>
        <template slot="actions" slot-scope="text, record">
          <a @click="openEdit(record)">编辑</a>
          <a-divider type="vertical" />
          <a @click="preview(record)">试运行</a>
          <a-divider type="vertical" />
          <a-popconfirm
            :title="'确定执行采集？将按映射写入主数据记录'"
            :get-popup-container="popupToBody"
            @confirm="execute(record)"
            ok-text="确定"
            cancel-text="取消"
          >
            <a>执行采集</a>
          </a-popconfirm>
          <a-divider type="vertical" />
          <a @click="openLogs(record)">同步日志</a>
          <a-divider type="vertical" />
          <a-popconfirm
            :title="'确定删除该采集视图？'"
            :get-popup-container="popupToBody"
            @confirm="remove(record)"
            ok-text="确定"
            cancel-text="取消"
          >
            <a class="sv-danger">删除</a>
          </a-popconfirm>
        </template>
      </a-table>
      <a-empty v-if="!loading && !views.length && domainId" description="该域下暂无采集视图" />
      <a-empty v-if="!domainId" description="请先选择主数据域" />
    </a-card>

    <!-- 新建/编辑弹窗 -->
    <a-modal
      :visible="formVisible"
      :title="formMode === 'create' ? '新建采集视图' : '编辑采集视图'"
      :confirm-loading="saving"
      ok-text="保存"
      cancel-text="取消"
      width="900px"
      :style="{ top: '40px' }"
      :body-style="{ maxHeight: 'calc(100vh - 240px)', overflowY: 'auto' }"
      @ok="saveView"
      @cancel="formVisible = false"
    >
      <a-form-model :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-model-item label="视图名称" required>
          <a-input v-model="form.viewName" placeholder="如 物料来源视图" />
        </a-form-model-item>
        <a-form-model-item label="来源 SQL" required>
          <a-textarea
            v-model="form.sourceSql"
            :rows="6"
            placeholder="SELECT MATERIAL_CODE AS code, MATERIAL_NAME AS name, SPEC FROM CPS_MDS.MDS_ITEM"
          />
          <div class="sv-hint">
            查询本库。建议用别名（AS code / AS name）与存储模型字段对应，或在下方的字段映射里手工指定。
          </div>
        </a-form-model-item>
        <a-form-model-item label="增量字段">
          <a-input v-model="form.incrementalField" placeholder="如 UPDATE_TIME（留空表示全量）" />
        </a-form-model-item>
        <a-form-model-item label="定时表达式">
          <a-input v-model="form.cronExpression" placeholder="如 0 0 5 * * ?（留空表示仅手工执行）" />
        </a-form-model-item>
        <a-form-model-item label="是否启用">
          <a-switch v-model="form.enabledBool" checked-children="启用" un-checked-children="停用" />
        </a-form-model-item>

        <!-- 字段映射 -->
        <a-form-model-item label="字段映射" :extra="'把来源 SQL 的列映射到该域的存储模型字段。未映射的列会被忽略；未映射的字段写入空值。'">
          <div class="sv-map-wrap">
            <a-table
              :columns="mappingColumns"
              :data-source="form.mappings"
              :pagination="false"
              size="small"
              row-key="_key"
            >
              <template slot="sourceCol" slot-scope="text, row">
                <a-input v-model="row.sourceField" placeholder="来源列名" size="small" />
              </template>
              <template slot="targetCol" slot-scope="text, row">
                <a-select v-model="row.attrCode" placeholder="目标字段" size="small" allow-clear style="width: 100%">
                  <a-select-option v-for="a in attrs" :key="a.attrCode" :value="a.attrCode">
                    {{ a.attrName || a.attrCode }}（{{ a.attrCode }}）
                  </a-select-option>
                </a-select>
              </template>
              <template slot="transformCol" slot-scope="text, row">
                <a-input v-model="row.transformExpr" placeholder="如 trim / upper（可空）" size="small" />
              </template>
              <template slot="opCol" slot-scope="text, row">
                <a @click="removeMapping(row)">删除</a>
              </template>
            </a-table>
            <a-button type="dashed" size="small" icon="plus" style="margin-top: 8px" @click="addMapping">
              添加映射
            </a-button>
          </div>
        </a-form-model-item>
      </a-form-model>
    </a-modal>

    <!-- 试运行弹窗 -->
    <a-modal
      :visible="previewVisible"
      title="试运行（前 10 行）"
      :footer="null"
      width="900px"
      :style="{ top: '40px' }"
      :body-style="{ maxHeight: 'calc(100vh - 240px)', overflowY: 'auto' }"
      @cancel="previewVisible = false"
    >
      <a-spin :spinning="previewLoading">
        <a-alert
          v-if="previewError"
          type="error"
          show-icon
          :message="previewError"
          style="margin-bottom: 12px"
        />
        <template v-else>
          <div class="sv-hint" style="margin-bottom: 8px">
            共返回 {{ previewRows.length }} 行，列：{{ previewColumns.map(c => c.title).join(' / ') }}
          </div>
          <a-table
            :columns="previewColumns"
            :data-source="previewRows"
            :pagination="false"
            size="small"
            :scroll="{ x: 'max-content' }"
          />
        </template>
      </a-spin>
    </a-modal>

    <!-- 同步日志弹窗 -->
    <a-modal
      :visible="logVisible"
      title="同步日志"
      :footer="null"
      width="860px"
      :style="{ top: '40px' }"
      :body-style="{ maxHeight: 'calc(100vh - 240px)', overflowY: 'auto' }"
      @cancel="logVisible = false"
    >
      <a-table
        :columns="logColumns"
        :data-source="logs"
        :loading="logLoading"
        :pagination="false"
        size="small"
        row-key="id"
      >
        <template slot="statusCell" slot-scope="text">
          <a-tag :color="statusColor(text)">{{ statusText(text) }}</a-tag>
        </template>
        <template slot="errCell" slot-scope="text">
          <a-tooltip v-if="text" :title="text"><span class="sv-err">{{ text }}</span></a-tooltip>
          <span v-else class="sv-muted">—</span>
        </template>
      </a-table>
      <a-empty v-if="!logLoading && !logs.length" description="暂无同步记录" />
    </a-modal>
  </div>
</template>

<script>
import { get, post, put, del } from '../utils/request'

const EMPTY_FORM = {
  viewName: '',
  sourceSql: '',
  incrementalField: '',
  cronExpression: '',
  enabledBool: true,
  mappings: []
}

export default {
  name: 'MdmSourceViewManage',
  data() {
    return {
      domains: [],
      domainId: undefined,
      attrs: [],
      views: [],
      loading: false,
      // 表单
      formVisible: false,
      formMode: 'create',
      saving: false,
      form: JSON.parse(JSON.stringify(EMPTY_FORM)),
      currentView: null,
      // 试运行
      previewVisible: false,
      previewLoading: false,
      previewError: '',
      previewRows: [],
      previewColumns: [],
      // 日志
      logVisible: false,
      logLoading: false,
      logs: []
    }
  },
  computed: {
    columns() {
      return [
        { title: '视图名称', dataIndex: 'viewName', key: 'viewName', width: 200 },
        {
          title: '来源 SQL',
          dataIndex: 'sourceSql',
          key: 'sourceSql',
          scopedSlots: { customRender: 'sqlCell' }
        },
        { title: '增量字段', dataIndex: 'incrementalField', key: 'incrementalField', width: 130 },
        { title: '定时', dataIndex: 'cronExpression', key: 'cronExpression', width: 130 },
        { title: '上次同步', dataIndex: 'lastSyncTime', key: 'lastSyncTime', width: 150 },
        {
          title: '结果',
          dataIndex: 'lastSyncStatus',
          key: 'lastSyncStatus',
          width: 90,
          scopedSlots: { customRender: 'statusCell' }
        },
        { title: '行数', dataIndex: 'lastSyncRowCount', key: 'lastSyncRowCount', width: 80, align: 'right' },
        { title: '操作', key: 'actions', width: 300, scopedSlots: { customRender: 'actions' } }
      ]
    },
    mappingColumns() {
      return [
        { title: '来源列名', key: 'sourceCol', width: 220, scopedSlots: { customRender: 'sourceCol' } },
        { title: '目标字段', key: 'targetCol', width: 280, scopedSlots: { customRender: 'targetCol' } },
        { title: '转换表达式', key: 'transformCol', width: 180, scopedSlots: { customRender: 'transformCol' } },
        { title: '操作', key: 'opCol', width: 70, scopedSlots: { customRender: 'opCol' } }
      ]
    },
    logColumns() {
      return [
        { title: '开始时间', dataIndex: 'startTime', key: 'startTime', width: 160 },
        {
          title: '结果',
          dataIndex: 'status',
          key: 'status',
          width: 90,
          scopedSlots: { customRender: 'statusCell' }
        },
        { title: '读取行数', dataIndex: 'readCount', key: 'readCount', width: 90, align: 'right' },
        { title: '写入行数', dataIndex: 'writeCount', key: 'writeCount', width: 90, align: 'right' },
        { title: '跳过', dataIndex: 'skipCount', key: 'skipCount', width: 80, align: 'right' },
        {
          title: '错误信息',
          dataIndex: 'errorMsg',
          key: 'errorMsg',
          scopedSlots: { customRender: 'errCell' }
        }
      ]
    }
  },
  mounted() {
    this.loadDomains()
  },
  methods: {
    async loadDomains() {
      try {
        const res = await get('/mdm/domains')
        this.domains = (res && res.data) || []
      } catch (e) {
        this.domains = []
      }
    },
    async onDomainChange(val) {
      this.views = []
      this.attrs = []
      if (!val) return
      await Promise.all([this.loadViews(), this.loadAttrs()])
    },
    async loadAttrs() {
      if (!this.domainId) return
      try {
        const res = await get('/mdm/domains/' + this.domainId + '/attributes')
        this.attrs = (res && res.data) || []
      } catch (e) {
        this.attrs = []
      }
    },
    async loadViews() {
      if (!this.domainId) return
      this.loading = true
      try {
        const res = await get('/mdm/source-views', { domainId: this.domainId })
        this.views = (res && res.data) || []
      } catch (e) {
        this.views = []
      } finally {
        this.loading = false
      }
    },
    openCreate() {
      this.formMode = 'create'
      this.currentView = null
      this.form = JSON.parse(JSON.stringify(EMPTY_FORM))
      this.form.mappings = []
      this.formVisible = true
    },
    async openEdit(record) {
      this.formMode = 'edit'
      this.currentView = record
      this.form = {
        viewName: record.viewName || '',
        sourceSql: record.sourceSql || '',
        incrementalField: record.incrementalField || '',
        cronExpression: record.cronExpression || '',
        enabledBool: record.enabled === undefined ? true : Number(record.enabled) !== 0,
        mappings: []
      }
      // 拉字段映射
      try {
        const res = await get('/mdm/source-views/' + record.id + '/field-mappings')
        const list = (res && res.data) || []
        this.form.mappings = list.map((m, i) => ({
          _key: 'm_' + i,
          sourceField: m.sourceField || '',
          attrCode: m.attrCode || '',
          transformExpr: m.transformExpr || ''
        }))
      } catch (e) {
        this.form.mappings = []
      }
      this.formVisible = true
    },
    addMapping() {
      this.form.mappings.push({
        _key: 'm_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        sourceField: '',
        attrCode: '',
        transformExpr: ''
      })
    },
    removeMapping(row) {
      const i = this.form.mappings.indexOf(row)
      if (i >= 0) this.form.mappings.splice(i, 1)
    },
    async saveView() {
      if (!this.form.viewName) {
        this.$message.warning('请填写视图名称')
        return
      }
      if (!this.form.sourceSql) {
        this.$message.warning('请填写来源 SQL')
        return
      }
      this.saving = true
      try {
        const payload = {
          domainId: this.domainId,
          viewName: this.form.viewName,
          sourceSql: this.form.sourceSql,
          incrementalField: this.form.incrementalField || null,
          cronExpression: this.form.cronExpression || null,
          enabled: this.form.enabledBool ? 1 : 0
        }
        let viewId = null
        if (this.formMode === 'create') {
          const res = await post('/mdm/source-views', payload)
          const saved = (res && res.data) || null
          viewId = saved && saved.id
        } else {
          await put('/mdm/source-views/' + this.currentView.id, payload)
          viewId = this.currentView.id
        }
        // 保存字段映射（整体覆盖）
        if (viewId) {
          // 后端 saveFieldMappings 直接接收 List<MdmFieldMapping>，不是 {mappings: [...]}
          const mappings = this.form.mappings
            .filter(m => m.sourceField && m.attrCode)
            .map(m => ({
              sourceViewId: viewId,
              sourceField: m.sourceField,
              attrCode: m.attrCode,
              transformExpr: m.transformExpr || ''
            }))
          try {
            await post('/mdm/source-views/' + viewId + '/field-mappings', mappings)
          } catch (e) {
            this.$message.warning('视图已保存，但字段映射保存失败：' + (e.message || ''))
          }
        }
        this.$message.success(this.formMode === 'create' ? '创建成功' : '保存成功')
        this.formVisible = false
        await this.loadViews()
      } catch (e) {
        // 统一提示
      } finally {
        this.saving = false
      }
    },
    async preview(record) {
      this.previewVisible = true
      this.previewLoading = true
      this.previewError = ''
      this.previewRows = []
      this.previewColumns = []
      try {
        const res = await post('/mdm/source-views/preview', { sql: record.sourceSql, limit: 10 })
        // 后端返回 { columns: [], rows: [], rowCount, costMs }
        const d = (res && res.data) || {}
        const rows = d.rows || []
        this.previewRows = rows
        const cols = d.columns || (rows.length ? Object.keys(rows[0]) : [])
        this.previewColumns = cols.map(k => ({ title: k, dataIndex: k, key: k, ellipsis: true }))
      } catch (e) {
        this.previewError = (e && e.message) || '试运行失败'
      } finally {
        this.previewLoading = false
      }
    },
    async execute(record) {
      try {
        const res = await post('/mdm/source-views/' + record.id + '/execute', {})
        const d = (res && res.data) || {}
        this.$message.success(
          '采集完成：读取 ' + (d.totalRows || 0) + ' 行，新增 ' + (d.insertedRows || 0) +
          ' 行，更新 ' + (d.updatedRows || 0) + ' 行' +
          (d.failedRows ? ('，失败 ' + d.failedRows + ' 行') : '')
        )
        await this.loadViews()
      } catch (e) {
        // 统一提示
      }
    },
    async remove(record) {
      try {
        await del('/mdm/source-views/' + record.id)
        this.$message.success('已删除')
        await this.loadViews()
      } catch (e) {
        // 统一提示
      }
    },
    async openLogs(record) {
      this.logVisible = true
      this.logLoading = true
      this.logs = []
      try {
        const res = await get('/mdm/source-views/' + record.id + '/sync-logs')
        this.logs = (res && res.data) || []
      } catch (e) {
        this.logs = []
      } finally {
        this.logLoading = false
      }
    },
    statusText(s) {
      if (!s) return '未同步'
      const v = String(s).toUpperCase()
      if (v === 'SUCCESS' || v === 'OK') return '成功'
      if (v === 'FAIL' || v === 'ERROR') return '失败'
      if (v === 'RUNNING') return '运行中'
      return s
    },
    statusColor(s) {
      if (!s) return ''
      const v = String(s).toUpperCase()
      if (v === 'SUCCESS' || v === 'OK') return 'green'
      if (v === 'FAIL' || v === 'ERROR') return 'red'
      if (v === 'RUNNING') return 'blue'
      return ''
    },
    popupToBody() {
      return document.body
    }
  }
}
</script>

<style lang="less" scoped>
@import './mdm-table.less';

.mdm-source-view {
  padding: 12px 16px 24px;
  background: #f5f7fa;
  min-height: 100%;
}

.sv-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  margin-bottom: 12px;
  background: #fff;
  border-radius: 6px;
}
.sv-label {
  font-size: 12px;
  color: #8c8c8c;
}
.sv-actions {
  margin-left: auto;
  display: flex;
  gap: 8px;
}

.sv-card {
  background: #fff;
  border-radius: 6px;
}

.sv-sql {
  display: inline-block;
  max-width: 360px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
  color: #595959;
  font-family: monospace;
  font-size: 12px;
}
.sv-danger {
  color: #f5222d;
}
.sv-muted {
  color: #bfbfbf;
}
.sv-err {
  color: #f5222d;
  display: inline-block;
  max-width: 300px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
.sv-hint {
  margin-top: 4px;
  font-size: 12px;
  color: #bfbfbf;
  line-height: 1.6;
}
.sv-map-wrap {
  background: #fafafa;
  padding: 10px;
  border-radius: 4px;
}
</style>
