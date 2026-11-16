<!--
  安全分类分级字典维护视图（GB/T 43697）
  来源：从 LabelDictManageView 提取（方案A合并后独立维护）
  功能：维护 GB/T 43697 安全分类（CATEGORY）与分级（LEVEL），含 CRUD 与分类/分级筛选
-->
<template>
  <div class="security-dict-view">
    <div class="search-bar">
      <a-radio-group v-model="securityFilter" button-style="solid" size="small" @change="onSecurityFilterChange">
        <a-radio-button value="all">全部</a-radio-button>
        <a-radio-button value="CATEGORY">分类</a-radio-button>
        <a-radio-button value="LEVEL">分级</a-radio-button>
      </a-radio-group>
      <a-button type="primary" size="small" style="margin-left: 16px" @click="handleAdd">
        <a-icon type="plus" /> 新增
      </a-button>
      <a-button size="small" style="margin-left: 8px" @click="loadData" :loading="loading">
        <a-icon type="reload" /> 刷新
      </a-button>
    </div>
    <a-spin :spinning="loading">
      <a-table :columns="securityColumns" :data-source="filteredSecurityList" :pagination="false" row-key="id" bordered size="middle">
        <template slot="levelType" slot-scope="text">
          <a-tag :color="text === 'CATEGORY' ? 'blue' : 'orange'">
            {{ text === 'CATEGORY' ? '分类' : '分级' }}
          </a-tag>
        </template>
        <template slot="enabled" slot-scope="text">
          <a-tag :color="text === 1 ? 'green' : 'default'">{{ text === 1 ? '启用' : '停用' }}</a-tag>
        </template>
        <template slot="action" slot-scope="text, record">
          <a @click="handleEdit(record)">编辑</a>
          <a-divider type="vertical" />
          <a-popconfirm title="确认删除？" @confirm="handleDelete(record.id)">
            <a class="text-danger">删除</a>
          </a-popconfirm>
        </template>
      </a-table>
    </a-spin>

    <!-- 新增/编辑弹窗 -->
    <a-modal :title="modalTitle" :visible="modalVisible" :confirm-loading="saving" @ok="handleSubmit" @cancel="handleCancel" width="520px">
      <a-form-model :model="form" :rules="securityFormRules" ref="dictForm" layout="vertical">
        <a-form-model-item label="类型" prop="levelType">
          <a-radio-group v-model="form.levelType" :disabled="isEdit">
            <a-radio value="CATEGORY">分类（安全大类）</a-radio>
            <a-radio value="LEVEL">分级（安全级别）</a-radio>
          </a-radio-group>
        </a-form-model-item>
        <a-form-model-item label="编码" prop="code">
          <a-input v-model="form.code" placeholder="如：PERSONAL_INFO / ORG_BUSINESS / PUBLIC_DATA / LEGAL_CONTROL" />
        </a-form-model-item>
        <a-form-model-item label="名称" prop="name">
          <a-input v-model="form.name" placeholder="如：个人信息类 / 组织经营类" />
        </a-form-model-item>
        <a-form-model-item v-if="form.levelType === 'LEVEL'" label="上级分类编码">
          <a-input v-model="form.parentCode" placeholder="关联的分类编码（LEVEL 类型必填）" />
        </a-form-model-item>
        <a-form-model-item label="描述">
          <a-input v-model="form.description" placeholder="描述说明" />
        </a-form-model-item>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-model-item label="排序号">
              <a-input-number v-model="form.sortOrder" :min="0" style="width:100%" />
            </a-form-model-item>
          </a-col>
          <a-col :span="12">
            <a-form-model-item label="启用">
              <a-switch v-model="form.enabled" :checked-value="1" :un-checked-value="0" />
            </a-form-model-item>
          </a-col>
        </a-row>
      </a-form-model>
    </a-modal>
  </div>
</template>

<script>
import labelDictService from '../data/labelDictService'

export default {
  name: 'SecurityDictView',
  data() {
    return {
      loading: false,
      saving: false,
      modalVisible: false,
      modalTitle: '',
      isEdit: false,
      currentId: null,
      securityFilter: 'all',
      securityList: [],
      form: {
        code: '', name: '', description: '', sortOrder: 0, enabled: 1,
        levelType: 'CATEGORY', parentCode: null
      },
      securityFormRules: {
        levelType: [{ required: true, message: '请选择类型', trigger: 'change' }],
        code: [{ required: true, message: '请输入编码', trigger: 'blur' }],
        name: [{ required: true, message: '请输入名称', trigger: 'blur' }]
      }
    }
  },
  computed: {
    securityColumns() {
      return [
        { title: '类型', dataIndex: 'levelType', key: 'levelType', width: 70, scopedSlots: { customRender: 'levelType' } },
        { title: '编码', dataIndex: 'code', key: 'code', width: 100 },
        { title: '名称', dataIndex: 'name', key: 'name' },
        { title: '上级编码', dataIndex: 'parentCode', key: 'parentCode', width: 100 },
        { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
        { title: '排序', dataIndex: 'sortOrder', key: 'sortOrder', width: 60 },
        { title: '状态', dataIndex: 'enabled', key: 'enabled', width: 70, scopedSlots: { customRender: 'enabled' } },
        { title: '操作', key: 'action', width: 100, scopedSlots: { customRender: 'action' } }
      ]
    },
    filteredSecurityList() {
      if (this.securityFilter === 'all') return this.securityList
      return this.securityList.filter(s => s.levelType === this.securityFilter)
    }
  },
  activated() { this.loadData() },
  methods: {
    async loadData() {
      this.loading = true
      try {
        const data = await labelDictService.getSecurity()
        this.securityList = data || []
      } catch (e) {
        this.$message.error('加载失败：' + (e.message || e))
        this.securityList = []
      } finally {
        this.loading = false
      }
    },
    onSecurityFilterChange() {},
    handleAdd() {
      this.isEdit = false
      this.modalTitle = '新增'
      this.form = { code: '', name: '', description: '', sortOrder: 0, enabled: 1, levelType: 'CATEGORY', parentCode: null }
      this.modalVisible = true
      this.$nextTick(() => { if (this.$refs.dictForm) this.$refs.dictForm.clearValidate() })
    },
    handleEdit(record) {
      this.isEdit = true
      this.currentId = record.id
      this.modalTitle = '编辑'
      this.form = { ...record }
      this.modalVisible = true
      this.$nextTick(() => { if (this.$refs.dictForm) this.$refs.dictForm.clearValidate() })
    },
    async handleSubmit() {
      try {
        await this.$refs.dictForm.validate()
      } catch (e) {
        if (e && e.errorFields) return
      }
      this.saving = true
      try {
        if (this.isEdit) {
          await labelDictService.updateSecurity(this.currentId, this.form)
        } else {
          await labelDictService.createSecurity(this.form)
        }
        this.$message.success(this.isEdit ? '更新成功' : '新增成功')
        this.modalVisible = false
        this.loadData()
      } catch (e) {
        const msg = (e && e.response && e.response.data && e.response.data.message) || (e && e.message) || e
        this.$message.error('操作失败：' + msg)
      } finally {
        this.saving = false
      }
    },
    handleCancel() { this.modalVisible = false },
    async handleDelete(id) {
      try {
        await labelDictService.deleteSecurity(id)
        this.$message.success('删除成功')
        this.loadData()
      } catch (e) {
        this.$message.error('删除失败：' + (e.message || e))
      }
    }
  }
}
</script>

<style scoped>
.security-dict-view { padding: 4px 0; }
.search-bar { margin-bottom: 12px; display: flex; align-items: center; }
.text-danger { color: #ff4d4f; }
</style>
