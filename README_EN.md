# dsh-shutdown

<!-- Hero -->
<div align="center">
  <b style="font-size: 1.15em;">One-click shutdown / restart for DeepSeek Harness</b><br /><br />
  Settings page · double confirmation · graceful exit / auto restart<br /><br />
  <b>Closing the browser no longer leaves a background process behind, and you can restart with one click</b>.
</div>

<div align="center">
  🌏 <a href="./README.md"><b>中文</b></a> · <a href="./README_EN.md">English</a>
</div>

## ✨ Why

Closing the browser does **not** stop the dsh background service——it keeps holding the port and memory. This plugin adds an in-page shutdown/restart entry, no CLI needed.

## ✨ Features

- **🖥️ Settings page**: a new "Service Control" section at the bottom of the sidebar
- **🛡️ Double confirmation**: click "Shut down" or "Restart" → "Confirm / Cancel" buttons appear, preventing accidents
- **✅ Success feedback**: a green "shut down successfully / restarting" panel renders immediately (and tries to close the tab)
- **🔁 Auto restart**: the restart request makes the host process exit with a special code; the `launcher/dsh-web.ps1` launcher catches it (root `dsh-web.cmd`/`dsh-web.ps1` are shortcuts) and relaunches `dsh web`
- **🎨 Native look**: all colors reference DSH theme tokens (`--dsw-alias-*`), light/dark adaptive

## 📦 Install

```bash
dsh plugin --profile web add <this repo / npm package>
# restart dsh web
```

## 🧠 Design notes

- Shutdown endpoint: `/_dsh/shutdown` (POST only) —— responds "shutting down" first, then `process.exit(0)` after 500ms
- Restart endpoint: `/_dsh/restart` (POST only) —— responds "restarting" first, then exits with code 42 after 500ms; `dsh-web.ps1` catches that code and relaunches `dsh web`
- Session logs are appended per event; exiting while idle is safe. Let an in-flight turn finish first
- Browsers only allow scripts to close windows they opened——manually opened tabs keep the success panel, so the result is always visible

## 🧩 Ecosystem

Tag your own plugins with <a href="https://github.com/topics/dsh-shutdown"><code>dsh-shutdown</code></a> to join the ecosystem. PRs welcome.

## 📄 License

[MIT](./LICENSE)
