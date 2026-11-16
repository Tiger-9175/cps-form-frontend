<!--
  ResultDictView —— 管理端：字典管理
  左：字典列表   右：字典项表格（增删改 / 启停）
  字典项是 SELECT / MULTI_SELECT 字段 optionsSource=DICT 时的下拉数据源。
-->
<template>
  <div class="page-wrap">
    <div class="split-layout">
      <div class="split-aside">
        <div class="tree-header mb-sm">
          <span class="tree-title"><a-icon type="book" /> 字典</span>
          <a-button type="link" size="small" @click="openDictCreate"><a-icon type="plus" /></a-button>
        </div>

        <a-spin :spinning="dictLoading">
          <div class="dict-list">
            <div
              v-for="d in dicts"
              :key="d.dictCode"
              class="dict-item"
              :class="{ 'dict-active': selectedDictCode === d.dictCode }"
              @click="selectDict(d)"
            >
              <div class="dict-main">
                <div class="dict-name">
                  {{ d.dictName || d.dictCode }}
                  <a-tag v-if="d.status === 'DISABLED'">停用</a-tag>
                </div>
                <div class="text-muted text-mono">{{ d.dictCode }}</div>
              </div>
            </div>
          </div>

          <a-empty v-if="!dictLoading && !dicts.length" description="暂无字典" />
        </a-spin>
      </div>

      <div class="split-main">
        <div class="page-card">
          <a-empty v-if="!selectedDictCode" description="请从左侧选择字典" />

          <template v-else>
            <div class="section-title">
              <span class="section-bar"></span>
              <span>{{ selectedDictName }} · 字典项</span>
            </div>

            <div class="action-bar mb-md">
              <div class="action-left">
                共 <span class="action-count">{{ items.length }}</span> 个字典项
              </div>
              <div class="action-right">
                <a-button @click="openDictEdit"><a-icon type="edit" /> 编辑字典</a-button>
                <a-button type="primary" @click="openItemCreate"><a-icon type="plus" /> 新增字典项</a-button>
              </div>
            </div>

            <a-spin :spinning="itemLoading">
              <a-table
                :columns="itemColumns"
                :data-source="items"
                :pagination="false"
                size="small"
                row-key="id"
              >
                <template slot="status" slot-scope="text">
                  <a-tag :color="text === 'DISABLED' ? '' : 'green'">
                    {{ text === 'DISABLED' ? '停用' : '启用' }}
                  </a-tag>
                </template>
                <template slot="action" slot-scope="text, record">
                  <a-button type="link" size="small" @click="openItemEdit(record)">编辑</a-button>
                  <a-popconfirm title="确认删除该字典项？" ok-text="删除" cancel-text="取消" @confirm="removeItem(record)">
                    <a-button type="link" size="small" class="danger-link">删除</a-button>
                  </a-popconfirm>
                </template>
              </a-table>
            </a-spin>
          </template>
        </div>
      </div>
    </div>

    <!-- 字典 新增/编辑 -->
    <a-modal
      :title="dictForm.id ? '编辑字典' : '新增字典'"
      :visible="dictModalVisible"
      :confirm-loading="dictSaving"
      @ok="saveDict"
      @cancel="dictModalVisible = false"
    >
      <a-form-model ref="dictForm" :model="dictForm" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-model-item label="字典编码" prop="dictCode" :required="!dictForm.id"
          :rules="[{ required: !dictForm.id, message: '请输入字典编码', trigger: 'blur' }]">
          <a-input v-model="dictForm.dictCode" :disabled="!!dictForm.id" placeholder="如：major_type" />
        </a-form-model-item>
        <a-form-model-item label="字典名称">
          <a-input v-model="dictForm.dictName" placeholder="如：专业分类" />
        </a-form-model-item>
        <a-form-model-item label="状态">
          <a-radio-group v-model="dictForm.status">
            <a-radio value="ENABLED">启用</a-radio>
            <a-radio value="DISABLED">停用</a-radio>
          </a-radio-group>
        </a-form-model-item>
      </a-form-model>
    </a-modal>

    <!-- 字典项 新增/编辑 -->
    <a-modal
      :title="itemForm.id ? '编辑字典项' : '新增字典项'"
      :visible="itemModalVisible"
      :confirm-loading="itemSaving"
      @ok="saveItem"
      @cancel="itemModalVisible = false"
    >
      <a-form-model ref="itemForm" :model="itemForm" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }">
        <a-form-model-item label="值" prop="itemValue" :required="true"
          :rules="[{ required: true, message: '请输入字典项值', trigger: 'blur' }]">
          <a-input v-model="itemForm.itemValue" placeholder="存储值，如：JX" />
        </a-form-model-item>
        <a-form-model-item label="显示名">
          <a-input v-model="itemForm.itemLabel" placeholder="展示名，如：机械" />
        </a-form-model-item>
        <a-form-model-item label="排序号">
          <a-input-number v-model="itemForm.sortNo" :min="0" :step="10" style="width: 140px" />
        </a-form-model-item>
        <a-form-model-item label="状态">
          <a-radio-group v-model="itemForm.status">
            <a-radio value="ENABLED">启用</a-radio>
            <a-radio value="DISABLED">停用</a-radio>
          </a-radio-group>
        </a-form-model-item>
      </a-form-model>
    </a-modal>
  </div>
