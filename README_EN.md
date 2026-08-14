# dsh-shutdown

<!-- Hero -->
<div align="center">
  <b style="font-size: 1.15em;">One-click shutdown for DeepSeek Harness</b><br /><br />
  Settings page · double confirmation · graceful exit<br /><br />
  <b>Closing the browser no longer leaves a background process behind</b>.
</div>

<div align="center">
  🌏 <a href="./README.md"><b>中文</b></a> · <a href="./README_EN.md">English</a>
</div>

## ✨ Why

Closing the browser does **not** stop the dsh background service——it keeps holding the port and memory. This plugin adds an in-page shutdown entry, no CLI needed.

## ✨ Features

- **🖥️ Settings page**: a new "Shutdown" section at the bottom of the sidebar
- **🛡️ Double confirmation**: click "Shut down DSH service" → "Confirm / Cancel" buttons appear, preventing accidents
- **✅ Success feedback**: a green "shut down successfully" panel renders immediately (and tries to close the tab)
- **🎨 Native look**: all colors reference DSH theme tokens (`--dsw-alias-*`), light/dark adaptive

## 📦 Install

```bash
dsh plugin --profile web add <this repo / npm package>
# restart dsh web
```

## 🧠 Design notes

- Shutdown endpoint: `/_dsh/shutdown` (POST only) —— responds "shutting down" first, then `process.exit(0)` after 500ms
- Session logs are appended per event; exiting while idle is safe. Let an in-flight turn finish first
- Browsers only allow scripts to close windows they opened——manually opened tabs keep the success panel, so the result is always visible

## 🧩 Ecosystem

Tag your own plugins with <a href="https://github.com/topics/dsh-shutdown"><code>dsh-shutdown</code></a> to join the ecosystem. PRs welcome.

## 📄 License

[MIT](./LICENSE)
