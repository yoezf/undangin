/**
 * Google Apps Script untuk undangan (Google Sheet = dashboard).
 *
 * Tab "RSVP"       : Waktu | Nama | Kehadiran | Jumlah | Ucapan | Tampil | Kode tamu
 *                    Hapus centang "Tampil" untuk menyembunyikan ucapan.
 * Tab "Tamu"       : Kode | Nama | WhatsApp | Grup | Maks orang | Link | Kirim WA | Dibuka | Jumlah dibuka | RSVP
 *                    Isi Nama (+ WhatsApp, Grup, Maks orang), lalu menu Undangin → Buat kode & link tamu.
 * Tab "Pengaturan" : URL undangan, nama mempelai, dan centang "Ucapan perlu disetujui".
 *
 * Setelah mengubah kode ini: Deploy → Manage deployments → Edit → Version: New version.
 */
const RSVP_SHEET = 'RSVP';
const GUEST_SHEET = 'Tamu';
const SETTINGS_SHEET = 'Pengaturan';
const RSVP_HEADERS = ['Waktu', 'Nama', 'Kehadiran', 'Jumlah', 'Ucapan', 'Tampil', 'Kode tamu'];
const GUEST_HEADERS = ['Kode', 'Nama', 'WhatsApp', 'Grup', 'Maks orang', 'Link', 'Kirim WA', 'Dibuka', 'Jumlah dibuka', 'RSVP'];
const ATTENDANCE = ['hadir', 'tidak', 'ragu'];
const PER_PAGE = 10;
const FLOOD_LIMIT = 30; // max RSVP per minute for the whole invitation (Apps Script can't see visitor IPs)

// ---------------------------------------------------------------- setup & menu

/** Jalankan sekali dari editor (aman dijalankan ulang): membuat/merapikan semua tab. */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const rsvp = ss.getSheetByName(RSVP_SHEET) || ss.insertSheet(RSVP_SHEET);
  rsvp.getRange(1, 1, 1, RSVP_HEADERS.length).setValues([RSVP_HEADERS]).setFontWeight('bold');
  rsvp.setFrozenRows(1);

  const guests = ss.getSheetByName(GUEST_SHEET) || ss.insertSheet(GUEST_SHEET);
  guests.getRange(1, 1, 1, GUEST_HEADERS.length).setValues([GUEST_HEADERS]).setFontWeight('bold');
  guests.setFrozenRows(1);

  let settings = ss.getSheetByName(SETTINGS_SHEET);
  if (!settings) {
    settings = ss.insertSheet(SETTINGS_SHEET);
    settings.getRange(1, 1, 4, 2).setValues([
      ['Pengaturan', 'Nilai'],
      ['URL undangan', 'https://yoezf.github.io/undangin/'],
      ['Nama mempelai', 'Adam & Hawa'],
      ['Ucapan perlu disetujui', false],
    ]);
    settings.getRange(1, 1, 1, 2).setFontWeight('bold');
    settings.getRange(4, 2).insertCheckboxes();
  }
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Undangin').addItem('Buat kode & link tamu', 'generateGuestLinks').addToUi();
}

/** Mengisi Kode, Link, dan tombol Kirim WA untuk tamu yang belum punya kode. */
function generateGuestLinks() {
  const sheet = sheet_(GUEST_SHEET);
  const settings = settings_();
  const last = sheet.getLastRow();
  if (last < 2) return;
  const values = sheet.getRange(2, 1, last - 1, GUEST_HEADERS.length).getValues();
  const used = new Set(values.map(function (r) { return String(r[0]); }));
  values.forEach(function (r) {
    if (!String(r[1]).trim()) return;
    if (!r[0]) {
      do { r[0] = makeCode(Math.random); } while (used.has(r[0]));
      used.add(r[0]);
    }
    if (!r[4]) r[4] = 2;
    r[5] = guestLink(settings.url, r[0]);
    const wa = waLink(r[2], r[1], r[5], settings.couple);
    r[6] = wa ? '=HYPERLINK("' + wa.replace(/"/g, '""') + '","Kirim WA")' : '';
  });
  sheet.getRange(2, 1, values.length, GUEST_HEADERS.length).setValues(values);
}

