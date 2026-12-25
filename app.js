import * as K from './store.js';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const saat = t => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
const km = m => m < 1000 ? m + ' m' : (m / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' km';

/* ---------- Kayıt ---------- */
let S;
function yukle() {
  try { S = JSON.parse(localStorage.getItem(K.KEY)); } catch { S = null; }
  if (S?.v !== 2) { S = K.bosDurum(); kaydet(); } else if (K.tazele(S)) kaydet();
}
function kaydet() {
  const yaz = () => localStorage.setItem(K.KEY, JSON.stringify(S));
  try { yaz(); } catch { S.list.forEach(l => { l.foto = null; }); try { yaz(); } catch { /* gizli sekme */ } }
}
// Başka sekme bir şey değiştirmiş olabilir: önce son hali oku, sonra değiştir.
function yap(fn) { yukle(); const r = fn(); if (!r?.hata) kaydet(); return r; }

const ui = { ara: '', tur: 'hepsi', veg: false, sira: 'yakin', gorunum: 'liste', q: 1 };
const yol = () => location.hash.replace(/^#\/?/, '').split('/');
const git = h => { if (location.hash === h) ciz(); else location.hash = h; };

/* ---------- Ortak parçalar ---------- */
const SEKIL = {
  corba: '<path d="M12 34h56c0 17-12 28-28 28S12 51 12 34Z" fill="#2C1838"/><ellipse cx="40" cy="34" rx="28" ry="7" fill="#F4B72F"/><path d="M31 22c-4-5 4-7 0-12M41 22c-4-5 4-7 0-12M51 22c-4-5 4-7 0-12" stroke="#2C1838" stroke-width="3" fill="none" stroke-linecap="round"/>',
  yemek: '<circle cx="40" cy="40" r="29" fill="#FBF7F0"/><circle cx="40" cy="40" r="21" fill="#EFE7D8"/><path d="M38 38V20a19 19 0 0 0-17 22Z" fill="#D8492B"/><path d="M42 38h17a19 19 0 0 1-37 7Z" fill="#F4B72F"/>',
  firin: '<ellipse cx="40" cy="44" rx="29" ry="18" fill="#C9812F"/><path d="m24 36 7 15M37 32l7 19M51 33l5 14" stroke="#FBE0A6" stroke-width="4" stroke-linecap="round"/>',
  meyve: '<circle cx="31" cy="46" r="18" fill="#D8492B"/><circle cx="52" cy="48" r="15" fill="#F4B72F"/><path d="M31 29c0-8 5-13 11-14" stroke="#2C1838" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M40 22c8-7 15-4 18-1-6 5-12 6-18 1Z" fill="#55753C"/>',
  paket: '<path d="M18 28h44l-5 36H23Z" fill="#C9812F"/><path d="M14 20h52v9H14Z" fill="#2C1838"/><circle cx="40" cy="46" r="8" fill="#FBF7F0"/>',
};
const resim = (l, c = '') => l.foto ? `<img class="resim ${c}" src="${esc(l.foto)}" alt="">` : `<svg class="resim ${c}" viewBox="0 0 80 80" aria-hidden="true">${SEKIL[l.cat]}</svg>`;
const fiyatYaz = l => { const f = K.fiyat(l); return f ? `${f} TL <s>${l.old} TL</s>` : 'Ücretsiz'; };
function sure(l, ic) {
  if (l.kapali) return 'Durduruldu';
  const m = Math.ceil((l.until - Date.now()) / K.DK);
  return m <= 0 ? 'Süresi doldu' : m <= 30 ? `<b class="acil">Son ${m} dakika</b>` : `${ic ? 'en' : 'En'} geç ${saat(l.until)}`;
}
const bas = (t, geri, ek = '') => `<div class="bas">${geri ? `<a class="geri" href="${geri}">Geri</a>` : ''}<h1>${t}</h1>${ek}</div>`;
const bos = t => `<p class="bos">${t}</p>`;
const satir = L => `<dl>${L.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const btn = (is, t, id = '', c = 'ikinci') => `<button type="button" class="${c}" data-is="${is}" data-id="${id}">${t}</button>`;
const hataYeri = '<p class="hata" role="alert"></p>';

/* ---------- Alıcı ---------- */
function bulunan() {
  const a = ui.ara.toLocaleLowerCase('tr');
  return S.list.filter(l => K.suresiVar(l))
    .filter(l => ui.tur === 'hepsi' || (ui.tur === 'takip' ? S.ben.takip.includes(l.yer) : (ui.tur === 'ucretsiz') === !l.price))
    .filter(l => (!ui.veg || l.veg) && !l.alerjen.some(x => S.ben.kacin.includes(x)))
    .filter(l => !a || (l.food + ' ' + K.yer(S, l.yer).ad).toLocaleLowerCase('tr').includes(a))
    .sort((x, y) => (K.kalan(S, y) > 0) - (K.kalan(S, x) > 0) || (ui.sira === 'fiyat' ? K.fiyat(x) - K.fiyat(y) : ui.sira === 'sure' ? x.until - y.until : K.uzaklik(K.yer(S, x.yer)) - K.uzaklik(K.yer(S, y.yer))));
}
const kart = l => { const y = K.yer(S, l.yer), k = K.kalan(S, l);
  return `<a class="kart ${k ? '' : 'bitti'}" href="#/al/yemek/${l.id}">${resim(l)}<span class="kb"><span class="ad">${esc(l.food)}</span><span>${esc(y.ad)}, ${km(K.uzaklik(y))}</span><span>${k ? `${k} porsiyon kaldı` : 'Bitti'}, ${sure(l, true)}</span></span><span class="fiyat">${fiyatYaz(l)}</span></a>`; };
const sonuc = () => { const L = bulunan(); return L.map(kart).join('') || bos('Aramana uyan yemek yok. Filtreleri değiştirip tekrar bakabilirsin.'); };
const secili = (g, k, t) => `<button type="button" data-is="filtre" data-g="${g}" data-k="${k}" aria-pressed="${String(ui[g]) === String(k)}">${t}</button>`;

const AL = {
  '': () => `${bas('Yakındaki yemekler', '', `<div class="gecis">${secili('gorunum', 'liste', 'Liste')}${secili('gorunum', 'harita', 'Harita')}</div>`)}
    <input type="search" id="ara" placeholder="Yemek veya işletme ara" aria-label="Yemek veya işletme ara" value="${esc(ui.ara)}">
    <div class="cipler">${secili('tur', 'hepsi', 'Hepsi')}${secili('tur', 'ucretsiz', 'Ücretsiz')}${secili('tur', 'indirimli', 'İndirimli')}${secili('tur', 'takip', 'Takip')}
    <button type="button" data-is="veg" aria-pressed="${ui.veg}">Vejetaryen</button></div>
    <label class="sira">Sırala <select id="sira">${[['yakin', 'En yakın'], ['sure', 'Süresi az kalan'], ['fiyat', 'En ucuz']].map(([k, t]) => `<option value="${k}" ${ui.sira === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
    <div id="sonuc">${sonuc()}</div>`,
  yemek(id) {
    const l = K.ilan(S, id); if (!l) return yok('#/al');
    const y = K.yer(S, l.yer), k = K.kalan(S, l), p = K.puan(S, y.id), hak = l.price ? 10 : K.GUNLUK - K.bugunUcretsiz(S), max = Math.min(k, hak), [e, b] = K.konum(S, y);
    ui.q = Math.max(1, Math.min(ui.q, max));
    let alt;
    if (!K.suresiVar(l)) alt = bos('Bu ilan kapandı.');
    else if (!k) alt = S.bekle.includes(l.id) ? bos('Yer açılırsa haber vereceğiz.') : `<p>Bu yemek bitti. Biri iptal ederse yer açılabilir.</p>${btn('bekle', 'Yer açılırsa haber ver', l.id, 'ana')}`;
    else if (!l.price && S.ben.hak !== 'var') alt = S.ben.hak === 'bekliyor' ? '<p class="kutu">Başvurun dernekte bekliyor. Onaylanınca bu yemeği ayırtabilirsin.</p>' : '<p class="kutu">Ücretsiz yemekler dernek onayı olan kişiler için. Bir kez başvurman yeterli.</p><a class="ana" href="#/al/profil">Başvur</a>';
    else if (max < 1) alt = bos('Bugünkü 2 ücretsiz porsiyon hakkını kullandın. Yarın tekrar alabilirsin.');
    else alt = `<form data-form="ayir" data-id="${l.id}" novalidate><div class="adet"><span>Kaç porsiyon?</span><div><button type="button" data-is="adet" data-n="-1" aria-label="Azalt">−</button><output data-max="${max}" data-tl="${K.fiyat(l)}">${ui.q}</output><button type="button" data-is="adet" data-n="1" aria-label="Artır">+</button></div></div>
      ${l.price ? '' : '<label class="onay"><input type="checkbox" name="kurye"><span>Gelemiyorum, gönüllü getirsin (ücretsiz)</span></label><label data-kurye hidden>Adresin<input type="text" name="adres" maxlength="120" autocomplete="street-address"></label>'}
      ${hataYeri}<button class="ana">${l.price ? `Ayırt, ${K.fiyat(l) * ui.q} TL` : 'Ayırt'}</button>${l.price ? '<p class="ince">Deneme sürümünde ödeme alınmaz.</p>' : ''}</form>`;
    return `${bas('', '#/al')}<div class="iki"><div>${resim(l, 'buyuk')}</div><div><h1>${esc(l.food)}</h1><p class="fiyat iri">${fiyatYaz(l)}</p>
      ${l.dus && K.suresiVar(l) ? '<p class="ince">Fiyatı saat ilerledikçe düşer. Ayırttığın andaki fiyat geçerli olur.</p>' : ''}
      ${satir([['Kalan', `${k} porsiyon`], ['Teslim', sure(l)], ['Durumu', esc(l.info)], ['Alerjen', l.alerjen.length ? esc(l.alerjen.join(', ')) : 'Belirtilmedi'], ['Vejetaryen', l.veg ? 'Evet' : 'Hayır']])}
      <div class="yer"><div><strong>${esc(y.ad)}</strong><p>${y.tur}, ${km(K.uzaklik(y))}${p ? `, ${p.ort.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} puan (${p.n})` : ''}</p></div>
      <button type="button" class="ikinci" data-is="takip" data-id="${y.id}" aria-pressed="${S.ben.takip.includes(y.id)}">${S.ben.takip.includes(y.id) ? 'Takiptesin' : 'Takip et'}</button></div>
      <p><a href="https://www.openstreetmap.org/?mlat=${e.toFixed(5)}&mlon=${b.toFixed(5)}#map=17/${e.toFixed(5)}/${b.toFixed(5)}" target="_blank" rel="noopener">Haritada aç</a></p>${alt}</div></div>`;
  },
  kodlar() {
    const D = { ayrildi: '', yolda: 'Yolda', gecti: 'Süresi geçti', alindi: 'Alındı', iptal: 'İptal' };
    const B = S.book.filter(b => b.kim === 'ben').reverse();
    return bas('Kodlarım') + (B.map(b => { const l = K.ilan(S, b.l), d = K.durum(S, b); return `<a class="kart ${['ayrildi', 'yolda'].includes(d) ? '' : 'bitti'}" href="#/al/kod/${b.id}">${resim(l)}<span class="kb"><span class="ad">${esc(l.food)}</span><span>${esc(K.yer(S, l.yer).ad)}, ${b.q} porsiyon</span></span><span class="fiyat">${D[d] || b.kod}</span></a>`; }).join('') || bos('Henüz yemek ayırtmadın.') + '<a class="ana dar" href="#/al">Yemeklere bak</a>');
  },
  kod(id) {
    const b = K.kayit(S, id); if (!b) return yok('#/al/kodlar');
    const l = K.ilan(S, b.l), y = K.yer(S, l.yer), d = K.durum(S, b), adim = ['bekliyor', 'ustlenildi', 'yolda', 'bitti'].indexOf(b.kurye);
    const ust = { ayrildi: 'Yemeğin ayrıldı', yolda: 'Yemeğin yolda', gecti: 'Süresi geçti', alindi: 'Afiyet olsun', iptal: 'İptal edildi' }[d];
    return `${bas(ust, '#/al/kodlar')}<div class="dar">
      ${d === 'ayrildi' && !b.kurye ? `<p>${saat(l.until)} olmadan git ve bu kodu göster.</p><div class="kod">${b.kod}</div>` : ''}
      ${b.kurye && d !== 'iptal' ? `<ol class="adim">${['Gönüllü aranıyor', 'Gönüllü bulundu', 'Yemek yolda', 'Teslim edildi'].map((t, i) => `<li class="${i < adim ? 'gecti' : i === adim ? 'simdi' : ''}">${t}</li>`).join('')}</ol>` : ''}
      ${satir([['Yer', `${esc(y.ad)}, ${km(K.uzaklik(y))}`], ['Yemek', esc(l.food)], ['Porsiyon', b.q], ['Tutar', b.tl ? b.tl + ' TL' : 'Ücretsiz'], ...(b.adres ? [['Adres', esc(b.adres)]] : [])])}
      ${d === 'ayrildi' ? btn('iptal', 'İptal et', b.id) : ''}
      ${d === 'alindi' ? `<h2>Yemek nasıldı?</h2><div class="puan" role="group" aria-label="Puan ver">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-is="puan" data-id="${b.id}" data-n="${n}" aria-pressed="${b.puan === n}">${n}</button>`).join('')}</div><p class="ince">1 kötü, 5 çok iyi</p>
        ${b.sorun ? '<p class="kutu">Sorunu bildirdin. İlan durduruldu, işletmeye ve derneğe haber verildi.</p>' : `<details><summary>Yemekte sorun vardı</summary><form data-form="sorun" data-id="${b.id}" novalidate><label>Ne oldu?<input type="text" name="t" maxlength="150"></label>${hataYeri}<button class="ikinci">Bildir ve ilanı durdur</button></form></details>`}` : ''}</div>`;
  },
  profil() {
    const B = S.book.filter(b => b.kim === 'ben' && b.st === 'alindi'), n = B.reduce((t, b) => t + b.q, 0), kar = B.reduce((t, b) => t + (b.tl ? K.ilan(S, b.l).old * b.q - b.tl : 0), 0);
    return `${bas('Profil')}<div class="iki esit"><section><h2>Ücretsiz yemek hakkı</h2>
      ${S.ben.hak === 'var' ? `<p class="kutu">Onaylı. Bugün ${Math.max(0, K.GUNLUK - K.bugunUcretsiz(S))} porsiyon hakkın var.</p>` : S.ben.hak === 'bekliyor' ? '<p class="kutu">Başvurun dernekte bekliyor.</p>' : `
      <p>Başvurunu dernek inceler. İşletmeler bu bilgileri görmez.</p><form data-form="basvur" novalidate><label>Adın<input type="text" name="ad" maxlength="40" autocomplete="given-name"></label><div class="yan"><label>Mahallen<input type="text" name="mahalle" maxlength="40"></label><label>Evde kaç kişi?<input type="number" name="kisi" value="1" min="1" max="20"></label></div>${hataYeri}<button class="ana">Başvur</button></form>`}
      ${S.ben.hak === 'var' ? '' : `<details><summary>Dernek kodum var</summary><form data-form="dkod" novalidate><label>Kod<input type="text" name="kod" inputmode="numeric" maxlength="4"></label><p class="ince">Deneme kodu: ${K.DERNEK_KODU}</p>${hataYeri}<button class="ikinci">Onayla</button></form></details>`}
      <h2>Şimdiye kadar</h2>${satir([['Aldığın yemek', `${n} porsiyon`], ['Cebinde kalan', `${kar} TL`]])}</section>
      <section><h2>Yemediğim şeyler</h2><p>İşaretlediklerini içeren yemekler listede çıkmaz.</p><div class="cipler">${K.ALERJENLER.map(a => `<button type="button" data-is="kacin" data-k="${a}" aria-pressed="${S.ben.kacin.includes(a)}">${a}</button>`).join('')}</div>
      <h2>Bildirimler</h2><label>Yeni yemek eklenince<select id="bildirim"><option value="hepsi" ${S.ben.bildirim === 'hepsi' ? 'selected' : ''}>Hepsini haber ver</option><option value="takip" ${S.ben.bildirim === 'takip' ? 'selected' : ''}>Sadece takip ettiklerimi haber ver</option></select></label>
      <h2>Konum</h2><p>İzin verirsen örnek işletmeler bulunduğun yerin çevresine taşınır. Konumun bu cihazda kalır, harita görüntüsü OpenStreetMap’ten gelir.</p>${btn('konum', 'Konumumu kullan')}</section></div>`;
  },
};
const yok = g => bas('Bulunamadı', g) + bos('Bu kayıt silinmiş olabilir.');

/* ---------- İşletme ---------- */
const VER = {
  '': () => {
    const L = S.list.filter(l => l.yer === S.isletme).sort((a, b) => K.suresiVar(b) - K.suresiVar(a) || b.id - a.id);
    return `${bas('İlanlar', '', `<label class="sira">İşletme <select id="isletme">${S.yer.map(y => `<option value="${y.id}" ${y.id === S.isletme ? 'selected' : ''}>${esc(y.ad)}</option>`).join('')}</select></label>`)}
      <div class="yan dar"><a class="ana" href="#/ver/ekle">Yemek ekle</a><a class="ikinci" href="#/ver/teslim">Kod gir</a></div>
      ${L.map(l => { const v = S.book.filter(b => b.l === l.id && b.verildi).reduce((t, b) => t + b.q, 0), k = K.kalan(S, l);
        return `<a class="kart ${K.suresiVar(l) ? '' : 'bitti'}" href="#/ver/ilan/${l.id}">${resim(l)}<span class="kb"><span class="ad">${esc(l.food)}</span><span>${k} kaldı, ${l.total - k - v} ayrıldı, ${v} verildi</span><span>${sure(l)}</span></span><span class="fiyat">${fiyatYaz(l)}</span></a>`; }).join('') || bos('Henüz ilan yok.')}`;
  },
  ekle: () => {
    const T = Object.keys(S.artan[S.isletme] || {}).slice(0, 4);
    return `${bas('Yemek ekle', '#/ver')}<form class="dar" data-form="ekle" novalidate>
      ${T.length ? `<p class="etiket">Daha önce eklediklerin</p><div class="cipler">${T.map(t => `<button type="button" data-is="sablon" data-k="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
      <label>Ne kaldı?<input type="text" name="food" maxlength="60" autocomplete="off"></label>
      <div class="yan"><label>Türü<select name="cat">${Object.entries(K.TURLER).map(([k, t]) => `<option value="${k}" ${k === 'yemek' ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>Kaç porsiyon?<input type="number" name="total" min="1" max="500" value="10"></label></div>
      <div class="yan"><label>Nasıl bekliyor?<select name="sakla"><option value="sicak">Sıcak</option><option value="soguk">Soğuk</option><option value="oda">Oda sıcaklığında</option></select></label><label data-isi>Sıcaklık (°C)<input type="number" name="isi" value="68"></label></div>
      <label>Ne kadar yayında kalsın?<select name="dk"><option value="60">1 saat</option><option value="90">1,5 saat</option><option value="120" selected>2 saat</option><option value="240">4 saat (pişmiş yemekte olmaz)</option></select></label>
      <p class="etiket">Alerjenler</p><div class="kutular">${K.ALERJENLER.map(a => `<label class="onay"><input type="checkbox" name="alerjen" value="${a}"><span>${a}</span></label>`).join('')}</div>
      <label class="onay"><input type="checkbox" name="veg"><span>Vejetaryen</span></label>
      <label>Ücret<select name="ucretli"><option value="">Ücretsiz ver</option><option value="1">İndirimli sat</option></select></label>
      <div data-ucret hidden><div class="yan"><label>Eski fiyat (TL)<input type="number" name="old" min="1"></label><label>Yeni fiyat (TL)<input type="number" name="price" min="5"></label></div><label class="onay"><input type="checkbox" name="dus" checked><span>Saat ilerledikçe ucuzlasın (yarıda %25, son 30 dakikada %50)</span></label></div>
      <label>Fotoğraf (isteğe bağlı)<input type="file" name="foto" accept="image/*"></label>
      <label class="onay"><input type="checkbox" name="temiz"><span>Bu yemek servise çıkmadı, tabaktan veya masadan dönmedi.</span></label>
      ${hataYeri}<button class="ana">Yayınla</button></form>`;
  },
  ilan(id) {
    const l = K.ilan(S, id); if (!l || l.yer !== S.isletme) return yok('#/ver');
    const B = S.book.filter(b => b.l === l.id && b.st !== 'iptal');
    return `${bas(esc(l.food), '#/ver')}<div class="iki esit"><section>${satir([['Fiyat', fiyatYaz(l)], ['Teslim', sure(l)], ['Durumu', esc(l.info)], ['Kalan', K.kalan(S, l) + ' porsiyon']])}
      ${K.suresiVar(l) ? `<div class="adet"><span>Porsiyonu değiştir</span><div><button type="button" data-is="porsiyon" data-id="${l.id}" data-n="-1" aria-label="Bir azalt">−</button><button type="button" data-is="porsiyon" data-id="${l.id}" data-n="1" aria-label="Bir artır">+</button></div></div>${btn('kapat', 'İlanı kapat', l.id)}` : ''}</section>
      <section><h2>Ayıranlar</h2>${B.map(b => `<div class="sat"><span>${b.kim === 'dernek' ? 'Dernek' : b.kurye ? 'Gönüllü alacak' : 'Alıcı'}, ${b.q} porsiyon</span><strong>${b.verildi ? 'Verildi' : K.durum(S, b) === 'gecti' ? 'Gelmedi' : 'Bekliyor'}</strong></div>${b.sorun ? `<p class="hata">Sorun: ${esc(b.sorun)}</p>` : ''}`).join('') || bos('Henüz ayıran yok.')}<p class="ince">Kimin ücretsiz aldığı burada yazmaz.</p></section></div>`;
  },
  teslim: () => `${bas('Kod gir', '#/ver')}<form class="dar" data-form="teslim" novalidate><label>Gelen kişinin 4 haneli kodu<input class="kodgir" type="text" name="kod" inputmode="numeric" maxlength="4" autocomplete="off"></label>${hataYeri}<button class="ana">Teslim et</button></form>`,
  tamam(id) { const b = K.kayit(S, id); if (!b) return yok('#/ver'); return `${bas('Kod doğru')}<div class="dar"><p class="irimetin">${b.q} porsiyon ${esc(K.ilan(S, b.l).food)}</p><a class="ana" href="#/ver/teslim">Sıradaki kod</a><a class="ikinci" href="#/ver">Bitti</a></div>`; },
  rapor() {
    const r = K.rapor(S, S.isletme), m = Math.max(...r.gun, 1), g = i => i === 6 ? 'Bugün' : new Date(Date.now() - (6 - i) * 864e5).toLocaleDateString('tr-TR', { weekday: 'short' }), p = K.puan(S, S.isletme);
    return `${bas('Rapor')}<div class="iki esit"><section><h2>Son 7 günde verilen porsiyon: ${r.hafta}</h2><div class="grafik">${r.gun.map((n, i) => `<div><span>${n}</span><i style="height:${Math.round(n / m * 150)}px"></i><small>${g(i)}</small></div>`).join('')}</div><p class="ince">Önceki 6 gün örnek veridir, bugün senin girdiklerindir.</p></section>
      <section><h2>Bugün</h2>${satir([['Verilen', `${r.gun[6]} porsiyon`], ['Satıştan kalan', `${r.gelir} TL`], ['Puan', p ? p.ort.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) : 'Henüz yok']])}
      <h2>En çok artan yemekler</h2>${r.artan.length ? satir(r.artan.map(([a, n]) => [esc(a), n + ' porsiyon'])) + '<p class="ince">Sürekli artan yemeği biraz daha az pişirmek israfı baştan azaltır.</p>' : bos('Yemek ekledikçe burada görünür.')}</section></div>`;
  },
};

/* ---------- Gönüllü ve dernek ---------- */
const GONULLU = {
  '': () => {
    const B = S.book.filter(b => b.kurye), acik = B.filter(b => b.kurye === 'bekliyor' && K.durum(S, b) === 'ayrildi'), bende = B.filter(b => b.kurye === 'yolda' || (b.kurye === 'ustlenildi' && K.durum(S, b) === 'ayrildi')), biten = B.filter(b => b.kurye === 'bitti').length;
    const is = (b, ic) => { const l = K.ilan(S, b.l), y = K.yer(S, l.yer); return `<div class="is">${resim(l)}<div><strong>${b.q} porsiyon ${esc(l.food)}</strong><p>${esc(y.ad)}, ${km(K.uzaklik(y))}. ${b.kurye === 'yolda' ? '' : sure(l)}</p>${ic(b)}</div></div>`; };
    return `${bas('Taşıma istekleri')}<div class="iki esit"><section><h2>Üstlendiklerin</h2>${bende.map(b => is(b, b => b.kurye === 'yolda' ? `<p>Adres: <strong>${esc(b.adres)}</strong></p>${btn('ulastir', 'Teslim ettim', b.id, 'ana')}` : `<p>İşletmede bu kodu göster:</p><div class="kod kucuk">${b.kod}</div>${btn('birak', 'Bırak', b.id)}`)).join('') || bos('Şu an üstlendiğin iş yok.')}</section>
      <section><h2>Açık istekler</h2>${acik.map(b => is(b, b => btn('ustlen', 'Ben götürürüm', b.id, 'ana'))).join('') || bos('Şu an bekleyen istek yok.')}<p class="ince">Alıcının adresini yemeği işletmeden aldıktan sonra görürsün. Bugüne kadar ${biten} teslimat yaptın.</p></section></div>`;
  },
};
const DERNEK = {
  '': () => {
    const B = S.basvuru.filter(b => b.st === 'bekliyor'), E = S.basvuru.filter(b => b.st !== 'bekliyor');
    return `${bas('Başvurular')}<div class="iki esit"><section><h2>Bekleyen (${B.length})</h2>${B.map(b => `<div class="is"><div><strong>${esc(b.ad)}</strong><p>${esc(b.mahalle)}, ${b.kisi} kişi</p><div class="yan">${btn('onayla', 'Onayla', b.id, 'ana')}${btn('reddet', 'Reddet', b.id)}</div></div></div>`).join('') || bos('Bekleyen başvuru yok.')}</section>
      <section><h2>Sonuçlananlar</h2>${E.map(b => `<div class="sat"><span>${esc(b.ad)}</span><strong>${b.st === 'onay' ? 'Onaylı' : 'Reddedildi'}</strong></div>`).join('') || bos('Henüz yok.')}</section></div>`;
  },
  yemekler: () => {
    const L = S.list.filter(l => !l.price && K.acik(S, l)).sort((a, b) => a.until - b.until), B = S.book.filter(b => b.kim === 'dernek').reverse();
    return `${bas('Toplu alma')}<div class="iki esit"><section><h2>Ücretsiz yemekler</h2>${L.map(l => `<div class="is">${resim(l)}<div><strong>${esc(l.food)}</strong><p>${esc(K.yer(S, l.yer).ad)}. ${sure(l)}</p>${btn('toplu', `Kalan ${K.kalan(S, l)} porsiyonu al`, l.id, 'ana')}</div></div>`).join('') || bos('Şu an ücretsiz yemek yok.')}</section>
      <section><h2>Alacakların</h2>${B.map(b => `<div class="sat"><span>${b.q} porsiyon ${esc(K.ilan(S, b.l).food)}<br>${esc(K.yer(S, K.ilan(S, b.l).yer).ad)}</span><strong>${b.st === 'alindi' ? 'Alındı' : K.durum(S, b) === 'gecti' ? 'Süresi geçti' : b.kod}</strong></div>`).join('') || bos('Henüz yok.')}</section></div>`;
  },
};
const ROL = {
  al: { ad: 'Alıcı', v: AL, menu: [['', 'Yemekler'], ['kodlar', 'Kodlarım'], ['profil', 'Profil']] },
  ver: { ad: 'İşletme', v: VER, menu: [['', 'İlanlar'], ['ekle', 'Yemek ekle'], ['teslim', 'Kod gir'], ['rapor', 'Rapor']] },
  gonullu: { ad: 'Gönüllü', v: GONULLU, menu: [['', 'İstekler']] },
  dernek: { ad: 'Dernek', v: DERNEK, menu: [['', 'Başvurular'], ['yemekler', 'Toplu alma']] },
};
const giris = () => `<div class="giris"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="#EFE7D8"/><path d="M52 52V16a36 36 0 1 1-36 36Z" fill="#F4B72F"/><path d="M46 46H10A36 36 0 0 1 46 10Z" fill="#D8492B"/></svg>
  <h1>Bugün kalan yemekler</h1><p>İşletmeler kalan yemeği ekler, sen uygun fiyata ya da ücretsiz alırsın.</p>
  <div class="roller">${[['al', 'Yemek almak istiyorum', 'Yakındaki yemeklere bak ve ayırt'], ['ver', 'İşletmeyim', 'Kalan yemeği ekle, kodla teslim et'], ['gonullu', 'Gönüllüyüm', 'Gelemeyenlere yemek götür'], ['dernek', 'Dernek veya belediyeyim', 'Başvuruları onayla, toplu yemek al']].map(([k, t, a]) => `<a href="#/${k}"><strong>${t}</strong><span>${a}</span></a>`).join('')}</div>
  <p class="ince">Bu bir deneme sürümü. İşletmeler örnek, kayıtlar yalnızca bu tarayıcıda durur. <button type="button" class="link" data-is="sifirla">Her şeyi sıfırla</button> <a class="genis" href="sunum.html">İki telefonu yan yana aç</a></p></div>`;

/* ---------- Çizim ---------- */
const benim = rol => S.not.filter(n => n.rol === (rol === 'ver' ? 'ver:' + S.isletme : rol));
let kirli = false; // formda henüz gönderilmemiş yazı var mı
function ciz() {
  kirli = false;
  const [rol, v = '', id] = yol(), R = ROL[rol];
  document.body.className = R ? 'rol' : 'ilk';
  const yeni = R ? benim(rol).filter(n => n.yeni).length : 0;
  const ana = { yemek: '', kod: 'kodlar', ilan: '', tamam: 'teslim' }[v] ?? v;
  const menu = R ? R.menu.map(([k, t]) => `<a href="#/${rol}${k && '/' + k}" ${ana === k ? 'aria-current="page"' : ''}>${t}</a>`).join('') : '';
  $('#ust').innerHTML = R ? `<a class="logo" href="#/">Fazla Yemek</a><nav aria-label="Üst menü">${menu}</nav><a class="rolad" href="#/" aria-label="Rolü değiştir, şu an ${R.ad}">${R.ad}</a><button type="button" class="zil" data-is="bildirimler">Bildirimler${yeni ? ` <b>${yeni}</b>` : ''}</button>` : '';
  $('#alt').innerHTML = menu; $('#alt').hidden = !R || R.menu.length < 2;
  const f = R ? (R.v[v] || R.v['']) : giris;
  $('#icerik').innerHTML = f(+id);
  const h = rol === 'al' && !v; $('#sayfa').className = h ? 'haritali ' + ui.gorunum : '';
  $('#harita').hidden = !h; if (h) haritaCiz();
}
let harita, isaret, merkez;
function haritaCiz() {
  if (!window.L) { $('#harita').textContent = 'Harita yüklenemedi. Listeyi kullanabilirsin.'; return; }
  if (!harita) { $('#harita').textContent = ''; harita = L.map('harita', { scrollWheelZoom: false }); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(harita); isaret = L.layerGroup().addTo(harita); }
  if (merkez !== S.center.join()) { harita.setView(S.center, 15); merkez = S.center.join(); }
  harita.invalidateSize(); isaret.clearLayers();
  L.circleMarker(S.center, { radius: 8, color: '#fff', weight: 3, fillColor: '#1F5FBF', fillOpacity: 1 }).bindTooltip('Sen').addTo(isaret);
  const g = Object.groupBy ? Object.groupBy(bulunan().filter(l => K.acik(S, l)), l => l.yer) : bulunan().filter(l => K.acik(S, l)).reduce((a, l) => ((a[l.yer] ||= []).push(l), a), {});
  for (const [y, X] of Object.entries(g)) { const e = K.yer(S, +y), en = Math.min(...X.map(l => K.fiyat(l)));
    L.marker(K.konum(S, e), { title: e.ad, icon: L.divIcon({ className: 'pin' + (en ? ' ucretli' : ''), html: en ? en + ' TL' : 'Ücretsiz', iconSize: [78, 32], iconAnchor: [39, 32] }) })
      .bindPopup(`<strong>${esc(e.ad)}</strong>${X.map(l => `<a href="#/al/yemek/${l.id}">${esc(l.food)}, ${K.fiyat(l) ? K.fiyat(l) + ' TL' : 'ücretsiz'}</a>`).join('')}`).addTo(isaret); }
}
let zaman;
function mesaj(t) { const m = $('#mesaj'); m.textContent = t; m.classList.add('ac'); clearTimeout(zaman); zaman = setTimeout(() => m.classList.remove('ac'), 3500); }
function sonra(r, ok, h) { if (r?.hata) { mesaj(r.hata); ciz(); return; } if (ok) mesaj(ok); if (h) git(h); else ciz(); }

/* ---------- Olaylar ---------- */
const IS = {
  filtre(b) { ui[b.dataset.g] = b.dataset.k; ciz(); },
  veg() { ui.veg = !ui.veg; ciz(); },
  takip(b, id) { yap(() => { const t = S.ben.takip; t.includes(id) ? t.splice(t.indexOf(id), 1) : t.push(id); }); ciz(); },
  kacin(b) { yap(() => { const t = S.ben.kacin, k = b.dataset.k; t.includes(k) ? t.splice(t.indexOf(k), 1) : t.push(k); }); ciz(); },
  adet(b) { const o = $('output'); ui.q = Math.max(1, Math.min(+o.dataset.max, ui.q + +b.dataset.n)); o.textContent = ui.q; if (+o.dataset.tl) $('form .ana').textContent = `Ayırt, ${o.dataset.tl * ui.q} TL`; },
  bekle(b, id) { yap(() => { S.bekle.push(id); }); ciz(); },
  iptal(b, id) { sonra(yap(() => K.iptal(S, id)), 'İptal edildi, porsiyon başkasına açıldı.'); },
  puan(b, id) { sonra(yap(() => K.puanla(S, id, +b.dataset.n)), 'Puanın kaydedildi.'); },
  porsiyon(b, id) { sonra(yap(() => K.porsiyon(S, id, +b.dataset.n))); },
  kapat(b, id) { sonra(yap(() => { K.ilan(S, id).kapali = true; }), 'İlan kapandı.'); },
  ustlen(b, id) { sonra(yap(() => K.ustlen(S, id)), 'İş sende. Kodu işletmede göster.'); },
  birak(b, id) { sonra(yap(() => K.birak(S, id))); },
  ulastir(b, id) { sonra(yap(() => K.ulastir(S, id)), 'Teslimat tamam, teşekkürler.'); },
  onayla(b, id) { sonra(yap(() => K.karar(S, id, true)), 'Onaylandı.'); },
  reddet(b, id) { sonra(yap(() => K.karar(S, id, false)), 'Reddedildi.'); },
  toplu(b, id) { sonra(yap(() => K.toplu(S, id)), 'Ayrıldı. Kod listede.'); },
  sablon(b) { $('form').food.value = b.dataset.k; $('form').cat.value = /çorba/i.test(b.dataset.k) ? 'corba' : 'yemek'; $('form').total.focus(); },
  konum() {
    if (!navigator.geolocation) return mesaj('Bu tarayıcı konum vermiyor.');
    navigator.geolocation.getCurrentPosition(p => { yap(() => { S.center = [p.coords.latitude, p.coords.longitude]; }); mesaj('Konumun ayarlandı.'); git('#/al'); }, () => mesaj('Konum alınamadı. Tarayıcı iznini kontrol et.'));
  },
  bildirimler() {
    const rol = yol()[0], N = benim(rol), d = $('#pencere');
    d.innerHTML = `<div class="bas"><h1>Bildirimler</h1><button type="button" class="ikinci" data-is="pkapat">Kapat</button></div>${N.map(n => `<a class="bild ${n.yeni ? 'yeni' : ''}" href="${n.link}" data-is="pkapat"><span>${esc(n.t)}</span><small>${saat(n.at)}</small></a>`).join('') || bos('Henüz bildirim yok.')}`;
    d.showModal(); yap(() => { benim(rol).forEach(n => { n.yeni = false; }); }); $('.zil b')?.remove();
  },
  pkapat() { $('#pencere').close(); },
  sifirla() { if (!confirm('Eklediğin yemekler, kodlar ve başvurular silinecek. Devam edilsin mi?')) return; S = K.bosDurum(); kaydet(); mesaj('Sıfırlandı.'); ciz(); },
};
document.addEventListener('click', e => {
  if (e.target === $('#pencere')) return $('#pencere').close();
  const b = e.target.closest('[data-is]'); if (b) IS[b.dataset.is](b, +b.dataset.id);
});
document.addEventListener('input', e => { if (e.target.form) kirli = true; if (e.target.id === 'ara') { ui.ara = e.target.value.trim(); $('#sonuc').innerHTML = sonuc(); haritaCiz(); } });
document.addEventListener('change', e => {
  const t = e.target, f = t.form;
  if (t.id === 'sira') { ui.sira = t.value; ciz(); }
  if (t.id === 'isletme') { yap(() => { S.isletme = +t.value; }); ciz(); }
  if (t.id === 'bildirim') yap(() => { S.ben.bildirim = t.value; });
  if (t.name === 'kurye') f.querySelector('[data-kurye]').hidden = !t.checked;
  if (t.name === 'ucretli') f.querySelector('[data-ucret]').hidden = !t.value;
  if (t.name === 'cat' || t.name === 'sakla') {
    if (t.name === 'cat') f.sakla.value = ['firin', 'meyve'].includes(t.value) ? 'oda' : t.value === 'paket' ? 'soguk' : 'sicak';
    f.querySelector('[data-isi]').hidden = f.sakla.value === 'oda'; f.isi.value = f.sakla.value === 'soguk' ? 4 : 68;
  }
});
async function kucult(d) {
  if (!d) return null;
  const b = await createImageBitmap(d), k = Math.min(1, 640 / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = b.width * k; c.height = b.height * k; c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.72);
}
const sayi = i => i.value === '' ? NaN : +i.value;
const FORM = {
  ayir: (f, id) => [yap(() => K.ayir(S, id, ui.q, { kurye: !!f.kurye?.checked, adres: f.adres?.value })), r => `#/al/kod/${r.id}`],
  sorun: (f, id) => [yap(() => K.sorun(S, id, f.t.value)), null, 'Bildirildi.'],
  basvur: f => [yap(() => K.basvur(S, { ad: f.ad.value, mahalle: f.mahalle.value, kisi: sayi(f.kisi) })), null, 'Başvurun derneğe gitti.'],
  dkod: f => [yap(() => K.kodlaOnay(S, f.kod.value)), null, 'Onaylandı.'],
  teslim: f => [yap(() => K.teslim(S, f.kod.value)), r => `#/ver/tamam/${r.id}`],
  async ekle(f) {
    let foto; try { foto = await kucult(f.foto.files[0]); } catch { return [{ hata: 'Fotoğraf açılamadı, başka bir dosya dene.' }]; }
    const d = { food: f.food.value, cat: f.cat.value, total: sayi(f.total), sakla: f.sakla.value, isi: sayi(f.isi), dk: +f.dk.value, alerjen: [...f.querySelectorAll('[name=alerjen]:checked')].map(x => x.value), veg: f.veg.checked, ucretli: !!f.ucretli.value, old: sayi(f.old), price: sayi(f.price), dus: f.dus.checked, temiz: f.temiz.checked, foto };
    return [yap(() => K.yayinla(S, d)), () => '#/ver', 'Yayınlandı.'];
  },
};
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target, [r, h, ok] = await FORM[f.dataset.form](f, +f.dataset.id);
  if (r.hata) { f.querySelector('.hata').textContent = r.hata; return; }
  if (ok) mesaj(ok); if (h) git(h(r)); else ciz();
});
addEventListener('hashchange', () => { ui.q = 1; $('#pencere').close(); yukle(); ciz(); scrollTo(0, 0); $('#icerik').focus({ preventScroll: true }); });
// Yazılan silinmesin diye doldurulmaya başlanan form yenilenmez.
const mesgul = () => $('#pencere').open || kirli || $('#icerik').contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName);
addEventListener('storage', e => {
  if (e.key !== K.KEY && e.key !== null) return;
  const son = S.not[0]?.id || 0; yukle(); const n = benim(yol()[0]).find(x => x.yeni && x.id > son);
  if (n) mesaj(n.t); if (!mesgul()) ciz();
});
setInterval(() => { if (!mesgul() && !document.hidden) { yukle(); ciz(); } }, 30000);
yukle(); ciz();
addEventListener('load', () => { if (!$('#harita').hidden) haritaCiz(); });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { /* çevrimdışı kopya olmadan da çalışır */ });
