window.__ModuleLoader__.load({ id: "dsh-shutdown", factory: (require) => {
var module = { exports: {} }; var exports = module.exports;
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.apply = apply;

/**
 * dsh-shutdown 浏览器半部：Settings「关机」页面。
 * 确认模式：点「关闭 DSH 服务」→ 出现「确认关闭 / 取消」双按钮；
 * 确认后请求关机并渲染成功面板。样式引用 DSH 主题 token。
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
  const [confirmOpen, setConfirmOpen] = react_1.useState(false);
  const [closing, setClosing] = react_1.useState(false);
  const [done, setDone] = react_1.useState(false);
  const [error, setError] = react_1.useState(null);

  function handleCancel() {
    setConfirmOpen(false);
    setError(null);
  }

  async function handleConfirm() {
    if (closing) return;
    setClosing(true);
    setError(null);
    try {
      const res = await fetch('/_dsh/shutdown', {
        method: 'POST',
        headers: { accept: 'application/json' },
      });
      const body = await res.json();
      if (body && body.ok) {
        setDone(true);
        // 尝试关闭标签页（仅对脚本打开的窗口生效，手动打开的标签页静默失败）
        window.setTimeout(function () { try { window.close(); } catch (e) { /* 忽略 */ } }, 800);
        return;
      }
      setError(String((body && body.error) || '关机请求失败'));
      setClosing(false);
      setConfirmOpen(false);
    } catch (e) {
      // 进程可能已退出导致 fetch 失败——这其实意味着关机成功
      setDone(true);
    }
  }

  if (done) {
    const okTitle = react_1.createElement('h3', { className: 'sd-title' }, '关机');
    const okLine = react_1.createElement(
      'div',
      { className: 'sd-ok' },
      '✅ 关闭成功——DSH 服务已退出。'
    );
    const okDesc = react_1.createElement(
      'div',
      { className: 'sd-sub' },
      '本标签页可以安全关闭。如需再次使用，请重新启动 dsh web。'
    );
    return react_1.createElement('div', { className: 'sd-root' }, okTitle, okLine, okDesc);
  }

  const title = react_1.createElement('h3', { className: 'sd-title' }, '关机');
  const desc = react_1.createElement(
    'div',
    { className: 'sd-sub' },
    '关闭 DSH 服务进程。关闭后需要重新启动 dsh web 才能继续使用。'
  );

  const errLine = error
    ? react_1.createElement('div', { className: 'sd-err' }, '错误：' + error)
    : null;

  if (confirmOpen) {
    const confirmLine = react_1.createElement(
      'div',
      { className: 'sd-confirm' },
      '确定要关闭 DSH 服务吗？正在进行的对话将被中断。'
    );
    const confirmBtn = react_1.createElement(
      'button',
      { className: 'sd-btn sd-btn-danger', onClick: handleConfirm, disabled: closing },
      closing ? '正在关闭…' : '确认关闭'
    );
    const cancelBtn = react_1.createElement(
      'button',
      { className: 'sd-btn sd-btn-plain', onClick: handleCancel, disabled: closing },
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
    { className: 'sd-btn sd-btn-danger', onClick: function () { setConfirmOpen(true); } },
    '关闭 DSH 服务'
  );

  return react_1.createElement(
    'div',
    { className: 'sd-root' },
    title,
    desc,
    shutdownBtn,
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

  slots.inject('settings.section', () => slots.register(
    { name: 'settings.section', id: 'dsh-shutdown', order: 999, label: () => '关机' },
    () => react_1.createElement(ShutdownSection, null)
  ));

  ctx.effect(() => () => {
    if (styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
  }, NS + ':css');
}

return module.exports; } });
