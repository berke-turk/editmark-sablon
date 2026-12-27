# Token ekonomisi

1. **Skill katmanlama:** SKILL.md sadece karar/kural; tarifler `references/`'ta, gerektiğinde okunur.
2. **Premiere lazy toolset:** 5 araç görünür, gerisi `search_tools`. Bulunan araç adları
   `em-premiere-bridge/references/tool-cache.md`'ye yazılır → aynı arama tekrarlanmaz.
3. **Script > tek tek MCP çağrısı:** 10+ AE işlemi gerekiyorsa generator/jsx yaz, bir kez çalıştır.
4. **Plan dosyası hafızadır:** her oturum `edit-plan.md > 0. Durum` okunarak başlar; geçmiş tekrar türetilmez.
5. **Çıktıyı dosyaya:** npm/ffmpeg/render logları `tools/*.log` veya bölüm `cache/`; sadece `-Tail` oku.
6. **Görüntü/screenshot yerine yapılandırılmış okuma** (getLayerInfo, list_sequences).
7. Değerlendirilecek araçlar: `repos-watch.md` > Token kategorisi.
