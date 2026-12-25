'use strict';
// Sunucu yok: bütün veri bu tarayıcıda (localStorage) durur.
const KEY = 'fazla-yemek-1', ME = 'Merkez Yemekhanesi', DERNEK_KODU = '2026', GUNLUK = 2, DK = 60000;
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const saat = t => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

function ornek() {
  const n = Date.now();
  const y = (id, place, dist, food, total, dk, price, old, info, alerjen) =>
    ({ id, place, dist, food, total, until: n + dk * DK, price, old, info, alerjen });
  return {
    list: [
      y(1, ME, 400, 'Mercimek çorbası ve pilav', 12, 95, 0, 0, 'Sıcak, 68 °C', 'Gluten'),
      y(2, 'Köşe Fırın', 650, 'Poğaça ve simit paketi', 5, 170, 60, 150, 'Bugün pişti', 'Gluten, süt, susam'),
      y(3, 'Çarşı Lokantası', 300, 'Tavuk sote ve bulgur', 4, 25, 80, 200, 'Sıcak, 66 °C', 'Yok'),
      y(4, 'Mahalle Market', 900, 'Muz, elma ve domates', 8, 200, 0, 0, 'Hafif lekeli, sağlam', 'Yok'),
    ],
    book: [], onay: false, next: 5,
  };
}
let S;
try { S = JSON.parse(localStorage.getItem(KEY)); } catch { S = null; }
if (!S || !S.list.some(l => l.until > Date.now())) S = ornek();

const ui = { a: { v: 'liste', f: 'hepsi', q: 1 }, v: { v: 'ilanlar' } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* gizli sekme: kaydetmeden devam */ } };
const get = id => S.list.find(l => l.id === id);
const left = l => l.total - S.book.filter(b => b.l === l.id).reduce((t, b) => t + b.q, 0);
const open = l => l.until > Date.now() && left(l) > 0;
const ucretsizAlinan = () => S.book.filter(b => !get(b.l).price && new Date(b.at).toDateString() === new Date().toDateString()).reduce((t, b) => t + b.q, 0);
const fiyat = l => l.price ? `${l.price} TL <s>${l.old} TL</s>` : 'Ücretsiz';
const kalan = l => {
  const m = Math.ceil((l.until - Date.now()) / DK);
  return m <= 30 ? `<span class="soon">Son ${m} dakika</span>` : `en geç ${saat(l.until)}`;
};
const uzak = l => l.dist < 1000 ? l.dist + ' m' : (l.dist / 1000).toLocaleString('tr-TR') + ' km';

