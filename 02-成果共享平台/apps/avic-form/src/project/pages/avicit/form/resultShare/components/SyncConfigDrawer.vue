<!--
  SyncConfigDrawer —— 「字段配置」里的数据同步映射抽屉
  ★ 源 SQL → 列解析 → 逐列映射到本成果类型的字段；被映射字段自动加锁（定义锁 + 值只读）
  ★ 映射非必选：不保存即视为该成果类型未启用数据同步
-->
<template>
  <a-drawer
    title="数据同步映射"
    :visible="visible"
    :width="1000"
    :mask-closable="false"
    :body-style="{ paddingBottom: '76px' }"
    @close="handleClose"
  >
    <a-spin :spinning="loading">
      <a-alert
        type="info"
        show-icon
        class="mb-md"
        message="通过一段只读 SQL 采集数据并增量写入本成果类型"
        description="被映射的字段会锁定（字段名/类型/必填/校验不可再改，值只能由同步写入）；未映射的字段保持人工维护，可正常编辑。"
      />

      <a-form-model :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-model-item label="源 SQL" :required="true">
          <a-textarea
            v-model="form.sourceSql"
            :rows="8"
            placeholder="SELECT ID, NAME, UPD_TIME, ... FROM YOUR_TABLE WHERE ..."
          />
          <div class="field-tip">
            只允许单条 SELECT（配置保存时会做只读校验）；平台会把它包成内联视图使用。
            <a-button type="link" size="small" :loading="probing" @click="doProbe">解析列</a-button>
            <a-button
              type="link"
              size="small"
              :disabled="!form.sourceSql"
              :loading="previewing"
              @click="doPreview"
            >试运行</a-button>
          </div>
        </a-form-model-item>

        <a-form-model-item label="增量列">
          <a-select
            v-model="form.watermarkColumn"
            :options="columnOptions"
            allow-clear
            show-search
            option-filter-prop="label"
            placeholder="建议选择：更新时间 / 自增主键"
          />
          <div class="field-tip">
            不选 = 全量差集模式：每次与目标表比对，只写新增或变化的行（数据量大时较慢）。
          </div>
        </a-form-model-item>

        <a-form-model-item label="采集记录状态">
          <a-radio-group v-model="form.recordStatus">
            <a-radio value="DRAFT">草稿（推荐，人工补全后发布）</a-radio>
            <a-radio value="PUBLISHED">直接发布</a-radio>
          </a-radio-group>
        </a-form-model-item>

        <a-form-model-item label="单次行数上限">
          <a-input-number v-model="form.maxRows" :min="1" :max="5000" :step="100" />
          <span class="field-tip-inline">默认 500；每次点「执行同步」处理一批，游标自动向后推进</span>
        </a-form-model-item>

        <a-form-model-item label="自动同步间隔">
          <a-input-number v-model="form.syncIntervalMin" :min="0" :max="10080" :step="10" />
          <span class="field-tip-inline">分钟；0 = 仅在「成果维护」手动点「执行同步」（默认）</span>
        </a-form-model-item>

        <a-form-model-item label="全量对账间隔">
          <a-input-number v-model="form.fullCheckIntervalMin" :min="0" :max="10080" :step="60" />
          <span class="field-tip-inline">分钟；0 = 不对账（默认）</span>
          <div v-if="form.fullCheckIntervalMin > 0" class="field-tip" style="color:#EF4444">
            对账会把「源 SQL 查不到、但成果端仍存在」的记录置入回收站（可恢复）。
            只有源 SQL 返回<strong>全量</strong>数据时才可开启；若源 SQL 自带过滤条件，会把被过滤掉的记录误判为"已删除"。
          </div>
        </a-form-model-item>

        <a-form-model-item label="启用状态">
          <a-switch v-model="form.status" checked-children="启用" un-checked-children="停用" />
          <span class="field-tip-inline">停用后「成果维护」不再显示「执行同步」按钮</span>
        </a-form-model-item>
      </a-form-model>

      <a-divider orientation="left">字段映射（源列 → 成果字段）</a-divider>

      <a-empty v-if="!rows.length" description="请先填写源 SQL 并点击「解析列」" />

      <template v-else>
        <a-alert
          v-if="!hasPk"
          type="warning"
          show-icon
          class="mb-sm"
          message="请至少勾选一个「主键」列（用于重复采集去重）"
        />

        <vxe-table
          :data="rows"
          border
          size="small"
          show-overflow="title"
          :scroll-x="{ enabled: true }"
          :row-config="{ isHover: true }"
          max-height="420"
        >
          <vxe-column field="sourceColumn" title="源列" width="180" />
          <vxe-column field="jdbcType" title="源类型" width="120" />
          <vxe-column title="目标字段" width="280">
            <template #default="{ row }">
              <a-select
                v-model="row.fieldKey"
                :options="fieldOptions"
                allow-clear
                show-search
                option-filter-prop="label"
                placeholder="不映射"
                style="width: 100%"
              />
            </template>
          </vxe-column>
          <vxe-column title="主键" width="80" align="center">
            <template #default="{ row }">
              <a-checkbox v-model="row.isPk" />
            </template>
          </vxe-column>
          <vxe-column title="冗余语义" width="150">
            <template #default="{ row }">
              <a-select
                v-model="row.semanticRole"
                :options="roleOptions"
                :disabled="!row.fieldKey"
                style="width: 100%"
              />
            </template>
          </vxe-column>
        </vxe-table>
      </template>
    </a-spin>

    <div class="drawer-footer">
      <a-button @click="handleClose">取消</a-button>
      <a-button v-if="configId" type="danger" ghost :loading="removing" @click="removeConfig">
        删除配置
      </a-button>
      <a-button type="primary" :loading="saving" @click="save">保存</a-button>
    </div>

    <!-- 试运行结果（只读预览，不写库） -->
    <a-modal
      v-model="previewVisible"
      title="试运行（仅预览前 20 行，不写库）"
      :width="1100"
      :footer="null"
    >
      <a-alert
        v-if="previewTruncated"
        type="info"
        show-icon
        class="mb-sm"
        message="结果超过 20 行，仅展示前 20 行"
      />
      <a-table
        size="small"
        :columns="previewColumns"
        :data-source="previewRows"
        :pagination="false"
        :scroll="{ x: 'max-content' }"
        row-key="__idx"
      />
    </a-modal>
  </a-drawer>
