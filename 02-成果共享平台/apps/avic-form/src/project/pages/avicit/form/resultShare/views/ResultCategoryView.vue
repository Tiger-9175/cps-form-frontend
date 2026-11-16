<!--
  ResultCategoryView —— 管理端：成果种类维护
  左：种类树   右：Tab1 节点属性 / Tab2 字段配置
-->
<template>
  <div class="page-wrap">
    <div class="split-layout">
      <div class="split-aside">
        <div class="tree-actions mb-sm">
          <a-button type="primary" size="small" block :disabled="!canAddChild" @click="openCreate">
            <a-icon type="plus" /> 新增子节点
          </a-button>
        </div>
        <CategoryTree
          :tree-data="categoryStore.treeData"
          :selected-key="selectedKey"
          :loading="categoryStore.treeLoading"
          @select="onTreeSelect"
          @refresh="reloadTree"
        />
      </div>

      <div class="split-main">
        <div class="page-card">
          <a-tabs v-model="activeTab">
            <!-- ===== Tab1 节点属性 ===== -->
            <a-tab-pane key="attr" tab="节点属性">
              <a-empty v-if="!selectedNode" description="请从左侧选择种类节点" />

              <a-form-model
                v-else
                ref="attrForm"
                :model="attr"
                :label-col="{ span: 5 }"
                :wrapper-col="{ span: 14 }"
              >
                <a-form-model-item label="种类名称" prop="categoryName" :required="true"
                  :rules="[{ required: true, message: '请输入种类名称', trigger: 'blur' }]">
                  <a-input v-model="attr.categoryName" placeholder="如：国家成果" />
                </a-form-model-item>

                <a-form-model-item label="种类编码" prop="categoryCode"
                  :required="!attr.id"
                  :rules="attr.id ? [] : [{ required: true, message: '请输入种类编码', trigger: 'blur' }]">
                  <a-input v-model="attr.categoryCode" :disabled="!!attr.id" :maxLength="64"
                    placeholder="如 NATIONAL_RESULT，创建后不可修改" />
                </a-form-model-item>

                <a-form-model-item label="层级">
                  <a-input :value="attr.levelNo + ' 级'" disabled style="width: 120px" />
                  <span class="field-tip-inline">最多 3 层（架构 Q8 定案）</span>
                </a-form-model-item>

                <a-form-model-item label="可挂成果">
                  <a-radio-group v-model="attr.canHoldData">
                    <a-radio :value="true">是</a-radio>
                    <a-radio :value="false">否</a-radio>
                  </a-radio-group>
                </a-form-model-item>

                <a-form-model-item label="允许用户上传附件">
                  <a-radio-group v-model="attr.allowUserUpload">
                    <a-radio :value="true">是</a-radio>
                    <a-radio :value="false">否</a-radio>
                  </a-radio-group>
                </a-form-model-item>

                <a-form-model-item label="允许用户新增成果">
                  <a-radio-group v-model="attr.allowUserCreate">
                    <a-radio :value="true">是</a-radio>
                    <a-radio :value="false">否</a-radio>
                  </a-radio-group>
                  <span class="field-tip-inline">默认否（PRD Q2 / A6）</span>
                </a-form-model-item>

                <a-form-model-item label="排序号">
                  <a-input-number v-model="attr.sortNo" :min="0" :step="10" style="width: 140px" />
                </a-form-model-item>

                <a-form-model-item label="状态">
                  <a-radio-group v-model="attr.status">
                    <a-radio value="ENABLED">启用</a-radio>
                    <a-radio value="DISABLED">停用</a-radio>
                  </a-radio-group>
                </a-form-model-item>

                <a-form-model-item label="系统预置">
                  <a-tag :color="attr.isSystem ? 'blue' : ''">{{ attr.isSystem ? '是（不可删除）' : '否' }}</a-tag>
                </a-form-model-item>

                <a-form-model-item label="备注">
                  <a-textarea v-model="attr.remark" :rows="3" />
                </a-form-model-item>

                <a-form-model-item :wrapper-col="{ span: 14, offset: 5 }">
                  <a-button type="primary" :loading="saving" @click="saveAttr">保存</a-button>
                  <a-button style="margin-left: 8px" @click="resetAttr">重置</a-button>
                  <a-popconfirm
                    v-if="!attr.isSystem"
                    title="确认删除该种类？若存在子节点或关联成果将被拒绝"
                    ok-text="删除"
                    cancel-text="取消"
                    style="margin-left: 8px"
                    @confirm="removeCategory"
                  >
                    <a-button type="danger" ghost>删除</a-button>
                  </a-popconfirm>
                </a-form-model-item>
              </a-form-model>
            </a-tab-pane>

            <!-- ===== Tab2 字段配置 ===== -->
            <a-tab-pane key="fields" tab="字段配置">
              <a-empty v-if="!selectedNode" description="请从左侧选择种类节点" />
              <a-empty v-else-if="!selectedNode.canHoldData" description="该节点为分组节点，不承载成果字段">
                <div class="text-muted">请在「可挂成果」的叶子节点上配置字段</div>
              </a-empty>

              <template v-else>
                <div class="action-bar mb-md">
                  <div class="action-left">
                    已配置 <span class="action-count">{{ categoryStore.fieldDefs.length }}</span> 个字段
                    （启用 <span class="action-count">{{ enabledCount }}</span> / 停用
                    <span class="action-count">{{ categoryStore.fieldDefs.length - enabledCount }}</span>）
                  </div>
                  <div class="action-right">
                    <a-popconfirm
                      title="将复制父节点全部字段（复制一份，可独立修改），确认继续？"
                      ok-text="继承"
                      cancel-text="取消"
                      @confirm="inheritFromParent"
                    >
                      <a-button><a-icon type="copy" /> 从父节点继承</a-button>
                    </a-popconfirm>
                    <a-button type="primary" @click="openFieldCreate">
                      <a-icon type="plus" /> 新增字段
                    </a-button>
                  </div>
                </div>

                <a-spin :spinning="categoryStore.fieldDefsLoading">
                  <a-table
                    :columns="fieldColumns"
                    :data-source="sortedFields"
                    :pagination="false"
                    size="small"
                    row-key="id"
                  >
                    <template slot="fieldType" slot-scope="text">
                      {{ typeLabel(text) }}
                    </template>
                    <template slot="switch" slot-scope="text">
                      <a-icon :type="text ? 'check-circle' : 'stop'" :style="{ color: text ? '#059669' : '#cbd5e1' }" />
                    </template>
                    <template slot="status" slot-scope="text">
                      <a-tag :color="text === 'ENABLED' ? 'green' : ''">
                        {{ text === 'ENABLED' ? '启用' : '停用' }}
                      </a-tag>
                    </template>
                    <template slot="action" slot-scope="text, record">
                      <a-button type="link" size="small" @click="moveUp(record)" :disabled="isFirst(record)">↑</a-button>
                      <a-button type="link" size="small" @click="moveDown(record)" :disabled="isLast(record)">↓</a-button>
                      <a-button type="link" size="small" @click="openFieldEdit(record)">编辑</a-button>
                      <a-popconfirm
                        :title="record.status === 'ENABLED' ? '停用后该字段从列表/表单/详情/筛选消失，数据保留。确认？' : '确认恢复该字段？'"
                        ok-text="确认"
                        cancel-text="取消"
                        @confirm="toggleFieldStatus(record)"
                      >
                        <a-button type="link" size="small">
                          {{ record.status === 'ENABLED' ? '停用' : '恢复' }}
                        </a-button>
                      </a-popconfirm>
                    </template>
                  </a-table>
                </a-spin>
              </template>
            </a-tab-pane>
          </a-tabs>
        </div>
      </div>
    </div>

    <FieldConfigDrawer
      :visible="fieldDrawerVisible"
      :category-id="selectedKey"
      :field="editingField"
      :dicts="dicts"
      @saved="onFieldSaved"
      @close="fieldDrawerVisible = false"
    />
  </div>
