import { openAgentTab } from '../../agentMarket/openAgentTab'

export function isSupermarket(agent) {
  return !!(agent && agent.__supermarket)
}

export function modeText(mode) {
  if (mode === 'sso') return '免密登录'
  if (mode === 'login') return '普通登录'
  return '直接打开'
}

export function openSupermarket(agent, options) {
  return openAgentTab(agent.agentCode, options.message, {
    name: agent.agentName,
    capacity: options.capacity
  })
}
