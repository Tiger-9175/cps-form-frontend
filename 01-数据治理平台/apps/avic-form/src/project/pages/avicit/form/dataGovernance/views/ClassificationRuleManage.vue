<!--
  识别规则管理页面组件
  功能：
    1. 展示识别规则列表（规则名/类型/目标分级/启用状态）
    2. 新增、编辑、删除、启用/禁用规则
  样式规范：航枢设计令牌（@brand-primary / @bg-color-light / @card-radius / @shadow-1）
-->
<template>
  <div class="rule-manage-view">
    <!-- 工具栏 -->
    <div class="page-section-header">
      <h3 class="page-title">
        <span class="title-bar"></span>
        <a-icon type="filter" class="title-icon" /> 识别规则管理
      </h3>
      <div class="page-section-actions">
        <a-space>
          <a-button type="primary" size="small" icon="plus" @click="showAddModal">新增规则</a-button>
          <a-button size="small" icon="reload" :loading="loading" @click="loadData">刷新</a-button>
        </a-space>
      </div>
    </div>

    <!-- 提示 -->
    <div class="hint-bar">
      <a-icon type="info-circle" />
      <span>优先级越小越优先匹配，同一列只命中第一条匹配规则</span>
    </div>

    <!-- 规则列表 -->
    <a-card :bordered="false" size="small" class="table-card">
      <vxe-table
        :data="pagedList"
        size="small"
        width="100%"
        max-height="520"
        show-overflow="title"
        :row-config="{ isHover: true }"
      >
        <vxe-column field="priority" title="优先级" width="90" align="center">
          <template #default="{ row }">
            <a-tag :color="getPriorityColor(row.priority)">P{{ row.priority }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="ruleName" title="规则名称" width="180" />
        <vxe-column field="ruleType" title="类型" width="130" align="center">
          <template #default="{ row }">
            <a-tag color="blue">{{ getRuleTypeLabel(row.ruleType) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="targetGrade" title="目标分级" width="110" align="center">
          <template #default="{ row }">
            <a-tag :color="getGradeColor(row.targetGrade)">{{ getGradeLabel(row.targetGrade) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="pattern" title="匹配模式" min-width="200" show-overflow="title" />
        <vxe-column field="enabled" title="启用" width="80" align="center">
          <template #default="{ row }">
            <a-switch :checked="row.enabled === 'Y' || row.enabled === true" size="small" @change="() => handleToggle(row)" />
          </template>
        </vxe-column>
        <vxe-column title="操作" width="220" fixed="right" align="center">
          <template #default="{ row }">
            <a-space>
              <a-button size="small" type="link" @click="handleEdit(row)">
                <a-icon type="edit" />编辑
              </a-button>
              <a-popconfirm title="确定删除此规则？" @confirm="handleDelete(row)">
                <a-button size="small" type="link" style="color:#EF4444">
                  <a-icon type="delete" />删除
                </a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </vxe-column>
      </vxe-table>

      <!-- 分页器：所有统计报表统一显示分页器 -->
      <a-pagination
        :current="pageNum"
        :page-size="pageSize"
        :total="filteredList.length"
        :page-size-options="['10', '20', '50', '100']"
        :show-size-changer="true"
        :show-quick-jumper="true"
        :show-total="(total, range) => `共 ${total} 条`"
        @change="onPageChange"
        @showSizeChange="onSizeChange"
        style="margin-top: 16px; text-align: right;"
      />
    </a-card>

    <!-- 新增/编辑弹窗 -->
    <a-modal
      :title="isEdit ? '编辑识别规则' : '新增识别规则'"
      :visible="modalVisible"
      :confirm-loading="saving"
      @ok="handleModalOk"
      @cancel="handleModalCancel"
      width="640px"
    >
      <a-form layout="vertical">
        <a-row :gutter="16">
          <a-col :span="16">
            <a-form-item label="规则名称" required>
              <a-input v-model="modalForm.ruleName" placeholder="如：身份证号识别" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="优先级">
              <a-input-number v-model="modalForm.priority" :min="1" style="width:100%" />
            </a-form-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="规则类型">
              <a-select v-model="modalForm.ruleType">
                <a-select-option value="COLUMN_NAME_PATTERN">列名模式识别</a-select-option>
                <a-select-option value="TABLE_NAME_PATTERN">表名模式识别</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="目标分级">
              <a-select v-model="modalForm.targetGrade" placeholder="选择分级">
                <a-select-option value="PUBLIC">公开</a-select-option>
                <a-select-option value="INTERNAL">内部</a-select-option>
                <a-select-option value="SECRET">秘密</a-select-option>
                <a-select-option value="CONFIDENTIAL">机密</a-select-option>
                <a-select-option value="TOP_SECRET">绝密</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>
        <a-form-item label="匹配模式（支持通配符*）" required>
          <a-textarea v-model="modalForm.pattern" :rows="3" placeholder="如：.*(ID_CARD|身份证).*" />
        </a-form-item>
        <a-form-item label="规则描述">
          <a-textarea v-model="modalForm.description" :rows="2" placeholder="规则说明" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import classificationService from '../data/classificationService'

export default {
  name: 'ClassificationRuleManage',
  data() {
    return {
      loading: false,
      saving: false,
      // 全量规则列表
      tableData: [],
      // 分页参数
      pageNum: 1,
      pageSize: 10,
      // 弹窗
      modalVisible: false,
      isEdit: false,
      editId: null,
      modalForm: {
        ruleName: '',
        ruleType: 'COLUMN_NAME_PATTERN',
        priority: 100,
        targetGrade: 'INTERNAL',
        pattern: '',
        enabled: 'Y',
        description: ''
      }
    }
  },
  computed: {
    /**
     * 过滤后的规则列表（按优先级排序）
     */
    filteredList() {
      return [...this.tableData].sort((a, b) => (a.priority || 0) - (b.priority || 0))
    },
    /**
     * 当前页展示的规则列表
     */
    pagedList() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredList.slice(startIdx, startIdx + this.pageSize)
    }
  },
  mounted() {
    this.loadData()
  },
  methods: {
    /**
     * 加载规则数据（GET /classification-rule）
     */
    async loadData() {
      this.loading = true
      try {
        this.tableData = await classificationService.getRuleList()
      } catch (e) {
        this.$message.warning('加载规则数据失败')
      } finally {
        this.loading = false
      }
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
    },
    /**
     * 显示新增弹窗
     */
    showAddModal() {
      this.isEdit = false
      this.editId = null
      this.modalForm = {
        ruleName: '',
        ruleType: 'COLUMN_NAME_PATTERN',
        priority: this.tableData.length + 1,
        targetGrade: 'INTERNAL',
        pattern: '',
        enabled: 'Y',
        description: ''
      }
      this.modalVisible = true
    },
    /**
     * 显示编辑弹窗
     */
    handleEdit(record) {
      this.isEdit = true
      this.editId = record.id
      this.modalForm = {
        ruleName: record.ruleName,
        ruleType: record.ruleType,
        priority: record.priority,
        targetGrade: record.targetGrade || record.targetGradeCode,
        pattern: record.pattern || '',
        enabled: record.enabled,
        description: record.description || ''
      }
      this.modalVisible = true
    },
    /**
     * 保存规则
     * Mock 模式：本地新增/修改
     * 生产模式：调用后端接口
     */
    async handleModalOk() {
      if (!this.modalForm.ruleName || !this.modalForm.pattern) {
        this.$message.warning('请填写规则名称和匹配模式')
        return
      }
      this.saving = true
      try {
        if (this.isEdit) {
          await classificationService.updateRule(this.editId, this.modalForm)
          this.$message.success('更新成功')
        } else {
          await classificationService.createRule(this.modalForm)
          this.$message.success('新增成功')
        }
        this.modalVisible = false
        await this.loadData()
      } catch (e) {
        this.$message.warning('操作失败')
      } finally {
        this.saving = false
      }
    },
    /**
     * 取消弹窗
     */
    handleModalCancel() {
      this.modalVisible = false
    },
    /**
     * 切换规则启用状态（PUT /classification-rule/{id}/toggle）
     */
    async handleToggle(record) {
      try {
        await classificationService.toggleRule(record.id)
        await this.loadData()
      } catch (e) {
        this.$message.warning('切换失败')
      }
    },
    /**
     * 删除规则（DELETE /classification-rule/{id}）
     */
    async handleDelete(record) {
      try {
        await classificationService.deleteRule(record.id)
        this.$message.success('删除成功')
        await this.loadData()
      } catch (e) {
        this.$message.warning('删除失败')
      }
    },
    /**
     * 获取优先级颜色（数字越小优先级越高，颜色越深）
     */
    getPriorityColor(priority) {
      if (priority <= 1) return 'red'
      if (priority <= 2) return 'orange'
      if (priority <= 3) return 'gold'
      if (priority <= 4) return 'blue'
      return 'default'
    },
    /**
     * 获取规则类型标签
     */
    getRuleTypeLabel(type) {
      const map = {
        COLUMN_NAME_PATTERN: '列名模式',
        TABLE_NAME_PATTERN: '表名模式',
        COLUMN_DATA_PATTERN: '数据模式',
        REGEX: '正则匹配'
      }
      return map[type] || type || '-'
    },
    /**
     * 获取分级颜色
     */
    getGradeColor(grade) {
      const map = {
        PUBLIC: '#52c41a',
        INTERNAL: '#1890ff',
        SECRET: '#faad14',
        CONFIDENTIAL: '#ff4d4f',
        TOP_SECRET: '#8b0000'
      }
      return map[grade] || '#ccc'
    },
    /**
     * 获取分级标签
     */
    getGradeLabel(grade) {
      const map = {
        PUBLIC: '公开',
        INTERNAL: '内部',
        SECRET: '秘密',
        CONFIDENTIAL: '机密',
        TOP_SECRET: '绝密'
      }
      return map[grade] || grade || '-'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.rule-manage-view {
  padding: @space-lg;
}

/* 提示栏 */
.hint-bar {
  display: flex;
  align-items: center;
  gap: @space-xs;
  padding: @space-sm @space-md;
  margin-bottom: @space-md;
  background: @brand-primary-bg;
  color: @text-color-secondary;
  font-size: @font-size-sm;
  border-radius: 4px;
  border-left: 3px solid @brand-primary;
}

/* 表格卡片 */
.table-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

/* vxe-table 表头样式（设计令牌） */
.rule-manage-view ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.rule-manage-view ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}

.rule-manage-view ::v-deep .vxe-table .vxe-header--column .vxe-cell {
  font-weight: @font-weight-semibold;
}
</style>
