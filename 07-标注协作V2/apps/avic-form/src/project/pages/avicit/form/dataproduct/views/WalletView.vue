<template>
  <div class="dp-page">
    <div class="dp-page-head">
      <div>
        <h2>我的积分</h2>
        <p>验收通过自动记积分；运营可按周期生成结算单并标记发放。</p>
      </div>
      <div class="dp-page-actions">
        <a-button icon="reload" @click="reload">刷新</a-button>
      </div>
    </div>

    <div class="dp-account-cards">
      <div class="dp-account-card">
        <b>{{ account.balance || 0 }}</b>
        <span>当前余额</span>
      </div>
      <div class="dp-account-card">
        <b>{{ account.totalEarned || 0 }}</b>
        <span>累计获得</span>
      </div>
      <div class="dp-account-card">
        <b>{{ account.totalPaid || 0 }}</b>
        <span>累计发放</span>
      </div>
    </div>

    <a-card :bordered="false" class="dp-card">
      <a-tabs v-model="tab" @change="onTabChange">
        <a-tab-pane key="logs" tab="积分流水">
          <a-table
            :columns="logColumns"
            :data-source="logs"
            :loading="loading"
            :pagination="logPagination"
            row-key="id"
            size="middle"
            @change="onLogTableChange"
          >
            <template slot="type" slot-scope="text">
              <a-tag :color="text === 'EARN' ? 'green' : text === 'DEDUCT' ? 'red' : 'blue'">{{ text }}</a-tag>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="settlements" tab="结算单">
          <div class="dp-filters">
            <a-select v-model="settleStatus" placeholder="状态" allow-clear style="width: 140px" @change="loadSettlements">
              <a-select-option value="PENDING">待发放</a-select-option>
              <a-select-option value="PAID">已发放</a-select-option>
            </a-select>
            <a-button type="primary" @click="loadSettlements">查询</a-button>
            <a-button icon="plus" @click="settleVisible = true">生成结算批次</a-button>
          </div>
          <a-table
            :columns="settlementColumns"
            :data-source="settlements"
            :loading="settleLoading"
            :pagination="settlePagination"
            row-key="id"
            size="middle"
            @change="onSettleTableChange"
          >
            <template slot="status" slot-scope="text">
              <span class="dp-status" :class="text === 'PAID' ? 'is-success' : 'is-warning'">{{ text === 'PAID' ? '已发放' : '待发放' }}</span>
            </template>
            <template slot="actions" slot-scope="text, record">
              <a @click="openItems(record)">明细</a>
              <a-divider type="vertical" />
              <a-popconfirm
                v-if="record.status === 'PENDING'"
                title="确认已线下发放该结算单？"
                @confirm="pay(record)"
              >
                <a>标记发放</a>
              </a-popconfirm>
              <span v-else class="dp-muted">已发放</span>
            </template>
          </a-table>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <a-modal v-model="settleVisible" title="生成结算批次" wrap-class-name="dp-ui" :confirm-loading="settling" ok-text="生成" @ok="createSettlement">
      <a-form layout="vertical">
        <a-form-item label="周期开始（可选）">
          <a-input v-model="settleForm.periodStart" placeholder="2026-12-01" />
        </a-form-item>
        <a-form-item label="周期结束（可选）">
          <a-input v-model="settleForm.periodEnd" placeholder="2026-12-31" />
        </a-form-item>
        <p class="dp-hint">按人汇总所有“已验收且未结算”的工作项，生成待发放结算单。</p>
      </a-form>
    </a-modal>

    <a-modal v-model="itemsVisible" title="结算明细" wrap-class-name="dp-ui" :footer="null" width="720px">
      <a-table :columns="itemColumns" :data-source="settleItems" row-key="id" size="small" :pagination="false" />
    </a-modal>
  </div>
</template>

<script>
import dpService from '../data/dpService'

