/**
 * 智能体运行状态的前端展示口径。
 *
 * 后端只给状态码和数字，文案统一在这里生成，避免两个页面（门户卡片、全部应用）
 * 各写一套，出现「已满」和「繁忙」两种说法。
 */

export const STATE_OK = 'ok';
export const STATE_BUSY = 'busy';
export const STATE_FULL = 'full';
export const STATE_OFFLINE = 'offline';
export const STATE_UNKNOWN = 'unknown';

/** 秒数转成用户能看懂的量级，只保留一位有效信息。 */
export function durationText (seconds) {
  const sec = Number(seconds) || 0;
  if (sec <= 0) {
    return '';
  }
  if (sec < 60) {
    return sec + ' 秒';
  }
  if (sec < 3600) {
    return Math.ceil(sec / 60) + ' 分钟';
  }
  return Math.round(sec / 3600) + ' 小时';
}

/** 卡片角标文案；没有状态时返回空串，页面就不用渲染角标。 */
export function capacityLabel (cap) {
  if (!cap || !cap.state) {
    return '';
  }
  switch (cap.state) {
    case STATE_FULL: {
      const eta = durationText(cap.etaSeconds);
      return eta ? '已满 · 约 ' + eta : '已满';
    }
    case STATE_BUSY:
      return cap.capacity > 0 ? '较忙 ' + cap.used + '/' + cap.capacity : '较忙';
    case STATE_OFFLINE:
      return '服务异常';
    case STATE_UNKNOWN:
      return '状态未知';
    default:
      return cap.capacity > 0 ? '可用 ' + cap.used + '/' + cap.capacity : '可用';
  }
}

/** 角标的样式类：is-ok / is-busy / is-full / is-offline / is-unknown。 */
export function capacityClass (cap) {
  return 'is-' + ((cap && cap.state) || STATE_UNKNOWN);
}

/** 卡片右上角只放两三个字，完整原因放 title 和弹窗里，避免把卡片撑变形。 */
export function capacityShortLabel (cap) {
  if (!cap || !cap.state) {
    return '';
  }
  switch (cap.state) {
    case STATE_FULL: return '已满';
    case STATE_BUSY: return '较忙';
    case STATE_OFFLINE: return '异常';
    case STATE_UNKNOWN: return '未知';
    default: return '可用';
  }
}

/**
 * 是否禁止进入——**只看后端给的 blocked，不自己拿 state 猜**。
 *
 * 之前这里写的是 `state === offline`，结果和后端的 `block-offline: false` 自相矛盾：
 * 后端说"允许进"，前端却把人拦住了；探活目标一旦配错（比如网关可达但旧端口收口），
 * 正常应用也会被挡在门外。
 *
 * 现在策略只有一个来源：后端按 enforce / block-offline 算出 blocked。
 * 字段缺失时按 false 处理——能进就让人进，宁可慢也不劝退。
 */
export function isBlocked (cap) {
  return !!cap && cap.blocked === true;
}

/**
 * 繁忙提示描述模型负载。只有采集到等待调度的请求时才显示预估耗时。
 */
export function queueToast (cap, name) {
  const title = name || '该应用';
  const eta = cap && cap.waiting > 0 ? durationText(cap.etaSeconds) : '';
  return title + '当前算力繁忙' + (eta ? '，响应可能慢约 ' + eta : '') + '，正在打开…';
}

/** 新标签页占位文案：说清"正在打开"和"可能较慢"，不承诺任何等待时长。 */
export function queueHint (cap, name) {
  const title = name || '该应用';
  const eta = cap && cap.waiting > 0 ? durationText(cap.etaSeconds) : '';
  return title + '正在打开。当前算力繁忙，'
    + (eta ? '生成类任务可能需要 ' + eta + ' 左右' : '响应可能较慢')
    + '，请稍候。';
}

/** 较忙时的轻提示，不打断操作。 */
export function busyMessage (cap, name) {
  const title = name || '该应用';
  const eta = cap && cap.waiting > 0 ? durationText(cap.etaSeconds) : '';
  return title + '当前模型负载较高，' + (eta ? '响应可能慢约 ' + eta + '。' : '响应可能较慢。');
}

/** 刷新失败时保留状态角标，同时清除已失效的数值和拦截标记。 */
export function markCapacityUnknown (current) {
  const map = {};
  Object.keys(current).forEach(code => {
    map[code] = { code, state: STATE_UNKNOWN, stale: true, blocked: false, reason: '暂时未能刷新运行状态' };
  });
  return map;
}

/** 目录列表 + 状态列表合并成 map，key 是 code。 */
export function toCapacityMap (list) {
  const map = {};
  (Array.isArray(list) ? list : []).forEach(item => {
    if (item && item.code) {
      map[item.code] = item;
    }
  });
  return map;
}
