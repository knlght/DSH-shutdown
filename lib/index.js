/**
 * dsh-shutdown — DeepSeek Harness 关机插件（Host 半部）。
 *
 * 提供 `/_dsh/shutdown` 端点：收到 POST 后先返回确认响应（让浏览器
 * 拿到"正在关闭"的反馈），500ms 后优雅退出宿主进程。会话日志为逐事件
 * 落盘，空闲时退出安全；正在进行的 turn 请等待其完成后再关闭。
 * @module dsh-shutdown
 */
export const name = 'dsh-shutdown';
export const inject = [];

const EXIT_DELAY_MS = 500;

/** Plugin 入口。 */
export async function apply(ctx) {
  ctx.inject(['webServer'], (webCtx) => {
    const disposeRoute = webCtx.webServer.register({
      kind: 'exact',
      path: '/_dsh/shutdown',
      handler: (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.setHeader('Content-Type', 'application/json; charset=utf-8');
          res.end(JSON.stringify({ ok: false, error: 'method-not-allowed' }));
          return;
        }
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: true, message: '正在关闭 DSH 服务' }));
        // 留出响应送达浏览器的时间，再退出进程
        setTimeout(() => {
          process.exit(0);
        }, EXIT_DELAY_MS);
      },
    });
    return () => {
      disposeRoute();
    };
  });
}
