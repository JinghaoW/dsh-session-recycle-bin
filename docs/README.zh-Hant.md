# DSH 對話資源回收筒

[简体中文](../README.md) · **繁體中文** · [English](README.en.md)

[![npm](https://img.shields.io/npm/v/@jinghaow_npm/dsh-session-recycle-bin/latest?style=flat-square&logo=npm)](https://www.npmjs.com/package/@jinghaow_npm/dsh-session-recycle-bin) [![GitHub Release](https://img.shields.io/badge/GitHub%20Release-2367ba?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/latest) [![下載 ZIP](https://img.shields.io/badge/%E4%B8%8B%E8%BC%89%20ZIP-168356?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/download/v0.3.0-rc.4/dsh-session-recycle-bin-0.3.0-rc.4.zip) [![留言](https://img.shields.io/badge/%E7%95%99%E8%A8%80-7050ac?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/discussions) [![聲明](https://img.shields.io/badge/%E8%81%B2%E6%98%8E-566476?style=flat-square)](DISCLAIMER.md) [![License](https://img.shields.io/badge/License-3f5065?style=flat-square)](../LICENSE) [![Security](https://img.shields.io/badge/Security-a33434?style=flat-square)](https://github.com/JinghaoW/dsh-session-recycle-bin/security/policy)

⭐ 如果你喜歡這個外掛，歡迎為 [這個專案](https://github.com/JinghaoW/dsh-session-recycle-bin) 點個 Star！

## 這個外掛能做什麼？

在 Windows 版 DeepSeek Harness（DSH）中，將暫時不用的對話移出側邊欄，日後再從資源回收筒還原。清單依移入時間排序，顯示原工作區和占用空間。確定不再需要時，可以永久刪除。

**移入** → 對話旁的 **…** → **移入回收站…** → 閱讀提示並確認。

**還原** → 側邊欄底部的 **回收站** → 選取項目 → **恢复**。原目錄已存在時，外掛會拒絕覆寫。

下圖為繁體中文示意圖。上方操作步驟保留外掛簡體中文介面的按鈕原文，方便對照。

![選取對話，點選「移至資源回收筒」，確認安全結束，再到資源回收筒還原或永久刪除對話。](session-recycle-bin-workflow.zh-Hant.png)

## 支援版本

| 項目 | 支援範圍 |
|---|---|
| 作業系統 | **僅支援 Windows**。目前不支援 macOS 和 Linux |
| 外掛 | [v0.3.0-rc.4 安裝包](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/tag/v0.3.0-rc.4) |
| DeepSeek Harness | 已驗證 0.3.0-rc.4 的儲存與工作區服務，其他版本尚未驗證 |
| 對話儲存 | 每個對話獨立目錄的 JSONL。不支援 SQLite、共用目錄或目錄連結 |

外掛版本號現與 DSH 同步。舊版 v1.0.0 使用不同編號方式。若自動更新略過此版本，請先備份對話，再手動安裝 ZIP。

## 請 Agent 協助安裝（推薦）

[查看 npm 套件](https://www.npmjs.com/package/@jinghaow_npm/dsh-session-recycle-bin)。若沒有 dsh 指令，請使用下方 ZIP。請勿省略 @jinghaow_npm/，無前綴的同名套件屬於其他發布者。

```text
請將最新版 @jinghaow_npm/dsh-session-recycle-bin 安裝到我的 DSH web profile，使用官方 npm 來源 https://registry.npmjs.org/。先檢查同名或舊版外掛，如有衝突請先詢問我。安裝後檢查版本及設定是否生效，並告訴我如何重新載入。
```

## 手動安裝與更新

請在已安裝 DSH CLI 的 PowerShell 中執行。更新時重複第一行。

```powershell
dsh plugin --profile web add @jinghaow_npm/dsh-session-recycle-bin@latest --registry=https://registry.npmjs.org/
dsh plugin --profile web list @jinghaow_npm/dsh-session-recycle-bin --depth 0
```

第二行應顯示外掛名稱與版本。重新啟動 DSH Web，在瀏覽器按 Ctrl+Shift+R，確認側邊欄底部出現資源回收筒。若已安裝舊版，請先備份並避免重複啟用。

## 使用 ZIP 安裝

1. 從 [GitHub Releases](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/latest) 下載 `dsh-session-recycle-bin-0.3.0-rc.4.zip`，解壓縮至固定目錄。
2. 開啟 DSH 的外掛管理頁，選擇新增外掛，指定同時包含 `package.json` 和 `index.js` 的資料夾。
3. 重新整理頁面，確認側邊欄底部出現 **回收站**。首次使用前請備份重要對話。

## 如何測試

1. 建立臨時對話，傳送「資源回收筒測試 123」，等回覆完成後置頂。
2. 將它移入資源回收筒。確認工作區清單中已看不到它，再到資源回收筒核對標題與工作區。
3. 還原後檢查訊息、工作區與置頂狀態。若要測試永久刪除，請只將這段臨時對話再次移入並二次確認刪除。

v1.0.0 發布前通過 28 項自動化測試，另以實際執行環境驗證服務重啟後的封存狀態。桌面介面、產生回覆時取消及完整應用程式重啟尚未實測。開發者可用 `npm run check` 檢查語法。

## 專案結構

| 檔案 | 用途 |
|---|---|
| `client.js` | 側邊欄、對話選單與確認視窗 |
| `index.js` · `lib/session-bin.js` | 主程式請求、移動記錄、還原與清理 |
| `package.json` · `cordis.patch.yml` | 外掛描述與載入設定 |
| `locale/` · `icon.svg` | 外掛管理頁文字與圖示 |
| [外掛詳情](DETAIL.md) · [設定與疑難排解](../readme.txt) | 簡體中文操作說明、目錄與逾時設定 |

## 風險與安全通報

- 外掛移動整個對話目錄。移入時會要求停止相關工作，還原記錄不會重新啟動工作。**永久刪除無法復原。**
- 預設位置為 `%USERPROFILE%\.dsh\session-recycle-bin`。若已設定 `DSH_HOME`，則以該目錄為根。意外中斷時請停止寫入，備份原目錄與資源回收筒，保留 `.staging-*`。
- 歡迎到 [Discussions 留言](https://github.com/JinghaoW/dsh-session-recycle-bin/discussions) 或在 [Issues 回報一般問題](https://github.com/JinghaoW/dsh-session-recycle-bin/issues)。本專案已關閉 Pull Requests。
- 如發現未授權存取、資料外洩或誤刪漏洞，請閱讀 [安全政策](../SECURITY.md) 並 [私密通報](https://github.com/JinghaoW/dsh-session-recycle-bin/security/advisories/new)。請勿公開對話、路徑或權杖。
