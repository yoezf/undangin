/**
 * Google Apps Script untuk RSVP & ucapan undangan.
 * Sheet "RSVP" kolom: Waktu | Nama | Kehadiran | Jumlah | Ucapan | Tampil
 * Hapus centang "Tampil" untuk menyembunyikan ucapan dari halaman undangan.
 */
const SHEET_NAME = 'RSVP';
const HEADERS = ['Waktu', 'Nama', 'Kehadiran', 'Jumlah', 'Ucapan', 'Tampil'];
const ATTENDANCE = ['hadir', 'tidak', 'ragu'];
const CACHE_KEY = 'wishes';

/** Jalankan sekali dari editor Apps Script untuk membuat sheet & header. */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold');
  sheet.setFrozenRows(1);
}

function doGet() {
  const cache = CacheService.getScriptCache();
  let body = cache.get(CACHE_KEY);
  if (!body) {
    body = JSON.stringify(listWishes(sheet_().getDataRange().getValues().slice(1)));
    cache.put(CACHE_KEY, body, 60); // 60s cache keeps the page fast and stays under Apps Script quotas
  }
  return ContentService.createTextOutput(body).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const result = buildRow(e.parameter || {}, new Date());
  if (result.row) {
    const sheet = sheet_();
    sheet.appendRow(result.row);
    sheet.getRange(sheet.getLastRow(), 6).insertCheckboxes().check();
    CacheService.getScriptCache().remove(CACHE_KEY);
  }
  return ContentService.createTextOutput(JSON.stringify(result.error ? { ok: false, error: result.error } : { ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}

/** Validates a form submission. Returns {row}, {error}, or {} for a silently dropped bot. */
function buildRow(p, now) {
  if (p.website) return {}; // honeypot filled → bot; pretend success
  const name = String(p.name || '').trim().slice(0, 100);
  const attendance = String(p.attendance || '');
  const pax = parseInt(p.pax, 10);
  const message = String(p.message || '').trim().slice(0, 1000);

  if (!name) return { error: 'Nama wajib diisi.' };
  if (ATTENDANCE.indexOf(attendance) === -1) return { error: 'Pilihan kehadiran tidak valid.' };
  if (!(pax >= 1 && pax <= 10)) return { error: 'Jumlah orang tidak valid.' };

  return { row: [now, safe(name), attendance, pax, safe(message), true] };
}

/** Newest 100 visible wishes that have a message. */
function listWishes(rows) {
  return rows
    .filter(function (r) { return r[5] === true && String(r[4]).trim() !== ''; })
    .slice(-100)
    .reverse()
    .map(function (r) {
      return { time: new Date(r[0]).toISOString(), name: unsafe(r[1]), attendance: r[2], message: unsafe(r[4]) };
    });
}

// A guest typing "=HYPERLINK(...)" must not become a live formula in the spreadsheet.
function safe(s) { return /^[=+\-@]/.test(s) ? "'" + s : s; }
function unsafe(s) { return String(s); } // Sheets strips the leading ' itself when reading values

function sheet_() {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
}
