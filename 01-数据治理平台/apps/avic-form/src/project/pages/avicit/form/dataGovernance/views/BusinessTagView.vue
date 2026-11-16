<template>
<div class="business-tag-page">
  <!-- 注：页面标题已由 DbMonitorIndex.vue 的 merged-header 第三层统一承接 -->

  <!-- 定位说明 -->
  <a-alert type="info" show-icon style="margin-top: 8px;">
    <template slot="message">
      业务标签字典维护平台统一标签体系，分为<strong>业务类</strong>（核心/重要/一般等）、<strong>安全类</strong>（敏感/机密/需审计等）、<strong>技术类</strong>（高频/大批量/实时等）三类，
      供「元数据维护」和「分级打标」模块统一引用。
      </template>
    </a-alert>

    <!-- 标签列表 -->
    <a-card :bordered="false" style="margin-top: 16px;">
      <a-table
        :columns="columns"
        :data-source="tagList"
        :loading="loading"
        :pagination="false"
        row-key="id"
        size="middle"
      >
        <template slot="tagNameSlot" slot-scope="text, record">
          <a-tag :color="record.tagColor">{{ text }}</a-tag>
        </template>

        <template slot="typeSlot" slot-scope="text">
          <a-tag :color="getTagTypeColor(text)">{{ getTagTypeLabel(text) }}</a-tag>
        </template>

        <template slot="statusSlot" slot-scope="text">
          <a-badge :status="text === 'ACTIVE' ? 'success' : 'default'" :text="text === 'ACTIVE' ? '启用' : '禁用'" />
        </template>

        <template slot="actionSlot" slot-scope="text, record">
          <a @click="openEditModal(record)">编辑</a>
          <a-divider type="vertical" />
          <a-popconfirm
            title="确定要停用该标签吗？"
            ok-text="确定"
            cancel-text="取消"
            @confirm="deleteTag(record.id)"
          >
            <a style="color: #ff4d4f;">停用</a>
          </a-popconfirm>
        </template>
      </a-table>
    </a-card>

    <!-- 新建/编辑标签弹窗 -->
    <a-modal
      :title="editMode === 'add' ? '新建业务标签' : '编辑业务标签'"
      :visible="modalVisible"
      :confirm-loading="submitting"
      @ok="handleSubmit"
      @cancel="handleCancel"
      width="520px"
    >
      <a-form-model
        ref="formRef"
        :model="form"
        :rules="formRules"
        :label-col="{ span: 6 }"
        :wrapper-col="{ span: 16 }"
      >
        <a-form-model-item label="标签名称" prop="tagName">
          <a-input v-model="form.tagName" placeholder="如：核心资产、高频访问" :maxLength="20" />
        </a-form-model-item>

        <a-form-model-item label="标签编码" prop="tagCode">
          <a-input v-model="form.tagCode" placeholder="如：TAG_CORE" :maxLength="30" />
        </a-form-model-item>

        <a-form-model-item label="标签类型" prop="tagType">
          <a-select v-model="form.tagType" placeholder="选择标签类型">
            <a-select-option value="BUSINESS">业务类</a-select-option>
            <a-select-option value="SECURITY">安全类</a-select-option>
            <a-select-option value="TECHNICAL">技术类</a-select-option>
          </a-select>
        </a-form-model-item>

        <a-form-model-item label="标签颜色" prop="tagColor">
          <a-select v-model="form.tagColor" placeholder="选择标签颜色">
            <a-select-option value="red">红色</a-select-option>
            <a-select-option value="orange">橙色</a-select-option>
            <a-select-option value="blue">蓝色</a-select-option>
            <a-select-option value="green">绿色</a-select-option>
            <a-select-option value="geekblue">深蓝</a-select-option>
            <a-select-option value="purple">紫色</a-select-option>
          </a-select>
        </a-form-model-item>

        <a-form-model-item label="排序号" prop="sortOrder">
          <a-input-number v-model="form.sortOrder" :min="1" :max="999" style="width: 100%;" />
        </a-form-model-item>

        <a-form-model-item label="标签描述" prop="description">
          <a-textarea v-model="form.description" placeholder="描述该标签的用途和使用场景" :rows="2" :maxLength="200" />
        </a-form-model-item>
      </a-form-model>
    </a-modal>
  </div>
</template>

<script>
import businessTagService from '@projectPages/avicit/form/dataGovernance/data/businessTagService'

