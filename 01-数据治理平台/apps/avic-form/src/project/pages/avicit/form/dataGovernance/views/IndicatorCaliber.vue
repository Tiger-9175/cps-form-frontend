<!--
  计算口径管理（IM-03/IM-04）
  功能：按指标查看和管理计算口径，支持新增、编辑、设为默认、删除
-->
<template>
  <div class="indicator-caliber-view">
    <!-- 顶部：指标选择器 -->
    <div class="selector-bar">
      <span class="label">选择指标：</span>
      <a-select
        v-model="selectedIndicatorCode"
        show-search
        placeholder="搜索并选择指标..."
        style="width: 360px"
        :filter-option="filterIndicator"
        @change="handleIndicatorChange"
      >
        <a-select-option v-for="ind in indicatorList" :key="ind.indicatorCode" :value="ind.indicatorCode">
          [{{ ind.domain }}] {{ ind.indicatorName }} ({{ ind.indicatorCode }})
        </a-select-option>
      </a-select>
      <a-button
        v-if="selectedIndicatorCode"
        type="primary"
        style="margin-left: 16px"
        :disabled="!selectedIndicatorCode"
        @click="showAddModal"
      >
        <a-icon type="plus" /> 新增口径
      </a-button>
    </div>

    <!-- 选中指标信息 -->
    <a-descriptions v-if="selectedIndicator" size="small" bordered :column="3" style="margin-top: 12px">
      <a-descriptions-item label="指标编码">{{ selectedIndicator.indicatorCode }}</a-descriptions-item>
      <a-descriptions-item label="指标名称">{{ selectedIndicator.indicatorName }}</a-descriptions-item>
      <a-descriptions-item label="数据架构">{{ selectedIndicator.domain }}</a-descriptions-item>
      <a-descriptions-item label="统计周期">{{ selectedIndicator.statisticsCycle }}</a-descriptions-item>
      <a-descriptions-item label="计量单位">{{ selectedIndicator.unit }}</a-descriptions-item>
      <a-descriptions-item label="业务定义">{{ selectedIndicator.bizDefinition || '-' }}</a-descriptions-item>
    </a-descriptions>

    <!-- 口径列表 -->
    <div v-if="selectedIndicatorCode" style="margin-top: 16px">
      <a-spin :spinning="loading">
        <a-table
          :columns="columns"
          :data-source="caliberList"
          :row-key="record => record.id"
          :pagination="false"
          size="middle"
        >
          <template slot="scenario" slot-scope="text">
            <a-tag v-for="s in String(text || '').split(';').filter(function(s){ return !!s })" :key="s" color="blue">{{ s }}</a-tag>
          </template>
          <template slot="isDefault" slot-scope="text">
            <a-badge v-if="text" status="success" text="默认" />
            <span v-else style="color: #999">-</span>
          </template>
          <template slot="relatedCount" slot-scope="text, record">
            <a-tag color="#1890ff">{{ (record.relatedFields || []).length }} 个字段</a-tag>
          </template>
          <template slot="action" slot-scope="text, record">
            <a @click="handleOpenFieldModal(record)">配置元数据</a>
            <a-divider type="vertical" />
            <a @click="handleEdit(record)">编辑</a>
            <a-divider type="vertical" />
            <a v-if="!record.isDefault" @click="handleSetDefault(record)">设为默认</a>
            <a-divider v-if="!record.isDefault" type="vertical" />
            <a-popconfirm title="确定删除该口径吗？" @confirm="handleDelete(record)" ok-text="确定" cancel-text="取消">
              <a style="color: #ff4d4f">删除</a>
            </a-popconfirm>
          </template>
        </a-table>
      </a-spin>

      <!-- 口径关联字段详情 -->
      <div v-for="cal in caliberList" :key="'fields-' + cal.id" style="margin-top: 12px">
        <a-card size="small" :title="'关联字段：' + cal.caliberName" v-if="cal.relatedFields && cal.relatedFields.length">
          <a-table
            :columns="fieldColumns"
            :data-source="cal.relatedFields || []"
            :row-key="r => (r.tableName || '') + '.' + (r.fieldName || r.id || Math.random())"
            :pagination="false"
            size="small"
          />
        </a-card>
      </div>
    </div>

    <!-- 空状态 -->
    <a-empty v-if="!selectedIndicatorCode" description="请先选择一个指标" style="margin-top: 60px" />

    <!-- 新增/编辑口径弹窗 -->
    <a-modal
      :title="isEdit ? '编辑口径' : '新增口径'"
      :visible="modalVisible"
      :confirm-loading="submitting"
      :mask-closable="false"
      @ok="handleSubmit"
      @cancel="handleCloseModal"
      width="680px"
      :body-style="{ maxHeight: '70vh', overflowY: 'auto', padding: '20px 24px' }"
    >
      <a-form-model :model="form" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
        <a-form-model-item label="口径名称" required>
          <a-input v-model="form.caliberName" placeholder="如 按会计准则计算的营收总额" />
        </a-form-model-item>
        <a-form-model-item label="计算逻辑" required>
          <a-textarea v-model="form.formula" placeholder="描述计算逻辑或公式" :rows="3" />
        </a-form-model-item>
        <a-form-model-item label="适用场景">
          <a-input v-model="form.scenario" placeholder="多个场景用分号分隔，如 财务报表;管理层报告" />
        </a-form-model-item>
        <a-form-model-item label="生效日期">
          <input type="date" v-model="form.effectiveDate" class="native-date-input" placeholder="选择生效日期" />
        </a-form-model-item>
        <a-form-model-item label="是否默认">
          <a-switch v-model="form.isDefault" />
        </a-form-model-item>
        <a-divider style="margin: 12px 0">元数据关联（可选）</a-divider>
        <a-form-model-item label="关联数据表">
          <a-select
            v-model="form.tableName"
            show-search
            allow-clear
            placeholder="选择或搜索数据表（从元数据服务获取）"
            :filter-option="tableFilter"
            style="width: 100%"
            @change="handleTableSelect"
          >
            <a-select-option v-for="t in metaTables" :key="t.tableName" :value="t.tableName">
              {{ t.tableName }}<span v-if="t.tableComment" style="color:#999; margin-left:8px; font-size:12px">{{ t.tableComment }}</span>
            </a-select-option>
          </a-select>
        </a-form-model-item>
        <a-form-model-item label="关联字段" v-if="form.tableName">
          <a-checkbox-group v-model="form.selectedFields" style="max-height: 180px; overflow-y: auto; padding-right: 8px; border: 1px solid #f0f0f0; border-radius: 4px; padding: 8px;">
            <a-checkbox
              v-for="f in metaTableFields"
              :key="f.fieldName"
              :value="f.fieldName"
              style="display:block; margin-bottom:6px;"
            >
              <span style="font-family: Consolas, monospace">{{ f.fieldName }}</span>
              <span v-if="f.fieldType" style="color:#999; margin-left:6px; font-size:12px">{{ f.fieldType }}</span>
              <span v-if="f.fieldDesc" style="color:#666; margin-left:6px; font-size:12px">— {{ f.fieldDesc }}</span>
            </a-checkbox>
          </a-checkbox-group>
        </a-form-model-item>
        <a-form-model-item label="手动字段" v-else>
          <span style="color:#999; font-size:12px">可先选择数据表批量勾选字段，或通过列表「配置元数据」按钮手动录入（支持跨表字段）。</span>
        </a-form-model-item>
      </a-form-model>
    </a-modal>

    <!-- 关联元数据配置弹窗 -->
    <a-modal
      title="配置口径关联元数据（字段 / 数据表）"
      :visible="fieldModalVisible"
      :confirm-loading="fieldSubmitting"
      :mask-closable="false"
      @ok="handleFieldSubmit"
      @cancel="handleCloseFieldModal"
      width="1040px"
      :body-style="{ maxHeight: '72vh', overflowY: 'auto', padding: '16px 20px' }"
      wrap-class-name="indicator-field-meta-modal"
    >
      <div v-if="fieldCaliber">
        <a-alert type="info" show-icon style="margin-bottom: 14px"
          :message="'正在配置口径：' + fieldCaliber.caliberName"
        />
        <a-row :gutter="16">
          <a-col :xs="24" :sm="24" :md="10" :lg="10">
            <h4 style="margin:0 0 8px 0; font-size:14px">批量选择（从元数据服务）</h4>
            <a-select
              v-model="metaSelectTableName"
              show-search
              allow-clear
              placeholder="搜索数据表..."
              :filter-option="tableFilter"
              style="width: 100%"
              @change="handleMetaTableSelect"
            >
              <a-select-option v-for="t in metaTables" :key="t.tableName" :value="t.tableName">
                {{ t.tableName }}<span v-if="t.tableComment" style="color:#999; margin-left:8px; font-size:12px">{{ t.tableComment }}</span>
              </a-select-option>
            </a-select>
            <div v-if="metaSelectTableName && metaSelectFields.length" style="margin-top:10px; max-height: 260px; overflow-y: auto; border:1px solid #f0f0f0; border-radius: 4px; padding: 8px 10px; background: #fafafa;">
              <a-checkbox-group v-model="metaSelectedFields">
                <a-checkbox v-for="f in metaSelectFields" :key="f.fieldName" :value="f.fieldName" style="display:block; margin-bottom:6px">
                  <span style="font-family: Consolas, monospace">{{ f.fieldName }}</span>
                  <span v-if="f.fieldType" style="color:#999; margin-left:6px; font-size:12px">{{ f.fieldType }}</span>
                  <span v-if="f.fieldDesc" style="color:#666; margin-left:6px; font-size:12px">— {{ f.fieldDesc }}</span>
                </a-checkbox>
              </a-checkbox-group>
            </div>
            <a-empty v-else-if="metaSelectTableName" description="该表暂无线索字段" style="margin: 16px 0" />
            <a-button type="dashed" :disabled="!(metaSelectTableName && metaSelectedFields && metaSelectedFields.length)" style="margin-top:10px; width:100%" @click="appendSelectedFields">
              <a-icon type="plus-circle" /> 将选中字段加入已关联列表
            </a-button>
          </a-col>
          <a-col :xs="24" :sm="24" :md="14" :lg="14">
            <h4 style="margin:0 0 8px 0; font-size:14px">已关联字段（可编辑）</h4>
            <a-table
              :columns="metaEditorColumns"
              :data-source="fieldEditorList"
              :pagination="false"
              size="small"
              row-key="__uid"
              :scroll="{ x: 820 }"
              class="meta-editor-table"
            >
              <template slot="tableName" slot-scope="text, record, index">
                <a-input size="small" v-model="record.tableName" placeholder="数据表名" />
              </template>
              <template slot="fieldName" slot-scope="text, record, index">
                <a-input size="small" v-model="record.fieldName" placeholder="字段名" />
              </template>
              <template slot="fieldType" slot-scope="text, record, index">
                <a-input size="small" v-model="record.fieldType" placeholder="VARCHAR2(20)" />
              </template>
              <template slot="fieldDesc" slot-scope="text, record, index">
                <a-input size="small" v-model="record.fieldDesc" placeholder="字段描述" />
              </template>
              <template slot="action" slot-scope="text, record, index">
                <a-popconfirm title="确定移除该行？" @confirm="removeFieldRow(index)">
                  <a style="color:#ff4d4f">移除</a>
                </a-popconfirm>
              </template>
            </a-table>
            <a-button type="dashed" style="margin-top:10px; width:100%" @click="addEmptyFieldRow">
              <a-icon type="plus" /> 新增一行手动录入
            </a-button>
          </a-col>
        </a-row>
      </div>
    </a-modal>
  </div>