/* ---- Yemek alan ---- */
const A = {
  liste() {
    const f = ui.a.f;
    const L = S.list.filter(open).filter(l => f === 'hepsi' || (f === 'ucretsiz') === !l.price).sort((x, y) => x.dist - y.dist);
    const chip = (k, t) => `<button type="button" data-act="filtre" data-k="${k}" aria-pressed="${f === k}">${t}</button>`;
    return `<div class="bar"><h3>Yakınımdaki yemekler</h3></div><div class="body">
      <div class="chips">${chip('hepsi', 'Hepsi')}${chip('ucretsiz', 'Ücretsiz')}${chip('indirimli', 'İndirimli')}</div>
      ${L.map(l => `<button type="button" class="card ${l.price ? 'paid' : ''}" data-act="ac" data-id="${l.id}">
        <span class="row"><b>${esc(l.food)}</b><span class="price">${fiyat(l)}</span></span>
        <small>${esc(l.place)}, ${uzak(l)}</small><small>${left(l)} porsiyon kaldı, ${kalan(l)}</small></button>`).join('')
        || '<p class="empty">Şu an yakında yemek yok. Eklenince burada görünür.</p>'}</div>${tabs('liste')}`;
  },
  detay() {
    const l = get(ui.a.id), max = Math.min(left(l), l.price ? 5 : GUNLUK - ucretsizAlinan());
    const q = ui.a.q = Math.max(1, Math.min(ui.a.q, max));
    return `<div class="bar"><button type="button" class="back" data-act="git" data-v="liste">Geri</button></div><div class="body">
      <h3 class="big">${esc(l.food)}</h3><p>${esc(l.place)}, ${uzak(l)}</p>
      <dl><div><dt>Fiyat</dt><dd>${fiyat(l)}</dd></div><div><dt>Son teslim saati</dt><dd>${saat(l.until)}</dd></div>
      <div><dt>Kalan</dt><dd>${left(l)} porsiyon</dd></div><div><dt>Durumu</dt><dd>${esc(l.info)}</dd></div>
      <div><dt>Alerjen</dt><dd>${esc(l.alerjen)}</dd></div></dl>
      ${max < 1 ? (open(l) ? `<p>Bugünkü ${GUNLUK} ücretsiz porsiyon hakkını kullandın. Yarın tekrar alabilirsin.</p>` : '<p>Bu yemek bitti veya süresi doldu.</p>') : `
      <div class="qty"><span>Kaç porsiyon?</span><div><button type="button" data-act="adet" data-n="-1" aria-label="Azalt" ${q <= 1 ? 'disabled' : ''}>−</button><output>${q}</output><button type="button" data-act="adet" data-n="1" aria-label="Artır" ${q >= max ? 'disabled' : ''}>+</button></div></div>
      <form data-form="ayir" novalidate>${!l.price && !S.onay ? `<label>Dernek kodun<input type="text" name="kod" inputmode="numeric" maxlength="4" autocomplete="off"></label>
      <p class="fine" style="margin:-8px 0 14px">Kodu dernek veya belediye bir kez verir. Prototip için: ${DERNEK_KODU}</p>` : ''}
      <p class="err" role="alert"></p><button class="main">${l.price ? `Ayırt, ${l.price * q} TL` : 'Ayırt'}</button></form>`}</div>`;
  },
  kodlar() {
    const B = S.book.slice().reverse();
    return `<div class="bar"><h3>Kodlarım</h3></div><div class="body">${B.map(b => {
      const l = get(b.l), gec = !b.ok && l.until < Date.now();
      return `<button type="button" class="card" data-act="kod" data-id="${b.id}"><span class="row"><b>${esc(l.food)}</b><span class="price">${b.ok ? 'Alındı' : gec ? 'Süresi doldu' : b.kod}</span></span>
      <small>${esc(l.place)}, ${b.q} porsiyon</small></button>`;
    }).join('') || '<p class="empty">Henüz yemek ayırtmadın.</p>'}</div>${tabs('kodlar')}`;
  },
  kod() {
    const b = S.book.find(x => x.id === ui.a.id), l = get(b.l);
    return `<div class="bar"><button type="button" class="back" data-act="git" data-v="kodlar">Kodlarım</button></div><div class="body">
      <h3 class="big">${b.ok ? 'Afiyet olsun' : 'Yemeğin ayrıldı'}</h3>
      <p>${b.ok ? 'Yemek teslim edildi.' : `${saat(l.until)} olmadan git ve bu kodu göster.`}</p>
      ${b.ok ? '' : `<div class="code">${b.kod}</div>`}
      <dl><div><dt>Yer</dt><dd>${esc(l.place)}, ${uzak(l)}</dd></div><div><dt>Yemek</dt><dd>${esc(l.food)}</dd></div><div><dt>Porsiyon</dt><dd>${b.q}</dd></div></dl>
      ${b.ok ? '' : '<button type="button" class="second" data-act="iptal">Gelemeyeceğim, iptal et</button>'}</div>`;
  },
};
const tabs = v => `<div class="tabs"><button type="button" data-act="git" data-v="liste" ${v === 'liste' ? 'aria-current="page"' : ''}>Yemekler</button><button type="button" data-act="git" data-v="kodlar" ${v === 'kodlar' ? 'aria-current="page"' : ''}>Kodlarım</button></div>`;

