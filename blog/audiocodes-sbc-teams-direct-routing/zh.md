# AudioCodes SBC 对接 Microsoft Teams Direct Routing 配置指南（SIP Trunk）

> **来源文档**：*Connecting AudioCodes' SBC to Microsoft Teams Direct Routing — Enterprise Model*（发布日期：2026-10-19）  
> **原文链接**：https://www.audiocodes.com/media/13253/connecting-audiocodes-sbc-to-microsoft-teams-direct-routing-enterprise-model-configuration-note.pdf  
> **范围说明**：本文仅保留 **SIP 中继 → AudioCodes Mediant SBC → Microsoft Teams Direct Routing** 的核心配置步骤与参考截图（已略去可选的 UMP365、保持音乐等章节）。界面菜单与参数名保留英文原名以便对照操作。

***

## 1. 拓扑与前提条件

AudioCodes SBC 部署在企业 SIP 中继（示例位于 LAN）与 Microsoft Teams 电话系统 Direct Routing（位于 WAN，经由 DMZ 接入）之间，负责信令与媒体互通。

**Figure 1 — 连接拓扑（SIP Trunk 位于 LAN）**

![](img/fig01_topology_lan.png)

**已验证版本与许可证（第 1.3 节）**

* **固件版本**：AudioCodes Mediant SBC `7.60A.xxx`（上一认证版本：`7.40A.600`）
* **许可证要求**：`MSFT`、`SW/TEAMS`、SBC 并发会话数、转码会话数（仅需转码时）、编码授权

**示例环境参数（Table 1）**

| **类别** | **Microsoft Teams Direct Routing（WAN）**          | **企业 SIP 中继（LAN）**   |
| ------ | ------------------------------------------------ | -------------------- |
| 网络位置   | 企业 WAN（经由 DMZ）                                   | 企业 LAN               |
| 信令协议   | SIP-over-TLS（`5061`）                             | SIP-over-UDP（`5060`） |
| 语音编码   | G.711 A/U-law、G.729、SILK（NB/WB）、AMR-WB（非 bypass） | G.711 A/U-law、G.729  |
| 媒体协议   | SRTP                                             | RTP                  |

**基础设施前提条件（第 2.3、3.1 节）**

* 经微软认证的 AudioCodes SBC 与可用的 SIP 中继
* SBC 的公网 IP 地址
* 位于 Office 365 租户已验证自定义域名下的 SBC FQDN（示例：`int-sbc1.audctrunk.aceducation.info`）及对应公网 DNS 记录
* 由微软受信任公共 CA 签发的 TLS 证书
* 允许 Direct Routing 信令与媒体的防火墙策略

***

## 2. Microsoft Teams Direct Routing 配置（第 3 节）

### 2.1 SBC 域名要求（第 3.2 节）

SBC 的 FQDN 必须属于 Office 365 租户 **Domains（域）** 中已注册的自定义域名，**不支持**使用 `*.onmicrosoft.com`。例如 `ACeducation.info` 和 `hybridvoice.org` 可用；若要使用二级子域 `sbc1.europe.ACeducation.info`，须先在租户中注册 `europe.ACeducation.info`。

**Figure 3 — 租户已注册 DNS 域名示例**

![](img/fig03_dns_names.png)

### 2.2 在 Direct Routing 中添加 SBC（第 3.3.1 节）

1. 登录 **Teams Admin Center**（`https://admin.teams.microsoft.com`）。
2. 进入 **Voice > Direct Routing**。
3. 在 **SBCs** 下点击 **Add**，填入 SBC FQDN、SIP 信令端口（`5061`）及相关选项。

**Figure 5 — 在 Direct Routing 中添加新 SBC**

![](img/fig05_add_sbc.png)

**Figure 6 — 配置新 SBC 参数**

![](img/fig06_configure_sbc.png)

**PowerShell 等效命令**（*启用 `MediaBypass` 目前仅支持 PowerShell*）：

```powershell
New-CsOnlinePSTNGateway `
  -Identity int-sbc1.audctrunk.aceducation.info `
  -SipSignalingPort 5061 `
  -ForwardCallHistory $True `
  -ForwardPai $True `
  -MediaBypass $True `
  -Enabled $True
```

