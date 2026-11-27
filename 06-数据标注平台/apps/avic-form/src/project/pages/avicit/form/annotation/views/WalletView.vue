<template>
  <div class="an-page">
    <PageHead title="我的积分" subtitle="验收通过的任务包会按件计入积分，结算单发放后从余额扣除" />

    <div class="wl-hero">
      <div class="wl-hero-bg"></div>
      <div class="wl-hero-main">
        <div class="wl-hero-label">可用积分</div>
        <div class="wl-hero-balance an-num">{{ fmtPoints(account.balance) }}</div>
        <div class="wl-hero-sub">
          累计获得 {{ fmtPoints(account.totalEarned) }} · 累计发放 {{ fmtPoints(account.totalPaid) }}
        </div>
      </div>
      <div class="wl-hero-side">
        <div class="wl-hero-stat">
          <span>今日新增</span>
          <b class="an-num">+{{ fmtPoints(account.todayEarned) }}</b>
        </div>
        <div class="wl-hero-stat">
          <span>近 30 天</span>
          <b class="an-num">+{{ fmtPoints(account.monthEarned) }}</b>
        </div>
        <div class="wl-hero-stat">
          <span>结算状态</span>
          <b>{{ pendingCount }} 张待发放</b>
        </div>
      </div>
    </div>

    <div class="wl-member an-card" v-if="member">
      <div class="wl-member-left">
        <div class="wl-avatar">{{ (member.userName || 'U').slice(0, 1) }}</div>
        <div>
          <div class="wl-member-name">
            {{ member.userName }}
            <a-tag :color="levelColor(member.levelNo)" class="wl-level">{{ levelName(member.levelNo) }}</a-tag>
          </div>
          <div class="wl-member-skills">{{ member.skills || '暂未设置技能标签' }}</div>
        </div>
      </div>
      <div class="wl-member-stats">
        <div class="wl-member-stat">
          <span>已领取</span>
          <b class="an-num">{{ member.totalClaimed }}</b>
        </div>
        <div class="wl-member-stat">
          <span>已提交</span>
          <b class="an-num">{{ member.totalDone }}</b>
        </div>
        <div class="wl-member-stat">
          <span>质检通过</span>
          <b class="an-num">{{ member.totalPassed }}</b>
        </div>
        <div class="wl-member-stat">
          <span>合格率</span>
          <b class="an-num">{{ member.passRate }}%</b>
        </div>
      </div>
    </div>

    <div class="an-card wl-table">
      <a-tabs v-model="tab">
        <a-tab-pane key="logs" tab="积分流水">
          <a-table
            :columns="logColumns"
            :data-source="logs"
            :loading="logLoading"
            :pagination="false"
            row-key="id"
            size="middle"
          >
            <div slot="changeType" slot-scope="text">
              <StatusTag type="change" :code="text" />
            </div>
            <div slot="amount" slot-scope="text, record">
              <span :class="Number(record.amount) >= 0 ? 'wl-plus' : 'wl-minus'" class="an-num">
                {{ Number(record.amount) >= 0 ? '+' : '' }}{{ fmtPoints(record.amount) }}
              </span>
            </div>
            <div slot="createTime" slot-scope="text">{{ fmtDate(text) }}</div>
            <div slot="remark" slot-scope="text">
              <span class="an-muted">{{ text || '-' }}</span>
            </div>
          </a-table>
          <div class="wl-pager">
            <a-pagination
              :current="logPageNum"
              :page-size="logPageSize"
              :total="logTotal"
              show-less-items
              @change="onLogPage"
            />
          </div>
        </a-tab-pane>

        <a-tab-pane key="settlements" tab="结算记录">
          <a-table
            :columns="settleColumns"
            :data-source="settlements"
            :loading="settleLoading"
            :pagination="false"
            row-key="id"
            size="middle"
          >
            <div slot="settleCode" slot-scope="text">
              <span class="an-mono">{{ text }}</span>
            </div>
            <div slot="period" slot-scope="text, record">
              <span class="an-muted">{{ fmtDay(record.periodStart) }} ~ {{ fmtDay(record.periodEnd) }}</span>
            </div>
            <div slot="status" slot-scope="text">
              <StatusTag type="settle" :code="text" />
            </div>
            <div slot="payTime" slot-scope="text">
              <span class="an-muted">{{ text ? fmtDate(text) : '-' }}</span>
            </div>
          </a-table>
          <div class="wl-pager">
            <a-pagination
              :current="settlePageNum"
              :page-size="settlePageSize"
              :total="settleTotal"
              show-less-items
              @change="onSettlePage"
            />
          </div>
        </a-tab-pane>
      </a-tabs>
    </div>
  </div>
</template>

<script>
import PageHead from '../components/PageHead.vue'
import StatusTag from '../components/StatusTag.vue'
import annotationService from '../data/annotationService'
import { LEVELS } from '../utils/constants'
import { fmtDate, fmtDay, fmtMoney, fmtPoints } from '../utils/format'