const TAG_TYPE_MAP = {
  BUSINESS: { label: '业务类', color: 'blue' },
  SECURITY: { label: '安全类', color: 'red' },
  TECHNICAL: { label: '技术类', color: 'green' }
}

// 表格列定义（scopedSlots 需要配合 dataIndex 提取字段值传入 slot）
const columns = [
  { title: '序号', dataIndex: 'sortOrder', key: 'sortOrder', width: 60, align: 'center' },
  { title: '标签名称', dataIndex: 'tagName', key: 'tagName', width: 140, scopedSlots: { customRender: 'tagNameSlot' } },
  { title: '编码', dataIndex: 'tagCode', key: 'tagCode', width: 140 },
  { title: '类型', dataIndex: 'tagType', key: 'typeCol', width: 80, scopedSlots: { customRender: 'typeSlot' } },
  { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
  { title: '状态', dataIndex: 'status', key: 'statusCol', width: 70, align: 'center', scopedSlots: { customRender: 'statusSlot' } },
  { title: '操作', key: 'actionCol', width: 120, align: 'center', scopedSlots: { customRender: 'actionSlot' } }
]

export default {
  name: 'BusinessTagView',
  components: { },
  data() {
    return {
      loading: false,
      tagList: [],
      columns,
      editMode: 'add',
      modalVisible: false,
      submitting: false,
      editingId: null,
      form: {
        tagName: '',
        tagCode: '',
        tagType: 'BUSINESS',
        tagColor: 'blue',
        sortOrder: 1,
        description: ''
      },
      formRules: {
        tagName: [{ required: true, message: '请输入标签名称', trigger: 'blur' }],
        tagCode: [{ required: true, message: '请输入标签编码', trigger: 'blur' }],
        tagType: [{ required: true, message: '请选择标签类型', trigger: 'change' }],
        tagColor: [{ required: true, message: '请选择标签颜色', trigger: 'change' }]
      }
    }
  },
  mounted() {
    this.loadTags()
  },
  methods: {
    async loadTags() {
      this.loading = true
      try {
        this.tagList = (await businessTagService.getList())
          .filter(t => t.status === 'ACTIVE')
          .sort((a, b) => a.sortOrder - b.sortOrder)
      } catch (e) {
        this.$message.error('加载标签列表失败')
      } finally {
        this.loading = false
      }
    },

    getTagTypeLabel(type) {
      return TAG_TYPE_MAP[type] ? TAG_TYPE_MAP[type].label : type
    },

    getTagTypeColor(type) {
      return TAG_TYPE_MAP[type] ? TAG_TYPE_MAP[type].color : 'default'
    },

    resetForm() {
      this.form = {
        tagName: '',
        tagCode: '',
        tagType: 'BUSINESS',
        tagColor: 'blue',
        sortOrder: 1,
        description: ''
      }
      this.editingId = null
    },

    openAddModal() {
      this.editMode = 'add'
      this.resetForm()
      this.form.sortOrder = this.tagList.length + 1
      this.modalVisible = true
    },

    openEditModal(record) {
      this.editMode = 'edit'
      this.editingId = record.id
      this.form = {
        tagName: record.tagName,
        tagCode: record.tagCode,
        tagType: record.tagType,
        tagColor: record.tagColor,
        sortOrder: record.sortOrder,
        description: record.description || ''
      }
      this.modalVisible = true
    },

    handleCancel() {
      this.modalVisible = false
      this.resetForm()
    },

    async handleSubmit() {
      try {
        await this.$refs.formRef.validate()
      } catch {
        return
      }
      this.submitting = true
      try {
        if (this.editMode === 'add') {
          await businessTagService.create({ ...this.form })
          this.$message.success('标签创建成功')
        } else {
          await businessTagService.update({ id: this.editingId, ...this.form })
          this.$message.success('标签更新成功')
        }
        this.modalVisible = false
        this.resetForm()
        await this.loadTags()
      } catch (e) {
        this.$message.error('操作失败')
      } finally {
        this.submitting = false
      }
    },

    async deleteTag(id) {
      try {
        await businessTagService.delete(id)
        this.$message.success('标签已停用')
        await this.loadTags()
      } catch (e) {
        this.$message.error('停用失败')
      }
    }
  }
}
</script>

<style>
.business-tag-page {
  padding: 16px;
  height: 100%;
  overflow: auto;
}

</style>
