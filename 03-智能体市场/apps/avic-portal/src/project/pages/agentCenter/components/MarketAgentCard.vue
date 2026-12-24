<template>
  <article class="market-listing agent-card" :class="{ 'is-compact': compact }"
    @click="$emit('open')" @keydown.enter.self.prevent="$emit('open')" :tabindex="compact ? 0 : null">
    <div class="listing-header">
      <div class="listing-avatar" :style="{ background: avatar }" aria-hidden="true">{{ initial }}</div>
      <div class="listing-identity">
        <h3 class="card-title" :title="agent.agentName">{{ agent.agentName }}</h3>
        <div v-if="!compact" class="listing-labels">
          <span v-if="agent.category">{{ agent.category }}</span>
          <span class="listing-mode">{{ modeLabel }}</span>
        </div>
      </div>
      <div v-if="!compact && agent.id != null" class="listing-actions">
        <button v-if="external" type="button" aria-label="查看详情" title="查看详情" @click.stop="$emit('detail')">
          <a-icon type="info-circle" />
        </button>
        <button type="button" :class="{ selected: favorite }" :aria-pressed="favorite"
          :aria-label="favorite ? '取消收藏' : '收藏'" :title="favorite ? '取消收藏' : '收藏'" @click.stop="$emit('favorite')">
          <a-icon type="heart" :theme="favorite ? 'filled' : 'outlined'" />
        </button>
      </div>
    </div>

    <div v-if="compact" class="listing-labels">
      <span class="listing-mode">{{ modeLabel }}</span>
      <span v-if="agent.category" class="listing-category" :title="agent.category">{{ agent.category }}</span>
    </div>
    <p v-else class="listing-description">{{ agent.description || '暂无描述' }}</p>

    <div class="listing-stats">
      <span :title="(agent.useCount || 0) + ' 次使用'">
        <a-icon type="fire" /> {{ agent.useCount || 0 }}{{ compact ? '次' : ' 次使用' }}
      </span>
      <button type="button" class="listing-reviews" :title="reviewLabel" :aria-label="reviewLabel"
        :disabled="agent.id == null" @click.stop="$emit('reviews')">
        <span><a-icon type="star" theme="filled" /> {{ score }}</span>
        <span><a-icon type="message" /> {{ agent.reviewCount || 0 }}{{ compact ? '' : ' 条评论' }}</span>
      </button>
    </div>
    <div v-if="agent.__supermarket && agent.monitorEnabled && capacity" class="listing-metrics">
      <span class="listing-state" :class="capacityClass(capacity)" :title="compact ? null : capacity.reason">{{ capacityLabel(capacity) }}</span>
      <template v-if="!compact && !capacity.stale">
        <span v-if="capacity.probeLatencyMs != null">{{ capacity.probeMethod === 'tcp' ? '端口连通' : '入口响应' }} {{ capacity.probeLatencyMs }} ms</span>
        <span v-if="capacity.capacity > 0">{{ capacity.used }}/{{ capacity.capacity }} 槽位</span>
        <span v-else-if="['available', 'partial'].includes(capacity.metricsStatus)">{{ capacity.used }} 个运行请求</span>
        <span v-if="capacity.waiting > 0">{{ capacity.waiting }} 个排队</span>
        <span v-if="capacity.waiting > 0 && capacity.etaSeconds > 0">预计 {{ durationText(capacity.etaSeconds) }}</span>
        <span v-if="capacity.reachable && capacity.metricsStatus === 'unavailable'">模型负载暂不可读</span>
        <span v-else-if="capacity.metricsStatus === 'partial'">部分模型负载</span>
        <span v-else-if="capacity.metricsStatus === 'not_configured'">仅入口监控</span>
      </template>
    </div>

    <footer v-if="!compact" class="listing-footer">
      <span>{{ agent.__supermarket ? '超市应用' : (agent.publisherName || '数据治理团队') }}<template v-if="updated"> · {{ updated }}</template></span>
      <button type="button" class="listing-open" @click.stop="$emit('open')">
        {{ agent.__supermarket || external ? '打开应用' : '进入智能体' }} <a-icon type="arrow-right" />
      </button>
    </footer>
  </article>
</template>

<script>
import { modeOf, modeLabel, avatarGradient } from '../utils/agentCards'
import { capacityClass, capacityLabel } from '../utils/capacity'
import { durationText } from '../../agentMarket/capacity'

