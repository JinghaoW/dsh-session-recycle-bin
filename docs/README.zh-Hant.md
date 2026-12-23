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
| DeepSeek Harness | 已驗證 0.3.0-rc.4 的 Desktop 與 Web 服務，其他版本尚未驗證 |
| 對話儲存 | 每個對話獨立目錄的 JSONL。不支援 SQLite、共用目錄或目錄連結 |

## 先選擇安裝位置

Windows 桌面版使用 **`desktop`**，瀏覽器版使用 **`web`**。兩者各自管理外掛，安裝到 Web 不會讓桌面版出現資源回收筒。請依使用環境選擇一組指令。

[查看 npm 套件](https://www.npmjs.com/package/@jinghaow_npm/dsh-session-recycle-bin) · 請保留 `@jinghaow_npm/` 前綴。無前綴的同名 npm 套件由其他作者發布。

**已有舊版？** 先備份對話與資源回收筒，檢查目標環境的已安裝外掛。本專案的舊 ZIP 套件名為 `dsh-session-recycle-bin`，與新版共用外掛 ID。確認來源後，先解除安裝舊外掛再改用 npm。請勿同時啟用兩份或刪除對話目錄。來源不明時請先停止操作。

## Windows 桌面版

### 安裝

1. 至少開啟一次 DeepSeek Harness，讓應用程式初始化 `desktop`。在 **應用 → 管理 dsh 命令…** 安裝或修復 Desktop 指令，記下顯示的路徑。
2. 等工作完成後選擇 **應用 → 退出**。開啟新的 PowerShell，執行 `Get-Command dsh -All` 核對路徑。一般 CLI 會拒絕管理 `desktop`。若有指令衝突，將下方每行開頭的 `dsh` 換成 `& "Desktop 指令的實際完整路徑"`。
3. 確定應用程式已完全結束，再逐行執行。第二行應列出套件名稱與版本。

```powershell
dsh plugin --profile desktop add @jinghaow_npm/dsh-session-recycle-bin@latest --registry=https://registry.npmjs.org/
dsh plugin --profile desktop list @jinghaow_npm/dsh-session-recycle-bin --depth 0
```

### 更新與重新載入

- **更新**：完全結束桌面版，再次執行上面兩行。第一行取得最新版，第二行核對版本。
- **重新載入**：從開始功能表重新開啟 DeepSeek Harness，查看側邊欄底部的資源回收筒。桌面版不必啟動 Web 服務，也請勿依賴 `Ctrl+Shift+R` 重新載入主程式。
- **沒有 CLI**：在 **外掛 → 新增外掛 → 安裝第三方外掛** 輸入 `@jinghaow_npm/dsh-session-recycle-bin@latest`，安裝來源選 `https://registry.npmjs.org/`。安裝後結束並重新開啟應用程式。此處依據桌面版選單與內建說明，未實測完整點選流程。

## DSH Web 瀏覽器版

### 安裝

在執行 DSH Web 的電腦使用相同帳號與 `DSH_HOME`。儲存工作並停止 Web 服務，再於 PowerShell 逐行執行。

```powershell
dsh plugin --profile web add @jinghaow_npm/dsh-session-recycle-bin@latest --registry=https://registry.npmjs.org/
dsh plugin --profile web list @jinghaow_npm/dsh-session-recycle-bin --depth 0
```

### 更新與重新載入

- **更新**：停止 Web 服務，重複上面兩行並核對版本。
- **重新載入**：依原本方式重新啟動服務（預設可用 `dsh --profile web`），開啟此次啟動提供的網址。在瀏覽器按 `Ctrl+Shift+R` 強制重新整理，確認側邊欄底部出現資源回收筒。只重新整理瀏覽器不會重啟主程式。

## 請 Agent 協助安裝

將以下請求傳給可操作本機終端機的 Agent。若 Agent 在目標 DSH 內執行，請從外部終端機完成停機與安裝。

```text
請先問我要安裝到 Windows 桌面版（desktop）還是瀏覽器版（web），檢查目標 profile 中的舊版及同名外掛。遇到衝突或需要結束應用程式時請先詢問我。桌面版使用 Desktop 隨附的 dsh 指令。使用官方來源 https://registry.npmjs.org/ 安裝 @jinghaow_npm/dsh-session-recycle-bin@latest，只修改選定的 profile。核對版本並告訴我如何重新載入及檢查側邊欄入口。
```

## ZIP 安裝（選用）

從 [GitHub Release](https://github.com/JinghaoW/dsh-session-recycle-bin/releases/tag/v0.3.0-rc.4) 下載 `dsh-session-recycle-bin-0.3.0-rc.4.zip`。解壓縮至固定資料夾 `dsh-session-recycle-bin`，確認根目錄含 `package.json` 與 `index.js`。在目標應用程式的「安裝第三方外掛」輸入該資料夾的絕對路徑。保留資料夾並依對應版本重新載入。ZIP 與 npm 擇一使用。

## 如何測試

1. 建立臨時對話，傳送「資源回收筒測試 123」，等回覆完成後置頂。
2. 將它移入資源回收筒。確認工作區清單中已看不到它，再到資源回收筒核對標題與工作區。
3. 還原後檢查訊息、工作區與置頂狀態。若要測試永久刪除，請只將這段臨時對話再次移入並二次確認刪除。

Windows + DSH 0.3.0-rc.4 實測：兩個隔離 profile 均完成 npm 安裝、重複執行、從本機模擬舊版更新與主程式服務重啟。登入後資源回收筒清單介面回傳 HTTP 200。桌面版另驗證舊 ZIP 切換至 npm。未實測完整桌面視窗重啟、產生回覆時取消或兩個已發布 npm 版本之間的升級。開發者可用 `npm run check` 檢查語法。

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
