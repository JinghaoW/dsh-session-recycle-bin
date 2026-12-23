# dsh-session-recycle-bin — 会话回收站

**v1.0.0** · MITNC License](LICENSE) · [安装与故障处理](readme.txt)

为 DeepSeek Harness 的工作区会话列表增加可恢复的删除功能。

- **移入回收站…**：会话行「…」菜单里的新入口。先弹出安全退出确认，停止运行中的生成/后台任务/定时唤醒，等待空闲并刷盘，退出当前对话，再把会话日志目录移入回收站。
- **回收站**：侧栏底部入口。按删除时间列出条目并显示「宿主内存：仍驻留 / 已释放」状态，可 **恢复** 到原工作区原位置（连同归档、置顶状态），也可二次确认后 **永久删除**（含所有格式代日志与投影缓存）。
- 默认条目位于 `~/.dsh/session-recycle-bin/<entryId>/`。同卷优先重命名，跨卷（`EXDEV`）时先复制再删除源目录。失败时会尝试回滚，无法保证完整恢复。

## 目录结构

| 文件 | 作用 |
|---|---|
| `index.js` | 宿主插件：注册四个同源 JSON 路由 `/session-bin/{list,delete,restore,purge}` |
| `lib/session-bin.js` | 核心：元数据、归档/等待/刷盘、目录移动、恢复、永久删除 |
| `client.js` | 浏览器插件：菜单项、确认框、回收站对话框、侧栏底部入口 |
| `cordis.patch.yml` | 向 profile 插入 `session-recycle-bin` 行 |
| `locale/{zh,en}.json`、`icon.svg`、`docs/DETAIL.md` | 插件管理页的标题、描述、详情与图标 |

## 安装

在「插件」页选择「添加插件」并指向本目录；或在有 `plugin_manager` 的会话里对它调用 `install_bundle`。安装后新开会话或刷新页面即可在会话行菜单与侧栏底部看到入口。

## 配置（可选）

在 profile 的 `cordis.patch.yml` 中覆盖 `session-recycle-bin` 行的 `config`：

```yaml
- id: session-recycle-bin
  name: dsh-session-recycle-bin
  config:
    binDir: 'D:\dsh-recycle-bin'       # 回收站根目录，默认 ~/.dsh/session-recycle-bin
    sessionsRoot: 'C:\Users\<you>\.dsh\sessions'
    storageDir: 'C:\Users\<you>\.dsh\storages'
    settleTimeoutMs: 15000              # 等待运行中的 Agent 收尾的上限（毫秒）
```

## 自检

```powershell
node --check index.js
node --check lib/session-bin.js
node --check client.js
```

## 限制

已有日志须位于 `sessionsRoot/<项目>/<会话ID>/`，宿主须报告 `location.kind = jsonl`。插件移动整个会话目录，请勿混放其他文件。宿主可能保留内存句柄至重启。详见 [插件详情](docs/DETAIL.md)。

已在 Windows 上使用 DeepSeek Harness 0.3.0-rc.4 的存储与工作区服务验证移入、恢复、置顶、服务重启后归档及永久删除。尚未验证桌面界面、运行中取消和完整应用重启。
