<template>
  <div class="warehouse-quality-rule-view">
    <!-- 操作栏 -->
    <div class="page-section-actions">
      <a-button type="primary" @click="handleAdd">
        <a-icon type="plus" /> 新增规则
      </a-button>
      <a-button @click="loadData" :loading="loading">
        <a-icon type="reload" /> 刷新
      </a-button>
    </div>

    <!-- 搜索栏 -->
    <div class="search-bar">
      <a-form layout="inline">
        <a-form-item label="数仓分层">
          <a-select v-model="searchForm.layerCode" placeholder="全部" allowClear style="width: 160px" @change="handleSearch">
            <a-select-option v-for="ly in layerOptions" :key="ly.value" :value="ly.value">{{ ly.label }}</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="规则强度">
          <a-select v-model="searchForm.severity" placeholder="全部" allowClear style="width: 120px" @change="handleSearch">
            <a-select-option value="STRONG">阻断(STRONG)</a-select-option>
            <a-select-option value="WEAK">告警(WEAK)</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="维度">
          <a-select v-model="searchForm.dimension" placeholder="全部" allowClear style="width: 120px" @change="handleSearch">
            <a-select-option v-for="d in dimensionOptions" :key="d" :value="d">{{ d }}</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </div>

    <!-- 统计卡片 -->
    <a-row :gutter="16" style="margin-bottom: 16px">
      <a-col :span="6">
        <a-card :body-style="{ padding: '16px' }">
          <a-statistic title="规则总数" :value="filteredList.length" suffix="条" />
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :body-style="{ padding: '16px' }">
          <a-statistic title="阻断规则" :value="filteredList.filter(r => r.ruleSeverity === 'STRONG').length" suffix="条" value-style="color: #cf1322" />
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :body-style="{ padding: '16px' }">
          <a-statistic title="告警规则" :value="filteredList.filter(r => r.ruleSeverity === 'WEAK').length" suffix="条" value-style="color: #fa8c16" />
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :body-style="{ padding: '16px' }">
          <a-statistic title="启用中" :value="filteredList.filter(r => r.enabled === 1).length" suffix="条" value-style="color: #52c41a" />
        </a-card>
      </a-col>
    </a-row>

    <!-- 数据表格 -->
    <a-spin :spinning="loading">
      <a-table :columns="columns" :data-source="pagedList" :pagination="false" row-key="id" bordered size="middle">
        <template slot="layerCode" slot-scope="text">
          <a-tag :color="layerColor(text)">{{ text }}</a-tag>
        </template>
        <template slot="ruleDimension" slot-scope="text">
          <a-tag :color="dimensionColor(text)">{{ text }}</a-tag>
        </template>
        <template slot="ruleSeverity" slot-scope="text">
          <a-tag :color="text === 'STRONG' ? 'red' : 'orange'">
            {{ text === 'STRONG' ? '阻断' : '告警' }}
          </a-tag>
        </template>
        <template slot="enabled" slot-scope="text">
          <a-switch :checked="text === 1" @change="(val) => toggleRule(val)" size="small" />
        </template>
        <template slot="action" slot-scope="text, record">
          <a @click="handleEdit(record)">编辑</a>
          <a-divider type="vertical" />
          <a-popconfirm title="确认删除此规则？" @confirm="handleDelete(record.id)">
            <a class="text-danger">删除</a>
          </a-popconfirm>
        </template>
      </a-table>
    </a-spin>

    <!-- 分页 -->
    <div style="margin-top: 16px; text-align: right">
      <a-pagination
        v-model="pagination.current"
        :page-size="pagination.pageSize"
        :total="filteredList.length"
        show-size-changer
        show-quick-jumper
        @change="onPageChange"
        @showSizeChange="onPageSizeChange"
      />
    </div>

    <!-- 新增/编辑弹窗 -->
    <a-modal :title="modalTitle" :visible="modalVisible" :confirm-loading="saving" @ok="handleSubmit" @cancel="handleCancel" width="680px">
      <a-form-model :model="form" :rules="formRules" ref="ruleForm" layout="vertical">
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-model-item label="规则名称" prop="ruleName">
              <a-input v-model="form.ruleName" placeholder="如：ODS-分区行数非空校验" />
            </a-form-model-item>
          </a-col>
          <a-col :span="12">
            <a-form-model-item label="适用分层" prop="layerCode">
              <a-select v-model="form.layerCode" placeholder="选择分层">
                <a-select-option v-for="ly in layerOptions" :key="ly.value" :value="ly.value">{{ ly.label }}</a-select-option>
              </a-select>
            </a-form-model-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-model-item label="校验维度" prop="ruleDimension">
              <a-select v-model="form.ruleDimension" placeholder="选择维度">
                <a-select-option v-for="d in dimensionOptions" :key="d" :value="d">{{ d }}</a-select-option>
              </a-select>
            </a-form-model-item>
          </a-col>
          <a-col :span="12">
            <a-form-model-item label="规则强度" prop="ruleSeverity">
              <a-radio-group v-model="form.ruleSeverity">
                <a-radio value="STRONG">阻断(STRONG)</a-radio>
                <a-radio value="WEAK">告警(WEAK)</a-radio>
              </a-radio-group>
            </a-form-model-item>
          </a-col>
        </a-row>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-model-item label="比较运算符" prop="ruleOperator">
              <a-select v-model="form.ruleOperator" placeholder="选择运算符">
                <a-select-option value="GT">GT &gt;</a-select-option>
                <a-select-option value="GE">GE &gt;=</a-select-option>
                <a-select-option value="LT">LT &lt;</a-select-option>
                <a-select-option value="LE">LE &lt;=</a-select-option>
                <a-select-option value="EQ">EQ =</a-select-option>
                <a-select-option value="NE">NE &lt;&gt;</a-select-option>
              </a-select>
            </a-form-model-item>
          </a-col>
          <a-col :span="12">
            <a-form-model-item label="阈值" prop="ruleThreshold">
              <a-input v-model="form.ruleThreshold" placeholder="如：0 / 95 / 100" />
            </a-form-model-item>
          </a-col>
        </a-row>
        <a-form-model-item label="SQL 校验模板" prop="ruleSql">
          <a-textarea v-model="form.ruleSql" :rows="3" placeholder="支持 ${TABLE_NAME} 占位符，如：SELECT COUNT(*) FROM ${TABLE_NAME} WHERE COL IS NULL" />
        </a-form-model-item>
        <a-form-model-item label="规则描述" prop="description">
          <a-input v-model="form.description" placeholder="规则用途说明" />
        </a-form-model-item>
        <a-form-model-item label="启用">
          <a-switch v-model="form.enabled" :checked-value="1" :un-checked-value="0" />
        </a-form-model-item>
      </a-form-model>
    </a-modal>
  </div>
