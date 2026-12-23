# DSH 会话回收站

**简体中文** · [繁體中文](docs/README.zh-Hant.md) · [English](docs/README.en.md)

[![npm](https://img.shields.io/npm/v/@jinghaow_npm/dsh-session-recycle-bin/latest?style=flat-square&logo=npm)](https://www.npmjs.com/package/@jinghaow_npm/dsh-session-recycle-bin) [![GitHub Release](https://img.shields.io/badge/GitHub%20Release-2367ba?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/latest) [![下载 ZIP](https://img.shields.io/badge/%E4%B8%8B%E8%BD%BD%20ZIP-168356?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/download/v0.3.0-rc.4/dsh-session-recycle-bin-0.3.0-rc.4.zip) [![留言](https://img.shields.io/badge/%E7%95%99%E8%A8%80-7050ac?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/discussions) [![声明](https://img.shields.io/badge/%E5%A3%B0%E6%98%8E-566476?style=flat-square)](docs/DISCLAIMER.md) [![License](https://img.shields.io/badge/License-3f5065?style=flat-square)](LICENSE) [![Security](https://img.shields.io/badge/Security-a33434?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/security/policy)

⭐ 如果你喜欢这个插件，欢迎给 [这个项目](https://github.com/JinghaoW/dsh-session-recycle-bin) 点个 Star！

## 这个插件能做什么？

在 Windows 版 DeepSeek Harness（DSH）中，把暂时不用的会话移出侧栏，日后从回收站恢复。回收站按移入时间列出会话，显示原工作区和占用空间。确认不再需要时，可以永久删除。

**移入** → 会话行的 **…** → **移入回收站…** → 阅读提示并确认。

**恢复** → 侧栏底部的 **回收站** → 选择条目 → **恢复**。原目录已存在时，插件会拒绝覆盖。

![选择会话，点击「移入回收站」，确认安全退出，然后在回收站中恢复或永久删除会话。](docs/session-recycle-bin-workflow.png)

## 支持版本

| 项目 | 支持范围 |
|---|---|
| 操作系统 | **仅 Windows**。暂不支持 macOS 和 Linux |
| 插件 | [v0.3.0-rc.4 安装包](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/tag/v0.3.0-rc.4) |
| DeepSeek Harness | 已验证 0.3.0-rc.4 的 Desktop 与 Web 宿主，其他版本尚未验证 |
| 会话存储 | 每个会话独占目录的 JSONL。暂不支持 SQLite、共享目录或目录链接 |

## 先选择安装位置

Windows 桌面版用 **`desktop`**，浏览器版用 **`web`**。两者独立，装到 Web 不会让桌面版出现回收站。只需按你使用的版本操作。

[查看 npm 包](https://www.npmjs.com/package/@jinghaow_npm/dsh-session-recycle-bin) · 请保留 `@jinghaow_npm/` 前缀。无前缀的同名 npm 包由另一位作者发布。

**已有旧版？** 先备份会话和回收站，检查目标环境的「插件 → 已安装插件」。本项目旧 ZIP 的包名是 `dsh-session-recycle-bin`，与新版共用插件 ID。确认来源后，先卸载旧插件再切换到 npm。不要同时启用两份，也不要删除会话目录。若来源不明，先停止操作。

## Windows 桌面版

### 安装

1. 至少启动一次 DeepSeek Harness，让应用初始化 `desktop`。在 **应用 → 管理 dsh 命令…** 安装或修复 Desktop 命令，记下显示的路径。
2. 等任务结束，选择 **应用 → 退出**。打开新的 PowerShell，运行 `Get-Command dsh -All`，核对实际路径。普通 CLI 会拒绝管理 `desktop`。若命令冲突，用 `& "Desktop 命令的实际完整路径"` 替换下方每行开头的 `dsh`。
3. 在应用完全退出后逐行运行。第二行应列出包名和版本。

```powershell
dsh plugin --profile desktop add @jinghaow_npm/dsh-session-recycle-bin@latest --registry=https://registry.npmjs.org/
dsh plugin --profile desktop list @jinghaow_npm/dsh-session-recycle-bin --depth 0
```

### 更新与重新加载

- **更新**：完全退出桌面版，重新执行上面两行。第一行获取最新版，第二行核对版本。
- **重新加载**：从开始菜单重新打开 DeepSeek Harness，查看侧栏底部的「回收站」。桌面版无需启动 Web 服务，也不要依赖 `Ctrl+Shift+R` 重新加载宿主。
- **没有 CLI**：在 **插件 → 添加插件 → 安装第三方插件** 输入 `@jinghaow_npm/dsh-session-recycle-bin@latest`，安装源选 `https://registry.npmjs.org/`。按提示安装后退出并重新打开应用。此处依据桌面版菜单和内置说明，未实测完整点击流程。

## DSH Web 浏览器版

### 安装

在运行 DSH Web 的电脑上，使用同一账户和 `DSH_HOME`。先保存工作并停止 Web 服务，再在 PowerShell 逐行运行。

```powershell
dsh plugin --profile web add @jinghaow_npm/dsh-session-recycle-bin@latest --registry=https://registry.npmjs.org/
dsh plugin --profile web list @jinghaow_npm/dsh-session-recycle-bin --depth 0
```

### 更新与重新加载

- **更新**：停止 Web 服务，重复上面两行，检查输出中的版本。
- **重新加载**：用原来的启动方式重启服务（默认可用 `dsh --profile web`），打开本次启动提供的地址。在浏览器按 `Ctrl+Shift+R` 强制刷新，检查侧栏底部的「回收站」。只刷新浏览器不会重启宿主。

## 让 Agent 帮你安装

把下面的请求发给能操作本机终端的 Agent。若 Agent 正在目标 DSH 内运行，请从外部终端完成停机和安装。

```text
请先问我安装到 Windows 桌面版（desktop）还是浏览器版（web），检查目标 profile 中的旧版和同名插件。遇到冲突或需要退出应用时先询问我。桌面版使用 Desktop 自带的 dsh 命令。用官方源 https://registry.npmjs.org/ 安装 @jinghaow_npm/dsh-session-recycle-bin@latest，仅修改选定的 profile。核对版本，告诉我如何重新加载并检查侧栏入口。
```

## ZIP 安装（可选）

从 [GitHub Release](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/tag/v0.3.0-rc.4) 下载 `dsh-session-recycle-bin-0.3.0-rc.4.zip`。解压到固定文件夹 `dsh-session-recycle-bin`，确认其根目录有 `package.json` 和 `index.js`。在目标应用的「安装第三方插件」中输入该目录的绝对路径。保留该文件夹，按对应版本的步骤重新加载。ZIP 与 npm 任选一种。

## 如何测试

1. 新建临时会话，发送“回收站测试 123”，等回复完成后置顶。
2. 将它移入回收站。确认它从工作区列表消失，并在回收站核对标题和工作区。
3. 恢复后检查消息、工作区和置顶状态。若要验证永久删除，只对这条临时会话再次移入并二次确认删除。

Windows + DSH 0.3.0-rc.4 实测：两个隔离 profile 均完成 npm 安装、重复执行、从本地模拟低版本更新及宿主重启。登录后回收站列表接口返回 HTTP 200。桌面版另验证了旧 ZIP 切换到 npm。未实测完整桌面窗口重启、运行中取消或两个已发布 npm 版本之间的升级。开发者可用 `npm run check` 检查语法。

## 项目结构

| 文件 | 用途 |
|---|---|
| `client.js` | 侧栏、会话菜单和确认窗口 |
| `index.js` · `lib/session-bin.js` | 宿主请求、日志移动、恢复及清理 |
| `package.json` · `cordis.patch.yml` | 插件描述和加载配置 |
| `locale/` · `icon.svg` | 插件管理页的文字和图标 |
| [插件详情](docs/DETAIL.md) · [配置与故障处理](readme.txt) | 操作说明、目录和超时设置 |

## 风险与安全问题报告

- 插件移动整个会话目录。移入时会请求停止相关任务，恢复日志不会重启任务。**永久删除无法撤销。**
- 默认回收站在 `%USERPROFILE%\.dsh\session-recycle-bin`。设置 `DSH_HOME` 后以该目录为根。异常中断时先停止写入，备份原目录和回收站，保留 `.staging-*`。
- 欢迎在 [Discussions 留言](https://github.com/JinghaoW/dsh-session-recycle-bin/discussions) 或在 [Issues 报告普通问题](https://github.com/JinghaoW/dsh-session-recycle-bin/issues)。本项目已关闭 Pull Requests。
- 如发现越权访问、数据泄露或误删漏洞，请阅读 [安全政策](SECURITY.md) 并 [私密报告](https://github.com/JinghaoW/dsh-session-recycle-bin/security/advisories/new)。请勿公开对话、路径或令牌。
