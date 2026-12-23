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

让 Agent 帮你安装（推荐）

官方 npm 包：https://www.npmjs.com/package/@jinghaow_npm/dsh-session-recycle-bin。没有 dsh 命令时可用下方 ZIP。请勿省略 @jinghaow_npm/，无前缀的同名包属于其他发布者。


请把 @jinghaow_npm/dsh-session-recycle-bin 最新版安装到我的 DSH web profile，使用官方 npm 源 https://registry.npmjs.org/。先检查是否有同名或旧版插件，遇到冲突请先询问我。安装后检查插件版本和配置是否生效，告诉我如何重新加载。


手动安装与更新

在装有 DSH CLI 的 PowerShell 中执行。更新时重复第一条命令。


dsh plugin --profile web add @jinghaow_npm/dsh-session-recycle-bin@latest --registry=https://registry.npmjs.org/
dsh plugin --profile web list @jinghaow_npm/dsh-session-recycle-bin --depth 0


第二条命令应显示插件名和版本。重启 DSH Web，在浏览器按 Ctrl+Shift+R，确认侧栏底部出现「回收站」。如已装旧版，请先备份并避免重复启用。

使用 ZIP 安装与测试
----------
1. 下载 dsh-session-recycle-bin-0.3.0-rc.4.zip 并解压，找到包含 package.json 和 index.js 的目录。
2. 在 DSH 的「插件」页选择「添加插件」，选中上述目录，刷新页面。
3. 新建测试会话，发送一条易识别的消息，等回复完成后置顶会话。
4. 打开会话行的「…」菜单，选择「移入回收站…」，阅读提示并勾选确认。
   此操作会请求停止生成、后台任务和定时唤醒。恢复日志不会重启这些任务。
5. 从侧栏底部打开「回收站」，选择「恢复」，核对消息、工作区和置顶状态。
   如果原目录已存在，插件会拒绝覆盖。请先备份并核对两份数据。
6. 仅对不再需要的测试条目选择「永久删除」并再次确认。此操作不可撤销。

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

v1.0.0 发布前通过 28 项自动化测试，并使用 Windows 版 DeepSeek Harness
0.3.0-rc.4 的真实存储与工作区服务验证了移入、恢复、置顶、服务重启后
归档和永久删除。尚未验证桌面界面、运行中取消和完整应用重启。
更多界面说明见 docs/DETAIL.md。