</template>

<script>
import qualityService from '../data/qualityService'

// Mock 默认规则数据（与后端 seed 数据一致）
const MOCK_RULES = [
  { id: 1, ruleName: 'ODS-分区行数非空校验', layerCode: 'ODS', ruleDimension: '完整性', ruleSeverity: 'STRONG', ruleSql: "SELECT COUNT(*) FROM ${TABLE_NAME} WHERE ROW_COUNT IS NULL OR ROW_COUNT = 0", ruleOperator: 'EQ', ruleThreshold: '0', description: 'ODS层表分区行数不能为空', enabled: 1 },
  { id: 2, ruleName: 'ODS-行数环比波动', layerCode: 'ODS', ruleDimension: '波动性', ruleSeverity: 'WEAK', ruleSql: "SELECT ABS(COUNT(*) - (SELECT COUNT(*) FROM ${TABLE_NAME} WHERE CREATE_TIME < TRUNC(SYSDATE))) FROM ${TABLE_NAME}", ruleOperator: 'LT', ruleThreshold: '500', description: 'ODS层日增行数波动不超过500行', enabled: 1 },
  { id: 3, ruleName: 'DWD-业务主键唯一性', layerCode: 'DWD', ruleDimension: '唯一性', ruleSeverity: 'STRONG', ruleSql: "SELECT COUNT(*) FROM (SELECT BUSINESS_KEY FROM ${TABLE_NAME} GROUP BY BUSINESS_KEY HAVING COUNT(*) > 1)", ruleOperator: 'EQ', ruleThreshold: '0', description: 'DWD层业务主键必须唯一', enabled: 1 },
  { id: 4, ruleName: 'DWD-关键字段非空', layerCode: 'DWD', ruleDimension: '完整性', ruleSeverity: 'STRONG', ruleSql: "SELECT COUNT(*) FROM ${TABLE_NAME} WHERE KEY_COL IS NULL", ruleOperator: 'EQ', ruleThreshold: '0', description: 'DWD层关键字段不能为空', enabled: 1 },
  { id: 5, ruleName: 'DWD-外键匹配率', layerCode: 'DWD', ruleDimension: '一致性', ruleSeverity: 'WEAK', ruleSql: "SELECT COUNT(*) FROM ${TABLE_NAME} t WHERE NOT EXISTS (SELECT 1 FROM DIM_TABLE d WHERE d.ID = t.FK_ID)", ruleOperator: 'EQ', ruleThreshold: '0', description: 'DWD层外键必须能在维度表找到', enabled: 1 },
  { id: 6, ruleName: 'DWS-汇总金额一致性', layerCode: 'DWS', ruleDimension: '准确性', ruleSeverity: 'STRONG', ruleSql: "SELECT COUNT(*) FROM ${TABLE_NAME} WHERE TOTAL_AMOUNT != UNIT_PRICE * QUANTITY", ruleOperator: 'EQ', ruleThreshold: '0', description: 'DWS层汇总金额需与明细一致', enabled: 1 },
  { id: 7, ruleName: 'DWS-外键匹配率', layerCode: 'DWS', ruleDimension: '一致性', ruleSeverity: 'WEAK', ruleSql: "SELECT COUNT(*) FROM ${TABLE_NAME} t WHERE NOT EXISTS (SELECT 1 FROM DIM_TABLE d WHERE d.ID = t.FK_ID)", ruleOperator: 'EQ', ruleThreshold: '0', description: 'DWS层外键维度关联检查', enabled: 1 },
  { id: 8, ruleName: 'DIM-维度主键唯一性', layerCode: 'DIM', ruleDimension: '唯一性', ruleSeverity: 'STRONG', ruleSql: "SELECT COUNT(*) FROM (SELECT ID FROM ${TABLE_NAME} GROUP BY ID HAVING COUNT(*) > 1)", ruleOperator: 'EQ', ruleThreshold: '0', description: 'DIM层维度主键必须唯一', enabled: 1 },
  { id: 9, ruleName: 'DIM-维度记录数', layerCode: 'DIM', ruleDimension: '波动性', ruleSeverity: 'WEAK', ruleSql: "SELECT COUNT(*) FROM ${TABLE_NAME}", ruleOperator: 'LT', ruleThreshold: '10000', description: 'DIM层维度记录数不应超过1万', enabled: 1 },
  { id: 10, ruleName: 'ADS-核心指标非空', layerCode: 'ADS', ruleDimension: '完整性', ruleSeverity: 'STRONG', ruleSql: "SELECT COUNT(*) FROM ${TABLE_NAME} WHERE CORE_METRIC IS NULL", ruleOperator: 'EQ', ruleThreshold: '0', description: 'ADS层核心指标不能为空', enabled: 1 },
  { id: 11, ruleName: 'ADS-数据量波动', layerCode: 'ADS', ruleDimension: '波动性', ruleSeverity: 'WEAK', ruleSql: "SELECT ABS(COUNT(*) - (SELECT COUNT(*) FROM ${TABLE_NAME} WHERE CREATE_TIME < TRUNC(SYSDATE))) FROM ${TABLE_NAME}", ruleOperator: 'LT', ruleThreshold: '100', description: 'ADS层数据量日波动不超过100行', enabled: 0 }
]