// ---------------------------------------------------------------- web app

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'guest') return json_(openGuest_(String(p.code || '')));
  if (p.action === 'wishes') return json_(listWishes(visibleWishRows_(), Number(p.page) || 1, PER_PAGE));
  // Old page version (before 2.0) expects a plain array of wishes.
  return json_(listWishes(visibleWishRows_(), 1, 100).data);
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    if (!underFloodLimit_()) return json_({ ok: false, error: 'Terlalu banyak kiriman. Coba lagi dalam satu menit.' });

    const guest = p.guest ? findGuest_(String(p.guest)) : null;
    const result = buildRow(p, new Date(), { moderate: settings_().moderate, guest: guest && guest.info });
    if (result.error) return json_({ ok: false, error: result.error });
    if (!result.row) return json_({ ok: true, visible: false }); // honeypot: pretend success

    const sheet = sheet_(RSVP_SHEET);
    sheet.appendRow(result.row);
    sheet.getRange(sheet.getLastRow(), 6).insertCheckboxes();
    if (result.row[5]) sheet.getRange(sheet.getLastRow(), 6).check();
    if (guest) {
      const status = { hadir: 'Hadir (' + result.row[3] + ')', tidak: 'Tidak hadir', ragu: 'Belum pasti' }[result.row[2]];
      sheet_(GUEST_SHEET).getRange(guest.rowIndex, 10).setValue(status);
    }
    CacheService.getScriptCache().remove('wishes');

    const wish = result.row[4] ? { name: unsafe(result.row[1]), attendance: result.row[2], message: unsafe(result.row[4]), time: result.row[0].toISOString() } : null;
    return json_({ ok: true, visible: result.row[5], wish: wish });
  } finally {
    lock.releaseLock();
  }
}

// ---------------------------------------------------------------- pure logic (tested in apps-script/test.js)

/**
 * Validates a submission. Returns {row}, {error}, or {} for a silently dropped bot.
 * opts.moderate: hold every wish for approval; opts.guest: {name, maxPax, code} when sent from a personal link.
 */
function buildRow(p, now, opts) {
  opts = opts || {};
  if (p.website) return {};
  const name = String(p.name || '').trim().slice(0, 100);
  const attendance = String(p.attendance || '');
  const message = String(p.message || '').trim().slice(0, 1000);
  const maxPax = opts.guest ? opts.guest.maxPax : 10;

  if (!name) return { error: 'Nama wajib diisi.' };
  if (ATTENDANCE.indexOf(attendance) === -1) return { error: 'Pilih konfirmasi kehadiran.' };
  let pax = 0;
  if (attendance === 'hadir') {
    pax = parseInt(p.pax, 10);
    if (!(pax >= 1 && pax <= 10)) return { error: 'Jumlah tamu harus 1–10 orang.' };
    if (pax > maxPax) return { error: 'Undangan ini untuk maksimal ' + maxPax + ' orang.' };
  }

  // Wishes with links/spam words are held for moderation, as is everything when moderation is on.
  const visible = !opts.moderate && !looksLikeSpam(message);
  return { row: [now, safe(name), attendance, pax, safe(message), visible, opts.guest ? opts.guest.code : ''] };
}

function looksLikeSpam(text) {
  return /https?:\/\/|www\.|\.(com|net|xyz|info|top|site|link)\b|(.)\2{9,}|\b(slot|judi|casino|togel|gacor|porn|viagra|pinjol)\b/i.test(String(text || ''));
}

/** Newest-first visible wishes, paginated: {data, next}. Rows are sheet rows without the header. */
function listWishes(rows, page, perPage) {
  const all = rows
    .filter(function (r) { return r[5] === true && String(r[4]).trim() !== ''; })
    .reverse()
    .map(function (r) {
      return { time: new Date(r[0]).toISOString(), name: unsafe(r[1]), attendance: r[2], message: unsafe(r[4]) };
    });
  const start = (page - 1) * perPage;
  return { data: all.slice(start, start + perPage), next: start + perPage < all.length ? page + 1 : null };
}

/** 6-character code without look-alike characters (no 0/O, 1/I/L). */
function makeCode(random) {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) code += chars[Math.floor(random() * chars.length)];
  return code;
}