export default {
  name: 'DpWalletView',
  data() {
    return {
      tab: 'logs',
      account: {},
      logs: [],
      logTotal: 0,
      logPageNum: 1,
      logPageSize: 10,
      loading: false,
      logColumns: [
        { title: '类型', dataIndex: 'changeType', width: 100, scopedSlots: { customRender: 'type' } },
        { title: '变动', dataIndex: 'amount', width: 100 },
        { title: '余额', dataIndex: 'balanceAfter', width: 100 },
        { title: '业务', dataIndex: 'bizType', width: 120 },
        { title: '说明', dataIndex: 'remark' },
        { title: '时间', dataIndex: 'createTime', width: 170 }
      ],
      settleStatus: undefined,
      settlements: [],
      settleTotal: 0,
      settlePageNum: 1,
      settlePageSize: 10,
      settleLoading: false,
      settlementColumns: [
        { title: '结算单号', dataIndex: 'settleCode', width: 200 },
        { title: '用户', dataIndex: 'userId', width: 120 },
        { title: '条数', dataIndex: 'itemCount', width: 80 },
        { title: '金额', dataIndex: 'amount', width: 100 },
        { title: '积分', dataIndex: 'pointAmount', width: 100 },
        { title: '状态', dataIndex: 'status', width: 100, scopedSlots: { customRender: 'status' } },
        { title: '操作', width: 150, scopedSlots: { customRender: 'actions' } }
      ],
      settleVisible: false,
      settling: false,
      settleForm: { periodStart: '', periodEnd: '' },
      itemsVisible: false,
      settleItems: [],
      itemColumns: [
        { title: '任务', dataIndex: 'taskName' },
        { title: '工作项', dataIndex: 'workItemId', width: 100 },
        { title: '金额', dataIndex: 'amount', width: 100 },
        { title: '积分', dataIndex: 'pointAmount', width: 100 }
      ]
    }
  },
  computed: {
    logPagination() {
      return {
        current: this.logPageNum,
        pageSize: this.logPageSize,
        total: this.logTotal,
        showSizeChanger: true,
        showTotal: total => `共 ${total} 条流水`
      }
    },
    settlePagination() {
      return {
        current: this.settlePageNum,
        pageSize: this.settlePageSize,
        total: this.settleTotal,
        showSizeChanger: true,
        showTotal: total => `共 ${total} 张结算单`
      }
    }
  },
  mounted() {
    this.reload()
  },
  methods: {
    reload() {
      this.loadAccount()
      this.loadLogs()
      this.loadSettlements()
    },
    onTabChange(key) {
      if (key === 'settlements') this.loadSettlements()
    },
    loadAccount() {
      dpService.myPointAccount().then(res => {
        this.account = res.data || {}
      })
    },
    loadLogs() {
      this.loading = true
      dpService
        .myPointLogs({ pageNum: this.logPageNum, pageSize: this.logPageSize })
        .then(res => {
          const data = res.data || {}
          this.logs = data.items || []
          this.logTotal = data.total || 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    onLogTableChange(pagination) {
      this.logPageNum = pagination.current
      this.logPageSize = pagination.pageSize
      this.loadLogs()
    },
    loadSettlements() {
      this.settleLoading = true
      dpService
        .settlementPage({
          status: this.settleStatus || undefined,
          pageNum: this.settlePageNum,
          pageSize: this.settlePageSize
        })
        .then(res => {
          const data = res.data || {}
          this.settlements = data.items || []
          this.settleTotal = data.total || 0
        })
        .finally(() => {
          this.settleLoading = false
        })
    },
    onSettleTableChange(pagination) {
      this.settlePageNum = pagination.current
      this.settlePageSize = pagination.pageSize
      this.loadSettlements()
    },
    createSettlement() {
      this.settling = true
      dpService
        .settlementCreate(this.settleForm)
        .then(res => {
          this.settleVisible = false
          this.$message.success('已生成 ' + ((res.data && res.data.created) || 0) + ' 张结算单')
          this.loadSettlements()
        })
        .finally(() => {
          this.settling = false
        })
    },
    pay(record) {
      dpService.settlementPay(record.id).then(() => {
        this.$message.success('已标记发放')
        this.loadSettlements()
      })
    },
    openItems(record) {
      dpService.settlementItems(record.id).then(res => {
        this.settleItems = res.data || []
        this.itemsVisible = true
      })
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
.dp-account-cards {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}
.dp-account-card {
  flex: 1;
  padding: 16px;
  background: #ffffff;
  border: 1px solid #dce3e9;
  border-radius: 12px;
}
.dp-account-card b {
  display: block;
  font-size: 26px;
  color: #0b6b5d;
}
.dp-account-card span {
  font-size: 12px;
  color: #5c6875;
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
.dp-hint {
  margin: 0;
  font-size: 12px;
  color: #5c6875;
}
.dp-muted {
  color: #5c6875;
}
</style>
