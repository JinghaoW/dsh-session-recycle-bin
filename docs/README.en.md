# DSH Session Recycle Bin

[简体中文](../README.md) · [繁體中文](README.zh-Hant.md) · **English**

[![npm](https://img.shields.io/npm/v/@jinghaow_npm/dsh-session-recycle-bin/latest?style=flat-square&logo=npm)](https://www.npmjs.com/package/@jinghaow_npm/dsh-session-recycle-bin) [![GitHub Release](https://img.shields.io/badge/GitHub%20Release-2367ba?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/latest) [![Download ZIP](https://img.shields.io/badge/Download%20ZIP-168356?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/download/v0.3.0-rc.4/dsh-session-recycle-bin-0.3.0-rc.4.zip) [![Comments](https://img.shields.io/badge/Comments-7050ac?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/discussions) [![Disclaimer](https://img.shields.io/badge/Disclaimer-566476?style=flat-square)](DISCLAIMER.md) [![License](https://img.shields.io/badge/License-3f5065?style=flat-square)](../LICENSE) [![Security](https://img.shields.io/badge/Security-a33434?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/security/policy)

⭐ If you like this plugin, please [star the project on GitHub](https://github.com/JinghaoW/dsh-session-recycle-bin)!

## What is it?

A Windows plugin for DeepSeek Harness (DSH) that lets you remove sessions from the sidebar and bring them back later. The recycle bin lists recent removals first and shows each session’s workspace and size.

**Move** → Open **…** beside a session → **Move to recycle bin…** → Review and confirm.

**Restore** → Open **Recycle bin** at the bottom of the sidebar → Choose a session → **Restore**. The plugin refuses to overwrite an existing directory.

![Select a session, choose Move to recycle bin, confirm safe exit, then restore or permanently delete the session from the recycle bin.](session-recycle-bin-workflow.en.png)

## Supported versions

| Component | Support |
|---|---|
| OS | **Windows only**. macOS and Linux are unsupported |
| Plugin | [v0.3.0-rc.4 installer ZIP](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/tag/v0.3.0-rc.4) |
| DeepSeek Harness | Storage and workspace services verified on 0.3.0-rc.4. Other versions are unverified |
| Storage | JSONL with a separate directory per session. SQLite, shared directories and directory links are unsupported |

The plugin now follows the DSH version. The previous v1.0.0 used a different numbering scheme. If automatic updates skip this version, back up your sessions and install the ZIP manually.

## Ask an agent to install it (recommended)

[View the package on npm](https://www.npmjs.com/package/@jinghaow_npm/dsh-session-recycle-bin). If dsh is unavailable, use the ZIP below. Keep the @jinghaow_npm/ prefix. The unscoped package belongs to another publisher.

```text
Install the latest @jinghaow_npm/dsh-session-recycle-bin in my DSH web profile using the official npm registry https://registry.npmjs.org/. Check for older or conflicting plugins first and ask me before resolving conflicts. Verify the installed version and configuration, then tell me how to reload DSH Web.
```

## Install and update manually

Run these commands in PowerShell with the DSH CLI available. Repeat the first command to update.

```powershell
dsh plugin --profile web add @jinghaow_npm/dsh-session-recycle-bin@latest --registry=https://registry.npmjs.org/
dsh plugin --profile web list @jinghaow_npm/dsh-session-recycle-bin --depth 0
```

The second command should show the package name and version. Restart DSH Web, press Ctrl+Shift+R in the browser and look for Recycle bin at the bottom of the sidebar. Back up existing sessions and avoid enabling two copies.

## Install from ZIP

1. Download `dsh-session-recycle-bin-0.3.0-rc.4.zip` from [GitHub Releases](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/latest) and extract it to a folder you plan to keep.
2. In DSH, open **Plugins → Add plugin** and select the folder containing both `package.json` and `index.js`.
3. Refresh the page and look for **Recycle bin** at the bottom of the sidebar. Back up important sessions before first use.

## Test the installation

1. Create a disposable session, send “Recycle bin test 123”, wait for the reply and pin it.
2. Move it to the recycle bin. Check that it leaves the workspace list and that its title and workspace appear in the bin.
3. Restore it and check the message, workspace and pin. To test permanent deletion, move only this disposable session back to the bin and confirm **Delete permanently**.

Before v1.0.0, 28 automated tests passed. A separate runtime check verified archive state after restarting the storage and workspace services. The desktop UI, cancellation during generation and a full app restart remain unverified. Developers can run `npm run check` for syntax checks.

## Project structure

| File | Purpose |
|---|---|
| `client.js` | Sidebar, session menu and confirmation dialogs |
| `index.js` · `lib/session-bin.js` | Host requests, log moves, restoration and cleanup |
| `package.json` · `cordis.patch.yml` | Plugin metadata and loading configuration |
| `locale/` · `icon.svg` | Plugin manager labels and icon |
| [Plugin details](DETAIL.md) · [Configuration and troubleshooting](../readme.txt) | Directory and timeout settings in Simplified Chinese |

## Risks and security reporting

- The plugin moves the entire session directory and requests a stop for related tasks. Restoring logs does not restart those tasks. **Permanent deletion cannot be undone.**
- The default bin is `%USERPROFILE%\.dsh\session-recycle-bin`. If set, `DSH_HOME` replaces the default root. After an interruption, stop writes, back up the original directory and the bin, and keep any `.staging-*` directories.
- [Leave a comment in Discussions](https://github.com/JinghaoW/dsh-session-recycle-bin/discussions) or [report a general issue](https://github.com/JinghaoW/dsh-session-recycle-bin/issues). Pull requests are disabled.
- For unauthorized access, disclosure or unintended deletion, read the [security policy](../SECURITY.md) and [report privately](https://github.com/JinghaoW/dsh-session-recycle-bin/security/advisories/new). Keep conversations, local paths and tokens out of public posts.
