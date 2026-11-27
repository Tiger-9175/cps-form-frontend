<template>
  <div class="an-page">
    <PageHead title="结算中心" subtitle="把「已验收且未结算」的任务包按人汇总，发放时扣减积分余额">
      <template #extra>
        <a-button type="primary" icon="account-book" @click="openGenerate">生成结算单</a-button>
      </template>
    </PageHead>

    <div class="an-kpi-grid">
      <StatCard label="待发放结算单" :value="pendingCount" icon="clock-circle" color="#f59e0b" hint="当前筛选结果" />
      <StatCard label="待发放积分" :value="fmtPoints(pendingPoints)" icon="wallet" color="#7c3aed" />
      <StatCard label="已发放积分" :value="fmtPoints(paidPoints)" icon="check-circle" color="#059669" />
      <StatCard label="结算金额合计" :value="fmtMoney(totalAmount)" suffix=" 元" icon="account-book" color="#2563eb" />
    </div>

    <div class="an-toolbar">
      <div class="an-toolbar-left">
        <a-select v-model="filters.status" style="width: 140px" allow-clear placeholder="结算状态" @change="reload">
          <a-select-option value="PENDING">待发放</a-select-option>
          <a-select-option value="PAID">已发放</a-select-option>
          <a-select-option value="REJECTED">已驳回</a-select-option>
        </a-select>
        <a-input v-model="filters.userId" placeholder="标注员 ID（可选）" style="width: 180px" allow-clear @pressEnter="reload" />
        <a-button icon="search" @click="reload">查询</a-button>
      </div>
      <div class="an-toolbar-right">
        <a-button icon="reload" @click="load">刷新</a-button>
      </div>
    </div>

    <div class="an-card st-table">
      <a-table :columns="columns" :data-source="rows" :loading="loading" :pagination="false" row-key="id" size="middle">
        <div slot="settleCode" slot-scope="text">
          <span class="an-mono">{{ text }}</span>
        </div>
        <div slot="user" slot-scope="text, record">
          <div class="st-user">{{ record.userName || record.userId }}</div>
          <div class="st-user-id an-mono">{{ record.userId }}</div>
        </div>
        <div slot="period" slot-scope="text, record">
          <span class="an-muted">{{ fmtDay(record.periodStart) }} ~ {{ fmtDay(record.periodEnd) }}</span>
        </div>
        <div slot="amount" slot-scope="text">
          <b class="st-money">¥{{ fmtMoney(text) }}</b>
        </div>
        <div slot="points" slot-scope="text">
          <span class="an-num">{{ fmtPoints(text) }}</span>
        </div>
        <div slot="status" slot-scope="text">
          <StatusTag type="settle" :code="text" />
        </div>
        <div slot="createTime" slot-scope="text">
          <span class="an-muted">{{ fmtDate(text) }}</span>
        </div>
        <div slot="action" slot-scope="text, record">
          <a @click="openDetail(record)">明细</a>
          <template v-if="record.status === 'PENDING'">
            <a-divider type="vertical" />
            <a @click="pay(record)">发放</a>
          </template>
        </div>
      </a-table>
      <div class="st-pager">
        <a-pagination
          :current="pageNum"
          :page-size="pageSize"
          :total="total"
          show-less-items
          :show-total="total => '共 ' + total + ' 条'"
          @change="onPageChange"
        />
      </div>
    </div>

    <!-- 生成结算单 -->
    <a-modal
      v-model="generateVisible"
      title="生成结算单"
      :confirm-loading="generating"
      ok-text="生成"
      @ok="generate"
    >
      <p class="st-tip">
        统计「已验收、未结算、验收时间在周期内」的任务包，按标注员各生成一张待发放结算单。
      </p>
      <a-form layout="vertical">
        <a-form-item label="结算周期">
          <a-range-picker
            v-model="range"
            show-time
            format="YYYY-MM-DD"
            :placeholder="['开始日期', '结束日期']"
            style="width: 100%"
          />
        </a-form-item>
        <a-form-item label="指定标注员（可选）">
          <a-input v-model="generateUserId" placeholder="留空表示全部标注员" />
        </a-form-item>
      </a-form>
    </a-modal>

    <!-- 明细抽屉 -->
    <a-drawer
      :visible="detailVisible"
      :width="700"
      title="结算单明细"
      :body-style="{ padding: '16px 20px' }"
      @close="detailVisible = false"
    >
      <template v-if="detail">
        <div class="st-detail-head">
          <div>
            <div class="st-detail-code an-mono">{{ detail.settlement.settleCode }}</div>
            <div class="st-detail-user">
              {{ detail.settlement.userName }} · {{ detail.settlement.userId }}
            </div>
          </div>
          <StatusTag type="settle" :code="detail.settlement.status" />
        </div>
        <div class="st-detail-stats">
          <div class="st-detail-stat">
            <span>任务包</span>
            <b class="an-num">{{ detail.settlement.itemCount }}</b>
          </div>
          <div class="st-detail-stat">
            <span>金额</span>
            <b class="an-num">¥{{ fmtMoney(detail.settlement.amount) }}</b>
          </div>
          <div class="st-detail-stat">
            <span>积分</span>
            <b class="an-num">{{ fmtPoints(detail.settlement.pointAmount) }}</b>
          </div>
          <div class="st-detail-stat">
            <span>周期</span>
            <b>{{ fmtDay(detail.settlement.periodStart) }} ~ {{ fmtDay(detail.settlement.periodEnd) }}</b>
          </div>
        </div>
        <a-table
          :columns="detailColumns"
          :data-source="detail.items"
          :pagination="false"
          row-key="id"
          size="small"
        >
          <div slot="amount" slot-scope="text">
            <span class="an-num">¥{{ fmtMoney(text) }}</span>
          </div>
          <div slot="pointAmount" slot-scope="text">
            <span class="an-num">{{ fmtPoints(text) }}</span>
          </div>
        </a-table>
      </template>
    </a-drawer>
  </div>
