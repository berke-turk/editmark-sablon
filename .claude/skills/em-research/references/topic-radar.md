# Konu radarı — video fikri araştırması

Amaç: kanal için hem **ilgi çeken** (viral sinyal) hem **doğru** (kaynaklı) konu bulmak. Konu alanları, dışarıda kalan konular ve
hassasiyetler `brand/channel.md`'de. Her tarama sonunda: kartlar `ideas/havuz.md`, özet `library/research/<tarih>_<konu>.md`.

## 1. Kategori ve kaynak tablosu (kanalına göre doldur)
İlk taramada kanalın 4–6 kategorisini bu biçimde çıkar ve `brand/channel.md > Konu alanları`na yaz.
| Kategori | Nerede aranır (öncelik sırası) | Not |
|---|---|---|
| Kalıcı bilgi (tarih, bilim, kültür) | ansiklopedi, akademik makale (DergiPark, Google Scholar), kurum/arşiv sitesi | Haber siteleri yalnız ipucu |
| Yeni bulgu / buluş | Nature/Science haberleri, ScienceDaily, kurum basın bülteni (NASA, CERN, üniversite, bakanlık) | Tek kaynaklı "devrim" haberlerine ⚠️ |
| Ödül / etkinlik takvimi | resmî site (ör. nobelprize.org) + haber ajansı özeti | Duyuru ve tören iki ayrı ilgi dalgası |
| Yıldönümü takvimi | kendi tablon (§5) | Yayın tarihini olayın gününe denk getir |
| Viral sinyal | Apify `clockworks/tiktok-scraper` hashtag taraması (SKILL.md > Apify kuralları) | Ana metrik izlenme/takipçi |

## 2. Akış
1. **Tara:** web araması — "<ay yıl> <konu> yeni bulgu", "biggest discoveries <yıl>", "<konu> nobody talks about".
2. **Ölç:** aynı konunun kanal dilindeki ilgisi (hashtag × 20). Boşluk = yabancı hesaplar milyon alıyor, kendi dilinde açıklayan yok.
3. **Doğrula:** her iddia için en az 1 kurum/akademik kaynak. Resmî açıklama tek kaynaksa "… göre" diye anlat. Rakam çelişkisi → aralık ver.
4. **Açı bul:** konuyu **gündelik bir şeye** bağla (mutfak, telefon, sokak). Soyut konu tek başına çekmez.
5. **Kartla:** `ideas/README.md` şablonu + **"Raf ömrü"** satırı (haber konusu kaç hafta sıcak kalır).

## 3. Kurallar
- **Haber konuları hızlı ölür:** 1–3 hafta sıcak; bu kartlar öne alınır ya da bir sonraki dalgaya (tören, açılış, yıldönümü) planlanır.
  Kalıcı açı (neden önemli, nasıl çalışır) her zaman haber açısından iyidir.
- **Gizem/komplo dili** ("neyi saklıyorlar") yalnız efsane çürütme formatında, kaynakla cevaplanarak.
- Abartı ("dünyanın en…", "ilk…") yalnız birincil kaynak öyle diyorsa. **"İlk X" iddiasında X'in türünü birincil kaynaktan al:**
  haber ve sosyal medya benzer türleri karıştırır. Kanca çoğu zaman tam bu farktır.
- Uydurma ses/görsel yok: kaynağı olmayan canlandırma "temsilî" diye etiketlenir.
- Süren soruşturma, kaza ve afetlerde yalnız resmî olgu; sebep ve senaryo tahmini yok.
- Kişiler hakkında kaynaksız iddia yok; sıfat yerine görev ve olgu.
- Basın fotoğrafında kullanım iznini kontrol et; tercih Wikimedia Commons ya da kendi çizimimiz.

## 4. Rakip, platform ve yorum taraması
- **Rakip profil:** `clockworks/tiktok-scraper` `profiles` + `profileSorting: popular`, 20 video/hesap. Aylık; "hangi konuya girdiler?"
- **Instagram:** `apify/instagram-hashtag-scraper`, `resultsType: reels`. Hashtag'te Türkçe karakter (ç, ğ, ı) → 0 sonuç; ASCII yaz.
  IG'de ana sinyal **paylaşım**, TikTok'ta **kayıt**.
- **YouTube Shorts:** `streamers/youtube-scraper`, `maxResults: 0` + `maxResultsShorts: 20`; uzun sürer, `get-actor-run` ile bekle.
- **Yorum madenciliği:** `postURLs` + `commentsPerPost: 40`. Tüm yorumlar tek dataset'e düşer → `videoWebUrl` ile grupla. Bak: takip
  soruları (= yeni video), düzeltmeler (= açı), kişisel katılım, tartışma (= risk).
- **Kendi videoların:** en çok izlenen 3 ile en az izlenen 3'ü karşılaştır (konu, kanca, süre, stil); sonucu `brand/channel.md > Karar günlüğü`ne yaz.

## 5. Yıldönümü takvimi (kanalına göre doldur)
| Tarih | Olay | Havuz bağlantısı |
|---|---|---|
| … | … | … |

## 6. Sıklık
Aylık konu radarı (ayın ilk haftası), 30–40 dk. Kullanıcı isterse zamanlanmış görev.
