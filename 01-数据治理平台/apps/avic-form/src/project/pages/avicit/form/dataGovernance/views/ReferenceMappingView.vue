<!--
  码值映射（RD-04）
  顶部：源系统选择器 + 目标系统选择器
  表格：映射列表 + 新增/编辑/删除/批量导入
-->
<template>
  <div class="reference-mapping-view">
    <a-card :bordered="false" size="small">
      <!-- 操作栏 -->
      <div class="mapping-toolbar">
        <a-space>
          <span style="font-weight: 500;">筛选：</span>
          <a-select
            v-model="sourceSystemFilter"
            placeholder="源系统"
            style="width: 160px;"
            allow-clear
            @change="onFilterChange"
          >
            <a-select-option
              v-for="sys in sourceSystemOptions"
              :key="sys.value"
              :value="sys.value"
            >
              {{ sys.label }}
            </a-select-option>
          </a-select>
          <a-select
            v-model="targetSystemFilter"
            placeholder="目标系统"
            style="width: 160px;"
            allow-clear
            @change="onFilterChange"
          >
            <a-select-option
              v-for="sys in targetSystemOptions"
              :key="sys.value"
              :value="sys.value"
            >
              {{ sys.label }}
            </a-select-option>
          </a-select>
          <a-button type="primary" icon="plus" @click="showAddModal">新增映射</a-button>
          <a-button icon="upload" @click="handleBatchImport">批量导入映射</a-button>
        </a-space>
      </div>

      <!-- 映射表格 -->
      <a-table
        :columns="mappingColumns"
        :data-source="mappingList"
        :pagination="mappingPagination"
        :loading="loading"
        row-key="id"
        :scroll="{ x: 1400 }"
        size="middle"
        style="margin-top: 12px;"
        @change="onTableChange"
      >
        <template slot="statusTag" slot-scope="text, record">
          <a-tag :color="record.status === '已映射' ? 'green' : 'orange'">
            {{ record.status }}
          </a-tag>
        </template>
        <template slot="action" slot-scope="text, record">
          <a-space>
            <a @click="showEditModal(record)">编辑</a>
            <a-popconfirm
              title="确定要删除此映射吗？"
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

    <!-- 新增/编辑映射弹窗 -->
    <a-modal
      :title="isEdit ? '编辑映射' : '新增映射'"
      :visible="modalVisible"
      :confirm-loading="modalSubmitting"
      @ok="handleModalSubmit"
      @cancel="handleModalCancel"
      width="600px"
    >
      <a-form-model
        ref="mappingForm"
        :model="mappingForm"
        :rules="mappingFormRules"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <a-divider orientation="left" style="font-size: 13px;">源系统信息</a-divider>
        <a-form-model-item label="源系统" prop="sourceSystem">
          <a-select v-model="mappingForm.sourceSystem" placeholder="请选择源系统">
            <a-select-option
              v-for="sys in sourceSystemOptions"
              :key="sys.value"
              :value="sys.value"
            >
              {{ sys.label }}
            </a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="源编码" prop="sourceCode">
          <a-input v-model="mappingForm.sourceCode" placeholder="请输入源系统编码" />
        </a-form-model-item>
        <a-form-model-item label="源名称" prop="sourceName">
          <a-input v-model="mappingForm.sourceName" placeholder="请输入源系统名称" />
        </a-form-model-item>
        <a-divider orientation="left" style="font-size: 13px;">目标系统信息</a-divider>
        <a-form-model-item label="目标系统" prop="targetSystem">
          <a-select v-model="mappingForm.targetSystem" placeholder="请选择目标系统">
            <a-select-option
              v-for="sys in targetSystemOptions"
              :key="sys.value"
              :value="sys.value"
            >
              {{ sys.label }}
            </a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="目标编码" prop="targetCode">
          <a-input v-model="mappingForm.targetCode" placeholder="请输入目标系统编码" />
        </a-form-model-item>
        <a-form-model-item label="目标名称" prop="targetName">
          <a-input v-model="mappingForm.targetName" placeholder="请输入目标系统名称" />
        </a-form-model-item>
      </a-form-model>
    </a-modal>

    <!-- 批量导入弹窗 -->
    <a-modal
      title="批量导入映射"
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
        后端暂未提供批量导入接口，请通过「新增映射」逐条录入
      </div>
    </a-modal>
  </div>
</template>

<script>
import referenceMappingService from '@projectPages/avicit/form/dataGovernance/data/referenceMappingService'

