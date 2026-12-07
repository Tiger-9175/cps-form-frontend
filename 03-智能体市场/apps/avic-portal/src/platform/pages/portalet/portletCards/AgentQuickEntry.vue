<template>
  <div class="module agent-quick-entry">
    <div class="agent-quick-title">
      <span class="agent-quick-sign"></span>
      <span>智能体超市</span>
      <span class="agent-quick-count" v-if="cards.length">{{ cards.length }}</span>
      <span class="agent-quick-more-wrap">
        <a-tooltip title="进入智能体超市">
          <a-button type="link" size="small" class="agent-quick-more" @click="goMarket">
            更多 <a-icon type="right" />
          </a-button>
        </a-tooltip>
      </span>
    </div>

    <a-spin :spinning="loading" class="agent-quick-spin">
      <div class="agent-quick-scroll">
        <div v-if="cards.length" class="agent-quick-list">
          <div class="agent-card" v-for="card in cards" :key="card.key" @click="open(card)">
            <!-- 右上角状态点：只有超市的卡有算力口径 -->
            <span
              v-if="card.capacity"
              class="card-status"
              :class="capacityClass(card.capacity)"
              :title="card.capacity.reason || ''"
            ></span>
            <div class="card-top">
              <div class="agent-avatar" :style="{ background: avatarGradient(card.name) }">{{ firstChar(card.name) }}</div>
              <div class="card-title-wrap">
                <div class="card-title" :title="card.name">{{ card.name }}</div>
                <a-tag v-if="card.category" class="card-type-tag" color="purple">{{ card.category }}</a-tag>
              </div>
            </div>
            <div class="card-stats">
              <template v-if="card.supermarket">
                <span class="stat">{{ modeText(card.mode) }}</span>
                <span v-if="card.capacity" class="stat" :title="card.capacity.reason">{{ capacityLabel(card.capacity) }}</span>
              </template>
              <template v-else>
                <span class="stat">
                  <a-icon type="star" :theme="card.rating > 0 ? 'filled' : 'outlined'" />
                  {{ card.rating > 0 ? formatRating(card.rating) : '暂无评分' }}
                </span>
                <span class="stat"><a-icon type="fire" /> {{ card.useCount || 0 }} 次使用</span>
                <span class="stat"><a-icon type="message" /> {{ card.reviewCount || 0 }} 评论</span>
              </template>
            </div>
          </div>
        </div>
        <a-empty v-else :description="loading ? '' : '暂无已发布的智能体'" class="agent-quick-empty" />
      </div>
    </a-spin>
  </div>
</template>

<script>
/**
 * 首页的智能体超市。
 *
 * 汇总 Form 后端提供的原生目录和超市目录。原生对话卡进入市场页并打开会话，
 * 外链卡与超市卡按各自的打开方式处理。
 */
import agentService from '@project/pages/agentCenter/data/agentService'
import { listSupermarket, listCapacity } from '@project/pages/agentCenter/data/supermarketService'
import { modeText, openSupermarket } from '@project/pages/agentCenter/utils/agentSso'
import { capacityClass, capacityLabel, toCapacityMap } from '@project/pages/agentCenter/utils/capacity'
import { markCapacityUnknown } from '@project/pages/agentMarket/capacity'

