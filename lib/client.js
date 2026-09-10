window.__ModuleLoader__.load({ id: "dsh-shutdown", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.apply = apply;

/**
 * dsh-shutdown 浏览器半部：Settings「服务开关」页面。
 * 支持「关闭 DSH 服务」和「重启 DSH 服务」两个操作；
 * 都使用相同的确认模式：点击操作 → 出现「确认 / 取消」双按钮。
 * 确认后请求对应端点并渲染成功面板。样式引用 DSH 主题 token。
 */
const react_1 = require("react");

const NS = 'shutdown';
const CSS = '' +
  '.sd-root{display:flex;flex-direction:column;gap:12px;color:var(--dsw-alias-label-primary);font-size:14px}' +
  '.sd-title{font-size:16px;font-weight:600;margin:0}' +
  '.sd-sub{color:var(--dsw-alias-label-secondary);font-size:12px}' +
  '.sd-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}' +
  '.sd-btn{padding:8px 18px;border-radius:6px;cursor:pointer;font-size:13px;background:transparent}' +
  '.sd-btn:disabled{opacity:0.5;cursor:not-allowed}' +
  '.sd-btn-danger{border:1px solid var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}' +
  '.sd-btn-danger:hover:not(:disabled){background:var(--dsw-alias-bg-layer-2)}' +
  '.sd-btn-plain{border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}' +
  '.sd-btn-plain:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}' +
  '.sd-confirm{color:var(--dsw-alias-label-secondary);font-size:13px}' +
  '.sd-ok{color:var(--dsw-alias-state-success-primary);font-weight:600}' +
  '.sd-err{color:var(--dsw-alias-state-error-primary)}';

function ShutdownSection() {
  const [action, setAction] = react_1.useState(null); // 'shutdown' | 'restart' | null
  const [busy, setBusy] = react_1.useState(false);
  const [done, setDone] = react_1.useState(null); // 'shutdown' | 'restart' | null
  const [error, setError] = react_1.useState(null);

  function handleCancel() {
    setAction(null);
    setError(null);
  }

  async function handleConfirm() {
    if (busy) return;
    const currentAction = action;
    setBusy(true);
    setError(null);
    const path = currentAction === 'restart' ? '/_dsh/restart' : '/_dsh/shutdown';
    let res;
    try {
      res = await fetch(path, {
        method: 'POST',
        headers: { accept: 'application/json' },
      });
    } catch (e) {
      // 只有网络层失败才说明进程已经退出——这恰恰意味着操作成功。
      // 注意范围：响应解析失败不走这条分支，否则 500 错误页会被误报成「关闭成功」。
      setDone(currentAction);
      return;
    }

    let body = null;
    try {
      body = await res.json();
    } catch (e) {
      body = null; // 非 JSON 响应（错误页等）：按失败处理
    }

    if (res.ok && body && body.ok) {
      setDone(currentAction);
      // 尝试关闭标签页（仅对脚本打开的窗口生效，手动打开的标签页静默失败）
      window.setTimeout(function () { try { window.close(); } catch (e) { /* 忽略 */ } }, 800);
      return;
    }

    const fallback = currentAction === 'restart' ? '重启请求失败' : '关机请求失败';
    setError(String((body && body.error) || ('HTTP ' + res.status + '：' + fallback)));
    setBusy(false);
    setAction(null);
  }

  if (done) {
    const isRestart = done === 'restart';
    const okTitle = react_1.createElement('h3', { className: 'sd-title' }, isRestart ? '重启' : '关机');
    const okLine = react_1.createElement(
      'div',
      { className: 'sd-ok' },
      isRestart ? '✅ 重启中——DSH 服务正在重新启动。' : '✅ 关闭成功——DSH 服务已退出。'
    );
    const okDesc = react_1.createElement(
      'div',
      { className: 'sd-sub' },
      isRestart ? '稍后请刷新本页面以连接新的 DSH 服务。' : '本标签页可以安全关闭。如需再次使用，请重新启动 dsh web。'
    );
    return react_1.createElement('div', { className: 'sd-root' }, okTitle, okLine, okDesc);
  }

  const title = react_1.createElement('h3', { className: 'sd-title' }, '服务开关');
  const desc = react_1.createElement(
    'div',
    { className: 'sd-sub' },
    '关闭或重启 DSH 服务进程。重启后请稍等片刻再刷新页面。'
  );

  const errLine = error
    ? react_1.createElement('div', { className: 'sd-err' }, '错误：' + error)
    : null;

  if (action) {
    const isRestart = action === 'restart';
    const confirmLine = react_1.createElement(
      'div',
      { className: 'sd-confirm' },
      isRestart ? '确定要重启 DSH 服务吗？正在进行的对话将被中断。' : '确定要关闭 DSH 服务吗？正在进行的对话将被中断。'
    );
    const confirmBtn = react_1.createElement(
      'button',
      { className: 'sd-btn sd-btn-danger', onClick: handleConfirm, disabled: busy },
      busy ? (isRestart ? '正在重启…' : '正在关闭…') : (isRestart ? '确认重启' : '确认关闭')
    );
    const cancelBtn = react_1.createElement(
      'button',
      { className: 'sd-btn sd-btn-plain', onClick: handleCancel, disabled: busy },
      '取消'
    );
    const btnRow = react_1.createElement('div', { className: 'sd-row' }, confirmBtn, cancelBtn);
    return react_1.createElement(
      'div',
      { className: 'sd-root' },
      title,
      desc,
      confirmLine,
      btnRow,
      errLine
    );
  }

  const shutdownBtn = react_1.createElement(
    'button',
    { className: 'sd-btn sd-btn-danger', onClick: function () { setAction('shutdown'); } },
    '关闭 DSH 服务'
  );
  const restartBtn = react_1.createElement(
    'button',
    { className: 'sd-btn sd-btn-plain', onClick: function () { setAction('restart'); } },
    '重启 DSH 服务'
  );
  const btnRow = react_1.createElement('div', { className: 'sd-row' }, shutdownBtn, restartBtn);

  return react_1.createElement(
    'div',
    { className: 'sd-root' },
    title,
    desc,
    btnRow,
    errLine
  );
}

function apply(ctx) {
  const slots = ctx.get('slots');
  if (slots === undefined) return;

  const styleEl = document.createElement('style');
  styleEl.setAttribute('data-dsh-plugin', NS);
  styleEl.textContent = CSS;
  document.head.appendChild(styleEl);

  const offSlot = slots.inject('settings.section', () => slots.register(
    { name: 'settings.section', id: 'dsh-shutdown', order: 999, label: () => '服务开关' },
    () => react_1.createElement(ShutdownSection, null)
  ));

  ctx.effect(() => () => {
    // slots.inject 返回 disposer，必须调用——否则插件卸载 / 热重载后设置页会残留条目
    if (typeof offSlot === 'function') offSlot();
    if (styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
  }, NS + ':css');
}

return module.exports; } });