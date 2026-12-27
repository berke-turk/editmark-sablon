---
name: em-research
description: Trend, viral konu ve kanalın konu alanındaki gündem (konu radarı), yeni bulgu ve buluşlar, referans video, rakip kanal, yeni motion tekniği, takip edilen repo ve MCP güncellemesi araştırması; library/ notlarını güncelleme. Apify'ı yalnızca nadir, gerçekten gerekli kazıma işlerinde kullanır. "Araştır", "konu bul", "trend", "viral", "yeni buluş", "repo güncel mi", "referans bul" denildiğinde kullan.
---

# Araştırma & kütüphane bakımı

## Öncelik sırası (ucuzdan pahalıya)
1. `library/` notları — zaten biliniyor mu?
2. WebSearch / WebFetch (GitHub README, changelog).
3. **Apify — son çare.** Sadece: YouTube/Instagram/TikTok'tan yapılandırılmış veri (ör. bir kanalın son 50 videosunun
   süre/başlık/izlenme listesi) gerektiğinde ve 1–2 başka yol başarısız olduysa.

## Apify kuralları
- Token: `.env > APIFY_TOKEN` (asla dosyaya/commit'e/çıktıya yazma). Oturumda Apify MCP/plugin varsa onu kullan.
- Çalıştırmadan önce kullanıcıya tahmini maliyeti ve Actor adını söyle; `maxItems` küçük tut (≤50).
- Sonuçları `library/research/<tarih>_<konu>.md` olarak özetle; ham veriyi saklama.
- Viral tarama: `clockworks/tiktok-scraper` (hashtag veya filtresiz `searchQueries`); sıralama/tarih filtresi + TR proxy → 0 sonuç.
  Ana metrik izlenme/takipçi oranı. Büyük dataset'i bağlama çekme: API'den scratchpad'e indir, script ile sırala.

## Konu radarı (video fikri araştırması)
Kanalın konu alanları `brand/channel.md`'de; sinyaller: viral videolar, yeni bulgular, ödül ve etkinlik takvimi, yıldönümleri. Kaynak listesi, sıklık, doğrulama ve kart kuralları: `references/topic-radar.md`.
Çıktı her zaman `ideas/havuz.md` kartı (✅/⚠️/🔍) + `library/research/<tarih>_<konu>.md` özeti.

## Repo takibi
`library/repos-watch.md` listesindeki her repo için: son release/commit tarihi, kırıcı değişiklik, yeni araç.
Değişiklik varsa tabloyu güncelle; MCP sunucusu güncellendiyse `scripts/setup/setup-mcp.ps1 -Update` öner.
Önerilen sıklık: ayda bir (kullanıcı isterse zamanlanmış görev olarak kurulabilir).
