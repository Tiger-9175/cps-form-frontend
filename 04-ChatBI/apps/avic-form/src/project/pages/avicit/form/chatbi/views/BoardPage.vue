<template>
  <div class="board-page">
    <div class="board-toolbar">
      <div class="board-title-block">
        <h2 class="board-title">{{ currentTitle }}</h2>
        <p class="board-sub">收藏的问答图表会沉淀在这里，可长期跟踪业务指标</p>
      </div>
      <div class="board-picker">
        <a-select
          v-model="boardId"
          style="width: 200px"
          placeholder="选择看板"
          @change="loadItems"
        >
          <a-select-option v-for="b in boards" :key="b.id" :value="b.id">
            {{ b.title }} ({{ b.itemCount }})
          </a-select-option>
        </a-select>
        <a-button icon="reload" @click="reload" :loading="loading" />
        <a-button icon="share-alt" :disabled="!boardId" @click="shareBoard">分享看板</a-button>
      </div>
    </div>

    <!-- 空态 -->
    <div v-if="!loading && !items.length" class="board-empty">
      <div class="empty-orb">✦</div>
      <div class="empty-title">看板还是空的</div>
      <div class="empty-desc">去「智能问数」提问，点击回答卡片上的 ★ 即可把图表收藏到这里</div>
      <a-button type="primary" class="empty-btn" @click="$emit('navigate', 'chat')">去提问 →</a-button>
    </div>

    <!-- 图表网格 -->
    <div v-else class="board-grid">
      <a-spin v-if="loading" class="grid-spin" />
      <div v-for="item in items" :key="item.id" class="board-card">
        <div class="card-head">
          <div class="card-titles">
            <div class="card-title">{{ itemTitle(item) }}</div>
            <div class="card-q" :title="item.question">{{ item.question }}</div>
          </div>
          <div class="card-ops">
            <a-tooltip title="刷新为最新数据">
              <a-icon
                type="sync"
                class="card-refresh"
                :spin="!!refreshing[item.id]"
                @click="refreshItem(item)"
              />
            </a-tooltip>
            <a-tooltip title="从看板移除">
              <a-icon type="close" class="card-remove" @click="removeItem(item)" />
            </a-tooltip>
          </div>
        </div>

        <!-- 数值卡 -->
        <div v-if="item.chartType === 'number'" class="number-card">
          <div class="number-value">{{ numberText(item) }}</div>
          <div class="number-label">{{ numberLabel(item) }}</div>
        </div>

        <!-- 图表 -->
        <ChartView
          v-else-if="['bar', 'line', 'pie'].includes(item.chartType)"
          :type="item.chartType"
          :columns="payloadOf(item).columns"
          :rows="payloadOf(item).rows"
        />

        <!-- 表格 -->
        <div v-else class="table-wrap">
          <a-table
            size="small"
            :columns="tableCols(item)"
            :data-source="tableRows(item)"
            :pagination="tableRows(item).length > 8 ? { pageSize: 8 } : false"
            :scroll="{ y: 260 }"
            rowKey="__idx"
          />
        </div>

        <div class="card-foot">
          <span>{{ item.sqlText ? 'SQL 快照已存档' : '' }}</span>
          <span>{{ fmtTime(item.createTime) }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import ChartView, { formatCompact } from '../components/ChartView.vue'
import { fetchBoards, fetchBoardItems, deleteBoardItem, updateBoardItem, createBoardShare } from '../data/chatbiBoardService'
import { askSync } from '../data/chatbiChatService'

export default {
  name: 'PortalBoardPage',
  components: { ChartView },
  data() {
    return {
      boards: [],
      boardId: undefined,
      items: [],
      loading: false,
      /** 卡片刷新中状态：itemId → bool */
      refreshing: {}
    }
  },
  computed: {
    currentTitle() {
      const b = this.boards.find(x => x.id === this.boardId)
      return b ? b.title : '我的看板'
    }
  },
  mounted() {
    this.reload()
  },
  methods: {
    async shareBoard() {
      if (!this.boardId) return
      try {
        const data = await createBoardShare(this.boardId)
        if (!data.token) throw new Error('分享令牌为空')
        const url = new URL(window.location.href)
        url.searchParams.set('menu', 'boardshare')
        url.searchParams.set('token', data.token)
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(url.toString())
          this.$message.success('看板分享链接已复制，7 天内有效')
        } else {
          this.$message.info(url.toString())
        }
      } catch (e) {
        this.$message.error('分享失败: ' + (e.message || '未知错误'))
      }
    },
    async reload() {
      this.loading = true
      try {
        this.boards = await fetchBoards()
        if (!this.boardId && this.boards.length) {
          this.boardId = this.boards[0].id
        }
        if (this.boardId) {
          this.items = await fetchBoardItems(this.boardId)
        } else {
          this.items = []
        }
      } catch (e) {
        this.$message.error('看板加载失败: ' + e.message)
      } finally {
        this.loading = false
      }
    },
    async loadItems() {
      if (!this.boardId) {
        this.items = []
        return
      }
      this.loading = true
      try {
        this.items = await fetchBoardItems(this.boardId)
      } catch (e) {
        this.$message.error('图表加载失败: ' + e.message)
      } finally {
        this.loading = false
      }
    },
    payloadOf(item) {
      try {
        return JSON.parse(item.payloadJson || '{}')
      } catch (e) {
        return {}
      }
    },
    itemTitle(item) {
      return this.payloadOf(item).title || item.question
    },
    numberText(item) {
      const p = this.payloadOf(item)
      const rows = p.rows || []
      if (!rows.length || !rows[0].length) return '-'
      const v = rows[0][rows[0].length - 1]
      return typeof v === 'number' ? formatCompact(v) : v
    },
    numberLabel(item) {
      const cols = this.payloadOf(item).columns || []
      return cols.length ? cols[cols.length - 1] : ''
    },
    tableCols(item) {
      return (this.payloadOf(item).columns || []).map(c => ({
        title: c,
        dataIndex: c,
        customRender: text => (typeof text === 'number' ? formatCompact(text) : text)
      }))
    },
    tableRows(item) {
      const p = this.payloadOf(item)
      const cols = p.columns || []
      return (p.rows || []).map((row, idx) => {
        const obj = { __idx: idx }
        cols.forEach((c, i) => { obj[c] = row[i] })
        return obj
      })
    },
    fmtTime(v) {
      return v ? String(v).replace('T', ' ').slice(0, 16) : ''
    },
    async removeItem(item) {
      try {
        await deleteBoardItem(item.id)
        this.$message.success('已从看板移除')
        await this.reload()
      } catch (e) {
        this.$message.error('移除失败: ' + e.message)
      }
    },
    /** 手动刷新：用原问题重新走问数链路(含语义路由与二次分析)，最新结果覆盖看板快照 */
    async refreshItem(item) {
      if (this.refreshing[item.id]) return
      this.$set(this.refreshing, item.id, true)
      try {
        // 独立会话ID：不污染问答页多轮上下文，刷新走首轮查询逻辑
        const res = await askSync(item.question, 'board-refresh-' + item.id)
        const r = res && res.data
        if (!r || !r.success) {
          throw new Error((r && r.error) || (res && res.message) || '查询失败')
        }
        if (!r.rows || !r.rows.length) {
          throw new Error('最新查询无数据，保留原快照')
        }
        const payloadJson = JSON.stringify({
          title: r.title || this.payloadOf(item).title,
          columns: r.columns,
          rows: r.rows,
          question: item.question
        })
        // 刷新仅更新数据快照；图表形态保留用户收藏时选定的类型，
        // 不用本次查询的推荐值覆盖(否则图形卡片刷新后会变成报表/数值卡片)
        await updateBoardItem(item.id, item.chartType, payloadJson)
        const idx = this.items.findIndex(x => x.id === item.id)
        if (idx >= 0) {
          this.items.splice(idx, 1, { ...item, payloadJson })
        }
        this.$message.success('已刷新为最新数据')
      } catch (e) {
        this.$message.error('刷新失败: ' + e.message)
      } finally {
        this.$set(this.refreshing, item.id, false)
      }
    }
  }
}
</script>

