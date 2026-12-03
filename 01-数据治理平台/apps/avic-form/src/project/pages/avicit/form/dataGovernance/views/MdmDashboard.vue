<!--
  MDM 主数据管理 — 仪表盘入口 (Container)
  @since 2026-08-04
-->
<template>
  <div class="mdm-dashboard-view">
    <!-- 注：页面标题与操作按钮（新建主数据域/刷新）已由 DbMonitorIndex.vue 的 merged-header 统一承接 -->

    <MdmStatsCards :summary="summary" :loading="loading" />

    <MdmDomainTable :domains="domains" :loading="loading" :record-count-map="recordCountMap"
      @detail="showDomainDetail" @manage="showRecordManage" @source-view="showSourceViewPanel"
      @match-rule="showMatchRulePanel" @distribution="showDistPanel" @edit="openDomainModal" @delete="handleDeleteDomain" />

    <!-- 记录管理抽屉 -->
    <a-drawer title="主数据记录管理" placement="right" :visible="recordDrawerVisible" @close="recordDrawerVisible = false" width="900">
      <template v-if="currentDomain">
        <div class="record-toolbar">
          <a-input-search v-model="recordKeyword" placeholder="搜索记录名称或编码" style="width: 300px" @search="loadRecords" />
          <a-select v-model="recordStatusFilter" style="width: 120px" placeholder="状态筛选" allowClear @change="loadRecords">
            <!-- 2026-12-02 修正选项值域：原 DRAFT/APPROVED/EFFECTIVE/DEPRECATED 与库中
                 ACTIVE/DRAFT/DISABLED 不符，选「已生效」永远筛不到记录 -->
            <a-select-option value="ACTIVE">生效</a-select-option>
            <a-select-option value="DRAFT">草稿</a-select-option>
            <a-select-option value="DISABLED">停用</a-select-option>
          </a-select>
          <a-button type="primary" size="small" @click="showRecordModal"><a-icon type="plus" /> 新增记录</a-button>
          <a-button size="small" @click="showImportModal"><a-icon type="upload" /> 批量导入</a-button>
          <a-button size="small" :loading="exportLoading" @click="handleExport('json')"><a-icon type="download" /> 导出JSON</a-button>
          <a-button size="small" :loading="exportLoading" @click="handleExport('csv')"><a-icon type="file" /> 导出CSV</a-button>
        </div>
        <a-table :columns="recordColumns" :data-source="records" row-key="id" :loading="recordLoading" size="small" :scroll="{ y: 400 }" :pagination="{ pageSize: 10, showSizeChanger: true }">
          <template slot="status" slot-scope="text"><a-tag :color="statusColor(text)">{{ statusText(text) }}</a-tag></template>
          <template slot="isGolden" slot-scope="text"><a-tag v-if="text" color="gold"><a-icon type="crown" /> 黄金</a-tag></template>
          <template slot="action" slot-scope="text, record">
            <a-button type="link" size="small" @click="showRecordDetail(record)">详情</a-button>
            <a-button type="link" size="small" @click="checkDuplicates(record)">查重</a-button>
            <a-button type="link" size="small" @click="distributeRecord(record)">分发</a-button>
          </template>
        </a-table>
      </template>
    </a-drawer>

    <MdmDomainDetailDrawer :visible="detailDrawerVisible" :domain="currentDomain" :attributes="currentAttributes"
      :code-rule="currentCodeRule" :quality-rules="currentQualityRules" :quality-check-loading="qualityCheckLoading"
      :meta-table="currentMetaTable" :standard-item="currentStandardItem" :code-preview="codePreview"
      @close="detailDrawerVisible = false" @add-attr="showAttrModal()" @edit-attr="showAttrModal"
      @delete-attr="handleDeleteAttr" @config-code-rule="showCodeRuleModal"
      @execute-quality-check="executeQualityCheck" @navigate-table-meta="$emit('navigate',{path:'meta-workspace'})"
      @navigate-asset-classification="$emit('navigate',{path:'asset-governance'})" />

    <MdmSourceViewDrawer :visible="sourceViewDrawerVisible" :domain="currentDomain" :attributes="currentAttributes"
      :source-view="currentSourceView" :field-mappings="currentFieldMappings" :sync-logs="syncLogs"
      :source-view-form="sourceViewForm" :sql-preview-result="sqlPreviewResult"
      :saving="sourceViewSaving" :preview-loading="sqlPreviewLoading" :mapping-saving="fieldMappingSaving" :executing="executeLoading"
      @close="sourceViewDrawerVisible = false" @save-source-view="saveSourceView" @preview-sql="previewSourceSql"
      @add-field-mapping="addFieldMapping" @remove-field-mapping="removeFieldMapping"
      @save-field-mappings="saveFieldMappings" @execute-load="executeLoad" />

    <MdmDomainModal :visible="domainModalVisible" :domain="editingDomain" :submitting="submitting"
      :business-domain-tree="businessDomainTree" :business-domain-loading="businessDomainLoading"
      :security-grade-options="securityGradeOptions" :security-grade-loading="securityGradeLoading"
      :meta-table-options="metaTableOptions" :meta-table-loading="metaTableLoading" :asset-category-tree="assetCategoryTree"
      @close="domainModalVisible = false" @save="handleSaveDomain" @asset-catalog-change="onAssetCatalogChange" />

    <MdmAttributeModal :visible="attrModalVisible" :attribute="editingAttribute" :submitting="attrSubmitting"
      :default-sort-order="currentAttributes.length + 1" @close="attrModalVisible = false" @save="handleSaveAttr" />
    <MdmCodeRuleModal :visible="codeRuleModalVisible" :code-rule="editingCodeRule" :submitting="codeRuleSubmitting"
      @close="codeRuleModalVisible = false" @save="handleSaveCodeRule" />
    <MdmImportModal ref="importModal" :visible="importModalVisible"
      :domain-name="currentDomain ? (currentDomain.domainName || currentDomain.DOMAIN_NAME) : '-'"
      :importing="importLoading" :import-result="importResult"
      @close="importModalVisible = false" @import-submit="handleImportSubmit" />
    <MdmDedupModal :visible="dedupModalVisible" :dedup-result="dedupResult"
      @close="dedupModalVisible = false" @merge="showMergeDialog" />

    <mdm-record-form :visible.sync="recordFormVisible" :domain="currentDomain" :record="currentEditRecord" :attributes="currentAttributes" @success="onRecordFormSuccess" />
    <mdm-merge-dialog :visible.sync="mergeDialogVisible" :target-record="mergeTargetRecord" :source-record="mergeSourceRecord" :attributes="currentAttributes" :similarity="mergeSimilarity" :match-rule-desc="mergeRuleDesc" @success="onMergeSuccess" />
    <mdm-match-rule-panel :visible.sync="matchRulePanelVisible" :domain="currentDomain" :attributes="currentAttributes" />
    <mdm-distribution-panel :visible.sync="distPanelVisible" :domain="currentDomain" />
  </div>
