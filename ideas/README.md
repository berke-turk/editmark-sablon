# ideas/ — fikir havuzu

İlk 2 saniyede merak uyandıracak, izleyicinin bilmediği gerçekler ve gözden kaçan açılar. Zaman zaman doldurulur; olgunlaşan fikir
`projects/<tarih_slug>/` bölümüne dönüşür. Bu dosya dışındaki her şey git'e girmez.

## Dosyalar
- `havuz.md` — tüm fikir kartları (tek dosya, kategori başlıkları altında).
- Bir fikir büyürse (çok kaynak, çekim planı) → `ideas/<slug>.md` olarak ayrılır, havuzda link kalır.

## Kart şablonu
```
### <Kısa başlık>
- **Kanca (ilk 2 sn):** <tek cümle, soru veya şaşırtıcı iddia>
- **Gerçek:** <1–2 cümle, doğrulanmış hali>
- **Açı / sürpriz:** <izleyicinin gözden kaçırdığı şey>
- **Çekim:** <gerekiyorsa nerede, ne çekilir> · **Grafik:** <ne üretilir>
- **Raf ömrü:** <kalıcı / kaç hafta>
- **Durum:** ✅ / ⚠️ / 🔍 · **Kaynak:** <link(ler)>
```

## Durum etiketleri — kural
- ✅ **Doğrulandı** — en az 1 güvenilir kaynak (akademik, kurum, ansiklopedi). Olduğu gibi anlatılabilir.
- ⚠️ **Tartışmalı / efsane** — yaygın anlatılıyor ama kaynağı zayıf. **Asla gerçek gibi anlatma**; "herkes bunu anlatıyor, peki doğru
  mu?" formatında kullan.
- 🔍 **Doğrulanacak** — henüz kaynak eklenmemiş. Bölüme girmeden önce ✅ veya ⚠️ olmalı.
- Rakam çelişkiliyse aralık ver ve kaynağı yaz.

## Seri kalıpları (tekrarlanabilir format)
1. **"Bunu her gün görüyorsun ama…"** — gündelik nesne/yer, gizli hikâye.
2. **"Efsane avcısı"** — popüler hikâyeyi kaynakla test et (⚠️ kartlar).
3. **"Altında / içinde ne var?"** — görünmeyen sistem, gizli katman.
4. **"Kelimenin yolculuğu"** — günlük bir kelimenin/ürünün dünyayı dolaşması.
5. **"Bu ay bulundu"** — yeni bulgu + neden önemli (raf ömrü kısa).
6. **"Mutfakta anlat"** — büyük buluşu gündelik bir nesneyle.
Konu bulma yöntemi: `.claude/skills/em-research/references/topic-radar.md`.

## Eski fotoğraf ve belge kaynakları
Sıra: ücretsiz arşivler → gerekirse Apify (önce maliyet + Actor adı söylenir, maxItems ≤ 50).
- **Wikimedia Commons**: lisansı dosya sayfasında yazar; kamu malı olanları tercih et.
- **Library of Congress**, **Openverse**, **Europeana**, **SALT Araştırma**: kullanım koşulunu her görselde kontrol et.
- Kural: kaynak + lisans her görsel için bölümün `media/SOURCES.md` dosyasına yazılır; lisansı belirsiz görsel kullanılmaz.
