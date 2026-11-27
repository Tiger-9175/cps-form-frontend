<template>
  <div class="an-page">
    <PageHead title="我的任务" subtitle="查看已领取的任务包，继续标注或跟踪质检结果">
      <template #extra>
        <a-button type="primary" icon="edit" :loading="continuing" @click="continueWork">
          继续标注
        </a-button>
      </template>
    </PageHead>

    <div class="an-toolbar">
      <div class="an-toolbar-left">
        <a-radio-group :value="statusGroup" size="small" button-style="solid" @change="onTabChange">
          <a-radio-button value="">全部</a-radio-button>
          <a-radio-button value="TODO">待标注</a-radio-button>
          <a-radio-button value="SUBMITTED">待质检</a-radio-button>
          <a-radio-button value="REJECTED">被驳回</a-radio-button>
          <a-radio-button value="DONE">已完成</a-radio-button>
        </a-radio-group>
      </div>
      <div class="an-toolbar-right">
        <a-button icon="reload" @click="load">刷新</a-button>
      </div>
    </div>

    <div class="an-card mt-table">
      <a-table
        :columns="columns"
        :data-source="rows"
        :loading="loading"
        :pagination="false"
        row-key="id"
        size="middle"
      >
        <div slot="taskName" slot-scope="text, record" class="mt-task">
          <div class="mt-task-name">{{ record.taskName }}</div>
          <div class="mt-task-sub">
            <span class="an-mono">{{ record.taskCode }}</span>
            <span class="mt-sep">·</span>
            <span>第 {{ record.itemNo }} 包</span>
          </div>
        </div>

        <div slot="type" slot-scope="text, record">
          <a-tag :color="typeOf(record.dataType).color" class="mt-tag">
            <a-icon :type="typeOf(record.dataType).icon" /> {{ typeOf(record.dataType).name }}
          </a-tag>
          <span class="mt-type-name">{{ taskTypeName(record.taskType) }}</span>
        </div>

        <div slot="status" slot-scope="text">
          <StatusTag type="item" :code="text" />
        </div>

        <div slot="submitTime" slot-scope="text">
          <span class="an-muted">{{ text ? fmtDate(text) : '-' }}</span>
        </div>

        <div slot="qcRemark" slot-scope="text, record">
          <span v-if="record.status === 'QC_REJECTED'" class="mt-reject">{{ text || '未填写驳回原因' }}</span>
          <span v-else-if="text" class="an-muted">{{ shortText(text, 30) }}</span>
          <span v-else class="an-muted">-</span>
        </div>

        <div slot="action" slot-scope="text, record">
          <a @click="openItem(record)">
            {{ editable(record) ? '去标注' : '查看' }}
          </a>
          <a-divider type="vertical" />
          <a-popconfirm
            v-if="record.status === 'QC_REJECTED'"
            title="返修会重新提交并进入质检队列，确认继续？"
            ok-text="去返修"
            cancel-text="取消"
            @confirm="openItem(record)"
          >
            <a>返修</a>
          </a-popconfirm>
          <span v-else class="an-muted">{{ remainText(record) }}</span>
        </div>
      </a-table>
      <div class="mt-pager">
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
  </div>
</template>

<script>
import PageHead from '../components/PageHead.vue'
import StatusTag from '../components/StatusTag.vue'
import annotationService from '../data/annotationService'
import { typeMeta, taskTypeName } from '../utils/constants'
import { fmtDate, shortText } from '../utils/format'

export default {
  name: 'MyTasksView',
  components: { PageHead, StatusTag },
  data() {
    return {
      loading: false,
      continuing: false,
      rows: [],
      total: 0,
      pageNum: 1,
      pageSize: 10,
      statusGroup: '',
      columns: [
        { title: '任务', key: 'taskName', scopedSlots: { customRender: 'taskName' }, width: '30%' },
        { title: '类型', key: 'type', scopedSlots: { customRender: 'type' }, width: 170 },
        { title: '状态', dataIndex: 'status', scopedSlots: { customRender: 'status' }, width: 110 },
        { title: '提交时间', dataIndex: 'submitTime', scopedSlots: { customRender: 'submitTime' }, width: 150 },
        { title: '质检意见', dataIndex: 'qcRemark', scopedSlots: { customRender: 'qcRemark' } },
        { title: '操作', key: 'action', scopedSlots: { customRender: 'action' }, width: 160 }
      ]
    }
  },
  created() {
    this.load()
  },
  methods: {
    typeOf(code) {
      return typeMeta(code)
    },
    taskTypeName,
    fmtDate,
    shortText,
    editable(record) {
      return ['CLAIMED', 'ANNOTATING', 'QC_REJECTED'].indexOf(record.status) !== -1
    },
    remainText(record) {
      if (record.status === 'ACCEPTED') return '已验收'
      if (record.status === 'QC_PASSED') return '待验收'
      if (record.status === 'SUBMITTED') return '等待质检'
      return ''
    },
    onTabChange(e) {
      this.statusGroup = e.target.value
      this.pageNum = 1
      this.load()
    },
    onPageChange(page) {
      this.pageNum = page
      this.load()
    },
    load() {
      this.loading = true
      annotationService
        .workMyItems({
          statusGroup: this.statusGroup,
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
    openItem(record) {
      this.$emit('navigate', { platform: 'business', menu: 'workspace', query: { itemId: record.id } })
    },
    continueWork() {
      this.continuing = true
      annotationService
        .workNext()
        .then(res => {
          if (!res.data) {
            this.$message.info('当前没有待标注的任务包，先去任务广场领取吧')
            this.$emit('navigate', { platform: 'business', menu: 'task-market' })
            return
          }
          this.$emit('navigate', { platform: 'business', menu: 'workspace', query: { itemId: res.data.id } })
        })
        .finally(() => {
          this.continuing = false
        })
    }
  }
}
</script>

<style scoped>
.mt-table {
  padding: 4px 4px 0;
}
.mt-task-name {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--an-ink);
}
.mt-task-sub {
  margin-top: 2px;
  font-size: 11.5px;
  color: #94a3b8;
}
.mt-sep {
  margin: 0 4px;
}
.mt-tag {
  border: none;
  font-size: 11px;
  padding: 0 6px;
  margin: 0;
}
.mt-type-name {
  margin-left: 4px;
  font-size: 12px;
  color: var(--an-muted);
}
.mt-reject {
  color: #dc2626;
  font-size: 12px;
}
.mt-pager {
  display: flex;
  justify-content: flex-end;
  padding: 14px 8px;
}
</style>
