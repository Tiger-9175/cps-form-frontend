<!--
  ResultAdminListView —— 管理端：成果维护（动态列 + 新增/编辑抽屉 + 回收站）
  与业务端列表同源（同一份字段定义），额外提供新增 / 编辑 / 删除 / 回收站 / 导出。
-->
<template>
  <div class="page-wrap">
    <div class="split-layout">
      <div class="split-aside">
        <CategoryTree
          :tree-data="treeData"
          :selected-key="selectedKey"
          :loading="categoryStore.treeLoading"
          @select="onTreeSelect"
          @refresh="reloadTree"
        />
      </div>

      <div class="split-main">
        <a-alert v-if="errorMsg" type="error" show-icon :message="errorMsg" class="mb-sm">
          <a-button slot="action" size="small" type="link" @click="loadData">重试</a-button>
        </a-alert>

        <a-alert
          v-if="isAggregate"
          type="info"
          show-icon
          message="「全部成果」为只读聚合视图，新增/编辑请先在左侧选择具体成果种类"
          class="mb-sm"
        />

        <FilterBar
          :field-defs="filterDefs"
          :options-map="optionsMap"
          @change="onFilterChange"
          @reset="onFilterReset"
        />

        <div class="action-bar">
          <div class="action-left">
            共 <span class="action-count">{{ total }}</span> 条
            <span v-if="selectedCount" class="text-muted">· 已选 {{ selectedCount }} 条</span>
            <a-tag v-if="drillText" color="blue" style="margin-left: 8px">{{ drillText }}</a-tag>
            <a-button v-if="drillText" type="link" size="small" @click="clearDrill">清除</a-button>
          </div>
          <div class="action-right">
            <a-button
              v-if="syncExecutable"
              type="primary"
              ghost
              :loading="syncing"
              @click="runSync"
            >
              <a-icon type="sync" /> {{ syncing ? '同步中…' : '执行同步' }}
            </a-button>
            <a-button type="primary" :disabled="isAggregate" @click="openCreate">
              <a-icon type="plus" /> 新增成果
            </a-button>
            <a-button :disabled="isAggregate" @click="downloadTemplate">
              <a-icon type="file-excel" /> 模版下载
            </a-button>
            <a-upload
              accept=".xlsx"
              :show-upload-list="false"
              :disabled="isAggregate || importing"
              :before-upload="beforeImportUpload"
            >
              <a-button :disabled="isAggregate || importing">
                <a-icon type="upload" /> {{ importing ? '导入中…' : '批量新增' }}
              </a-button>
            </a-upload>
            <a-button :disabled="!selectedCount" @click="batchPublish">
              <a-icon type="check-circle" /> 批量发布
            </a-button>
            <a-popconfirm
              title="确认批量删除选中成果？可在回收站恢复"
              ok-text="删除"
              cancel-text="取消"
              :disabled="!selectedCount"
              @confirm="batchRemove"
            >
              <a-button :disabled="!selectedCount"><a-icon type="delete" /> 批量删除</a-button>
            </a-popconfirm>
            <a-button @click="openRecycle"><a-icon type="delete" /> 回收站</a-button>
            <a-button :disabled="!total" @click="onExport"><a-icon type="download" /> 导出</a-button>
          </div>
        </div>

        <DynamicListTable
          ref="table"
          :field-defs="effectiveFieldDefs"
          :rows="rows"
          :loading="loading"
          :options-map="optionsMap"
          :page-num="pageNum"
          :page-size="pageSize"
          :total="total"
          :selectable="true"
          :show-edit="true"
          :show-remove="true"
          :show-detail="true"
          :show-status="true"
          :show-publish="true"
          @page-change="onPageChange"
          @sort-change="onSortChange"
          @detail="goDetail"
          @edit="openEdit"
          @remove="removeRow"
          @status-change="onStatusChange"
          @selection-change="onSelectionChange"
        />
      </div>
    </div>

    <!-- 新增 / 编辑成果抽屉（动态表单） -->
    <DynamicFormDrawer
      :visible="formVisible"
      :mode="formMode"
      :field-defs="categoryStore.fieldDefs"
      :record="editingRecord"
      :options-map="optionsMap"
      :saving="saving"
      :loading="categoryStore.fieldDefsLoading"
      @save="onSave"
      @close="formVisible = false"
    />

    <!-- 批量导入结果 -->
    <ImportResultModal :visible="importVisible" :result="importResult" @close="importVisible = false" />

    <!-- 回收站 -->
    <a-modal
      title="回收站"
      :visible="recycleVisible"
      :footer="null"
      :width="860"
      @cancel="recycleVisible = false"
    >
      <a-spin :spinning="recycleLoading">
        <a-table
          :columns="recycleColumns"
          :data-source="recycleRows"
          :pagination="false"
          size="small"
          row-key="id"
        >
          <template slot="action" slot-scope="text, record">
            <a-popconfirm title="确认恢复该成果？" ok-text="恢复" cancel-text="取消" @confirm="restoreRow(record)">
              <a-button type="link" size="small">恢复</a-button>
            </a-popconfirm>
          </template>
        </a-table>
        <a-empty v-if="!recycleLoading && !recycleRows.length" description="回收站为空" />
      </a-spin>
    </a-modal>
  </div>
