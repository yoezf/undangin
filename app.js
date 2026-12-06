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
  const couple = `${C.groom.nickname} & ${C.bride.nickname}`;
  const params = new URLSearchParams(location.search);
  const shareUrl = location.origin + location.pathname;

  // Line icons (24×24, stroke = currentColor), used instead of emoji so they match the theme on every device.
  const ICONS = {
    mapPin: '<path d="M12 21s-7-6.1-7-11.5a7 7 0 0 1 14 0C19 14.9 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    download: '<path d="M12 4v11m0 0-4-4m4 4 4-4M5 20h14"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
    alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.5v.01"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5v.01"/>',
    gift: '<rect x="3" y="8" width="18" height="13" rx="1"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S10 8 12 8c2 0 6 1 6-1.5S14 4 12 8"/>',
  };
  const icon = (name, cls = 'size-4') =>
    `<svg viewBox="0 0 24 24" class="${cls} shrink-0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;
  // "@name", "name" or an instagram.com URL → safe handle, or '' if it isn't one.
  const igHandle = (v) => {
    const h = String(v || '').trim().replace(/^(https?:\/\/)?(www\.)?instagram\.com\/|^@|\/.*$/gi, '');
    return /^[A-Za-z0-9._]{1,30}$/.test(h) ? h : '';
  };

  // ---------- Static text ----------
  document.documentElement.dataset.theme = C.theme;
  $$('[data-couple]').forEach((el) => (el.textContent = couple));
  $$('[data-date-long]').forEach((el) => (el.textContent = longDate(C.weddingAt)));
  $$('[data-day]').forEach((el) => (el.textContent = fmt(C.weddingAt, { weekday: 'long' })));
  $$('[data-date-short]').forEach((el) => (el.textContent = fmt(C.weddingAt, { day: '2-digit', month: '2-digit', year: 'numeric' }).replaceAll('/', ' . ')));
  [['greeting', 'greeting'], ['opening', 'opening'], ['closing', 'closing'], ['closingGreeting', 'closing-greeting']].forEach(([key, id]) => {
    if (C[key]) $(`#${id}`).textContent = C[key];
    else $(`#${id}`).classList.add('hidden');
  });

  // No cover photo → themed gradient + rings ornament instead of a flat dark box.
  const RINGS = `<svg viewBox="0 0 120 70" class="mx-auto mb-4 w-24 opacity-90" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true">
    <circle cx="45" cy="40" r="24"/><circle cx="75" cy="40" r="24"/><path d="M38 10l7-7 7 7-7 6z" fill="currentColor" stroke="none"/></svg>`;
  ['#cover', '#side', '#hero'].forEach((s) => {
    if (C.cover) $(s).style.backgroundImage = `url("${encodeURI(C.cover)}")`;
    else {
      $(s).classList.add('no-photo');
      $(`${s} > div`).insertAdjacentHTML('afterbegin', RINGS);
    }
  });

  if (C.quote) {
    $('#quote p').textContent = C.quote;
    show($('#quote'));
  }

  // ---------- Guest name: personal link (?u=KODE from the "Tamu" sheet) or free text (?to=Nama) ----------
  const setGuest = (name) => {
    $('#guest').textContent = name;
    $('#f-name').value = name;
  };
  const freeName = params.get('to')?.trim().slice(0, 100);
  if (freeName) setGuest(freeName);
  const guestCode = (params.get('u') || '').trim().slice(0, 20);
  if (guestCode && C.sheetUrl) {
    // Also records "opened" in the sheet. Link-preview bots don't run JavaScript, so they aren't counted.
    fetch(`${C.sheetUrl}?action=guest&code=${encodeURIComponent(guestCode)}`)
      .then((r) => r.json())
      .then((g) => {
        if (!g.ok) return;
        setGuest(g.name);
        $('#f-guest').value = guestCode;
        $('#f-pax').innerHTML = Array.from({ length: Math.max(1, g.maxPax) }, (_, i) => `<option value="${i + 1}">${i + 1} orang</option>`).join('');
      })
      .catch(() => {});
  }

  // ---------- Loading screen ----------
  const hideLoader = () => $('#loader').classList.add('done');
  if (C.cover) {
    const img = new Image();
    img.onload = img.onerror = hideLoader;
    img.src = C.cover;
  } else hideLoader();
  setTimeout(hideLoader, 2500); // never block the invitation on a slow connection

  // ---------- Couple ----------
  const AVATAR = {
    groom: `<svg viewBox="0 0 120 150" fill="currentColor" aria-hidden="true"><path d="M8 150c0-32 23-50 52-50s52 18 52 50z" opacity=".85"/><path d="M50 100l10 22 10-22z" fill="var(--card)"/><path d="M57 106h6l2 30-5 6-5-6z" opacity=".95"/><circle cx="60" cy="60" r="25" opacity=".55"/><path d="M34 58c-1-20 11-32 27-32 15 0 27 11 26 30-5-9-14-13-26-13-12 0-21 5-27 15z"/></svg>`,
    bride: `<svg viewBox="0 0 120 150" fill="currentColor" aria-hidden="true"><path d="M28 62c0-24 14-38 32-38s32 14 32 38v34c0 8-6 12-14 12H42c-8 0-14-4-14-12z"/><path d="M8 150c0-30 23-46 52-46s52 16 52 46z" opacity=".85"/><circle cx="60" cy="62" r="23" opacity=".55"/><path d="M37 62c2-15 11-22 23-22s21 7 23 22c-6-6-14-9-23-9s-17 3-23 9z"/></svg>`,
  };
  $('#couple').innerHTML = [[C.groom, 'Putra dari', 'groom'], [C.bride, 'Putri dari', 'bride']].map(([p, childOf, who], i) => {
    const ig = igHandle(p.instagram);
    return `
    ${i ? '<p class="reveal my-8 font-script text-5xl text-accent">&amp;</p>' : ''}
    <div class="reveal">
      ${p.photo
        ? `<img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy" decoding="async" width="180" height="230" class="mx-auto mt-6 mb-4 h-[230px] w-[180px] rounded-t-full rounded-b-xl border-4 border-card object-cover ring-1 ring-line">`
        : `<div role="img" aria-label="Foto ${esc(p.nickname)} (belum ada)" class="placeholder mx-auto mt-6 mb-4 grid h-[230px] w-[180px] place-items-end overflow-hidden rounded-t-full rounded-b-xl border-4 border-card text-accent ring-1 ring-line [&>svg]:mx-auto [&>svg]:w-[82%]">${AVATAR[who]}</div>`}
      <p class="font-script text-5xl text-accent">${esc(p.nickname)}</p>
      <h3 class="mt-1 font-serif text-xl font-semibold">${esc(p.name)}</h3>
      ${p.parents ? `<p class="text-sm text-muted">${childOf}<br>${esc(p.parents)}</p>` : ''}
      ${p.bio ? `<p class="mx-auto mt-3 max-w-sm text-sm">${esc(p.bio)}</p>` : ''}
      ${ig ? `<a href="https://instagram.com/${encodeURIComponent(ig)}" target="_blank" rel="noopener" class="mt-2 inline-flex min-h-11 items-center gap-1.5 px-3 text-sm font-medium text-accent">${icon('instagram')} @${esc(ig)}</a>` : ''}
    </div>`;
  }).join('');

  // ---------- Events ----------
  const eventEnd = (e) => (e.end ? new Date(e.end) : new Date(new Date(e.start).getTime() + 2 * 3600e3));
  if (C.events?.length) {
    $('#acara [data-list]').innerHTML = C.events.map((e, i) => {
      const start = new Date(e.start);
      const location = [e.venue, e.address].filter(Boolean).join(', ');
      const gcal = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
        action: 'TEMPLATE', text: `${e.name} – ${couple}`, dates: `${calDate(start)}/${calDate(eventEnd(e))}`, location,
      });
      return `
      <article class="card reveal">
        <h3 class="mb-3 font-serif text-2xl font-semibold text-accent">${esc(e.name)}</h3>
        <p class="inline-flex items-center gap-2 font-medium">${icon('calendar')} ${esc(longDate(e.start))}</p>
        <p class="flex items-center justify-center gap-2">${icon('clock')} ${time(e.start)} ${esc(C.timeZoneLabel)} – ${e.end ? time(e.end) : 'selesai'}</p>
        <p class="mt-3 font-medium">${esc(e.venue)}</p>
        ${e.address ? `<p class="text-muted">${esc(e.address)}</p>` : ''}
        ${location ? `<div class="map-frame mt-4 overflow-hidden rounded-xl ring-1 ring-line">
          <iframe src="https://maps.google.com/maps?q=${encodeURIComponent(location)}&z=16&output=embed" title="Peta lokasi ${esc(e.name)}"
            loading="lazy" referrerpolicy="no-referrer-when-downgrade" class="block h-56 w-full border-0"></iframe>
        </div>` : ''}
        <div class="mt-5 flex flex-wrap justify-center gap-2">
          ${e.maps ? `<a class="btn" href="${esc(e.maps)}" target="_blank" rel="noopener">${icon('mapPin')} Buka Maps</a>` : ''}
          ${location ? `<button type="button" class="btn btn-ghost" data-copy="${esc(location)}">${icon('copy')} Salin alamat</button>` : ''}
          <a class="btn btn-ghost" href="${esc(gcal)}" target="_blank" rel="noopener">${icon('calendar')} Google Calendar</a>
          <button type="button" class="btn btn-ghost" data-ics="${i}">${icon('download')} File .ics</button>
        </div>
      </article>`;
    }).join('');
    show($('#acara'));
  }

  const downloadIcs = (i) => {
    const e = C.events[i];
    const start = new Date(e.start);
    const ics = buildIcs({
      uid: `${calDate(start)}-${i}@undangin`, title: `${e.name} – ${couple}`, start, end: eventEnd(e),
      location: [e.venue, e.address].filter(Boolean).join(', '), description: e.maps || '',
    });
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: `${e.name}.ics`,
    });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  // ---------- Love story ----------
  if (C.loveStories?.length) {
    $('#kisah [data-list]').innerHTML = C.loveStories.map((s) => `
      <li class="reveal relative pl-12">
        <span class="absolute top-0.5 left-0 grid size-9 place-items-center rounded-full bg-accent text-accent-ink">${icon('heart')}</span>
        ${s.date ? `<p class="eyebrow text-muted">${esc(s.date)}</p>` : ''}
        <h3 class="font-serif text-xl font-semibold text-accent">${esc(s.title)}</h3>
        ${s.photo ? `<img src="${esc(s.photo)}" alt="${esc(s.title)}" loading="lazy" decoding="async" class="mt-3 aspect-[4/3] w-full rounded-xl object-cover">` : ''}
        ${s.description ? `<p class="mt-2">${esc(s.description)}</p>` : ''}
      </li>`).join('');
    show($('#kisah'));
  }

  // ---------- Gallery + lightbox ----------
  // Tiles 1, 4, 7… are wide; a last tile left alone in its row is made wide too, so no cell stays empty.
  const tileSize = (i, n) => (i % 3 === 0 || (i === n - 1 && i % 3 === 1) ? 'col-span-2 aspect-[4/3]' : 'aspect-[3/4]');
  if (C.gallery?.length) {
    $('#galeri [data-list]').innerHTML = C.gallery.map((src, i) => `
      <button type="button" data-photo="${i}" aria-label="Perbesar foto ${i + 1}" class="reveal cursor-zoom-in overflow-hidden rounded-lg ${tileSize(i, C.gallery.length)}">
        <img src="${esc(src)}" alt="Foto ${i + 1}" loading="lazy" decoding="async" class="size-full object-cover transition duration-500 hover:scale-105">
      </button>`).join('');
  } else {
    // No photos yet → 5 placeholder tiles so the layout is visible.
    $('#galeri [data-list]').innerHTML = [1, 2, 3, 4, 5].map((n, i) => `
      <div role="img" aria-label="Foto ${n} (belum ada)" class="reveal placeholder grid place-content-center justify-items-center gap-1 rounded-lg text-accent ${tileSize(i, 5)}">
        <svg viewBox="0 0 24 24" class="w-10 opacity-70" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 16l-5-5-8 8"/></svg>
        <span class="text-xs tracking-widest uppercase opacity-70">Foto ${n}</span>
      </div>`).join('');
  }
  show($('#galeri'));

  const lb = $('#lightbox');
  let lbIndex = 0;
  const lbShow = (i) => {
    lbIndex = (i + C.gallery.length) % C.gallery.length;
    $('img', lb).src = C.gallery[lbIndex];
    $('img', lb).alt = `Foto ${lbIndex + 1}`;
    $('[data-lb="count"]', lb).textContent = `${lbIndex + 1} / ${C.gallery.length}`;
  };
  lb.addEventListener('click', (ev) => {
    const action = ev.target.closest('[data-lb]')?.dataset.lb;
    if (action === 'prev') lbShow(lbIndex - 1);
    else if (action === 'next') lbShow(lbIndex + 1);
    else if (action === 'close' || ev.target === lb) lb.close();
  });
  lb.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowLeft') lbShow(lbIndex - 1);
    if (ev.key === 'ArrowRight') lbShow(lbIndex + 1);
  });
  let touchX = null;
  lb.addEventListener('touchstart', (ev) => (touchX = ev.touches[0].clientX), { passive: true });
  lb.addEventListener('touchend', (ev) => {
    const dx = ev.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) lbShow(lbIndex + (dx < 0 ? 1 : -1));
  });

  // ---------- Gifts ----------
  if (C.gifts?.length || C.giftAddress || C.qris?.image) {
    $('#hadiah [data-list]').innerHTML = (C.qris?.image ? `
      <div class="card reveal text-center">
        <p class="eyebrow text-muted">${C.qris.sample ? 'QRIS (contoh)' : 'QRIS — semua bank &amp; e-wallet'}</p>
        ${C.qris.sample ? '<p class="mt-1 text-xs text-muted">QR contoh berisi link undangan, bukan untuk pembayaran.</p>' : ''}
        <img src="${esc(C.qris.image)}" alt="QRIS ${esc(C.qris.name)}" loading="lazy" decoding="async" class="mx-auto mt-4 w-56 max-w-full rounded-xl bg-white p-3 ring-1 ring-line">
        ${C.qris.name ? `<p class="mt-2 text-sm text-muted">a.n. ${esc(C.qris.name)}</p>` : ''}
        <a class="btn btn-ghost mt-4" href="${esc(C.qris.image)}" download>${icon('download')} Simpan QRIS</a>
      </div>` : '') + (C.gifts || []).map((g) => `
      <div class="card reveal flex items-center justify-between gap-4 text-left">
        <div class="min-w-0">
          <p class="eyebrow text-muted">${esc(g.bank)}</p>
          <p class="text-lg font-medium tracking-wide break-all">${esc(g.number)}</p>
          <p class="text-sm text-muted">a.n. ${esc(g.name)}</p>
        </div>
        <button type="button" class="btn btn-ghost" data-copy="${esc(String(g.number).replace(/\s+/g, ''))}">${icon('copy')} Salin</button>
      </div>`).join('') + (C.giftAddress ? `
      <div class="card reveal text-left">
        <p class="eyebrow inline-flex items-center gap-2 text-muted">${icon('gift')} Kirim kado fisik</p>
        <p class="mt-2 whitespace-pre-line">${esc(C.giftAddress)}</p>
        <button type="button" class="btn btn-ghost mt-4" data-copy="${esc(C.giftAddress)}">${icon('copy')} Salin alamat</button>
      </div>` : '');
    show($('#hadiah'));
  }

  // ---------- Cover, music, bottom nav ----------
  const audio = $('#audio');
  const musicBtn = $('#music');
  const MUSIC_KEY = 'undangin-music';
  if (C.music) audio.src = C.music;
  const setPlaying = (on) => {
    musicBtn.classList.toggle('playing', on);
    musicBtn.setAttribute('aria-pressed', String(on));
  };
  const play = () => audio.play().then(() => setPlaying(true)).catch(() => setPlaying(false));

  $('#open').addEventListener('click', () => {
    $('#cover').classList.add('opened');
    document.body.classList.remove('overflow-hidden');
    show($('#bottom-nav'));
    if (C.music) {
      musicBtn.classList.replace('hidden', 'grid');
      // Browsers only allow audio after a tap; respect a "music off" choice made earlier this session.
      if (sessionStorage.getItem(MUSIC_KEY) !== 'off') play();
    }
  });
  musicBtn.addEventListener('click', () => {
    if (audio.paused) {
      sessionStorage.setItem(MUSIC_KEY, 'on');
      play();
    } else {
      sessionStorage.setItem(MUSIC_KEY, 'off');
      audio.pause();
      setPlaying(false);
    }
  });

  const navLinks = $$('[data-nav]');
  const navIo = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    navLinks.forEach((a) => a.setAttribute('aria-current', String(a.dataset.nav === e.target.id)));
  }), { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach((a) => {
    const target = document.getElementById(a.dataset.nav);
    if (!target || target.classList.contains('hidden')) a.parentElement.remove();
    else navIo.observe(target);
  });
  $('#bottom-nav ul').style.gridTemplateColumns = `repeat(${$$('[data-nav]').length}, minmax(0, 1fr))`;

  // ---------- Lyric subtitles ----------
  const lyricBox = $('#lyric');
  let lines = null;
  let current = -2;
  const syncLyric = () => {
    if (!C.lyrics) return;
    lines ??= parseLrc(C.lyrics);
    const i = lyricAt(lines, audio.currentTime);
    if (i === current) return;
    current = i;
    const line = lines[i];
    if (!line?.text) lyricBox.innerHTML = '';
    else {
      const next = lines[i + 1]?.t ?? line.t + 5;
      const dur = Math.min(Math.max(next - audio.currentTime, 0.8), 10).toFixed(2);
      lyricBox.innerHTML = `<span class="lyric-line"><span style="--dur:${dur}s">${esc(line.text)}</span></span>`;
    }
  };
  // timeupdate fires ~4×/s and, unlike requestAnimationFrame, keeps firing in background tabs.
  audio.addEventListener('timeupdate', syncLyric);
  audio.addEventListener('play', () => lyricBox.classList.remove('paused'));
  audio.addEventListener('pause', () => lyricBox.classList.add('paused'));
  audio.addEventListener('seeked', () => { current = -2; syncLyric(); });

  // ---------- Countdown (stops once the day arrives) ----------
  const target = new Date(C.weddingAt).getTime();
  const tick = () => {
    const s = Math.floor((target - Date.now()) / 1000);
    if (s <= 0) {
      clearInterval(timer);
      $('#countdown').classList.add('hidden');
      const done = $('#countdown-done');
      done.textContent = 'Hari bahagia telah tiba. Terima kasih atas doa dan restu Anda.';
      show(done);
      return;
    }
    const v = { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
    $$('#countdown [data-u]').forEach((el) => {
      if (el.textContent === String(v[el.dataset.u])) return;
      el.textContent = v[el.dataset.u];
      // Restart the 3D flip each time the number changes.
      el.classList.remove('flip');
      void el.offsetWidth;
      el.classList.add('flip');
    });
  };
  const timer = setInterval(tick, 1000);
  tick();

  // ---------- Copy, ICS, gallery clicks ----------
  const flash = (btn, html) => {
    const original = btn.innerHTML;
    btn.innerHTML = html;
    setTimeout(() => (btn.innerHTML = original), 2000);
  };
  document.addEventListener('click', async (ev) => {
    const copy = ev.target.closest('[data-copy]');
    if (copy) {
      try {
        await navigator.clipboard.writeText(copy.dataset.copy);
        flash(copy, `${icon('check')} Tersalin`);
      } catch {
        flash(copy, `${icon('alert')} Gagal menyalin`);
      }
    }
    const ics = ev.target.closest('[data-ics]');
    if (ics) downloadIcs(Number(ics.dataset.ics));
    const photo = ev.target.closest('[data-photo]');
    if (photo) {
      lbShow(Number(photo.dataset.photo));
      lb.showModal();
    }
  });

  // ---------- Share ----------
  const shareText = `Undangan pernikahan ${couple} — ${longDate(C.weddingAt)}.\n${shareUrl}`;
  $('#share-wa').href = `https://wa.me/?text=${encodeURIComponent(shareText)}`;
  $('#share-copy').dataset.copy = shareUrl;

  // ---------- RSVP (Google Sheet via Apps Script) ----------
  const form = $('#rsvp');
  const paxField = $('#pax-field');
  const syncPax = () => paxField.classList.toggle('hidden', form.attendance.value !== 'hadir');
  form.addEventListener('change', syncPax);
  syncPax();

  const alertBox = (msg, ok) => {
    const a = $('#rsvp-alert');
    a.innerHTML = `${icon(ok ? 'heart' : 'alert', 'size-5')}<span>${esc(msg)}</span>`;
    a.className = `flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm ${ok ? 'border-accent text-accent' : 'border-red-600 text-red-700'}`;
  };

  const LABEL = { hadir: `${icon('check', 'size-3.5')} Hadir`, tidak: 'Tidak hadir', ragu: 'Belum pasti' };
  const wishHtml = (w) => `
    <article class="rounded-2xl border border-line bg-bg p-4">
      <strong class="block font-medium">${esc(w.name)}</strong>
      <small class="inline-flex items-center gap-1 text-muted">${LABEL[w.attendance] ?? ''} · ${esc(fmt(w.time, { day: 'numeric', month: 'short', year: 'numeric' }))}</small>
      <p class="mt-1.5 whitespace-pre-line">${esc(w.message)}</p>
    </article>`;

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (!form.name.value.trim()) {
      alertBox('Nama wajib diisi.', false);
      return form.name.focus();
    }
    if (!C.sheetUrl) return alertBox('RSVP belum tersambung ke Google Sheet (isi sheetUrl di config.js).', false);
    const btn = $('button[type=submit]', form);
    btn.disabled = true;
    btn.textContent = 'Mengirim...';
    try {
      const body = new URLSearchParams(new FormData(form));
      if (form.attendance.value !== 'hadir') body.delete('pax');
      // URLSearchParams body = "simple" CORS request, so Apps Script accepts it without a preflight.
      const out = await (await fetch(C.sheetUrl, { method: 'POST', body })).json();
      if (!out.ok) throw new Error(out.error || 'Gagal mengirim. Coba lagi.');
      if (out.wish?.message && out.visible) $('#wishes').insertAdjacentHTML('afterbegin', wishHtml(out.wish));
      alertBox(out.wish?.message && !out.visible
        ? 'Terima kasih! Konfirmasi tersimpan, ucapan Anda akan tampil setelah disetujui.'
        : out.wish?.message ? 'Terima kasih! Konfirmasi dan ucapan Anda sudah kami terima.' : 'Terima kasih! Konfirmasi Anda sudah kami terima.', true);
      form.message.value = '';
    } catch (err) {
      alertBox(err.message === 'Failed to fetch' ? 'Gagal mengirim, periksa koneksi lalu coba lagi.' : err.message, false);
    } finally {
      btn.disabled = false;
      btn.textContent = 'Kirim';
    }
  });

  // ---------- Guestbook (paginated) ----------
  let nextPage = 1;
  const moreBtn = $('#more-wishes');
  const loadWishes = async () => {
    if (!nextPage || !C.sheetUrl) return;
    moreBtn.disabled = true;
    try {
      const out = await (await fetch(`${C.sheetUrl}?action=wishes&page=${nextPage}`)).json();
      $('#wishes').insertAdjacentHTML('beforeend', (out.data || []).map(wishHtml).join(''));
      nextPage = out.next;
    } catch {
      // Network hiccup: keep the button so the guest can retry.
    }
    moreBtn.disabled = false;
    moreBtn.classList.toggle('hidden', !nextPage);
  };
  moreBtn.addEventListener('click', loadWishes);
  loadWishes();

  // ---------- Motion effects (skipped entirely for visitors who ask for reduced motion) ----------
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Falling leaves / petals: a few CSS-animated SVGs, started once the invitation is opened.
  const SHAPES = {
    leaves: '<path d="M12 2C6 6 4 12 6 18c1 2 3 3 6 4 3-1 5-2 6-4 2-6 0-12-6-16z"/><path d="M12 5v16" stroke="rgb(0 0 0 / .18)" stroke-width="1" fill="none"/>',
    petals: '<path d="M12 3c4 3 6 7 4 12-1 3-3 5-4 6-1-1-3-3-4-6-2-5 0-9 4-12z"/>',
  };
  const startFalling = () => {
    const shape = SHAPES[C.effect];
    if (!shape || calm) return;
    const layer = $('#falling');
    const count = innerWidth < 640 ? 9 : 14;
    layer.innerHTML = Array.from({ length: count }, () => {
      const size = 12 + Math.random() * 12;
      return `<span class="faller" style="left:${(Math.random() * 100).toFixed(1)}%;--fall:${(9 + Math.random() * 8).toFixed(1)}s;--delay:-${(Math.random() * 15).toFixed(1)}s;--sway:${(20 + Math.random() * 40).toFixed(0)}px;--spin:${Math.random() < .5 ? -1 : 1};--size:${size.toFixed(0)}px;--alpha:${(.45 + Math.random() * .4).toFixed(2)}">
        <svg viewBox="0 0 24 24" fill="currentColor">${shape}</svg></span>`;
    }).join('');
  };
  $('#open').addEventListener('click', startFalling);
  // Don't animate in a background tab (saves battery on phones).
  document.addEventListener('visibilitychange', () => $('#falling').classList.toggle('paused', document.hidden));

  if (!calm) {
    // 3D tilt on cards and photos following the pointer (desktop/tablet with a mouse or pen).
    document.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'touch') return;
      const el = ev.target.closest('.tilt');
      $$('.tilt.tilting').forEach((t) => { if (t !== el) { t.classList.remove('tilting'); t.style.transform = ''; } });
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (ev.clientX - r.left) / r.width - 0.5;
      const y = (ev.clientY - r.top) / r.height - 0.5;
      el.classList.add('tilting');
      el.style.transform = `perspective(900px) rotateX(${(-y * 8).toFixed(2)}deg) rotateY(${(x * 10).toFixed(2)}deg) translateZ(6px)`;
    });

    // Parallax: the hero photo moves slower than the page for depth.
    const hero = $('#hero');
    let ticking = false;
    addEventListener('scroll', () => {
      if (ticking || !C.cover) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = Math.min(scrollY, innerHeight * 1.2);
        hero.style.backgroundPosition = `center calc(50% + ${(y * 0.35).toFixed(1)}px)`;
        ticking = false;
      });
    }, { passive: true });
  }

  // Mark the elements that get the 3D treatment.
  $$('#couple img, #couple [role=img], #acara article, #hadiah .card, #galeri [data-photo], #kisah img').forEach((el) => el.classList.add('tilt'));

  // ---------- Reveal on scroll ----------
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: 0.15 });
  $$('.reveal').forEach((el) => io.observe(el));
})();