/* ---- Yemek veren ---- */
const V = {
  ilanlar() {
    const L = S.list.filter(l => l.place === ME).sort((x, y) => y.id - x.id);
    const verilen = S.book.filter(b => b.ok && get(b.l).place === ME).reduce((t, b) => t + b.q, 0);
    return `<div class="bar"><h3>${ME}</h3></div><div class="body">
      <p class="sum">Bugün teslim edilen: <strong>${verilen} porsiyon</strong></p>
      <button type="button" class="main" data-act="git" data-v="ekle">Yemek ekle</button>
      <button type="button" class="second" data-act="git" data-v="teslim" style="margin-bottom:22px">Kod gir, teslim et</button>
      ${L.map(l => { const t = S.book.filter(b => b.l === l.id && b.ok).reduce((n, b) => n + b.q, 0), a = l.total - left(l) - t;
        return `<div class="card"><span class="row"><b>${esc(l.food)}</b><span class="price">${l.price ? l.price + ' TL' : 'Ücretsiz'}</span></span>
        <small>${l.until > Date.now() ? kalan(l) : 'Süresi doldu'}</small><small>${left(l)} kaldı, ${a} ayrıldı, ${t} teslim edildi</small></div>`; }).join('')}</div>`;
  },
  ekle: () => `<div class="bar"><button type="button" class="back" data-act="git" data-v="ilanlar">Geri</button><h3>Yemek ekle</h3></div><div class="body">
    <form data-form="ekle" novalidate>
    <label>Ne kaldı?<input type="text" name="food" maxlength="50" autocomplete="off" placeholder="Örneğin kuru fasulye ve pilav"></label>
    <div class="two"><label>Kaç porsiyon?<input type="number" name="total" min="1" max="500" value="10" inputmode="numeric"></label>
    <label>Ne kadar süre?<select name="dk"><option value="60">1 saat</option><option value="90">1,5 saat</option><option value="120" selected>2 saat</option></select></label></div>
    <div class="two"><label>Nasıl bekliyor?<select name="tip"><option value="sicak">Sıcak</option><option value="soguk">Soğuk</option><option value="paket">Paketli ürün</option></select></label>
    <label data-only="isi">Sıcaklık (°C)<input type="number" name="isi" value="68" inputmode="numeric"></label></div>
    <label>Alerjen<input type="text" name="alerjen" maxlength="50" autocomplete="off" placeholder="Yoksa boş bırak"></label>
    <div class="two"><label>Ücret<select name="ucret"><option value="0">Ücretsiz</option><option value="1">İndirimli</option></select></label></div>
    <div class="two" data-only="fiyat" hidden><label>Eski fiyat (TL)<input type="number" name="old" min="1" inputmode="numeric"></label><label>Yeni fiyat (TL)<input type="number" name="price" min="1" inputmode="numeric"></label></div>
    <label class="check"><input type="checkbox" name="temiz"><span>Bu yemek servise çıkmadı, tabaktan veya masadan dönmedi.</span></label>
    <p class="err" role="alert"></p><button class="main">Yayınla</button></form></div>`,
  teslim: () => `<div class="bar"><button type="button" class="back" data-act="git" data-v="ilanlar">Geri</button><h3>Teslim et</h3></div><div class="body">
    <form data-form="teslim" novalidate><label>Gelen kişinin kodu<input class="codein" type="text" name="kod" inputmode="numeric" maxlength="4" autocomplete="off"></label>
    <p class="err" role="alert"></p><button class="main">Teslim et</button></form></div>`,
  tamam() {
    const b = S.book.find(x => x.id === ui.v.id), l = get(b.l);
    return `<div class="bar"><h3>Kod doğru</h3></div><div class="body"><h3 class="big">${b.q} porsiyon ver</h3><p style="margin-bottom:22px">${esc(l.food)}</p>
      <button type="button" class="main" data-act="git" data-v="teslim">Sıradaki kod</button><button type="button" class="second" data-act="git" data-v="ilanlar">Bitti</button></div>`;
  },
};

const draw = k => { $(k).innerHTML = (k === 'a' ? A : V)[ui[k].v](); };
const go = (k, v, x) => { Object.assign(ui[k], { v }, x); draw(k); };
const timers = {};
function toast(k, t) {
  const el = $('toast-' + k); el.textContent = t; el.classList.add('on');
  clearTimeout(timers[k]); timers[k] = setTimeout(() => el.classList.remove('on'), 3500);
}
// Karşı ekran form açıkken yeniden çizilmez, yazılan silinmesin.
function sync(k) { save(); if (!$(k).querySelector('form')) draw(k); }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const k = b.closest('.screen').id, id = +b.dataset.id;
  switch (b.dataset.act) {
    case 'git': go(k, b.dataset.v); break;
    case 'filtre': go(k, 'liste', { f: b.dataset.k }); break;
    case 'ac': go(k, 'detay', { id, q: 1 }); break;
    case 'kod': go(k, 'kod', { id }); break;
    case 'adet': { const i = $('a').querySelector('[name=kod]')?.value; go(k, 'detay', { q: ui.a.q + +b.dataset.n }); const n = $('a').querySelector('[name=kod]'); if (n) n.value = i; break; }
    case 'iptal': S.book = S.book.filter(x => x.id !== ui.a.id); go(k, 'kodlar'); toast('a', 'İptal edildi, porsiyon başkasına açıldı.'); sync('v'); break;
  }
});

