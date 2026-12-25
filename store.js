// Uygulamanın kuralları. Ekranla ilgisi yok, bu yüzden Node ile test edilebiliyor.
// Sunucu olmadığı için veri tarayıcıda (localStorage) durur, açık sekmeler birbirini görür.
export const KEY = 'fazla-yemek-2', DK = 60000, GUNLUK = 2, DERNEK_KODU = '2026', PAY = 0.15;
export const ALERJENLER = ['Gluten', 'Süt', 'Yumurta', 'Fındık', 'Susam', 'Balık'];
export const TURLER = { corba: 'Çorba', yemek: 'Tencere yemeği', firin: 'Ekmek ve hamur işi', meyve: 'Meyve ve sebze', paket: 'Paketli ürün' };

const ILAN = [ // yer, yemek, tür, porsiyon, dakika, fiyat, eski, düşer, bilgi, alerjen, vejetaryen
  [2, 'Poğaça ve simit paketi', 'firin', 5, 170, 60, 150, true, 'Bugün pişti', ['Gluten', 'Süt', 'Susam'], true],
  [3, 'Tavuk sote ve bulgur', 'yemek', 4, 28, 80, 200, false, 'Sıcak, 66 °C', ['Gluten'], false],
  [4, 'Muz, elma ve domates', 'meyve', 8, 200, 0, 0, false, 'Hafif lekeli, sağlam', [], true],
  [5, 'Ezogelin çorbası', 'corba', 10, 80, 0, 0, false, 'Sıcak, 70 °C', ['Gluten'], true],
  [6, 'Sütlaç', 'paket', 6, 150, 45, 90, true, 'Soğuk, 4 °C', ['Süt'], true],
  [3, 'Zeytinyağlı taze fasulye', 'yemek', 6, 110, 70, 160, true, 'Soğuk, 4 °C', [], true],
];

export function bosDurum(now = Date.now()) {
  const S = {
    v: 2, next: 100, center: [40.9903, 29.029], isletme: 1,
    ben: { ad: '', hak: 'yok', takip: [], kacin: [], bildirim: 'hepsi' },
    yer: [
      { id: 1, ad: 'Merkez Yemekhanesi', tur: 'Yemekhane', dx: 250, dy: 310 },
      { id: 2, ad: 'Köşe Fırın', tur: 'Fırın', dx: -420, dy: 480 },
      { id: 3, ad: 'Çarşı Lokantası', tur: 'Lokanta', dx: -260, dy: -140 },
      { id: 4, ad: 'Mahalle Market', tur: 'Market', dx: 700, dy: -520 },
      { id: 5, ad: 'Yurt Kantini', tur: 'Yemekhane', dx: 520, dy: 830 },
      { id: 6, ad: 'Pastane Lale', tur: 'Pastane', dx: 90, dy: -640 },
    ],
    list: [], book: [], bekle: [], not: [],
    basvuru: [
      { id: 90, ad: 'Örnek kişi A', mahalle: 'Çarşı', kisi: 4, st: 'bekliyor' },
      { id: 91, ad: 'Örnek kişi B', mahalle: 'İstasyon', kisi: 1, st: 'bekliyor' },
    ],
    gecmis: { 1: [14, 9, 18, 11, 22, 16], 2: [6, 4, 8, 5, 7, 9], 3: [5, 8, 6, 4, 9, 7], 4: [12, 10, 7, 14, 9, 11], 5: [20, 16, 12, 18, 25, 14], 6: [3, 5, 4, 6, 5, 8] },
    artan: { 1: { 'Mercimek çorbası ve pilav': 34, 'Kuru fasulye ve pilav': 27, 'Etli türlü': 12 } },
  };
  ekleIlan(S, [1, 'Mercimek çorbası ve pilav', 'corba', 12, 95, 0, 0, false, 'Sıcak, 68 °C', ['Gluten'], true], now);
  ILAN.forEach(x => ekleIlan(S, x, now));
  return S;
}
function ekleIlan(S, [yer, food, cat, total, dk, price, old, dus, info, alerjen, veg], now) {
  S.list.push({ id: S.next++, yer, food, cat, total, start: now, until: now + dk * DK, price, old, dus, info, alerjen, veg, ornek: true });
}
// Örnek ilanların süresi dolunca yenileri gelir, kullanıcının kayıtlarına dokunulmaz.
export function tazele(S, now = Date.now()) {
  if (S.list.filter(l => l.ornek && l.yer !== 1 && acik(S, l, now)).length >= 3) return false;
  S.list = S.list.filter(l => !l.ornek || l.until > now || S.book.some(b => b.l === l.id));
  ILAN.forEach(x => { if (!S.list.some(l => l.yer === x[0] && l.food === x[1] && l.until > now)) ekleIlan(S, x, now); });
  return true;
}

