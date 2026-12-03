<!--
  ResultListView —— 业务端：成果列表（动态列 + 动态筛选 + 分页）
  左：种类树    右：筛选区 / 操作区 / 动态列表（含分页）
-->
<template>
  <div class="page-wrap">
    <div class="split-layout">
      <!-- ① 种类树 -->
      <div class="split-aside">
        <CategoryTree
          :tree-data="treeData"
          :selected-key="selectedKey"
          :loading="treeLoading"
          @select="onTreeSelect"
          @refresh="reloadTree"
        />
      </div>

      <!-- ② 右主区 -->
      <div class="split-main">
        <a-alert
          v-if="errorMsg"
          type="error"
          show-icon
          :message="errorMsg"
          class="mb-sm"
        >
          <a-button slot="action" size="small" type="link" @click="loadData">重试</a-button>
        </a-alert>

        <FilterBar
          :field-defs="filterDefs"
          :options-map="optionsMap"
          @change="onFilterChange"
          @reset="onFilterReset"
        />

        <div class="action-bar">
          <div class="action-left">
            共 <span class="action-count">{{ total }}</span> 条
            <span v-if="currentCategoryName" class="text-muted">· {{ currentCategoryName }}</span>
            <a-tag v-if="drillText" color="blue" style="margin-left: 8px">{{ drillText }}</a-tag>
            <a-button v-if="drillText" type="link" size="small" @click="clearDrill">清除</a-button>
          </div>
          <div class="action-right">
            <a-button :disabled="!total" @click="onExport">
              <a-icon type="download" /> 导出 Excel
            </a-button>
          </div>
        </div>

        <DynamicListTable
          :field-defs="effectiveFieldDefs"
          :rows="rows"
          :loading="loading"
          :options-map="optionsMap"
          :page-num="pageNum"
          :page-size="pageSize"
          :total="total"
          :show-edit="false"
          :show-remove="false"
          :show-detail="true"
          @page-change="onPageChange"
          @sort-change="onSortChange"
          @detail="goDetail"
        />
      </div>
    </div>
  </div>
</template>

<script>
import CategoryTree from '../components/CategoryTree.vue'
import FilterBar from '../components/FilterBar.vue'
import DynamicListTable from '../components/DynamicListTable.vue'
import resultRecordService from '../data/resultRecordService'
import { useCategoryStore } from '../store/categoryStore'
import { AGGREGATE_FIELD_DEFS, ALL_CATEGORY_KEY } from '../config/aggregateFields'

export default {
  name: 'ResultListView',
  components: { CategoryTree, FilterBar, DynamicListTable },
  props: {
    pageParams: { type: Object, default: () => ({}) },
    platform: { type: String, default: 'business' }
  },
  data() {
    return {
      selectedKey: ALL_CATEGORY_KEY,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 20,
      keyword: '',
      filters: [],
      sortField: null,
      sortOrder: null,
      // 驾驶舱钻取条件（来自概览页图表点击）
      drill: { yearNo: '', ownerOrg: '', ownerUser: '' },
      loading: false,
      errorMsg: ''
    }
  },
  computed: {
    categoryStore() {
      return useCategoryStore()
    },
    treeData() {
      const all = {
        title: '全部成果',
        key: ALL_CATEGORY_KEY,
        status: 'ENABLED',
        children: this.categoryStore.treeData
      }
      return [all]
    },
    treeLoading() {
      return this.categoryStore.treeLoading
    },
    isAggregate() {
      return this.selectedKey === ALL_CATEGORY_KEY
    },
    /** 当前生效的钻取条件文案（空串表示无） */
    drillText() {
      const parts = []
      if (this.drill.yearNo) parts.push('年度 ' + this.drill.yearNo)
      if (this.drill.ownerOrg) parts.push('单位 ' + this.drill.ownerOrg)
      if (this.drill.ownerUser) parts.push('负责人 ' + this.drill.ownerUser)
      return parts.join(' · ')
    },
    /** 当前用于渲染列 / 筛选的字段定义 */
    effectiveFieldDefs() {
      if (this.isAggregate) return AGGREGATE_FIELD_DEFS
      const defs = this.categoryStore.fieldDefs || []
      // ★ 分组节点（CAN_HOLD_DATA=0）没有字段定义，若直接用它渲染，
      //   表格会只剩「操作」一列（用户看到的空白表）。回退到公共列。
      if (!defs.length && !this.categoryStore.fieldDefsLoading) return AGGREGATE_FIELD_DEFS
      return defs
    },
    filterDefs() {
      return this.effectiveFieldDefs.filter(d => d.status === 'ENABLED' && d.isFilterable)
    },
    optionsMap() {
      return this.categoryStore.optionsMap
    },
    currentCategoryName() {
      return this.isAggregate ? '全部成果' : (this.categoryStore.currentCategory ? this.categoryStore.currentCategory.categoryName : '')
    }
  },
  watch: {
    // 从驾驶舱点击图表跳转过来时，组件已挂载（v-show 复用），
    // created 不会再执行，必须监听 pageParams 重新套用条件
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
      // 驾驶舱钻取条件（年度 / 单位 / 负责人）
      this.drill = {
        yearNo: p.yearNo || '',
        ownerOrg: p.ownerOrg || '',
        ownerUser: p.ownerUser || ''
      }
    },
    clearDrill() {
      this.drill = { yearNo: '', ownerOrg: '', ownerUser: '' }
      this.pageNum = 1
      this.loadData()
    },
    async bootstrap() {
      await this.categoryStore.loadTree()
      await this.afterCategoryChange()
    },
    async afterCategoryChange() {
      if (this.isAggregate) {
        this.categoryStore.resetFields()
      } else {
        this.categoryStore.setSelectedCategory(this.selectedKey)
        await this.categoryStore.loadFieldDefs(this.selectedKey)
      }
      this.pageNum = 1
      await this.loadData()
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
    /** 供壳内「刷新」按钮调用 */
    reload() {
      this.loadData()
    },
    goDetail(row) {
      this.$emit('navigate', { path: 'result-detail', params: { resultId: row.id } })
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
    }
  }
}
</script>
