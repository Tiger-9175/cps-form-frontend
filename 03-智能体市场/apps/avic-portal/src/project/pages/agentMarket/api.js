import { httpAction } from '../../../api/manage';

const MARKET_API = '/api/form/agent-market';

export const AGENT_LAUNCH_STORAGE_KEY = 'agentMarket.launch';

// 平台 SDK 可能把 ResponseMsg.responseBody 映射成 result，逐层剥到业务值
export function unwrap (res) {
  let cur = res;
  for (let i = 0; i < 3; i++) {
    if (cur && typeof cur === 'object' && !Array.isArray(cur)) {
      if (cur.result !== undefined) {
        cur = cur.result;
        continue;
      }
      if (cur.responseBody !== undefined) {
        cur = cur.responseBody;
        continue;
      }
    }
    break;
  }
  return cur;
}

// 平台把错误放在不同层级，逐层找 errorDesc，找不到就用空串
export function pickErrorDesc (res) {
  const chain = [res, res && res.result, res && res.data, res && res.responseBody];
  for (let i = 0; i < chain.length; i++) {
    const item = chain[i];
    if (item && typeof item === 'object' && typeof item.errorDesc === 'string' && item.errorDesc.trim()) {
      return item.errorDesc.trim();
    }
  }
  return '';
}

// 智能体目录
export function listAgentMarket () {
  return httpAction(MARKET_API + '/list/v1', null, 'get');
}

// 运行状态：每张卡可用/较忙/已满/离线，数据是后端快照，不会拖慢页面
export function listAgentCapacity () {
  return httpAction(MARKET_API + '/capacity/v1', null, 'get');
}

// 启动：返回 { action: 'open' | 'begin', url, launchId, state, clientId }
export function launchAgent (code) {
  return httpAction(MARKET_API + '/launch/v1', { code }, 'post');
}

// 确认并签发一次性票据：返回 { action: 'post', url, ticket }
export function confirmAgent (payload) {
  return httpAction(MARKET_API + '/confirm/v1', payload, 'post');
}

export function isHttpUrl (value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) && !url.username && !url.password;
  } catch (e) {
    return false;
  }
}

/** 验证启动响应后再跳转，严格免密流程必须同时取得事务 ID 和状态参数。 */
export function readLaunch (res) {
  const data = unwrap(res);
  if (!data || !isHttpUrl(data.url)) return null;
  if (data.action === 'open') return data;
  if (data.action === 'begin' && typeof data.launchId === 'string' && data.launchId
      && typeof data.state === 'string' && data.state) return data;
  return null;
}