### 2.3 添加语音路由与 PSTN 用途（第 3.3.2 节）

1. 在 **Direct Routing** 下选择 **Voice routes**，点击 **Add**。
2. 新建语音路由并关联上一步创建的 SBC。
3. 新增（或关联已有）**PSTN usage**。

**Figure 7 — 添加新语音路由**

![](img/fig07_add_voice_route.png)

**Figure 8 — 将 SBC 关联至语音路由**

![](img/fig08_assoc_sbc_route.png)

**Figure 9 — 将 PSTN Usage 关联至语音路由**

![](img/fig09_assoc_pstn_usage.png)

**PowerShell 等效命令**：

```powershell
# 1. 创建 PSTN 用途
Set-CsOnlinePstnUsage -Identity Global -Usage @{Add="Interop"}

# 2. 创建在线语音路由并绑定 SBC 与 PSTN Usage
New-CsOnlineVoiceRoute `
  -Identity "audc-interop" `
  -NumberPattern "^\+" `
  -OnlinePstnGatewayList int-sbc1.audctrunk.aceducation.info `
  -Priority 1 `
  -OnlinePstnUsages "Interop"
```

### 2.4 添加语音路由策略（第 3.3.3 节）

1. 在 **Voice** 下选择 **Voice routing policies**，点击 **Add**。
2. 新建策略并关联第 2.3 节创建的 PSTN Usage。

**Figure 10 — 添加语音路由策略**

![](img/fig10_add_vr_policy.png)

**Figure 11 — 将 PSTN Usage 关联至语音路由策略**

![](img/fig11_assoc_pstn_policy.png)

**PowerShell 等效命令**：

```powershell
New-CsOnlineVoiceRoutingPolicy "audc-interop" -OnlinePstnUsages "Interop"
```

### 2.5 启用用户并分配语音路由策略（第 3.3.4、3.3.5 节）

需为每位 Teams 用户通过 PowerShell 执行（目前仅支持 PowerShell）：

```powershell
# 启用企业语音
Set-CsPhoneNumberAssignment -Identity user1@company.com -EnterpriseVoiceEnabled $true

# 分配 Direct Routing 电话号码
Set-CsPhoneNumberAssignment -Identity user1@company.com -PhoneNumber +12345678901 -PhoneNumberType DirectRouting