<style scoped>
.board-page {
  height: 100%;
  overflow-y: auto;
  padding: 26px 32px 40px;
  max-width: 1480px;
  margin: 0 auto;
}

.board-toolbar {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-bottom: 22px;
  gap: 16px;
}

.board-title {
  font-size: 22px;
  font-weight: 800;
  color: #1f2337;
  margin: 0 0 4px;
  letter-spacing: 0.3px;
}

.board-sub {
  font-size: 13px;
  color: #8b8fa3;
  margin: 0;
}

.board-picker {
  display: flex;
  gap: 8px;
}

.board-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(430px, 1fr));
  gap: 18px;
}

.grid-spin {
  grid-column: 1 / -1;
  justify-self: center;
  padding: 40px 0;
}

.board-card {
  background: #fff;
  border: 1px solid #ececf4;
  border-radius: 16px;
  padding: 18px 18px 12px;
  box-shadow: 0 1px 3px rgba(16, 24, 40, 0.04);
  transition: box-shadow 0.25s ease, transform 0.25s ease;
}

.board-card:hover {
  box-shadow: 0 12px 32px rgba(79, 70, 229, 0.12);
  transform: translateY(-2px);
}

.card-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 10px;
}

.card-title {
  font-size: 14.5px;
  font-weight: 700;
  color: #1f2337;
}

