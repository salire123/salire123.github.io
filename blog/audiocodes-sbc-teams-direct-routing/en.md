# AudioCodes SBC to Microsoft Teams Direct Routing Setup Guide (SIP Trunk)

> **Source**: *Connecting AudioCodes' SBC to Microsoft Teams Direct Routing — Enterprise Model* (Date Published: October 19, 2026)  
> **URL**: https://www.audiocodes.com/media/13253/connecting-audiocodes-sbc-to-microsoft-teams-direct-routing-enterprise-model-configuration-note.pdf  
> **Scope**: Step-by-step setup and reference screenshots for **SIP Trunk → AudioCodes Mediant SBC → Microsoft Teams Direct Routing** (optional UMP365 and Music on Hold sections omitted).

***

## 1. Topology & Prerequisites

AudioCodes SBC bridges the company's SIP Trunk (located on the LAN in this example) and Microsoft Teams Phone System Direct Routing (located on the WAN via a DMZ).

**Figure 1 — Connection Topology with SIP Trunk on the LAN**

![](img/fig01_topology_lan.png)

**Validated Version & Licenses (Section 1.3)**

* **Firmware**: AudioCodes Mediant SBC `7.60A.xxx` (previous certified version: `7.40A.600`)
* **License Keys**: `MSFT`, `SW/TEAMS`, SBC sessions (per capacity), Transcoding sessions (only if transcoding is needed), Coders

**Environment Example (Table 1)**

| **Area**  | **Microsoft Teams Direct Routing (WAN)**                | **Company SIP Trunk (LAN)** |
| --------- | ------------------------------------------------------- | --------------------------- |
| Network   | Enterprise WAN (via DMZ)                                | Enterprise LAN              |
| Signaling | SIP-over-TLS (`5061`)                                   | SIP-over-UDP (`5060`)       |
| Codecs    | G.711 A/U-law, G.729, SILK (NB/WB), AMR-WB (non-bypass) | G.711 A/U-law, G.729        |
| Media     | SRTP                                                    | RTP                         |

**Infrastructure Prerequisites (Sections 2.3 & 3.1)**

* Certified AudioCodes SBC and active SIP Trunk
* Public IP address for the SBC
* SBC FQDN under a domain verified in your Office 365 tenant (example: `int-sbc1.audctrunk.aceducation.info`) plus a public DNS record
* Public trusted TLS certificate issued by a Microsoft-supported CA
* Firewall rules permitting Direct Routing signaling and media

***

## 2. Microsoft Teams Direct Routing Configuration (Section 3)

### 2.1 SBC Domain Name Requirement (Section 3.2)

The SBC FQDN must belong to a custom domain registered under **Domains** in your Office 365 tenant. You **cannot** use `*.onmicrosoft.com`. For example, `ACeducation.info` and `hybridvoice.org` are valid, whereas `sbc1.europe.ACeducation.info` is invalid unless `europe.ACeducation.info` is registered first.

**Figure 3 — Example of Registered DNS Names**

![](img/fig03_dns_names.png)

### 2.2 Add New SBC to Direct Routing (Section 3.3.1)

1. Log in to **Teams Admin Center** (`https://admin.teams.microsoft.com`).
2. Go to **Voice > Direct Routing**.
3. Under **SBCs**, click **Add** and configure the SBC FQDN, SIP signaling port (`5061`), and options.

**Figure 5 — Add New SBC to Direct Routing**

![](img/fig05_add_sbc.png)

**Figure 6 — Configure New SBC**

![](img/fig06_configure_sbc.png)

**PowerShell equivalent** *(enabling `MediaBypass` is currently available only through PowerShell)*:

```powershell
New-CsOnlinePSTNGateway `
  -Identity int-sbc1.audctrunk.aceducation.info `
  -SipSignalingPort 5061 `
  -ForwardCallHistory $True `
  -ForwardPai $True `
  -MediaBypass $True `
  -Enabled $True
```

### 2.3 Add Voice Route & PSTN Usage (Section 3.3.2)

