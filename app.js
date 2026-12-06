(() => {
  const C = window.UNDANGAN;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  // Every value from config, the URL or the sheet goes through esc() before touching innerHTML.
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const fmt = (iso, opts) => new Intl.DateTimeFormat('id-ID', { timeZone: C.timeZone, ...opts }).format(new Date(iso));
  const longDate = (iso) => fmt(iso, { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
  const time = (iso) => fmt(iso, { hour: '2-digit', minute: '2-digit', hour12: false }).replace('.', ':');
  const calDate = (d) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
  const show = (el) => el.classList.remove('hidden');

  // Line icons (24×24, stroke = currentColor). Used instead of emoji so they match the theme on every device.
  const ICONS = {
    mapPin: '<path d="M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>',
  };
  const icon = (name, cls = 'size-4') =>
    `<svg viewBox="0 0 24 24" class="${cls} shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

  // Opening/closing words come from config.js so the invitation isn't tied to one religion or family.
  [['greeting', 'greeting'], ['opening', 'opening'], ['closing', 'closing'], ['closingGreeting', 'closing-greeting']].forEach(([key, id]) => {
    if (C[key] === undefined) return;
    $(`#${id}`).textContent = C[key];
    if (!C[key]) $(`#${id}`).classList.add('hidden');
  });

  // ---------- Static text ----------
  const couple = `${C.groom.nickname} & ${C.bride.nickname}`;
  document.documentElement.dataset.theme = C.theme;
  $$('[data-couple]').forEach((el) => (el.textContent = couple));
  $$('[data-date-long]').forEach((el) => (el.textContent = longDate(C.weddingAt)));
  $$('[data-day]').forEach((el) => (el.textContent = fmt(C.weddingAt, { weekday: 'long' })));
  $$('[data-date-short]').forEach((el) => (el.textContent = fmt(C.weddingAt, { day: '2-digit', month: '2-digit', year: 'numeric' }).replaceAll('/', ' . ')));
  // No cover photo yet → themed gradient + rings ornament instead of a flat dark box.
  const RINGS = `<svg viewBox="0 0 120 70" class="mx-auto mb-4 w-24 opacity-90" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
    <circle cx="45" cy="40" r="24"/><circle cx="75" cy="40" r="24"/><path d="M38 10l7-7 7 7-7 6z" fill="currentColor" stroke="none"/></svg>`;
  ['#cover', '#side', '#hero'].forEach((s) => {
    if (C.cover) $(s).style.backgroundImage = `url("${encodeURI(C.cover)}")`;
    else {
      $(s).classList.add('no-photo');
      ($(`${s} > div`) || $(s)).insertAdjacentHTML('afterbegin', RINGS);
    }
  });

  const guest = new URLSearchParams(location.search).get('to')?.trim().slice(0, 100);
  if (guest) {
    $('#guest').textContent = guest;
    $('#f-name').value = guest;
  }

  if (C.quote) {
    $('#quote p').textContent = C.quote;
    show($('#quote'));
  }

  // ---------- Couple ----------
  // Placeholder silhouettes shown until real photos are set in config.js.
  const AVATAR = {
    groom: `<svg viewBox="0 0 120 150" fill="currentColor" aria-hidden="true">
      <path d="M8 150c0-32 23-50 52-50s52 18 52 50z" opacity=".85"/>
      <path d="M50 100l10 22 10-22z" fill="var(--card)"/><path d="M57 106h6l2 30-5 6-5-6z" opacity=".95"/>
      <circle cx="60" cy="60" r="25" opacity=".55"/>
      <path d="M34 58c-1-20 11-32 27-32 15 0 27 11 26 30-5-9-14-13-26-13-12 0-21 5-27 15z"/></svg>`,
    bride: `<svg viewBox="0 0 120 150" fill="currentColor" aria-hidden="true">
      <path d="M28 62c0-24 14-38 32-38s32 14 32 38v34c0 8-6 12-14 12H42c-8 0-14-4-14-12z"/>
      <path d="M8 150c0-30 23-46 52-46s52 16 52 46z" opacity=".85"/>
      <circle cx="60" cy="62" r="23" opacity=".55"/>
      <path d="M37 62c2-15 11-22 23-22s21 7 23 22c-6-6-14-9-23-9s-17 3-23 9z"/></svg>`,
  };
  $('#couple').innerHTML = [[C.groom, 'Putra dari', 'groom'], [C.bride, 'Putri dari', 'bride']].map(([p, childOf, who], i) => `
    ${i ? '<p class="reveal my-8 font-script text-5xl text-accent">&amp;</p>' : ''}
    <div class="reveal">
      ${p.photo
        ? `<img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy" class="mx-auto mt-6 mb-4 h-[230px] w-[180px] rounded-t-full rounded-b-xl border-4 border-card object-cover ring-1 ring-line">`
        : `<div role="img" aria-label="Foto ${esc(p.nickname)} (belum ada)" class="mx-auto mt-6 mb-4 grid h-[230px] w-[180px] place-items-end overflow-hidden rounded-t-full rounded-b-xl border-4 border-card placeholder text-accent ring-1 ring-line [&>svg]:mx-auto [&>svg]:w-[82%]">${AVATAR[who]}</div>`}
      <p class="font-script text-5xl text-accent">${esc(p.nickname)}</p>
      <h3 class="mt-1 font-serif text-xl font-semibold">${esc(p.name)}</h3>
      ${p.parents ? `<p class="text-sm text-muted">${childOf}<br>${esc(p.parents)}</p>` : ''}
    </div>`).join('');

  // ---------- Events ----------
  if (C.events?.length) {
    $('#events [data-list]').innerHTML = C.events.map((e) => {
      const start = new Date(e.start);
      const end = e.end ? new Date(e.end) : new Date(start.getTime() + 2 * 3600e3);
      const cal = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
        action: 'TEMPLATE', text: `${e.name} – ${couple}`, dates: `${calDate(start)}/${calDate(end)}`,
        location: [e.venue, e.address].filter(Boolean).join(', '),
      });
      return `
      <div class="card reveal">
        <h3 class="mb-3 font-serif text-2xl font-semibold text-accent">${esc(e.name)}</h3>
        <p class="font-medium">${esc(longDate(e.start))}</p>
        <p>Pukul ${time(e.start)} ${esc(C.timeZoneLabel)} – ${e.end ? time(e.end) : 'selesai'}</p>
        <p class="mt-3 font-medium">${esc(e.venue)}</p>
        ${e.address ? `<p class="text-muted">${esc(e.address)}</p>` : ''}
        <div class="mt-5 flex flex-wrap justify-center gap-2.5">
          ${e.maps ? `<a class="btn" href="${esc(e.maps)}" target="_blank" rel="noopener">${icon('mapPin')} Lihat Lokasi</a>` : ''}
          <a class="btn btn-ghost" href="${esc(cal)}" target="_blank" rel="noopener">${icon('calendar')} Simpan ke Kalender</a>
        </div>
      </div>`;
    }).join('');
    show($('#events'));
  }

  // ---------- Gallery ----------
  // Tiles 1, 4, 7… are wide; a last tile left alone in its row is made wide too, so no cell stays empty.
  const wideTile = (i, n) => i % 3 === 0 || (i === n - 1 && i % 3 === 1);
  const tileSize = (i, n) => (wideTile(i, n) ? 'col-span-2 aspect-[4/3]' : 'aspect-[3/4]');
  if (C.gallery?.length) {
    $('#gallery [data-list]').innerHTML = C.gallery.map((src, i) => `
      <button type="button" data-full="${esc(src)}" aria-label="Perbesar foto ${i + 1}"
        class="reveal cursor-zoom-in overflow-hidden rounded-lg ${tileSize(i, C.gallery.length)}">
        <img src="${esc(src)}" alt="Foto ${i + 1}" loading="lazy" class="size-full object-cover transition duration-500 hover:scale-105">
      </button>`).join('');
    show($('#gallery'));
  } else {
    // No photos yet → 5 placeholder tiles so the layout is visible.
    $('#gallery [data-list]').innerHTML = [1, 2, 3, 4, 5].map((n, i) => `
      <div role="img" aria-label="Foto ${n} (belum ada)"
        class="reveal grid place-content-center justify-items-center gap-1 rounded-lg placeholder text-accent ${tileSize(i, 5)}">
        <svg viewBox="0 0 24 24" class="w-10 opacity-70" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/></svg>
        <span class="text-xs tracking-widest uppercase opacity-70">Foto ${n}</span>
      </div>`).join('');
    show($('#gallery'));
  }

  // ---------- Gifts ----------
  if (C.gifts?.length) {
    $('#gifts [data-list]').innerHTML = C.gifts.map((g) => `
      <div class="card reveal flex items-center justify-between gap-4 text-left">
        <div>
          <p class="eyebrow text-muted">${esc(g.bank)}</p>
          <p class="text-lg font-medium tracking-wide">${esc(g.number)}</p>
          <p class="text-sm text-muted">a.n. ${esc(g.name)}</p>
        </div>
        <button type="button" class="btn btn-ghost" data-copy="${esc(String(g.number).replace(/\s+/g, ''))}">${icon('copy')} Salin</button>
      </div>`).join('');
    show($('#gifts'));
  }

  // ---------- Cover & music ----------
  const audio = $('#audio');
  const musicBtn = $('#music');
  if (C.music) audio.src = C.music;
  const play = () => audio.play().then(() => musicBtn.classList.add('playing')).catch(() => {});

  $('#open').addEventListener('click', () => {
    $('#cover').classList.add('opened');
    document.body.classList.remove('overflow-hidden');
    if (C.music) {
      musicBtn.classList.replace('hidden', 'grid');
      play(); // browsers only allow audio after a user tap
    }
  });
  musicBtn.addEventListener('click', () => {
    if (audio.paused) play();
    else { audio.pause(); musicBtn.classList.remove('playing'); }
  });

  // ---------- Lyric subtitles ----------
  const lyricBox = $('#lyric');
  let lines = null;
  let current = -2;
  const syncLyric = () => {
    if (!C.lyrics) return;
    lines ??= parseLrc(C.lyrics); // parsed lazily so config can still change before the first play
    const i = lyricAt(lines, audio.currentTime);
    if (i !== current) {
      current = i;
      const line = lines[i];
      if (!line?.text) lyricBox.innerHTML = ''; // before the first line or an instrumental gap
      else {
        // Fill over the time until the next line, capped so long gaps don't stall the effect.
        const next = lines[i + 1]?.t ?? line.t + 5;
        const dur = Math.min(Math.max(next - audio.currentTime, 0.8), 10).toFixed(2);
        lyricBox.innerHTML = `<span class="lyric-line"><span style="--dur:${dur}s">${esc(line.text)}</span></span>`;
      }
    }
  };
  // timeupdate fires ~4×/s and, unlike requestAnimationFrame, keeps firing in background tabs.
  audio.addEventListener('timeupdate', syncLyric);
  audio.addEventListener('play', () => lyricBox.classList.remove('paused'));
  audio.addEventListener('pause', () => lyricBox.classList.add('paused'));
  audio.addEventListener('seeked', () => { current = -2; syncLyric(); });

  // ---------- Countdown ----------
  const target = new Date(C.weddingAt).getTime();
  const tick = () => {
    const s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    const v = { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
    $$('#countdown [data-u]').forEach((el) => (el.textContent = v[el.dataset.u]));
  };
  tick();
  setInterval(tick, 1000);

  // ---------- Copy, lightbox ----------
  document.addEventListener('click', async (ev) => {
    const copy = ev.target.closest('[data-copy]');
    if (copy) {
      await navigator.clipboard.writeText(copy.dataset.copy);
      const original = copy.innerHTML;
      copy.innerHTML = `${icon('check')} Tersalin`;
      setTimeout(() => (copy.innerHTML = original), 2000);
    }
    const full = ev.target.closest('[data-full]');
    if (full) {
      $('#lightbox img').src = full.dataset.full;
      $('#lightbox').showModal();
    }
  });
  $('#lightbox').addEventListener('click', () => $('#lightbox').close());

  // ---------- RSVP & wishes (Google Sheet via Apps Script) ----------
  const LABEL = { hadir: `${icon('check', 'size-3.5')} Hadir`, tidak: 'Tidak hadir', ragu: 'Masih ragu' };
  const wishHtml = (w) => `
    <div class="rounded-2xl border border-line bg-card p-4">
      <strong class="block font-medium">${esc(w.name)}</strong>
      <small class="inline-flex items-center gap-1 text-muted">${LABEL[w.attendance] ?? ''}${w.time ? ' · ' + esc(fmt(w.time, { day: 'numeric', month: 'short', year: 'numeric' })) : ''}</small>
      <p class="mt-1.5 whitespace-pre-line">${esc(w.message)}</p>
    </div>`;
  const alertBox = (msg, ok) => {
    const a = $('#rsvp-alert');
    a.innerHTML = `${icon(ok ? 'heart' : 'alert', 'size-5')}<span>${esc(msg)}</span>`;
    a.className = `flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${ok ? 'border-accent text-accent' : 'border-red-600 text-red-600'}`;
  };

  if (C.sheetUrl) {
    fetch(C.sheetUrl)
      .then((r) => r.json())
      .then((list) => ($('#wishes').innerHTML = list.map(wishHtml).join('')))
      .catch(() => {});
  }

  $('#rsvp').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const form = ev.target;
    const btn = $('button[type=submit]', form);
    if (!C.sheetUrl) return alertBox('RSVP belum tersambung ke Google Sheet (isi sheetUrl di config.js).', false);

    btn.disabled = true;
    btn.textContent = 'Mengirim...';
    try {
      // URLSearchParams body = "simple" CORS request, so Apps Script accepts it without a preflight.
      const res = await fetch(C.sheetUrl, { method: 'POST', body: new URLSearchParams(new FormData(form)) });
      const out = await res.json();
      if (!out.ok) throw new Error(out.error);
      const data = Object.fromEntries(new FormData(form));
      if (data.message.trim()) $('#wishes').insertAdjacentHTML('afterbegin', wishHtml({ ...data, time: new Date().toISOString() }));
      alertBox('Terima kasih! Konfirmasi dan ucapan Anda sudah kami terima.', true);
      form.message.value = '';
    } catch (err) {
      alertBox(err.message && err.message !== 'Failed to fetch' ? err.message : 'Gagal mengirim, periksa koneksi lalu coba lagi.', false);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Kirim';
    }
  });

  // ---------- Reveal on scroll ----------
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  $$('.reveal').forEach((el) => io.observe(el));
})();
