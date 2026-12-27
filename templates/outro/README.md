# Görselli outro şablonu (uzun video)

Her **uzun videonun** sonunda aynı outro. Tasarım sabit; her videoda değişen yalnızca:

| Girdi | Nereye | Kim |
|---|---|---|
| Konuyla ilgili görseller | `<bölüm>/outro/` (01.jpg, 02.jpg… ada göre sıralanır; jpg/png/tif/psd, her en-boy oranı) | Kullanıcı |
| Arka plan müziği | `<bölüm>/music/` (tek dosya) | Kullanıcı — Claude müziğe karışmaz |

`scripts/tools/new-episode.ps1` her yeni bölümde bu iki klasörü açar.

## Tasarım (sabit)
Video sonunda **tam ekran düz kararma** (1.2 sn, yumuşak S eğrisi, alfa üstünde → videonun üstüne biner; şerit/vinyet yok) · siyah zemin ·
görseller **ekranın ortasında, hareketsiz** (zoom/kayma yok), birbirine **0.5 sn çapraz solma** ile geçer, son görsel
siyaha söner · alt kısımda sayaç/çizgi **yok**.
Süre = 0.8 + N × 2.5 + 1.2 sn — **20 sn'yi geçmemeli** (YouTube bitiş ekranı sınırı); fazla görselde `perImage` düşer.

## Üretim
- Generator: `scripts/ae/outro.jsx` (ayrıntılı akış: `em-outro` skill'i)
- Bölümle: `-Config '{"episode":"<bölüm yolu>","format":"L1080","version":1}'`
- Bölümsüz/test: `-Config '{"images":"<repo>/templates/outro/sample","out":"<repo>/projects/_sandbox/outro","name":"template"}'`
- Render: `aerender.exe -project <aep>` → ProRes 4444 + alfa `.mov`
- Premiere: tam sekans kuralı `templates/premiere/youtube_long.md` — outro V2'de, videonun bitişinden 1.2 sn önce ·
  müzik A2'de, 0 → outro sonu, 3 sn fade in / 2 sn fade out

`sample/` — şablonu denemek için örnek görseller (düz renkli yer tutucular).

Adım adım Premiere MCP tarifi: `.claude/skills/em-premiere-bridge/references/tool-cache.md`.
