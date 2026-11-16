<!--
  资产分级打标页面组件
  功能：
    1. 资产列表（vxe-table，支持多选 checkbox）
    2. 三级分类：核心 / 重要 / 一般
    3. 三维标签：业务 / 技术 / 安全（多选）
    4. 批量应用分级与标签到已选资产
    5. 支持关键词、资产等级、更新时间范围筛选与分页
  样式规范：航枢设计令牌（@brand-primary / @bg-color-light / @card-radius / @shadow-1）
-->
<template>
  <div class="asset-classification-view">
    <!-- 页面标题栏 --><!-- 筛选栏 -->
    <a-card :bordered="false" size="small" class="filter-card">
      <a-row type="flex" align="middle" :gutter="12">
        <a-col>
          <span class="filter-label">关键词：</span>
          <a-input
            v-model="filters.keyword"
            placeholder="搜索业务名称 / 编码"
            allowClear
            style="width: 200px;"
            @change="onFilterChange"
          >
            <a-icon slot="prefix" type="search" />
          </a-input>
        </a-col>
        <a-col>
          <span class="filter-label">资产等级：</span>
          <a-select
            v-model="filters.assetLevel"
            placeholder="全部等级"
            allowClear
            style="width: 130px;"
            @change="onFilterChange"
          >
            <a-select-option value="CORE">核心</a-select-option>
            <a-select-option value="IMPORTANT">重要</a-select-option>
            <a-select-option value="NORMAL">一般</a-select-option>
          </a-select>
        </a-col>
        <a-col>
          <span class="filter-label">更新时间：</span>
          <NativeDateRangePicker
            v-model="dateRange"
            :placeholder="['开始时间', '结束时间']"
            @change="onFilterChange"
            style="width: 280px;"
          />
        </a-col>
        <a-col flex="auto" style="text-align: right;">
          <span class="result-count">共 {{ filteredList.length }} 条资产</span>
        </a-col>
      </a-row>
    </a-card>

    <!-- 左右分栏 -->
    <a-row :gutter="16">
      <!-- 左侧：资产列表 -->
      <a-col :span="16">
        <a-card :bordered="false" size="small" class="table-card" title="资产列表">
          <vxe-table
            ref="assetTable"
            :data="pagedList"
            size="small"
            width="100%"
            max-height="520"
            :row-config="{ isHover: true, keyField: 'id' }"
            :checkbox-config="{ highlight: true }"
            @checkbox-all="onSelectChange"
            @checkbox-change="onSelectChange"
          >
            <!-- 复选框 -->
            <vxe-column type="checkbox" width="50" align="center" />
            <!-- 业务名称 -->
            <vxe-column field="businessName" title="业务名称" min-width="170">
              <template #default="{ row }">
                <span class="biz-name-cell">{{ row.businessName || '-' }}</span>
                <div class="biz-code">{{ row.businessCode || '-' }}</div>
              </template>
            </vxe-column>
            <!-- 业务域 -->
            <vxe-column field="businessDomainId" title="数据架构" width="120">
              <template #default="{ row }">
                <a-tag color="blue">{{ getDomainName(row.businessDomainId) }}</a-tag>
              </template>
            </vxe-column>
            <!-- 当前等级 -->
            <vxe-column field="assetLevel" title="当前等级" width="100" align="center">
              <template #default="{ row }">
                <a-tag :color="getLevelTagColor(row.assetLevel)">{{ getLevelLabel(row.assetLevel) }}</a-tag>
              </template>
            </vxe-column>
            <!-- 业务标签 -->
            <vxe-column title="业务标签" min-width="160">
              <template #default="{ row }">
                <a-tag
                  v-for="t in getTagsByType(row, 'BUSINESS')"
                  :key="t.id"
                  :color="t.tagColor || 'blue'"
                >{{ t.tagName }}</a-tag>
                <span v-if="getTagsByType(row, 'BUSINESS').length === 0" class="empty-text">-</span>
              </template>
            </vxe-column>
            <!-- 技术标签 -->
            <vxe-column title="技术标签" min-width="160">
              <template #default="{ row }">
                <a-tag
                  v-for="t in getTagsByType(row, 'TECHNICAL')"
                  :key="t.id"
                  :color="t.tagColor || 'blue'"
                >{{ t.tagName }}</a-tag>
                <span v-if="getTagsByType(row, 'TECHNICAL').length === 0" class="empty-text">-</span>
              </template>
            </vxe-column>
            <!-- 安全标签（已废弃，引导到分类分级管理） -->
            <vxe-column title="安全标签（旧）" min-width="160">
              <template #default="{ row }">
                <a-tag
                  v-for="t in getTagsByType(row, 'SECURITY')"
                  :key="t.id"
                  :color="t.tagColor || 'blue'"
                >{{ t.tagName }}</a-tag>
                <span v-if="getTagsByType(row, 'SECURITY').length === 0" class="empty-text">-</span>
              </template>
            </vxe-column>
          </vxe-table>

          <!-- 分页器 -->
          <a-pagination
            :current="pageNum"
            :page-size="pageSize"
            :total="filteredList.length"
            :page-size-options="['10', '20', '50', '100']"
            :show-size-changer="true"
            :show-quick-jumper="true"
            :show-total="(total) => `共 ${total} 条`"
            @change="onPageChange"
            @showSizeChange="onSizeChange"
            style="margin-top: 16px; text-align: right;"
          />
        </a-card>
      </a-col>

      <!-- 右侧：分级打标操作区 -->
      <a-col :span="8">
        <a-card :bordered="false" size="small" class="ops-card" title="分级打标操作">
          <!-- 已选资产数量 -->
          <div class="selected-info">
            <a-icon type="profile" class="selected-icon" />
            <span>已选 <strong class="selected-count">{{ selectedCount }}</strong> 个资产</span>
          </div>

          <a-divider style="margin: 12px 0;" />

          <a-form layout="vertical">
            <!-- 打标口径：表元数据（DG_TABLE_BUSINESS_META） / 业务对象（DG_BUSINESS_OBJECT） -->
            <a-form-item label="打标对象">
              <a-radio-group v-model="classifyTarget" button-style="solid" @change="onTargetChange">
                <a-radio-button value="TABLE">表元数据</a-radio-button>
                <a-radio-button value="OBJECT">业务对象</a-radio-button>
              </a-radio-group>
              <div class="target-hint">
                {{ classifyTarget === 'TABLE'
                  ? '按物理表打标：等级与资产分类写入表元数据；标签仅业务对象支持'
                  : '按业务对象打标：等级与标签一次写入，与资产目录/盘点口径一致' }}
              </div>
            </a-form-item>
            <a-form-item label="资产等级">
              <a-radio-group v-model="classifyForm.assetLevel" button-style="solid">
                <a-radio-button value="CORE">核心</a-radio-button>
                <a-radio-button value="IMPORTANT">重要</a-radio-button>
                <a-radio-button value="NORMAL">一般</a-radio-button>
              </a-radio-group>
            </a-form-item>
            <a-form-item label="资产分类（GB/T 47949）">
              <a-tree-select
                v-model="classifyForm.assetCategoryCode"
                :tree-data="assetCategoryTree"
                :dropdown-style="{ maxHeight: '300px', overflow: 'auto' }"
                :placeholder="classifyTarget === 'OBJECT' ? '业务对象无资产分类字段，切到「表元数据」可用' : '选择资产分类目录'"
                :disabled="classifyTarget === 'OBJECT'"
                allow-clear
                tree-default-expand-all
                style="width: 100%;"
                @change="onAssetCategoryChange"
              />
            </a-form-item>
            <a-form-item label="业务标签">
              <a-select
                v-model="classifyForm.businessTags"
                mode="multiple"
                placeholder="选择业务标签"
                allowClear
                style="width: 100%;"
              >
                <a-select-option v-for="t in tagDict.BUSINESS" :key="t.id" :value="t.id">
                  {{ t.tagName }}
                </a-select-option>
              </a-select>
            </a-form-item>
            <a-form-item label="技术标签">
              <a-select
                v-model="classifyForm.technicalTags"
                mode="multiple"
                placeholder="选择技术标签"
                allowClear
                style="width: 100%;"
              >
                <a-select-option v-for="t in tagDict.TECHNICAL" :key="t.id" :value="t.id">
                  {{ t.tagName }}
                </a-select-option>
              </a-select>
            </a-form-item>
            <a-form-item label="安全标签">
              <a-select
                v-model="classifyForm.securityTags"
                mode="multiple"
                placeholder="选择安全标签"
                allowClear
                style="width: 100%;"
              >
                <a-select-option v-for="t in tagDict.SECURITY" :key="t.id" :value="t.id">
                  {{ t.tagName }}
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-form>

          <a-button
            type="primary"
            icon="check"
            block
            :disabled="selectedCount === 0"
            @click="handleBatchApply"
          >批量应用分级与标签</a-button>
          <a-button icon="undo" block style="margin-top: 8px;" @click="resetClassifyForm">重置</a-button>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<script>
