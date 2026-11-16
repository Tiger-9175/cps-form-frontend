<template>
<div class="api-key-manage">
  <h2>我的 API Key</h2>
  <p class="subtitle">管理已申请的 Key，查看使用说明书</p>

  <a-spin :spinning="loading">
  <a-table
    v-if="keys.length > 0"
    :columns="columns"
    :data-source="pagedKeys"
    :pagination="pagination"
    row-key="id"
    size="middle"
    @change="handleTableChange"
    >
    <span slot="apiInfo" slot-scope="text, record">
      <div>
        <div class="api-name">{{ record.apiName || '-' }}</div>
        <code class="api-path">/api/data/v1/{{ record.apiPath }}</code>
      </div>
    </span>

    <span slot="keyValue" slot-scope="text, record">
      <a-space>
        <a-tag v-if="record.status === 'ACTIVE'" color="green">{{ record.maskedKey }}</a-tag>
      <span v-else class="masked-key">{{ record.maskedKey }}</span>
    </a-space>
  </span>

  <span slot="status" slot-scope="text, record">
    <a-badge
      :status="statusColor(record.status)"
      :text="statusText(record.status)"
      />
    </span>

    <span slot="callCount" slot-scope="text, record">
      {{ record.callCount || 0 }} 次 / {{ record.rateLimit || 100 }}次/分钟
    </span>

    <span slot="actions" slot-scope="text, record">
      <a-space>
        <a-button type="link" size="small" @click="viewDoc(record)">使用说明书</a-button>
        <a-popconfirm
          v-if="record.status === 'ACTIVE'"
          title="暂定后此 Key 将无法调用，确定暂定？"
          @confirm="handleSuspend(record.id)"
          >
          <a-button type="link" size="small" danger>暂定</a-button>
        </a-popconfirm>
        <a-popconfirm
          title="吊销后不可恢复，确定吊销？"
          @confirm="handleRevoke(record.id)"
          >
          <a-button type="link" size="small" danger>吊销</a-button>
        </a-popconfirm>
      </a-space>
    </span>
  </a-table>

  <a-empty v-else-if="!loading" description="尚未申请任何 API Key">
    <a-button type="primary" @click="$emit('navigate', { path: 'api-management' })">去 API 管理浏览</a-button>
  </a-empty>
</a-spin>

<!-- 使用说明书抽屉 -->
<a-drawer
  :visible="docVisible"
  title="API 使用说明书"
  width="800"
  @close="docVisible = false"
  >
  <ApiDocView v-if="docVisible" :apiId="currentDocApiId" :apiKey="currentDocApiKey" />
  </a-drawer>
</div>
</template>

<script>
import { message } from 'ant-design-vue'
import apiMarketService from '../data/apiMarketService'
import ApiDocView from './ApiDocView.vue'

export default {
  name: 'ApiKeyManageView',
  components: { ApiDocView },
  data() {
    return {
      loading: false,
      keys: [],
      docVisible: false,
      currentDocApiId: null,
      currentDocApiKey: null,
      // 分页参数（项目约束：所有统计报告必须分页）
      pageNum: 1,
      pageSize: 10,
      columns: [
        { title: 'API 名称', key: 'apiInfo', scopedSlots: { customRender: 'apiInfo' } },
        { title: 'Key 值', key: 'keyValue', scopedSlots: { customRender: 'keyValue' } },
        { title: '状态', key: 'status', scopedSlots: { customRender: 'status' }, width: 100 },
        { title: '调用用量', key: 'callCount', scopedSlots: { customRender: 'callCount' }, width: 180 },
        { title: '创建时间', dataIndex: 'createTime', width: 160 },
        { title: '操作', key: 'actions', scopedSlots: { customRender: 'actions' }, width: 260 }
      ]
    }
  },
  computed: {
    /**
     * 分页后的 Key 列表
     */
    pagedKeys() {
      var start = (this.pageNum - 1) * this.pageSize
      return this.keys.slice(start, start + this.pageSize)
    },
    /**
     * a-table 分页配置
     */
    pagination() {
      return {
        current: this.pageNum,
        pageSize: this.pageSize,
        total: this.keys.length,
        showSizeChanger: true,
        showQuickJumper: true,
        pageSizeOptions: ['10', '20', '50', '100'],
        showTotal: (total) => `共 ${total} 条`
      }
    }
  },
  mounted() {
    this.fetchKeys()
  },
  methods: {
    statusColor(s) {
      const map = { ACTIVE: 'success', SUSPENDED: 'warning', REVOKED: 'error' }
      return map[s] || 'default'
    },
    statusText(s) {
      const map = { ACTIVE: '正常', SUSPENDED: '已暂定', REVOKED: '已吊销' }
      return map[s] || s
    },
    maskKey(k) {
      return k || ''
    },
    /**
     * 表格分页变更
     */
    handleTableChange(pag) {
      this.pageNum = pag.current
      this.pageSize = pag.pageSize
    },
    async fetchKeys() {
      this.loading = true
      try {
        const applicantId = localStorage.getItem('currentUserId') || 'default'
        const res = await apiMarketService.getMyKeys(applicantId)
        this.keys = res.data || []
      } finally {
        this.loading = false
      }
    },
    async handleSuspend(id) {
      try {
        await apiMarketService.suspendKey(id)
        message.success('已暂定')
        this.fetchKeys()
      } catch (e) { console.error('暂定密钥失败:', e) }
    },
    async handleRevoke(id) {
      try {
        await apiMarketService.revokeKey(id)
        message.success('已吊销')
        this.fetchKeys()
      } catch (e) { console.error('吊销密钥失败:', e) }
    },
    viewDoc(record) {
      this.currentDocApiId = record.apiId
      this.currentDocApiKey = record.maskedKey
      this.docVisible = true
    }
  }
}
</script>

<style lang="less">
@import '../styles/variables.less';

.api-key-manage { padding: 24px; max-width: 1200px; margin: 0 auto; }
.subtitle { color: @text-color-muted; margin: 16px 0 0 0; }
.api-name { font-weight: 500; }
.api-path code { font-size: 12px; color: @text-color-muted; }
.masked-key { color: #ccc; font-family: monospace; }
</style>