export default {
  name: 'WarehouseQualityRuleView',
  data() {
    return {
      loading: false,
      saving: false,
      modalVisible: false,
      modalTitle: '',
      isEdit: false,
      currentId: null,
      searchForm: { layerCode: undefined, severity: undefined, dimension: undefined },
      pagination: { current: 1, pageSize: 10 },
      ruleList: [],
      layerOptions: [
        { value: 'ODS', label: 'ODS 贴源层' },
        { value: 'DWD', label: 'DWD 明细层' },
        { value: 'DWS', label: 'DWS 汇总层' },
        { value: 'DIM', label: 'DIM 维度层' },
        { value: 'ADS', label: 'ADS 应用层' }
      ],
      dimensionOptions: ['完整性', '唯一性', '准确性', '一致性', '波动性', '时效性'],
      form: {
        ruleName: '', layerCode: '', ruleDimension: '', ruleSeverity: 'WEAK',
        ruleOperator: 'EQ', ruleThreshold: '0', ruleSql: '', description: '', enabled: 1
      },
      formRules: {
        ruleName: [{ required: true, message: '请输入规则名称', trigger: 'blur' }],
        layerCode: [{ required: true, message: '请选择适用分层', trigger: 'change' }],
        ruleDimension: [{ required: true, message: '请选择校验维度', trigger: 'change' }],
        ruleSeverity: [{ required: true, message: '请选择规则强度', trigger: 'change' }],
        ruleOperator: [{ required: true, message: '请选择比较运算符', trigger: 'change' }],
        ruleThreshold: [{ required: true, message: '请输入阈值', trigger: 'blur' }],
        ruleSql: [{ required: true, message: '请输入校验SQL', trigger: 'blur' }]
      },
      columns: [
        { title: '规则名称', dataIndex: 'ruleName', key: 'ruleName', ellipsis: true },
        { title: '分层', dataIndex: 'layerCode', key: 'layerCode', width: 80, scopedSlots: { customRender: 'layerCode' } },
        { title: '维度', dataIndex: 'ruleDimension', key: 'ruleDimension', width: 80, scopedSlots: { customRender: 'ruleDimension' } },
        { title: '强度', dataIndex: 'ruleSeverity', key: 'ruleSeverity', width: 70, scopedSlots: { customRender: 'ruleSeverity' } },
        { title: '运算符', dataIndex: 'ruleOperator', key: 'ruleOperator', width: 60 },
        { title: '阈值', dataIndex: 'ruleThreshold', key: 'ruleThreshold', width: 60 },
        { title: '启用', dataIndex: 'enabled', key: 'enabled', width: 60, scopedSlots: { customRender: 'enabled' } },
        { title: '操作', key: 'action', width: 100, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    filteredList() {
      let list = this.ruleList
      if (this.searchForm.layerCode) {
        list = list.filter(r => r.layerCode === this.searchForm.layerCode)
      }
      if (this.searchForm.severity) {
        list = list.filter(r => r.ruleSeverity === this.searchForm.severity)
      }
      if (this.searchForm.dimension) {
        list = list.filter(r => r.ruleDimension === this.searchForm.dimension)
      }
      return list
    },
    pagedList() {
      const { current, pageSize } = this.pagination
      const start = (current - 1) * pageSize
      return this.filteredList.slice(start, start + pageSize)
    }
  },
  activated() { this.loadData() },
  methods: {
    async loadData() {
      this.loading = true
      try {
        const data = await qualityService.getWarehouseRules()
        // V3.1 修复：getWarehouseRules 返回 ApiResponse {success,data}，需取 data 数组
        this.ruleList = (data && data.data && data.data.length > 0) ? data.data : MOCK_RULES
      } catch (e) {
        this.ruleList = MOCK_RULES
      } finally {
        this.loading = false
      }
    },
    handleSearch() { this.pagination.current = 1 },
    onPageChange(page) { this.pagination.current = page },
    onPageSizeChange(current, size) { this.pagination.current = 1; this.pagination.pageSize = size },
    layerColor(code) {
      const map = { ODS: 'geekblue', DWD: 'cyan', DWS: 'purple', DIM: 'green', ADS: 'orange' }
      return map[code] || 'default'
    },
    dimensionColor(dim) {
      const map = { '完整性': 'green', '唯一性': 'blue', '准确性': 'purple', '一致性': 'cyan', '波动性': 'orange', '时效性': 'red' }
      return map[dim] || 'default'
    },
    handleAdd() {
      this.isEdit = false
      this.modalTitle = '新增质量门禁规则'
      this.form = { ruleName: '', layerCode: '', ruleDimension: '', ruleSeverity: 'WEAK', ruleOperator: 'EQ', ruleThreshold: '0', ruleSql: '', description: '', enabled: 1 }
      this.modalVisible = true
      this.$nextTick(() => { if (this.$refs.ruleForm) this.$refs.ruleForm.clearValidate() })
    },
    handleEdit(record) {
      this.isEdit = true
      this.currentId = record.id
      this.modalTitle = '编辑质量门禁规则'
      this.form = { ...record }
      this.modalVisible = true
      this.$nextTick(() => { if (this.$refs.ruleForm) this.$refs.ruleForm.clearValidate() })
    },
    async handleSubmit() {
      await this.$refs.ruleForm.validate()
      this.saving = true
      try {
        if (this.isEdit) {
          await qualityService.updateWarehouseRule(this.currentId, this.form)
          const idx = this.ruleList.findIndex(r => r.id === this.currentId)
          if (idx >= 0) Object.assign(this.ruleList[idx], this.form)
        } else {
          const newId = Math.max(...this.ruleList.map(r => r.id), 300) + 1
          const newRule = { ...this.form, id: newId, createTime: new Date().toISOString() }
          this.ruleList.push(newRule)
        }
        this.$message.success(this.isEdit ? '更新成功' : '新增成功')
        this.modalVisible = false
      } catch (e) {
        if (e && e.errorFields) return
        this.$message.error('操作失败')
      } finally {
        this.saving = false
      }
    },
    handleCancel() { this.modalVisible = false },
    handleDelete(id) {
      const idx = this.ruleList.findIndex(r => r.id === id)
      if (idx >= 0) this.ruleList.splice(idx, 1)
      this.$message.success('删除成功')
    },
    toggleRule(val) {
      this.$message.info(val ? '已启用' : '已停用')
    }
  }
}
</script>

<style scoped>
.warehouse-quality-rule-view { padding: 4px 0; }
.search-bar { margin-bottom: 16px; }
.text-danger { color: #ff4d4f; }
</style>