.card-q {
  font-size: 12px;
  color: #9aa0b4;
  margin-top: 3px;
  max-width: 360px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card-ops {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}

.card-refresh {
  color: #c2c6d6;
  cursor: pointer;
  padding: 4px;
  transition: color 0.2s;
}

.card-refresh:hover {
  color: #4f46e5;
}

.card-remove {
  color: #c2c6d6;
  cursor: pointer;
  padding: 4px;
  transition: color 0.2s;
  flex-shrink: 0;
}

.card-remove:hover {
  color: #e11d48;
}

.number-card {
  text-align: center;
  padding: 26px 0 18px;
  background: linear-gradient(135deg, rgba(238, 242, 255, 0.9), rgba(245, 243, 255, 0.9));
  border-radius: 12px;
}

.number-value {
  font-size: 34px;
  font-weight: 800;
  background: linear-gradient(120deg, #4338ca, #7c3aed);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  font-variant-numeric: tabular-nums;
}

.number-label {
  margin-top: 4px;
  font-size: 12.5px;
  color: #8b8fa3;
}

.card-foot {
  display: flex;
  justify-content: space-between;
  font-size: 11px;
  color: #b1b5c6;
  border-top: 1px dashed #eef0f6;
  padding-top: 8px;
  margin-top: 8px;
  min-height: 20px;
}

/* 空态 */
.board-empty {
  text-align: center;
  padding: 90px 0 60px;
}

.empty-orb {
  width: 74px;
  height: 74px;
  margin: 0 auto 18px;
  display: grid;
  place-items: center;
  font-size: 30px;
  color: #fff;
  border-radius: 24px;
  background: linear-gradient(135deg, #4f46e5, #8b5cf6);
  box-shadow: 0 14px 34px rgba(99, 102, 241, 0.35);
}

.empty-title {
  font-size: 17px;
  font-weight: 700;
  color: #3a3f57;
  margin-bottom: 6px;
}

.empty-desc {
  font-size: 13px;
  color: #8b8fa3;
  margin-bottom: 20px;
}

.empty-btn {
  border-radius: 10px;
  font-weight: 600;
}
</style>