function guestLink(baseUrl, code) {
  return String(baseUrl).replace(/[?#].*$/, '').replace(/\/?$/, '/') + '?u=' + encodeURIComponent(code);
}

/** wa.me link with a ready-made invitation message, or '' without a usable phone number. */
function waLink(phone, name, link, couple) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.indexOf('0') === 0) digits = '62' + digits.slice(1);
  else if (digits.indexOf('8') === 0) digits = '62' + digits; // Excel drops the leading 0
  if (digits.length < 9) return '';
  const text = 'Kepada Yth.\n*' + name + '*\n\n'
    + 'Tanpa mengurangi rasa hormat, kami mengundang Bapak/Ibu/Saudara/i untuk hadir di acara pernikahan kami:\n\n'
    + '*' + couple + '*\n\nInfo lengkap acara:\n' + link + '\n\n'
    + 'Merupakan suatu kehormatan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.\n\nTerima kasih.';
  return 'https://wa.me/' + digits + '?text=' + encodeURIComponent(text);
}

// A guest typing "=HYPERLINK(...)" must not become a live formula in the spreadsheet.
function safe(s) { return /^[=+\-@]/.test(s) ? "'" + s : s; }
function unsafe(s) { return String(s); } // Sheets strips the leading ' itself when reading values

// ---------------------------------------------------------------- sheet helpers

function sheet_(name) {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
}

function json_(value) {
  return ContentService.createTextOutput(JSON.stringify(value)).setMimeType(ContentService.MimeType.JSON);
}

function settings_() {
  const sheet = sheet_(SETTINGS_SHEET);
  const map = {};
  if (sheet) sheet.getDataRange().getValues().forEach(function (r) { map[String(r[0]).trim()] = r[1]; });
  return {
    url: map['URL undangan'] || '',
    couple: map['Nama mempelai'] || '',
    moderate: map['Ucapan perlu disetujui'] === true,
  };
}

function visibleWishRows_() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get('wishes');
  if (cached) return JSON.parse(cached);
  const sheet = sheet_(RSVP_SHEET);
  const rows = sheet.getLastRow() < 2 ? [] : sheet.getRange(2, 1, sheet.getLastRow() - 1, 6).getValues()
    .filter(function (r) { return r[5] === true && String(r[4]).trim() !== ''; })
    .map(function (r) { return [new Date(r[0]).toISOString(), r[1], r[2], r[3], r[4], true]; });
  const body = JSON.stringify(rows);
  if (body.length < 90000) cache.put('wishes', body, 60); // 60s cache keeps the page fast and within quotas
  return rows;
}

/** {rowIndex, info: {code, name, maxPax}} for a guest code, or null. */
function findGuest_(code) {
  code = code.trim().toUpperCase();
  if (!/^[A-Z0-9]{4,12}$/.test(code)) return null;
  const sheet = sheet_(GUEST_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return null;
  const values = sheet.getRange(2, 1, sheet.getLastRow() - 1, 5).getValues();
  for (let i = 0; i < values.length; i++) {
    if (String(values[i][0]).toUpperCase() === code) {
      return { rowIndex: i + 2, info: { code: code, name: String(values[i][1]), maxPax: Math.max(1, Math.min(10, Number(values[i][4]) || 2)) } };
    }
  }
  return null;
}

/** Looks up a personal link and records that it was opened. Never returns the phone number. */
function openGuest_(code) {
  const guest = findGuest_(code);
  if (!guest) return { ok: false };
  const lock = LockService.getScriptLock();
  if (lock.tryLock(5000)) {
    try {
      const sheet = sheet_(GUEST_SHEET);
      const cells = sheet.getRange(guest.rowIndex, 8, 1, 2);
      const v = cells.getValues()[0];
      cells.setValues([[v[0] || new Date(), (Number(v[1]) || 0) + 1]]);
    } finally {
      lock.releaseLock();
    }
  }
  return { ok: true, name: guest.info.name, maxPax: guest.info.maxPax };
}

function underFloodLimit_() {
  const cache = CacheService.getScriptCache();
  const key = 'rsvp-' + Math.floor(Date.now() / 60000);
  const n = Number(cache.get(key) || 0) + 1;
  cache.put(key, String(n), 120);
  return n <= FLOOD_LIMIT;
}
