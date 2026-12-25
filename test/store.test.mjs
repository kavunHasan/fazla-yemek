import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../store.js';
const T = new Date(2026, 0, 5, 12).getTime(), dk = n => T + n * K.DK;
const yeni = () => K.bosDurum(T);
const ucretsiz = S => S.list.find(l => l.yer === 1), ucretli = S => S.list.find(l => l.food.startsWith('Poğaça'));
const form = o => ({ food: 'Kuru fasulye', cat: 'yemek', total: 10, dk: 120, sakla: 'sicak', isi: 70, temiz: true, ...o });

test('ücretsiz yemek onay ve günlük sınır ister', () => {
  const S = yeni(), l = ucretsiz(S);
  assert.match(K.ayir(S, l.id, 1, {}, T).hata, /onay/);
  assert.match(K.kodlaOnay(S, '1').hata, /doğru değil/); K.kodlaOnay(S, '2026');
  assert.match(K.ayir(S, l.id, 3, {}, T).hata, /en fazla 2/);
  const b = K.ayir(S, l.id, 2, {}, T); assert.equal(K.kalan(S, l), 10);
  assert.match(K.ayir(S, l.id, 1, {}, T).hata, /en fazla/);
  K.iptal(S, b.id, T); assert.equal(K.kalan(S, l), 12); assert.ok(K.ayir(S, l.id, 1, {}, T).kod);
});
test('kod bir kez, doğru işletmede ve süresinde kullanılır', () => {
  const S = yeni(), b = K.ayir(S, ucretli(S).id, 1, {}, T);
  assert.match(K.teslim(S, b.kod, T).hata, /Köşe Fırın/); S.isletme = 2;
  assert.match(K.teslim(S, b.kod, dk(171)).hata, /süresi/);
  assert.equal(K.teslim(S, b.kod, T).st, 'alindi'); assert.match(K.teslim(S, b.kod, T).hata, /kullanıldı/);
  assert.equal(K.rapor(S, 2, T).gelir, 51);
});
test('fiyat saat ilerledikçe düşer, ayırınca sabitlenir', () => {
  const S = yeni(), l = ucretli(S), b = K.ayir(S, l.id, 1, {}, T);
  assert.deepEqual([0, 90, 145].map(m => K.fiyat(l, dk(m))), [60, 45, 30]); assert.equal(b.tl, 60);
});
test('güvenlik kuralları', () => {
  const S = yeni(), h = o => K.yayinla(S, form(o), T).hata;
  assert.match(h({ isi: 60 }), /65/); assert.match(h({ sakla: 'soguk', isi: 8 }), /5 °C/); assert.match(h({ dk: 180 }), /2 saat/);
  assert.match(h({ sakla: 'oda' }), /sıcak veya soğuk/); assert.match(h({ temiz: false }), /Servisten/); assert.match(h({ ucretli: true, price: 90, old: 80 }), /düşük/);
  assert.ok(K.yayinla(S, form(), T).id);
});
test('gönüllü akışı', () => {
  const S = yeni(), l = ucretsiz(S); K.kodlaOnay(S, '2026');
  assert.match(K.ayir(S, l.id, 1, { kurye: true }, T).hata, /adres/);
  const b = K.ayir(S, l.id, 1, { kurye: true, adres: 'Örnek sokak 1' }, T);
  assert.match(K.teslim(S, b.kod, T).hata, /üstlenen yok/); assert.ok(K.ulastir(S, b.id, T).hata);
  K.ustlen(S, b.id, T); K.teslim(S, b.kod, T); assert.equal(K.durum(S, b, dk(300)), 'yolda');
  assert.ok(K.iptal(S, b.id, T).hata); K.ulastir(S, b.id, T); assert.equal(b.st, 'alindi');
});
test('dernek: onay, toplu alma ve sıra bildirimi', () => {
  const S = yeni(), l = ucretsiz(S); K.basvur(S, { ad: 'Deneme', mahalle: 'Merkez', kisi: 2 }, T);
  K.karar(S, S.basvuru[0].id, true, T); assert.equal(S.ben.hak, 'var');
  assert.equal(K.toplu(S, l.id, T).q, 12); assert.equal(K.acik(S, l, T), false);
  S.bekle.push(l.id); K.porsiyon(S, l.id, 5, T); assert.match(S.not[0].t, /Yer açıldı/); assert.ok(K.porsiyon(S, l.id, -6, T).hata);
});
test('sorun bildirilince ilan durur, örnekler yenilenir', () => {
  const S = yeni(), l = ucretli(S), b = K.ayir(S, l.id, 1, {}, T); S.isletme = 2; K.teslim(S, b.kod, T);
  K.sorun(S, b.id, 'Tadı bozuktu', T); assert.equal(K.suresiVar(l, T), false);
  K.tazele(S, dk(600)); assert.ok(S.list.filter(x => K.acik(S, x, dk(600))).length >= 5); assert.ok(K.ilan(S, b.l));
});
