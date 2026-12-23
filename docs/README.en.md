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
| DeepSeek Harness | Desktop and Web hosts verified on 0.3.0-rc.4. Other versions are unverified |
| Storage | JSONL with a separate directory per session. SQLite, shared directories and directory links are unsupported |

## Choose where to install

Windows Desktop uses **`desktop`**. The browser version uses **`web`**. Installing into one profile does not enable the plugin in the other. Follow the instructions for the app you use.

[View the npm package](https://www.npmjs.com/package/@jinghaow_npm/dsh-session-recycle-bin). Keep the `@jinghaow_npm/` prefix. A different publisher owns the unscoped npm package.

**Already installed?** Back up sessions and the recycle bin. Check the installed plugins in the target app. Our older ZIP uses the name `dsh-session-recycle-bin` and shares a plugin ID with the scoped package. Verify its origin and uninstall the old plugin before switching to npm. Stop if you cannot identify it. Do not enable both copies or delete session directories.

## Windows Desktop

### Install

1. Launch DeepSeek Harness at least once to initialize `desktop`. Open **Application → Manage dsh Command…**, install or repair the Desktop command and note its path.
2. Let active tasks finish and choose **Application → Exit**. Open a new PowerShell window and run `Get-Command dsh -All` to check the path. The standalone CLI rejects `desktop`. If another command takes precedence, replace the initial `dsh` on each line with `& "full path to the Desktop command"`.
3. With Desktop fully closed, run these lines separately. The second prints the package name and version.

```powershell
dsh plugin --profile desktop add @jinghaow_npm/dsh-session-recycle-bin@latest --registry=https://registry.npmjs.org/
dsh plugin --profile desktop list @jinghaow_npm/dsh-session-recycle-bin --depth 0
```

### Update and reload

- **Update** — Exit Desktop and repeat both lines. The first installs the latest version and the second checks it.
- **Reload** — Reopen DeepSeek Harness from the Start menu and look for **Recycle bin** at the bottom of the sidebar. Desktop needs no separate Web service. Do not rely on `Ctrl+Shift+R` to restart its host.
- **Without a CLI** — Open **Plugins → Add plugin → Install a third-party plugin**. Enter `@jinghaow_npm/dsh-session-recycle-bin@latest` and select `https://registry.npmjs.org/` as the registry. Install, exit and reopen the app. These menu steps reflect the bundled documentation and were not tested end to end.

## DSH Web in a browser

### Install

On the computer running DSH Web, use the same account and `DSH_HOME`. Save your work, stop the Web service and run these lines separately in PowerShell.

```powershell
dsh plugin --profile web add @jinghaow_npm/dsh-session-recycle-bin@latest --registry=https://registry.npmjs.org/
dsh plugin --profile web list @jinghaow_npm/dsh-session-recycle-bin --depth 0
```

### Update and reload

- **Update** — Stop the Web service, repeat both lines and check the version.
- **Reload** — Restart the service as usual (default command `dsh --profile web`) and open the new startup URL. Press `Ctrl+Shift+R` in the browser and check for **Recycle bin** at the bottom of the sidebar. Refreshing the page alone does not restart the host.

## Ask an agent to install it

Send this to an agent with terminal access. If the agent runs inside the target DSH instance, use an external terminal for shutdown and installation.

```text
Ask whether I use Windows Desktop (desktop) or the browser (web). Check the target profile for older or conflicting plugins. Ask before resolving conflicts or closing the app. For Desktop use its bundled dsh command. Install @jinghaow_npm/dsh-session-recycle-bin@latest from https://registry.npmjs.org/ in the selected profile only. Verify the version and explain how to reload and check the sidebar.
```

## Optional ZIP installation

Download `dsh-session-recycle-bin-0.3.0-rc.4.zip` from the [GitHub release](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/tag/v0.3.0-rc.4). Extract it to a permanent folder named `dsh-session-recycle-bin` containing `package.json` and `index.js` at its root. Enter its absolute path in **Install a third-party plugin** in the target app. Keep the folder and reload as described above. Choose either ZIP or npm.

## Test the installation

1. Create a disposable session, send “Recycle bin test 123”, wait for the reply and pin it.
2. Move it to the recycle bin. Check that it leaves the workspace list and that its title and workspace appear in the bin.
3. Restore it and check the message, workspace and pin. To test permanent deletion, move only this disposable session back to the bin and confirm **Delete permanently**.

Tested on Windows with DSH 0.3.0-rc.4 in isolated profiles. Both hosts passed npm installation, repeat installation, an update from a simulated older local package and a host restart. The authenticated recycle bin endpoint returned HTTP 200. Desktop also passed migration from the legacy ZIP to npm. Full desktop window relaunch, cancellation during generation and upgrades between two published npm versions remain untested. Run `npm run check` for syntax checks.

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