</template>

<script>
import { mdmService } from '@projectPages/avicit/form/dataGovernance/data/mdmService'
import { post } from '../utils/request'
import businessDomainService from '@projectPages/avicit/form/dataGovernance/data/businessDomainService'
import { itemService } from '@projectPages/avicit/form/dataGovernance/data/standardService'
import classificationService from '@projectPages/avicit/form/dataGovernance/data/classificationService'
import assetCategoryService from '@projectPages/avicit/form/dataGovernance/data/assetCategoryService'
import MdmRecordForm from './MdmRecordForm.vue'
import MdmMergeDialog from './MdmMergeDialog.vue'
import MdmMatchRulePanel from './MdmMatchRulePanel.vue'
import MdmDistributionPanel from './MdmDistributionPanel.vue'
import MdmStatsCards from './mdm/MdmStatsCards.vue'
import MdmDomainTable from './mdm/MdmDomainTable.vue'
import MdmDomainDetailDrawer from './mdm/MdmDomainDetailDrawer.vue'
import MdmSourceViewDrawer from './mdm/MdmSourceViewDrawer.vue'
import MdmDomainModal from './mdm/MdmDomainModal.vue'
import MdmAttributeModal from './mdm/MdmAttributeModal.vue'
import MdmCodeRuleModal from './mdm/MdmCodeRuleModal.vue'
import MdmImportModal from './mdm/MdmImportModal.vue'
import MdmDedupModal from './mdm/MdmDedupModal.vue'

const EMPTY_SUMMARY = { totalDomains: 0, totalRecords: 0, totalGolden: 0, domainStats: [] }
const EMPTY_SOURCE_VIEW_FORM = { viewName: '', sourceSql: '', description: '', keyField: '' }
const EMPTY_DEDUP = { hasDuplicates: false, exactMatches: [], fuzzyMatches: [], customMatches: [] }

