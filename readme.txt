DSH 会话回收站 | Session Recycle Bin
====================================
dsh-session-recycle-bin 0.3.0-rc.4 · DeepSeek Harness 插件 · 仅支持 Windows

简体中文 README.md | 繁體中文 docs/README.zh-Hant.md | English docs/README.en.md
正式版 https://github.com/JinghaoW/dsh-session-recycle-bin/releases/latest
本安装包许可证 MITNC-1.0（见 LICENSE）。v1.0.0 原始安装包附带 MIT。
声明见 docs/DISCLAIMER.md，安全问题请按 SECURITY.md 私密报告。

在侧栏把工作区会话移入回收站，之后可以恢复日志或永久删除。
回收站按删除时间倒序显示标题、工作区、占用空间和宿主内存状态。

使用前请阅读
------------
建议先备份并用测试会话验证。插件直接移动整个会话目录。
已有日志须由宿主报告为 jsonl，位于 sessionsRoot/<项目>/<会话ID>/，
文件名如 session.v4.jsonl.zstd 或 session.jsonl。SQLite、共享目录、
目录链接及不符合该布局的路径不受支持。不要在会话目录内存放其他文件。
等待空闲超时或报错时，插件会中止移动并尝试恢复归档和置顶状态。

异常退出后的处理
----------------
启动时插件检查 .staging-* 临时目录。已完成移动并带有 .ready 标记、
元数据有效且无目录冲突的条目会重新出现在回收站中。未确认完成的
条目会留在磁盘上，列表中可能看不到。此时请停止写入，备份回收站
和原会话目录，查看宿主日志并核对 meta.json 与 data/。请勿自行添加
.ready、覆盖原目录或删除临时文件。跨卷复制中断后两侧都可能有数据。

先选择安装位置

Windows 桌面版用 desktop，浏览器版用 web。两者独立，装到 Web 不会让桌面版出现回收站。只需按你使用的版本操作。

查看 npm 包 https://www.npmjs.com/package/@jinghaow_npm/dsh-session-recycle-bin · 请保留 @jinghaow_npm/ 前缀。无前缀的同名 npm 包由另一位作者发布。

已有旧版？ 先备份会话和回收站，检查目标环境的「插件 → 已安装插件」。本项目旧 ZIP 的包名是 dsh-session-recycle-bin，与新版共用插件 ID。确认来源后，先卸载旧插件再切换到 npm。不要同时启用两份，也不要删除会话目录。若来源不明，先停止操作。

Windows 桌面版

安装

1. 至少启动一次 DeepSeek Harness，让应用初始化 desktop。在 应用 → 管理 dsh 命令… 安装或修复 Desktop 命令，记下显示的路径。
2. 等任务结束，选择 应用 → 退出。打开新的 PowerShell，运行 Get-Command dsh -All，核对实际路径。普通 CLI 会拒绝管理 desktop。若命令冲突，用 & "Desktop 命令的实际完整路径" 替换下方每行开头的 dsh。
3. 在应用完全退出后逐行运行。第二行应列出包名和版本。

dsh plugin --profile desktop add @jinghaow_npm/dsh-session-recycle-bin@latest --registry=https://registry.npmjs.org/
dsh plugin --profile desktop list @jinghaow_npm/dsh-session-recycle-bin --depth 0

更新与重新加载

- 更新：完全退出桌面版，重新执行上面两行。第一行获取最新版，第二行核对版本。
- 重新加载：从开始菜单重新打开 DeepSeek Harness，查看侧栏底部的「回收站」。桌面版无需启动 Web 服务，也不要依赖 Ctrl+Shift+R 重新加载宿主。
- 没有 CLI：在 插件 → 添加插件 → 安装第三方插件 输入 @jinghaow_npm/dsh-session-recycle-bin@latest，安装源选 https://registry.npmjs.org/。按提示安装后退出并重新打开应用。此处依据桌面版菜单和内置说明，未实测完整点击流程。

DSH Web 浏览器版

安装

在运行 DSH Web 的电脑上，使用同一账户和 DSH_HOME。先保存工作并停止 Web 服务，再在 PowerShell 逐行运行。

