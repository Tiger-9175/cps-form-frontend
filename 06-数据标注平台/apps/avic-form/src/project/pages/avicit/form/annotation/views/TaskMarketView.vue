<template>
  <div class="an-page">
    <PageHead title="任务广场" subtitle="挑选适合你的标注任务，领取后在「我的任务」里完成并提交">
      <template #extra>
        <a-button icon="reload" @click="load">刷新</a-button>
      </template>
    </PageHead>

    <div class="an-toolbar">
      <div class="an-toolbar-left">
        <a-input-search
          v-model="keyword"
          placeholder="搜索任务名称 / 编号"
          style="width: 240px"
          @search="reload"
        />
        <a-radio-group :value="dataType" size="small" button-style="solid" @change="onTypeChange">
          <a-radio-button value="">全部</a-radio-button>
          <a-radio-button v-for="t in dataTypes" :key="t.code" :value="t.code">
            {{ t.name }}
          </a-radio-button>
        </a-radio-group>
      </div>
      <div class="an-toolbar-right">
        <span class="an-muted">共 {{ total }} 个可领取任务</span>
      </div>
    </div>

    <a-spin :spinning="loading">
      <div v-if="tasks.length" class="tm-grid">
        <div v-for="task in tasks" :key="task.id" class="tm-card an-card">
          <div class="tm-card-top">
            <div class="tm-type" :style="{ background: typeOf(task.dataType).color + '14', color: typeOf(task.dataType).color }">
              <a-icon :type="typeOf(task.dataType).icon" />
            </div>
            <div class="tm-title-wrap">
              <div class="tm-title" :title="task.taskName">{{ task.taskName }}</div>
              <div class="tm-sub">
                <span class="an-mono">{{ task.taskCode }}</span>
                <a-tag :color="difficultyOf(task.difficulty).color" class="tm-diff">
                  {{ difficultyOf(task.difficulty).name }}
                </a-tag>
                <StatusTag type="task" :code="task.status" />
              </div>
            </div>
          </div>

          <p class="tm-desc">{{ task.description || '暂无任务说明' }}</p>

          <div class="tm-meta">
            <div class="tm-meta-item">
              <span class="tm-meta-label">模板</span>
              <span class="tm-meta-value">{{ task.templateName }}</span>
            </div>
            <div class="tm-meta-item">
              <span class="tm-meta-label">样本</span>
              <span class="tm-meta-value an-num">{{ task.totalItems }} 条</span>
            </div>
            <div class="tm-meta-item">
              <span class="tm-meta-label">剩余</span>
              <span class="tm-meta-value an-num" :class="{ 'tm-warn': remain(task) === 0 }">
                {{ remain(task) }} 条
              </span>
            </div>
            <div class="tm-meta-item">
              <span class="tm-meta-label">单价</span>
              <span class="tm-meta-value tm-price">¥{{ fmtMoney(task.pricePerItem) }}</span>
            </div>
            <div class="tm-meta-item">
              <span class="tm-meta-label">积分</span>
              <span class="tm-meta-value an-num">{{ fmtPoints(task.pointPerItem) }}</span>
            </div>
            <div class="tm-meta-item">
              <span class="tm-meta-label">截止</span>
              <span class="tm-meta-value">{{ fmtDay(task.deadline) }}</span>
            </div>
          </div>

          <div class="tm-progress">
            <div class="tm-progress-head">
              <span>领取进度</span>
              <span class="an-num">{{ task.claimedItems }}/{{ task.totalItems }}</span>
            </div>
            <a-progress
              :percent="pct(task.claimedItems, task.totalItems)"
              :show-info="false"
              :stroke-width="6"
              stroke-color="#2563eb"
            />
          </div>

          <div class="tm-card-foot">
            <div class="tm-publisher">
              <a-icon type="team" />
              <span>{{ task.publisherName || task.publisherId }}</span>
              <span class="tm-dot">·</span>
              <span v-if="quotaText(task)">{{ quotaText(task) }}</span>
              <span v-else>不限领取数量</span>
            </div>
            <a-button
              type="primary"
              size="small"
              :disabled="remain(task) === 0 || !claimable(task)"
              @click="openClaim(task)"
            >
              {{ remain(task) === 0 ? '已领完' : '领取任务' }}
            </a-button>
          </div>
        </div>
      </div>
      <a-empty v-else description="暂无符合条件的任务" />
    </a-spin>

    <div v-if="total > pageSize" class="tm-pager">
      <a-pagination
        :current="pageNum"
        :page-size="pageSize"
        :total="total"
        show-less-items
        @change="onPageChange"
      />
    </div>

    <a-modal
      v-model="claimVisible"
      title="领取任务包"
      :confirm-loading="claiming"
      ok-text="确认领取"
      @ok="doClaim"
    >
      <div v-if="claimTask" class="tm-claim">
        <div class="tm-claim-title">{{ claimTask.taskName }}</div>
        <div class="tm-claim-sub">
          剩余 {{ remain(claimTask) }} 条 · 每条约 5~15 分钟 ·
          <span v-if="claimTask.quotaPerUser">每人最多 {{ claimTask.quotaPerUser }} 条</span>
          <span v-else>不限领取数量</span>
        </div>
        <div class="tm-claim-row">
          <span>本次领取</span>
          <a-input-number v-model="claimCount" :min="1" :max="maxClaim" />
          <span>条</span>
        </div>
        <div class="tm-claim-tip">
          领取后任务包会锁定给你，可在标注工作台完成；逾期未提交的任务包可由管理员回收。
        </div>
      </div>
    </a-modal>
  </div>