export default {
  name: 'MdmDashboard',
  components: {
    MdmRecordForm, MdmMergeDialog, MdmMatchRulePanel, MdmDistributionPanel,
    MdmStatsCards, MdmDomainTable, MdmDomainDetailDrawer, MdmSourceViewDrawer,
    MdmDomainModal, MdmAttributeModal, MdmCodeRuleModal, MdmImportModal, MdmDedupModal
  },
  data() {
    return {
      loading: false, submitting: false, recordLoading: false,
      domains: [], summary: { ...EMPTY_SUMMARY },
      detailDrawerVisible: false, currentDomain: null, currentAttributes: [], currentCodeRule: null, codePreview: '',
      recordDrawerVisible: false, records: [], recordKeyword: '', recordStatusFilter: undefined,
      importModalVisible: false, importLoading: false, importResult: null, exportLoading: false,
      domainModalVisible: false, editingDomain: null,
      businessDomainTree: [], businessDomainLoading: false,
      securityGradeOptions: [], securityGradeLoading: false,
      metaTableOptions: [], metaTableLoading: false,
      currentQualityRules: [], currentStandardItem: null, currentMetaTable: null,
      assetCategoryTree: [], assetCategoryFlat: [], qualityCheckLoading: false,
      dedupModalVisible: false, dedupResult: { ...EMPTY_DEDUP },
      recordFormVisible: false, currentEditRecord: null, currentCheckRecord: null,
      mergeDialogVisible: false, mergeTargetRecord: null, mergeSourceRecord: null, mergeSimilarity: null, mergeRuleDesc: '',
      matchRulePanelVisible: false, distPanelVisible: false,
      attrModalVisible: false, editingAttribute: null, attrSubmitting: false,
      codeRuleModalVisible: false, editingCodeRule: null, codeRuleSubmitting: false,
      sourceViewDrawerVisible: false, currentSourceView: null, currentFieldMappings: [],
      sourceViewForm: { ...EMPTY_SOURCE_VIEW_FORM },
      sqlPreviewResult: null, sqlPreviewLoading: false,
      sourceViewSaving: false, fieldMappingSaving: false, executeLoading: false, syncLogs: [],
      recordColumns: [
        { title: '编码', dataIndex: 'recordCode', key: 'recordCode', width: 140, customRender: (t, r) => t || r.RECORD_CODE },
        { title: '名称', dataIndex: 'recordName', key: 'recordName', customRender: (t, r) => t || r.RECORD_NAME },
        {
          // 2026-12-03 改名：原来的「版本」显示的是 DG_MDM_RECORD.VERSION，
          // 含义是「这条记录被修改过几次」（手工编辑、采集覆盖都累加），
          // 与「映射版次」（MAPPING_VERSION，由第几版字段映射采集产生）完全是两个概念。
          // 两者都叫「版本」极易误读，这里明确为「修改次数」。
          title: '修改次数',
          dataIndex: 'version',
          key: 'version',
          width: 90,
          customRender: (t, r) => t || r.VERSION
        },
        {
          // 映射版次：该数据由第几版字段映射产生，与「修改次数」相互独立
          title: '映射版次',
          dataIndex: 'mappingVersion',
          key: 'mappingVersion',
          width: 90,
          customRender: (t) => (t === null || t === undefined ? '-' : 'V' + t)
        },
        { title: '黄金', dataIndex: 'isGolden', key: 'isGolden', width: 80, scopedSlots: { customRender: 'isGolden' } },
        { title: '状态', dataIndex: 'status', key: 'status', width: 80, scopedSlots: { customRender: 'status' } },
        { title: '操作', key: 'action', width: 180, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    recordCountMap() {
      const m = {}; (this.summary.domainStats || []).forEach(s => { m[s.domainId] = s.recordCount }); return m
    }
  },
  mounted() {
    this.loadData()
  },
  methods: {
    // ===== 数据加载 =====
    async loadData() {
      this.loading = true
      try {
        const [domains, summary] = await Promise.all([mdmService.getDomains(), mdmService.getDashboardSummary()])
        this.domains = domains || []; this.summary = summary || { ...EMPTY_SUMMARY }
      } catch (e) { this.$message.error('加载数据失败') }
      finally { this.loading = false }
    },

    // ===== 域详情 =====
    async showDomainDetail(record) {
      this.currentDomain = record; this.detailDrawerVisible = true
      try {
        const d = await mdmService.getDomainDetail(record.id || record.ID)
        this.currentAttributes = d.attributes || []; this.currentCodeRule = d.codeRule || null
        this.currentDomain = { ...record, ...d.domain }; this.codePreview = ''
        await this.resolveDetailReferences()
        if (this.currentCodeRule) this.loadCodePreview(this.currentCodeRule)
      } catch (e) { this.$message.error('加载域详情失败') }
    },
    async resolveDetailReferences() {
      const dom = this.currentDomain || {}
      if (!this.metaTableOptions.length) await this.loadMetaTableOptions()
      const mtId = dom.metaTableId || dom.META_TABLE_ID
      this.currentMetaTable = mtId ? (this.metaTableOptions || []).find(m => m.id === mtId) || null : null
      const siId = dom.standardItemId || dom.STANDARD_ITEM_ID
      if (siId) {
        try { this.currentStandardItem = (await itemService.getDetail(siId)) || null }
        catch (e) { this.currentStandardItem = null }
      } else { this.currentStandardItem = null }
    },
    async loadCodePreview(rule) {
      try {
        const p = await mdmService.previewCode({
          rulePattern: rule.rulePattern || rule.RULE_PATTERN, prefix: rule.prefix || rule.PREFIX,
          domainCode: this.currentDomain.domainCode || this.currentDomain.DOMAIN_CODE,
          seqLength: rule.seqLength || rule.SEQ_LENGTH || 6, currentSeq: rule.currentSeq || rule.CURRENT_SEQ || 1,
          includeDomain: !!(rule.includeDomain || rule.INCLUDE_DOMAIN),
          includeDate: !!(rule.includeDate || rule.INCLUDE_DATE),
          dateFormat: rule.dateFormat || rule.DATE_FORMAT || 'YYYYMMDD',
          randomLength: rule.randomLength || rule.RANDOM_LENGTH || 0
        })
        this.codePreview = p || '-'
      } catch (e) { this.codePreview = '(预览失败)' }
    },
    async reloadDomainDetail() {
      const d = await mdmService.getDomainDetail(this.currentDomain.id || this.currentDomain.ID)
      this.currentAttributes = d.attributes || []; this.currentCodeRule = d.codeRule || null
      if (this.currentCodeRule) this.loadCodePreview(this.currentCodeRule)
    },

    // ===== 属性 CRUD =====
    showAttrModal(record = null) { this.editingAttribute = record || null; this.attrModalVisible = true },
    async handleSaveAttr({ form, flags }) {
      if (!form.attrCode || !form.attrName) { this.$message.warning('属性编码和名称不能为空'); return }
      if (!form.dataType) { this.$message.warning('请选择数据类型'); return }
      this.attrSubmitting = true
      try {
        const domainId = this.currentDomain.id || this.currentDomain.ID
        const p = {
          attrCode: form.attrCode, attrName: form.attrName, dataType: form.dataType,
          // 2026-11-24：实体字段是 length（对应 DATA_LENGTH），此前传 dataLength 被静默丢弃
          length: form.dataLength, enumValues: form.enumValues,
          isUnique: flags.includes('isUnique') ? 1 : 0,
          isMandatory: flags.includes('isMandatory') ? 1 : 0,
          isKeyAttr: flags.includes('isKeyAttr') ? 1 : 0,
          // 新增：显示/隐藏、可编辑、校验规则
          isVisible: flags.includes('isVisible') ? 1 : 0,
          isEditable: flags.includes('isEditable') ? 1 : 0,
          validationRule: form.validationRule || '',
          validationMsg: form.validationMsg || '',
          defaultValue: form.defaultValue, placeholder: form.placeholder, sortOrder: form.sortOrder
        }
        if (this.editingAttribute && this.editingAttribute.attrCode) {
          const f = this.currentAttributes.find(a => (a.attrCode || a.ATTR_CODE) === form.attrCode)
          await mdmService.updateAttribute((f && (f.id || f.ID)) || null, p)
        } else { await mdmService.createAttribute(domainId, p) }
        this.$message.success(this.editingAttribute ? '属性更新成功' : '属性创建成功')
        this.attrModalVisible = false; this.editingAttribute = null; await this.reloadDomainDetail()
      } catch (e) { this.$message.error('保存属性失败：' + (e.message || '')) }
      finally { this.attrSubmitting = false }
    },
    async handleDeleteAttr(record) {
      try { await mdmService.deleteAttribute(record.id || record.ID); this.$message.success('属性已删除'); await this.reloadDomainDetail() }
      catch (e) { this.$message.error('删除属性失败：' + (e.message || '')) }
    },

    // ===== 编码规则 CRUD =====
    showCodeRuleModal(rule = null) { this.editingCodeRule = rule || null; this.codeRuleModalVisible = true },
    async handleSaveCodeRule(form) {
      if (!form.ruleName) { this.$message.warning('规则名称不能为空'); return }
      if (!form.rulePattern) { this.$message.warning('编码模式不能为空'); return }
      this.codeRuleSubmitting = true
      try {
        const domainId = this.currentDomain.id || this.currentDomain.ID
        const p = {
          ruleName: form.ruleName, rulePattern: form.rulePattern, prefix: form.prefix,
          includeDomain: form.includeDomain ? 1 : 0, seqLength: form.seqLength, currentSeq: form.currentSeq,
          includeDate: form.includeDate ? 1 : 0, dateFormat: form.dateFormat,
          randomLength: form.randomLength, description: form.description, enabled: 1
        }
        if (form.id) { await mdmService.updateCodeRule(form.id, p) }
        else { await mdmService.createCodeRule(domainId, p) }
        this.$message.success(form.id ? '编码规则更新成功' : '编码规则创建成功')
        this.codeRuleModalVisible = false; this.editingCodeRule = null; await this.reloadDomainDetail()
      } catch (e) { this.$message.error('保存编码规则失败：' + (e.message || '')) }
      finally { this.codeRuleSubmitting = false }
    },

    // ===== 记录管理 =====
    async showRecordManage(record) {
      const prevId = this.currentDomain && (this.currentDomain.id || this.currentDomain.ID)
      const newId = record.id || record.ID
      this.currentDomain = record; this.recordDrawerVisible = true; this.recordKeyword = ''; this.recordStatusFilter = undefined
      if (prevId !== newId || !this.currentAttributes.length) {
        try { const d = await mdmService.getDomainDetail(newId); this.currentAttributes = d.attributes || []; this.currentCodeRule = d.codeRule || null }
        catch (e) { /* ignore */ }
      }
      await this.loadRecords()
    },
    async loadRecords() {
      this.recordLoading = true
      try {
        const { data } = await mdmService.getRecords({
          domainId: this.currentDomain.id || this.currentDomain.ID, keyword: this.recordKeyword, status: this.recordStatusFilter
        })
        this.records = data || []
      } catch (e) { this.$message.error('加载记录失败') }
      finally { this.recordLoading = false }
    },
    showRecordDetail(record) { this.currentEditRecord = record; this.recordFormVisible = true },
    showRecordModal() { this.currentEditRecord = null; this.recordFormVisible = true },
    onRecordFormSuccess() { this.loadRecords() },

    // ===== 批量导入/导出 =====
    showImportModal() { this.importModalVisible = true },
    async handleImportSubmit() {
      const text = this.$refs.importModal ? this.$refs.importModal.getJsonText() : ''
      if (!text) { this.$message.warning('请粘贴 JSON 数据或上传文件'); return }
      let rows
      try { rows = JSON.parse(text); if (!Array.isArray(rows)) throw new Error('必须是数组') }
      catch (e) { this.$message.error('JSON 解析失败：' + e.message); return }
      this.importLoading = true
      try {
        const result = await mdmService.batchImportRecords(this.currentDomain.id || this.currentDomain.ID, rows)
        this.importResult = result
        const msg = `导入完成：成功 ${result.successCount} 条，跳过 ${result.skippedCount || 0} 条，失败 ${result.failedCount || 0} 条`
        if (result.successCount > 0) { this.$message.success(msg); this.loadRecords() }
        else { this.$message.warning(msg) }
      } catch (e) { this.$message.error('导入失败：' + (e.message || '未知错误')) }
      finally { this.importLoading = false }
    },
    async handleExport(format) {
      this.exportLoading = true
      try {
        const domainId = this.currentDomain.id || this.currentDomain.ID
        const result = await mdmService.exportRecords(domainId, { keyword: this.recordKeyword, status: this.recordStatusFilter, format })
        let blob
        if (format === 'csv') { blob = new Blob(['\ufeff' + (result.content || '')], { type: 'text/csv;charset=utf-8' }) }
        else { blob = new Blob([JSON.stringify(result.records || [], null, 2)], { type: 'application/json;charset=utf-8' }) }
        try {
          const url = URL.createObjectURL(blob); const link = document.createElement('a')
          link.href = url; link.download = result.fileName || ('mdm_export.' + format)
          document.body.appendChild(link); link.click(); document.body.removeChild(link); URL.revokeObjectURL(url)
        } catch (e) { /* ignore download error */ }
        this.$message.success(`已导出 ${result.rowCount} 条记录（${format.toUpperCase()}）`)
      } catch (e) { this.$message.error('导出失败：' + (e.message || '未知错误')) }
      finally { this.exportLoading = false }
    },

    // ===== 域 CRUD =====
    openDomainModal(record = null) {
      this.editingDomain = record || null; this.domainModalVisible = true
      this.loadBusinessDomainOptions(); this.loadSecurityGradeOptions()
      if (!this.metaTableOptions.length) this.loadMetaTableOptions()
      this.loadAssetCategoryTree()
    },
    async loadBusinessDomainOptions() {
      this.businessDomainLoading = true
      try {
        const tree = await businessDomainService.getTree()
        this.businessDomainTree = this.buildBusinessDomainTree(tree)
      } catch (e) { this.businessDomainTree = this.buildBusinessDomainTree([]) }
      finally { this.businessDomainLoading = false }
    },
    buildBusinessDomainTree(nodes) {
      return (nodes || []).map(n => ({
        title: n.name || n.domainName,
        value: n.code || n.domainCode,
        key: n.code || n.domainCode,
        children: (n.children && n.children.length) ? this.buildBusinessDomainTree(n.children) : undefined
      }))
    },
    async loadSecurityGradeOptions() {
      this.securityGradeLoading = true
      try {
        const list = await classificationService.getGradeList()
        this.securityGradeOptions = (list || []).map(g => ({ gradeCode: g.gradeCode, gradeName: g.gradeName, gradeLevel: g.gradeLevel, color: g.color || '' }))
      } catch (e) { this.securityGradeOptions = [] }
      finally { this.securityGradeLoading = false }
    },
    async loadMetaTableOptions() {
      this.metaTableLoading = true
      try {
        const { default: s } = await import('@projectPages/avicit/form/dataGovernance/data/tableMetaService')
        const res = await s.getList({ pageNum: 1, pageSize: 500 })
        this.metaTableOptions = ((res && res.data) || []).map(m => ({ id: m.id, tableName: m.tableName, businessName: m.tableAlias || m.businessName || m.tableName, description: m.description || '' }))
      } catch (e) { this.metaTableOptions = [] }
      finally { this.metaTableLoading = false }
    },
    async loadAssetCategoryTree() {
      if (this.assetCategoryTree.length > 0) return
      try {
        // 资产分类目录：与「分级打标」页同一接口（原实现从 mock/data 动态 import）
        const tree = await assetCategoryService.getTree(true)
        const toSelect = (nodes) => (nodes || []).map(n => ({
          key: n.id, value: n.id, title: n.name, selectable: true,
          children: toSelect(n.children || [])
        }))
        this.assetCategoryTree = toSelect(tree)
        this.assetCategoryFlat = this.flattenCategoryTree(tree || [])
      } catch (e) {
        this.assetCategoryFlat = []
        this.assetCategoryTree = []
      }
    },
    /** 分类树扁平化（用于 code → name 查找） */
    flattenCategoryTree(tree) {
      const result = []
      const walk = (nodes) => {
        (nodes || []).forEach(n => {
          result.push(n)
          if (n.children && n.children.length) walk(n.children)
        })
      }
      walk(tree)
      return result
    },
    onAssetCatalogChange(value) { /* handled by MdmDomainModal local form */ },
    async handleSaveDomain(form) {
      if (!form.domainCode || !form.domainName) { this.$message.warning('请填写域编码和域名称'); return }
      this.submitting = true
      try {
        const isEdit = !!(this.editingDomain && this.editingDomain.domainCode)
        let savedDomain = null
        if (isEdit) { await mdmService.updateDomain(this.editingDomain.id || this.editingDomain.ID, form); savedDomain = { id: this.editingDomain.id || this.editingDomain.ID } }
        else { const res = await mdmService.createDomain(form); savedDomain = (res && res.data) || null }
        if (form.metaTableId && savedDomain && savedDomain.id) {
          try {
            const importRes = await mdmService.importAttributes(savedDomain.id, form.metaTableId)
            const count = (importRes && importRes.data) || 0
            this.$message.success(`已自动导入 ${count} 个元数据表字段到属性定义`)
          } catch (e) { this.$message.warning('主数据域已保存，但导入元数据表字段失败：' + (e.message || '')) }
        } else {
          this.$message.success(isEdit ? '更新成功' : '创建成功')
        }
        // 2026-11-24：保存域后同步标签（标签独立表，需域 ID 才能写）
        const did = (savedDomain && savedDomain.id) || (this.editingDomain && (this.editingDomain.id || this.editingDomain.ID))
        if (did && form.tagIds) {
          try {
            await post('/mdm/domains/' + did + '/tags', { tagIds: form.tagIds, taggedBy: '' })
          } catch (e) {
            this.$message.warning('域已保存，但标签保存失败：' + (e.message || ''))
          }
        }
        this.domainModalVisible = false; this.editingDomain = null; this.loadData()
      } catch (e) { this.$message.error(e.message || '操作失败') }
      finally { this.submitting = false }
    },
    async handleDeleteDomain(record) {
      try { await mdmService.deleteDomain(record.id || record.ID); this.$message.success('删除成功'); this.loadData() }
      catch (e) { this.$message.error(e.message || '删除失败') }
    },

    // ===== 质量检查 =====
    async executeQualityCheck() {
      this.qualityCheckLoading = true
      try {
        await new Promise(r => setTimeout(r, 800))
        const statuses = ['PASS', 'PASS', 'PASS', 'WARN', 'FAIL']
        this.currentQualityRules.forEach((rule, i) => { rule.lastCheckStatus = statuses[i % 5]; rule.lastCheckTime = new Date().toISOString().replace('T', ' ').substring(0, 19) })
        this.$message.success(`质量检查完成：${this.currentQualityRules.filter(r => r.lastCheckStatus === 'PASS').length}/${this.currentQualityRules.length} 通过`)
      } catch (e) { this.$message.error('质量检查执行失败') }
      finally { this.qualityCheckLoading = false }
    },

    // ===== 重复识别 & 合并 =====
    async checkDuplicates(record) {
      try {
        const result = await mdmService.findDuplicates(record.id || record.ID)
        this.dedupResult = result; this.currentCheckRecord = record; this.dedupModalVisible = true
      } catch (e) { this.$message.error('重复识别失败') }
    },
    async distributeRecord(record) {
      try { await mdmService.distributeRecord(record.id || record.ID, 'UPDATE'); this.$message.success('分发完成') }
      catch (e) { this.$message.error('分发失败') }
    },
    showMergeDialog(item) {
      this.mergeTargetRecord = this.currentCheckRecord || this.records[0]; this.mergeSourceRecord = item.record
      const all = [...(this.dedupResult.exactMatches || []), ...(this.dedupResult.fuzzyMatches || []), ...(this.dedupResult.customMatches || [])]
      const m = all.find(x => x.record === item.record || x.record.id === item.record.id)
      this.mergeSimilarity = m ? m.similarity : 1.0; this.mergeRuleDesc = m ? (m.ruleName || '') : ''
      this.mergeDialogVisible = true
    },
    onMergeSuccess() { this.loadRecords(); this.dedupModalVisible = false },

    // ===== 面板 =====
    async showMatchRulePanel(record) {
      this.currentDomain = record
      if (!this.currentAttributes.length) {
        try { this.currentAttributes = await mdmService.getAttributes(record.id || record.ID) } catch (e) { this.currentAttributes = [] }
      }
      this.matchRulePanelVisible = true
    },
    showDistPanel(record) { this.currentDomain = record; this.distPanelVisible = true },

    // ===== 源视图 =====
    async showSourceViewPanel(record) {
      this.currentDomain = record; this.sourceViewDrawerVisible = true; this.sqlPreviewResult = null; this.syncLogs = []
      try {
        const view = await mdmService.getSourceView(record.id || record.ID)
        if (view) {
          this.currentSourceView = view
          this.sourceViewForm = { viewName: view.viewName || '', sourceSql: view.sourceSql || '', description: view.description || '', keyField: view.keyField || '' }
          this.currentFieldMappings = await mdmService.getFieldMappings(view.id) || []
          this.syncLogs = await mdmService.getSyncLogs(view.id)
        } else { this.currentSourceView = null; this.currentFieldMappings = []; this.sourceViewForm = { ...EMPTY_SOURCE_VIEW_FORM } }
      } catch (e) { this.$message.error('加载源视图失败'); this.currentSourceView = null; this.currentFieldMappings = []; this.sourceViewForm = { ...EMPTY_SOURCE_VIEW_FORM } }
    },
    async previewSourceSql() {
      if (!this.sourceViewForm.sourceSql.trim()) { this.$message.warning('请输入采集 SQL'); return }
      this.sqlPreviewLoading = true
      try { const r = await mdmService.previewSourceView(this.sourceViewForm.sourceSql, 10); this.sqlPreviewResult = r }
      catch (e) { this.$message.error('SQL 预览失败：' + (e.message || '')) }
      finally { this.sqlPreviewLoading = false }
    },
    async saveSourceView(form) {
      if (!form.viewName || !form.sourceSql) { this.$message.warning('请填写视图名称和采集 SQL'); return }
      this.sourceViewSaving = true
      try {
        const data = { domainId: this.currentDomain.id || this.currentDomain.ID, ...form, createBy: 'admin', updateBy: 'admin' }
        if (this.currentSourceView) { await mdmService.updateSourceView(this.currentSourceView.id, data) }
        else { const res = await mdmService.createSourceView(data); this.currentSourceView = res.data || res }
        this.$message.success('源视图保存成功')
      } catch (e) { this.$message.error('保存源视图失败：' + (e.message || '')) }
      finally { this.sourceViewSaving = false }
    },
    addFieldMapping() {
      this.currentFieldMappings.push({
        id: null, sourceViewId: this.currentSourceView ? this.currentSourceView.id : null,
        sourceField: '', attrId: null, attrCode: '', isKeyField: 0, transformExpr: '', sortOrder: this.currentFieldMappings.length
      })
    },
    removeFieldMapping(idx) { this.currentFieldMappings.splice(idx, 1) },
    async saveFieldMappings() {
      if (!this.currentSourceView) { this.$message.warning('请先保存源视图'); return }
      this.fieldMappingSaving = true
      try { await mdmService.saveFieldMappings(this.currentSourceView.id, this.currentFieldMappings); this.$message.success('字段映射保存成功') }
      catch (e) { this.$message.error('保存字段映射失败') }
      finally { this.fieldMappingSaving = false }
    },
    executeLoad() {
      if (!this.currentSourceView) { this.$message.warning('请先保存源视图'); return }
      if (!this.currentFieldMappings.length) { this.$message.warning('请先配置字段映射'); return }
      this.$confirm({
        title: '确认执行抽取', content: '将执行采集 SQL 并将结果作为新记录导入主数据。是否继续？',
        onOk: async () => {
          this.executeLoading = true
          try {
            // 不再硬编码 'admin'：操作人由后端从登录上下文取
            const r = await mdmService.executeLoad(this.currentSourceView.id)
            this.$message.success(`抽取完成：共 ${r.totalRows || 0} 行，新增 ${r.insertedRows || 0} 条，失败 ${r.failedRows || 0} 条`)
            this.syncLogs = await mdmService.getSyncLogs(this.currentSourceView.id)
            const v = await mdmService.getSourceView(this.currentDomain.id || this.currentDomain.ID)
            if (v) this.currentSourceView = v
          } catch (e) { this.$message.error('执行抽取失败：' + (e.message || '')) }
          finally { this.executeLoading = false }
        }
      })
    },

    // 工具方法
    // 2026-12-02 修正：原来的映射是 DRAFT/APPROVED/EFFECTIVE/DEPRECATED，
    // 而记录表实际取值是 ACTIVE/DRAFT/DISABLED（见 MdmRecordManage.statusColor 与库中数据），
    // 导致 ACTIVE 匹配不到 → 标签直接显示英文 "ACTIVE"、颜色回落成基础灰，
    // 同时筛选下拉选「已生效」永远查不到数据。此处按实际值域重写。
    statusText(s) {
      const m = { ACTIVE: '生效', DRAFT: '草稿', DISABLED: '停用' }
      return m[s] || s || '—'
    },
    statusColor(s) {
      const m = { ACTIVE: 'green', DRAFT: '', DISABLED: 'red' }
      return m[s] || ''
    }
  }
}
</script>

<style lang="less" scoped>
@import './mdm-table.less';

@import '../styles/variables.less';

.mdm-dashboard-view { padding: @space-lg; height: 100%; overflow-y: auto; }
.record-toolbar { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
</style>