</template>

<script>
import resultDictService from '../data/resultDictService'

export default {
  name: 'ResultDictView',
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      dicts: [],
      dictLoading: false,
      selectedDictCode: null,
      selectedDictName: '',
      items: [],
      itemLoading: false,
      dictModalVisible: false,
      dictSaving: false,
      dictForm: { id: null, dictCode: '', dictName: '', status: 'ENABLED' },
      itemModalVisible: false,
      itemSaving: false,
      itemForm: { id: null, itemValue: '', itemLabel: '', sortNo: 10, status: 'ENABLED' }
    }
  },
  computed: {
    itemColumns() {
      return [
        { title: '值', dataIndex: 'itemValue', width: 160 },
        { title: '显示名', dataIndex: 'itemLabel', width: 200 },
        { title: '排序', dataIndex: 'sortNo', width: 80 },
        { title: '状态', dataIndex: 'status', width: 90, scopedSlots: { customRender: 'status' } },
        { title: '操作', key: 'action', width: 160, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  created() {
    this.loadDicts()
  },
  methods: {
    async loadDicts() {
      this.dictLoading = true
      try {
        this.dicts = await resultDictService.list()
        if (!this.selectedDictCode && this.dicts.length) {
          this.selectDict(this.dicts[0])
        }
      } catch (e) {
        this.dicts = []
      } finally {
        this.dictLoading = false
      }
    },
    async selectDict(d) {
      this.selectedDictCode = d.dictCode
      this.selectedDictName = d.dictName || d.dictCode
      await this.loadItems()
    },
    async loadItems() {
      this.itemLoading = true
      try {
        const list = await resultDictService.items(this.selectedDictCode)
        this.items = list.map(o => ({ ...(o.raw || {}), itemValue: o.value, itemLabel: o.label }))
      } catch (e) {
        this.items = []
      } finally {
        this.itemLoading = false
      }
    },
    openDictCreate() {
      this.dictForm = { id: null, dictCode: '', dictName: '', status: 'ENABLED' }
      this.dictModalVisible = true
    },
    openDictEdit() {
      const d = this.dicts.find(x => x.dictCode === this.selectedDictCode) || {}
      this.dictForm = { id: d.id, dictCode: d.dictCode, dictName: d.dictName || '', status: d.status || 'ENABLED' }
      this.dictModalVisible = true
    },
    async saveDict() {
      const formRef = this.$refs.dictForm
      formRef.validate(async ok => {
        if (!ok) return
        this.dictSaving = true
        try {
          if (this.dictForm.id) {
            await resultDictService.update(this.dictForm.id, this.dictForm)
          } else {
            await resultDictService.create(this.dictForm)
          }
          this.$message.success('保存成功')
          this.dictModalVisible = false
          await this.loadDicts()
        } catch (e) {
          // 已提示
        } finally {
          this.dictSaving = false
        }
      })
    },
    openItemCreate() {
      this.itemForm = { id: null, itemValue: '', itemLabel: '', sortNo: (this.items.length + 1) * 10, status: 'ENABLED' }
      this.itemModalVisible = true
    },
    openItemEdit(record) {
      this.itemForm = {
        id: record.id,
        itemValue: record.itemValue,
        itemLabel: record.itemLabel,
        sortNo: record.sortNo != null ? record.sortNo : 10,
        status: record.status || 'ENABLED'
      }
      this.itemModalVisible = true
    },
    async saveItem() {
      const formRef = this.$refs.itemForm
      formRef.validate(async ok => {
        if (!ok) return
        this.itemSaving = true
        try {
          // 契约仅提供 POST /result-dict/item（upsert）与 DELETE /result-dict/item/{id}，
          // 因此「编辑」与「新增」共用同一端点（带 id 即为更新）。
          const payload = { ...this.itemForm, dictCode: this.selectedDictCode }
          await resultDictService.createItem(payload)
          this.$message.success('保存成功')
          this.itemModalVisible = false
          await this.loadItems()
        } catch (e) {
          // 已提示
        } finally {
          this.itemSaving = false
        }
      })
    },
    async removeItem(record) {
      try {
        await resultDictService.removeItem(record.id)
        this.$message.success('删除成功')
        await this.loadItems()
      } catch (e) {
        // 已提示
      }
    },
    reload() {
      this.loadDicts()
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.tree-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid @border-color-split;
  padding-bottom: 8px;

  .tree-title {
    font-weight: @font-weight-medium;
    color: @text-color;
  }
}

.dict-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.dict-item {
  cursor: pointer;
  padding: 8px 10px;
  border-radius: 4px;

  &:hover { background: @bg-color-light; }

  &.dict-active {
    background: @brand-primary-light;
    box-shadow: inset 3px 0 0 @brand-primary;
  }

  .dict-name {
    font-weight: @font-weight-medium;
    color: @text-color;
  }
}

.danger-link {
  color: @error-color;
}
</style>