export default {
  name: 'ReferenceMappingView',
  data: function() {
    return {
      loading: true,
      mappingList: [],
      mappingPagination: { current: 1, pageSize: 10, total: 0 },
      sourceSystemOptions: [],
      targetSystemOptions: [],
      sourceSystemFilter: '',
      targetSystemFilter: '',
      // 弹窗
      modalVisible: false,
      modalSubmitting: false,
      isEdit: false,
      editRecord: null,
      mappingForm: {
        sourceSystem: undefined,
        sourceCode: '',
        sourceName: '',
        targetSystem: undefined,
        targetCode: '',
        targetName: ''
      },
      mappingFormRules: {
        sourceSystem: [{ required: true, message: '请选择源系统', trigger: 'change' }],
        sourceCode: [{ required: true, message: '请输入源编码', trigger: 'blur' }],
        sourceName: [{ required: true, message: '请输入源名称', trigger: 'blur' }],
        targetSystem: [{ required: true, message: '请选择目标系统', trigger: 'change' }],
        targetCode: [{ required: true, message: '请输入目标编码', trigger: 'blur' }],
        targetName: [{ required: true, message: '请输入目标名称', trigger: 'blur' }]
      },
      // 导入
      importModalVisible: false,
      importFileList: []
    }
  },
  computed: {
    mappingColumns: function() {
      return [
        { title: '源系统编码', dataIndex: 'sourceSystem', key: 'sourceSystem', width: 110 },
        { title: '源系统名称', dataIndex: 'sourceSystemName', key: 'sourceSystemName', width: 130 },
        { title: '源编码', dataIndex: 'sourceCode', key: 'sourceCode', width: 100 },
        { title: '源名称', dataIndex: 'sourceName', key: 'sourceName', width: 100 },
        { title: '目标系统编码', dataIndex: 'targetSystem', key: 'targetSystem', width: 110 },
        { title: '目标系统名称', dataIndex: 'targetSystemName', key: 'targetSystemName', width: 140 },
        { title: '目标编码', dataIndex: 'targetCode', key: 'targetCode', width: 100 },
        { title: '目标名称', dataIndex: 'targetName', key: 'targetName', width: 100 },
        { title: '状态', key: 'statusTag', scopedSlots: { customRender: 'statusTag' }, width: 90 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 120, fixed: 'right' }
      ]
    }
  },
  mounted: function() {
    this.loadData()
  },
  methods: {
    loadData: function() {
      this.loadSystems()
      this.loadList()
    },
    loadSystems: async function() {
      var self = this
      try {
        var res = await referenceMappingService.getSystems()
        self.sourceSystemOptions = res.sourceSystems || []
        self.targetSystemOptions = res.targetSystems || []
      } catch (e) {
        self.sourceSystemOptions = []
        self.targetSystemOptions = []
      }
    },
    loadList: async function() {
      var self = this
      self.loading = true
      try {
        var res = await referenceMappingService.getList({
          sourceSystem: self.sourceSystemFilter || '',
          targetSystem: self.targetSystemFilter || '',
          pageNum: self.mappingPagination.current,
          pageSize: self.mappingPagination.pageSize
        })
        self.mappingList = res.data || []
        self.mappingPagination.total = res.total || 0
      } catch (e) {
        self.mappingList = []
        self.mappingPagination.total = 0
      }
      self.loading = false
    },
    onFilterChange: function() {
      this.mappingPagination.current = 1
      this.loadList()
    },
    onTableChange: function(pagination) {
      this.mappingPagination.current = pagination.current
      this.mappingPagination.pageSize = pagination.pageSize
      this.loadList()
    },
    showAddModal: function() {
      this.isEdit = false
      this.editRecord = null
      this.mappingForm = {
        sourceSystem: undefined,
        sourceCode: '',
        sourceName: '',
        targetSystem: undefined,
        targetCode: '',
        targetName: ''
      }
      this.modalVisible = true
    },
    showEditModal: function(record) {
      this.isEdit = true
      this.editRecord = record
      this.mappingForm = {
        sourceSystem: record.sourceSystem,
        sourceCode: record.sourceCode,
        sourceName: record.sourceName,
        targetSystem: record.targetSystem,
        targetCode: record.targetCode,
        targetName: record.targetName
      }
      this.modalVisible = true
    },
    handleModalSubmit: function() {
      var self = this
      self.$refs.mappingForm.validate(function(valid) {
        if (!valid) return
        self.modalSubmitting = true
        var payload = {
          sourceSystem: self.mappingForm.sourceSystem,
          sourceCode: self.mappingForm.sourceCode,
          sourceName: self.mappingForm.sourceName,
          targetSystem: self.mappingForm.targetSystem,
          targetCode: self.mappingForm.targetCode,
          targetName: self.mappingForm.targetName
        }
        var done = function() {
          self.modalSubmitting = false
          self.modalVisible = false
          self.loadList()
        }
        if (self.isEdit && self.editRecord) {
          referenceMappingService.update(self.editRecord.id, payload).then(function() {
            self.$message.success('映射更新成功')
            done()
          }).catch(function() {
            self.modalSubmitting = false
          })
        } else {
          referenceMappingService.add(payload).then(function() {
            self.$message.success('映射创建成功')
            done()
          }).catch(function() {
            self.modalSubmitting = false
          })
        }
      })
    },
    handleModalCancel: function() {
      this.modalVisible = false
    },
    handleDelete: async function(record) {
      var self = this
      try {
        await referenceMappingService.remove(record.id)
        this.$message.success('映射已删除')
        self.loadList()
      } catch (e) {
        // 错误已由 request 拦截器统一提示
      }
    },
    handleBatchImport: function() {
      this.importFileList = []
      this.importModalVisible = true
    },
    handleImportOk: function() {
      this.importModalVisible = false
      this.$message.info('批量导入暂未开通后端接口')
    },
    handleImportCancel: function() {
      this.importModalVisible = false
    }
  }
}
</script>

<style scoped>
.reference-mapping-view {
  padding: 0;
}
.mapping-toolbar {
  margin-bottom: 0;
}
</style>