</template>

<script>
import resultSyncService from '../data/resultSyncService'
import { isMappableField } from '../utils/fieldType'

/** 冗余列语义选项（与后端 SEMANTIC_ROLE 枚举一致） */
const ROLE_OPTIONS = [
  { value: 'NONE', label: '不映射' },
  { value: 'CODE', label: '成果编号' },
  { value: 'NAME', label: '成果名称' },
  { value: 'YEAR', label: '年度' },
  { value: 'OWNER', label: '负责人' },
  { value: 'ORG', label: '主承单位' }
]

export default {
  name: 'SyncConfigDrawer',
  props: {
    visible: { type: Boolean, default: false },
    categoryId: { type: [Number, String], default: null },
    /** 该成果类型的字段定义（用于"目标字段"下拉） */
    fieldDefs: { type: Array, default: () => [] }
  },
  data() {
    return {
      loading: false,
      saving: false,
      removing: false,
      probing: false,
      previewing: false,
      configId: null,
      columns: [],
      rows: [],
      form: this.emptyForm(),
      previewVisible: false,
      previewColumns: [],
      previewRows: [],
      previewTruncated: false,
      roleOptions: ROLE_OPTIONS
    }
  },
  computed: {
    columnOptions() {
      return this.columns.map(c => ({
        value: c.name,
        label: c.name + (c.jdbcType ? '（' + c.jdbcType + '）' : '')
      }))
    },
    fieldOptions() {
      return (this.fieldDefs || [])
        .filter(isMappableField)
        .map(d => ({ value: d.fieldKey, label: d.fieldName + '（' + d.fieldKey + '）' }))
    },
    hasPk() {
      return this.rows.some(r => r.isPk)
    }
  },
  watch: {
    visible(v) {
      if (v) this.init()
    }
  },
  methods: {
    emptyForm() {
      return {
        sourceSql: '',
        watermarkColumn: null,
        recordStatus: 'DRAFT',
        maxRows: 500,
        syncIntervalMin: 0,
        fullCheckIntervalMin: 0,
        status: true,
        remark: ''
      }
    },
    async init() {
      if (!this.categoryId) return
      this.loading = true
      this.columns = []
      this.rows = []
      this.configId = null
      this.form = this.emptyForm()
      try {
        const cfg = await resultSyncService.getConfig(this.categoryId)
        if (!cfg) return
        this.configId = cfg.id
        this.form = {
          sourceSql: cfg.sourceSql || '',
          watermarkColumn: cfg.watermarkColumn || null,
          recordStatus: cfg.recordStatus || 'DRAFT',
          maxRows: cfg.maxRows ? Number(cfg.maxRows) : 500,
          syncIntervalMin: cfg.syncIntervalMin ? Number(cfg.syncIntervalMin) : 0,
          fullCheckIntervalMin: cfg.fullCheckIntervalMin ? Number(cfg.fullCheckIntervalMin) : 0,
          status: cfg.status !== 'DISABLED',
          remark: cfg.remark || ''
        }
        let cols = []
        try {
          cols = await resultSyncService.probe(cfg.sourceSql)
        } catch (e) {
          cols = []
        }
        this.columns = cols
        this.rows = this.buildRows(cols, cfg.mappings || [])
      } catch (e) {
        // request.js 已提示
      } finally {
        this.loading = false
      }
    },
    /** 把「列元数据 + 已有映射」合并成表格行（按列名不区分大小写对齐） */
    buildRows(cols, mappings) {
      const byCol = {}
      ;(mappings || []).forEach(m => {
        if (m && m.sourceColumn) byCol[String(m.sourceColumn).toUpperCase()] = m
      })
      return (cols || []).map(c => {
        const m = byCol[String(c.name).toUpperCase()]
        return {
          sourceColumn: c.name,
          jdbcType: c.jdbcType || '',
          fieldKey: m ? (m.fieldKey || null) : null,
          isPk: m ? (m.isPk === '1' || m.isPk === true) : false,
          semanticRole: m ? (m.semanticRole || 'NONE') : 'NONE'
        }
      })
    },
    currentMappings() {
      return this.rows.map(r => ({
        sourceColumn: r.sourceColumn,
        fieldKey: r.fieldKey,
        isPk: r.isPk ? '1' : '0',
        semanticRole: r.semanticRole
      }))
    },
    async doProbe() {
      if (!this.form.sourceSql || !this.form.sourceSql.trim()) {
        this.$message.warning('请先填写源 SQL')
        return
      }
      this.probing = true
      try {
        const cols = await resultSyncService.probe(this.form.sourceSql)
        const kept = this.currentMappings()
        this.columns = cols
        this.rows = this.buildRows(cols, kept)
        this.$message.success('已解析 ' + cols.length + ' 列')
      } catch (e) {
        // 已提示
      } finally {
        this.probing = false
      }
    },
    async doPreview() {
      if (!this.form.sourceSql || !this.form.sourceSql.trim()) {
        this.$message.warning('请先填写源 SQL')
        return
      }
      this.previewing = true
      try {
        const data = await resultSyncService.preview(this.form.sourceSql, 20)
        this.previewColumns = (data.columns || []).map(c => ({
          title: c.name,
          dataIndex: c.name,
          width: 160,
          ellipsis: true
        }))
        this.previewRows = (data.rows || []).map((r, i) => ({ ...r, __idx: i }))
        this.previewTruncated = !!data.truncated
        this.previewVisible = true
      } catch (e) {
        // 已提示
      } finally {
        this.previewing = false
      }
    },
    buildPayload() {
      const mappings = this.rows
        .filter(r => r.isPk || r.fieldKey)
        .map((r, i) => ({
          sourceColumn: r.sourceColumn,
          fieldKey: r.fieldKey || null,
          isPk: !!r.isPk,
          semanticRole: r.fieldKey ? (r.semanticRole || 'NONE') : 'NONE',
          sortNo: (i + 1) * 10
        }))
      return {
        categoryId: this.categoryId,
        sourceSql: this.form.sourceSql,
        watermarkColumn: this.form.watermarkColumn || null,
        recordStatus: this.form.recordStatus,
        maxRows: this.form.maxRows,
        syncIntervalMin: this.form.syncIntervalMin || 0,
        fullCheckIntervalMin: this.form.fullCheckIntervalMin || 0,
        status: this.form.status ? 'ENABLED' : 'DISABLED',
        remark: this.form.remark || null,
        mappings
      }
    },
    async save() {
      if (!this.form.sourceSql || !this.form.sourceSql.trim()) {
        this.$message.warning('请填写源 SQL')
        return
      }
      if (!this.rows.length) {
        this.$message.warning('请先点击「解析列」')
        return
      }
      const payload = this.buildPayload()
      if (!payload.mappings.length) {
        this.$message.warning('请至少配置一条字段映射（可只勾选主键列）')
        return
      }
      if (!payload.mappings.some(m => m.isPk)) {
        this.$message.warning('请至少勾选一个主键列（用于重复采集去重）')
        return
      }
      this.saving = true
      try {
        await resultSyncService.saveConfig(payload)
        this.$message.success('保存成功，已锁定映射字段')
        this.$emit('saved')
      } catch (e) {
        // 已提示
      } finally {
        this.saving = false
      }
    },
    removeConfig() {
      this.$confirm({
        title: '删除数据同步配置？',
        content: '将解除全部字段锁（恢复可编辑），已采集的历史值保留，不会删除成果数据。',
        okText: '删除',
        okType: 'danger',
        cancelText: '取消',
        onOk: async () => {
          this.removing = true
          try {
            await resultSyncService.removeConfig(this.categoryId)
            this.$message.success('已删除配置')
            this.$emit('saved')
          } catch (e) {
            // 已提示
          } finally {
            this.removing = false
          }
        }
      })
    },
    handleClose() {
      this.$emit('close')
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.field-tip {
  color: @text-color-muted;
  font-size: @font-size-sm;
  margin-top: 4px;
}

.field-tip-inline {
  margin-left: 10px;
  color: @text-color-muted;
  font-size: @font-size-sm;
}
</style>