</template>

<script>
import { loadStaticData } from '@projectPages/avicit/form/dataGovernance/mock'
import { USE_MOCK_DATA } from '@projectPages/avicit/form/dataGovernance/mock/config'
import businessDomainService from '@projectPages/avicit/form/dataGovernance/data/businessDomainService'
import tableMetaService from '@projectPages/avicit/form/dataGovernance/data/tableMetaService'

// 与 mock 加载器 / IndicatorList mock 数据对应的表结构缓存
// 从 tableMetaService 拉不到数据（模拟模式）时回落到这套备用映射
const FALLBACK_TABLE_SCHEMAS = {
  'FIN_GL_DETAIL': [
    { fieldName: 'ACCT_CREDIT_AMOUNT', fieldType: 'DECIMAL(18,2)', fieldDesc: '贷方发生额' },
    { fieldName: 'ACCT_DEBIT_AMOUNT', fieldType: 'DECIMAL(18,2)', fieldDesc: '借方发生额' },
    { fieldName: 'ACCT_PERIOD', fieldType: 'VARCHAR(6)', fieldDesc: '会计期间' },
    { fieldName: 'SUBJECT_CODE', fieldType: 'VARCHAR(20)', fieldDesc: '科目编码' }
  ],
  'FIN_ACCT_SUBJECT': [
    { fieldName: 'SUBJECT_CODE', fieldType: 'VARCHAR(20)', fieldDesc: '科目编码' },
    { fieldName: 'SUBJECT_NAME', fieldType: 'VARCHAR(100)', fieldDesc: '科目名称' }
  ],
  'FIN_CASH_FLOW': [
    { fieldName: 'SALES_CASH_INFLOW', fieldType: 'DECIMAL(18,2)', fieldDesc: '销售现金流入' },
    { fieldName: 'FLOW_PERIOD', fieldType: 'VARCHAR(6)', fieldDesc: '现金流期间' }
  ],
  'FIN_PROFIT_STATEMENT': [
    { fieldName: 'TOTAL_PROFIT', fieldType: 'DECIMAL(18,2)', fieldDesc: '利润总额' },
    { fieldName: 'INCOME_TAX', fieldType: 'DECIMAL(18,2)', fieldDesc: '所得税费用' },
    { fieldName: 'REVENUE', fieldType: 'DECIMAL(18,2)', fieldDesc: '营业收入' },
    { fieldName: 'COST_OF_SALES', fieldType: 'DECIMAL(18,2)', fieldDesc: '营业成本' },
    { fieldName: 'STATEMENT_PERIOD', fieldType: 'VARCHAR(6)', fieldDesc: '报表期间' }
  ],
  'FIN_PRODUCT_REVENUE': [
    { fieldName: 'PRODUCT_LINE', fieldType: 'VARCHAR(50)', fieldDesc: '产品线' },
    { fieldName: 'LINE_REVENUE', fieldType: 'DECIMAL(18,2)', fieldDesc: '产品线收入' }
  ],
  'FIN_PRODUCT_COST': [
    { fieldName: 'PRODUCT_LINE', fieldType: 'VARCHAR(50)', fieldDesc: '产品线' },
    { fieldName: 'LINE_COST', fieldType: 'DECIMAL(18,2)', fieldDesc: '产品线成本' }
  ],
  'OPS_ORDER_HEADER': [
    { fieldName: 'ORDER_ID', fieldType: 'BIGINT', fieldDesc: '订单ID' },
    { fieldName: 'CREATE_TIME', fieldType: 'DATETIME', fieldDesc: '创建时间' },
    { fieldName: 'ORDER_STATUS', fieldType: 'VARCHAR(20)', fieldDesc: '订单状态' },
    { fieldName: 'COMPLETE_TIME', fieldType: 'DATETIME', fieldDesc: '完成时间' },
    { fieldName: 'ORDER_AMOUNT', fieldType: 'DECIMAL(18,2)', fieldDesc: '订单金额' }
  ],
  'HR_EMPLOYEE': [
    { fieldName: 'EMP_ID', fieldType: 'BIGINT', fieldDesc: '员工ID' },
    { fieldName: 'HIRE_DATE', fieldType: 'DATE', fieldDesc: '入职日期' },
    { fieldName: 'RESIGN_DATE', fieldType: 'DATE', fieldDesc: '离职日期' }
  ],
  'CRM_SALES_ORDER': [
    { fieldName: 'ORDER_AMOUNT', fieldType: 'DECIMAL(18,2)', fieldDesc: '订单金额' },
    { fieldName: 'ORDER_STATUS', fieldType: 'VARCHAR(20)', fieldDesc: '订单状态' },
    { fieldName: 'ORDER_DATE', fieldType: 'DATE', fieldDesc: '订单日期' },
    { fieldName: 'CUST_ID', fieldType: 'BIGINT', fieldDesc: '客户ID' }
  ],
  'CRM_CUSTOMER': [
    { fieldName: 'CUST_ID', fieldType: 'BIGINT', fieldDesc: '客户ID' },
    { fieldName: 'CUST_STATUS', fieldType: 'VARCHAR(10)', fieldDesc: '客户状态' },
    { fieldName: 'LAST_TRANS_DATE', fieldType: 'DATE', fieldDesc: '最后交易日期' }
  ],
  'SCM_SUPPLIER': [
    { fieldName: 'SUPP_ID', fieldType: 'BIGINT', fieldDesc: '供应商ID' },
    { fieldName: 'SUPP_STATUS', fieldType: 'VARCHAR(10)', fieldDesc: '供应商状态' }
  ],
  'SCM_PURCHASE_ORDER': [
    { fieldName: 'PO_ID', fieldType: 'BIGINT', fieldDesc: '采购订单ID' },
    { fieldName: 'PLAN_DELIVERY_DATE', fieldType: 'DATE', fieldDesc: '计划交付日期' },
    { fieldName: 'ACTUAL_DELIVERY_DATE', fieldType: 'DATE', fieldDesc: '实际交付日期' },
    { fieldName: 'PO_DATE', fieldType: 'DATE', fieldDesc: '采购日期' }
  ]
}
const FALLBACK_TABLE_LIST = Object.keys(FALLBACK_TABLE_SCHEMAS).map(function(t) {
  return { tableName: t, tableComment: t + '（示例元数据）' }
})

