import Vue from 'vue'
import agentService from '../data/agentService'
import { openSupermarket, modeText } from './agentSso'
import { openAgentPortalTab } from './agentPortalTab'

export function marketCard(item) {
  return {
    __supermarket: true,
    id: item.id,
    sortNo: item.sortNo,
    agentCode: item.code,
    agentName: item.name,
    accessMode: 'MARKET_TOOL',
    category: item.category,
    description: item.description,
    smMode: item.mode,
    noticeEnabled: item.noticeEnabled !== false,
    monitorEnabled: item.monitorEnabled === true,
    rating: item.rating || 0,
    ratingCount: item.ratingCount || 0,
    useCount: item.useCount || 0,
    reviewCount: item.reviewCount || 0
  }
}

// 对齐 Form 的排序规则，0 是有效排序，未设置排在最后。
export function compareCardOrder(a, b) {
  const left = a.sortNo == null ? Infinity : Number(a.sortNo)
  const right = b.sortNo == null ? Infinity : Number(b.sortNo)
  return left === right ? Number(a.id) - Number(b.id) : left - right
}

export function modeOf(agent) {
  if (!agent) return ''
  if (agent.accessMode) return agent.accessMode
  return agent.chatEnabled !== false ? 'EMBED_CHAT' : (agent.agentUrl ? 'NEW_TAB' : '')
}

export function modeLabel(agent) {
  if (agent.__supermarket) return modeText(agent.smMode)
  return {
    EXTERNAL_BROWSER: '系统浏览器',
    NEW_TAB: '浏览器新页签',
    PORTAL_TAB: '门户页卡',
    EMBED_CHAT: '平台内对话'
  }[modeOf(agent)] || '平台内对话'
}

export function avatarGradient(name) {
  const s = String(name || 'A')
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360
  return 'linear-gradient(135deg, hsl(' + h + ', 68%, 58%), hsl(' + ((h + 45) % 360) + ', 72%, 48%))'
}

// 首页和市场可能同时被门户缓存。仅同步本次操作的统计变化，不在两页分别提交。
const stats = new Vue()
export function notifyCatalogChange() {
  stats.$emit('catalog-changed')
}

export function notifyUsage(id) {
  stats.$emit('change', id, null)
}
export function notifyReviews(agent) {
  stats.$emit('change', agent.id, {
    rating: agent.rating, ratingCount: agent.ratingCount, reviewCount: agent.reviewCount
  })
}

export const cardActions = {
  created() {
    stats.$on('change', this.syncCardStats)
    stats.$on('catalog-changed', this.refreshCatalog)
  },
  beforeDestroy() {
    stats.$off('change', this.syncCardStats)
    stats.$off('catalog-changed', this.refreshCatalog)
  },
  methods: {
    syncCardStats(id, fields) {
      const agent = this.agents.concat(this.supermarketItems).find(a => String(a.id) === String(id))
      if (!agent) return
      const changes = fields || { useCount: Number(agent.useCount || 0) + 1 }
      Object.keys(changes).forEach(k => this.$set(agent, k, changes[k] || 0))
    },
    capacityOf(agent) {
      if (!agent.__supermarket || !agent.monitorEnabled) return null
      return this.capacityMap[agent.agentCode] || { state: 'unknown', stale: true }
    },
    // 平台内对话由后端在提问时计数，其余模式只在发起跳转成功后上报。
    async openLinkedAgent(agent) {
      const mode = modeOf(agent)
      if (agent.__supermarket) {
        const capacity = agent.noticeEnabled ? this.capacityOf(agent) : null
        if (!await openSupermarket(agent, { message: this.$message, capacity })) return false
      } else if (mode === 'PORTAL_TAB') {
        if (!await openAgentPortalTab(this.$router, agent, this.$message)) return false
      } else {
        if (!agent.agentUrl) {
          this.$message.warning('该智能体未配置访问地址，请联系管理员补充')
          return false
        }
        const features = mode === 'EXTERNAL_BROWSER' ? 'width=1280,height=860' : ''
        const win = window.open(agent.agentUrl, '_blank', features)
        if (!win) {
          this.$message.warning('浏览器拦截了新窗口，请允许本站弹窗后重试')
          return false
        }
        try { win.opener = null } catch (e) { /* 跨域窗口 */ }
        this.$message.success(features ? '已在新窗口打开智能体' : '已在新页签打开智能体')
      }
      if (agent.id != null) {
        agentService.use(agent.id).then(() => notifyUsage(agent.id)).catch(() => { /* 统计不阻断跳转 */ })
      }
      return true
    }
  }
}