export const ilan = (S, id) => S.list.find(l => l.id === id);
export const yer = (S, id) => S.yer.find(y => y.id === id);
export const kayit = (S, id) => S.book.find(b => b.id === id);
export const uzaklik = y => Math.max(50, Math.round(Math.hypot(y.dx, y.dy) / 50) * 50);
export const konum = (S, y) => [S.center[0] + y.dy / 111320, S.center[1] + y.dx / (111320 * Math.cos(S.center[0] * Math.PI / 180))];
export const kalan = (S, l) => l.total - S.book.filter(b => b.l === l.id && b.st !== 'iptal').reduce((t, b) => t + b.q, 0);
export const suresiVar = (l, now = Date.now()) => !l.kapali && l.until > now;
export const acik = (S, l, now = Date.now()) => suresiVar(l, now) && kalan(S, l) > 0;
// Saat ilerledikçe ucuzlar: sürenin ikinci yarısında %25, son 30 dakikada %50 daha düşük.
export function fiyat(l, now = Date.now()) {
  if (!l.price || !l.dus) return l.price;
  const k = l.until - now <= 30 * DK ? 0.5 : now - l.start >= (l.until - l.start) / 2 ? 0.75 : 1;
  return Math.max(5, Math.round(l.price * k / 5) * 5);
}
const ayniGun = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();
export const bugunUcretsiz = (S, now = Date.now()) => S.book.filter(b => b.kim === 'ben' && b.st !== 'iptal' && !b.tl && ayniGun(b.at, now)).reduce((t, b) => t + b.q, 0);
export function durum(S, b, now = Date.now()) {
  if (b.st !== 'ayrildi') return b.st;
  if (b.kurye === 'yolda') return 'yolda';
  return ilan(S, b.l).until < now ? 'gecti' : 'ayrildi';
}
export function bildir(S, rol, t, link, now = Date.now()) {
  S.not.unshift({ id: S.next++, rol, t, link, at: now, yeni: true });
  S.not.length = Math.min(S.not.length, 60);
}
const yeniKod = S => { let k; do k = String(1000 + Math.floor(Math.random() * 9000)); while (S.book.some(b => b.kod === k)); return k; };
const hata = t => ({ hata: t });

