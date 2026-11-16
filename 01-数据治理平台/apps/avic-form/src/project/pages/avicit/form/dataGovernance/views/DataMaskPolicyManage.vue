<!--
  脱敏策略管理页面组件
  功能：
    1. 展示脱敏策略列表（策略名/分级/脱敏类型/范围/启用状态）
    2. 新增、编辑、删除策略
    3. 支持按策略名称、分级、脱敏类型、启用状态筛选
  样式规范：航枢设计令牌（@brand-primary / @bg-color-light / @card-radius / @shadow-1）
-->
<template>
  <div class="mask-policy-view">
    <!-- 页面标题 -->
    <div class="page-section-header">
      <h3 class="page-title">
        <span class="title-bar"></span>
        <a-icon type="security-scan" class="title-icon" /> 脱敏策略管理
      </h3>
      <div class="page-section-actions">
        <a-space>
          <a-button type="primary" size="small" icon="plus" @click="openCreate">新增策略</a-button>
          <a-button size="small" icon="reload" :loading="loading" @click="loadPolicies">刷新</a-button>
        </a-space>
      </div>
    </div>

    <!-- 提示栏 -->
    <div class="hint-bar">
      <a-icon type="info-circle" />
      <span>为各分级等级配置数据脱敏规则，FULL_MASK=完全隐藏，PARTIAL_MASK=保留头尾，CHAR_REPLACE=字符替换</span>
    </div>

    <!-- 筛选区 -->
    <a-card :bordered="false" size="small" class="filter-card">
      <a-form layout="inline">
        <a-form-item label="策略名称">
          <a-input v-model="filterForm.policyName" placeholder="请输入策略名称" allow-clear style="width:180px" @change="onFilterChange" />
        </a-form-item>
        <a-form-item label="分级">
          <a-select v-model="filterForm.gradeCode" placeholder="全部" allow-clear style="width:140px" @change="onFilterChange">
            <a-select-option v-for="g in gradeList" :key="g.gradeCode" :value="g.gradeCode">{{ g.gradeName }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="脱敏类型">
          <a-select v-model="filterForm.maskType" placeholder="全部" allow-clear style="width:140px" @change="onFilterChange">
            <a-select-option value="FULL_MASK">全掩码</a-select-option>
            <a-select-option value="PARTIAL_MASK">部分掩码</a-select-option>
            <a-select-option value="CHAR_REPLACE">字符替换</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="启用">
          <a-select v-model="filterForm.enabled" placeholder="全部" allow-clear style="width:100px" @change="onFilterChange">
            <a-select-option value="Y">启用</a-select-option>
            <a-select-option value="N">禁用</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item>
          <a-button size="small" @click="resetFilter">重置</a-button>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- 策略表格 -->
    <a-card :bordered="false" size="small" class="table-card">
      <vxe-table
        :data="pagedList"
        size="small"
        width="100%"
        max-height="520"
        show-overflow="title"
        :row-config="{ isHover: true }"
      >
        <vxe-column field="id" title="ID" width="70" align="center" />
        <vxe-column field="policyName" title="策略名称" min-width="180" />
        <vxe-column field="gradeCode" title="分级" width="110" align="center">
          <template #default="{ row }">
            <a-tag :color="gradeColorMap[row.gradeCode] || '#d9d9d9'">{{ getGradeLabel(row.gradeCode) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="maskType" title="脱敏类型" width="120" align="center">
          <template #default="{ row }">
            <a-tag color="blue">{{ maskTypeLabel(row.maskType) }}</a-tag>
          </template>
        </vxe-column>
        <vxe-column field="scope" title="范围" width="80" align="center">
          <template #default="{ row }">
            {{ row.scope === 'TABLE' ? '表级' : '列级' }}
          </template>
        </vxe-column>
        <vxe-column field="enabled" title="启用" width="80" align="center">
          <template #default="{ row }">
            <a-switch :checked="row.enabled === 'Y'" size="small" @change="() => handleToggle(row)" />
          </template>
        </vxe-column>
        <vxe-column field="sortOrder" title="排序" width="70" align="center" />
        <vxe-column field="description" title="描述" min-width="200" show-overflow="title" />
        <vxe-column title="操作" width="220" fixed="right" align="center">
          <template #default="{ row }">
            <a-space>
              <a-button size="small" type="link" @click="openEdit(row)">
                <a-icon type="edit" />编辑
              </a-button>
              <a-popconfirm title="确定删除此策略？" ok-text="确定" cancel-text="取消" @confirm="handleDelete(row)">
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
      :title="isEdit ? '编辑脱敏策略' : '新增脱敏策略'"
      :visible="modalVisible"
      :confirm-loading="saving"
      @ok="handleSave"
      @cancel="modalVisible = false"
      width="560px"
    >
      <a-form layout="vertical">
        <a-form-item label="策略名称" required>
          <a-input v-model="formData.policyName" placeholder="如：内部-部分脱敏" />
        </a-form-item>

        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="分级等级" required>
              <a-select v-model="formData.gradeCode" placeholder="选择关联的分级等级" :disabled="isEdit">
                <a-select-option v-for="g in gradeList" :key="g.gradeCode" :value="g.gradeCode">
                  <a-tag :color="gradeColorMap[g.gradeCode] || '#d9d9d9'">{{ g.gradeName }}</a-tag>
                </a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="脱敏类型" required>
              <a-select v-model="formData.maskType" placeholder="选择脱敏方式">
                <a-select-option value="FULL_MASK">全掩码（完全隐藏）</a-select-option>
                <a-select-option value="PARTIAL_MASK">部分掩码（保留头尾）</a-select-option>
                <a-select-option value="CHAR_REPLACE">字符替换</a-select-option>
              </a-select>
            </a-form-item>
          </a-col>
        </a-row>

        <!-- 部分掩码参数 -->
        <div v-if="formData.maskType === 'PARTIAL_MASK' || formData.maskType === 'CHAR_REPLACE'">
          <a-row :gutter="16">
            <a-col :span="8">
              <a-form-item label="保留前缀">
                <a-input-number v-model="maskConfigJson.prefixKeep" :min="0" :max="10" style="width:100%" />
              </a-form-item>
            </a-col>
            <a-col :span="8">
              <a-form-item label="保留后缀">
                <a-input-number v-model="maskConfigJson.suffixKeep" :min="0" :max="10" style="width:100%" />
              </a-form-item>
            </a-col>
            <a-col :span="8">
              <a-form-item label="掩码字符">
                <a-input v-model="maskConfigJson.maskChar" maxlength="1" placeholder="*" />
              </a-form-item>
            </a-col>
          </a-row>
        </div>

        <a-row :gutter="16">
          <a-col :span="8">
            <a-form-item label="适用范围">
              <a-radio-group v-model="formData.scope">
                <a-radio value="COLUMN">列级</a-radio>
                <a-radio value="TABLE">表级</a-radio>
              </a-radio-group>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="是否启用">
              <a-switch v-model="enabledSwitch" />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="排序号">
              <a-input-number v-model="formData.sortOrder" :min="0" :max="99" style="width:100%" />
            </a-form-item>
          </a-col>
        </a-row>

        <a-form-item label="描述">
          <a-textarea v-model="formData.description" :rows="2" placeholder="策略描述（可选）" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script>
import { getMaskPolicies, createMaskPolicy, updateMaskPolicy, deleteMaskPolicy } from '../data/permService'
import classificationService from '../data/classificationService'

export default {
  name: 'DataMaskPolicyManage',
  components: {},
  data() {
    return {
      loading: false,
      saving: false,
      modalVisible: false,
      isEdit: false,
      editingId: null,
      // 全量策略列表
      dataSource: [],
      // 分页参数
      pageNum: 1,
      pageSize: 10,
      // 筛选表单
      filterForm: {
        policyName: '',
        gradeCode: undefined,
        maskType: undefined,
        enabled: undefined
      },
      // 分级列表
      gradeList: [],
      gradeColorMap: {
        PUBLIC: '#52c41a',
        INTERNAL: '#1890ff',
        SECRET: '#fa8c16',
        CONFIDENTIAL: '#f5222d',
        TOP_SECRET: '#8B0000'
      },
      // 默认分级列表（Mock 模式或接口失败时使用）
      defaultGradeList: [
        { gradeCode: 'PUBLIC', gradeName: '公开' },
        { gradeCode: 'INTERNAL', gradeName: '内部' },
        { gradeCode: 'SECRET', gradeName: '秘密' },
        { gradeCode: 'CONFIDENTIAL', gradeName: '机密' },
        { gradeCode: 'TOP_SECRET', gradeName: '绝密' }
      ],
      // 弹窗表单
      formData: {
        policyName: '',
        gradeCode: undefined,
        maskType: undefined,
        maskConfig: '',
        scope: 'COLUMN',
        sortOrder: 0,
        description: ''
      },
      enabledSwitch: true,
      maskConfigJson: { prefixKeep: 2, suffixKeep: 2, maskChar: '*' }
    }
  },
  computed: {
    /**
     * 按筛选条件过滤后的策略列表
     */
    filteredList() {
      return this.dataSource.filter(item => {
        if (this.filterForm.policyName && !(item.policyName || '').includes(this.filterForm.policyName)) return false
        if (this.filterForm.gradeCode && item.gradeCode !== this.filterForm.gradeCode) return false
        if (this.filterForm.maskType && item.maskType !== this.filterForm.maskType) return false
        if (this.filterForm.enabled && item.enabled !== this.filterForm.enabled) return false
        return true
      })
    },
    /**
     * 当前页展示的策略列表
     */
    pagedList() {
      const startIdx = (this.pageNum - 1) * this.pageSize
      return this.filteredList.slice(startIdx, startIdx + this.pageSize)
    }
  },
  mounted() {
    this.loadPolicies()
    this.loadGrades()
  },
  methods: {
    /**
     * 加载策略数据（GET /security/mask-policies）
     */
    async loadPolicies() {
      this.loading = true
      try {
        const res = await getMaskPolicies()
        this.dataSource = Array.isArray(res) ? res : (res.data || [])
        this.pageNum = 1
      } catch (e) {
        this.$message.error('加载策略失败')
      } finally {
        this.loading = false
      }
    },
    /**
     * 加载分级列表（GET /classification-grade）
     */
    async loadGrades() {
      try {
        const res = await classificationService.getGradeList()
        this.gradeList = Array.isArray(res) ? res : (res.data || [])
        if (!this.gradeList.length) {
          this.gradeList = [...this.defaultGradeList]
        }
      } catch (e) {
        // 接口失败时回退到默认分级列表
        this.gradeList = [...this.defaultGradeList]
      }
    },
    /**
     * 筛选条件变化时重置页码
     */
    onFilterChange() {
      this.pageNum = 1
    },
    /**
     * 重置筛选
     */
    resetFilter() {
      this.filterForm = {
        policyName: '',
        gradeCode: undefined,
        maskType: undefined,
        enabled: undefined
      }
      this.pageNum = 1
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
     * 获取分级标签
     */
    getGradeLabel(code) {
      const map = {
        PUBLIC: '公开',
        INTERNAL: '内部',
        SECRET: '秘密',
        CONFIDENTIAL: '机密',
        TOP_SECRET: '绝密'
      }
      return map[code] || code || '-'
    },
    /**
     * 脱敏类型标签
     */
    maskTypeLabel(type) {
      const map = {
        FULL_MASK: '全掩码',
        PARTIAL_MASK: '部分掩码',
        CHAR_REPLACE: '字符替换'
      }
      return map[type] || type || '-'
    },
    /**
     * 显示新增弹窗
     */
    openCreate() {
      this.isEdit = false
      this.editingId = null
      this.resetForm()
      this.modalVisible = true
    },
    /**
     * 显示编辑弹窗
     */
    openEdit(record) {
      this.isEdit = true
      this.editingId = record.id
      this.formData = {
        policyName: record.policyName || '',
        gradeCode: record.gradeCode || '',
        maskType: record.maskType || '',
        maskConfig: record.maskConfig || '',
        scope: record.scope || 'COLUMN',
        sortOrder: record.sortOrder || 0,
        description: record.description || ''
      }
      this.enabledSwitch = record.enabled === 'Y'
      // 解析 maskConfig JSON
      try {
        if (record.maskConfig) {
          this.maskConfigJson = JSON.parse(record.maskConfig)
        } else {
          this.maskConfigJson = { prefixKeep: 2, suffixKeep: 2, maskChar: '*' }
        }
      } catch (e) {
        this.maskConfigJson = { prefixKeep: 2, suffixKeep: 2, maskChar: '*' }
      }
      this.modalVisible = true
    },
    /**
     * 重置表单
     */
    resetForm() {
      this.formData = {
        policyName: '',
        gradeCode: undefined,
        maskType: undefined,
        maskConfig: '',
        scope: 'COLUMN',
        sortOrder: 0,
        description: ''
      }
      this.enabledSwitch = true
      this.maskConfigJson = { prefixKeep: 2, suffixKeep: 2, maskChar: '*' }
    },
    /**
     * 保存策略
     * Mock 模式：本地新增/修改
     * 生产模式：调用后端接口
     */
    async handleSave() {
      if (!this.formData.policyName || !this.formData.gradeCode || !this.formData.maskType) {
        this.$message.warning('请填写必要信息')
        return
      }
      this.saving = true
      try {
        const data = {
          ...this.formData,
          enabled: this.enabledSwitch ? 'Y' : 'N',
          maskConfig: JSON.stringify(this.maskConfigJson)
        }
        if (this.isEdit) {
          await updateMaskPolicy(this.editingId, data)
          this.$message.success('策略已更新')
        } else {
          await createMaskPolicy(data)
          this.$message.success('策略已创建')
        }
        this.modalVisible = false
        this.loadPolicies()
      } catch (e) {
        this.$message.error('保存失败：' + (e.message || '未知错误'))
      } finally {
        this.saving = false
      }
    },
    /**
     * 切换启用状态（PUT /security/mask-policy/{id}）
     */
    async handleToggle(record) {
      try {
        await updateMaskPolicy(record.id, { ...record, enabled: record.enabled === 'Y' ? 'N' : 'Y' })
        this.loadPolicies()
      } catch (e) {
        this.$message.warning('切换失败')
      }
    },
    /**
     * 删除策略（DELETE /security/mask-policy/{id}）
     */
    async handleDelete(record) {
      try {
        await deleteMaskPolicy(record.id)
        this.$message.success('策略已删除')
        this.loadPolicies()
      } catch (e) {
        this.$message.error('删除失败：' + (e.message || '未知错误'))
      }
    }
  }
}
</script>

<style lang="less" scoped>
@import '../styles/variables.less';

.mask-policy-view {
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

/* 筛选卡片 */
.filter-card {
  margin-bottom: @space-md;
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

/* 表格卡片 */
.table-card {
  border-radius: @card-radius !important;
  box-shadow: @shadow-1;
}

/* vxe-table 表头样式（设计令牌） */
.mask-policy-view ::v-deep .vxe-table header {
  background: @bg-color-table-header;
  color: @text-color;
  font-weight: @font-weight-semibold;
  font-size: @font-size-body;
}

.mask-policy-view ::v-deep .vxe-table .vxe-body--column {
  color: @text-color-secondary;
  font-size: @font-size-body;
}

.mask-policy-view ::v-deep .vxe-table .vxe-header--column .vxe-cell {
  font-weight: @font-weight-semibold;
}
</style>