# 分配语音路由策略
Grant-CsOnlineVoiceRoutingPolicy -PolicyName "audc-interop" -Identity user1@company.com
```

***

## 3. AudioCodes SBC 配置（第 4 节）

### 3.1 SBC 配置架构概念（第 4.1 节）

SBC 两侧（SIP 中继与 Teams 电话系统）均按对称链路建模：**Proxy Set ↔ IP Group ↔ SIP Interface ↔ SBC**。

**Figure 14 — SBC 配置概念图**

![](img/fig14_sbc_concept.png)

### 3.2 IP 网络接口与 VLAN（第 4.2 节）

示例使用两个逻辑网络接口：`LAN_IF`（VLAN ID `1`，用于 OAMP 管理及 LAN 侧 SIP 中继）与 `WAN_IF`（VLAN ID `2`，位于 DMZ 面向 Teams Direct Routing）。

**Figure 15 — 网络接口拓扑图（SIP Trunk 位于 LAN）**

![](img/fig15_network_interfaces_lan.png)

**4.2.1 配置 VLAN** — `Setup > IP Network > Core Entities > Ethernet Devices`

* 保留现有的 **VLAN ID `1`**（`GROUP_1`）用于 LAN 侧。
* 新增 **VLAN ID `2`** 用于 WAN/DMZ 侧。

**Figure 17 — Ethernet Devices 中的 VLAN ID 配置**

![](img/fig17_vlans.png)

**4.2.2 配置 IP 接口** — `Setup > IP Network > Core Entities > IP Interfaces`（Table 4）

| **Index** | **Application Types**              | **Mode**    | **IP Address**    | **Prefix** | **Gateway**       | **DNS**      | **I/F Name** | **Ethernet Device** |
| --------- | ---------------------------------- | ----------- | ----------------- | ---------- | ----------------- | ------------ | ------------ | ------------------- |
| `0`       | `OAMP + Media + Control`           | IPv4 Manual | `10.15.77.77`     | `16`       | `10.15.0.1`       | `10.15.27.1` | `LAN_IF`     | `vlan 1`            |
| `1`       | `Media + Control`（*外网侧不建议开启 OAMP*） | IPv4 Manual | `195.189.192.157` | `25`       | `195.189.192.129` | 按运营商提供       | `WAN_IF`     | `vlan 2`            |

**Figure 18 — IP 接口配置表示例**

![](img/fig18_ip_interfaces.png)

### 3.3 SIP TLS 连接与证书（第 4.3–4.5 节）

> **证书 CN/SAN 要求**：  
> `CN`：`int-sbc1.audctrunk.aceducation.info`  
> `SAN`（DNS）：`int-sbc1.audctrunk.aceducation.info`  
> 必须由微软受信任的公共 CA 签发。

#### 步骤 3.3.1 配置 NTP 服务器（第 4.3.1 节）

进入 `Setup > Administration > Time & Date`，在 **Primary NTP Server Address** 填入可经 `WAN_IF` 访问的 NTP 服务器地址（例如 `pool.ntp.org`），点击 **Apply**。校验 TLS 证书必须确保设备时间准确。

**Figure 19 — 配置 NTP 服务器地址**

![](img/fig19_ntp.png)

#### 步骤 3.3.2 创建 Teams TLS 上下文（第 4.3.2 节）

进入 `Setup > IP Network > Security > TLS Contexts`，点击 **+New**，配置 Index `1`、Name `Teams`、TLS Version `TLSv1.2 and TLSv1.3`，点击 **Apply**。

| **Index** | **Name** | **TLS Version**       |
| --------- | -------- | --------------------- |
| `1`       | `Teams`  | `TLSv1.2 and TLSv1.3` |

**Figure 20 — 创建 Direct Routing TLS Context**

![](img/fig20_tls_context.png)

**Figure 21 — TLS Context 列表与证书管理入口**

![](img/fig21_tls_manage_certs.png)

#### 步骤 3.3.3 生成 CSR 并申请 CA 证书（第 4.3.3 节）

1. 选中 `Teams` TLS Context 行，点击下方 **Change Certificate**。
2. 在 **Certificate Signing Request** 区域将 **Common Name [CN]** 设为 SBC FQDN（示例：`int-sbc1.audctrunk.aceducation.info`）。
3. 将 **1st Subject Alternative Name [SAN]** 类型改为 `DNS`，同样填入 SBC FQDN。
4. 按 CA 要求补全其余字段并点击 **Create CSR**，将 `----BEGIN CERTIFICATE` 到 `END CERTIFICATE REQUEST----` 之间的内容保存为 `certreq.txt` 提交给 CA 签发。

（*第 4.4 节可选通配符证书方式：使用 DigiCert Certificate Utility for Windows 处理并连同私钥及密码导出后，在 `Send Private Key...` 处上传。*）

**Figure 22 — 生成 CSR 示例**

![](img/fig22_csr.png)

#### 步骤 3.3.4 上传 SBC 证书与受信任根/中间证书（第 4.3.4、4.5 节）

1. 在 **Upload certificates files from your computer** 下通过 **Send Device Certificate...** 选择 CA 签发的设备证书，点击 **Load File**。
2. 确认底部出现蓝色上传成功提示，并通过 **Certificate Information** 校验密钥长度、状态与 Subject Name。
3. 返回 **TLS Contexts** 选中 `Teams`，点击 **Trusted Root Certificates** → **Import**，导入所有根证书及中间证书。
4. **MTLS 必选（第 4.5 节）**：必须导入 `.PEM` 或 `.PFX` 格式的 **DigiCert Global Root G2（`df3c`）** 根证书（序列号：`0x033af1e6a711a9a0bb2864b11d09fae5`；SHA-1：`DF3C24F9BFD666761B268073FE06D1CC8D4F82A4`；SHA-256：`CB3CCBB76031E5E0138F8DD39A23F9DE47FFC35E43C1144CEA27D46A5AB1CB5F`）。若格式不符，需先用 Windows 证书存储导出为 Base-64 编码 X.509（`.CER`/`.PEM`），否则会提示 `'Failed to load new certificate'`。

**Figure 23 — 上传 CA 签发的设备证书**

![](img/fig23_upload_cert.png)

**Figure 24 — 证书上传成功提示**

![](img/fig24_upload_success.png)

**Figure 25 — 证书信息校验示例**

![](img/fig25_cert_info.png)

**Figure 26 — 已配置的受信任根证书列表**

![](img/fig26_trusted_roots.png)

### 3.4 配置媒体域（第 4.6 节）

进入 `Setup > Signaling & Media > Core Entities > Media Realms`，为 LAN/WAN 两侧划分独立的媒体 UDP 端口段（Table 6）。

| **Index** | **Name** | **Topology Location** | **IPv4 Interface** | **Port Range Start** | **Media Session Legs** |
| --------- | -------- | --------------------- | ------------------ | -------------------- | ---------------------- |
| `0`       | `MRLan`  | *（留空）*                | `LAN_IF`           | `6000`               | `100`                  |
| `1`       | `MRWan`  | `Up`                  | `WAN_IF`           | `7000`               | `100`                  |

**Figure 27 — Media Realms 配置示例**

![](img/fig27_media_realms.png)

### 3.5 配置 SIP 信令接口（第 4.7 节）

进入 `Setup > Signaling & Media > Core Entities > SIP Interfaces`。Teams Direct Routing **仅支持 TLS**（不支持 UDP/TCP）。若启用 MTLS，还需在 `Teams` 接口将 **TLS Mutual Authentication** 设为 `Enable`。

| **Index** | **Name**   | **Network IF** | **App Type** | **UDP** | **TCP** | **TLS** | **TCP Keepalive** | **Class. Fail Resp** | **Media Realm** | **TLS Context** |
| --------- | ---------- | -------------- | ------------ | ------- | ------- | ------- | ----------------- | -------------------- | --------------- | --------------- |
| `0`       | `SIPTrunk` | `LAN_IF`       | `SBC`        | `5060`  | `0`     | `0`     | `Disable`         | `500`                | `MRLan`         | `-`             |
| `1`       | `Teams`    | `WAN_IF`       | `SBC`        | `0`     | `0`     | `5061`  | `Enable`          | `0`（*建议防 DoS*）       | `MRWan`         | `Teams`         |

**Figure 28 — SIP 信令接口配置示例**

![](img/fig28_sip_interfaces.png)

### 3.6 配置代理集与代理地址（第 4.8 节）

**4.8.1 配置 Proxy Sets** — `Setup > Signaling & Media > Core Entities > Proxy Sets`（Table 8）

| **Index** | **Name**   | **SIP Interface** | **TLS Context** | **Proxy Keep-Alive** | **Hot Swap** | **Load Balancing** |
| --------- | ---------- | ----------------- | --------------- | -------------------- | ------------ | ------------------ |
| `1`       | `SIPTrunk` | `SIPTrunk`        | `Default`       | `Using Options`      | `-`          | `-`                |
| `2`       | `Teams`    | `Teams`           | `Teams`         | `Using Options`      | `Enable`     | `Random Weights`   |

**Figure 29 — Proxy Sets 配置示例**

![](img/fig29_proxy_sets.png)

**4.8.2 配置 Proxy Addresses** — 选中对应 Proxy Set 行，点击表格下方 **Proxy Address**，再点击 **+New**。

*SIP Trunk（Table 9）*：

| **Index** | **Proxy Address**                           | **Transport** | **Priority** | **Weight** |
| --------- | ------------------------------------------- | ------------- | ------------ | ---------- |
| `0`       | `SIPTrunk.com:5060`（*替换为实际运营商 IP/FQDN 与端口*） | `UDP`         | `0`          | `0`        |

**Figure 30 — SIP Trunk 代理地址配置**

![](img/fig30_proxy_addr_siptrunk.png)

*Teams Direct Routing（Table 10 — 适用于公有云 Office 365；GCC High/DoD 域名不同）*：

| **Index** | **Proxy Address**                 | **Transport** | **Priority** | **Weight** |
| --------- | --------------------------------- | ------------- | ------------ | ---------- |
| `0`       | `sip.pstnhub.microsoft.com:5061`  | `TLS`         | `1`          | `1`        |
| `1`       | `sip2.pstnhub.microsoft.com:5061` | `TLS`         | `2`          | `1`        |
| `2`       | `sip3.pstnhub.microsoft.com:5061` | `TLS`         | `3`          | `1`        |

请务必按上述顺序配置全部 3 个 FQDN，以实现就近数据中心调度与故障切换。点击 **Apply** 后请保存至 Flash。

**Figure 31 — Teams Direct Routing 代理地址配置**

![](img/fig31_proxy_addr_teams.png)

### 3.7 配置编码组（第 4.9 节）

进入 `Setup > Signaling & Media > Coders & Profiles > Coder Groups`，新建 `AudioCodersGroups_Teams`，加入以下编码：`AMR-WB`（*非 bypass 通话*）、`SILK-NB`、`SILK-WB`、`G.711 A-law`、`G.711 U-law`、`G.729`。点击 **Apply** 并确认。

**Figure 32 — Teams 编码组配置**

![](img/fig32_coder_group.png)

### 3.8 配置 IP Profile（第 4.10 节）

进入 `Setup > Signaling & Media > Coders & Profiles > IP Profiles`，按表创建 `Teams` 与 `SIPTrunk` 两个 IP Profile（Tables 11 & 12），应用后保存至 Flash。

**Teams IP Profile（Table 11）**

| **分类**                 | **参数**                                | **取值**                          |
| ---------------------- | ------------------------------------- | ------------------------------- |
| General                | Name                                  | `Teams`                         |
| Media Security         | SBC Media Security Mode               | `Secured`                       |
| SBC Early Media        | Remote Early Media RTP Detection Mode | `By Media`                      |
| SBC Media              | Extension Coders Group                | `AudioCodersGroups_Teams`       |
| SBC Media              | RFC 2833 Mode                         | `Extend`                        |
| SBC Media              | RTCP Mode                             | `Generate Always`               |
| SBC Media              | ICE Mode                              | `Lite`（*仅在开启 Media Bypass 时需要*） |
| SBC Signaling          | SIP UPDATE Support                    | `Not Supported`                 |
| SBC Signaling          | Remote re-INVITE Support              | `Supported Only With SDP`       |
| SBC Signaling          | Remote Delayed Offer Support          | `Not Supported`                 |
| SBC Forward & Transfer | Remote REFER / Replaces / 3xx Mode    | `Handle Locally`（*三项均为此值*）      |
| SBC Hold               | Remote Hold Format                    | `Inactive`                      |

**SIP Trunk IP Profile（Table 12）**

| **分类**                 | **参数**                             | **取值**                     |
| ---------------------- | ---------------------------------- | -------------------------- |
| General                | Name                               | `SIPTrunk`                 |
| Media Security         | SBC Media Security Mode            | `Not Secured`              |
| SBC Signaling          | P-Asserted-Identity Header Mode    | `Add`（*匿名呼叫必需*）            |
| SBC Forward & Transfer | Remote REFER / Replaces / 3xx Mode | `Handle Locally`（*三项均为此值*） |
| SBC Forward & Transfer | Play RBT To Transferee             | `Yes`                      |

### 3.9 配置 IP Group（第 4.11 节）

进入 `Setup > Signaling & Media > Core Entities > IP Groups`，分别新建 `SIPTrunk` 与 `Teams`。

**SIPTrunk IP Group**

| **参数**         | **取值**                          |
| -------------- | ------------------------------- |
| Name           | `SIPTrunk`                      |
| Type           | `Server`                        |
| Proxy Set      | `SIPTrunk`                      |
| IP Profile     | `SIPTrunk`                      |
| Media Realm    | `MRLan`（*或按拓扑选 `MRWan`*） |
| SIP Group Name | *（按运营商要求填写）*                    |

**Teams IP Group**

| **参数**                                   | **取值**                                                                                          |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Name                                     | `Teams`                                                                                         |
| Topology Location                        | `Up`                                                                                            |
| Type                                     | `Server`                                                                                        |
| Proxy Set                                | `Teams`                                                                                         |
| IP Profile                               | `Teams`                                                                                         |
| Media Realm                              | `MRWan`                                                                                         |
| Classify by Proxy Set                    | `Disable`                                                                                       |
| **Local Host Name**                      | `<SBC FQDN>`（*示例：`int-sbc1.audctrunk.aceducation.info`，决定 SIP `Contact` 主机名*） |
| **Teams Direct Routing Mode**            | `Enable`（*自动添加 `X-MS-SBC: Audiocodes/<model>/<firmware>` 头*）                      |
| Always Use Src Address                   | `Yes`                                                                                           |
| Outbound Message Manipulation Set        | `1`（*若启用第 3.11 节可选规则*）                                                                          |
| Proxy Keep-Alive using IP Group settings | `Enable`                                                                                        |

**Figure 33 — IP Groups 配置表示例**

![](img/fig33_ip_groups.png)

### 3.10 启用 SRTP 媒体加密（第 4.12 节）

进入 `Setup > Signaling & Media > Media > Media Security`，将 **Media Security** 设为 `Enable`，点击 **Apply**。

**Figure 34 — 启用 SRTP 媒体安全参数**

![](img/fig34_media_security.png)

### 3.11 SIP 消息操作（可选，第 4.13 节）

如需在发往 `Teams` 的消息中添加呼叫转移策略头，进入 `Setup > Signaling & Media > Message Manipulation > Message Manipulations` 新建规则：

* Index：`0` | Name：`Teams Routing Policy` | Manipulation Set ID：`1`
* Action Subject：`header.X-MS-RoutingPolicies` | Action Type：`Add`
* Action Value：`"none"`、`"no_missed_call"`、`"disable_forwarding"` 或 `"disable_forwarding_except_phone"`

### 3.12 配置消息条件规则（第 4.14 节）

进入 `Setup > Signaling & Media > Message Manipulation > Message Conditions`，新增校验 `Contact` 头包含 Teams 域名的条件。

| **Index** | **Name**        | **Condition**                                              |
| --------- | --------------- | ---------------------------------------------------------- |
| `0`       | `Teams-Contact` | `header.contact.url.host contains 'pstnhub.microsoft.com'` |

**Figure 35 — Message Conditions 配置示例**

![](img/fig35_message_condition.png)

### 3.13 配置分类规则（第 4.15 节）

进入 `Setup > Signaling & Media > SBC > Classification Table`，放行来自微软 Teams SIP 信令网段的入站请求（Table 13）。

| **Index** | **Name**       | **Source SIP IF** | **Source IP** | **Dest Host（示例）** | **Message Condition** | **Action** | **Source IP Group** |
| --------- | -------------- | ----------------- | ------------- | --------------------------- | --------------------- | ---------- | ------------------- |
| `0`       | `Teams_52_112` | `Teams`           | `52.112.*.*`  | `sbc.ACeducation.info`      | `Teams-Contact`       | `Allow`    | `Teams`             |
| `1`       | `Teams_52_113` | `Teams`           | `52.113.*.*`  | `sbc.ACeducation.info`      | `Teams-Contact`       | `Allow`    | `Teams`             |
| `2`       | `Teams_52_114` | `Teams`           | `52.114.*.*`  | `sbc.ACeducation.info`      | `Teams-Contact`       | `Allow`    | `Teams`             |
| `3`       | `Teams_52_115` | `Teams`           | `52.115.*.*`  | `sbc.ACeducation.info`      | `Teams-Contact`       | `Allow`    | `Teams`             |
| `4`       | `Teams_52_120` | `Teams`           | `52.120.*.*`  | `sbc.ACeducation.info`      | `Teams-Contact`       | `Allow`    | `Teams`             |
| `5`       | `Teams_52_121` | `Teams`           | `52.121.*.*`  | `sbc.ACeducation.info`      | `Teams-Contact`       | `Allow`    | `Teams`             |
| `6`       | `Teams_52_122` | `Teams`           | `52.122.*.*`  | `sbc.ACeducation.info`      | `Teams-Contact`       | `Allow`    | `Teams`             |
| `7`       | `Teams_52_123` | `Teams`           | `52.123.*.*`  | `sbc.ACeducation.info`      | `Teams-Contact`       | `Allow`    | `Teams`             |

### 3.14 配置 IP-to-IP 呼叫路由规则（第 4.16 节）

进入 `Setup > Signaling & Media > SBC > Routing > IP-to-IP Routing`（规则自上而下匹配，Table 14）。

| **Index** | **Name**             | **Source IP Group** | **Request Type** | **Call Trigger** | **ReRoute IP Group** | **Dest Type**  | **Dest IP Group** | **Dest Address** |
| --------- | -------------------- | ------------------- | ---------------- | ---------------- | -------------------- | -------------- | ----------------- | ---------------- |
| `0`       | `Terminate OPTIONS`  | `Any`               | `OPTIONS`        | —                | —                    | `Dest Address` | —                 | `internal`       |
| `1`       | `Refer from Teams`   | `Any`               | —                | `REFER`          | `Teams`              | `Request URI`  | `Teams`           | —                |
| `2`       | `Teams to SIP Trunk` | `Teams`             | —                | —                | —                    | `IP Group`     | `SIPTrunk`        | —                |
| `3`       | `SIP Trunk to Teams` | `SIPTrunk`          | —                | —                | —                    | `IP Group`     | `Teams`           | —                |

**Figure 36 — IP-to-IP 路由规则配置示例**

![](img/fig36_ip2ip_routing.png)

### 3.15 配置防火墙规则（增强安全，第 4.17 节）

进入 `Setup > IP Network > Security > Firewall`。SBC 防火墙为**无状态（stateless）**，自上而下匹配（Table 15）。若 SIP 中继也经过 `WAN_IF`，须如 Index `3` 显式放行。

| **Index** | **Source IP**                       | **Prefix** | **Ports** | **Protocol** | **Interface** | **Allow Type** |
| --------- | ----------------------------------- | ---------- | --------- | ------------ | ------------- | -------------- |
| `0`       | `<公网 DNS IP>`（*如 `8.8.8.8`*） | `32`       | `0–65535` | `Any`        | `WAN_IF`      | `Allow`        |
| `1`       | `52.112.0.0`                        | `14`       | `0–65535` | `TCP`        | `WAN_IF`      | `Allow`        |
| `2`       | `52.120.0.0`                        | `14`       | `0–65535` | `TCP`        | `WAN_IF`      | `Allow`        |
| `3`       | `<SIP 中继 IP>`（*仅当走 WAN_IF 时*）      | `32`       | `0–65535` | `UDP`        | `WAN_IF`      | `Allow`        |
| `49`      | `0.0.0.0`                           | `0`        | `0–65535` | `Any`        | `WAN_IF`      | `Block`        |

***

## 4. 配对验证与测试呼叫（第 5–6 节）

### 4.1 通过 SIP OPTIONS 验证配对状态（第 5 节）

打开 `Monitor > VoIP Status > Proxy Set Status`，确认 `SIPTrunk` 与 `Teams`（全部 3 个 `pstnhub.microsoft.com:5061` 节点）的 **STATUS** 均为 **`ONLINE`**。

**Figure 37 — Proxy Set 在线状态验证**

![](img/fig37_proxy_set_status.png)

### 4.2 发起测试呼叫（第 6 节）

打开 `Troubleshooting > Troubleshooting > Test Call > Test Call Rules`，新建测试规则后选中并在 **Action** 中选择 `Dial`（发起）、`Drop Call`（挂断）或 `Restart`（重启）。结合 Syslog 检查 SIP 信令流程、DTMF 与语音质量（MOS）。

### 4.3 常见排错提示（附录 A）

> **若 Microsoft Teams 返回 `403 Forbidden`**：请检查发往 Teams 的 `INVITE` 与 `OPTIONS` 消息中 `Contact` 头是否使用 **SBC FQDN**（格式：`Contact: <phone>@<SBC FQDN>:<port>;<transport>`）。该字段由 `Teams` IP Group 中的 **Local Host Name** 控制（见第 3.9 节）。
