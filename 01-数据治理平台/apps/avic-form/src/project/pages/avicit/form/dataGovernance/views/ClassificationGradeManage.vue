<!--
  分级定义管理页面组件
  功能：
    1. 展示分级列表（共5级：公开/内部/秘密/机密/绝密）
    2. 新增、编辑、删除分级定义
  样式规范：航枢设计令牌（@brand-primary / @bg-color-light / @card-radius / @shadow-1）
-->
<template>
  <div class="grade-manage-view">
    <!-- 工具栏 -->
    <div class="page-section-header">
      <h3 class="page-title">
        <span class="title-bar"></span>
        <a-icon type="safety-certificate" class="title-icon" /> 分级定义管理
      </h3>
      <div class="page-section-actions">
        <a-space>
          <a-button type="primary" size="small" icon="plus" @click="showAddModal">新增分级</a-button>
          <a-button size="small" icon="reload" :loading="loading" @click="loadData">刷新</a-button>
        </a-space>
      </div>
    </div>

    <!-- 定位说明 -->
    <a-alert type="info" show-icon style="margin: 8px 0;">
      <template slot="message">
        <strong>① 密级定义</strong> · 标准依据：《保守国家秘密法》5级制
      </template>
      <template slot="description">
        <div><b>维度含义：</b>数据的保密等级（公开 / 内部 / 秘密 / 机密 / 绝密），回答"数据多机密"</div>
        <div><b>适用层级：</b>表级</div>
        <div><b>落地字段：</b>TABLE_BUSINESS_META.DATA_LEVEL（关联 ClassificationGrade.GRADE_CODE）</div>
        <div><b>下游消费：</b>权限引擎 PermissionEngineService 自动放行判断 + 脱敏策略 DataMaskPolicy 匹配</div>
        <div><b>与其他Tab关系：</b>与③安全分类分级正交，密级关注保密合规，安全分类分级关注数据内容敏感性</div>
      </template>
    </a-alert>

    <!-- 分级列表 -->
    <a-card :bordered="false" size="small" class="table-card">
      <vxe-table
        :data="pagedList"
        size="small"
        width="100%"
        max-height="520"
        show-overflow="title"
        :row-config="{ isHover: true }"
      >
        <vxe-column field="sortOrder" title="排序" width="70" align="center" />
        <vxe-column field="gradeName" title="分级名称" width="120" align="center">
          <template #default="{ row }">
            <a-tag :color="row.color">{{ row.gradeName }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="gradeLevel" title="等级" width="80" align="center">
          <template #default="{ row }">
            <a-tag :color="getLevelColor(row.gradeLevel)">{{ row.gradeLevel }} 级</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="gradeCode" title="分级编码" width="160" />
        <vxe-column field="riskDesc" title="风险描述" min-width="260" show-overflow="title" />
        <vxe-column title="操作" width="220" fixed="right" align="center">
          <template #default="{ row }">
            <a-space>
              <a-button size="small" type="link" @click="handleEdit(row)">
                <a-icon type="edit" />编辑
              </a-button>
              <a-popconfirm title="确定删除此分级？" ok-text="确定" cancel-text="取消" @confirm="handleDelete(row)">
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
      :title="isEdit ? '编辑分级定义' : '新增分级定义'"
      :visible="modalVisible"
      :confirm-loading="saving"
      @ok="handleModalOk"
      @cancel="handleModalCancel"
      width="560px"
    >
      <a-form layout="vertical">
        <a-form-item label="分级编码" required>
          <a-input v-model="modalForm.gradeCode" placeholder="如：PUBLIC" :disabled="isEdit" />
        </a-form-item>
        <a-form-item label="分级名称" required>
          <a-input v-model="modalForm.gradeName" placeholder="如：公开" />
        </a-form-item>
        <a-form-item label="数值等级（0=公开 1=内部 2=秘密 3=机密 4=绝密）" required>
          <a-input-number v-model="modalForm.gradeLevel" :min="0" :max="4" style="width:100%" />
          <div style="font-size:12px;color:#888;margin-top:4px">取值范围 0-4，数字越大安全等级越高</div>
        </a-form-item>
        <a-form-item label="展示颜色" required>
          <div class="color-picker-row">
            <div
              v-for="c in presetColors"
              :key="c"
              class="color-swatch"
              :class="{ active: modalForm.color === c }"
              :style="{ background: c }"
              @click="modalForm.color = c"
            ></div>
            <a-input v-model="modalForm.color" placeholder="#52c41a" style="width:130px;margin-left:8px" />
          </div>
        </a-form-item>
        <a-form-item label="风险描述">
          <a-textarea v-model="modalForm.riskDesc" :rows="3" placeholder="描述泄露该级别数据的风险" />
        </a-form-item>
        <a-form-item label="排序号">
          <a-input-number v-model="modalForm.sortOrder" :min="1" style="width:100%" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import classificationService from '../data/classificationService'

export default {
  name: 'ClassificationGradeManage',
  data() {
    return {
      loading: false,
      saving: false,
      // 全量分级列表
      tableData: [],
      // 分页参数
      pageNum: 1,
      pageSize: 10,
      // 弹窗
      modalVisible: false,
      isEdit: false,
      editId: null,
      modalForm: {
        gradeCode: '',
        gradeName: '',
        gradeLevel: 0,
        color: '#52c41a',
        riskDesc: '',
        sortOrder: 1
      },
      // 预设颜色供用户选择
      presetColors: ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B0000', '#8B5CF6', '#06B6D4', '#6B7280']
    }
  },
  computed: {
    /**
     * 过滤后的分级列表（按排序号）
     */
    filteredList() {
      return [...this.tableData].sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    },
    /**
     * 当前页展示的分级列表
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
     * 加载分级数据（GET /classification-grade）
     */
    async loadData() {
      this.loading = true
      try {
        this.tableData = await classificationService.getGradeList()
      } catch (e) {
        this.$message.warning('加载分级数据失败')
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
        gradeCode: '',
        gradeName: '',
        gradeLevel: 0,
        color: '#52c41a',
        riskDesc: '',
        sortOrder: this.tableData.length + 1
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
        gradeCode: record.gradeCode,
        gradeName: record.gradeName,
        gradeLevel: record.gradeLevel,
        color: record.color,
        riskDesc: record.riskDesc || '',
        sortOrder: record.sortOrder || 1
      }
      this.modalVisible = true
    },
    /**
     * 保存分级（POST/PUT /classification-grade）
     */
    async handleModalOk() {
      if (!this.modalForm.gradeCode || !this.modalForm.gradeName) {
        this.$message.warning('请填写分级编码和名称')
        return
      }
      this.saving = true
      try {
        if (this.isEdit) {
          await classificationService.updateGrade(this.editId, this.modalForm)
          this.$message.success('更新成功')
        } else {
          await classificationService.createGrade(this.modalForm)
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
     * 删除分级（DELETE /classification-grade/{id}）
     */
    async handleDelete(record) {
      try {
        await classificationService.deleteGrade(record.id)
        this.$message.success('删除成功')
        await this.loadData()
      } catch (e) {
        this.$message.warning('删除失败')
      }
    },
    /**
     * 获取等级颜色
     */
    getLevelColor(level) {
      if (level >= 4) return '#8b0000'
      if (level >= 3) return '#ff4d4f'
      if (level >= 2) return '#faad14'
      if (level >= 1) return '#1890ff'
      return '#52c41a'
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.grade-manage-view {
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

/* 颜色选择器 */
.color-picker-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.color-swatch {
  width: 28px;
  height: 28px;
  border-radius: 4px;
  cursor: pointer;
  border: 2px solid transparent;
  transition: border-color 0.2s, transform 0.2s;
  &:hover {
    transform: scale(1.1);
  }
  &.active {
    border-color: #333;
    box-shadow: 0 0 0 2px #fff, 0 0 0 4px #333;
  }
}

/* vxe-table 表头样式（设计令牌） */
.grade-manage-view ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.grade-manage-view ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}

.grade-manage-view ::v-deep .vxe-table .vxe-header--column .vxe-cell {
  font-weight: @font-weight-semibold;
}
</style>
