# 企業 Microsoft Teams 與 AudioCodes SBC 維運筆記（範例）

> 這是一篇示範用的技術文章模板，你可以直接編輯 `blog/ms-teams-sbc-notes/zh.md` 或替換為自己的實戰紀錄。

![Teams Direct Routing Topology](img/sbc-flow.svg)

## 常見檢查重點

在企業語音通訊架構（Microsoft Teams Direct Routing + AudioCodes SBC）的日常維運中，通常會優先檢查以下三個層面：

| 檢查項目 | 關注指標 | 建議做法 |
| :--- | :--- | :--- |
| SIP Signaling | TLS 憑證效期、OPTIONS 心跳 | 提前 30 天更新憑證並啟用告警 |
| Media Quality | Jitter、Packet Loss、RTT | 定期執行 Teams Network Assessment |
| Failover | 備援路由與停機切換 | 定期排程演練並留存測試日誌 |

## 快速檢查指令範例

透過 PowerShell 檢視租戶語音路由設定：

```powershell
# 連線至 Microsoft Teams PowerShell
Connect-MicrosoftTeams

# 檢視現有的 PSTN Gateway 設定
Get-CsOnlinePSTNGateway | Format-Table Identity, Enabled, SipSignalingPort, MaxConcurrentSessions
```

## 總結

將日常排查步驟整理成標準化的 Markdown 筆記，並配合圖片存放在 `./img/`，不僅能累積個人知識庫，也能讓面試官或技術夥伴一眼看見實際的工程深度。
