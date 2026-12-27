# MCP sunucuları (kurulu + alternatifler)

Son kontrol: 2026-10

## Kurulu
| Ad (.mcp.json) | Repo | Köprü | Not |
|---|---|---|---|
| `aftereffects` | [Dakkshin/after-effects-mcp](https://github.com/Dakkshin/after-effects-mcp) → `tools/after-effects-mcp` | ScriptUI panel `mcp-bridge-auto.jsx` (dosya kuyruğu) | `run-script` sadece önceden tanımlı script adları; generator'lar `run-ae-script.ps1` ile |
| `premiere-pro` | [hetpatel-11/Adobe_Premiere_Pro_MCP](https://github.com/hetpatel-11/Adobe_Premiere_Pro_MCP) (npm `adobe-premiere-pro-mcp`) → `tools/premiere-mcp` | CEP panel "MCP Bridge", temp dir `%TEMP%\premiere-mcp-bridge` | ~283 araç, lazy toolset; `premiere-pro-mcp --doctor` |

Kurulum/güncelleme: `scripts/setup/setup-mcp.ps1 [-Update] [-Bridges]`.
Not: `--install-cep` ayrıca VS Code (`%APPDATA%\Code\User\mcp.json`) ve Claude Desktop config'ine de kayıt ekledi.
CEP debug modu (PlayerDebugMode) açıldı — imzasız CEP panellerinin yüklenmesine izin verir.

**Premiere 26.5+ imza sorunu (2026-10-21):** PlayerDebugMode'a rağmen panel açılmıyor, `%TEMP%\CEP12-PPRO.log`
içinde `Signature verification failed for extension com.mcp.premiere.cepbridge.panel`
([upstream #100](https://github.com/hetpatel-11/Adobe_Premiere_Pro_MCP/issues/100)). Çözüm: panel kendinden imzalı
sertifikayla imzalanır → `scripts/setup/sign-premiere-cep.ps1` (Premiere kapalıyken). Sertifika/şifre/ZXPSignCmd
`tools/signing/` altında. **Premiere MCP paketi her güncellendiğinde bu script tekrar çalıştırılmalı.**
Not: ZXPSignCmd.exe (Adobe-CEP/CEP-Resources 4.1.3 x64) Authenticode imzalı değil; kaynağı Adobe'nin resmi deposu.

**Arka plan donması (2026-10-21):** Premiere arka plandayken CEF panelin 250 ms polling'ini donduruyor; sunucu
2.5 sn'den eski heartbeat'i "bridge not running" sayıyor. `sign-premiere-cep.ps1` imzalamadan önce manifest'e
`--disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows`
ekliyor — doğrulandı, Premiere arka plandayken heartbeat <0.3 sn.

**Oturum notu:** `.mcp.json` değişince çalışan MCP sunucusu eski env ile kalır ve proje sunucularında /mcp
Reconnect düğmesi çıkmayabilir → yeni oturum aç. Teşhis: `%TEMP%\premiere-mcp-bridge\bridge-heartbeat.json` yaşı.

## Alternatifler (gerekirse geç)
| Repo | Neden ilginç | Risk |
|---|---|---|
| Dakkshin fork'u (48 araç, keyfi ExtendScript çalıştırma, arka plan render) | Generator'ları doğrudan MCP'den çalıştırma | Az yıldız, bakım belirsiz |
| [TheLlamainator/after-effects-mcp](https://glama.ai/mcp/servers/TheLlamainator/after-effects-mcp) | Marker, preset, ses araçları | Değerlendirilmedi |
| a-y-ibrahim/after-effects-mcp (47 araç) | Derin layer inspeksiyonu | Çok yeni |
| [antipaster/Adobe-Premiere-Pro-MCP](https://github.com/antipaster/Adobe-Premiere-Pro-MCP) | 170+ araç, Windows odaklı | — |
| [ayushozha/AdobePremiereProMCP](https://github.com/ayushozha/AdobePremiereProMCP) | MIT, 2020–2026 | — |
| [morim3/mcp_adobe_premiere](https://github.com/morim3/mcp_adobe_premiere) | UXP tabanlı (CEP'in geleceği) | Erken aşama |
| "anthropics/ae-mcp" diye listelenen | — | Sahibi doğrulanamadı; resmi olduğunu varsayma |
