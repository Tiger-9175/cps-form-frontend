<!--
  码表目录管理
  左侧：分类树（静态展示，分类维度待后端支持）
  右侧：码表列表（真实 API）+ 新增/编辑/删除
  数据源：referenceDataService
-->
<template>
  <div class="reference-dict-view">
    <a-row :gutter="16">
      <!-- 左侧：分类树 -->
      <a-col :span="6">
        <a-card title="码表分类" :bordered="false" size="small">
          <a-tree
            v-if="dictCategoryTree.length > 0"
            :tree-data="dictCategoryTree"
            :default-expand-all="true"
            :selected-keys="selectedKeys"
            :replace-fields="{ children: 'children', title: 'title', key: 'key' }"
            @select="onCategorySelect"
          >
            <template slot="title" slot-scope="node">
              <span>{{ node.title }}</span>
            </template>
          </a-tree>
          <a-empty v-else description="暂无分类" />
        </a-card>
      </a-col>

      <!-- 右侧：码表列表 -->
      <a-col :span="18">
        <a-card :bordered="false" size="small">
          <!-- 操作栏（新增码表按钮已移至顶栏 merged-header，避免重复） -->
          <div class="dict-toolbar">
            <a-space>
              <a-input-search
                v-model="searchKeyword"
                placeholder="搜索码表编码/名称"
                style="width: 240px;"
                @search="onSearch"
              />
              <a-select
                v-model="statusFilter"
                placeholder="状态筛选"
                style="width: 120px;"
                allow-clear
                @change="onSearch"
              >
                <a-select-option value="">全部</a-select-option>
                <a-select-option value="启用">启用</a-select-option>
                <a-select-option value="停用">停用</a-select-option>
              </a-select>
            </a-space>
          </div>

          <!-- 码表表格 -->
          <a-table
            :columns="dictColumns"
            :data-source="dictList"
            :pagination="dictPagination"
            :loading="loading"
            row-key="id"
            :scroll="{ x: 1000 }"
            size="middle"
            style="margin-top: 12px;"
            @change="onTableChange"
          >
            <template slot="status" slot-scope="text">
              <a-badge :status="text === '启用' ? 'success' : 'default'" :text="text" />
            </template>
            <template slot="action" slot-scope="text, record">
              <a-space>
                <a @click="showEditModal(record)">编辑</a>
                <a-popconfirm
                  title="确定要删除此码表吗？（其下码值将被一并删除）"
                  ok-text="确定"
                  cancel-text="取消"
                  @confirm="handleDelete(record)"
                >
                  <a style="color: #ff4d4f;">删除</a>
                </a-popconfirm>
              </a-space>
            </template>
          </a-table>
        </a-card>
      </a-col>
    </a-row>

    <!-- 码表属性弹窗 -->
    <a-modal
      :title="isEdit ? '编辑码表' : '新增码表'"
      :visible="modalVisible"
      :confirm-loading="modalSubmitting"
      :mask-closable="false"
      @ok="handleModalSubmit"
      @cancel="handleModalCancel"
      width="560px"
    >
      <a-form-model
        ref="dictForm"
        :model="dictForm"
        :rules="dictFormRules"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <a-form-model-item label="编码" prop="code">
          <a-input v-model="dictForm.code" placeholder="请输入码表编码" :disabled="isEdit" />
        </a-form-model-item>
        <a-form-model-item label="名称" prop="name">
          <a-input v-model="dictForm.name" placeholder="请输入码表名称" />
        </a-form-model-item>
        <a-form-model-item label="描述" prop="description">
          <a-textarea v-model="dictForm.description" placeholder="请输入描述" :rows="2" />
        </a-form-model-item>
        <a-form-model-item label="所属系统" prop="systemCode">
          <a-select v-model="dictForm.systemCode" placeholder="请选择所属系统">
            <a-select-option value="CORE">核心系统</a-select-option>
            <a-select-option value="HR">人力资源系统</a-select-option>
            <a-select-option value="FINANCE">财务系统</a-select-option>
            <a-select-option value="COMMON">通用基础</a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="状态" prop="enabled">
          <a-switch v-model="dictForm.enabled" checked-children="启用" un-checked-children="停用" />
        </a-form-model-item>
        <a-form-model-item label="生效日期" prop="effectiveDate">
          <a-input v-model="dictForm.effectiveDate" placeholder="如 2026-01-01" />
        </a-form-model-item>
      </a-form-model>
    </a-modal>
  </div>
</template>

<script>
import referenceDataService from '../data/referenceDataService'

