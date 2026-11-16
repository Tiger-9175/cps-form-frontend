<!--
  水印配置表格组件
  功能：展示水印配置列表，支持编辑、删除操作
-->
<template>
  <a-card :bordered="false" size="small">
    <a-table
      :columns="configColumns"
      :data-source="watermarkList"
      :loading="loading"
      :pagination="pagination"
      row-key="id"
      size="middle"
      @change="$emit('table-change', $event)"
    >
      <span slot="wmName" slot-scope="text, record">{{ record.watermarkName || record.tableName + '_wm' }}</span>
      <span slot="wmType" slot-scope="text, record">
        <a-tag :color="record.watermarkType === 'TEXT' ? 'blue' : 'green'">{{ getWatermarkTypeLabel(record.watermarkType) }}</a-tag>
      </span>
      <span slot="wmStatus" slot-scope="text, record">
        <a-badge :status="record.status === 'ACTIVE' ? 'success' : 'default'" :text="record.status === 'ACTIVE' ? '启用' : '停用'" />
      </span>
      <span slot="wmExpire" slot-scope="text, record">
        <a-tag :color="getExpireColor(record.expireDays)">{{ record.expireDays ? record.expireDays + '天' : '永久' }}</a-tag>
      </span>
      <span slot="wmAction" slot-scope="text, record">
        <a-space>
          <a-button type="link" size="small" @click="$emit('edit', record)">编辑</a-button>
          <a-popconfirm
            title="确定删除该水印配置？"
            ok-text="确定"
            cancel-text="取消"
            @confirm="$emit('delete', record.id)"
          >
            <a-button type="link" size="small" style="color: #cf1322;">删除</a-button>
          </a-popconfirm>
        </a-space>
      </span>
    </a-table>
    <div v-if="watermarkList.length === 0 && !loading" class="empty-hint" style="padding: 32px 0;">
      <a-empty description="暂无数据水印配置" />
    </div>
  </a-card>
</template>

<script>
export default {
  name: 'WatermarkConfigTable',
  props: {
    watermarkList: { type: Array, default: () => [] },
    loading: { type: Boolean, default: false },
    pagination: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      configColumns: [
        { title: '水印名称', key: 'wmName', width: 160, scopedSlots: { customRender: 'wmName' } },
        { title: '数据表', dataIndex: 'tableName', key: 'tableName', width: 160 },
        { title: '字段', dataIndex: 'columnName', key: 'columnName', width: 120 },
        { title: '类型', key: 'wmType', width: 80, scopedSlots: { customRender: 'wmType' } },
        { title: '角色', dataIndex: 'roleCode', key: 'roleCode', width: 100 },
        { title: '有效期', key: 'wmExpire', width: 80, scopedSlots: { customRender: 'wmExpire' } },
        { title: '状态', key: 'wmStatus', width: 80, scopedSlots: { customRender: 'wmStatus' } },
        { title: '操作', key: 'wmAction', width: 140, scopedSlots: { customRender: 'wmAction' }, align: 'center' }
      ]
    }
  },
  methods: {
    getWatermarkTypeLabel(type) {
      const map = {
        TEXT: '文本',
        IMAGE: '图片',
        SCREEN: '截图',
        QRCODE: '二维码'
      }
      return map[type] || type
    },
    getExpireColor(days) {
      if (!days) return 'default'
      if (days <= 7) return 'red'
      if (days <= 30) return 'orange'
      return 'green'
    }
  }
}
</script>

<style lang="less" scoped>
.empty-hint {
  text-align: center;
  padding: 48px 0;
}
</style>
