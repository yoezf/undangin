// Parses LRC lyrics ("[mm:ss.xx] text" per line) into [{ t: seconds, text }] sorted by time.
// Lines without a timestamp (e.g. "[ar:Artist]" tags) are ignored.
function parseLrc(src) {
  const out = [];
  String(src || '').split(/\r?\n/).forEach((line) => {
    const text = line.replace(/\[[^\]]*\]/g, '').trim();
    for (const m of line.matchAll(/\[(\d{1,2}):(\d{1,2}(?:\.\d{1,3})?)\]/g)) out.push({ t: Number(m[1]) * 60 + Number(m[2]), text });
  });
  return out.sort((a, b) => a.t - b.t);
}

// Index of the line active at `time` seconds, or -1 before the first line.
function lyricAt(lines, time) {
  let i = -1;
  while (i + 1 < lines.length && lines[i + 1].t <= time) i++;
  return i;
}

// Escapes text for an iCalendar property value (RFC 5545 §3.3.11).
const icsEscape = (s) => String(s ?? '').replace(/[\\;,]/g, (c) => '\\' + c).replace(/\r?\n/g, '\\n');

// Builds a minimal one-event .ics file. Dates are Date objects; output uses UTC.
function buildIcs({ uid, title, start, end, location, description }) {
  const stamp = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Undangin//ID', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:${uid}`, `DTSTAMP:${stamp(new Date())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${icsEscape(title)}`, `LOCATION:${icsEscape(location)}`, `DESCRIPTION:${icsEscape(description)}`,
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
}

if (typeof module !== 'undefined') module.exports = { parseLrc, lyricAt, icsEscape, buildIcs };
