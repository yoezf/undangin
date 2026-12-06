// npm test → checks the LRC parser used for lyric subtitles.
const assert = require('node:assert');
const { parseLrc, lyricAt, icsEscape, buildIcs } = require('./lrc.js');

assert.strictEqual(icsEscape('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
const ics = buildIcs({ uid: 'u1', title: 'Akad, Adam & Hawa', start: new Date('2027-02-06T01:00:00Z'), end: new Date('2027-02-06T03:00:00Z'), location: 'Masjid; Bandung', description: '' });
assert.match(ics, /DTSTART:20270206T010000Z\r\nDTEND:20270206T030000Z/);
assert.match(ics, /SUMMARY:Akad\\, Adam & Hawa/);

const lines = parseLrc(`[ar:Penyanyi]
[00:05.50] Baris uji dua
[00:01.00] Baris uji satu
[00:09.00]
[01:02.25][01:30.00] Baris berulang`);

assert.deepStrictEqual(lines.map((l) => l.t), [1, 5.5, 9, 62.25, 90]);
assert.deepStrictEqual(lines.map((l) => l.text), ['Baris uji satu', 'Baris uji dua', '', 'Baris berulang', 'Baris berulang']);
assert.strictEqual(lyricAt(lines, 0.5), -1);   // before first line
assert.strictEqual(lyricAt(lines, 1), 0);
assert.strictEqual(lyricAt(lines, 7), 1);
assert.strictEqual(lyricAt(lines, 10), 2);     // empty line = gap
assert.strictEqual(lyricAt(lines, 999), 4);
assert.deepStrictEqual(parseLrc(''), []);

console.log('lrc: all tests passed');
