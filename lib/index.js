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