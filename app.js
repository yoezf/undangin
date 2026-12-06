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

  // ---------- Static text ----------
  const couple = `${C.groom.nickname} & ${C.bride.nickname}`;
  document.documentElement.dataset.theme = C.theme;
  $$('[data-couple]').forEach((el) => (el.textContent = couple));
  $$('[data-date-long]').forEach((el) => (el.textContent = longDate(C.weddingAt)));
  $$('[data-date-short]').forEach((el) => (el.textContent = fmt(C.weddingAt, { day: '2-digit', month: '2-digit', year: 'numeric' }).replaceAll('/', ' . ')));
  if (C.cover) ['#cover', '#side', '#hero'].forEach((s) => ($(s).style.backgroundImage = `url("${encodeURI(C.cover)}")`));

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
  $('#couple').innerHTML = [[C.groom, 'Putra dari'], [C.bride, 'Putri dari']].map(([p, childOf], i) => `
    ${i ? '<p class="reveal my-8 font-script text-5xl text-accent">&amp;</p>' : ''}
    <div class="reveal">
      ${p.photo ? `<img src="${esc(p.photo)}" alt="${esc(p.name)}" loading="lazy" class="mx-auto mt-6 mb-4 h-[230px] w-[180px] rounded-t-full rounded-b-xl border-4 border-card object-cover ring-1 ring-line">` : ''}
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
          ${e.maps ? `<a class="btn" href="${esc(e.maps)}" target="_blank" rel="noopener">📍 Lihat Lokasi</a>` : ''}
          <a class="btn btn-ghost" href="${esc(cal)}" target="_blank" rel="noopener">🗓 Simpan ke Kalender</a>
        </div>
      </div>`;
    }).join('');
    show($('#events'));
  }

  // ---------- Gallery ----------
  if (C.gallery?.length) {
    $('#gallery [data-list]').innerHTML = C.gallery.map((src, i) => `
      <button type="button" data-full="${esc(src)}" aria-label="Perbesar foto ${i + 1}"
        class="reveal cursor-zoom-in overflow-hidden rounded-lg ${i % 3 === 0 ? 'col-span-2 aspect-[4/3]' : 'aspect-[3/4]'}">
        <img src="${esc(src)}" alt="Foto ${i + 1}" loading="lazy" class="size-full object-cover transition duration-500 hover:scale-105">
      </button>`).join('');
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
        <button type="button" class="btn btn-ghost" data-copy="${esc(String(g.number).replace(/\s+/g, ''))}">Salin</button>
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
      const t = copy.textContent;
      copy.textContent = 'Tersalin ✓';
      setTimeout(() => (copy.textContent = t), 2000);
    }
    const full = ev.target.closest('[data-full]');
    if (full) {
      $('#lightbox img').src = full.dataset.full;
      $('#lightbox').showModal();
    }
  });
  $('#lightbox').addEventListener('click', () => $('#lightbox').close());

  // ---------- RSVP & wishes (Google Sheet via Apps Script) ----------
  const LABEL = { hadir: '✓ Hadir', tidak: 'Tidak hadir', ragu: 'Masih ragu' };
  const wishHtml = (w) => `
    <div class="rounded-2xl border border-line bg-bg p-4">
      <strong class="block font-medium">${esc(w.name)}</strong>
      <small class="text-muted">${LABEL[w.attendance] ?? ''}${w.time ? ' · ' + esc(fmt(w.time, { day: 'numeric', month: 'short', year: 'numeric' })) : ''}</small>
      <p class="mt-1.5 whitespace-pre-line">${esc(w.message)}</p>
    </div>`;
  const alertBox = (msg, ok) => {
    const a = $('#rsvp-alert');
    a.textContent = msg;
    a.className = `rounded-xl border px-4 py-3 text-sm ${ok ? 'border-accent' : 'border-red-600 text-red-600'}`;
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
      alertBox('Terima kasih! Konfirmasi dan ucapan Anda sudah kami terima. 🤍', true);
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
