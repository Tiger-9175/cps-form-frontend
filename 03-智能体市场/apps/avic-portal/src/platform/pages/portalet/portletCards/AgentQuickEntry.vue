<template>
  <div class="module agent-quick-entry">
    <div class="agent-quick-title">
      <span class="agent-quick-sign"></span>
      <span>智能体超市</span>
      <span class="agent-quick-count" v-if="cards.length">{{ cards.length }}</span>
      <span class="agent-quick-more-wrap">
        <a-tooltip title="进入智能体超市">
          <a-button type="link" size="small" class="agent-quick-more" @click="goMarket()">
            更多 <a-icon type="right" />
          </a-button>
        </a-tooltip>
      </span>
    </div>

    <a-spin :spinning="loading" class="agent-quick-spin">
      <div class="agent-quick-scroll">
        <div v-if="cards.length" class="agent-quick-list">
          <market-agent-card v-for="agent in cards" :key="agent.id || agent.agentCode"
            :agent="agent" compact :capacity="capacityOf(agent)"
            @open="open(agent)" @reviews="goMarket({ reviewId: agent.id })" />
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
import MarketAgentCard from '@project/pages/agentCenter/components/MarketAgentCard.vue'
import { cardActions, marketCard, modeOf, compareCardOrder } from '@project/pages/agentCenter/utils/agentCards'
import { toCapacityMap } from '@project/pages/agentCenter/utils/capacity'
import { markCapacityUnknown } from '@project/pages/agentMarket/capacity'

export default {
  name: 'AgentQuickEntry',
  components: { MarketAgentCard },
  mixins: [cardActions],
  data() {
    return {
      loading: false,
      agents: [],
      supermarketItems: [],
      capacityMap: {},
      capacityTimer: null
    }
  },
  computed: {
    cards() {
      return this.agents.concat(this.supermarketItems).sort(compareCardOrder)
    }
  },
  created() {
    this.refreshCatalog()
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
    async refreshCatalog() {
      this.loading = true
      try {
        const [list, items, caps] = await Promise.all([
          agentService.list({ pageNum: 1, pageSize: 9, status: 'PUBLISHED', orderBy: 'sortNo', nativeOnly: true }).catch(() => null),
          listSupermarket().catch(() => []),
          listCapacity().catch(() => [])
        ])
        this.agents = (list && list.data) || []
        this.supermarketItems = items.map(marketCard)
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
    goMarket(query) {
      this.$router.push({ path: '/acagentmarket', query })
    },
    open(agent) {
      if (modeOf(agent) === 'EMBED_CHAT') {
        this.goMarket({ agentId: agent.id })
        return
      }
      this.openLinkedAgent(agent)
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
  background: #266ba1;
}
.agent-quick-count {
  margin-left: 7px;
  padding: 0 6px;
  border-radius: 9px;
  background: #eaf2f9;
  color: #266ba1;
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
  color: #266ba1;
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
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 7px;
}
.agent-quick-spin ::v-deep .ant-spin-container { height: 100%; }
.agent-quick-empty { padding-top: 28px; }
</style>
