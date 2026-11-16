<!--
  监控范围 — 「监控配置」栏目首个页签
  功能：维护纳入质量监控的库（schema）清单。
  该清单是各模块 owner 过滤条件的唯一取值来源：新增库只需在此登记一次，
  元数据工作台、质量检查、治理评分、血缘构建等模块同步生效。
-->
<template>
  <div class="monitor-scope">
    <!-- 范围概览 -->
    <a-row :gutter="16" class="scope-stats">
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">已纳管库</div>
          <div class="stat-value">{{ stats.enabled }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">待确认</div>
          <div class="stat-value warning">{{ stats.discovered }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">已排除</div>
          <div class="stat-value muted">{{ stats.disabled }}</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card :bordered="false" class="stat-card">
          <div class="stat-label">纳管对象数</div>
          <div class="stat-value">{{ stats.tableCnt }}</div>
        </a-card>
      </a-col>
    </a-row>

    <a-card :bordered="false">
      <!-- 工具栏 -->
      <div class="scope-toolbar">
        <a-radio-group v-model="statusFilter" button-style="solid" @change="loadScopes">
          <a-radio-button value="">全部</a-radio-button>
          <a-radio-button value="ENABLED">已纳管</a-radio-button>
          <a-radio-button value="DISCOVERED">待确认</a-radio-button>
          <a-radio-button value="DISABLED">已排除</a-radio-button>
        </a-radio-group>
        <a-space>
          <a-button icon="sync" :loading="loading" @click="loadScopes">刷新列表</a-button>
          <a-button type="primary" icon="search" :loading="discovering" @click="handleDiscover">
            发现新库
          </a-button>
        </a-space>
      </div>

      <a-alert
        class="scope-tip"
        type="info"
        show-icon
        message="纳管说明"
        description="新增库不会被自动纳入监控：点击“发现新库”登记为待确认后，需人工确认才会参与质量检查，避免系统库或临时库被误扫。"
      />

      <!-- 清单表格 -->
      <a-table
        :columns="columns"
        :data-source="scopes"
        :loading="loading"
        :pagination="pagination"
        :scroll="{ x: 1200 }"
        row-key="id"
        size="middle"
      >
        <template slot="scopeName" slot-scope="text, record">
          <span class="scope-name">{{ text }}</span>
          <a-tag v-if="record.scopeType === 'DATASOURCE'" color="blue" class="scope-type-tag">数据源</a-tag>
        </template>

        <template slot="status" slot-scope="text">
          <a-tag :color="statusColor(text)">{{ statusText(text) }}</a-tag>
        </template>

        <template slot="confirmedAt" slot-scope="text, record">
          <span>{{ text || '-' }}</span>
          <span v-if="record.confirmedBy" class="confirmed-by">（{{ record.confirmedBy }}）</span>
        </template>

        <template slot="action" slot-scope="text, record">
          <a-button v-if="record.status !== 'ENABLED'" type="link" size="small" @click="handleConfirm(record)">
            纳入监控
          </a-button>
          <a-button v-if="record.status === 'ENABLED'" type="link" size="small" @click="handleDisable(record)">
            排除
          </a-button>
          <a-button type="link" size="small" @click="handleRefresh(record)">刷新对象数</a-button>
        </template>
      </a-table>
    </a-card>
  </div>
</template>

<script>
import {
  listScopes,
  discoverCandidates,
  confirmScope,
  disableScope,
  refreshTableCount
} from '../data/monitorScopeService'

export default {
  name: 'MonitorScopeView',
  props: {
    pageParams: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      loading: false,
      discovering: false,
      statusFilter: '',
      scopes: [],
      // 表格分页：库数量通常个位数，但保留分页以便库增多后仍可读
      pagination: {
        pageSize: 10,
        showSizeChanger: true,
        pageSizeOptions: ['10', '20', '50'],
        showTotal: total => `共 ${total} 个库`
      },
      columns: [
        { title: '库（Schema）', dataIndex: 'scopeName', scopedSlots: { customRender: 'scopeName' } },
        { title: '对象数', dataIndex: 'tableCnt', width: 100 },
        { title: '状态', dataIndex: 'status', width: 110, scopedSlots: { customRender: 'status' } },
        { title: '确认信息', dataIndex: 'confirmedAt', width: 220, scopedSlots: { customRender: 'confirmedAt' } },
        { title: '备注', dataIndex: 'remark', ellipsis: true },
        { title: '操作', width: 220, scopedSlots: { customRender: 'action' } }
      ]
    }
  },
  computed: {
    stats() {
      const result = { enabled: 0, discovered: 0, disabled: 0, tableCnt: 0 }
      this.scopes.forEach(item => {
        if (item.status === 'ENABLED') {
          result.enabled += 1
          result.tableCnt += Number(item.tableCnt || 0)
        } else if (item.status === 'DISCOVERED') {
          result.discovered += 1
        } else if (item.status === 'DISABLED') {
          result.disabled += 1
        }
      })
      return result
    }
  },
  created() {
    this.loadScopes()
  },
  methods: {
    /** 加载受控清单 */
    loadScopes() {
      this.loading = true
      listScopes(this.statusFilter)
        .then(res => {
          this.scopes = (res && res.data) || []
        })
        .finally(() => {
          this.loading = false
        })
    },

    /** 发现候选库（仅登记为待确认） */
    handleDiscover() {
      this.discovering = true
      discoverCandidates()
        .then(res => {
          const count = (res && res.data && res.data.discoveredCount) || 0
          if (count > 0) {
            this.$message.success(`发现 ${count} 个新库，已登记为待确认`)
          } else {
            this.$message.info('未发现新库，当前范围已是最新')
          }
          this.loadScopes()
        })
        .finally(() => {
          this.discovering = false
        })
    },

    /** 确认纳入监控范围 */
    handleConfirm(record) {
      const self = this
      this.$confirm({
        title: '确认纳入监控范围',
        content: `确认将「${record.scopeName}」纳入质量监控？纳入后该库的对象将参与质量检查。`,
        onOk() {
          return confirmScope(record.id).then(() => {
            self.$message.success('已纳入监控范围')
            self.loadScopes()
          })
        }
      })
    },

    /** 排除监控范围 */
    handleDisable(record) {
      const self = this
      this.$confirm({
        title: '排除监控范围',
        content: `确认将「${record.scopeName}」移出质量监控？排除后该库不再参与质量检查。`,
        onOk() {
          return disableScope(record.id).then(() => {
            self.$message.success('已排除该库')
            self.loadScopes()
          })
        }
      })
    },

    /** 刷新对象数 */
    handleRefresh(record) {
      refreshTableCount(record.id).then(res => {
        const cnt = (res && res.data) || 0
        this.$message.success(`对象数已刷新：${cnt}`)
        this.loadScopes()
      })
    },

    /** 状态显示文案 */
    statusText(status) {
      const map = { ENABLED: '已纳管', DISCOVERED: '待确认', DISABLED: '已排除' }
      return map[status] || status
    },

    /** 状态标签颜色 */
    statusColor(status) {
      const map = { ENABLED: 'green', DISCOVERED: 'orange', DISABLED: 'default' }
      return map[status] || 'default'
    }
  }
}
</script>

<style scoped>
.scope-stats {
  margin-bottom: 16px;
}

.stat-card {
  text-align: center;
}

.stat-label {
  color: rgba(0, 0, 0, 0.45);
  font-size: 13px;
}

.stat-value {
  margin-top: 4px;
  font-size: 24px;
  font-weight: 500;
}

.stat-value.warning {
  color: #fa8c16;
}

.stat-value.muted {
  color: rgba(0, 0, 0, 0.45);
}

.scope-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.scope-tip {
  margin-bottom: 12px;
}

.scope-name {
  font-weight: 500;
}

.scope-type-tag {
  margin-left: 6px;
}

.confirmed-by {
  color: rgba(0, 0, 0, 0.45);
}
</style>