export default {
  name: 'ReferenceDictView',
  data: function() {
    return {
      loading: true,
      // 分类树（静态展示，后端暂无分类维度）
      dictCategoryTree: [
        { key: 'sys-core', title: '核心系统', children: [
          { key: 'sys-core-user', title: '用户管理' },
          { key: 'sys-core-order', title: '订单管理' }
        ]},
        { key: 'sys-finance', title: '财务系统', children: [
          { key: 'sys-finance-cost', title: '成本核算' }
        ]},
        { key: 'sys-hr', title: '人力资源系统', children: [
          { key: 'sys-hr-org', title: '组织管理' }
        ]},
        { key: 'sys-common', title: '通用基础', children: [
          { key: 'sys-common-pub', title: '公共字典' }
        ]}
      ],
      dictList: [],
      dictPagination: { current: 1, pageSize: 10, total: 0 },
      searchKeyword: '',
      statusFilter: '',
      selectedCategoryKey: '',
      selectedKeys: [],
      // 弹窗
      modalVisible: false,
      modalSubmitting: false,
      isEdit: false,
      editRecordId: null,
      dictForm: {
        code: '',
        name: '',
        description: '',
        systemCode: undefined,
        enabled: true,
        effectiveDate: ''
      },
      dictFormRules: {
        code: [{ required: true, message: '请输入码表编码', trigger: 'blur' }],
        name: [{ required: true, message: '请输入码表名称', trigger: 'blur' }],
        systemCode: [{ required: true, message: '请选择所属系统', trigger: 'change' }]
      }
    }
  },
  computed: {
    dictColumns: function() {
      return [
        { title: '编码', dataIndex: 'code', key: 'code', width: 140 },
        { title: '名称', dataIndex: 'name', key: 'name', width: 120 },
        { title: '所属系统', dataIndex: 'systemName', key: 'systemName', width: 130 },
        { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
        { title: '状态', dataIndex: 'status', key: 'status', scopedSlots: { customRender: 'status' }, width: 80 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 120, fixed: 'right' }
      ]
    }
  },
  mounted: function() {
    this.loadData()
  },
  methods: {
    loadData: function() {
      var self = this
      self.loading = true
      referenceDataService.getDictList({
        pageNum: self.dictPagination.current,
        pageSize: self.dictPagination.pageSize,
        keyword: self.searchKeyword,
        status: self.statusFilter
      }).then(function(res) {
        self.dictList = res.data || []
        self.dictPagination.total = res.total || 0
      }).catch(function() {
        self.dictList = []
        self.dictPagination.total = 0
      }).finally(function() {
        self.loading = false
      })
    },
    onCategorySelect: function(selectedKeys, info) {
      this.selectedKeys = selectedKeys
      this.selectedCategoryKey = info && info.node ? info.node.eventKey : ''
    },
    onSearch: function() {
      this.dictPagination.current = 1
      this.loadData()
    },
    onTableChange: function(pagination) {
      this.dictPagination.current = pagination.current
      this.dictPagination.pageSize = pagination.pageSize
      this.loadData()
    },
    showAddModal: function() {
      this.isEdit = false
      this.editRecordId = null
      this.dictForm = {
        code: '',
        name: '',
        description: '',
        systemCode: undefined,
        enabled: true,
        effectiveDate: ''
      }
      this.modalVisible = true
    },
    showEditModal: function(record) {
      this.isEdit = true
      this.editRecordId = record.id
      this.dictForm = {
        code: record.code,
        name: record.name,
        description: record.description,
        systemCode: record.systemCode,
        enabled: record.enabled === 1 || record.enabled === true,
        effectiveDate: record.effectiveDate || ''
      }
      this.modalVisible = true
    },
    handleModalSubmit: function() {
      var self = this
      self.$refs.dictForm.validate(function(valid) {
        if (!valid) return
        self.modalSubmitting = true
        var systemMap = { CORE: '核心系统', HR: '人力资源系统', FINANCE: '财务系统', COMMON: '通用基础' }
        var payload = {
          code: self.dictForm.code,
          name: self.dictForm.name,
          description: self.dictForm.description,
          systemCode: self.dictForm.systemCode,
          systemName: systemMap[self.dictForm.systemCode] || self.dictForm.systemCode,
          status: self.dictForm.enabled ? '启用' : '停用',
          enabled: self.dictForm.enabled ? 1 : 0,
          effectiveDate: self.dictForm.effectiveDate || ''
        }
        var req = self.isEdit
          ? referenceDataService.updateDict(self.editRecordId, payload)
          : referenceDataService.createDict(payload)
        req.then(function() {
          self.$message.success(self.isEdit ? '码表更新成功' : '码表创建成功')
          self.modalVisible = false
          self.loadData()
        }).catch(function(e) {
          if (!e || !e.__mockMode) self.$message.error('保存失败')
        }).finally(function() {
          self.modalSubmitting = false
        })
      })
    },
    handleModalCancel: function() {
      this.modalVisible = false
    },
    handleDelete: function(record) {
      var self = this
      referenceDataService.removeDict(record.id).then(function() {
        self.$message.success('码表已删除')
        self.loadData()
      }).catch(function(e) {
        if (!e || !e.__mockMode) self.$message.error('删除失败')
      })
    }
  }
}
</script>

<style scoped>
.reference-dict-view {
  padding: 0;
}
.dict-toolbar {
  margin-bottom: 0;
}
</style>
