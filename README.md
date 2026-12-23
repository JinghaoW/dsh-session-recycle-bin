# DSH 会话回收站

**简体中文** · [繁體中文](docs/README.zh-Hant.md) · [English](docs/README.en.md)

[![GitHub Release](https://img.shields.io/badge/GitHub%20Release-2367ba?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/latest) [![下载 ZIP](https://img.shields.io/badge/%E4%B8%8B%E8%BD%BD%20ZIP-168356?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/download/v0.3.0-rc.4/dsh-session-recycle-bin-0.3.0-rc.4.zip) [![留言](https://img.shields.io/badge/%E7%95%99%E8%A8%80-7050ac?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/discussions) [![声明](https://img.shields.io/badge/%E5%A3%B0%E6%98%8E-566476?style=flat-square)](docs/DISCLAIMER.md) [![License](https://img.shields.io/badge/License-3f5065?style=flat-square)](LICENSE) [![Security](https://img.shields.io/badge/Security-a33434?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/security/policy)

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
| DeepSeek Harness | 已验证 0.3.0-rc.4 的存储和工作区服务，其他版本尚未验证 |
| 会话存储 | 每个会话独占目录的 JSONL。暂不支持 SQLite、共享目录或目录链接 |

插件版本号现与 DSH 同步。旧版 v1.0.0 使用不同的编号方式。若自动更新跳过此版本，请先备份会话，再手动安装 ZIP。

## 手动安装

1. 从 [GitHub Releases](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/latest) 下载 `dsh-session-recycle-bin-0.3.0-rc.4.zip`，解压到固定目录。
2. 在 DSH 打开 **插件 → 添加插件**，选择同时包含 `package.json` 和 `index.js` 的文件夹。
3. 刷新页面，检查侧栏底部是否出现 **回收站**。首次使用前请备份重要会话。

## 让 DeepSeek 帮你安装

先解压安装包。把下面的示例路径换成实际路径，复制到已启用 `plugin_manager` 的 DSH 会话中。

> 请检查 `C:\DSH-Plugins\session-recycle-bin` 里的 package.json，确认包名为 dsh-session-recycle-bin。用 plugin_manager 的 list_bundles 检查是否已安装。若未安装，用 install_bundle 安装这个本地目录，再核对安装结果。遇到权限或构建脚本提示时先询问我。请勿删除或移动现有会话。

如果会话没有插件管理权限，请按上面的手动步骤安装。

## 如何测试

1. 新建临时会话，发送“回收站测试 123”，等回复完成后置顶。
2. 将它移入回收站。确认它从工作区列表消失，并在回收站核对标题和工作区。
3. 恢复后检查消息、工作区和置顶状态。若要验证永久删除，只对这条临时会话再次移入并二次确认删除。

v1.0.0 发布前通过 28 项自动化测试。真实运行时还验证了服务重启后的归档状态。桌面界面、生成中取消和完整应用重启尚未实测。开发者可用 `npm run check` 检查语法。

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