</template>

<script>
import PageHead from '../components/PageHead.vue'
import StatCard from '../components/StatCard.vue'
import StatusTag from '../components/StatusTag.vue'
import annotationService from '../data/annotationService'
import { fmtDate, fmtDay, fmtMoney, fmtPoints } from '../utils/format'
import moment from 'moment'

export default {
  name: 'SettlementView',
  components: { PageHead, StatCard, StatusTag },
  data() {
    return {
      loading: false,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      filters: { status: undefined, userId: '' },
      columns: [
        { title: '结算单号', dataIndex: 'settleCode', scopedSlots: { customRender: 'settleCode' }, width: 180 },
        { title: '标注员', key: 'user', scopedSlots: { customRender: 'user' }, width: 140 },
        { title: '结算周期', key: 'period', scopedSlots: { customRender: 'period' }, width: 190 },
        { title: '任务包', dataIndex: 'itemCount', width: 80 },
        { title: '金额', dataIndex: 'amount', scopedSlots: { customRender: 'amount' }, width: 100 },
        { title: '积分', dataIndex: 'pointAmount', scopedSlots: { customRender: 'points' }, width: 90 },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 100 },
        { title: '创建时间', dataIndex: 'createTime', scopedSlots: { customRender: 'createTime' }, width: 150 },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 110 }
      ],
      detailColumns: [
        { title: '任务', dataIndex: 'taskName' },
        { title: '任务包ID', dataIndex: 'taskItemId', width: 100 },
        { title: '金额', dataIndex: 'amount', scopedSlots: { customRender: 'amount' }, width: 90 },
        { title: '积分', dataIndex: 'pointAmount', scopedSlots: { customRender: 'pointAmount' }, width: 80 }
      ],
      generateVisible: false,
      generating: false,
      range: null,
      generateUserId: '',
      detailVisible: false,
      detail: null
    }
  },
  computed: {
    pendingCount() {
      return this.rows.filter(r => r.status === 'PENDING').length
    },
    pendingPoints() {
      return this.rows.filter(r => r.status === 'PENDING').reduce((s, r) => s + Number(r.pointAmount || 0), 0)
    },
    paidPoints() {
      return this.rows.filter(r => r.status === 'PAID').reduce((s, r) => s + Number(r.pointAmount || 0), 0)
    },
    totalAmount() {
      return this.rows.reduce((s, r) => s + Number(r.amount || 0), 0)
    }
  },
  created() {
    this.load()
  },
  methods: {
    fmtDate,
    fmtDay,
    fmtMoney,
    fmtPoints,
    onPageChange(page) {
      this.pageNum = page
      this.load()
    },
    reload() {
      this.pageNum = 1
      this.load()
    },
    load() {
      this.loading = true
      annotationService
        .settlementPage({
          status: this.filters.status,
          userId: this.filters.userId || undefined,
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        .then(res => {
          this.rows = (res.data && res.data.items) || []
          this.total = (res.data && res.data.total) || 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    openGenerate() {
      this.range = [moment().subtract(30, 'days'), moment()]
      this.generateUserId = ''
      this.generateVisible = true
    },
    generate() {
      if (!this.range || this.range.length !== 2) {
        this.$message.warning('请选择结算周期')
        return
      }
      this.generating = true
      annotationService
        .settlementGenerate({
          periodStart: moment(this.range[0]).format('YYYY-MM-DD HH:mm:ss'),
          periodEnd: moment(this.range[1]).format('YYYY-MM-DD 23:59:59'),
          userId: this.generateUserId || undefined
        })
        .then(res => {
          this.$message.success(
            `已生成 ${res.data.count} 张结算单，共 ${res.data.itemCount} 个任务包 / ${res.data.points} 积分`
          )
          this.generateVisible = false
          this.load()
        })
        .finally(() => {
          this.generating = false
        })
    },
    pay(record) {
      this.$confirm({
        title: '发放结算单',
        content: `将向「${record.userName || record.userId}」发放 ${record.pointAmount} 积分（¥${fmtMoney(record.amount)}），并从积分余额中扣减。确认发放？`,
        okText: '确认发放',
        cancelText: '取消',
        onOk: () =>
          annotationService.settlementPay(record.id).then(() => {
            this.$message.success('已发放')
            this.load()
          })
      })
    },
    openDetail(record) {
      annotationService.settlementDetail(record.id).then(res => {
        this.detail = res.data
        this.detailVisible = true
      })
    }
  }
}
</script>

<style scoped>
.st-table {
  padding: 4px 4px 0;
}
.st-user {
  font-size: 13px;
  color: var(--an-ink);
}
.st-user-id {
  font-size: 11px;
  color: #94a3b8;
}
.st-money {
  color: #dc2626;
}
.st-pager {
  display: flex;
  justify-content: flex-end;
  padding: 14px 8px;
}
.st-tip {
  font-size: 12.5px;
  color: var(--an-muted);
  line-height: 1.7;
  padding: 8px 12px;
  background: #f8fafc;
  border-radius: 6px;
}
.st-detail-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 12px;
  border-bottom: 1px solid var(--an-line-soft);
}
.st-detail-code {
  font-size: 15px;
  font-weight: 600;
  color: var(--an-ink);
}
.st-detail-user {
  margin-top: 3px;
  font-size: 12px;
  color: var(--an-muted);
}
.st-detail-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  padding: 14px 0;
}
.st-detail-stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11.5px;
  color: #94a3b8;
}
.st-detail-stat b {
  font-size: 15px;
  color: var(--an-ink);
  font-weight: 600;
}
</style>
