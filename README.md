# dsh-shutdown

<!-- Hero -->
<div align="center">
  <b style="font-size: 1.15em;">一键关闭 / 重启 DSH 服务</b><br /><br />
  Settings「服务开关」页 · 二次确认 · 优雅退出 / 自动重启<br /><br />
  <b>关掉浏览器不再留下后台进程，也能一键重启服务</b>。
</div>

<div align="center">
  🌏 <a href="./README.md"><b>中文</b></a> · <a href="./README_EN.md">English</a>
</div>

## ✨ 为什么需要

关闭浏览器**不会**结束 dsh 的后台服务进程——服务继续占用端口与内存。本插件在页面内提供一键关机/重启入口，无需命令行。

## ✨ 功能一览

- **🖥️ Settings「服务开关」页**：侧栏最底部新增「服务开关」页签
- **🛡️ 二次确认**：点「关闭 DSH 服务」或「重启 DSH 服务」→ 出现「确认 / 取消」双按钮，防误触
- **✅ 成功反馈**：确认后页面立即显示绿色「关闭成功 / 重启中」面板（并尝试自动关闭标签页）
- **🔁 自动重启**：重启请求会让宿主进程以特殊退出码退出，由 `launcher/dsh-web.ps1` 启动脚本捕获后自动重新拉起（根目录 `dsh-web.cmd`/`dsh-web.ps1` 为快捷入口）
- **🎨 原生风格**：按钮与配色全部引用 DSH 主题 token（`--dsw-alias-*`），明暗自适应

## 📦 安装

```bash
dsh plugin --profile web add <本仓库 / npm 包名>
# 重启 dsh web 生效
```

## 🧠 设计要点

- 关机端点：`/_dsh/shutdown`（仅 POST）——服务先返回「正在关闭」响应，500ms 后 `process.exit(0)` 优雅退出
- 重启端点：`/_dsh/restart`（仅 POST）——服务先返回「正在重启」响应，500ms 后以退出码 42 退出；`dsh-web.ps1` 检测到该退出码会自动重新启动 `dsh web`
- 会话日志为逐事件落盘，空闲时退出安全；正在进行的对话请等待其完成后再操作
- 浏览器安全策略下脚本只能关闭自己打开的窗口——手动打开的标签页会保留成功面板，两种情况下你都能确认结果

## 🧩 生态

打上 <a href="https://github.com/topics/dsh-shutdown"><code>dsh-shutdown</code></a> topic 的插件可接入同一生态。欢迎通过 PR 改进本插件。

## 📄 许可

[MIT](./LICENSE)
