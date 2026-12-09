# Enterprise Microsoft Teams & AudioCodes SBC Notes (Template)

> This is a sample technical article template. Feel free to edit `blog/ms-teams-sbc-notes/en.md` or replace it with your own engineering notes.

![Teams Direct Routing Topology](img/sbc-flow.svg)

## Core Operational Checklist

When maintaining enterprise voice infrastructure (Microsoft Teams Direct Routing + AudioCodes SBC), monitoring typically focuses on three core layers:

| Area | Key Signals | Recommended Practice |
| :--- | :--- | :--- |
| SIP Signaling | TLS cert expiry, SIP OPTIONS heartbeat | Renew certs 30 days ahead with automated alerts |
| Media Quality | Jitter, Packet Loss, RTT | Run periodic Teams Network Assessments |
| Failover | Backup routing & trunk redundancy | Schedule failover drills and archive logs |

## Quick Diagnostic Snippet

Inspecting Online PSTN Gateways via PowerShell:

```powershell
# Connect to Microsoft Teams PowerShell
Connect-MicrosoftTeams

# Check configured PSTN gateways
Get-CsOnlinePSTNGateway | Format-Table Identity, Enabled, SipSignalingPort, MaxConcurrentSessions
```

## Takeaway

Documenting real-world troubleshooting workflows in Markdown — paired with diagrams inside `./img/` — turns operational experience into a durable engineering knowledge base.