export function ayir(S, id, q, { kurye = false, adres = '' } = {}, now = Date.now()) {
  const l = ilan(S, id);
  if (!l || !suresiVar(l, now)) return hata('Bu ilan kapandı.');
  if (!Number.isInteger(q) || q < 1 || q > kalan(S, l)) return hata('Bu kadar porsiyon kalmadı.');
  if (!l.price) {
    if (S.ben.hak !== 'var') return hata('Ücretsiz yemek için önce dernek onayı gerekiyor.');
    if (bugunUcretsiz(S, now) + q > GUNLUK) return hata(`Günde en fazla ${GUNLUK} ücretsiz porsiyon alabilirsin.`);
  }
  if (kurye && l.price) return hata('Gönüllü kurye sadece ücretsiz yemeklerde var.');
  if (kurye && adres.trim().length < 5) return hata('Gönüllünün gelebilmesi için adresini yaz.');
  const b = { id: S.next++, l: id, q, kod: yeniKod(S), tl: fiyat(l, now) * q, at: now, st: 'ayrildi', kim: 'ben', kurye: kurye ? 'bekliyor' : null, adres: kurye ? adres.trim() : '' };
  S.book.push(b);
  bildir(S, 'ver:' + l.yer, `${q} porsiyon ayrıldı: ${l.food}`, `#/ver/ilan/${id}`, now);
  if (kurye) bildir(S, 'gonullu', `${yer(S, l.yer).ad} için taşıma isteği var.`, '#/gonullu', now);
  return b;
}
export function iptal(S, id, now = Date.now()) {
  const b = kayit(S, id);
  if (!b || durum(S, b, now) !== 'ayrildi') return hata('Bu kayıt artık iptal edilemez.');
  b.st = 'iptal';
  if (b.kurye === 'ustlenildi') bildir(S, 'gonullu', 'Üstlendiğin taşıma iptal edildi.', '#/gonullu', now);
  yerAcildi(S, ilan(S, b.l), now);
  return b;
}
function yerAcildi(S, l, now) {
  if (!S.bekle.includes(l.id) || !acik(S, l, now)) return;
  S.bekle = S.bekle.filter(x => x !== l.id);
  bildir(S, 'al', `Yer açıldı: ${l.food}`, `#/al/yemek/${l.id}`, now);
}
export function yayinla(S, d, now = Date.now()) {
  const food = (d.food || '').trim();
  if (!food) return hata('Ne kaldığını yaz.');
  if (!TURLER[d.cat]) return hata('Türünü seç.');
  if (!Number.isInteger(d.total) || d.total < 1 || d.total > 500) return hata('Porsiyon 1 ile 500 arasında olmalı.');
  if (d.sakla !== 'oda' && !Number.isFinite(d.isi)) return hata('Sıcaklığı yaz.');
  if (d.sakla === 'sicak' && d.isi < 65) return hata('Sıcak yemek en az 65 °C olmalı. Bu yemek paylaşılamaz.');
  if (d.sakla === 'soguk' && d.isi > 5) return hata('Soğuk yemek en fazla 5 °C olmalı. Bu yemek paylaşılamaz.');
  if (d.sakla === 'oda' && ['corba', 'yemek'].includes(d.cat)) return hata('Pişmiş yemek sıcak veya soğuk bekletilmeli.');
  if (['corba', 'yemek'].includes(d.cat) && d.dk > 120) return hata('Pişmiş yemek en fazla 2 saat yayında kalabilir.');
  if (d.ucretli && !(d.price >= 5 && d.old > d.price)) return hata('Yeni fiyat en az 5 TL ve eski fiyattan düşük olmalı.');
  if (!d.temiz) return hata('Servisten dönen yemek paylaşılamaz. Kutuyu işaretle.');
  const y = yer(S, S.isletme);
  const l = { id: S.next++, yer: y.id, food, cat: d.cat, total: d.total, start: now, until: now + d.dk * DK, price: d.ucretli ? d.price : 0, old: d.ucretli ? d.old : 0, dus: !!(d.ucretli && d.dus),
    info: d.sakla === 'oda' ? 'Oda sıcaklığında' : `${d.sakla === 'sicak' ? 'Sıcak' : 'Soğuk'}, ${d.isi} °C`, alerjen: d.alerjen || [], veg: !!d.veg, foto: d.foto || null };
  S.list.push(l);
  const a = S.artan[y.id] ||= {}; a[food] = (a[food] || 0) + d.total;
  if (S.ben.bildirim === 'hepsi' || S.ben.takip.includes(y.id)) bildir(S, 'al', `${y.ad} yemek ekledi: ${food}`, `#/al/yemek/${l.id}`, now);
  if (!l.price) bildir(S, 'dernek', `${y.ad}: ${d.total} porsiyon ücretsiz ${food}`, '#/dernek/yemekler', now);
  return l;
}
export function porsiyon(S, id, n, now = Date.now()) {
  const l = ilan(S, id);
  if (kalan(S, l) + n < 0) return hata('Ayrılmış porsiyonlardan aşağı inemezsin.');
  l.total += n; if (n > 0) yerAcildi(S, l, now);
  return l;
}
export function teslim(S, kod, now = Date.now()) {
  const b = S.book.find(x => x.kod === String(kod).trim());
  if (!b || b.st === 'iptal') return hata('Böyle bir kod yok.');
  const l = ilan(S, b.l);
  if (l.yer !== S.isletme) return hata(`Bu kod ${yer(S, l.yer).ad} için.`);
  if (b.st === 'alindi' || b.kurye === 'yolda') return hata('Bu kod daha önce kullanıldı.');
  if (l.until < now) return hata('Bu yemeğin süresi doldu.');
  if (b.kurye === 'bekliyor') return hata('Bunu gönüllü alacak ama henüz üstlenen yok.');
  if (b.kurye) { b.kurye = 'yolda'; bildir(S, 'al', 'Yemeğin yola çıktı.', `#/al/kod/${b.id}`, now); }
  else { b.st = 'alindi'; b.son = now; if (b.kim === 'ben') bildir(S, 'al', `Teslim alındı: ${l.food}`, `#/al/kod/${b.id}`, now); }
  b.verildi = now;
  return b;
}
export function ustlen(S, id, now = Date.now()) {
  const b = kayit(S, id);
  if (!b || b.kurye !== 'bekliyor' || durum(S, b, now) !== 'ayrildi') return hata('Bu istek artık açık değil.');
  b.kurye = 'ustlenildi'; bildir(S, 'al', 'Bir gönüllü yemeğini getirmeyi üstlendi.', `#/al/kod/${id}`, now);
  return b;
}
export function birak(S, id) { const b = kayit(S, id); if (b.kurye !== 'ustlenildi') return hata('Yemek alındıktan sonra bırakılamaz.'); b.kurye = 'bekliyor'; return b; }
export function ulastir(S, id, now = Date.now()) {
  const b = kayit(S, id);
  if (b.kurye !== 'yolda') return hata('Önce yemeği işletmeden almalısın.');
  b.kurye = 'bitti'; b.st = 'alindi'; b.son = now; bildir(S, 'al', 'Yemeğin kapında. Afiyet olsun.', `#/al/kod/${id}`, now);
  return b;
}
export function basvur(S, { ad, mahalle, kisi }, now = Date.now()) {
  if (!ad.trim() || !mahalle.trim()) return hata('Adını ve mahalleni yaz.');
  if (!Number.isInteger(kisi) || kisi < 1 || kisi > 20) return hata('Kişi sayısı 1 ile 20 arasında olmalı.');
  S.ben.ad = ad.trim(); S.ben.hak = 'bekliyor';
  S.basvuru.unshift({ id: S.next++, ad: ad.trim(), mahalle: mahalle.trim(), kisi, st: 'bekliyor', ben: true });
  bildir(S, 'dernek', `Yeni başvuru: ${ad.trim()}`, '#/dernek', now);
  return S.ben;
}
export function kodlaOnay(S, kod) { if (String(kod).trim() !== DERNEK_KODU) return hata('Bu kod doğru değil.'); S.ben.hak = 'var'; S.basvuru.filter(b => b.ben).forEach(b => { b.st = 'onay'; }); return S.ben; }
export function karar(S, id, onay, now = Date.now()) {
  const x = S.basvuru.find(b => b.id === id); x.st = onay ? 'onay' : 'ret';
  if (x.ben) { S.ben.hak = onay ? 'var' : 'yok'; bildir(S, 'al', onay ? 'Başvurun onaylandı, ücretsiz yemek alabilirsin.' : 'Başvurun onaylanmadı.', '#/al/profil', now); }
  return x;
}
export function toplu(S, id, now = Date.now()) {
  const l = ilan(S, id), q = kalan(S, l);
  if (!acik(S, l, now) || l.price) return hata('Bu yemek artık alınamaz.');
  const b = { id: S.next++, l: id, q, kod: yeniKod(S), tl: 0, at: now, st: 'ayrildi', kim: 'dernek', kurye: null, adres: '' };
  S.book.push(b); bildir(S, 'ver:' + l.yer, `Dernek kalan ${q} porsiyonu alacak: ${l.food}`, `#/ver/ilan/${id}`, now);
  return b;
}
export function puanla(S, id, n) { const b = kayit(S, id); if (b.st !== 'alindi') return hata('Önce yemeği almalısın.'); b.puan = n; return b; }
export function sorun(S, id, t, now = Date.now()) {
  const b = kayit(S, id), l = ilan(S, b.l);
  if (!t.trim()) return hata('Ne olduğunu kısaca yaz.');
  b.sorun = t.trim(); l.kapali = true;
  bildir(S, 'ver:' + l.yer, `Sorun bildirildi, ilan durduruldu: ${l.food}. "${t.trim()}"`, `#/ver/ilan/${l.id}`, now);
  bildir(S, 'dernek', `${yer(S, l.yer).ad} için sorun bildirildi: ${t.trim()}`, '#/dernek', now);
  return b;
}
export function puan(S, y) { const p = S.book.filter(b => b.puan && ilan(S, b.l).yer === y); return p.length ? { n: p.length, ort: p.reduce((t, b) => t + b.puan, 0) / p.length } : null; }
export function rapor(S, y, now = Date.now()) {
  const v = S.book.filter(b => b.verildi && ilan(S, b.l).yer === y);
  const bugun = v.filter(b => ayniGun(b.verildi, now));
  const gun = (S.gecmis[y] || [0, 0, 0, 0, 0, 0]).concat(bugun.reduce((t, b) => t + b.q, 0));
  return { gun, hafta: gun.reduce((a, b) => a + b, 0), gelir: Math.round(bugun.reduce((t, b) => t + b.tl, 0) * (1 - PAY)), artan: Object.entries(S.artan[y] || {}).sort((a, b) => b[1] - a[1]).slice(0, 4) };
}
