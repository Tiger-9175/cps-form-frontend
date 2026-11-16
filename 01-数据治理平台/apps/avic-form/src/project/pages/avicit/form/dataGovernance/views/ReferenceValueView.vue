<!--
  码值管理（RD-02）
  顶部：码表选择器
  表格：码值列表 + 新增/编辑/删除/导入
-->
<template>
  <div class="reference-value-view">
    <a-card :bordered="false" size="small">
      <!-- 操作栏 -->
      <div class="value-toolbar">
        <a-space>
          <span style="font-weight: 500;">选择码表：</span>
          <a-select
            v-model="selectedDictId"
            placeholder="请选择码表"
            style="width: 240px;"
            @change="onDictChange"
          >
            <a-select-option
              v-for="dict in dictList"
              :key="dict.id"
              :value="dict.id"
            >
              {{ dict.name }}（{{ dict.code }}）
            </a-select-option>
          </a-select>
          <a-button type="primary" icon="plus" @click="showAddModal">新增码值</a-button>
          <a-button icon="upload" @click="handleBatchImport">批量导入</a-button>
        </a-space>
      </div>

      <!-- 码值表格 -->
      <a-table
        :columns="valueColumns"
        :data-source="currentValueList"
        :pagination="valuePagination"
        :loading="loading"
        row-key="id"
        :scroll="{ x: 1200 }"
        size="middle"
        style="margin-top: 12px;"
        @change="onTableChange"
      >
        <template slot="status" slot-scope="text, record">
          <a-switch
            :checked="record.status === 1"
            checked-children="启用"
            un-checked-children="停用"
            size="small"
            @change="function(checked) { onStatusChange(record, checked) }"
          />
        </template>
        <template slot="action" slot-scope="text, record">
          <a-space>
            <a @click="showEditModal(record)">编辑</a>
            <a-popconfirm
              title="确定要删除此码值吗？"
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

    <!-- 码值弹窗 -->
    <a-modal
      :title="isEdit ? '编辑码值' : '新增码值'"
      :visible="modalVisible"
      :confirm-loading="modalSubmitting"
      @ok="handleModalSubmit"
      @cancel="handleModalCancel"
      width="560px"
    >
      <a-form-model
        ref="valueForm"
        :model="valueForm"
        :rules="valueFormRules"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <a-form-model-item label="编码" prop="code">
          <a-input v-model="valueForm.code" placeholder="请输入码值编码" />
        </a-form-model-item>
        <a-form-model-item label="名称" prop="name">
          <a-input v-model="valueForm.name" placeholder="请输入码值名称" />
        </a-form-model-item>
        <a-form-model-item label="英文名" prop="enName">
          <a-input v-model="valueForm.enName" placeholder="请输入英文名称" />
        </a-form-model-item>
        <a-form-model-item label="描述">
          <a-textarea v-model="valueForm.description" placeholder="请输入描述" :rows="2" />
        </a-form-model-item>
        <a-form-model-item label="状态">
          <a-switch v-model="valueForm.status" checked-children="启用" un-checked-children="停用" />
        </a-form-model-item>
        <a-form-model-item label="排序号" prop="sortOrder">
          <a-input-number v-model="valueForm.sortOrder" :min="0" style="width: 100%;" placeholder="请输入排序号" />
        </a-form-model-item>
        <a-form-model-item label="生效日期">
          <a-input v-model="valueForm.effectiveDate" placeholder="如 2026-01-01" />
        </a-form-model-item>
        <a-form-model-item label="失效日期">
          <a-input v-model="valueForm.expireDate" placeholder="如 2099-12-31" />
        </a-form-model-item>
      </a-form-model>
    </a-modal>

    <!-- 批量导入弹窗 -->
    <a-modal
      title="批量导入码值"
      :visible="importModalVisible"
      @ok="handleImportOk"
      @cancel="handleImportCancel"
      width="560px"
    >
      <a-upload-dragger
        name="file"
        :multiple="false"
        :before-upload="function() { return false }"
        :file-list="importFileList"
      >
        <p class="ant-upload-drag-icon">
          <a-icon type="inbox" />
        </p>
        <p class="ant-upload-text">点击或拖拽文件到此区域上传</p>
        <p class="ant-upload-hint">支持 .xlsx、.csv、.json 格式</p>
      </a-upload-dragger>
      <div style="margin-top: 12px; color: #999; font-size: 12px;">
        提示：当前后端尚未提供批量导入接口，请通过「新增码值」逐条录入。
      </div>
    </a-modal>
  </div>
</template>

<script>
import referenceDataService from '../data/referenceDataService'