</template>

<script>
import CategoryTree from '../components/CategoryTree.vue'
import FieldConfigDrawer from '../components/FieldConfigDrawer.vue'
import resultCategoryService from '../data/resultCategoryService'
import resultFieldDefService from '../data/resultFieldDefService'
import resultDictService from '../data/resultDictService'
import { useCategoryStore } from '../store/categoryStore'
import { FIELD_TYPE_LABELS } from '../utils/fieldType'

export default {
  name: 'ResultCategoryView',
  components: { CategoryTree, FieldConfigDrawer },
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      activeTab: 'attr',
      selectedKey: null,
      attr: this.emptyAttr(),
      saving: false,
      fieldDrawerVisible: false,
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
    canAddChild() {
      if (!this.selectedNode) return true
      return (this.selectedNode.levelNo || 1) < 3
    },
    sortedFields() {
      return [...this.categoryStore.fieldDefs].sort((a, b) => a.sortNo - b.sortNo)
    },
    enabledCount() {
      return this.categoryStore.fieldDefs.filter(d => d.status === 'ENABLED').length
    },
    fieldColumns() {
      return [
        { title: '排序', dataIndex: 'sortNo', width: 70 },
        { title: '字段名', dataIndex: 'fieldName', width: 140 },
        { title: '字段键', dataIndex: 'fieldKey', width: 120 },
        { title: '类型', key: 'fieldType', dataIndex: 'fieldType', width: 100, scopedSlots: { customRender: 'fieldType' } },
        { title: '必填', dataIndex: 'isRequired', width: 60, align: 'center', scopedSlots: { customRender: 'switch' } },
        { title: '列表', dataIndex: 'showInList', width: 60, align: 'center', scopedSlots: { customRender: 'switch' } },
        { title: '表单', dataIndex: 'showInForm', width: 60, align: 'center', scopedSlots: { customRender: 'switch' } },
        { title: '详情', dataIndex: 'showInDetail', width: 60, align: 'center', scopedSlots: { customRender: 'switch' } },
        { title: '筛选', dataIndex: 'isFilterable', width: 60, align: 'center', scopedSlots: { customRender: 'switch' } },
        { title: '列宽', dataIndex: 'listWidth', width: 70 },
        { title: '状态', dataIndex: 'status', width: 80, scopedSlots: { customRender: 'status' } },
        { title: '操作', key: 'action', width: 220, fixed: 'right', scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  created() {
    this.bootstrap()
  },
  methods: {
    emptyAttr() {
      return {
        id: null,
        categoryName: '',
        categoryCode: '',
        parentId: null,
        levelNo: 1,
        canHoldData: false,
        isSystem: false,
        allowUserUpload: false,
        allowUserCreate: false,
        sortNo: 10,
        status: 'ENABLED',
        remark: ''
      }
    },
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
      // 默认选中第一个可挂成果节点
      const first = this.categoryStore.flat.find(c => c.canHoldData) || this.categoryStore.flat[0]
      if (first) await this.onTreeSelect(String(first.id))
    },
    async reloadTree() {
      await this.categoryStore.loadTree()
    },
    async onTreeSelect(key) {
      this.selectedKey = key
      const node = this.categoryStore.flat.find(c => String(c.id) === String(key))
      this.attr = node ? { ...this.emptyAttr(), ...node } : this.emptyAttr()
      await this.categoryStore.loadFieldDefs(key)
    },
    resetAttr() {
      // 编辑态（有 id）：还原为当前选中节点；新增态（无 id）：清空但保留父节点/层级，
      // 否则会把表单切成编辑态，再点保存将误改已有节点。
      if (this.attr.id && this.selectedNode) {
        this.attr = { ...this.emptyAttr(), ...this.selectedNode }
      } else {
        this.attr = {
          ...this.emptyAttr(),
          parentId: this.attr.parentId,
          levelNo: this.attr.levelNo,
          sortNo: 10
        }
      }
    },
    openCreate() {
      const parent = this.selectedNode
      this.attr = {
        ...this.emptyAttr(),
        parentId: parent ? parent.id : null,
        levelNo: parent ? (parent.levelNo || 1) + 1 : 1,
        sortNo: 10
      }
      this.activeTab = 'attr'
      this.$message.info('请填写新节点信息后点击「保存」')
    },
    async saveAttr() {
      const formRef = this.$refs.attrForm
      if (!formRef) return
      formRef.validate(async ok => {
        if (!ok) return
        this.saving = true
        try {
          const payload = {
            categoryName: this.attr.categoryName,
            parentId: this.attr.parentId,
            levelNo: this.attr.levelNo,
            canHoldData: this.attr.canHoldData,
            allowUserUpload: this.attr.allowUserUpload,
            allowUserCreate: this.attr.allowUserCreate,
            sortNo: this.attr.sortNo,
            status: this.attr.status,
            remark: this.attr.remark
          }
          if (this.attr.id) {
            // 编辑：种类编码创建后不可改（服务层 update 也会 delete 该字段）⇒ 不入参
            await resultCategoryService.update(this.attr.id, payload)
          } else {
            // 新增：种类编码必填（PRD A-1「种类编码*」，创建后不可改）
            payload.categoryCode = (this.attr.categoryCode || '').trim()
            const res = await resultCategoryService.create(payload)
            const created = res && res.data ? res.data : null
            if (created && created.id) this.selectedKey = String(created.id)
          }
          this.$message.success('保存成功')
          await this.categoryStore.loadTree()
          if (this.selectedKey) await this.onTreeSelect(this.selectedKey)
        } catch (e) {
          // 已提示
        } finally {
          this.saving = false
        }
      })
    },
    async removeCategory() {
      if (!this.attr.id) return
      try {
        await resultCategoryService.remove(this.attr.id)
        this.$message.success('删除成功')
        this.selectedKey = null
        this.attr = this.emptyAttr()
        this.categoryStore.resetFields()
        await this.categoryStore.loadTree()
      } catch (e) {
        // 后端返回「该种类存在子节点或关联成果，无法删除」，request.js 已提示
      }
    },

    // ===== 字段配置 =====
    openFieldCreate() {
      this.editingField = null
      this.fieldDrawerVisible = true
    },
    openFieldEdit(record) {
      this.editingField = record
      this.fieldDrawerVisible = true
    },
    async onFieldSaved() {
      this.fieldDrawerVisible = false
      await this.categoryStore.loadFieldDefs(this.selectedKey, true)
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
        await this.categoryStore.loadFieldDefs(this.selectedKey, true)
      } catch (e) {
        // 已提示
      }
    },
    async toggleFieldStatus(record) {
      const next = record.status === 'ENABLED' ? 'DISABLED' : 'ENABLED'
      try {
        await resultFieldDefService.setStatus(record.id, next)
        this.$message.success(next === 'ENABLED' ? '已恢复' : '已停用')
        await this.categoryStore.loadFieldDefs(this.selectedKey, true)
      } catch (e) {
        // 已提示
      }
    },
    isFirst(record) {
      return this.sortedFields.length && this.sortedFields[0].id === record.id
    },
    isLast(record) {
      const list = this.sortedFields
      return list.length && list[list.length - 1].id === record.id
    },
    async moveUp(record) {
      await this.swapSort(record, -1)
    },
    async moveDown(record) {
      await this.swapSort(record, 1)
    },
    async swapSort(record, dir) {
      const list = this.sortedFields
      const idx = list.findIndex(d => d.id === record.id)
      const target = list[idx + dir]
      if (!target) return
      try {
        await resultFieldDefService.sort([target.id, record.id])
        await this.categoryStore.loadFieldDefs(this.selectedKey, true)
      } catch (e) {
        // 已提示
      }
    },
    reload() {
      this.categoryStore.loadTree()
      if (this.selectedKey) this.categoryStore.loadFieldDefs(this.selectedKey, true)
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.field-tip-inline {
  margin-left: 10px;
  color: @text-color-muted;
  font-size: @font-size-sm;
}
</style>
