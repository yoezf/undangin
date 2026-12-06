// Runs Code.gs logic in Node (no Google services needed): npm test
const assert = require('node:assert');
const fs = require('node:fs');
const vm = require('node:vm');

const ctx = {};
vm.runInNewContext(fs.readFileSync(__dirname + '/Code.gs', 'utf8'), ctx);
const now = new Date('2027-01-01T00:00:00Z');
const json = (v) => JSON.stringify(v); // values come from another vm realm, so compare as JSON
const row = (p, opts) => ctx.buildRow(p, now, opts).row;
const err = (p, opts) => ctx.buildRow(p, now, opts).error;

// --- buildRow: validation, pax only when attending, honeypot, formula guard
assert.strictEqual(json(row({ name: ' Dimas ', attendance: 'hadir', pax: '2', message: 'Selamat' })),
  json([now, 'Dimas', 'hadir', 2, 'Selamat', true, '']));
assert.strictEqual(row({ name: 'Laras', attendance: 'tidak', pax: '4' })[3], 0);   // not attending → 0 people
assert.strictEqual(row({ name: 'Rina', attendance: 'ragu' })[3], 0);
assert.strictEqual(json(ctx.buildRow({ name: 'Bot', attendance: 'hadir', pax: '1', website: 'x' }, now)), json({}));
assert.ok(err({ name: '', attendance: 'hadir', pax: '1' }));
assert.ok(err({ name: 'A', attendance: 'maybe' }));
assert.ok(err({ name: 'A', attendance: 'hadir', pax: '99' }));
assert.ok(err({ name: 'A', attendance: 'hadir' }));                                   // attending needs a count
assert.strictEqual(row({ name: '=IMPORTXML("x")', attendance: 'ragu' })[1], '\'=IMPORTXML("x")');
assert.strictEqual(row({ name: 'x'.repeat(300), attendance: 'ragu' })[1].length, 100);

// --- personal link: tied to the guest code and capped at their seats
const guest = { code: 'AB23CD', name: 'Joko', maxPax: 2 };
assert.strictEqual(row({ name: 'Joko', attendance: 'hadir', pax: '2' }, { guest })[6], 'AB23CD');
assert.match(err({ name: 'Joko', attendance: 'hadir', pax: '3' }, { guest }), /maksimal 2/);

// --- spam & moderation
assert.strictEqual(row({ name: 'S', attendance: 'ragu', message: 'Promo slot gacor di www.x.xyz' })[5], false);
assert.strictEqual(row({ name: 'T', attendance: 'ragu', message: 'Selamat ya!' }, { moderate: true })[5], false);
assert.strictEqual(ctx.looksLikeSpam('Semoga sakinah mawaddah warahmah'), false);
assert.strictEqual(ctx.looksLikeSpam('cek https://contoh.id'), true);
assert.strictEqual(ctx.looksLikeSpam('aaaaaaaaaaaaaa'), true);

// --- listWishes: only visible wishes with a message, newest first, paginated
const rows = Array.from({ length: 12 }, (_, i) => [now, `Tamu ${i + 1}`, 'hadir', 1, `Ucapan ${i + 1}`, true]);
rows.push([now, 'Tanpa ucapan', 'hadir', 1, '', true], [now, 'Disembunyikan', 'hadir', 1, 'x', false]);
const p1 = ctx.listWishes(rows, 1, 10);
assert.strictEqual(p1.data.length, 10);
assert.strictEqual(p1.data[0].name, 'Tamu 12');
assert.strictEqual(p1.next, 2);
const p2 = ctx.listWishes(rows, 2, 10);
assert.strictEqual(json(p2.data.map((w) => w.name)), json(['Tamu 2', 'Tamu 1']));
assert.strictEqual(p2.next, null);

// --- guest codes, links, WhatsApp
let seq = 0;
const code = ctx.makeCode(() => (seq++ % 31) / 31);
assert.match(code, /^[A-HJ-KM-NP-Z2-9]{6}$/);
assert.strictEqual(ctx.guestLink('https://yoezf.github.io/undangin', 'AB23CD'), 'https://yoezf.github.io/undangin/?u=AB23CD');
assert.strictEqual(ctx.guestLink('https://yoezf.github.io/undangin/?to=x#y', 'AB23CD'), 'https://yoezf.github.io/undangin/?u=AB23CD');
assert.match(ctx.waLink('0812-3456-7890', 'Joko', 'https://x/?u=A', 'Adam & Hawa'), /^https:\/\/wa\.me\/6281234567890\?text=/);
assert.match(ctx.waLink('81234567890', 'Joko', 'L', 'C'), /wa\.me\/6281234567890/);
assert.strictEqual(ctx.waLink('', 'Joko', 'L', 'C'), '');
assert.ok(decodeURIComponent(ctx.waLink('0812345678', 'Bapak Joko', 'https://x/?u=A', 'Adam & Hawa')).includes('*Bapak Joko*'));

console.log('apps-script: all tests passed');
