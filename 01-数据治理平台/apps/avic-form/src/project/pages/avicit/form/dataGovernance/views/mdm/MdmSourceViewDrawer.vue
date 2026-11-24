<!--
  MDM 数据接入抽屉（源视图配置）
  @since 2026-08-06
-->
<template>
  <a-drawer
    title="数据接入 — 源视图配置"
    placement="right"
    :visible="visible"
    @close="$emit('close')"
    width="900"
  >
    <template v-if="domain">
      <a-alert type="info" showIcon style="margin-bottom: 16px">
        <template slot="message">
          为「{{ domain.domainName || domain.DOMAIN_NAME }}」配置源视图
        </template>
        <template slot="description">
          管理员编写采集 SQL 从业务模块抽取主数据要素，配置字段映射后执行抽取入库。
        </template>
      </a-alert>

      <!-- 同步状态 -->
      <a-card
        v-if="sourceView && sourceView.lastSyncStatus"
        size="small"
        style="margin-bottom: 16px"
        :bodyStyle="{ padding: '12px' }"
      >
        <a-row :gutter="16">
          <a-col :span="6">
            <a-statistic title="最近同步" :value="sourceView.lastSyncTime || '-'" :valueStyle="{ fontSize: '14px' }" />
          </a-col>
          <a-col :span="6">
            <a-statistic title="总行数" :value="sourceView.lastSyncRowCount || 0" :valueStyle="{ fontSize: '14px' }" />
          </a-col>
          <a-col :span="6">
            <a-statistic
              title="同步状态"
              :value="sourceView.lastSyncStatus === 'SUCCESS' ? '成功' : '失败'"
              :valueStyle="{ fontSize: '14px', color: sourceView.lastSyncStatus === 'SUCCESS' ? '#52c41a' : '#f5222d' }"
            />
          </a-col>
          <a-col :span="6" v-if="sourceView.lastSyncError">
            <div style="font-size: 12px; color: #999; margin-bottom: 4px">错误信息</div>
            <a-tooltip :title="sourceView.lastSyncError">
              <span style="font-size: 13px; color: #f5222d">{{ sourceView.lastSyncError.substring(0, 30) }}...</span>
            </a-tooltip>
          </a-col>
        </a-row>
        <a-row :gutter="16" style="margin-top: 8px" v-if="syncLogs && syncLogs.length > 0">
          <a-col :span="6">
            <a-statistic title="新增" :value="syncLogs[0].insertedRows || 0" :valueStyle="{ fontSize: '14px', color: '#1890ff' }" />
          </a-col>
          <a-col :span="6">
            <a-statistic title="更新" :value="syncLogs[0].updatedRows || 0" :valueStyle="{ fontSize: '14px', color: '#faad14' }" />
          </a-col>
          <a-col :span="6">
            <a-statistic title="跳过" :value="syncLogs[0].skippedRows || 0" :valueStyle="{ fontSize: '14px', color: '#8c8c8c' }" />
          </a-col>
          <a-col :span="6">
            <a-statistic title="失败" :value="syncLogs[0].failedRows || 0" :valueStyle="{ fontSize: '14px', color: '#f5222d' }" />
          </a-col>
        </a-row>
      </a-card>

      <a-divider orientation="left">采集 SQL 配置</a-divider>

      <a-form-model :label-col="{ span: 3 }" :wrapper-col="{ span: 20 }">
        <a-form-model-item label="视图名称">
          <a-input v-model="localForm.viewName" placeholder="如：客户主数据采集视图" />
        </a-form-model-item>
        <a-form-model-item label="采集 SQL">
          <a-textarea
            v-model="localForm.sourceSql"
            :rows="8"
            placeholder="SELECT c.CUST_CODE AS cust_code, c.CUST_NAME AS cust_name, ... FROM T_CRM_CUSTOMER c WHERE c.STATUS = 'ACTIVE'"
            style="font-family: monospace; font-size: 13px"
          />
        </a-form-model-item>
        <a-form-model-item label="主键字段">
          <a-input v-model="localForm.keyField" placeholder="用于识别记录的字段名，如 cust_name" style="width: 240px" />
        </a-form-model-item>
        <a-form-model-item label="说明">
          <a-textarea v-model="localForm.description" :rows="2" placeholder="采集 SQL 用途说明" />
        </a-form-model-item>
        <a-form-model-item :wrapper-col="{ offset: 3, span: 20 }">
          <a-space>
            <a-button type="primary" icon="save" :loading="saving" @click="$emit('save-source-view', localForm)">保存视图</a-button>
            <a-button icon="eye" :loading="previewLoading" @click="$emit('preview-sql')">预览 SQL</a-button>
          </a-space>
        </a-form-model-item>
      </a-form-model>

      <!-- SQL 预览结果 -->
      <template v-if="sqlPreviewResult">
        <a-divider orientation="left">
          SQL 预览结果
          <a-tag color="blue">{{ sqlPreviewResult.rowCount }} 行</a-tag>
          <a-tag>{{ sqlPreviewResult.costMs }} ms</a-tag>
        </a-divider>
        <a-table
          :columns="previewColumns"
          :data-source="sqlPreviewResult.rows"
          :pagination="false"
          size="small"
          :scroll="{ x: 'max-content' }"
          style="margin-bottom: 16px"
        />
      </template>

      <a-divider orientation="left">字段映射</a-divider>
      <div style="margin-bottom: 12px">
        <a-space>
          <a-button type="primary" size="small" icon="plus" @click="$emit('add-field-mapping')">新增映射</a-button>
          <a-button size="small" icon="save" :loading="mappingSaving" @click="$emit('save-field-mappings')">保存映射</a-button>
          <a-button
            type="primary"
            size="small"
            icon="cloud-download"
            :loading="executing"
            @click="$emit('execute-load')"
            style="background: #52c41a; border-color: #52c41a"
          >执行抽取</a-button>
        </a-space>
      </div>
      <a-table
        :columns="fieldMappingColumns"
        :data-source="fieldMappings"
        row-key="sourceField"
        :pagination="false"
        size="small"
        style="margin-bottom: 16px"
      >
        <template slot="sourceFieldSlot" slot-scope="text, record">
          <a-input v-model="record.sourceField" placeholder="视图字段" size="small" />
        </template>
        <template slot="attrCodeSlot" slot-scope="text, record">
          <a-select v-model="record.attrCode" placeholder="选择域属性" size="small" style="width: 100%" allowClear>
            <a-select-option v-for="attr in attributes" :key="attr.attrCode" :value="attr.attrCode">
              {{ attr.attrName }} ({{ attr.attrCode }})
            </a-select-option>
          </a-select>
        </template>
        <template slot="isKeyFieldSlot" slot-scope="text, record">
          <a-checkbox v-model="record.isKeyField" :true-value="1" :false-value="0" />
        </template>
        <template slot="transformExprSlot" slot-scope="text, record">
          <a-select v-model="record.transformExpr" placeholder="无" size="small" style="width: 100%" allowClear>
            <a-select-option value="">无</a-select-option>
            <a-select-option value="TRIM">TRIM</a-select-option>
            <a-select-option value="UPPER">UPPER</a-select-option>
            <a-select-option value="LOWER">LOWER</a-select-option>
          </a-select>
        </template>
        <template slot="mappingAction" slot-scope="text, record, index">
          <a-button type="link" size="small" style="color: #f5222d" @click="$emit('remove-field-mapping', index)">
            <a-icon type="delete" />
          </a-button>
        </template>
      </a-table>

      <a-divider orientation="left">同步日志</a-divider>
      <a-table
        :columns="syncLogColumns"
        :data-source="syncLogs"
        row-key="id"
        :pagination="{ pageSize: 5 }"
        size="small"
      >
        <template slot="syncStatusSlot" slot-scope="text">
          <a-tag :color="text === 'SUCCESS' ? 'green' : 'red'">
            {{ text === 'SUCCESS' ? '成功' : '失败' }}
          </a-tag>
        </template>
      </a-table>
    </template>
  </a-drawer>
