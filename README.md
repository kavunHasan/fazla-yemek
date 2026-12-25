# Fazla Yemek

Restoran, market ve yemekhanelerde kalan yemeklerin uygun fiyata satıldığı ya da ihtiyacı olanlara ücretsiz verildiği uygulama. Deneme sürümü.

- **Uygulama:** https://kavunhasan.github.io/fazla-yemek/
- **Sunum görünümü (iki telefon yan yana):** https://kavunhasan.github.io/fazla-yemek/sunum.html

## Neler var?

- **Alıcı:** harita ve liste, arama, filtre, alerjen gizleme, işletme takibi, ayırtma, 4 haneli kod, puan verme, sorun bildirme
- **İşletme:** fotoğraflı ilan, sıcaklık ve süre kuralları, saat ilerledikçe düşen fiyat, kodla teslim, 7 günlük rapor
- **Gönüllü:** gelemeyenlere yemek taşıma. Adres, yemek işletmeden alınınca görünür
- **Dernek:** başvuru onayı (deneme kodu `2026`), kalan yemeği toplu alma

## Sınırları

Sunucu, üyelik, ödeme ve SMS yok. İşletmeler örnek. Veriler tarayıcıda durur, aynı tarayıcıdaki sekmeler birbirini görür ama iki ayrı cihaz görmez. Harita OpenStreetMap ve Leaflet ile çalışır.

## Geliştirme

Kurulum gerekmez. Kurallar `store.js`, ekranlar `app.js` içinde. Test: `node --test`
