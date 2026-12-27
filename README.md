# editmark — kendi kanalını kuran video üretim şablonu

Claude Code ile çalışan bir video üretim sistemi: konu araştırması, metin, motion grafik, harita, altyazı, kurgu, ses miksi,
kapak ve teslim dosyası. Görüntü iki yoldan üretilir ve ikisi de kendi bilgisayarında çalışır:

- **After Effects + Premiere Pro:** Claude programları MCP köprüsüyle sürer.
- **Kod (HTML → MP4):** After Effects gerekmez; ses değişince video kendini yeniden zamanlar.

Şablonda hazır kanal, bölüm ya da kişisel içerik yoktur. İndirir, "kanalımı kur" dersin, kendi kanalına dönüşür.

## Hızlı başlangıç
1. GitHub'da **Use this template → Create a new repository** (kendi hesabında, private önerilir) ya da depoyu klonla.
2. Klasörde Claude Code'u aç: `claude`
3. Şunu yaz: **"Kanalımı kur"**

`em-kanal-kur` skill'i eksik programları söyler, kanal adını, konunu, kitleni, tonunu ve rengini sorar; `brand/brand.json` ile
`brand/channel.md`'yi doldurur, logo/ident/outro üretir, ilk konu havuzunu ve ilk deneme bölümünü açar.

## Kurulum (Windows)
| Gerekli | Kod yolu | AE + Premiere yolu |
|---|---|---|
| [Claude Code](https://claude.com/claude-code), Git, ffmpeg (`winget install Gyan.FFmpeg.Essentials`), Chrome ya da Edge | ✔ | ✔ |
| Node.js | 22+ | 20+ |
| Python 3.10+ (altyazı, zamanlama, harita, kapak) | ✔ | ✔ |
| After Effects 2026 ve Premiere Pro 2026 (kendi lisansın) | — | ✔ |

```powershell
copy .env.example .env
```
Anahtarlar isteğe bağlıdır: ElevenLabs (yapay ses), Apify (sosyal medya taraması).

**Ortak:** altyazı, yer tutucu ses, harita ve kapak araçları (NVIDIA ekran kartın yoksa sonuna `-NoCuda` ekle):
```powershell
powershell -ExecutionPolicy Bypass -File scripts/setup/setup-tools.ps1
```
Fontlar (**yönetici** PowerShell'de; After Effects kullanıcı fontlarını açılışta görmediği için `-AllUsers` gerekir):
```powershell
powershell -ExecutionPolicy Bypass -File scripts/setup/fonts.ps1 -AllUsers
```

**Yalnız AE + Premiere yolu:** önce MCP sunucuları ve `.mcp.json`, sonra panel köprüleri:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/setup/setup-mcp.ps1
```
```powershell
powershell -ExecutionPolicy Bypass -File scripts/setup/setup-mcp.ps1 -Bridges
```
Premiere 26.5+ imzasız paneli reddeder; Premiere **kapalıyken**:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/setup/sign-premiere-cep.ps1
```
Son olarak:
- After Effects: *Edit > Preferences > Scripting & Expressions > Allow Scripts to Write Files and Access Network* açık;
  *Window > mcp-bridge-auto.jsx* → Auto-run.
- Premiere: *Window > Extensions > MCP Bridge* → Start.
- Adobe'yi `C:\Program Files\Adobe` dışına kurduysan `ADOBE_DIR` ortam değişkenine o klasörü yaz.

## Skill'ler
Skill'ler `.claude/skills/` içindedir; Claude Code'u bu klasörde açınca kendiliğinden yüklenir, ayrıca kurulum istemez.

| Skill | Ne yapar |
|---|---|
| `em-kanal-kur` | Kanal kurulumu: ad, konu, ton, renk, logo, ilk bölüm |
| `editmark` | Giriş noktası: isteği doğru skill'e yönlendirir, bölüm akışını yönetir |
| `em-research` | Konu, trend ve kaynak araştırması; fikir havuzu |
| `em-design-2026` | Görsel dil, stil kataloğu, kağıt/arşiv stili, harita, kapak |
| `em-style-kinetic-atlas` | Harita üstünde sürekli kamera hareketi stili |
| `em-code-video` | Kodla video (HyperFrames, Remotion, three.js) |
| `em-motion-text` | Başlık, lower third, altyazı, kinetik tipografi |
| `em-cinematic-edit` · `em-transitions` · `em-vfx-sfx` | Kurgu ritmi, geçiş, efekt ve ses |
| `em-app-promo` | Uygulama tanıtım / reklam videosu (glass UI) |
| `em-outro` · `em-formats` | Uzun video outro'su, format ve export |
| `em-ae-bridge` · `em-premiere-bridge` | After Effects ve Premiere'i sürme |

**Ek skill kurma:** `logo-design` (başka bir geliştiricinin MIT lisanslı paketi) ve GitHub'daki herhangi bir skill:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/setup/install-skills.ps1
```
```powershell
powershell -ExecutionPolicy Bypass -File scripts/setup/install-skills.ps1 -Repo kullanici/depo -Path skills/skill-adi
```
Skill'ler Claude'a talimat verir ve script çalıştırabilir; güvenmediğin depodan kurma, önce `SKILL.md`'sini oku.
**Kendi skill'in:** `.claude/skills/<ad>/SKILL.md` aç, başına `name` ve `description` yaz; Claude ne zaman kullanacağını
`description`'dan anlar.

## Yeni bölüm
Claude'a "yeni bölüm: …" de ya da iskeleti kendin aç:
```powershell
powershell -ExecutionPolicy Bypass -File scripts/tools/new-episode.ps1 -Slug konu-adi
```
Akış: araştırma → metin → ses → görsel → kurgu → teslim → kapak.
Örnek spec'ler: `templates/episode/beats.example.json` (AE), `templates/code-video/` (kod).

## Klasörler
| Klasör | İçerik |
|---|---|
| `brand/` | `brand.json` (ad, renk, font, hareket) + `channel.md` (kitle, ton, kararlar) + `logo/` |
| `scripts/ae` · `scripts/hf` · `scripts/tools` · `scripts/setup` | AE generator'ları · kod motoru · yardımcı araçlar · kurulum |
| `templates/` | Bölüm iskeleti, Premiere kuralları, outro, app promo, kodla video örneği |
| `projects/` | Bölümlerin (git'e girmez) |
| `ideas/` · `library/` | Fikir havuzu kuralları · araç ve stil notları |
| `assets/` | Sentetik SFX (hazır), müzik, harita verisi, lisans kaydı |

## Gizlilik ve lisans
- Şablon [MIT](LICENSE) lisanslıdır: kullan, değiştir, paylaş; yalnız lisans notunu koru. Ürettiğin videolar ve kanalın senindir.
  Kurulumda inen fontlar, harita verisi, programlar ve ek skill'ler kendi lisanslarına tabidir (`assets/LICENSES.md`).
- `.gitignore` bölümlerini, fikir havuzunu, logolarını, medyayı, `.env` ve `.mcp.json` dosyalarını dışarıda tutar.
  Private depoda bölüm metinlerini sürümlemek istersen `.gitignore` içindeki "kanal içeriği" bloğunu kaldır.
- Kullandığın her görsel, müzik ve font için `assets/LICENSES.md`'ye satır ekle. Para kazanan kanalda NC lisanslı görsel kullanma.