</template>

<script>
import PageHead from '../components/PageHead.vue'
import StatusTag from '../components/StatusTag.vue'
import annotationService from '../data/annotationService'
import { DATA_TYPES, DIFFICULTY, typeMeta, statusMeta, TASK_STATUS } from '../utils/constants'
import { fmtDay, fmtMoney, fmtPoints, pct } from '../utils/format'

export default {
  name: 'TaskMarketView',
  components: { PageHead, StatusTag },
  data() {
    return {
      loading: false,
      tasks: [],
      total: 0,
      pageNum: 1,
      pageSize: 9,
      keyword: '',
      dataType: '',
      dataTypes: DATA_TYPES,
      claimVisible: false,
      claiming: false,
      claimTask: null,
      claimCount: 1
    }
  },
  computed: {
    maxClaim() {
      if (!this.claimTask) return 1
      const remain = this.remain(this.claimTask)
      const quota = this.claimTask.quotaPerUser || 5
      return Math.max(1, Math.min(5, remain, quota))
    }
  },
  created() {
    this.load()
  },
  methods: {
    typeOf(code) {
      return typeMeta(code)
    },
    difficultyOf(code) {
      return DIFFICULTY[code] || DIFFICULTY.NORMAL
    },
    statusOf(code) {
      return statusMeta(TASK_STATUS, code)
    },
    remain(task) {
      if (task.remainItems !== undefined && task.remainItems !== null) return task.remainItems
      return Math.max(0, Number(task.totalItems || 0) - Number(task.claimedItems || 0))
    },
    claimable(task) {
      return task.status === 'PUBLISHED' || task.status === 'IN_PROGRESS'
    },
    quotaText(task) {
      return task.quotaPerUser ? `每人限领 ${task.quotaPerUser} 条` : ''
    },
    fmtDay,
    fmtMoney,
    fmtPoints,
    pct,
    onTypeChange(e) {
      this.dataType = e.target.value
      this.reload()
    },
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
        .taskMarket({
          keyword: this.keyword,
          dataType: this.dataType,
          pageNum: this.pageNum,
          pageSize: this.pageSize
        })
        .then(res => {
          this.tasks = (res.data && res.data.items) || []
          this.total = (res.data && res.data.total) || 0
        })
        .finally(() => {
          this.loading = false
        })
    },
    openClaim(task) {
      this.claimTask = task
      this.claimCount = 1
      this.claimVisible = true
    },
    doClaim() {
      if (!this.claimTask) return
      this.claiming = true
      annotationService
        .taskClaim(this.claimTask.id, this.claimCount)
        .then(res => {
          this.claimVisible = false
          this.$message.success(`已领取 ${res.data.claimed} 条任务包`)
          const itemId = res.data.firstItemId
          this.$emit('navigate', { platform: 'business', menu: 'workspace', query: { itemId } })
        })
        .finally(() => {
          this.claiming = false
          this.load()
        })
    }
  }
}
</script>

<style scoped>
.tm-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(330px, 1fr));
  gap: 16px;
}
.tm-card {
  padding: 16px 16px 12px;
  display: flex;
  flex-direction: column;
  transition: all 0.2s;
}
.tm-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--an-shadow-lg);
}
.tm-card-top {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.tm-type {
  width: 42px;
  height: 42px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
}
.tm-title-wrap {
  min-width: 0;
  flex: 1;
}
.tm-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--an-ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tm-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 5px;
  font-size: 11px;
  color: #94a3b8;
  flex-wrap: wrap;
}
.tm-diff {
  margin: 0;
  border: none;
  font-size: 11px;
  line-height: 18px;
  padding: 0 6px;
}
.tm-desc {
  margin: 12px 0 10px;
  font-size: 12.5px;
  color: var(--an-muted);
  line-height: 1.7;
  height: 43px;
  overflow: hidden;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
.tm-meta {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding: 10px 0;
  border-top: 1px dashed var(--an-line-soft);
  border-bottom: 1px dashed var(--an-line-soft);
}
.tm-meta-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.tm-meta-label {
  font-size: 11px;
  color: #94a3b8;
}
.tm-meta-value {
  font-size: 12.5px;
  color: var(--an-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tm-price {
  color: #dc2626;
  font-weight: 600;
}
.tm-warn {
  color: #dc2626;
}
.tm-progress {
  margin: 10px 0 8px;
}
.tm-progress-head {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #94a3b8;
  margin-bottom: 4px;
}
.tm-card-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: auto;
}
.tm-publisher {
  font-size: 11.5px;
  color: #94a3b8;
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.tm-dot {
  margin: 0 2px;
}
.tm-pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
.tm-claim-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--an-ink);
}
.tm-claim-sub {
  margin-top: 4px;
  font-size: 12px;
  color: var(--an-muted);
  line-height: 1.7;
}
.tm-claim-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 18px 0 12px;
  font-size: 13px;
}
.tm-claim-tip {
  padding: 10px 12px;
  border-radius: 6px;
  background: #f8fafc;
  color: #94a3b8;
  font-size: 12px;
  line-height: 1.7;
}
</style>
