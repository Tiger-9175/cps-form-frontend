<!--
  数据元目录管理
  左侧：分类树（静态展示，分类过滤维度待后端支持）
  右侧：数据元列表（真实 API）+ 新建/编辑弹窗
  数据源：dataElementService / businessTermService / referenceDataService
-->
<template>
  <div class="data-element-list">
    <a-row :gutter="16">
      <!-- 左侧：分类树 -->
      <a-col :span="5">
        <a-card title="数据元分类" :bordered="false" size="small">
          <a-tree
            v-if="categoryTree.length > 0"
            :tree-data="categoryTree"
            :default-expand-all="true"
            :selected-keys="selectedKeys"
            @select="onCategorySelect"
          />
          <a-empty v-else description="暂无分类" />
        </a-card>
      </a-col>

      <!-- 右侧：数据元列表 -->
      <a-col :span="19">
        <a-card :bordered="false" size="small">
          <!-- 操作栏（新建数据元按钮已移至顶栏 merged-header，避免重复） -->
          <div class="de-toolbar">
            <a-space>
              <a-button icon="import" @click="handleImport">导入(GB/T 18391)</a-button>
              <a-button icon="export" @click="handleExport">导出</a-button>
              <a-dropdown>
                <a-menu slot="overlay" @click="handleTemplateMenu">
                  <a-menu-item key="TPL001">
                    <a-icon type="copy" /> 身份证信息模板
                  </a-menu-item>
                  <a-menu-item key="TPL002">
                    <a-icon type="copy" /> 银行账户信息模板
                  </a-menu-item>
                  <a-menu-item key="TPL003">
                    <a-icon type="copy" /> 企业工商信息模板
                  </a-menu-item>
                </a-menu>
                <a-button icon="appstore">
                  模板库 <a-icon type="down" />
                </a-button>
              </a-dropdown>
              <a-input-search
                v-model="searchKeyword"
                placeholder="搜索数据元标识/名称"
                style="width: 240px;"
                @search="onSearch"
              />
            </a-space>
          </div>

          <!-- 数据元表格 -->
          <a-table
            :columns="columns"
            :data-source="dataElementList"
            :pagination="pagination"
            :loading="loading"
            row-key="id"
            :scroll="{ x: 1200 }"
            size="middle"
            style="margin-top: 12px;"
            @change="onTableChange"
          >
            <template slot="valueDomain" slot-scope="text, record">
              <a-tag v-if="record.valueDomain" color="blue">{{ getDictName(record.valueDomain) || record.valueDomain }}</a-tag>
              <span v-else style="color: #ccc;">-</span>
            </template>
            <template slot="sensitiveLevel" slot-scope="text">
              <a-tag :color="getSensitiveColor(text)">{{ text }}</a-tag>
            </template>
            <template slot="status" slot-scope="text">
              <a-badge :status="text === '启用' ? 'success' : 'default'" :text="text" />
            </template>
            <template slot="action" slot-scope="text, record">
              <a-space>
                <a @click="showEditModal(record)">编辑</a>
                <a-popconfirm
                  title="确定要删除此数据元吗？"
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

    <!-- 新建/编辑数据元弹窗 -->
    <a-modal
      :title="isEdit ? '编辑数据元' : '新建数据元'"
      :visible="modalVisible"
      :confirm-loading="modalSubmitting"
      :mask-closable="false"
      @ok="handleModalSubmit"
      @cancel="handleModalCancel"
      width="720px"
    >
      <a-form-model
        ref="deForm"
        :model="deForm"
        :rules="deFormRules"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-model-item label="标识符" prop="elementCode">
              <a-input v-model="deForm.elementCode" placeholder="如 DE014" :disabled="isEdit" />
            </a-form-model-item>
          </a-col>
          <a-col :span="12">
            <a-form-model-item label="中文名称" prop="chName">
              <a-input v-model="deForm.chName" placeholder="请输入中文名称" />
            </a-form-model-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-model-item label="英文名称" prop="enName">
              <a-input v-model="deForm.enName" placeholder="请输入英文名称" />
            </a-form-model-item>
          </a-col>
          <a-col :span="12">
            <a-form-model-item label="数据类型" prop="dataType">
              <a-select v-model="deForm.dataType" placeholder="请选择数据类型">
                <a-select-option value="字符串">字符串</a-select-option>
                <a-select-option value="数字">数字</a-select-option>
                <a-select-option value="日期">日期</a-select-option>
                <a-select-option value="布尔">布尔</a-select-option>
                <a-select-option value="枚举">枚举</a-select-option>
              </a-select>
            </a-form-model-item>
          </a-col>
        </a-row>
        <a-form-model-item label="定义" prop="definition">
          <a-textarea v-model="deForm.definition" placeholder="请输入数据元的定义说明" :rows="2" />
        </a-form-model-item>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-model-item label="数据格式" prop="dataFormat">
              <a-input v-model="deForm.dataFormat" placeholder="如 VARCHAR(32)" />
            </a-form-model-item>
          </a-col>
          <a-col :span="12">
            <a-form-model-item label="计量单位">
              <a-input v-model="deForm.unit" placeholder="如 元、%" />
            </a-form-model-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-model-item label="值域引用">
              <a-select v-model="deForm.valueDomain" placeholder="选择码表（可选）" allow-clear>
                <a-select-option v-for="item in dictList" :key="item.code" :value="item.code">
                  {{ item.name }} ({{ item.code }})
                </a-select-option>
              </a-select>
            </a-form-model-item>
          </a-col>
          <a-col :span="12">
            <a-form-model-item label="来源标准">
              <a-input v-model="deForm.standardSource" placeholder="如 GB/T 19488.1-2004" />
            </a-form-model-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-model-item label="敏感等级" prop="sensitiveLevel">
              <a-select v-model="deForm.sensitiveLevel" placeholder="请选择敏感等级">
                <a-select-option value="普通">普通</a-select-option>
                <a-select-option value="敏感">敏感</a-select-option>
                <a-select-option value="重要">重要</a-select-option>
              </a-select>
            </a-form-model-item>
          </a-col>
          <a-col :span="12">
            <a-form-model-item label="关联术语">
              <a-select v-model="deForm.termCode" placeholder="选择术语（可选）" allow-clear>
                <a-select-option v-for="item in termList" :key="item.termCode" :value="item.termCode">
                  {{ item.termName }}
                </a-select-option>
              </a-select>
            </a-form-model-item>
          </a-col>
        </a-row>
      </a-form-model>
    </a-modal>
  </div>