</template>

<script>
import CategoryTree from '../components/CategoryTree.vue'
import FilterBar from '../components/FilterBar.vue'
import DynamicListTable from '../components/DynamicListTable.vue'
import DynamicFormDrawer from '../components/DynamicFormDrawer.vue'
import ImportResultModal from './ImportResultModal.vue'
import resultRecordService from '../data/resultRecordService'
import resultSyncService from '../data/resultSyncService'
import { useCategoryStore } from '../store/categoryStore'
import { AGGREGATE_FIELD_DEFS, ALL_CATEGORY_KEY } from '../config/aggregateFields'

export default {
  name: 'ResultAdminListView',
  components: { CategoryTree, FilterBar, DynamicListTable, DynamicFormDrawer, ImportResultModal },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      selectedKey: null,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 20,
      keyword: '',
      filters: [],
      sortField: null,
      sortOrder: null,
      // 驾驶舱钻取条件（年度/单位/负责人/状态/待完善）
      drill: { yearNo: '', ownerOrg: '', ownerUser: '', status: '', incompleteOnly: false },
      loading: false,
      errorMsg: '',
      selectedCount: 0,
      selectedIds: [],
      formVisible: false,
      formMode: 'create',
      editingRecord: null,
      saving: false,
      recycleVisible: false,
      recycleLoading: false,
      recycleRows: [],
      importVisible: false,
      importing: false,
      importResult: null,
      // 数据同步（仅配置了 SQL 映射的成果类型可用）
      syncConfig: null,
      syncing: false
    }
  },
  computed: {
    categoryStore() {
      return useCategoryStore()
    },
    treeData() {
      return [{
        title: '全部成果',
        key: ALL_CATEGORY_KEY,
        status: 'ENABLED',
        children: this.categoryStore.treeData
      }]
    },
    isAggregate() {
      return !this.selectedKey || this.selectedKey === ALL_CATEGORY_KEY
    },
    /** 当前生效的钻取条件文案（空串表示无） */
    drillText() {
      const parts = []
      if (this.drill.status === 'DRAFT') parts.push('仅草稿')
      if (this.drill.status === 'PUBLISHED') parts.push('仅已发布')
      if (this.drill.status === 'UNPUBLISHED') parts.push('仅已下架')
      if (this.drill.incompleteOnly) parts.push('仅待完善')
      if (this.drill.yearNo) parts.push('年度 ' + this.drill.yearNo)
      if (this.drill.ownerOrg) parts.push('单位 ' + this.drill.ownerOrg)
      if (this.drill.ownerUser) parts.push('负责人 ' + this.drill.ownerUser)
      return parts.join(' · ')
    },
    /** 仅「配置了 SQL 映射且启用」的成果类型显示「执行同步」 */
    syncExecutable() {
      return !this.isAggregate && !!(this.syncConfig && this.syncConfig.executable)
    },
    effectiveFieldDefs() {
      if (this.isAggregate) return AGGREGATE_FIELD_DEFS
      const defs = this.categoryStore.fieldDefs || []
      // ★ 分组节点（CAN_HOLD_DATA=0）没有字段定义，若直接用它渲染，
      //   表格会只剩「状态 / 操作」两列（用户看到的空白表）。回退到公共列。
      if (!defs.length && !this.categoryStore.fieldDefsLoading) return AGGREGATE_FIELD_DEFS
      return defs
    },
    filterDefs() {
      return this.effectiveFieldDefs.filter(d => d.status === 'ENABLED' && d.isFilterable)
    },
    optionsMap() {
      return this.categoryStore.optionsMap
    },
    recycleColumns() {
      return [
        { title: '成果编号', dataIndex: 'resultCode', width: 150 },
        { title: '成果名称', dataIndex: 'resultName', width: 220 },
        { title: '所属种类', dataIndex: 'categoryName', width: 140 },
        { title: '删除时间', dataIndex: 'updateTime', width: 170 },
        { title: '操作', key: 'action', width: 100, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  watch: {
    // 管理端标签页是 v-show 复用，created 只跑一次；
    // 从驾驶舱跳转过来必须监听 pageParams 重新套用钻取条件
    pageParams: {
      deep: true,
      handler() {
        this.initFromParams()
        this.pageNum = 1
        this.loadData()
      }
    }
  },
  created() {
    this.initFromParams()
    this.bootstrap()
  },
  methods: {
    initFromParams() {
      const p = this.pageParams || {}
      if (p.keyword) this.keyword = p.keyword
      if (p.categoryId) this.selectedKey = String(p.categoryId)
      if (p.filters && Array.isArray(p.filters)) this.filters = p.filters
      // 驾驶舱钻取条件
      this.drill = {
        yearNo: p.yearNo || '',
        ownerOrg: p.ownerOrg || '',
        ownerUser: p.ownerUser || '',
        status: p.status || '',
        incompleteOnly: !!p.incompleteOnly
      }
    },
    clearDrill() {
      this.drill = { yearNo: '', ownerOrg: '', ownerUser: '', status: '', incompleteOnly: false }
      this.pageNum = 1
      this.loadData()
    },
    async bootstrap() {
      await this.categoryStore.loadTree()
      const first = this.categoryStore.flat.find(c => c.canHoldData)
      if (!this.selectedKey && first) this.selectedKey = String(first.id)
      await this.afterCategoryChange()
    },
    async afterCategoryChange() {
      if (this.isAggregate) {
        this.categoryStore.resetFields()
      } else {
        this.categoryStore.setSelectedCategory(this.selectedKey)
        await this.categoryStore.loadFieldDefs(this.selectedKey)
      }
      await this.loadSyncConfig()
      this.pageNum = 1
      await this.loadData()
    },
    /** 读取该成果类型的同步配置（决定是否显示「执行同步」按钮） */
    async loadSyncConfig() {
      if (this.isAggregate) {
        this.syncConfig = null
        return
      }
      try {
        this.syncConfig = await resultSyncService.getConfig(this.selectedKey)
      } catch (e) {
        this.syncConfig = null
      }
    },
    runSync() {
      const cfg = this.syncConfig || {}
      const last = cfg.lastRunTime
        ? `上次执行：${cfg.lastRunTime}（${cfg.lastResult || '-'}）`
        : '该成果类型尚未执行过同步'
      const state = cfg.recordStatus === 'PUBLISHED' ? '已发布' : '草稿（需人工补全后发布）'
      const auto = cfg.syncIntervalMin > 0 ? `自动同步：每 ${cfg.syncIntervalMin} 分钟` : '自动同步：未启用'
      const check = cfg.fullCheckIntervalMin > 0
        ? `全量对账：每 ${cfg.fullCheckIntervalMin} 分钟（上次 ${cfg.lastFullCheckTime || '未执行'}）`
        : '全量对账：未启用'
      this.$confirm({
        title: '执行数据同步？',
        content: `将按配置的源 SQL 增量采集最多 ${cfg.maxRows || 500} 行，采集记录状态为「${state}」。${last}；${auto}；${check}`,
        okText: '执行',
        cancelText: '取消',
        onOk: () => this.doSync()
      })
    },
    async doSync() {
      this.syncing = true
      try {
        const r = await resultSyncService.execute(this.selectedKey)
        if (r && r.resultStatus === 'EMPTY') {
          this.$message.info('已追平：没有需要同步的数据')
        } else if (r) {
          this.$message.success(
            `同步完成：读 ${r.rowsRead} / 增 ${r.inserted} / 改 ${r.updated} / 跳过 ${r.skipped}，耗时 ${r.elapsedMs} ms`
          )
          // 超长内容会被按字节截断（不报错但会丢尾部），单独提示
          if (r.truncatedCnt && r.truncatedCnt > 0) {
            this.$message.warning(
              `${r.truncatedCnt} 个字段值因超长被截断（字段值上限 2000 字节，约 666 个汉字）`,
              6
            )
          }
        }
        await this.loadSyncConfig()
        await this.loadData()
      } catch (e) {
        // request.js 已提示
      } finally {
        this.syncing = false
      }
    },
    async reloadTree() {
      await this.categoryStore.loadTree()
    },
    async onTreeSelect(key) {
      if (String(key) === String(this.selectedKey)) return
      this.selectedKey = key
      this.keyword = ''
      this.filters = []
      // 换分类后原排序字段可能不存在，清空并回落默认排序
      this.sortField = null
      this.sortOrder = null
      await this.afterCategoryChange()
      if (this.$refs.table) this.$refs.table.clearSelection()
      this.selectedCount = 0
    },
    onFilterChange(q) {
      this.keyword = q.keyword || ''
      this.filters = q.filters || []
      this.pageNum = 1
      this.loadData()
    },
    onFilterReset() {
      this.keyword = ''
      this.filters = []
      this.pageNum = 1
    },
    onPageChange({ pageNum, pageSize }) {
      this.pageNum = pageNum
      this.pageSize = pageSize
      this.loadData()
    },
    onSortChange({ field, order }) {
      // order 为 null 表示用户取消排序；此时清空，回落字段配置的默认排序
      this.sortField = order ? field : null
      this.sortOrder = order || null
      this.pageNum = 1
      this.loadData()
    },
    onSelectionChange(list) {
      const rows = list || []
      this.selectedCount = rows.length
      this.selectedIds = rows.map(r => r.id)
    },
    /**
     * 批量发布：采集进来的记录默认都是草稿，逐条点太慢
     * 发布后后端会标记概览快照失效，下次进「成果概览」自动刷新
     */
    batchPublish() {
      if (!this.selectedIds.length) {
        this.$message.warning('请先勾选要发布的成果')
        return
      }
      const n = this.selectedIds.length
      this.$confirm({
        title: `确认发布选中的 ${n} 条成果？`,
        content: '发布后将在业务端「成果概览」与「成果列表」中可见；已是已发布状态的记录会自动跳过。',
        okText: '批量发布',
        cancelText: '取消',
        onOk: async () => {
          try {
            const res = await resultRecordService.batchChangeStatus(this.selectedIds, 'PUBLISHED')
            this.$message.success((res && res.message) || '批量发布完成')
            this.selectedCount = 0
            this.selectedIds = []
            if (this.$refs.table) this.$refs.table.clearSelection()
            await this.loadData()
          } catch (e) {
            // request.js 已提示
          }
        }
      })
    },
    /**
     * 状态流转：草稿 → 发布 / 已发布 → 下架
     * ★ 采集进来的记录默认是 DRAFT，必须能在这里发布，否则业务端永远看不到
     */
    onStatusChange({ row, status }) {
      if (!row || !row.id) return
      const isPublish = status === 'PUBLISHED'
      this.$confirm({
        title: isPublish ? '确认发布该成果？' : '确认下架该成果？',
        content: isPublish
          ? '发布后将在业务端「成果概览」与「成果列表」中可见。'
          : '下架后业务端不再展示，数据保留，可再次发布。',
        okText: isPublish ? '发布' : '下架',
        cancelText: '取消',
        onOk: async () => {
          try {
            await resultRecordService.changeStatus(row.id, status)
            this.$message.success(isPublish ? '已发布' : '已下架')
            await this.loadData()
          } catch (e) {
            // request.js 已提示
          }
        }
      })
    },
    async loadData() {
      this.loading = true
      this.errorMsg = ''
      const payload = {
        categoryId: this.isAggregate ? null : this.selectedKey,
        keyword: this.keyword,
        filters: this.filters,
        sortField: this.sortField,
        sortOrder: this.sortOrder,
        yearNo: this.drill.yearNo || null,
        ownerOrg: this.drill.ownerOrg || null,
        ownerUser: this.drill.ownerUser || null,
        status: this.drill.status || null,
        incompleteOnly: this.drill.incompleteOnly || null,
        pageNum: this.pageNum,
        pageSize: this.pageSize
      }
      try {
        const res = this.isAggregate
          ? await resultRecordService.aggregate(payload)
          : await resultRecordService.query(payload)
        this.rows = res.rows
        this.total = res.total
      } catch (e) {
        this.rows = []
        this.total = 0
        this.errorMsg = '成果列表加载失败，请稍后重试'
      } finally {
        this.loading = false
      }
    },
    reload() {
      this.loadData()
    },
    goDetail(row) {
      this.$emit('navigate', { path: 'result-detail', params: { resultId: row.id } })
    },

    // ===== 新增 / 编辑 =====
    openCreate() {
      if (this.isAggregate) {
        this.$message.warning('请先在左侧选择具体成果种类')
        return
      }
      this.formMode = 'create'
      this.editingRecord = null
      this.formVisible = true
    },
    openEdit(row) {
      this.formMode = 'edit'
      this.editingRecord = row
      this.formVisible = true
    },
    async onSave(values) {
      this.saving = true
      try {
        if (this.formMode === 'edit' && this.editingRecord) {
          await resultRecordService.updateRecord(this.editingRecord.id, {
            id: this.editingRecord.id,
            categoryId: this.selectedKey,
            values: values
          })
          this.$message.success('保存成功')
        } else {
          const created = await resultRecordService.createRecord({
            categoryId: this.selectedKey,
            status: 'DRAFT',
            values: values
          })
          this.$message.success('保存成功')
          // 新增后可继续上传附件：把新建记录设为编辑目标并保持抽屉打开
          if (created && created.id) {
            this.formMode = 'edit'
            this.editingRecord = { id: created.id, valuesMap: values }
          } else {
            this.formVisible = false
          }
        }
        await this.loadData()
      } catch (e) {
        // 已提示
      } finally {
        this.saving = false
      }
    },
    async removeRow(row) {
      try {
        await resultRecordService.removeRecord(row.id)
        this.$message.success('已删除，可在回收站恢复')
        await this.loadData()
      } catch (e) {
        // 已提示
      }
    },
    async batchRemove() {
      const list = this.$refs.table ? this.$refs.table.getSelection() : []
      if (!list.length) return
      for (const row of list) {
        try {
          await resultRecordService.removeRecord(row.id)
        } catch (e) {
          // 单条失败不阻断
        }
      }
      this.$message.success(`已删除 ${list.length} 条`)
      this.selectedCount = 0
      if (this.$refs.table) this.$refs.table.clearSelection()
      await this.loadData()
    },

    // ===== 回收站 =====
    async openRecycle() {
      this.recycleVisible = true
      this.recycleLoading = true
      try {
        const res = await resultRecordService.recycle({ pageNum: 1, pageSize: 100 })
        this.recycleRows = res.rows
      } catch (e) {
        this.recycleRows = []
      } finally {
        this.recycleLoading = false
      }
    },
    async restoreRow(row) {
      try {
        await resultRecordService.restore(row.id)
        this.$message.success('已恢复')
        this.recycleRows = this.recycleRows.filter(r => r.id !== row.id)
        await this.loadData()
      } catch (e) {
        // 已提示
      }
    },

    async onExport() {
      try {
        await resultRecordService.exportRecords({
          categoryId: this.isAggregate ? null : this.selectedKey,
          keyword: this.keyword,
          filters: this.filters
        })
        this.$message.success('导出已开始，请稍候')
      } catch (e) {
        // 已提示
      }
    },

    // ===== 模版下载 / 批量导入（09 设计 §2–§4）=====
    async downloadTemplate() {
      try {
        await resultRecordService.downloadImportTemplate(this.selectedKey)
        // ★ 浏览器若拦截了下载，代码是感知不到的，文案要给用户可自查的提示
        this.$message.success('模板已开始下载；若未出现文件，请检查浏览器是否拦截了下载', 6)
      } catch (e) {
        if (e && e.__rsBiz) this.$message.error(e.message)
      }
    },
    /** a-upload beforeUpload 拦截：返回 false 阻止自动上传，改为手动 FormData POST */
    beforeImportUpload(file) {
      if (this.isAggregate) {
        this.$message.warning('请先在左侧选择具体成果种类')
        return false
      }
      if (!/\.xlsx$/i.test(file.name)) {
        this.$message.error('仅支持 .xlsx 文件，请将 xls 另存为 xlsx 后上传')
        return false
      }
      this.doImport(file)
      return false
    },
    async doImport(file) {
      this.importing = true
      try {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('categoryId', this.selectedKey)
        const result = await resultRecordService.importRecords(formData)
        this.importResult = result
        this.importVisible = true
        if (result && result.success > 0) {
          await this.loadData()
        }
      } catch (e) {
        if (e && e.__rsBiz) this.$message.error(e.message)
      } finally {
        this.importing = false
      }
    }
  }
}
</script>
