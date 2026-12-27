# editmark — Claude için proje beyni

editmark, bir video kanalının tüm post-prodüksiyon sistemidir: After Effects + Premiere Pro generator'ları, kodla video motoru,
skill'ler, script'ler ve MCP köprüleri. Bulut üretim servisi **kullanılmaz**; her şey lokal AE/Premiere/ffmpeg/kod ile üretilir.

## Önce kanal
Kanala özel her şey iki dosyada durur: `brand/brand.json` (ad, renk, font, hareket) ve `brand/channel.md` (kitle, ton, üretim
kararları). **`brand.json > channel.name` hâlâ "KANAL ADI" ise** kanal kurulmamıştır: video işine başlamadan `em-kanal-kur`
skill'ini öner. Metin, ses, ident, outro ve CTA kararlarında `brand/channel.md` skill'lerdeki varsayılanların önüne geçer.

## Çıktı formatları
| Kanal | Çözünürlük | FPS | Not |
|---|---|---|---|
| YouTube uzun | 1920×1080 veya 2560×1440 (2K) | 24 sinematik / 30 anlatım | 16:9 master |
| Shorts / Reels / TikTok | 1080×1920 | master ile aynı | 9:16, güvenli alan zorunlu |

Ayrıntı: `em-formats` skill'i.

## Klasörler
- `.claude/skills/` — tüm skill'ler (önek `em-`). Giriş noktası: `editmark` skill'i.
- `brand/brand.json` — **tek doğruluk kaynağı**: renk, font, hareket (easing/süre), güvenli alanlar. Script'ler buradan okur; değer kopyalama.
- `scripts/ae/` — ExtendScript (ES3!) generator'ları. `scripts/hf/` — kodla video motoru (HyperFrames, `em-code-video`).
- `scripts/setup/` — kurulum. `scripts/tools/` — yardımcı araçlar (yeni bölüm, AE script çalıştırma, altyazı, harita, kapak, teslim).
- `templates/episode/` — her video için kopyalanan iskelet. `templates/code-video/` — kod yolu örneği.
- `templates/outro/` — uzun videonun görselli outro'su. `templates/premiere/` — Premiere sekans kuralları.
- `projects/<YYYY-MM-DD_slug>/` — bölümler (git dışı).
- `assets/` — SFX, müzik, harita, font (lisans kaydı `assets/LICENSES.md`).
- `library/` — araç, MCP ve tasarım notları. `ideas/` — fikir havuzu (kurallar `ideas/README.md`).
- `tools/` — kurulumla gelen MCP sunucuları ve Python ortamı (git dışı).

## Kısa video hattı
Uçtan uca akış ve bilinen tuzaklar: `.claude/skills/editmark/references/reels-pipeline.md` — her yeni bölümde önce bunu oku.
**Her yeni videoda önce stil sorulur** (seçenekli menü): `.claude/skills/editmark/references/style-menu.md`. Kanal profilinde sabit
stil yazıyorsa sorma. Yeni stil geliştirince menüye satır ekle.

## Çalışma kuralları
1. Bir bölüm üzerinde çalışmadan önce o bölümün `edit-plan.md` dosyasını oku; tüm projeyi tarama.
2. AE/Premiere'e dokunan her işi önce **plan** olarak yaz (edit-plan), sonra MCP ile uygula.
3. MCP'de önce salt okunur doğrulama (`verify_premiere_connection`, AE `get-help`) çalıştır.
4. Yıkıcı işlemlerden (klip silme, proje üzerine yazma) önce kullanıcıya sor; her zaman `*_v###` artan sürüm kaydet.
5. Düzeltilen her hata ve yeni teknik → generator kodu ya da ilgili skill'in `references/` dosyasına **kural** olarak yazılır; skill gövdesi kısa kalır.
6. Kalıcı kanal kararı → `brand/channel.md > Karar günlüğü`. Gizli anahtarlar yalnızca `.env` içinde. Apify **nadiren** kullanılır (`em-research`).

## Token ekonomisi
- Skill gövdeleri < ~150 satır; detay `references/` altında, gerektiğinde okunur.
- Premiere MCP varsayılan "lazy toolset" modunda (`search_tools` → `invoke_tool`); `full` açma.
- Uzun log/ExtendScript çıktısını dosyaya yaz, sadece özetini oku. Ayrıntı: `library/token-economy.md`.