export default {
  name: 'IndicatorCaliber',
  data() {
    return {
      loading: true,
      indicatorList: [],
      caliberData: {},
      selectedIndicatorCode: undefined,
      caliberList: [],
      modalVisible: false,
      isEdit: false,
      submitting: false,
      // 表单与临时关联
      form: this.getEmptyForm(),
      nextFieldUid: 1,

      // 关联元数据子弹窗
      fieldModalVisible: false,
      fieldSubmitting: false,
      fieldCaliber: null,
      metaSelectTableName: undefined,
      metaSelectedFields: [],
      fieldEditorList: [],

      // 元数据表下拉 & 字段缓存
      metaTables: [],
      metaSchemaCache: {},

      columns: [
        { title: '口径名称', dataIndex: 'caliberName', key: 'caliberName', width: 200 },
        { title: '计算逻辑', dataIndex: 'formula', key: 'formula', ellipsis: true },
        { title: '适用场景', dataIndex: 'scenario', key: 'scenario', scopedSlots: { customRender: 'scenario' }, width: 160 },
        { title: '生效日期', dataIndex: 'effectiveDate', key: 'effectiveDate', width: 110 },
        { title: '关联字段', dataIndex: 'relatedFields', key: 'relatedCount', scopedSlots: { customRender: 'relatedCount' }, width: 110 },
        { title: '是否默认', dataIndex: 'isDefault', key: 'isDefault', scopedSlots: { customRender: 'isDefault' }, width: 90 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 280 }
      ],
      fieldColumns: [
        { title: '数据表', dataIndex: 'tableName', key: 'tableName', width: 160 },
        { title: '字段名', dataIndex: 'fieldName', key: 'fieldName', width: 160 },
        { title: '字段类型', dataIndex: 'fieldType', key: 'fieldType', width: 100 },
        { title: '字段描述', dataIndex: 'fieldDesc', key: 'fieldDesc' }
      ],
      metaEditorColumns: [
        { title: '数据表', dataIndex: 'tableName', key: 'tableName', width: 200, scopedSlots: { customRender: 'tableName' } },
        { title: '字段名', dataIndex: 'fieldName', key: 'fieldName', width: 200, scopedSlots: { customRender: 'fieldName' } },
        { title: '字段类型', dataIndex: 'fieldType', key: 'fieldType', width: 140, scopedSlots: { customRender: 'fieldType' } },
        { title: '字段描述', dataIndex: 'fieldDesc', key: 'fieldDesc', width: 220, scopedSlots: { customRender: 'fieldDesc' } },
        { title: '操作', key: 'action', width: 60, fixed: 'right', scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    selectedIndicator() {
      if (!this.selectedIndicatorCode) return null
      var list = this.indicatorList || []
      var code = this.selectedIndicatorCode
      var found = list.find(function(i) { return i && i.indicatorCode === code })
      return found || null
    },
    // 当前新增/编辑弹窗中选中数据表对应的字段
    metaTableFields() {
      return this._resolveTableFields(this.form.tableName)
    },
    // 子弹窗元数据表选中对应的字段
    metaSelectFields() {
      return this._resolveTableFields(this.metaSelectTableName)
    },
    // 已从 businessDomainService 同步到 indicatorList 域名（仅用于校验，不直接覆盖 mock 数据）
    domainNames() {
      return this._domainNameList || []
    }
  },
  async mounted() {
    var self = this
    // 1. 拉取统一业务域体系（用于后续域名比对/提示）
    try {
      var tree = await businessDomainService.getTree()
      self._domainNameList = self._flattenNames(tree)
    } catch (e) {
      self._domainNameList = []
    }
    // 2. 拉取元数据表列表（先尝试 service，失败回落 FALLBACK）
    try {
      var res = await tableMetaService.getList({ pageSize: 100 })
      if (res && res.data && res.data.length) {
        self.metaTables = res.data.map(function(t) {
          return { tableName: t.tableName || t.name, tableComment: t.tableComment || t.comment || '' }
        })
      } else {
        self.metaTables = FALLBACK_TABLE_LIST.slice()
      }
    } catch (e) {
      self.metaTables = FALLBACK_TABLE_LIST.slice()
    }
    // 3. 加载 mock 数据（包含指标列表和口径详情）
    loadStaticData(this, 'IndicatorCaliber')
  },
  methods: {
    getEmptyForm() {
      return {
        caliberName: '', formula: '', scenario: '', effectiveDate: null, isDefault: false,
        tableName: undefined,
        selectedFields: []
      }
    },
    _flattenNames(nodes, prefix) {
      // 统一收敛到 businessDomainService.flattenNames（与指标列表页同一实现）
      return businessDomainService.flattenNames(nodes, prefix)
    },
    _resolveTableFields(tableName) {
      if (!tableName) return []
      if (this.metaSchemaCache[tableName]) return this.metaSchemaCache[tableName]
      if (FALLBACK_TABLE_SCHEMAS[tableName]) {
        this.metaSchemaCache[tableName] = FALLBACK_TABLE_SCHEMAS[tableName].slice()
        return this.metaSchemaCache[tableName]
      }
      return []
    },
    tableFilter(input, option) {
      if (!input) return true
      var label = String(option.componentOptions && option.componentOptions.children ? option.componentOptions.children.map(function(c) { return c.text || '' }).join('') : '').toLowerCase()
      return label.indexOf(String(input || '').toLowerCase()) >= 0
    },
    filterIndicator(input, option) {
      try {
        var componentOptions = option && option.componentOptions
        if (!componentOptions || !componentOptions.children) return true
        var text = componentOptions.children.map(function(c) { return c && c.text ? c.text : '' }).join('').toLowerCase()
        return text.indexOf(String(input || '').toLowerCase()) >= 0
      } catch (e) {
        return true
      }
    },
    handleIndicatorChange() {
      if (!this.selectedIndicatorCode) {
        this.caliberList = []
        return
      }
      this.loading = true
      this.caliberList = ((this.caliberData || {})[this.selectedIndicatorCode] || []).map(function(c) {
        return Object.assign({}, c, { relatedFields: (c.relatedFields || []).map(function(f) { return Object.assign({}, f) }) })
      })
      this.loading = false
    },
    handleTableSelect(val) {
      if (!val) {
        this.form.selectedFields = []
      } else {
        this.form.selectedFields = []
      }
    },
    handleMetaTableSelect() {
      this.metaSelectedFields = []
    },
    showAddModal() {
      try {
        this.isEdit = false
        this.form = this.getEmptyForm()
        this.submitting = false
        this.modalVisible = true
      } catch (e) {
        console.error('[IndicatorCaliber] 打开新增弹窗异常:', e)
        this.modalVisible = false
        this.$message && this.$message.error('打开弹窗异常，已恢复。请重试。')
      }
    },
    handleEdit(record) {
      try {
        this.isEdit = true
        var rec = record || {}
        var empty = this.getEmptyForm()
        var allRelated = Array.isArray(rec.relatedFields) ? rec.relatedFields.slice() : []
        var firstTableName = allRelated.length ? allRelated[0].tableName : undefined
        var firstTableFieldNames = allRelated.filter(function(f) {
          return f && f.tableName === firstTableName
        }).map(function(f) { return f.fieldName })
        this.form = Object.assign({}, empty, {
          id: rec.id,
          indicatorCode: rec.indicatorCode || '',
          caliberName: rec.caliberName || '',
          formula: rec.formula || '',
          scenario: rec.scenario || '',
          effectiveDate: rec.effectiveDate ? String(rec.effectiveDate) : null,
          isDefault: !!rec.isDefault,
          tableName: firstTableName,
          selectedFields: firstTableFieldNames,
          // 保留跨表 relatedFields 完整副本，_buildFormRelatedFields 会合并
          relatedFields: allRelated.map(function(f) { return Object.assign({}, f) })
        })
        this.submitting = false
        this.modalVisible = true
      } catch (e) {
        console.error('[IndicatorCaliber] 打开编辑弹窗异常:', e)
        this.modalVisible = false
        this.$message && this.$message.error('编辑弹窗打开异常：' + (e && e.message ? e.message : '未知错误'))
      }
    },
    handleCloseModal() {
      this.modalVisible = false
      this.submitting = false
      var self = this
      setTimeout(function() {
        try { self.form = self.getEmptyForm() } catch (_) {}
      }, 200)
    },
    handleCloseFieldModal() {
      this.fieldModalVisible = false
      this.fieldSubmitting = false
      var self = this
      setTimeout(function() {
        self.fieldCaliber = null
        self.metaSelectTableName = undefined
        self.metaSelectedFields = []
        self.fieldEditorList = []
      }, 200)
    },
    _buildFormRelatedFields() {
      var form = this.form || {}
      var rf = Object.prototype.hasOwnProperty.call(form, 'relatedFields') ? (form.relatedFields || []).slice() : []
      var tbl = form.tableName
      var sfs = form.selectedFields || []
      if (tbl && sfs.length) {
        var schema = this._resolveTableFields(tbl)
        var descMap = {}
        schema.forEach(function(f) { descMap[f.fieldName] = f })
        sfs.forEach(function(fn) {
          if (!rf.find(function(x) { return x.tableName === tbl && x.fieldName === fn })) {
            var meta = descMap[fn] || {}
            rf.push({ tableName: tbl, fieldName: fn, fieldType: meta.fieldType || '', fieldDesc: meta.fieldDesc || '' })
          }
        })
      }
      return rf
    },
    handleSubmit() {
      try {
        if (!this.form || !this.form.caliberName || !this.form.formula) {
          this.$message && this.$message.warning('请填写口径名称和计算逻辑')
          return
        }
        // 生产模式：口径接口尚未接入，不能伪造“保存成功”（原实现只改内存）
        if (!USE_MOCK_DATA) {
          this.$message && this.$message.warning('口径接口尚未接入，当前操作不会保存')
          return
        }
        this.submitting = true
        var self = this
        setTimeout(function() {
          try {
            if (!self.caliberList) self.caliberList = []
            if (self.isEdit) {
              var idx = self.caliberList.findIndex(function(c) { return c && c.id === self.form.id })
              if (idx >= 0) {
                var newObj = Object.assign({}, self.form, { relatedFields: self._buildFormRelatedFields() })
                delete newObj.tableName
                delete newObj.selectedFields
                Object.assign(self.caliberList[idx], newObj)
              }
              self.$message && self.$message.success('口径更新成功（模拟）')
            } else {
              var maxId = 0
              self.caliberList.forEach(function(c) { if (c && c.id && c.id > maxId) maxId = c.id })
              var newId = maxId + 1
              var relatedFields = self._buildFormRelatedFields()
              var pushObj = Object.assign({}, self.form, {
                id: newId,
                indicatorCode: self.selectedIndicatorCode,
                relatedFields: relatedFields
              })
              delete pushObj.tableName
              delete pushObj.selectedFields
              self.caliberList.push(pushObj)
              self.$message && self.$message.success('口径创建成功（模拟）')
            }
            if (!self.caliberData) self.caliberData = {}
            if (self.selectedIndicatorCode) {
              self.caliberData[self.selectedIndicatorCode] = self.caliberList.map(function(c) {
                return Object.assign({}, c, { relatedFields: (c.relatedFields || []).map(function(f) { return Object.assign({}, f) }) })
              })
            }
            self.handleCloseModal()
          } catch (innerErr) {
            console.error('[IndicatorCaliber] 保存口径异常:', innerErr)
            self.submitting = false
            self.$message && self.$message.error('保存失败：' + (innerErr && innerErr.message ? innerErr.message : '未知错误'))
          }
        }, 300)
      } catch (e) {
        console.error('[IndicatorCaliber] handleSubmit 异常:', e)
        this.submitting = false
        this.$message && this.$message.error('操作异常：' + (e && e.message ? e.message : '未知错误'))
      }
    },
    handleSetDefault(record) {
      if (!USE_MOCK_DATA) {
        this.$message.warning('口径接口尚未接入，当前操作不会保存')
        return
      }
      ;(this.caliberList || []).forEach(function(c) { if (c) c.isDefault = false })
      if (record) record.isDefault = true
      this.$message.success('已设为默认口径')
    },
    handleDelete(record) {
      if (!USE_MOCK_DATA) {
        this.$message.warning('口径接口尚未接入，当前操作不会保存')
        return
      }
      var self = this
      setTimeout(function() {
        self.caliberList = (self.caliberList || []).filter(function(c) { return c && c.id !== record.id })
        if (self.selectedIndicatorCode) {
          if (!self.caliberData) self.caliberData = {}
          self.caliberData[self.selectedIndicatorCode] = self.caliberList.map(function(c) {
            return Object.assign({}, c, { relatedFields: (c.relatedFields || []).map(function(f) { return Object.assign({}, f) }) })
          })
        }
        self.$message.success('口径已删除（模拟）')
      }, 100)
    },

    // ========== 元数据关联配置子弹窗 ==========
    handleOpenFieldModal(record) {
      try {
        if (!record) {
          this.$message && this.$message.warning('请先选择一条口径记录')
          return
        }
        var uidSeed = Date.now()
        var relatedWithUid = (record.relatedFields || []).map(function(f, idx) {
          return Object.assign({ __uid: 'uid-' + uidSeed + '-' + idx }, f || {})
        })
        this.fieldCaliber = Object.assign({}, record, { relatedFields: relatedWithUid })
        this.fieldEditorList = relatedWithUid.slice()
        this.nextFieldUid = this.fieldEditorList.length
        this.metaSelectTableName = this.fieldEditorList.length ? this.fieldEditorList[0].tableName : undefined
        this.metaSelectedFields = []
        this.fieldSubmitting = false
        this.fieldModalVisible = true
      } catch (e) {
        console.error('[IndicatorCaliber] 打开元数据弹窗异常:', e)
        this.fieldModalVisible = false
        this.$message && this.$message.error('打开元数据配置异常：' + (e && e.message ? e.message : '未知错误'))
      }
    },
    appendSelectedFields() {
      if (!this.metaSelectTableName || !this.metaSelectedFields || !this.metaSelectedFields.length) return
      var schema = this._resolveTableFields(this.metaSelectTableName)
      var typeMap = {}, descMap = {}
      schema.forEach(function(f) { typeMap[f.fieldName] = f.fieldType || ''; descMap[f.fieldName] = f.fieldDesc || '' })
      var exist = {}
      this.fieldEditorList.forEach(function(r) { exist[(r.tableName || '') + '.' + (r.fieldName || '')] = true })
      var self = this
      this.metaSelectedFields.forEach(function(fn) {
        var key = self.metaSelectTableName + '.' + fn
        if (!exist[key]) {
          self.fieldEditorList.push({
            __uid: Date.now() + Math.random(),
            tableName: self.metaSelectTableName,
            fieldName: fn,
            fieldType: typeMap[fn] || '',
            fieldDesc: descMap[fn] || ''
          })
          exist[key] = true
        }
      })
      this.$message.success('已加入 ' + this.metaSelectedFields.length + ' 个字段')
    },
    addEmptyFieldRow() {
      var newRow = {
        __uid: 'uid-' + Date.now() + '-' + this.nextFieldUid,
        tableName: this.metaSelectTableName || '',
        fieldName: '',
        fieldType: '',
        fieldDesc: ''
      }
      // 使用整数组替换以确保 Vue2 响应式触发（避免某些场景 push 失效）
      var newList = this.fieldEditorList ? this.fieldEditorList.slice() : []
      newList.push(newRow)
      this.fieldEditorList = newList
      this.nextFieldUid++
    },
    removeFieldRow(index) {
      if (index == null || index < 0) return
      var newList = this.fieldEditorList ? this.fieldEditorList.slice() : []
      newList.splice(index, 1)
      this.fieldEditorList = newList
    },
    handleFieldSubmit() {
      try {
        if (!this.fieldCaliber) {
          this.$message && this.$message.warning('状态异常，请重新打开配置窗口')
          return
        }
        this.fieldSubmitting = true
        var self = this
        setTimeout(function() {
          try {
            var cleaned = (self.fieldEditorList || []).filter(function(r) { return r && r.fieldName }).map(function(r) {
              return { tableName: r.tableName || '', fieldName: r.fieldName || '', fieldType: r.fieldType || '', fieldDesc: r.fieldDesc || '' }
            })
            var idx = -1
            if (self.caliberList) {
              idx = self.caliberList.findIndex(function(c) { return c && c.id === self.fieldCaliber.id })
              if (idx >= 0) {
                self.caliberList[idx].relatedFields = cleaned
              }
            }
            if (self.selectedIndicatorCode) {
              if (!self.caliberData) self.caliberData = {}
              self.caliberData[self.selectedIndicatorCode] = (self.caliberList || []).map(function(c) {
                return Object.assign({}, c, { relatedFields: (c.relatedFields || []).map(function(f) { return Object.assign({}, f) }) })
              })
            }
            self.handleCloseFieldModal()
            self.$message && self.$message.success('口径关联元数据已更新')
          } catch (innerErr) {
            console.error('[IndicatorCaliber] 保存元数据异常:', innerErr)
            self.fieldSubmitting = false
            self.$message && self.$message.error('保存元数据失败：' + (innerErr && innerErr.message ? innerErr.message : '未知错误'))
          }
        }, 200)
      } catch (e) {
        console.error('[IndicatorCaliber] handleFieldSubmit 异常:', e)
        this.fieldSubmitting = false
        this.$message && this.$message.error('操作异常：' + (e && e.message ? e.message : '未知错误'))
      }
    }
  }
}
</script>

<style scoped>
.selector-bar {
  display: flex;
  align-items: center;
}
.selector-bar .label {
  font-weight: 600;
  margin-right: 8px;
}
.native-date-input {
  width: 100%;
  height: 32px;
  padding: 4px 11px;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  font-size: 14px;
  color: rgba(0, 0, 0, 0.65);
  outline: none;
  transition: border-color 0.3s;
}
.native-date-input:hover {
  border-color: #40a9ff;
}
.native-date-input:focus {
  border-color: #40a9ff;
  box-shadow: 0 0 0 2px rgba(24, 144, 255, 0.2);
}
</style>

<!-- 弹窗通过 portal 渲染到 body，必须用非 scoped 样式 -->
<style>
.indicator-field-meta-modal .ant-modal-body {
  padding: 16px 20px !important;
}
.indicator-field-meta-modal h4 {
  color: #262626;
  font-weight: 600;
  letter-spacing: 0.2px;
}
.indicator-field-meta-modal .ant-checkbox-group {
  width: 100%;
}
.indicator-field-meta-modal .ant-checkbox-wrapper {
  padding: 2px 4px;
  border-radius: 3px;
  transition: background 0.15s ease;
}
.indicator-field-meta-modal .ant-checkbox-wrapper:hover {
  background: #e6f7ff;
}
.meta-editor-table .ant-table-body {
  overflow-x: auto !important;
}
.meta-editor-table .ant-table-small > .ant-table-content > .ant-table-body {
  margin: 0;
}
.indicator-field-meta-modal .ant-modal-footer {
  padding: 12px 20px;
  border-top: 1px solid #f0f0f0;
}
@media (max-width: 992px) {
  .indicator-field-meta-modal .ant-modal {
    width: 92% !important;
    max-width: 960px;
    top: 24px !important;
  }
}
@media (max-width: 768px) {
  .indicator-field-meta-modal .ant-modal {
    width: 96% !important;
    top: 12px !important;
    padding-bottom: 12px;
  }
}
</style>
