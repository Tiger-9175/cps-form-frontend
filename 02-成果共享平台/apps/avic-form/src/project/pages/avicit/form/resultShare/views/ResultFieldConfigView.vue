<!--
  ResultFieldConfigView —— 管理端：字段配置（左树 + 字段列表 + 新增/编辑抽屉）
  同一份字段定义驱动「列表列 / 表单控件 / 详情展示 / 筛选条件」四处渲染。
-->
<template>
  <div class="page-wrap">
    <div class="split-layout">
      <div class="split-aside">
        <CategoryTree
          :tree-data="categoryStore.treeData"
          :selected-key="selectedKey"
          :loading="categoryStore.treeLoading"
          @select="onTreeSelect"
          @refresh="reloadTree"
        />
      </div>

      <div class="split-main">
        <a-empty v-if="!selectedKey" description="请从左侧选择成果种类" />

        <a-empty
          v-else-if="selectedNode && !selectedNode.canHoldData"
          description="该节点为分组节点，不承载成果字段"
        />

        <template v-else>
          <div class="page-card">
            <div class="section-title">
              <span class="section-bar"></span>
              <span>{{ selectedNode ? selectedNode.categoryName : '' }} · 字段定义</span>
              <span class="text-muted" style="font-weight: normal">
                （编码：{{ selectedNode ? selectedNode.categoryCode : '-' }}）
              </span>
            </div>

            <div class="action-bar mb-md">
              <div class="action-left">
                已配置 <span class="action-count">{{ categoryStore.fieldDefs.length }}</span> 个字段
                （启用 <span class="action-count">{{ enabledCount }}</span> / 停用
                <span class="action-count">{{ disabledCount }}</span>）
              </div>
              <div class="action-right">
                <a-button @click="openSync">
                  <a-icon type="sync" /> 数据同步映射
                </a-button>
                <a-popconfirm
                  title="将复制父节点全部字段（复制一份，可独立修改），确认继续？"
                  ok-text="继承"
                  cancel-text="取消"
                  @confirm="inheritFromParent"
                >
                  <a-button><a-icon type="copy" /> 从父节点继承</a-button>
                </a-popconfirm>
                <a-button type="primary" @click="openCreate">
                  <a-icon type="plus" /> 新增字段
                </a-button>
              </div>
            </div>

            <a-alert
              v-if="!categoryStore.fieldDefsLoading && !categoryStore.fieldDefs.length"
              type="info"
              show-icon
              message="该类成果尚未配置展示字段"
              description="可点击「从父节点继承」快速复制父节点字段，或点击「新增字段」逐个维护。未配置字段前，成果列表与表单将为空。"
              class="mb-md"
            />

            <a-spin :spinning="categoryStore.fieldDefsLoading">
              <vxe-table
                :data="sortedFields"
                border
                size="small"
                show-overflow="title"
                :scroll-x="{ enabled: true }"
                :row-config="{ isHover: true }"
                max-height="560"
              >
                <vxe-column field="sortNo" title="排序" width="70" align="center" />
                <vxe-column field="fieldName" title="字段名" width="150" />
                <vxe-column field="fieldKey" title="字段键" width="130" />
                <vxe-column field="sourceType" title="来源" width="90" align="center">
                  <template #default="{ row }">
                    <a-tag v-if="row.syncLocked" color="blue">采集</a-tag>
                    <span v-else class="text-muted">自建</span>
                  </template>
                </vxe-column>
                <vxe-column field="fieldType" title="类型" width="110">
                  <template #default="{ row }">{{ typeLabel(row.fieldType) }}</template>
                </vxe-column>
                <vxe-column field="isRequired" title="必填" width="80" align="center">
                  <template #default="{ row }">
                    <a-icon :type="row.isRequired ? 'check-circle' : 'stop'" :style="{ color: row.isRequired ? '#059669' : '#cbd5e1' }" />
                  </template>
                </vxe-column>
                <vxe-column field="showInList" title="列表" width="70" align="center">
                  <template #default="{ row }">
                    <a-icon :type="row.showInList ? 'check-circle' : 'stop'" :style="{ color: row.showInList ? '#059669' : '#cbd5e1' }" />
                  </template>
                </vxe-column>
                <vxe-column field="showInForm" title="表单" width="70" align="center">
                  <template #default="{ row }">
                    <a-icon :type="row.showInForm ? 'check-circle' : 'stop'" :style="{ color: row.showInForm ? '#059669' : '#cbd5e1' }" />
                  </template>
                </vxe-column>
                <vxe-column field="showInDetail" title="详情" width="70" align="center">
                  <template #default="{ row }">
                    <a-icon :type="row.showInDetail ? 'check-circle' : 'stop'" :style="{ color: row.showInDetail ? '#059669' : '#cbd5e1' }" />
                  </template>
                </vxe-column>
                <vxe-column field="isFilterable" title="筛选" width="70" align="center">
                  <template #default="{ row }">
                    <a-icon :type="row.isFilterable ? 'check-circle' : 'stop'" :style="{ color: row.isFilterable ? '#059669' : '#cbd5e1' }" />
                  </template>
                </vxe-column>
                <vxe-column field="isDefaultSort" title="默认排序" width="100" align="center">
                  <template #default="{ row }">
                    <a-tag v-if="row.isDefaultSort" color="blue">
                      {{ row.defaultSortDir === 'DESC' ? '倒序' : '正序' }}
                    </a-tag>
                    <span v-else class="text-muted">-</span>
                  </template>
                </vxe-column>
                <vxe-column field="listWidth" title="列宽" width="80" align="center" />
                <vxe-column field="optionsSource" title="选项来源" width="110" />
                <vxe-column field="status" title="状态" width="90" align="center">
                  <template #default="{ row }">
                    <a-tag :color="row.status === 'ENABLED' ? 'green' : ''">
                      {{ row.status === 'ENABLED' ? '启用' : '停用' }}
                    </a-tag>
                  </template>
                </vxe-column>
                <vxe-column title="操作" width="240" fixed="right" align="center">
                  <template #default="{ row }">
                    <a-button type="link" size="small" :disabled="isFirst(row)" @click="swapSort(row, -1)">↑</a-button>
                    <a-button type="link" size="small" :disabled="isLast(row)" @click="swapSort(row, 1)">↓</a-button>
                    <a-button type="link" size="small" @click="openEdit(row)">编辑</a-button>
                    <a-popconfirm
                      :title="row.status === 'ENABLED' ? '停用后该字段从列表/表单/详情/筛选消失，数据保留。确认？' : '确认恢复该字段？'"
                      ok-text="确认"
                      cancel-text="取消"
                      @confirm="toggleStatus(row)"
                    >
                      <a-button type="link" size="small">
                        {{ row.status === 'ENABLED' ? '停用' : '恢复' }}
                      </a-button>
                    </a-popconfirm>
                  </template>
                </vxe-column>

                <template #empty>
                  <div class="table-empty"><a-empty description="暂无字段定义" /></div>
                </template>
              </vxe-table>
            </a-spin>
          </div>
        </template>
      </div>
    </div>

    <FieldConfigDrawer
      :visible="drawerVisible"
      :category-id="selectedKey"
      :field="editingField"
      :dicts="dicts"
      @saved="onSaved"
      @close="drawerVisible = false"
    />

    <!-- 数据同步映射（源 SQL → 字段），保存后自动锁定被映射字段 -->
    <SyncConfigDrawer
      :visible="syncVisible"
      :category-id="selectedKey"
      :field-defs="categoryStore.fieldDefs"
      @saved="onSyncSaved"
      @close="syncVisible = false"
    />
  </div>
