/**
 * dsh-shutdown — DeepSeek Harness 关机插件（Host 半部）。
 *
 * 提供 `/_dsh/shutdown` 与 `/_dsh/restart` 端点：收到 POST 后先返回确认响应
 * （让浏览器拿到"正在关闭/重启"的反馈），500ms 后退出宿主进程。
 * 关闭使用退出码 0；重启使用特殊退出码 42，由外部启动脚本捕获后自动重新拉起。
 * 会话日志为逐事件落盘，空闲时退出安全；正在进行的 turn 请等待其完成后再操作。
 * @module dsh-shutdown
 */
export const name = 'dsh-shutdown';
export const inject = [];

const EXIT_DELAY_MS = 500;
const RESTART_EXIT_CODE = 42;

/**
 * 判断请求是否来自本机同源页面（CSRF 守卫）。
 *
 * 关机会终止整个服务，是破坏性最强的动作。任意网页都能向
 * http://127.0.0.1:3080/_dsh/shutdown 发一个「简单 POST」，浏览器不会为此做预检，
 * 所以端点自身必须把关：浏览器发 POST 一定会带 Origin，凡带外部 Origin 的一律拒绝；
 * 无 Origin 的请求（curl、启动脚本）不是浏览器发起的，放行。
 */
const LOOPBACK_HOSTS = ['127.0.0.1', 'localhost', '::1', '[::1]'];

function isTrustedOrigin(req) {
  const origin = req.headers && req.headers.origin;
  if (origin === undefined || origin === null || origin === '') return true;
  let parsed;
  try {
    parsed = new URL(origin);
  } catch {
    return false; // Origin 无法解析：保守拒绝
  }
  if (LOOPBACK_HOSTS.includes(parsed.hostname)) return true;
  // 通过局域网 IP / 自定义主机名访问（dsh web --host 0.0.0.0）时，
  // Origin 与 Host 头一致即视为同源；不一致则说明是伪造的同源声明。
  const host = req.headers && req.headers.host;
  return typeof host === 'string' && host !== '' && parsed.host === host;
}

/** 通用动作端点注册。 */
function registerAction(webServer, path, message, exitCode) {
  return webServer.register({
    kind: 'exact',
    path,
    handler: (req, res) => {
      if (req.method !== 'POST') {
        res.statusCode = 405;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: false, error: 'method-not-allowed' }));
        return;
      }
      if (!isTrustedOrigin(req)) {
        res.statusCode = 403;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: false, error: 'cross-origin-forbidden' }));
        return;
      }
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ ok: true, message }));
      // 留出响应送达浏览器的时间，再退出进程
      setTimeout(() => {
        process.exit(exitCode);
      }, EXIT_DELAY_MS);
    },
  });
}

/** Plugin 入口。 */
export async function apply(ctx) {
  ctx.inject(['webServer'], (webCtx) => {
    const disposers = [
      registerAction(webCtx.webServer, '/_dsh/shutdown', '正在关闭 DSH 服务', 0),
      registerAction(webCtx.webServer, '/_dsh/restart', '正在重启 DSH 服务', RESTART_EXIT_CODE),
    ];
    return () => {
      for (const dispose of disposers) dispose();
    };
  });
}