/* PATRA — konten dari server, form, dan pencatatan klik.
   Konten: cadangan (config.js) → cache perangkat → server. */
(function () {
  'use strict';
  const P = window.Patra;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const LOKAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const FALLBACK = P.CFG.FALLBACK;

  P.hydrateIcons();
  $('#tahun').textContent = new Date().getFullYear();
  P.warmUp();

  /* ---------- Konten ---------- */
  // Teks pembuka lama masih tersimpan di panel admin (dipakai situs lama). Selama isinya belum diganti, narasi baru di index.html yang tampil.
  const TEKS_LAMA = [FALLBACK.settings.HERO_JUDUL, FALLBACK.settings.HERO_SUBJUDUL];

  function applyContent(c) {
    const s = Object.assign({}, FALLBACK.settings, c.settings);
    $$('[data-order]').forEach(a => { a.href = s.LINK_LYNK; });
    const wa = P.waLink(s.NO_WA_ADMIN, s.PESAN_WA_DEFAULT);
    $$('[data-wa]').forEach(a => { a.href = wa; });
    $('#kontakWa').textContent = P.fmtWa(s.NO_WA_ADMIN);
    $('#kontakEmail').href = $('#kakiEmail').href = 'mailto:' + s.EMAIL_KONTAK;
    $('#kontakEmail').textContent = s.EMAIL_KONTAK;
    $('#kontakJam').textContent = s.JAM_LAYANAN;
    if (!TEKS_LAMA.includes(s.HERO_JUDUL)) $('#top-title').textContent = s.HERO_JUDUL;
    if (!TEKS_LAMA.includes(s.HERO_SUBJUDUL)) $('#heroSub').textContent = s.HERO_SUBJUDUL;
    $('#socIg').hidden = !s.INSTAGRAM; $('#socIg').href = s.INSTAGRAM;
    $('#socTt').hidden = !s.TIKTOK; $('#socTt').href = s.TIKTOK;
    document.title = s.SEO_TITLE;
    $('meta[name="description"]').content = s.SEO_DESC;
    renderFaq(c.faq && c.faq.length ? c.faq : FALLBACK.faq);
    renderTesti(c.testimoni || []);
  }

  const GEL = $('.btn .gel').outerHTML;
  function renderFaq(list) {
    $('#faqDaftar').innerHTML = list.map(f => '<details><summary>' + P.esc(f.q) + GEL + '</summary><p>' + P.esc(f.a) + '</p></details>').join('');
  }

  const BINTANG = $('.bintang5 svg').outerHTML;
  function renderTesti(list) {
    // Data contoh bernama "DEMO" tidak pernah tampil ke pengunjung. Pratinjau lokal: tambahkan ?testimoni di alamat.
    const pratinjau = LOKAL && /[?&]testimoni\b/.test(location.search);
    const asli = list.filter(t => pratinjau || String(t.nama).trim().toUpperCase() !== 'DEMO');
    $('#testimoni').hidden = !asli.length;
    $('#testiDaftar').innerHTML = asli.map(t =>
      '<li><span class="bintang5" role="img" aria-label="Rating ' + (t.rating || 5) + ' dari 5">' + BINTANG.repeat(t.rating || 5) + '</span><p>' + P.esc(t.isi) + '</p><footer>' +
      (t.foto ? '<img src="' + P.esc(t.foto) + '" alt="" loading="lazy" referrerpolicy="no-referrer">' : '<span>' + P.esc(String(t.nama)[0]) + '</span>') +
      '<span><b>' + P.esc(t.nama) + '</b>' + P.esc([t.bisnis, t.jenis].filter(Boolean).join(', ')) + '</span></footer></li>').join('');
  }

  const cached = P.Store.get('content', null);
  applyContent(cached && cached.data ? cached.data : FALLBACK);
  P.getContent().then(res => {
    if (!res || !res.success) return;
    const h = P.hashStr(JSON.stringify(res.data));
    P.Store.set('content', { t: Date.now(), h, data: res.data });
    if (!cached || cached.h !== h) applyContent(res.data);
  });

  /* ---------- Catat klik (tidak dari localhost, agar statistik asli tidak tercampur) ---------- */
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-order],[data-wa]');
    if (!a || LOKAL) return;
    let ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (err) {}
    P.beacon('trackClick', { jenis: a.hasAttribute('data-wa') ? 'wa' : 'pesan', posisi: a.dataset.pos, perangkat: P.isMobile() ? 'mobile' : 'desktop', ref });
  });

  /* ---------- Menu dan bar pesan di HP ---------- */
  const nav = $('#nav'), menu = $('#menu'), bukaMenu = $('#menuBuka');
  const setMenu = buka => { menu.hidden = !buka; bukaMenu.setAttribute('aria-expanded', String(buka)); document.documentElement.style.overflow = buka ? 'hidden' : ''; (buka ? $('#menuTutup') : bukaMenu).focus({ preventScroll: true }); };
  bukaMenu.addEventListener('click', () => setMenu(true));
  $('#menuTutup').addEventListener('click', () => setMenu(false));
  $$('a', menu).forEach(a => a.addEventListener('click', () => setMenu(false)));
  menu.addEventListener('keydown', e => {
    if (e.key === 'Escape') setMenu(false);
    if (e.key !== 'Tab') return;
    const f = $$('a,button', menu), ujung = e.shiftKey ? f[0] : f[f.length - 1];
    if (document.activeElement === ujung) { e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
  });

  // Bar muncul setelah pembuka lewat, hilang mulai bagian kontak (di sana sudah ada tombol sendiri)
  const bar = $('#barPesan'), kontak = $('#kontak'), cerita = $('#top');
  let antre = false;
  const cek = () => {
    antre = false;
    nav.classList.toggle('turun', scrollY > 8);
    nav.classList.toggle('kapsul', cerita.getBoundingClientRect().bottom < innerHeight - 8);   // adegan Upgrade selesai
    bar.classList.toggle('tampil', scrollY > innerHeight * .45 && kontak.getBoundingClientRect().top > innerHeight * .85);
  };
  addEventListener('scroll', () => { if (!antre) { antre = true; requestAnimationFrame(cek); } }, { passive: true });
  cek();

  /* ---------- Form ---------- */
  const form = $('#leadForm'), done = $('#leadSelesai'), tombol = $('#leadKirim');
  const mulai = Date.now();
  let cid = P.Store.get('cid', '');
  if (!cid) { cid = P.uuid(); P.Store.set('cid', cid); }

  const rules = {
    nama: v => v.trim().length >= 2 || 'Nama wajib diisi (min. 2 karakter).',
    bisnis: v => v.trim().length >= 2 || 'Nama bisnis wajib diisi.',
    jenis: v => !!v || 'Pilih jenis usaha.',
    wa: v => /^62\d{8,13}$/.test(P.normWa(v)) || 'Nomor WhatsApp tidak valid (contoh: 0812xxxxxxx).',
    email: v => !v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) || 'Format email tidak valid.'
  };
  function setError(name, msg) {
    const f = $('.isian[data-f="' + name + '"]', form); if (!f) return;
    const input = form.elements[name];
    $('.isian__galat', f)?.remove();
    f.classList.toggle('salah', !!msg);
    input.setAttribute('aria-invalid', String(!!msg));
    if (!msg) { input.removeAttribute('aria-describedby'); return; }
    const err = document.createElement('span');
    err.className = 'isian__galat'; err.id = input.id + '-err'; err.textContent = msg;
    f.append(err); input.setAttribute('aria-describedby', err.id);
  }
  function validate(name) { const r = rules[name](form.elements[name].value); setError(name, r === true ? '' : r); return r === true; }
  Object.keys(rules).forEach(n => {
    const el = form.elements[n];
    el.addEventListener('blur', () => { if (el.value || el.closest('.salah')) validate(n); });
    el.addEventListener('input', () => { if (el.closest('.salah')) validate(n); });
  });

  let reqId = null;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const salah = Object.keys(rules).filter(n => !validate(n));
    if (salah.length) { form.elements[salah[0]].focus(); return; }
    const sent = P.Store.get('sent', []).filter(t => Date.now() - t < 3600e3);
    if (sent.length >= 3) { P.toast('Batas pengiriman tercapai', 'Silakan coba lagi nanti atau hubungi kami via WhatsApp.', 'error'); return; }

    const v = n => form.elements[n].value.trim();
    const data = { nama: v('nama'), bisnis: v('bisnis'), jenis: v('jenis'), wa: v('wa'), email: v('email'), pesan: v('pesan'), website: form.elements.website.value, elapsed: Date.now() - mulai, cid, sumber: 'Form Website' };
    reqId = reqId || P.uuid();                              // sama bila diulang → tidak tercatat dua kali
    tombol.disabled = true; tombol.textContent = 'Mengirim…';
    const res = await P.api('submitLead', data, { reqId });
    tombol.disabled = false; tombol.textContent = 'Kirim pesan';

    if (res.success) {
      reqId = null;
      sent.push(Date.now()); P.Store.set('sent', sent);
      form.reset(); form.hidden = true; done.hidden = false; done.focus();
    } else if (res.data && res.data.errors) {
      Object.keys(res.data.errors).forEach(k => setError(k, res.data.errors[k]));
      form.elements[Object.keys(res.data.errors)[0]]?.focus();
    } else {
      P.toast('Pesan belum terkirim', (res.message || 'Terjadi kesalahan.') + ' Anda juga bisa menghubungi kami via WhatsApp.', 'error');
    }
  });
  $('#leadLagi').addEventListener('click', () => { done.hidden = true; form.hidden = false; form.elements.nama.focus(); });
})();