export default {
  name: 'MarketAgentCard',
  props: {
    agent: { type: Object, required: true },
    compact: Boolean,
    updated: { type: String, default: '' },
    capacity: { type: Object, default: null },
    favorite: Boolean
  },
  computed: {
    modeLabel() { return modeLabel(this.agent) },
    avatar() { return avatarGradient(this.agent.agentName) },
    external() { return ['EXTERNAL_BROWSER', 'NEW_TAB', 'PORTAL_TAB'].includes(modeOf(this.agent)) },
    score() {
      return this.agent.rating > 0 ? Number(this.agent.rating).toFixed(1) : (this.compact ? '–' : '暂无评分')
    },
    reviewLabel() {
      const score = this.agent.rating > 0 ? this.score + ' 分' : '暂无评分'
      return score + '，' + (this.agent.reviewCount || 0) + ' 条评论，查看或发表评价'
    },
    initial() {
      return (this.agent.agentName || 'A').charAt(0)
    }
  },
  methods: { capacityClass, capacityLabel, durationText }
}
</script>

<style scoped>
.market-listing { min-width: 0; display: flex; flex-direction: column; padding: 19px; border: 1px solid var(--agent-border, #e2e8f0); border-radius: 14px; background: #fff; box-shadow: 0 2px 8px #1533520a; transition: border-color .16s, box-shadow .16s; cursor: pointer; }
.market-listing:hover, .market-listing:focus-within { border-color: #9ab8cf; box-shadow: 0 8px 24px #15335213; }
.listing-header { display: flex; align-items: flex-start; gap: 11px; }
.listing-avatar { display: grid; place-items: center; width: 40px; height: 40px; flex-shrink: 0; border-radius: 10px; font-size: 17px; font-weight: 700; color: #fff; }
.listing-identity { min-width: 0; flex: 1; }
.card-title { overflow: hidden; margin: 0 0 4px; color: var(--agent-ink, #18354d); font-size: 16px; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
.listing-labels { display: flex; flex-wrap: wrap; gap: 4px 7px; font-size: 12px; color: #52677b; }
.listing-mode { border-radius: 4px; padding: 0 5px; background: #eaf2f9; color: #244f73; }
.listing-actions { display: flex; gap: 2px; flex-shrink: 0; }
.listing-actions button, .listing-open { border: 0; cursor: pointer; border-radius: 6px; background: transparent; }
.listing-actions button { padding: 4px 5px; color: #547089; }
.listing-actions button:hover, .listing-actions button:focus-visible { background: #edf5fb; }
.listing-actions button.selected { color: #aa3157; }
.listing-description { flex: 1; min-height: 40px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin: 13px 0 9px; line-height: 20px; color: #53697b; }
.listing-metrics { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 10px; margin: 0 0 10px; color: #53697b; font-size: 12px; }
.listing-state { padding: 1px 6px; border-radius: 5px; background: #e9edf1; color: #3f5669; }
.listing-state.is-ok { background: #e1f4eb; color: #14634a; }
.listing-state.is-busy { background: #fff1d9; color: #784916; }
.listing-state.is-full, .listing-state.is-offline { background: #fee9e9; color: #9b2b30; }
.listing-footer { display: flex; align-items: center; justify-content: space-between; gap: 10px; border-top: 1px solid #edf1f5; padding-top: 9px; color: #60758a; font-size: 12px; }
.listing-open { color: #185b83; padding: 4px 6px; font-weight: 650; white-space: nowrap; }
.listing-open:hover, .listing-open:focus-visible { background: #eaf2f9; }
.listing-stats, .listing-stats span, .listing-reviews { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; }
.listing-stats { justify-content: space-between; margin-bottom: 9px; color: #52677b; font-size: 12px; line-height: 20px; font-variant-numeric: tabular-nums; }
.listing-stats span { white-space: nowrap; }
.listing-reviews { cursor: pointer; background: transparent; border: 0; color: inherit; padding: 0; gap: 4px 12px; font: inherit; }
.listing-reviews:hover, .listing-reviews:focus-visible { color: #1265a6; }
.listing-stats .anticon-star { color: #dc941b; }
.listing-stats .anticon-fire { color: #d76a42; }
.listing-mode { white-space: nowrap; }
.is-compact { padding: 8px; border-radius: 8px; gap: 6px; }
.is-compact .listing-header { gap: 6px; align-items: center; }
.is-compact .listing-avatar { width: 24px; height: 24px; border-radius: 7px; font-size: 13px; }
.is-compact .card-title { margin: 0; font-size: 13px; line-height: 20px; }
.is-compact .listing-labels { flex-wrap: nowrap; gap: 4px; font-size: 11px; line-height: 17px; }
.listing-category { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.is-compact .listing-stats { margin: 0; font-size: 11px; line-height: 17px; }
.is-compact .listing-reviews { flex: 1; justify-content: space-evenly; gap: 2px 5px; }
.is-compact .listing-stats span { gap: 2px; }
.is-compact .listing-metrics { margin: 0; padding-top: 5px; border-top: 1px solid #edf1f5; gap: 3px 6px; font-size: 11px; }
.is-compact .listing-state { padding: 0 4px; }
</style>
