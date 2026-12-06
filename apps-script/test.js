// Runs Code.gs logic in Node (no Google services needed): npm test
const assert = require('node:assert');
const fs = require('node:fs');
const vm = require('node:vm');

const ctx = {};
vm.runInNewContext(fs.readFileSync(__dirname + '/Code.gs', 'utf8'), ctx);
const now = new Date('2027-01-01T00:00:00Z');

const ok = ctx.buildRow({ name: ' Dimas ', attendance: 'hadir', pax: '2', message: 'Selamat' }, now);
assert.strictEqual(JSON.stringify(ok.row), JSON.stringify([now, 'Dimas', 'hadir', 2, 'Selamat', true]));

assert.strictEqual(JSON.stringify(ctx.buildRow({ name: 'Bot', attendance: 'hadir', pax: '1', website: 'x' }, now)), JSON.stringify({}));
assert.ok(ctx.buildRow({ name: '', attendance: 'hadir', pax: '1' }, now).error);
assert.ok(ctx.buildRow({ name: 'A', attendance: 'maybe', pax: '1' }, now).error);
assert.ok(ctx.buildRow({ name: 'A', attendance: 'hadir', pax: '99' }, now).error);
assert.strictEqual(ctx.buildRow({ name: '=IMPORTXML("x")', attendance: 'ragu', pax: '1' }, now).row[1], '\'=IMPORTXML("x")');
assert.strictEqual(ctx.buildRow({ name: 'x'.repeat(300), attendance: 'ragu', pax: '1' }, now).row[1].length, 100);

const rows = [
  [now, 'A', 'hadir', 1, 'pertama', true],
  [now, 'B', 'tidak', 1, '', true],        // no message → not a wish
  [now, 'C', 'hadir', 1, 'disembunyikan', false],
  [now, 'D', 'ragu', 1, 'terakhir', true],
];
assert.strictEqual(JSON.stringify(ctx.listWishes(rows).map((w) => w.name)), JSON.stringify(['D', 'A']));

console.log('apps-script: all tests passed');