export default {
  name: 'ReferenceValueView',
  data: function() {
    return {
      loading: false,
      dictList: [],
      selectedDictId: null,
      dictValues: [],
      valuePagination: { current: 1, pageSize: 10, total: 0 },
      // 弹窗
      modalVisible: false,
      modalSubmitting: false,
      isEdit: false,
      editRecordId: null,
      valueForm: {
        code: '',
        name: '',
        enName: '',
        description: '',
        status: true,
        sortOrder: 0,
        effectiveDate: '',
        expireDate: ''
      },
      valueFormRules: {
        code: [{ required: true, message: '请输入码值编码', trigger: 'blur' }],
        name: [{ required: true, message: '请输入码值名称', trigger: 'blur' }]
      },
      // 导入
      importModalVisible: false,
      importFileList: []
    }
  },
  computed: {
    valueColumns: function() {
      return [
        { title: '编码', dataIndex: 'code', key: 'code', width: 120 },
        { title: '名称', dataIndex: 'name', key: 'name', width: 100 },
        { title: '英文名', dataIndex: 'enName', key: 'enName', width: 120 },
        { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
        { title: '状态', key: 'status', scopedSlots: { customRender: 'status' }, width: 90 },
        { title: '排序号', dataIndex: 'sortOrder', key: 'sortOrder', width: 80 },
        { title: '生效日期', dataIndex: 'effectiveDate', key: 'effectiveDate', width: 110 },
        { title: '失效日期', dataIndex: 'expireDate', key: 'expireDate', width: 110 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 120, fixed: 'right' }
      ]
    },
    currentValueList: function() {
      var self = this
      var list = self.dictValues
      self.valuePagination.total = list.length
      var start = (self.valuePagination.current - 1) * self.valuePagination.pageSize
      return list.slice(start, start + self.valuePagination.pageSize)
    }
  },
  mounted: function() {
    this.loadData()
  },
  methods: {
    loadData: function() {
      var self = this
      self.loading = true
      referenceDataService.getDictList({ pageNum: 1, pageSize: 200 }).then(function(res) {
        self.dictList = res.data || []
        if (self.dictList.length > 0 && self.selectedDictId == null) {
          self.selectedDictId = self.dictList[0].id
          self.loadValues(self.selectedDictId)
        }
      }).catch(function() {
        self.dictList = []
      }).finally(function() {
        self.loading = false
      })
    },
    loadValues: function(dictId) {
      var self = this
      if (!dictId) {
        self.dictValues = []
        self.valuePagination.total = 0
        return
      }
      self.loading = true
      referenceDataService.getValueList(dictId).then(function(list) {
        self.dictValues = list || []
        self.valuePagination.current = 1
        self.valuePagination.total = self.dictValues.length
      }).catch(function() {
        self.dictValues = []
        self.valuePagination.total = 0
      }).finally(function() {
        self.loading = false
      })
    },
    onDictChange: function(dictId) {
      this.selectedDictId = dictId
      this.loadValues(dictId)
    },
    onTableChange: function(pagination) {
      this.valuePagination.current = pagination.current
      this.valuePagination.pageSize = pagination.pageSize
    },
    onStatusChange: function(record, checked) {
      var self = this
      referenceDataService.updateValue(record.id, {
        code: record.code,
        name: record.name,
        enName: record.enName || '',
        description: record.description || '',
        status: checked ? 1 : 0,
        sortOrder: record.sortOrder == null ? 0 : record.sortOrder,
        effectiveDate: record.effectiveDate || '',
        expireDate: record.expireDate || ''
      }).then(function() {
        record.status = checked ? 1 : 0
        self.$message.success('状态更新成功')
      }).catch(function() {
        self.$message.error('状态更新失败')
        self.loadValues(self.selectedDictId)
      })
    },
    showAddModal: function() {
      this.isEdit = false
      this.editRecordId = null
      this.valueForm = {
        code: '',
        name: '',
        enName: '',
        description: '',
        status: true,
        sortOrder: this.dictValues.length + 1,
        effectiveDate: '',
        expireDate: ''
      }
      this.modalVisible = true
    },
    showEditModal: function(record) {
      this.isEdit = true
      this.editRecordId = record.id
      this.valueForm = {
        code: record.code,
        name: record.name,
        enName: record.enName,
        description: record.description,
        status: record.status === 1,
        sortOrder: record.sortOrder == null ? 0 : record.sortOrder,
        effectiveDate: record.effectiveDate || '',
        expireDate: record.expireDate || ''
      }
      this.modalVisible = true
    },
    handleModalSubmit: function() {
      var self = this
      self.$refs.valueForm.validate(function(valid) {
        if (!valid) return
        if (self.selectedDictId == null) {
          self.$message.warning('请先选择码表')
          return
        }
        var payload = {
          dictId: self.selectedDictId,
          code: self.valueForm.code,
          name: self.valueForm.name,
          enName: self.valueForm.enName || '',
          description: self.valueForm.description || '',
          status: self.valueForm.status ? 1 : 0,
          sortOrder: self.valueForm.sortOrder == null ? 0 : self.valueForm.sortOrder,
          effectiveDate: self.valueForm.effectiveDate || '',
          expireDate: self.valueForm.expireDate || ''
        }
        self.modalSubmitting = true
        var promise = self.isEdit
          ? referenceDataService.updateValue(self.editRecordId, payload)
          : referenceDataService.createValue(payload)
        promise.then(function() {
          self.$message.success(self.isEdit ? '码值更新成功' : '码值创建成功')
          self.modalSubmitting = false
          self.modalVisible = false
          self.loadValues(self.selectedDictId)
        }).catch(function() {
          self.modalSubmitting = false
        })
      })
    },
    handleModalCancel: function() {
      this.modalVisible = false
    },
    handleDelete: function(record) {
      var self = this
      referenceDataService.removeValue(record.id).then(function() {
        self.$message.success('码值已删除')
        self.loadValues(self.selectedDictId)
      }).catch(function() {
        self.$message.error('删除失败')
      })
    },
    handleBatchImport: function() {
      this.importFileList = []
      this.importModalVisible = true
    },
    handleImportOk: function() {
      this.$message.warning('批量导入接口暂未提供，请通过「新增码值」逐条录入')
      this.importModalVisible = false
    },
    handleImportCancel: function() {
      this.importModalVisible = false
    }
  }
}
</script>

<style scoped>
.reference-value-view {
  padding: 0;
}
.value-toolbar {
  margin-bottom: 0;
}
</style>
