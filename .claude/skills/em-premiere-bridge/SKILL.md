---
name: em-premiere-bridge
description: Premiere Pro'yu Claude'dan sürmek — premiere-pro MCP (CEP MCP Bridge paneli) ile proje, bin, sequence, timeline düzenleme, efekt, geçiş, caption, export. Premiere'de kurgu, yerleştirme, export veya timeline okuma gerektiğinde kullan.
---

# Premiere Pro köprüsü

## Bağlantı
- MCP sunucusu: `premiere-pro` (`.mcp.json`) → `adobe-premiere-pro-mcp` (hetpatel-11), ~283 araç.
- Premiere içinde: **Window > Extensions > MCP Bridge (CEP)** açık, Temp Directory =
  `%TEMP%\premiere-mcp-bridge` (`.mcp.json` > `PREMIERE_TEMP_DIR` ile aynı), **Start Bridge** basılı.
- `verify_premiere_connection` `userActionRequired` dönerse `nextStep`'i kullanıcıya aynen ilet ve dur.
- Varsayılan lazy mod: yalnızca `search_tools`, `get_tool_schema`, `invoke_tool`, `verify_premiere_connection`,
  `list_sequences` görünür. **Bunu koru** (token). `PREMIERE_MCP_TOOLSET=full` açma.
- Kurulum/sorun: `premiere-pro-mcp --doctor`, `library/mcp-servers.md`.
- Panel menüden açılmıyorsa: `%TEMP%\CEP12-PPRO.log`'da "Signature verification failed" → Premiere kapalıyken
  `scripts/setup/sign-premiere-cep.ps1`. Paket güncellemesinden sonra da şart (arka plan donması düzeltmesini de uygular).
- "Bridge not running" ama panel "Connected": `%TEMP%\premiere-mcp-bridge\bridge-heartbeat.json` yaşına bak
  (>2.5 sn = panel donmuş/durmuş). Ayrıntı: `library/mcp-servers.md`.
- Sık araçlar ve sequence tarifi: `references/tool-cache.md` — önce oraya bak, sonra `search_tools`.

## Kullanım sırası
1. `verify_premiere_connection` (salt okunur).
2. `search_tools` ile ihtiyaç kategorisini bul (örn. "add clip to timeline", "auto reframe", "export") →
   `get_tool_schema` → `invoke_tool`. Bulduğun araç adlarını `references/tool-cache.md`'ye yaz; sonraki sefer aramayı atla.
3. Toplu işleri tek tek değil, plan tablosundan döngüyle yap; her 5–10 işlemde `list_sequences`/timeline oku ve doğrula.
4. Kayıt: `premiere/<slug>_v###.prproj` (Save As ile yeni sürüm).

## Dikkat
- Kullanıcı elle düzenleme yapmış olabilir: varsayma, önce timeline'ı oku.
- Silme/ripple delete/proje kapatma öncesi kullanıcıya sor.
- AE grafikleri: Dynamic Link yerine 4444 render import etmek daha kararlı ve MCP ile kolay.
