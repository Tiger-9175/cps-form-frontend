<template>
  <div class="dp-page">
    <div class="dp-page-head">
      <div>
        <h2>数据血缘与审计</h2>
        <p>追溯 item → task → release → eval / kb / training 的链路，并查看关键操作审计。</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="reload" @click="reload">刷新</a-button>
      </div>
    </div>

    <a-card :bordered="false" class="dp-card">
      <a-tabs v-model="tab" @change="reload">
        <a-tab-pane key="lineage" tab="数据血缘">
          <div class="dp-filters">
            <a-input v-model="filters.srcType" placeholder="源类型，如 TASK" allow-clear style="width: 160px" />
            <a-input v-model="filters.srcId" placeholder="源 ID" allow-clear style="width: 120px" />
            <a-input v-model="filters.dstType" placeholder="目标类型，如 RELEASE" allow-clear style="width: 180px" />
            <a-input v-model="filters.dstId" placeholder="目标 ID" allow-clear style="width: 120px" />
            <a-button type="primary" @click="reload">查询</a-button>
            <a-button @click="resetFilters">重置</a-button>
          </div>

          <a-table
            :columns="lineageColumns"
            :data-source="rows"
            :loading="loading"
            :pagination="pagination"
            row-key="id"
            size="middle"
            @change="onTableChange"
          >
            <template slot="edge" slot-scope="text, record">
              <span class="dp-mono">{{ record.srcType }}:{{ record.srcId }}</span>
              <a-icon type="arrow-right" class="dp-arrow" />
              <span class="dp-mono">{{ record.dstType }}:{{ record.dstId }}</span>
            </template>
            <template slot="relation" slot-scope="text">
              <a-tag color="cyan">{{ text }}</a-tag>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="audit" tab="审计日志">
          <div class="dp-filters">
            <a-input v-model="auditFilters.module" placeholder="模块，如 RELEASE / FEEDBACK" allow-clear style="width: 220px" />
            <a-input v-model="auditFilters.action" placeholder="动作，如 PUBLISH" allow-clear style="width: 160px" />
            <a-button type="primary" @click="reload">查询</a-button>
            <a-button @click="resetAuditFilters">重置</a-button>
          </div>

          <a-table
            :columns="auditColumns"
            :data-source="rows"
            :loading="loading"
            :pagination="pagination"
            row-key="id"
            size="middle"
            @change="onTableChange"
          >
            <template slot="action" slot-scope="text">
              <a-tag color="blue">{{ text }}</a-tag>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>
  </div>
</template>

<script>
import dpService from '../data/dpService'

export default {
  name: 'DpLineageView',
  data() {
    return {
      tab: 'lineage',
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      loading: false,
      filters: { srcType: '', srcId: '', dstType: '', dstId: '' },
      auditFilters: { module: '', action: '' },
      lineageColumns: [
        { title: '链路', scopedSlots: { customRender: 'edge' } },
        { title: '关系', dataIndex: 'relation', width: 120, scopedSlots: { customRender: 'relation' } },
        { title: '时间', dataIndex: 'createTime', width: 170 }
      ],
      auditColumns: [
        { title: '模块', dataIndex: 'module', width: 110 },
        { title: '动作', dataIndex: 'action', width: 140, scopedSlots: { customRender: 'action' } },
        { title: '对象', dataIndex: 'bizType', width: 160 },
        { title: '对象 ID', dataIndex: 'bizId', width: 100 },
        { title: '详情', dataIndex: 'detail' },
        { title: '操作人', dataIndex: 'userName', width: 100 },
        { title: '时间', dataIndex: 'createTime', width: 170 }
      ]
    }
  },
  computed: {
    pagination() {
      return {
        current: this.pageNum,
        pageSize: this.pageSize,
        total: this.total,
        showSizeChanger: true,
        showTotal: total => `共 ${total} 条`
      }
    }
  },
  mounted() {
    this.load()
  },
  methods: {
    load() {
      this.loading = true
      const params = { pageNum: this.pageNum, pageSize: this.pageSize }
      let request
      if (this.tab === 'lineage') {
        params.srcType = this.filters.srcType || undefined
        params.srcId = this.filters.srcId || undefined
        params.dstType = this.filters.dstType || undefined
        params.dstId = this.filters.dstId || undefined
        request = dpService.lineagePage(params)
      } else {
        params.module = this.auditFilters.module || undefined
        params.action = this.auditFilters.action || undefined
        request = dpService.auditPage(params)
      }
      request
        .then(res => {
          const data = res.data || {}
          this.rows = data.items || []
          this.total = data.total || 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    reload() {
      this.pageNum = 1
      this.load()
    },
    resetFilters() {
      this.filters = { srcType: '', srcId: '', dstType: '', dstId: '' }
      this.reload()
    },
    resetAuditFilters() {
      this.auditFilters = { module: '', action: '' }
      this.reload()
    },
    onTableChange(pagination) {
      this.pageNum = pagination.current
      this.pageSize = pagination.pageSize
      this.load()
    }
  }
}
</script>

<style scoped>
.dp-page {
  padding: 2px;
}
.dp-page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 16px;
}
.dp-page-head h2 {
  margin: 0;
  font-size: 22px;
  font-weight: 600;
  color: #17212b;
}
.dp-page-head p {
  margin: 6px 0 0;
  color: #5c6875;
  font-size: 13px;
}
.dp-page-actions {
  display: flex;
  gap: 8px;
}
.dp-card {
  background: #ffffff;
  border: 1px solid #dce3e9;
  border-radius: 12px;
}
.dp-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
}
.dp-mono {
  font-family: "JetBrains Mono", Consolas, monospace;
  font-size: 12px;
}
.dp-arrow {
  margin: 0 8px;
  color: #5c6875;
}
</style>
