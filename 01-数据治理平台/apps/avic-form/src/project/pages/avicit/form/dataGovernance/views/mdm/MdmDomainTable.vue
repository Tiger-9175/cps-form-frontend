<!--
  MDM 主数据域列表表格
  @since 2026-08-06
-->
<template>
  <a-card title="主数据域列表" size="small" class="domain-card" :loading="loading">
    <a-table
      :columns="domainColumns"
      :data-source="domains"
      row-key="id"
      :pagination="false"
      size="small"
    >
      <template slot="status" slot-scope="text">
        <a-tag :color="text === 'ENABLED' ? 'green' : ''">
          {{ text === 'ENABLED' ? '启用' : '停用' }}
        </a-tag>
      </template>
      <template slot="securityGradeSlot" slot-scope="text, record">
        <a-tag v-if="record.securityGradeCode" :color="securityGradeColor(record.securityGradeCode)">
          {{ text || record.securityGradeCode }}
        </a-tag>
        <span v-else style="color: #ccc">-</span>
      </template>
      <template slot="recordCount" slot-scope="text, record">
        {{ getRecordCount(record.id) }}
      </template>
      <template slot="action" slot-scope="text, record">
        <a-button type="link" size="small" @click="$emit('detail', record)">详情</a-button>
        <a-button type="link" size="small" @click="$emit('manage', record)">记录管理</a-button>
        <a-button type="link" size="small" @click="$emit('source-view', record)">数据接入</a-button>
        <a-button type="link" size="small" @click="$emit('match-rule', record)">匹配规则</a-button>
        <a-button type="link" size="small" @click="$emit('distribution', record)">分发配置</a-button>
        <a-button type="link" size="small" @click="$emit('edit', record)">编辑</a-button>
        <a-popconfirm title="确定要删除此域吗？" @confirm="$emit('delete', record)">
          <a-button type="link" size="small" style="color: #f5222d">删除</a-button>
        </a-popconfirm>
      </template>
    </a-table>
  </a-card>
</template>

<script>
const GRADE_COLOR_MAP = { CORE: 'red', INTERNAL: 'orange', GENERAL: 'blue', PUBLIC: 'green' }

export default {
  name: 'MdmDomainTable',
  props: {
    domains: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    recordCountMap: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      domainColumns: [
        { title: '域编码', dataIndex: 'domainCode', key: 'domainCode', width: 120, customRender: (text, record) => text || record.DOMAIN_CODE },
        { title: '域名称', dataIndex: 'domainName', key: 'domainName', width: 140, customRender: (text, record) => text || record.DOMAIN_NAME },
        { title: '数据架构', dataIndex: 'businessDomainName', key: 'businessDomainName', width: 110, customRender: (text, record) => text || record.businessDomainCode || '-' },
        { title: '安全分级', dataIndex: 'securityGradeName', key: 'securityGradeName', width: 90, scopedSlots: { customRender: 'securityGradeSlot' } },
        { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true, customRender: (text, record) => text || record.DESCRIPTION || '-' },
        { title: '记录数', key: 'recordCount', width: 70, scopedSlots: { customRender: 'recordCount' } },
        { title: '状态', dataIndex: 'status', key: 'status', width: 70, scopedSlots: { customRender: 'status' } },
        { title: '操作', key: 'action', width: 420, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  methods: {
    securityGradeColor(code) {
      return GRADE_COLOR_MAP[code] || ''
    },
    getRecordCount(domainId) {
      return this.recordCountMap[domainId] || 0
    }
  }
}
</script>

<style lang="less" scoped>
@import '../mdm-table.less';

.domain-card {
  margin-bottom: 16px;
}
</style>