import assetCategoryService from '../data/assetCategoryService'
import tableMetaService from '../data/tableMetaService'
import businessDomainService from '../data/businessDomainService'
import businessObjectService from '../data/businessObjectService'
import { get, post } from '../utils/request'

import NativeDateRangePicker from '../components/NativeDateRangePicker.vue'

export default {
  name: 'AssetClassificationView',
  components: { NativeDateRangePicker },
  data() {
    return {
      loading: true,
      assetList: [],          // 全量资产列表
      tagDict: { BUSINESS: [], TECHNICAL: [], SECURITY: [] }, // 标签字典（真实接口）
      businessDomainMap: {},  // 数据架构ID → 名称
      // 打标口径：TABLE=表元数据（默认，与历史行为一致）/ OBJECT=业务对象
      classifyTarget: 'TABLE',
      applying: false,
      allTags: [],            // 全部标签
      selectedIds: [],        // 选中的资产ID
      assetCategoryTree: [],  // GB/T 47949 资产分类目录树
      assetCategoryFlat: [],  // 扁平分类列表（用于查找 code→name）

      classifyForm: {
        assetLevel: '',
        assetCategoryCode: undefined,
        assetCategoryName: '',
        businessTags: [],
        technicalTags: [],
        securityTags: []
      },
      pageNum: 1,
      pageSize: 10,
      filters: { keyword: '', assetLevel: undefined },
      dateRange: []           // 更新时间范围（NativeDateRangePicker v-model）
    }
  },
  computed: {
    /**
     * 基于筛选条件过滤
     */
    filteredList() {
      const kw = (this.filters.keyword || '').trim().toLowerCase()
      const level = this.filters.assetLevel
      const [start, end] = this.dateRange || []
      return this.assetList.filter(row => {
        if (kw) {
          const name = (row.businessName || '').toLowerCase()
          const code = (row.businessCode || '').toLowerCase()
          if (!name.includes(kw) && !code.includes(kw)) return false
        }
        if (level && row.assetLevel !== level) return false
        if (start || end) {
          const t = (row.updateTime || '').slice(0, 10)
          if (start && t < start) return false
          if (end && t > end) return false
        }
        return true
      })
    },
    /**
     * 分页
     */
    pagedList() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredList.slice(startIdx, startIdx + this.pageSize)
    },
    /**
     * 已选数量
     */
    selectedCount() {
      return this.selectedIds.length
    }
  },
  mounted() {
    this.loadData()
    // 标签字典与业务域名称走真实接口
    this.loadTagDict()
    this.loadBusinessDomains()
    this.loadAssetCategoryTree()
  },
  methods: {
    /**
     * 标签字典：GET /asset-classification/tags
     * 后端 tagType 可能是小写（business/security/domain/custom），统一转大写后分组。
     */
    async loadTagDict() {
      try {
        const res = await get('/asset-classification/tags')
        const list = (res && res.data) || []
        const dict = { BUSINESS: [], TECHNICAL: [], SECURITY: [] }
        list.forEach(t => {
          const type = (t.tagType || '').toUpperCase()
          if (dict[type]) dict[type].push(t)
        })
        this.tagDict = dict
      } catch (e) {
        this.tagDict = { BUSINESS: [], TECHNICAL: [], SECURITY: [] }
      }
    },
    /**
     * 业务域名称字典：与「数据架构管理」同一接口
     */
    async loadBusinessDomains() {
      try {
        const list = await businessDomainService.getList()
        const map = {}
        ;(list || []).forEach(d => {
          if (d && d.id != null) map[d.id] = d.name
        })
        this.businessDomainMap = map
      } catch (e) {
        this.businessDomainMap = {}
      }
    },
    /**
     * 加载 GB/T 47949 资产分类目录树
     */
    async loadAssetCategoryTree() {
      try {
        const tree = await assetCategoryService.getTree(true)
        this.assetCategoryFlat = this.flattenCategoryTree(tree)
        this.assetCategoryTree = this.buildCategoryTreeSelect(tree)
      } catch (e) {
        // 接口失败保持空态，不回退 mock 分类树
        this.assetCategoryFlat = []
        this.assetCategoryTree = []
      }
    },
    flattenCategoryTree(tree) {
      const result = []
      const walk = (nodes) => {
        if (!nodes) return
        nodes.forEach(n => {
          result.push({ id: n.id, code: n.code, name: n.name, parentId: n.parentId, levelNum: n.levelNum })
          if (n.children) walk(n.children)
        })
      }
      walk(tree)
      return result
    },
    buildCategoryTreeSelect(tree) {
      return tree.map(n => this.toCategoryTreeNode(n))
    },
    toCategoryTreeNode(node) {
      return {
        key: node.id,
        value: node.code,
        title: node.name,
        selectable: true,
        children: node.children ? node.children.map(c => this.toCategoryTreeNode(c)) : []
      }
    },
    buildCategoryTreeSelectFromList(list) {
      const map = {}
      const roots = []
      list.forEach(n => {
        map[n.id] = { key: n.id, value: n.code, title: n.name, selectable: true, children: [] }
      })
      list.forEach(n => {
        if (n.parentId && map[n.parentId]) {
          map[n.parentId].children.push(map[n.id])
        } else {
          roots.push(map[n.id])
        }
      })
      return roots
    },
    /**
     * 资产分类选择变更：自动填充名称
     */
    onAssetCategoryChange(code) {
      if (code) {
        const cat = this.assetCategoryFlat.find(c => c.code === code)
        this.classifyForm.assetCategoryName = cat ? cat.name : ''
      } else {
        this.classifyForm.assetCategoryName = ''
      }
    },
    /**
     * V5.3: 生产模式调用 tableMetaService 加载资产数据（含三套标签）
     */
    async loadData() {
      this.loading = true
      try {
        if (this.classifyTarget === 'OBJECT') {
          // 业务对象口径：与资产目录/盘点同源
          const rows = await businessObjectService.getCatalog()
          this.assetList = (rows || []).map(b => ({
            id: b.id,
            businessName: b.businessName || '-',
            businessCode: b.businessCode || '-',
            businessDomainId: b.businessDomainId || '',
            assetLevel: (b.assetLevel || '').toUpperCase() || 'NORMAL',
            assetCategoryCode: '',
            assetCategoryName: '',
            updateTime: b.updateTime || b.lastUpdatedTime || '',
            tags: b.tags || []
          }))
        } else {
          const res = await tableMetaService.getList()
          const tables = Array.isArray(res) ? res : (res.data || res.records || [])
          this.assetList = tables.map((t, idx) => ({
            id: t.id || idx + 1,
            businessName: t.tableAlias || t.tableName || '-',
            businessCode: t.tableName || '-',
            businessDomainId: t.domainId || '',
            // 后端已返回扁平 assetLevel（表元数据新增列），兼容历史 labels 嵌套结构
            assetLevel: t.assetLevel || (t.labels && t.labels.securityLevel) || 'NORMAL',
            assetCategoryCode: t.assetCategoryCode || (t.labels && t.labels.assetCategoryCode) || '',
            assetCategoryName: t.assetCategoryName || (t.labels && t.labels.assetCategoryName) || '',
            updateTime: t.updateTime || t.updatedAt || '',
            tags: t.tags || []
          }))
        }
      } catch (e) {
        this.$message.error('资产数据加载失败')
        this.assetList = []
      } finally {
        this.loading = false
      }
    },
    /**
     * 切换打标口径：清空选择与表单并重新加载数据
     */
    onTargetChange() {
      this.assetList = []
      this.selectedIds = []
      this.resetClassifyForm()
      this.loadData()
    },
    /**
     * vxe-table 选择变化
     */
    onSelectChange({ records }) {
      this.selectedIds = (records || []).map(r => r.id)
    },
    /**
     * 批量应用分级和标签
     * Mock 模式：本地更新资产并弹出成功消息
     */
    async handleBatchApply() {
      if (this.selectedIds.length === 0) {
        this.$message.warning('请先勾选要打标的资产')
        return
      }
      const { assetLevel, assetCategoryCode, assetCategoryName, businessTags, technicalTags, securityTags } = this.classifyForm
      const tagIds = [].concat(businessTags || [], technicalTags || [], securityTags || [])
      const hasLevel = !!assetLevel
      const hasCategory = !!assetCategoryCode
      const hasTags = tagIds.length > 0
      if (!hasLevel && !hasCategory && !hasTags) {
        this.$message.warning('请选择要应用的资产等级、资产分类或标签')
        return
      }

      // ===== 口径一：业务对象（等级 + 标签一次落库，与资产目录/盘点一致）=====
      if (this.classifyTarget === 'OBJECT') {
        if (!hasLevel) {
          this.$message.warning('业务对象打标必须选择资产等级（接口要求）')
          return
        }
        this.applying = true
        try {
          await post('/asset-classification/batch-apply', {
            businessObjectIds: this.selectedIds,
            // 后端 DTO 为 @NotBlank，且磁盘取值为小写 core/important/normal
            assetLevel: String(assetLevel).toLowerCase(),
            tagIds
          })
          this.$message.success('已对 ' + this.selectedIds.length + ' 个业务对象应用分级与标签')
          this.afterApply()
        } catch (e) {
          // 请求层已弹出具体错误
        } finally {
          this.applying = false
        }
        return
      }

      // ===== 口径二：表元数据（等级走 batch-level，分类走 updateLabels）=====
      if (hasTags) {
        this.$message.info('表元数据不支持标签，已忽略标签选择')
      }
      this.applying = true
      try {
        if (hasLevel) {
          // 原实现只改本地数组，等级从未落库；现已由 /table-meta/batch-level 持久化
          await post('/table-meta/batch-level', {
            ids: this.selectedIds,
            assetLevel: String(assetLevel).toUpperCase()
          })
        }
        if (hasCategory) {
          await Promise.all(this.selectedIds.map(id =>
            tableMetaService.updateLabels(id, { assetCategoryCode, assetCategoryName })
              .catch(() => null)
          ))
        }
        this.$message.success('已对 ' + this.selectedIds.length + ' 张表应用分级与分类')
        this.afterApply()
      } catch (e) {
        this.$message.error('应用失败，请稍后重试')
      } finally {
        this.applying = false
      }
    },
    /**
     * 应用成功后的清理与刷新
     */
    afterApply() {
      if (this.$refs.assetTable) this.$refs.assetTable.clearCheckboxRow()
      this.selectedIds = []
      this.resetClassifyForm()
      this.loadData()
    },
    /**
     * 重置打标表单
     */
    resetClassifyForm() {
      this.classifyForm = {
        assetLevel: '',
        assetCategoryCode: undefined,
        assetCategoryName: '',
        businessTags: [],
        technicalTags: [],
        securityTags: []
      }
    },
    /**
     * 等级颜色映射（hex）
     */
    getLevelColor(level) {
      const map = { CORE: '#EF4444', IMPORTANT: '#F59E0B', NORMAL: '#52C41A' }
      return map[level] || '#8c8c8c'
    },
    /**
     * 等级标签文本
     */
    getLevelLabel(level) {
      const map = { CORE: '核心', IMPORTANT: '重要', NORMAL: '一般' }
      return map[level] || '未分级'
    },
    /**
     * 等级 a-tag 颜色
     */
    getLevelTagColor(level) {
      const map = { CORE: 'red', IMPORTANT: 'orange', NORMAL: 'green' }
      return map[level] || 'default'
    },
    /**
     * 业务域名称
     */
    getDomainName(domainId) {
      if (domainId == null) return '-'
      const name = (this.businessDomainMap && this.businessDomainMap[domainId]) || ''
      return name || '-'
    },
    /**
     * 获取资产的某类标签
     */
    getTagsByType(row, type) {
      if (!row || !row.tags) return []
      // 后端 tagType 可能是小写（business/security），统一大写后比较
      const target = (type || '').toUpperCase()
      return row.tags.filter(t => ((t && t.tagType) || '').toUpperCase() === target)
    },
    /**
     * 筛选变化重置分页
     */
    onFilterChange() {
      this.pageNum = 1
    },
    /**
     * 分页页码变化
     */
    onPageChange(page, pageSize) {
      this.pageNum = page
      this.pageSize = pageSize
    },
    /**
     * 分页每页条数变化
     */
    onSizeChange(current, size) {
      this.pageNum = 1
      this.pageSize = size
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.asset-classification-view {
  padding: @space-lg;
}

/* 打标口径切换的说明文字 */
.target-hint {
  margin-top: 6px;
  font-size: 12px;
  line-height: 18px;
  color: #8c8c8c;
}

/* 筛选栏 */
.filter-card {
  margin-bottom: @space-md;
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

.filter-label {
  color: @text-color-secondary;
  font-size: @font-size-body;
  margin-right: @space-xs;
}

.result-count {
  color: @text-color-muted;
  font-size: @font-size-body;
  font-weight: @font-weight-semibold;
}

/* 表格卡片 */
.table-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

.biz-name-cell {
  color: @text-color;
  font-weight: @font-weight-semibold;
}

.biz-code {
  font-size: @font-size-sm;
  color: @text-color-muted;
  font-family: @font-family-data;
}

.empty-text {
  color: @text-color-disabled;
}

/* 操作区卡片 */
.ops-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

.selected-info {
  display: flex;
  align-items: center;
  gap: @space-xs;
  padding: @space-sm @space-md;
  background: @brand-primary-bg;
  border-radius: 4px;
  border-left: 3px solid @brand-primary;
  color: @text-color-secondary;
  font-size: @font-size-body;
}

.selected-icon {
  color: @brand-primary;
}

.selected-count {
  color: @brand-primary;
  font-size: @font-size-h3;
  margin: 0 2px;
}

/* vxe-table 表头样式（设计令牌） */
.asset-classification-view ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.asset-classification-view ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}

.asset-classification-view ::v-deep .vxe-table .vxe-header--column .vxe-cell {
  font-weight: @font-weight-semibold;
}
</style>
