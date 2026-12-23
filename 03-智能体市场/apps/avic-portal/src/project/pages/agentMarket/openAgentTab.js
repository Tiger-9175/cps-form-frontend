import { AGENT_LAUNCH_STORAGE_KEY, launchAgent, pickErrorDesc, readLaunch } from './api';
import { busyMessage, queueHint, queueToast } from './capacity';

const OPEN_TIMEOUT_MS = 20000;

function escapeHtml (text) {
  return String(text || '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

/**
 * 新标签页的占位内容。
 *
 * 打开外部应用要经过签票一跳，中间有几百毫秒到数秒的空白期。
 * 什么都不写的话用户看到的是纯白页，会以为点了没反应一直反复点。
 */
function placeholderHtml (title, detail, tone) {
  const color = tone === 'error' ? '#a32d2d' : '#185fa5';
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'
    + '<title>' + escapeHtml(title) + '</title><style>'
    + 'html,body{height:100%;margin:0}body{display:flex;align-items:center;justify-content:center;'
    + 'background:#fafafa;font-family:-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;color:#2c2c2a}'
    + '.box{max-width:420px;padding:32px;text-align:center}'
    + '.dot{width:26px;height:26px;margin:0 auto 18px;border-radius:50%;border:2px solid #e6f1fb;border-top-color:'
    + color + ';animation:spin .9s linear infinite}'
    + '@keyframes spin{to{transform:rotate(360deg)}}'
    + 'h1{font-size:15px;font-weight:500;margin:0 0 8px}'
    + 'p{font-size:13px;line-height:1.6;color:#5f5e5a;margin:0}'
    + '</style></head><body><div class="box"><div class="dot"></div>'
    + '<h1>' + escapeHtml(title) + '</h1><p>' + escapeHtml(detail) + '</p></div></body></html>';
}

function writeTab (tab, html) {
  try {
    tab.document.open();
    tab.document.write(html);
    tab.document.close();
  } catch (e) {
    // 窗口已被用户关闭或走到跨域，忽略即可，不影响后续跳转
  }
}

/**
 * 打开智能体。
 *
 * @param {string} code       卡片编码
 * @param {object} message    antd 的 $message
 * @param {object} options    { name, capacity }
 */
export async function openAgentTab (code, message, options) {
  const opts = options || {};
  const name = opts.name || '应用';
  const capacity = opts.capacity && !opts.capacity.stale ? opts.capacity : null;

  // 初始空白页与门户同源，浏览器会为新标签页复制门户的 sessionStorage。
  const tab = window.open('about:blank', '_blank');
  if (!tab) {
    message.error('浏览器拦截了新标签页，请允许弹窗后重试');
    return;
  }

  // 卡片快照只作提示，是否拒绝启动由平台在本次请求中判断。
  let openingDetail = '正在获取应用入口，请稍候…';
  if (capacity && capacity.state === 'full') {
    openingDetail = queueHint(capacity, name);
    message.warning(queueToast(capacity, name));
  } else if (capacity && capacity.state === 'busy') {
    openingDetail = busyMessage(capacity, name);
    message.warning(openingDetail);
  } else if (capacity && capacity.state === 'offline') {
    openingDetail = name + '的入口探测异常，正在尝试打开…';
    message.warning(openingDetail);
  }
  writeTab(tab, placeholderHtml('正在打开' + name, openingDetail, 'busy'));

  const timer = setTimeout(() => {
    if (tab.closed) return;
    writeTab(tab, placeholderHtml(
      name + '打开较慢',
      '平台还在处理启动请求。可以继续等待，也可以关闭此页，稍后从智能体中心重试。',
      'busy'));
    message.warning(name + '的启动请求响应较慢，请稍候');
  }, OPEN_TIMEOUT_MS);

  try {
    // 外部应用加载前切断 opener，保留已复制的门户会话和独立事务。
    tab.opener = null;
    const raw = await launchAgent(code);
    const data = readLaunch(raw);
    if (tab.closed) {
      return;
    }
    if (!data) {
      // 后端通常已经给了可读原因（例如「登录状态已失效」），别用笼统文案盖掉它
      const reason = pickErrorDesc(raw);
      writeTab(tab, placeholderHtml(
        name + '暂时打不开',
        reason || '没有拿到有效的打开地址，请回到超市重试或联系管理员。',
        'error'));
      message.error(reason || '未取得打开地址');
      return;
    }
    if (data.action === 'begin') {
      tab.sessionStorage.setItem(AGENT_LAUNCH_STORAGE_KEY, JSON.stringify({
        launchId: data.launchId,
        state: data.state,
        code,
        ts: Date.now()
      }));
    }
    tab.location.replace(data.url);
    return true;
  } catch (e) {
    if (!tab.closed) {
      const reason = pickErrorDesc(e && e.response && e.response.data) || pickErrorDesc(e);
      writeTab(tab, placeholderHtml(
        name + '暂时打不开',
        reason || '打开失败，请返回智能体中心重试。',
        'error'));
    }
    // 具体错误由平台请求拦截器提示，这里只保证窗口里不是空白
  } finally {
    clearTimeout(timer);
  }
}