</template>

<script>
import CategoryTree from '../components/CategoryTree.vue'
import FieldConfigDrawer from '../components/FieldConfigDrawer.vue'
import SyncConfigDrawer from '../components/SyncConfigDrawer.vue'
import resultFieldDefService from '../data/resultFieldDefService'
import resultDictService from '../data/resultDictService'
import { useCategoryStore } from '../store/categoryStore'
import { FIELD_TYPE_LABELS } from '../utils/fieldType'

export default {
  name: 'ResultFieldConfigView',
  components: { CategoryTree, FieldConfigDrawer, SyncConfigDrawer },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      selectedKey: null,
      drawerVisible: false,
      syncVisible: false,
      editingField: null,
      dicts: []
    }
  },
  computed: {
    categoryStore() {
      return useCategoryStore()
    },
    selectedNode() {
      if (!this.selectedKey) return null
      return this.categoryStore.flat.find(c => String(c.id) === String(this.selectedKey)) || null
    },
    sortedFields() {
      return [...this.categoryStore.fieldDefs].sort((a, b) => a.sortNo - b.sortNo)
    },
    enabledCount() {
      return this.categoryStore.fieldDefs.filter(d => d.status === 'ENABLED').length
    },
    disabledCount() {
      return this.categoryStore.fieldDefs.length - this.enabledCount
    }
  },
  created() {
    this.bootstrap()
  },
  methods: {
    typeLabel(t) {
      return FIELD_TYPE_LABELS[t] || t
    },
    async bootstrap() {
      await this.categoryStore.loadTree()
      try {
        this.dicts = await resultDictService.list()
      } catch (e) {
        this.dicts = []
      }
      const first = this.categoryStore.flat.find(c => c.canHoldData) || this.categoryStore.flat[0]
      if (first) await this.onTreeSelect(String(first.id))
    },
    async reloadTree() {
      await this.categoryStore.loadTree()
    },
    async onTreeSelect(key) {
      this.selectedKey = key
      await this.categoryStore.loadFieldDefs(key)
    },
    openCreate() {
      this.editingField = null
      this.drawerVisible = true
    },
    openEdit(row) {
      this.editingField = row
      this.drawerVisible = true
    },
    async onSaved() {
      this.drawerVisible = false
      await this.categoryStore.loadFieldDefs(this.selectedKey)
    },
    openSync() {
      if (!this.selectedKey) {
        this.$message.warning('请先选择成果种类')
        return
      }
      this.syncVisible = true
    },
    async onSyncSaved() {
      this.syncVisible = false
      // 映射保存会改变字段锁状态（SOURCE_TYPE），需强制刷新字段定义
      await this.categoryStore.loadFieldDefs(this.selectedKey)
    },
    async inheritFromParent() {
      const node = this.selectedNode
      if (!node || !node.parentId) {
        this.$message.warning('该节点没有父节点，无法继承')
        return
      }
      try {
        await resultFieldDefService.inherit(node.id, node.parentId)
        this.$message.success('继承完成')
        await this.categoryStore.loadFieldDefs(this.selectedKey)
      } catch (e) {
        // 已提示
      }
    },
    async toggleStatus(row) {
      const next = row.status === 'ENABLED' ? 'DISABLED' : 'ENABLED'
      try {
        await resultFieldDefService.setStatus(row.id, next)
        this.$message.success(next === 'ENABLED' ? '已恢复' : '已停用')
        await this.categoryStore.loadFieldDefs(this.selectedKey)
      } catch (e) {
        // 已提示
      }
    },
    isFirst(row) {
      const list = this.sortedFields
      return list.length && list[0].id === row.id
    },
    isLast(row) {
      const list = this.sortedFields
      return list.length && list[list.length - 1].id === row.id
    },
    async swapSort(row, dir) {
      const list = this.sortedFields
      const idx = list.findIndex(d => d.id === row.id)
      const target = list[idx + dir]
      if (!target) return
      try {
        await resultFieldDefService.sort([target.id, row.id])
        await this.categoryStore.loadFieldDefs(this.selectedKey)
      } catch (e) {
        // 已提示
      }
    },
    reload() {
      this.categoryStore.loadTree()
      if (this.selectedKey) this.categoryStore.loadFieldDefs(this.selectedKey)
    }
  }
}
</script>