document.addEventListener('change', e => {
  const f = e.target.form; if (!f || f.dataset.form !== 'ekle') return;
  if (e.target.name === 'tip') { f.querySelector('[data-only=isi]').hidden = f.tip.value === 'paket'; f.isi.value = f.tip.value === 'soguk' ? 4 : 68; }
  if (e.target.name === 'ucret') f.querySelector('[data-only=fiyat]').hidden = f.ucret.value === '0';
});

const FORMS = {
  ayir(f) {
    const l = get(ui.a.id);
    if (!l.price && !S.onay) { if (f.kod.value.trim() !== DERNEK_KODU) return 'Bu kod doğru değil. Prototipte 2026 yaz.'; S.onay = true; }
    if (!open(l) || left(l) < ui.a.q) return 'Bu kadar porsiyon kalmadı. Geri dönüp tekrar bak.';
    let kod; do kod = String(1000 + Math.floor(Math.random() * 9000)); while (S.book.some(b => b.kod === kod));
    const id = S.next++; S.book.push({ id, l: l.id, q: ui.a.q, kod, at: Date.now(), ok: false });
    go('a', 'kod', { id }); sync('v');
    if (l.place === ME) toast('v', `${ui.a.q} porsiyon ayrıldı: ${l.food}`);
  },
  ekle(f) {
    const food = f.food.value.trim(), total = +f.total.value, tip = f.tip.value, isi = +f.isi.value, paid = f.ucret.value === '1', price = +f.price.value, old = +f.old.value;
    if (!food) return 'Ne kaldığını yaz.';
    if (!Number.isInteger(total) || total < 1 || total > 500) return 'Porsiyon 1 ile 500 arasında olmalı.';
    if (tip !== 'paket' && f.isi.value === '') return 'Sıcaklığı yaz.';
    if (tip === 'sicak' && isi < 65) return 'Sıcak yemek en az 65 °C olmalı. Bu yemek paylaşılamaz.';
    if (tip === 'soguk' && isi > 5) return 'Soğuk yemek en fazla 5 °C olmalı. Bu yemek paylaşılamaz.';
    if (paid && !(price > 0 && old > price)) return 'Yeni fiyat eski fiyattan düşük olmalı.';
    if (!f.temiz.checked) return 'Servisten dönen yemek paylaşılamaz. Kutuyu işaretle.';
    S.list.push({ id: S.next++, place: ME, dist: 400, food, total, until: Date.now() + f.dk.value * DK, price: paid ? price : 0, old: paid ? old : 0,
      info: tip === 'paket' ? 'Paketli' : `${tip === 'sicak' ? 'Sıcak' : 'Soğuk'}, ${isi} °C`, alerjen: f.alerjen.value.trim() || 'Yok' });
    go('v', 'ilanlar'); toast('v', 'Yayınlandı.'); sync('a'); toast('a', `Yakınında yeni yemek: ${food}`);
  },
  teslim(f) {
    const b = S.book.find(x => x.kod === f.kod.value.trim() && get(x.l).place === ME);
    if (!b) return S.book.some(x => x.kod === f.kod.value.trim()) ? 'Bu kod başka bir işletmeye ait.' : 'Böyle bir kod yok.';
    if (b.ok) return 'Bu kod daha önce kullanıldı.';
    if (get(b.l).until < Date.now()) return 'Bu yemeğin süresi doldu.';
    b.ok = true; go('v', 'tamam', { id: b.id }); sync('a'); toast('a', 'Yemeğin teslim edildi. Afiyet olsun.');
  },
};
document.addEventListener('submit', e => {
  e.preventDefault();
  const err = FORMS[e.target.dataset.form](e.target);
  if (err) e.target.querySelector('.err').textContent = err;
});

document.querySelector('.switch').addEventListener('click', e => {
  const s = e.target.dataset.side; if (!s) return;
  document.body.dataset.side = s;
  for (const b of e.currentTarget.children) b.setAttribute('aria-pressed', b.dataset.side === s);
});
$('reset').addEventListener('click', () => { S = ornek(); ui.a = { v: 'liste', f: 'hepsi', q: 1 }; ui.v = { v: 'ilanlar' }; for (const k of ["a", "v"]) $("toast-" + k).classList.remove("on"); save(); draw('a'); draw('v'); });
setInterval(() => { for (const k of ['a', 'v']) if (!$(k).querySelector('form') && !$(k).contains(document.activeElement)) draw(k); }, 30000);
save(); draw('a'); draw('v');