dsh plugin --profile web add @jinghaow_npm/dsh-session-recycle-bin@latest --registry=https://registry.npmjs.org/
dsh plugin --profile web list @jinghaow_npm/dsh-session-recycle-bin --depth 0

更新与重新加载

- 更新：停止 Web 服务，重复上面两行，检查输出中的版本。
- 重新加载：用原来的启动方式重启服务（默认可用 dsh --profile web），打开本次启动提供的地址。在浏览器按 Ctrl+Shift+R 强制刷新，检查侧栏底部的「回收站」。只刷新浏览器不会重启宿主。

让 Agent 帮你安装

把下面的请求发给能操作本机终端的 Agent。若 Agent 正在目标 DSH 内运行，请从外部终端完成停机和安装。

请先问我安装到 Windows 桌面版（desktop）还是浏览器版（web），检查目标 profile 中的旧版和同名插件。遇到冲突或需要退出应用时先询问我。桌面版使用 Desktop 自带的 dsh 命令。用官方源 https://registry.npmjs.org/ 安装 @jinghaow_npm/dsh-session-recycle-bin@latest，仅修改选定的 profile。核对版本，告诉我如何重新加载并检查侧栏入口。

ZIP 安装（可选）

从 GitHub Release https://github.com/JinghaoW/dsh-session-recycle-bin/releases/tag/v0.3.0-rc.4 下载 dsh-session-recycle-bin-0.3.0-rc.4.zip。解压到固定文件夹 dsh-session-recycle-bin，确认其根目录有 package.json 和 index.js。在目标应用的「安装第三方插件」中输入该目录的绝对路径。保留该文件夹，按对应版本的步骤重新加载。ZIP 与 npm 任选一种。

如何测试
--------
1. 新建测试会话，发送一条易识别的消息，等回复完成后置顶会话。
2. 打开会话行的「…」菜单，选择「移入回收站…」，阅读提示并勾选确认。
   此操作会请求停止生成、后台任务和定时唤醒。恢复日志不会重启这些任务。
3. 从侧栏底部打开「回收站」，选择「恢复」，核对消息、工作区和置顶状态。
   如果原目录已存在，插件会拒绝覆盖。请先备份并核对两份数据。
4. 仅对不再需要的测试条目选择「永久删除」并再次确认。此操作不可撤销。

存储与隐私
----------
默认根目录为用户主目录下的 .dsh，设置 DSH_HOME 可更改根目录。
回收站位于 session-recycle-bin/<entryId>/。meta.json 保存标题、路径、
时间和原会话状态，data/ 保存日志。未落盘的空白会话可能只有元数据。
请勿将这些文件提交到 GitHub，反馈问题时请隐去对话、密钥和本机路径。

正常条目不会定期清空。永久删除会移除条目并尝试清理投影缓存。
宿主内存中的会话可能保留至重启。分叉会话和外部附件需单独管理。
插件按记录恢复归档状态。原工作区已移除或宿主拒绝置顶时，请手动核对。

可选配置
--------
在宿主 profile 的 cordis.patch.yml 中修改已有插件项。默认无需修改。
以下示例仅调整等待空闲的时间，单位为毫秒。

  - id: session-recycle-bin
    name: dsh-session-recycle-bin
    config:
      settleTimeoutMs: 15000

binDir 指定独立回收站目录，建议与会话目录同卷且互不嵌套。
sessionsRoot 默认为根目录下的 sessions，storageDir 默认为 storages。
更改 binDir 不会迁移旧条目。

开发验证
--------
在源码根目录运行以下命令。本次使用 Node.js 24.15.0。

  node --check index.js
  node --check lib/session-bin.js
  node --check client.js

Windows + DSH 0.3.0-rc.4 实测：两个隔离 profile 均完成 npm 安装、重复执行、从本地模拟低版本更新及宿主重启。登录后回收站列表接口返回 HTTP 200。桌面版另验证了旧 ZIP 切换到 npm。未实测完整桌面窗口重启、运行中取消或两个已发布 npm 版本之间的升级。开发者可用 npm run check 检查语法。
