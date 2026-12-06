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

if (typeof module !== 'undefined') module.exports = { parseLrc, lyricAt };
