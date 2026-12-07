/**
 * 智能体超市卡片（我的那 10 张）的点击行为：免密进入。
 *
 * <p>和同事的智能体市场完全是两条链路：</p>
 * <ul>
 *   <li>同事的卡：{@code onCardClick} 走 Dify 弹窗 / 新页签 / 系统浏览器，数据在 DG_AGENT；</li>
 *   <li>超市的卡：CPS 后端签 60 秒一次性票据 → 浏览器跳 IdP → IdP 静默发码 → 目标系统已登录。</li>
 * </ul>
 * <p>两边各自成立，这里只负责超市那一半，绝不介入同事的判定。</p>
 *
 * <p>三条时序约束（违反任意一条就失败）：</p>
 * <ol>
 *   <li><b>先开后等</b>：window.open 必须在点击事件的同步阶段调用。等接口返回再开，
 *       用户手势已失效，浏览器直接判为弹窗拦截；</li>
 *   <li><b>先切 opener 再跳</b>：跳转前把 tab.opener 置空，别让目标站点反向操作门户；</li>
 *   <li><b>占位页不能省</b>：签票到跳转有几百毫秒到数秒空白期，没有占位页用户会以为没反应、
 *       反复点击，反而开出多个窗口。</li>
 * </ol>
 */

import { launchSupermarket, pickError } from '../data/supermarketService'
import { busyMessage, isBlocked, queueHint } from './capacity'

/** 超过这个时间还没跳过去，就在占位页里说清楚，而不是让人对着转圈猜 */
const OPEN_TIMEOUT_MS = 20000

/**
 * 这张卡是不是「超市」的卡。
 *
 * <p>由页面在合并列表时打标（{@code __supermarket: true}），
 * 不靠 id 形态猜——同事的卡是数据库主键，超市的卡是配置里的 code，两者不能混判。</p>
 */
export function isSupermarket (agent) {
  return !!(agent && agent.__supermarket)
}

/** 卡片角标文案：免密登录 / 直接打开 / 普通登录 */
export function modeText (mode) {
  if (mode === 'sso') return '免密登录'
  if (mode === 'login') return '普通登录'
  return '直接打开'
}

/**
 * 免密打开一个超市卡片。
 *
 * @param {object} agent    合并后的卡片对象（需要 agentCode / agentName）
 * @param {object} options  { message: 页面的 $message, capacity: 该卡运行状态 }
 */
export async function openSupermarket (agent, options) {
  const opts = options || {}
  const message = opts.message
  const capacity = opts.capacity
  const name = (agent && agent.agentName) || '应用'
  const code = agent && agent.agentCode
  if (!code) {
    if (message) message.error('该应用缺少编码配置，请联系管理员')
    return
  }

  // 后端明确禁止进入时直接拦下，不开空页面
  if (isBlocked(capacity)) {
    if (message) {
      message.error(name + '：' + ((capacity && capacity.reason) || '服务暂时不可用'))
    }
    return
  }

  // ① 同步开窗（必须在 await 之前）
  const tab = window.open('about:blank', '_blank')
  if (!tab) {
    if (message) message.error('浏览器拦截了新窗口，请允许本站弹窗后重试')
    return
  }

  const queued = !!capacity && capacity.state === 'full'
  writeTab(tab, placeholderHtml(
    '正在打开' + name,
    queued
      ? queueHint(capacity, name)
      : (capacity && capacity.state === 'busy' ? busyMessage(capacity, name) : '正在准备免密登录，请稍候…'),
    'busy'
  ))

  let timedOut = false
  const timer = setTimeout(() => {
    timedOut = true
    writeTab(tab, placeholderHtml(
      name + '打开较慢',
      queued
        ? '当前算力繁忙，接入比预期慢。可以继续等待，也可以关掉稍后重试。'
        : '服务在 20 秒内没有响应，可能是算力繁忙或网络中断。请关闭本页稍后重试。',
      'error'
    ))
    if (message) message.warning(name + '打开较慢，当前算力可能较忙，请稍候')
  }, OPEN_TIMEOUT_MS)

  try {
    // ② 断开 opener：目标站点不应能操作门户窗口
    try { tab.opener = null } catch (e) { /* 跨域时忽略 */ }

    const data = await launchSupermarket(code)
    if (tab.closed) {
      clearTimeout(timer)
      return
    }
    if (data.action === 'begin') {
      // 严格模式的回跳页本页没接，别把人送到一半
      clearTimeout(timer)
      writeTab(tab, placeholderHtml(name + '打开方式不匹配',
        '当前部署是严格模式，请让管理员把超市 sso-mode 切回 direct。', 'error'))
      return
    }
    if (!data.url) {
      clearTimeout(timer)
      writeTab(tab, placeholderHtml(name + '暂时打不开', '没有拿到有效的打开地址，请稍后重试。', 'error'))
      return
    }
    clearTimeout(timer)
    // ③ 跳转：url 指向 IdP 的免密入口，303 后由浏览器自己完成剩下几步
    tab.location.replace(data.url)
  } catch (e) {
    clearTimeout(timer)
    if (timedOut || tab.closed) return
    const reason = pickError(e) || '打开失败，请稍后重试'
    writeTab(tab, placeholderHtml(name + '暂时打不开', reason, 'error'))
  }
}

function escapeHtml (text) {
  return String(text || '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]))
}

/** 空白期的占位页：转圈 + 一句话 */
function placeholderHtml (title, detail, tone) {
  const color = tone === 'error' ? '#a32d2d' : '#185fa5'
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
    + '<title>' + escapeHtml(title) + '</title><style>'
    + 'html,body{height:100%;margin:0}body{display:flex;align-items:center;justify-content:center;'
    + 'background:#fafafa;font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;color:#2c2c2a}'
    + '.box{max-width:420px;padding:32px;text-align:center}'
    + '.dot{width:26px;height:26px;margin:0 auto 18px;border-radius:50%;border:2px solid #e6f1fb;'
    + 'border-top-color:' + color + ';animation:spin .9s linear infinite}'
    + '@keyframes spin{to{transform:rotate(360deg)}}'
    + 'h1{font-size:15px;font-weight:500;margin:0 0 8px}'
    + 'p{font-size:13px;line-height:1.6;color:#5f5e5a;margin:0}'
    + '</style></head><body><div class="box"><div class="dot"></div>'
    + '<h1>' + escapeHtml(title) + '</h1><p>' + escapeHtml(detail) + '</p></div></body></html>'
}

function writeTab (tab, html) {
  try {
    tab.document.open()
    tab.document.write(html)
    tab.document.close()
  } catch (e) {
    // 窗口已被关掉或已跨域，忽略即可
  }
}