1. Under **Direct Routing**, select **Voice routes** and click **Add**.
2. Create a new Voice Route and associate it with the SBC created above.
3. Add a new (or associate an existing) **PSTN usage**.

**Figure 7 — Add New Voice Route**

![](img/fig07_add_voice_route.png)

**Figure 8 — Associate SBC with New Voice Route**

![](img/fig08_assoc_sbc_route.png)

**Figure 9 — Associate PSTN Usage with New Voice Route**

![](img/fig09_assoc_pstn_usage.png)

**PowerShell equivalent**:

```powershell
# 1. Create PSTN Usage
Set-CsOnlinePstnUsage -Identity Global -Usage @{Add="Interop"}

# 2. Create Online Voice Route
New-CsOnlineVoiceRoute `
  -Identity "audc-interop" `
  -NumberPattern "^\+" `
  -OnlinePstnGatewayList int-sbc1.audctrunk.aceducation.info `
  -Priority 1 `
  -OnlinePstnUsages "Interop"
```

### 2.4 Add Voice Routing Policy (Section 3.3.3)

1. Under **Voice**, select **Voice routing policies** and click **Add**.
2. Create a policy and associate it with the PSTN Usage from Step 2.3.

**Figure 10 — Add New Voice Routing Policy**

![](img/fig10_add_vr_policy.png)

**Figure 11 — Associate PSTN Usage with New Voice Routing Policy**

![](img/fig11_assoc_pstn_policy.png)

**PowerShell equivalent**:

```powershell
New-CsOnlineVoiceRoutingPolicy "audc-interop" -OnlinePstnUsages "Interop"
```

### 2.5 Enable Online User & Assign Policy (Sections 3.3.4 & 3.3.5)

Run via PowerShell for each Teams user (currently available through PowerShell only):

```powershell
# Enable Enterprise Voice
Set-CsPhoneNumberAssignment -Identity user1@company.com -EnterpriseVoiceEnabled $true

# Assign Direct Routing phone number
Set-CsPhoneNumberAssignment -Identity user1@company.com -PhoneNumber +12345678901 -PhoneNumberType DirectRouting