</template>

<script>
import dataElementService from '../data/dataElementService'
import businessTermService from '../data/businessTermService'
import referenceDataService from '../data/referenceDataService'

export default {
  name: 'DataElementList',
  data: function() {
    return {
      loading: true,
      searchKeyword: '',
      selectedKeys: [],
      // 分类树（静态展示，后端暂无分类维度）
      categoryTree: [
        { key: 'cat-person', title: '人员类', children: [] },
        { key: 'cat-org', title: '机构类', children: [] },
        { key: 'cat-location', title: '位置类', children: [] },
        { key: 'cat-datetime', title: '日期时间类', children: [] },
        { key: 'cat-finance', title: '金融类', children: [] },
        { key: 'cat-identity', title: '标识类', children: [] }
      ],
      // 数据元列表（真实 API）
      dataElementList: [],
      pagination: { current: 1, pageSize: 10, total: 0 },
      // 下拉引用数据（真实 API）
      termList: [],
      dictList: [],
      // 弹窗
      modalVisible: false,
      modalSubmitting: false,
      isEdit: false,
      editRecordId: null,
      deForm: {
        elementCode: '',
        chName: '',
        enName: '',
        definition: '',
        dataType: undefined,
        dataFormat: '',
        valueDomain: undefined,
        unit: '',
        standardSource: '',
        sensitiveLevel: undefined,
        termCode: undefined
      },
      deFormRules: {
        elementCode: [{ required: true, message: '请输入标识符', trigger: 'blur' }],
        chName: [{ required: true, message: '请输入中文名称', trigger: 'blur' }],
        enName: [{ required: true, message: '请输入英文名称', trigger: 'blur' }],
        dataType: [{ required: true, message: '请选择数据类型', trigger: 'change' }],
        sensitiveLevel: [{ required: true, message: '请选择敏感等级', trigger: 'change' }]
      }
    }
  },
  computed: {
    columns: function() {
      return [
        { title: '标识符', dataIndex: 'elementCode', key: 'elementCode', width: 100 },
        { title: '中文名称', dataIndex: 'chName', key: 'chName', width: 120 },
        { title: '数据类型', dataIndex: 'dataType', key: 'dataType', width: 80 },
        { title: '数据格式', dataIndex: 'dataFormat', key: 'dataFormat', width: 130 },
        { title: '值域引用', dataIndex: 'valueDomain', key: 'valueDomain', scopedSlots: { customRender: 'valueDomain' }, width: 110 },
        { title: '来源标准', dataIndex: 'standardSource', key: 'standardSource', width: 170, ellipsis: true },
        { title: '关联术语', dataIndex: 'termName', key: 'termName', width: 90 },
        { title: '敏感等级', dataIndex: 'sensitiveLevel', key: 'sensitiveLevel', scopedSlots: { customRender: 'sensitiveLevel' }, width: 100 },
        { title: '状态', dataIndex: 'status', key: 'status', scopedSlots: { customRender: 'status' }, width: 70 },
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
      dataElementService.getList({
        pageNum: self.pagination.current,
        pageSize: self.pagination.pageSize,
        keyword: self.searchKeyword
      }).then(function(res) {
        self.dataElementList = res.data || []
        self.pagination.total = res.total || 0
      }).catch(function() {
        self.dataElementList = []
        self.pagination.total = 0
      }).finally(function() {
        self.loading = false
      })
      self.loadRefOptions()
    },
    loadRefOptions: function() {
      var self = this
      businessTermService.getList({ pageNum: 1, pageSize: 200 }).then(function(res) {
        self.termList = res.data || []
      }).catch(function() {
        self.termList = []
      })
      referenceDataService.getDictList({ pageNum: 1, pageSize: 200 }).then(function(res) {
        self.dictList = res.data || []
      }).catch(function() {
        self.dictList = []
      })
    },
    onCategorySelect: function(selectedKeys) {
      this.selectedKeys = selectedKeys
    },
    onSearch: function() {
      this.pagination.current = 1
      this.loadData()
    },
    onTableChange: function(pagination) {
      this.pagination.current = pagination.current
      this.pagination.pageSize = pagination.pageSize
      this.loadData()
    },
    getDictName: function(code) {
      if (!code) return ''
      var dict = this.dictList.find(function(d) { return d.code === code })
      return dict ? dict.name : ''
    },
    getSensitiveColor: function(level) {
      if (level === '敏感') return 'red'
      if (level === '重要') return 'orange'
      return 'blue'
    },
    showAddModal: function() {
      this.isEdit = false
      this.editRecordId = null
      this.deForm = {
        elementCode: '',
        chName: '',
        enName: '',
        definition: '',
        dataType: undefined,
        dataFormat: '',
        valueDomain: undefined,
        unit: '',
        standardSource: '',
        sensitiveLevel: undefined,
        termCode: undefined
      }
      this.modalVisible = true
    },
    showEditModal: function(record) {
      this.isEdit = true
      this.editRecordId = record.id
      this.deForm = {
        elementCode: record.elementCode,
        chName: record.chName,
        enName: record.enName,
        definition: record.definition,
        dataType: record.dataType,
        dataFormat: record.dataFormat,
        valueDomain: record.valueDomain || undefined,
        unit: record.unit || '',
        standardSource: record.standardSource,
        sensitiveLevel: record.sensitiveLevel,
        termCode: record.termCode || undefined
      }
      this.modalVisible = true
    },
    handleModalSubmit: function() {
      var self = this
      self.$refs.deForm.validate(function(valid) {
        if (!valid) return
        self.modalSubmitting = true
        var termItem = self.termList.find(function(t) { return t.termCode === self.deForm.termCode })
        var payload = {
          elementCode: self.deForm.elementCode,
          chName: self.deForm.chName,
          enName: self.deForm.enName,
          definition: self.deForm.definition,
          dataType: self.deForm.dataType,
          dataFormat: self.deForm.dataFormat,
          valueDomain: self.deForm.valueDomain || '',
          unit: self.deForm.unit || '',
          standardSource: self.deForm.standardSource,
          sensitiveLevel: self.deForm.sensitiveLevel,
          termCode: self.deForm.termCode || '',
          termName: termItem ? termItem.termName : '',
          status: '启用'
        }
        var req = self.isEdit && self.editRecordId
          ? dataElementService.update(self.editRecordId, payload)
          : dataElementService.create(payload)
        req.then(function() {
          self.$message.success(self.isEdit ? '数据元更新成功' : '数据元创建成功')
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
      dataElementService.remove(record.id).then(function() {
        self.$message.success('数据元已删除')
        self.loadData()
      }).catch(function(e) {
        if (!e || !e.__mockMode) self.$message.error('删除失败')
      })
    },
    handleImport: function() {
      this.$message.info('导入功能需后端接口支持，暂未开放')
    },
    handleExport: function() {
      var blob = new Blob([JSON.stringify(this.dataElementList, null, 2)], { type: 'application/json' })
      var url = URL.createObjectURL(blob)
      var a = document.createElement('a')
      a.href = url
      a.download = 'data-element-export.json'
      a.click()
      URL.revokeObjectURL(url)
      this.$message.success('导出完成，共 ' + this.dataElementList.length + ' 条数据元')
    },
    handleTemplateMenu: function() {
      this.$message.info('模板库功能需后端接口支持，暂未开放')
    }
  }
}
</script>

<style scoped>
.data-element-list {
  padding: 0;
}
.de-toolbar {
  margin-bottom: 0;
}
</style>