export default {
  name: 'AgentQuickEntry',
  data() {
    return {
      loading: false,
      colleagueAgents: [],
      supermarketItems: [],
      capacityMap: {},
      capacityTimer: null
    }
  },
  computed: {
    cards() {
      const sm = (this.supermarketItems || []).map(item => ({
        key: 'sm-' + item.code,
        supermarket: true,
        code: item.code,
        name: item.name,
        category: item.category,
        mode: item.mode,
        capacity: this.capacityMap[item.code] || null
      }))
      const co = (this.colleagueAgents || []).map(a => ({
        key: 'ag-' + a.id,
        supermarket: false,
        id: a.id,
        name: a.agentName,
        category: a.category,
        rating: a.rating,
        useCount: a.useCount,
        reviewCount: a.reviewCount,
        accessMode: a.accessMode,
        chatEnabled: a.chatEnabled,
        agentUrl: a.agentUrl
      }))
      return co.concat(sm)
    }
  },
  created() {
    this.loadAll()
  },
  mounted() {
    this.capacityTimer = setInterval(() => {
      if (!document.hidden && !this.loading) this.refreshCapacity()
    }, 60000)
  },
  beforeDestroy() {
    clearInterval(this.capacityTimer)
  },
  methods: {
    async loadAll() {
      this.loading = true
      try {
        const [list, items, caps] = await Promise.all([
          agentService.list({ pageNum: 1, pageSize: 8, status: 'PUBLISHED', orderBy: 'useCount', nativeOnly: true }).catch(() => null),
          listSupermarket().catch(() => []),
          listCapacity().catch(() => [])
        ])
        this.colleagueAgents = (list && list.data) || []
        this.supermarketItems = items || []
        this.capacityMap = toCapacityMap(caps || [])
      } finally {
        this.loading = false
      }
    },
    async refreshCapacity() {
      try {
        this.capacityMap = toCapacityMap(await listCapacity())
      } catch (e) {
        this.capacityMap = markCapacityUnknown(this.capacityMap)
      }
    },
    firstChar(name) {
      return ((name || 'A')).charAt(0)
    },
    formatRating(rating) {
      return Number(rating).toFixed(1)
    },
    avatarGradient(name) {
      const s = String(name || 'A')
      let h = 0
      for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360
      return 'linear-gradient(135deg, hsl(' + h + ', 68%, 58%), hsl(' + ((h + 45) % 360) + ', 72%, 48%))'
    },
    capacityClass,
    capacityLabel,
    modeText,
    goMarket() {
      // 走 CPS 菜单（cps-ac.agent-market → /acagentmarket），门户按「系统内页签」打开
      this.$router.push('/acagentmarket')
    },
    open(card) {
      if (card.supermarket) {
        openSupermarket({ agentCode: card.code, agentName: card.name }, { message: this.$message, capacity: card.capacity })
        return
      }
      if (card.accessMode === 'EMBED_CHAT') {
        // 平台内对话：市场页会自动打开这张卡（agentId 深链）
        this.$router.push({ path: '/acagentmarket', query: { agentId: card.id } })
        return
      }
      if (!card.agentUrl) {
        this.$message.warning('该智能体未配置访问地址，请联系管理员补充')
        return
      }
      const features = card.accessMode === 'EXTERNAL_BROWSER' ? 'width=1280,height=860' : ''
      window.open(card.agentUrl, '_blank', features)
    }
  }
}
</script>

<style lang="less" scoped>
.agent-quick-entry {
  height: 100%;
  box-sizing: border-box;
  padding: 12px 14px 10px;
  background: #fff;
  border-radius: 8px;
  display: flex;
  flex-direction: column;
}
.agent-quick-title {
  display: flex;
  align-items: center;
  height: 24px;
  margin-bottom: 8px;
  font-size: 15px;
  font-weight: 600;
  color: #1d2129;
  flex-shrink: 0;
}
.agent-quick-sign {
  display: inline-block;
  width: 4px;
  height: 15px;
  margin-right: 7px;
  border-radius: 2px;
  background: #8b5cf6;
}
.agent-quick-count {
  margin-left: 7px;
  padding: 0 6px;
  border-radius: 9px;
  background: #f3eaff;
  color: #8b5cf6;
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
}
.agent-quick-more-wrap { display: flex; align-items: center; margin-left: auto; }
.agent-quick-more {
  height: 20px;
  padding: 0 4px;
  font-size: 12px;
  font-weight: 400;
  line-height: 20px;
  color: #8b5cf6;
}
.agent-quick-spin { display: block; flex: 1; min-height: 0; }
.agent-quick-scroll {
  height: 100%;
  overflow-y: auto;
  overflow-x: hidden;
  padding-right: 2px;
}
.agent-quick-scroll::-webkit-scrollbar { width: 4px; }
.agent-quick-scroll::-webkit-scrollbar-thumb { background: #d9d9d9; border-radius: 2px; }
.agent-quick-scroll::-webkit-scrollbar-track { background: transparent; }
.agent-quick-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.agent-card {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
  min-height: 80px;
  padding: 8px 9px;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  background: #fff;
  cursor: pointer;
  transition: all 0.2s;
  box-shadow: 0 1px 3px rgba(22, 50, 79, 0.04);
  &:hover {
    border-color: #8b5cf6;
    box-shadow: 0 6px 18px rgba(139, 92, 246, 0.12);
    transform: translateY(-1px);
  }
}
.card-top { display: flex; align-items: center; min-width: 0; }
.agent-avatar {
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  margin-right: 7px;
  border-radius: 6px;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
}
.card-title-wrap { flex: 1; min-width: 0; }
.card-title {
  overflow: hidden;
  color: #16324f;
  font-size: 12px;
  font-weight: 600;
  line-height: 16px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.card-type-tag {
  margin: 1px 0 0;
  padding: 0 3px;
  font-size: 10px;
  line-height: 14px;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.card-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 2px 6px;
  margin-top: 6px;
  font-size: 11px;
  color: #8c8c8c;
}
.card-stats .stat { display: inline-flex; align-items: center; gap: 3px; white-space: nowrap; }
/* 状态点：绿=可用 黄=较忙 红=已满 灰=离线/未知 */
.card-status {
  position: absolute;
  top: 7px;
  right: 7px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #8c8c8c;
}
.card-status.is-ok { background: #389e0d; }
.card-status.is-busy { background: #d48806; }
.card-status.is-full { background: #cf1322; }
.agent-quick-empty { padding-top: 28px; }
</style>