# Assign Voice Routing Policy
Grant-CsOnlineVoiceRoutingPolicy -PolicyName "audc-interop" -Identity user1@company.com
```

***

## 3. AudioCodes SBC Configuration (Section 4)

### 3.1 SBC Configuration Concept (Section 4.1)

Each side (SIP Trunk and Teams Phone System) connects through a matching chain: **Proxy Set ↔ IP Group ↔ SIP Interface ↔ SBC**.

**Figure 14 — SBC Configuration Concept**

![](img/fig14_sbc_concept.png)

### 3.2 IP Network Interfaces & VLANs (Section 4.2)

Two dedicated logical interfaces are used: `LAN_IF` (VLAN ID `1`, OAMP + SIP Trunk) and `WAN_IF` (VLAN ID `2`, DMZ toward Teams Direct Routing).

**Figure 15 — Network Interfaces in the Topology with SIP Trunk on the LAN**

![](img/fig15_network_interfaces_lan.png)

**4.2.1 VLANs** — `Setup > IP Network > Core Entities > Ethernet Devices`

* Keep the existing row for **VLAN ID `1`** (`GROUP_1`) for the LAN side.
* Add **VLAN ID `2`** for the WAN/DMZ side.

**Figure 17 — Configured VLAN IDs in Ethernet Device**

![](img/fig17_vlans.png)

**4.2.2 IP Interfaces** — `Setup > IP Network > Core Entities > IP Interfaces` (Table 4)

| **Index** | **Application Types**                           | **Mode**    | **IP Address**    | **Prefix** | **Gateway**       | **DNS**      | **I/F Name** | **Ethernet Device** |
| --------- | ----------------------------------------------- | ----------- | ----------------- | ---------- | ----------------- | ------------ | ------------ | ------------------- |
| `0`       | `OAMP + Media + Control`                        | IPv4 Manual | `10.15.77.77`     | `16`       | `10.15.0.1`       | `10.15.27.1` | `LAN_IF`     | `vlan 1`            |
| `1`       | `Media + Control` *(do not enable OAMP on WAN)* | IPv4 Manual | `195.189.192.157` | `25`       | `195.189.192.129` | Per ISP      | `WAN_IF`     | `vlan 2`            |

**Figure 18 — Configuration Example of the Network Interface Table**

![](img/fig18_ip_interfaces.png)

### 3.3 SIP TLS Connection & Certificates (Sections 4.3–4.5)

> **Certificate CN/SAN Requirement**:  
> `CN`: `int-sbc1.audctrunk.aceducation.info`  
> `SAN` (DNS): `int-sbc1.audctrunk.aceducation.info`  
> Must be signed by a Microsoft-trusted public CA.

#### Step 3.3.1 Configure NTP Server (Section 4.3.1)

Go to `Setup > Administration > Time & Date`. Enter the **Primary NTP Server Address** (e.g., `pool.ntp.org`) reachable via `WAN_IF`, and click **Apply**. Accurate date/time is required to validate TLS certificates.

**Figure 19 — Configuring NTP Server Address**

![](img/fig19_ntp.png)

#### Step 3.3.2 Create TLS Context for Teams (Section 4.3.2)

Go to `Setup > IP Network > Security > TLS Contexts`, click **+New**, configure Index `1`, Name `Teams`, TLS Version `TLSv1.2 and TLSv1.3`, and click **Apply**.

| **Index** | **Name** | **TLS Version**       |
| --------- | -------- | --------------------- |
| `1`       | `Teams`  | `TLSv1.2 and TLSv1.3` |

**Figure 20 — Configuration of TLS Context for Direct Routing**

![](img/fig20_tls_context.png)

**Figure 21 — Configured TLS Context and Interface to Manage Certificates**

![](img/fig21_tls_manage_certs.png)

#### Step 3.3.3 Generate CSR & Obtain Certificate (Section 4.3.3)

1. Select the `Teams` TLS Context row and click **Change Certificate**.
2. Under **Certificate Signing Request**, set **Common Name [CN]** to your SBC FQDN (`int-sbc1.audctrunk.aceducation.info`).
3. Set **1st Subject Alternative Name [SAN]** type to `DNS` and enter the same SBC FQDN.
4. Fill the remaining organization fields and click **Create CSR**. Copy the text between `----BEGIN CERTIFICATE` and `END CERTIFICATE REQUEST----` to `certreq.txt` and send it to your CA for signing.

*(Optional wildcard/multi-device cert — Section 4.4: process with DigiCert Certificate Utility for Windows, export with private key + password, and upload under `Send Private Key...`.)*

**Figure 22 — Example of Certificate Signing Request (Creating CSR)**

![](img/fig22_csr.png)

#### Step 3.3.4 Upload SBC Certificate & Trusted Root CAs (Sections 4.3.4 & 4.5)

1. Under **Upload certificates files from your computer**, choose the signed device cert in **Send Device Certificate...** and click **Load File**.
2. Verify the blue success message and inspect **Certificate Information** (key size, status, Subject Name).
3. Return to **TLS Contexts**, select `Teams`, click **Trusted Root Certificates** → **Import**, and load all Root and Intermediate CA certificates.
4. **Mandatory for MTLS (Section 4.5)**: Import **DigiCert Global Root G2 (`df3c`)** in `.PEM` or `.PFX` format (Serial: `0x033af1e6a711a9a0bb2864b11d09fae5`, SHA-1: `DF3C24F9BFD666761B268073FE06D1CC8D4F82A4`, SHA-256: `CB3CCBB76031E5E0138F8DD39A23F9DE47FFC35E43C1144CEA27D46A5AB1CB5F`). Convert to Base-64 encoded X.509 (`.CER`/`.PEM`) first to avoid `'Failed to load new certificate'`.

**Figure 23 — Uploading the Certificate Obtained from the Certification Authority**

![](img/fig23_upload_cert.png)

**Figure 24 — Message Indicating Successful Upload of the Certificate**

![](img/fig24_upload_success.png)

**Figure 25 — Certificate Information Example**

![](img/fig25_cert_info.png)

**Figure 26 — Example of Configured Trusted Root Certificates**

![](img/fig26_trusted_roots.png)

### 3.4 Media Realms (Section 4.6)

Go to `Setup > Signaling & Media > Core Entities > Media Realms` to divide UDP port ranges per network interface (Table 6).

| **Index** | **Name** | **Topology Location** | **IPv4 Interface** | **Port Range Start** | **Media Session Legs** |
| --------- | -------- | --------------------- | ------------------ | -------------------- | ---------------------- |
| `0`       | `MRLan`  | *(blank)*             | `LAN_IF`           | `6000`               | `100`                  |
| `1`       | `MRWan`  | `Up`                  | `WAN_IF`           | `7000`               | `100`                  |

**Figure 27 — Configuration Example Media Realms in Media Realm Table**

![](img/fig27_media_realms.png)

### 3.5 SIP Signaling Interfaces (Section 4.7)

Go to `Setup > Signaling & Media > Core Entities > SIP Interfaces`. Direct Routing **only supports TLS** (UDP and TCP are not supported). For MTLS, also set **TLS Mutual Authentication = `Enable`** on the `Teams` interface.

| **Index** | **Name**   | **Network IF** | **App Type** | **UDP** | **TCP** | **TLS** | **TCP Keepalive** | **Class. Fail Resp**   | **Media Realm** | **TLS Context** |
| --------- | ---------- | -------------- | ------------ | ------- | ------- | ------- | ----------------- | ---------------------- | --------------- | --------------- |
| `0`       | `SIPTrunk` | `LAN_IF`       | `SBC`        | `5060`  | `0`     | `0`     | `Disable`         | `500`                  | `MRLan`         | `-`             |
| `1`       | `Teams`    | `WAN_IF`       | `SBC`        | `0`     | `0`     | `5061`  | `Enable`          | `0` *(DoS protection)* | `MRWan`         | `Teams`         |

**Figure 28 — Configuration Example of SIP Signaling Interfaces**

![](img/fig28_sip_interfaces.png)

### 3.6 Proxy Sets & Proxy Addresses (Section 4.8)

**4.8.1 Proxy Sets** — `Setup > Signaling & Media > Core Entities > Proxy Sets` (Table 8)

| **Index** | **Name**   | **SIP Interface** | **TLS Context** | **Proxy Keep-Alive** | **Hot Swap** | **Load Balancing** |
| --------- | ---------- | ----------------- | --------------- | -------------------- | ------------ | ------------------ |
| `1`       | `SIPTrunk` | `SIPTrunk`        | `Default`       | `Using Options`      | `-`          | `-`                |
| `2`       | `Teams`    | `Teams`           | `Teams`         | `Using Options`      | `Enable`     | `Random Weights`   |

**Figure 29 — Configuration Example Proxy Sets in Proxy Sets Table**

![](img/fig29_proxy_sets.png)

**4.8.2 Proxy Addresses** — Select a Proxy Set row, click **Proxy Address** below the table, and click **+New**.

*SIP Trunk (Table 9)*:

| **Index** | **Proxy Address**                                  | **Transport** | **Priority** | **Weight** |
| --------- | -------------------------------------------------- | ------------- | ------------ | ---------- |
| `0`       | `SIPTrunk.com:5060` *(your ITSP IP/FQDN and port)* | `UDP`         | `0`          | `0`        |

**Figure 30 — Configuring Proxy Address for SIP Trunk**

![](img/fig30_proxy_addr_siptrunk.png)

*Teams Direct Routing (Table 10 — public Office 365; GCC High/DoD use different FQDNs)*:

| **Index** | **Proxy Address**                 | **Transport** | **Priority** | **Weight** |
| --------- | --------------------------------- | ------------- | ------------ | ---------- |
| `0`       | `sip.pstnhub.microsoft.com:5061`  | `TLS`         | `1`          | `1`        |
| `1`       | `sip2.pstnhub.microsoft.com:5061` | `TLS`         | `2`          | `1`        |
| `2`       | `sip3.pstnhub.microsoft.com:5061` | `TLS`         | `3`          | `1`        |

Keep all three FQDNs in this exact order for optimal datacenter selection and failover. Click **Apply** and save your settings to flash memory.

**Figure 31 — Configuring Proxy Address for Teams Direct Routing Interface**

![](img/fig31_proxy_addr_teams.png)

### 3.7 Coder Groups (Section 4.9)

Go to `Setup > Signaling & Media > Coders & Profiles > Coder Groups`. Create `AudioCodersGroups_Teams` with: `AMR-WB` *(non-bypass calls)*, `SILK-NB`, `SILK-WB`, `G.711 A-law`, `G.711 U-law`, `G.729`. Click **Apply** and confirm.

**Figure 32 — Configuring Coder Group for Teams Direct Routing**

![](img/fig32_coder_group.png)

### 3.8 IP Profiles (Section 4.10)

Go to `Setup > Signaling & Media > Coders & Profiles > IP Profiles` and create both profiles (Tables 11 & 12). Save to flash memory after applying.

**Teams IP Profile (Table 11)**

| **Section**            | **Parameter**                         | **Value**                                    |
| ---------------------- | ------------------------------------- | -------------------------------------------- |
| General                | Name                                  | `Teams`                                      |
| Media Security         | SBC Media Security Mode               | `Secured`                                    |
| SBC Early Media        | Remote Early Media RTP Detection Mode | `By Media`                                   |
| SBC Media              | Extension Coders Group                | `AudioCodersGroups_Teams`                    |
| SBC Media              | RFC 2833 Mode                         | `Extend`                                     |
| SBC Media              | RTCP Mode                             | `Generate Always`                            |
| SBC Media              | ICE Mode                              | `Lite` *(only when Media Bypass is enabled)* |
| SBC Signaling          | SIP UPDATE Support                    | `Not Supported`                              |
| SBC Signaling          | Remote re-INVITE Support              | `Supported Only With SDP`                    |
| SBC Signaling          | Remote Delayed Offer Support          | `Not Supported`                              |
| SBC Forward & Transfer | Remote REFER / Replaces / 3xx Mode    | `Handle Locally` *(all 3)*                   |
| SBC Hold               | Remote Hold Format                    | `Inactive`                                   |

**SIP Trunk IP Profile (Table 12)**

| **Section**            | **Parameter**                      | **Value**                              |
| ---------------------- | ---------------------------------- | -------------------------------------- |
| General                | Name                               | `SIPTrunk`                             |
| Media Security         | SBC Media Security Mode            | `Not Secured`                          |
| SBC Signaling          | P-Asserted-Identity Header Mode    | `Add` *(required for anonymous calls)* |
| SBC Forward & Transfer | Remote REFER / Replaces / 3xx Mode | `Handle Locally` *(all 3)*             |
| SBC Forward & Transfer | Play RBT To Transferee             | `Yes`                                  |

### 3.9 IP Groups (Section 4.11)

Go to `Setup > Signaling & Media > Core Entities > IP Groups` and add `SIPTrunk` and `Teams`.

**SIPTrunk IP Group**

| **Parameter**  | **Value**                                         |
| -------------- | ------------------------------------------------- |
| Name           | `SIPTrunk`                                        |
| Type           | `Server`                                          |
| Proxy Set      | `SIPTrunk`                                        |
| IP Profile     | `SIPTrunk`                                        |
| Media Realm    | `MRLan` *(or `MRWan` per topology)* |
| SIP Group Name | *(per ITSP requirement)*                          |

**Teams IP Group**

| **Parameter**                            | **Value**                                                                                                          |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Name                                     | `Teams`                                                                                                            |
| Topology Location                        | `Up`                                                                                                               |
| Type                                     | `Server`                                                                                                           |
| Proxy Set                                | `Teams`                                                                                                            |
| IP Profile                               | `Teams`                                                                                                            |
| Media Realm                              | `MRWan`                                                                                                            |
| Classify by Proxy Set                    | `Disable`                                                                                                          |
| **Local Host Name**                      | `<SBC FQDN>` *(e.g., `int-sbc1.audctrunk.aceducation.info` — sets SIP `Contact` host)* |
| **Teams Direct Routing Mode**            | `Enable` *(sends `X-MS-SBC: Audiocodes/<model>/<firmware>`)*                                              |
| Always Use Src Address                   | `Yes`                                                                                                              |
| Outbound Message Manipulation Set        | `1` *(if using optional Section 3.11)*                                                                             |
| Proxy Keep-Alive using IP Group settings | `Enable`                                                                                                           |

**Figure 33 — Configured IP Groups in IP Group Table**

![](img/fig33_ip_groups.png)

### 3.10 Enable SRTP (Media Security) (Section 4.12)

Go to `Setup > Signaling & Media > Media > Media Security`, set **Media Security = `Enable`**, and click **Apply**.

**Figure 34 — Configuring Media Security Parameter**

![](img/fig34_media_security.png)

### 3.11 Message Manipulation (Optional) (Section 4.13)

Go to `Setup > Signaling & Media > Message Manipulation > Message Manipulations` if your deployment requires `X-MS-RoutingPolicies` on messages sent toward `Teams`:

* Index: `0` | Name: `Teams Routing Policy` | Manipulation Set ID: `1`
* Action Subject: `header.X-MS-RoutingPolicies` | Action Type: `Add`
* Action Value: `"none"`, `"no_missed_call"`, `"disable_forwarding"`, or `"disable_forwarding_except_phone"`

### 3.12 Message Condition Rules (Section 4.14)

Go to `Setup > Signaling & Media > Message Manipulation > Message Conditions` and add a condition verifying the `Contact` header contains Teams' FQDN.

| **Index** | **Name**        | **Condition**                                              |
| --------- | --------------- | ---------------------------------------------------------- |
| `0`       | `Teams-Contact` | `header.contact.url.host contains 'pstnhub.microsoft.com'` |

**Figure 35 — Configuring Condition Table**

![](img/fig35_message_condition.png)

### 3.13 Classification Rules (Section 4.15)

Go to `Setup > Signaling & Media > SBC > Classification Table` and whitelist incoming Microsoft Teams SIP signaling subnets (Table 13).

| **Index** | **Name**       | **Source SIP IF** | **Source IP** | **Dest Host (example)** | **Message Condition** | **Action** | **Source IP Group** |
| --------- | -------------- | ----------------- | ------------- | ---------------------------------- | --------------------- | ---------- | ------------------- |
| `0`       | `Teams_52_112` | `Teams`           | `52.112.*.*`  | `sbc.ACeducation.info`             | `Teams-Contact`       | `Allow`    | `Teams`             |
| `1`       | `Teams_52_113` | `Teams`           | `52.113.*.*`  | `sbc.ACeducation.info`             | `Teams-Contact`       | `Allow`    | `Teams`             |
| `2`       | `Teams_52_114` | `Teams`           | `52.114.*.*`  | `sbc.ACeducation.info`             | `Teams-Contact`       | `Allow`    | `Teams`             |
| `3`       | `Teams_52_115` | `Teams`           | `52.115.*.*`  | `sbc.ACeducation.info`             | `Teams-Contact`       | `Allow`    | `Teams`             |
| `4`       | `Teams_52_120` | `Teams`           | `52.120.*.*`  | `sbc.ACeducation.info`             | `Teams-Contact`       | `Allow`    | `Teams`             |
| `5`       | `Teams_52_121` | `Teams`           | `52.121.*.*`  | `sbc.ACeducation.info`             | `Teams-Contact`       | `Allow`    | `Teams`             |
| `6`       | `Teams_52_122` | `Teams`           | `52.122.*.*`  | `sbc.ACeducation.info`             | `Teams-Contact`       | `Allow`    | `Teams`             |
| `7`       | `Teams_52_123` | `Teams`           | `52.123.*.*`  | `sbc.ACeducation.info`             | `Teams-Contact`       | `Allow`    | `Teams`             |

### 3.14 IP-to-IP Call Routing Rules (Section 4.16)

Go to `Setup > Signaling & Media > SBC > Routing > IP-to-IP Routing` (Table 14). Rules are evaluated top-down.

| **Index** | **Name**             | **Source IP Group** | **Request Type** | **Call Trigger** | **ReRoute IP Group** | **Dest Type**  | **Dest IP Group** | **Dest Address** |
| --------- | -------------------- | ------------------- | ---------------- | ---------------- | -------------------- | -------------- | ----------------- | ---------------- |
| `0`       | `Terminate OPTIONS`  | `Any`               | `OPTIONS`        | —                | —                    | `Dest Address` | —                 | `internal`       |
| `1`       | `Refer from Teams`   | `Any`               | —                | `REFER`          | `Teams`              | `Request URI`  | `Teams`           | —                |
| `2`       | `Teams to SIP Trunk` | `Teams`             | —                | —                | —                    | `IP Group`     | `SIPTrunk`        | —                |
| `3`       | `SIP Trunk to Teams` | `SIPTrunk`          | —                | —                | —                    | `IP Group`     | `Teams`           | —                |

**Figure 36 — Configured IP-to-IP Routing Rules in IP-to-IP Routing Table**

![](img/fig36_ip2ip_routing.png)

### 3.15 Firewall Settings (Extra Security) (Section 4.17)

Go to `Setup > IP Network > Security > Firewall`. The SBC firewall is **stateless** and matched top-down (Table 15). If your SIP Trunk connects through `WAN_IF`, add an explicit allow rule like index `3`.

| **Index** | **Source IP**                                  | **Prefix** | **Ports** | **Protocol** | **Interface** | **Allow Type** |
| --------- | ---------------------------------------------- | ---------- | --------- | ------------ | ------------- | -------------- |
| `0`       | `<Public DNS IP>` *(e.g., `8.8.8.8`)* | `32`       | `0–65535` | `Any`        | `WAN_IF`      | `Allow`        |
| `1`       | `52.112.0.0`                                   | `14`       | `0–65535` | `TCP`        | `WAN_IF`      | `Allow`        |
| `2`       | `52.120.0.0`                                   | `14`       | `0–65535` | `TCP`        | `WAN_IF`      | `Allow`        |
| `3`       | `<SIP Trunk IP>` *(if on WAN_IF)*             | `32`       | `0–65535` | `UDP`        | `WAN_IF`      | `Allow`        |
| `49`      | `0.0.0.0`                                      | `0`        | `0–65535` | `Any`        | `WAN_IF`      | `Block`        |

***

## 4. Verification & Test Call (Sections 5–6)

### 4.1 Verify Pairing via SIP OPTIONS (Section 5)

Open `Monitor > VoIP Status > Proxy Set Status` and verify both `SIPTrunk` and `Teams` (`sip`, `sip2`, `sip3.pstnhub.microsoft.com:5061`) show **`ONLINE`**.

**Figure 37 — Proxy Set Status**

![](img/fig37_proxy_set_status.png)

### 4.2 Make a Test Call (Section 6)

Open `Troubleshooting > Troubleshooting > Test Call > Test Call Rules`, configure a test call rule, select it, and choose an **Action**: `Dial`, `Drop Call`, or `Restart`. Check Syslog for SIP flow, DTMF, and voice quality (MOS).

### 4.3 Quick Troubleshooting Tip (Appendix A)

> **`403 Forbidden` from Microsoft Teams**: Ensure outgoing `INVITE` and `OPTIONS` messages carry the **SBC FQDN** in the `Contact` header (`Contact: <phone>@<SBC FQDN>:<port>;<transport>`). This is controlled by **Local Host Name** in the `Teams` IP Group (Section 3.9).