</template>

<script>
export default {
  name: 'MdmSourceViewDrawer',
  props: {
    visible: { type: Boolean, default: false },
    domain: { type: Object, default: null },
    attributes: { type: Array, default: () => [] },
    sourceView: { type: Object, default: null },
    fieldMappings: { type: Array, default: () => [] },
    syncLogs: { type: Array, default: () => [] },
    sourceViewForm: { type: Object, default: () => ({ viewName: '', sourceSql: '', description: '', keyField: '' }) },
    sqlPreviewResult: { type: Object, default: null },
    saving: { type: Boolean, default: false },
    previewLoading: { type: Boolean, default: false },
    mappingSaving: { type: Boolean, default: false },
    executing: { type: Boolean, default: false }
  },
  data() {
    return {
      localForm: { viewName: '', sourceSql: '', description: '', keyField: '' },
      fieldMappingColumns: [
        { title: '视图字段', dataIndex: 'sourceField', key: 'sourceField', width: 140, scopedSlots: { customRender: 'sourceFieldSlot' } },
        { title: '→', key: 'arrow', width: 40, customRender: () => '→' },
        { title: '域属性', dataIndex: 'attrCode', key: 'attrCode', width: 140, scopedSlots: { customRender: 'attrCodeSlot' } },
        { title: '主键', dataIndex: 'isKeyField', key: 'isKeyField', width: 60, scopedSlots: { customRender: 'isKeyFieldSlot' } },
        { title: '转换', dataIndex: 'transformExpr', key: 'transformExpr', width: 100, scopedSlots: { customRender: 'transformExprSlot' } },
        { title: '操作', key: 'action', width: 60, scopedSlots: { customRender: 'mappingAction' } }
      ],
      syncLogColumns: [
        { title: '开始时间', dataIndex: 'startTime', key: 'startTime', width: 160 },
        { title: '类型', dataIndex: 'syncType', key: 'syncType', width: 80 },
        { title: '总行数', dataIndex: 'totalRows', key: 'totalRows', width: 70 },
        { title: '新增', dataIndex: 'insertedRows', key: 'insertedRows', width: 60, customRender: (t) => t || 0 },
        { title: '更新', dataIndex: 'updatedRows', key: 'updatedRows', width: 60, customRender: (t) => t || 0 },
        { title: '跳过', dataIndex: 'skippedRows', key: 'skippedRows', width: 60, customRender: (t) => t || 0 },
        { title: '失败', dataIndex: 'failedRows', key: 'failedRows', width: 60, customRender: (t) => t || 0 },
        { title: '状态', dataIndex: 'status', key: 'status', width: 80, scopedSlots: { customRender: 'syncStatusSlot' } },
        { title: '操作人', dataIndex: 'operator', key: 'operator', width: 80 }
      ]
    }
  },
  computed: {
    previewColumns() {
      if (!this.sqlPreviewResult || !this.sqlPreviewResult.columns) return []
      return this.sqlPreviewResult.columns.map(c => ({ title: c, dataIndex: c, key: c, ellipsis: true, width: 150 }))
    }
  },
  watch: {
    'sourceViewForm.viewName'(val) { this.localForm.viewName = val },
    'sourceViewForm.sourceSql'(val) { this.localForm.sourceSql = val },
    'sourceViewForm.description'(val) { this.localForm.description = val },
    'sourceViewForm.keyField'(val) { this.localForm.keyField = val }
  }
}
</script>

<style lang="less" scoped>
@import '../mdm-table.less';
</style>