export default {
  name: 'WalletView',
  components: { PageHead, StatusTag },
  data() {
    return {
      tab: 'logs',
      account: { balance: 0, totalEarned: 0, totalPaid: 0, todayEarned: 0, monthEarned: 0 },
      member: null,
      logs: [],
      logTotal: 0,
      logPageNum: 1,
      logPageSize: 10,
      logLoading: false,
      settlements: [],
      settleTotal: 0,
      settlePageNum: 1,
      settlePageSize: 8,
      settleLoading: false,
      logColumns: [
        { title: '时间', dataIndex: 'createTime', scopedSlots: { customRender: 'createTime' }, width: 160 },
        { title: '类型', dataIndex: 'changeType', scopedSlots: { customRender: 'changeType' }, width: 120 },
        { title: '积分', dataIndex: 'amount', scopedSlots: { customRender: 'amount' }, width: 100 },
        { title: '余额', dataIndex: 'balanceAfter', width: 90 },
        { title: '备注', dataIndex: 'remark', scopedSlots: { customRender: 'remark' } }
      ],
      settleColumns: [
        { title: '结算单号', dataIndex: 'settleCode', scopedSlots: { customRender: 'settleCode' }, width: 180 },
        { title: '结算周期', key: 'period', scopedSlots: { customRender: 'period' }, width: 200 },
        { title: '任务包', dataIndex: 'itemCount', width: 90 },
        { title: '金额(元)', dataIndex: 'amount', width: 100, customRender: v => fmtMoney(v) },
        { title: '积分', dataIndex: 'pointAmount', width: 90, customRender: v => fmtPoints(v) },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 100 },
        { title: '发放时间', dataIndex: 'payTime', scopedSlots: { customRender: 'payTime' }, width: 160 }
      ]
    }
  },
  computed: {
    pendingCount() {
      return (this.settlements || []).filter(s => s.status === 'PENDING').length
    }
  },
  created() {
    this.loadAccount()
    this.loadLogs()
    this.loadSettlements()
  },
  methods: {
    fmtDate,
    fmtDay,
    fmtMoney,
    fmtPoints,
    levelName(code) {
      return (LEVELS[code] || LEVELS.BRONZE).name
    },
    levelColor(code) {
      return (LEVELS[code] || LEVELS.BRONZE).color
    },
    loadAccount() {
      annotationService.walletAccount().then(res => {
        this.account = res.data || this.account
        this.member = res.data ? res.data.member : null
      })
    },
    loadLogs() {
      this.logLoading = true
      annotationService
        .walletLogs({ pageNum: this.logPageNum, pageSize: this.logPageSize })
        .then(res => {
          this.logs = (res.data && res.data.items) || []
          this.logTotal = (res.data && res.data.total) || 0
        })
        .finally(() => {
          this.logLoading = false
        })
    },
    loadSettlements() {
      this.settleLoading = true
      annotationService
        .walletSettlements({ pageNum: this.settlePageNum, pageSize: this.settlePageSize })
        .then(res => {
          this.settlements = (res.data && res.data.items) || []
          this.settleTotal = (res.data && res.data.total) || 0
        })
        .finally(() => {
          this.settleLoading = false
        })
    },
    onLogPage(page) {
      this.logPageNum = page
      this.loadLogs()
    },
    onSettlePage(page) {
      this.settlePageNum = page
      this.loadSettlements()
    }
  }
}
</script>

<style scoped>
.wl-hero {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 28px;
  border-radius: 14px;
  overflow: hidden;
  background: linear-gradient(120deg, #0b1c30, #16375c 60%, #1e4b7a);
  color: #fff;
  margin-bottom: 14px;
}
.wl-hero-bg {
  position: absolute;
  right: -60px;
  top: -80px;
  width: 280px;
  height: 280px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(94, 234, 212, 0.28), transparent 65%);
}
.wl-hero-main {
  position: relative;
  z-index: 1;
}
.wl-hero-label {
  font-size: 12px;
  color: #94a3b8;
  letter-spacing: 1px;
}
.wl-hero-balance {
  font-size: 40px;
  font-weight: 600;
  line-height: 1.15;
  margin: 6px 0 4px;
  background: linear-gradient(90deg, #5eead4, #38bdf8);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.wl-hero-sub {
  font-size: 12px;
  color: #94a3b8;
}
.wl-hero-side {
  position: relative;
  z-index: 1;
  display: flex;
  gap: 28px;
}
.wl-hero-stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: #94a3b8;
}
.wl-hero-stat b {
  font-size: 16px;
  color: #e2e8f0;
  font-weight: 500;
}
.wl-member {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 16px 20px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.wl-member-left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.wl-avatar {
  width: 42px;
  height: 42px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  color: #fff;
  background: linear-gradient(135deg, #2563eb, #06b6d4);
}
.wl-member-name {
  font-size: 15px;
  font-weight: 600;
  color: var(--an-ink);
}
.wl-level {
  margin-left: 6px;
  border: none;
  font-size: 11px;
}
.wl-member-skills {
  margin-top: 3px;
  font-size: 12px;
  color: var(--an-muted);
}
.wl-member-stats {
  display: flex;
  gap: 30px;
}
.wl-member-stat {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-size: 11.5px;
  color: #94a3b8;
}
.wl-member-stat b {
  font-size: 17px;
  font-weight: 600;
  color: var(--an-ink);
}
.wl-table {
  padding: 4px 16px 0;
}
.wl-plus {
  color: #059669;
  font-weight: 600;
}
.wl-minus {
  color: #dc2626;
  font-weight: 600;
}
.wl-pager {
  display: flex;
  justify-content: flex-end;
  padding: 14px 0;
}
</style>
