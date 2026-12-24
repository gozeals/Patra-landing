/* PATRA — adegan. Satu ide: setiap tap punya akibat.
   Meja bergelombang, huruf keluar dari balik meja, ulasan mengangkat kartu, dan kartu yang sama jatuh dari bagian ke bagian. */
(function () {
  'use strict';
  const { jepit, ruas, campur, halus, lewat, pantul, acak, kunci, Meja, pecah } = window.Gerak;
  const $ = id => document.getElementById(id);
  const gerak = document.documentElement.classList.contains('gerak');
  // Letak dan tinggi tiap bagian dibaca sekali, lalu dipakai ulang tiap bingkai. Dibaca lagi hanya saat ukuran halaman berubah.
  const letak = new Map();
  const ingat = el => { let k = letak.get(el); if (!k) letak.set(el, k = { y: el.getBoundingClientRect().top + scrollY, t: el.offsetHeight }); return k; };
  const atas = el => ingat(el).y, tinggi = el => ingat(el).t, tengah = el => atas(el) + tinggi(el) / 2;
  const tulis = (el, x) => { if (el.textContent !== x) el.textContent = x; };
  const putar3 = p => `rotateX(${p.rx.toFixed(2)}deg) rotateY(${p.ry.toFixed(2)}deg) rotateZ(${p.rz.toFixed(2)}deg)`;
  const bukit = (p, a, b) => Math.sin(Math.PI * ruas(p, a, b));                       // naik lalu turun di antara a dan b
  const tunggu = ms => new Promise(r => setTimeout(r, ms));

  /* =============== 1. MEJA KASIR =============== */
  const cerita = $('top'), panggung = $('panggung'), produk = $('produk'), kartuHero = produk.querySelector('.kartu'), badan = produk.querySelector('.kartu__badan'), alas = [$('alasBelakang'), $('alasDepan')], bayang = alas[0].querySelector('.produk__bayang');
  const ponsel = $('ponsel'), riak = [...$('riak').children], buka = $('buka'), langkah = [...$('langkah').children], judul = $('top-title');
  const papan = [...$('papan').children], slot = [...$('bintang').children], hujan = [...$('hujan').children], ketikan = $('ketikan'), catatan = [...$('dindingUlasan').children];
  const meja = Meja($('mejaHero'));
  const TULISAN = 'Pelayanannya ramah dan cepat. Pasti balik lagi.', KOSONG = ketikan.textContent;
  const BATAS = [[.12, .33], [.37, .6], [.64, 9]], TAP = .222, LAMA = .085;         // kapan tiap langkah masuk dan pergi; kapan ponsel menyentuh kartu
  const poseHero = { rx: 4, ry: -14, rz: 0 };
  // Tinggi layar yang tetap (svh). innerHeight berubah tiap kali bilah alamat di HP muncul atau hilang, dan itu membuat benda meloncat.
  const penggaris = document.createElement('i');
  penggaris.style.cssText = 'position:absolute;left:0;top:0;height:100svh;visibility:hidden;pointer-events:none'; document.body.append(penggaris);
  const tinggiLayar = () => penggaris.offsetHeight || innerHeight;
  let W = 0, H = 0, VH = tinggiLayar(), L = {}, hurufJudul = [], hurufLangkah = [], letakBintang = 0;

  function siapkanHuruf() { hurufJudul = pecah(judul); hurufLangkah = langkah.map(li => pecah(li.querySelector('h2'))); }
  function ukur() {
    letak.clear(); panggung.classList.remove('jauh'); VH = tinggiLayar(); W = panggung.clientWidth; H = panggung.clientHeight;
    // datar: HP mendatar. hp: HP dan tablet tegak, tulisan di atas dan benda di bawahnya.
    const datar = W < 1000 && VH < 480 && W > VH, hp = W < 900 && !datar;
    const garis = hp ? Math.min(H * .86, Math.max(H - 100, H * .82)) : H * (datar ? .88 : .775), cx = W * (hp ? .33 : .645);
    // Di HP semua benda mengisi ruang yang tersisa di bawah tulisan, jadi tombol dan keterangan tidak pernah tertutup
    const ujung = [$('aksiHero').offsetTop + $('aksiHero').offsetHeight + buka.offsetTop, ...langkah.map(li => { const k = li.querySelector('p'); return li.offsetTop + k.offsetTop + k.offsetHeight; })];
    const S = hp ? Math.max(92, Math.min(W * .46, H * .235, (garis - ujung[0] - 14) / 1.17)) : Math.min(W * .235, H * .4), Tp = S * (hp ? 1.62 : 1.5);
    const bata = hp || datar ? jepit(H * .075, 46, 70) : jepit(H * .075, 56, 70), ruang = garis - ujung[3] - 30;       // ruang tumpukan ulasan
    const jumlah = datar ? 2 : !hp ? 4 : ruang - 3 * bata > S * .5 ? 3 : 2, sAkhir = hp ? jepit((ruang - jumlah * bata) / (S * 1.15), .4, .8) : .62;
    const atasHp = Math.max(H * .36, ujung[2] + 16), tinggiHp = Math.max(190, Math.min(H * .56, Math.min(H, VH) - 78 - atasHp));   // HP saat mendekat, di atas bar pesan
    L = { hp: W < 900, tegak: hp, datar, S, garis, cx, Tp, bata, ujung, sAkhir, jumlah, yDekat: hp ? atasHp + tinggiHp / 2 : H * (datar ? .56 : .52),
      besar: hp ? Math.min(tinggiHp, W * 1.3) / Tp : Math.min(H * .8 / Tp, W * .3 / (Tp * .476)), xAkhir: W * (hp ? .43 : .6), K: benda.offsetWidth };
    for (const [k, v] of [['--S', S], ['--meja', garis], ['--cx', cx], ['--bata', bata], ['--contoh', ujung[3] + 6], ['--relung', Math.min(S * 1.4, garis - ujung[0] - 6)]]) panggung.style.setProperty(k, v + 'px');
    meja.ukur();
    const simpan = (el, induk) => ({ el, x: induk.offsetLeft + el.offsetLeft + el.offsetWidth / 2, y: induk.offsetTop + el.offsetTop, t: el.offsetHeight });
    hurufJudul = hurufJudul.map(h => simpan(h.el || h, buka));
    hurufLangkah = hurufLangkah.map((g, i) => g.map(h => simpan(h.el || h, langkah[i])));
    // Tinggi keterangan disamakan, jadi daftar dan kartunya tidak goyang saat berganti langkah
    $('uraiDaftar').style.setProperty('--t', Math.max(...daftar.map(li => li.querySelector('.ket p').offsetHeight)) + 'px');
    letakBintang = $('bintang').offsetTop + 14; L.lebarCatatan = catatan[0].offsetWidth;
  }

  const kursor = { x: 0, y: 0, tx: 0, ty: 0 };
  let masuk = gerak ? 0 : 1, pLalu = 0, mLalu = 0;

  function gambarCerita(p, now) {
    const { tegak: hp, S, garis, cx, Tp, bata, besar, jumlah, xAkhir, sAkhir, ujung, yDekat } = L;
    const lewati = t => p >= t && pLalu < t || p < t && pLalu >= t;                    // titik kejadian terlewati, maju atau mundur
    const mulaiUlasan = i => .7 + i * (hp ? .075 : .058);

    /* --- Pembuka: layar hijau itu ternyata kartunya --- */
    const awal = 1 - ruas(masuk, .2, .56), susut = lewat(1 - awal), penuh = Math.max(W * 1.35, H * 1.25) / S;
    if (masuk >= .56 && mLalu < .56) meja.ombak(cx, 30, now);
    document.documentElement.classList.toggle('pembuka', masuk < .5);

    /* --- Kartu: bersandar di meja, lalu terangkat tumpukan ulasan --- */
    const k = kunci(p, [[0, { x: cx, s: 1 }], [.1, { x: cx, s: 1 }], [.2, { x: hp ? W * .4 : cx, s: 1.1 }], [.32, { x: hp ? W * .4 : cx, s: 1.1 }],
      [.43, { x: hp ? W * .2 : W * .53, s: hp ? .8 : .9 }], [.6, { x: hp ? W * .2 : W * .53, s: hp ? .8 : .9 }], [.69, { x: xAkhir, s: sAkhir }], [1, { x: xAkhir, s: sAkhir }]]);
    let tingkat = 0;
    for (let i = 0; i < jumlah; i++) tingkat += lewat(ruas(p, mulaiUlasan(i) + LAMA - .034, mulaiUlasan(i) + LAMA + .012));
    const naik = tingkat * bata, dasar = garis - naik + meja.di(k.x, now);
    const X = awal ? campur(k.x, W / 2, 1 - susut) : k.x, sk = awal ? campur(k.s, penuh, 1 - susut) : k.s;
    const Y = awal ? campur(dasar, H / 2 + S * penuh * .6, 1 - susut) - Math.sin(Math.PI * awal) * H * .1 : dasar;
    const goyang = Math.sin(p * 150) * tingkat * .55 * (1 - ruas(p, .97, 1));
    produk.style.transform = `translate3d(${X}px,${Y}px,0) rotate(${goyang}deg) scale(${sk})`;
    const sentuhan = bukit(p, TAP - .02, TAP + .025);
    poseHero.rx = campur(4 - kursor.y * 5, 0, awal) - bukit(masuk, .1, .2) * 5 + sentuhan * 6;
    poseHero.ry = campur(-14 + kursor.x * 14, 0, awal) - 360 * halus(awal) + sentuhan * 7;
    poseHero.rz = Math.sin(awal * Math.PI) * 24;
    badan.style.transform = putar3(poseHero);
    // Dudukan tumbuh dari meja tepat sebelum kartu jatuh ke dalamnya, lalu selalu mengikuti kartu
    alas.forEach((el, i) => {
      const t = lewat(ruas(masuk, .4 + i * .08, .6 + i * .04));
      el.style.visibility = t > 0 ? '' : 'hidden';
      el.style.transform = `translate3d(${k.x}px,${dasar}px,0) rotate(${goyang}deg) scale(${k.s * t})`;
      if (!awal) { el.style.setProperty('--rx', poseHero.rx.toFixed(2) + 'deg'); el.style.setProperty('--ry', poseHero.ry.toFixed(2) + 'deg'); }
    });
    bayang.style.opacity = 1 - jepit(naik / bata, 0, .55);

    /* --- Huruf judul: muncul dari balik meja, lalu jatuh kembali --- */
    const jatuh = h => garis - h.y + h.t * .3;
    hurufJudul.forEach((h, i) => {
      const n = lewat(ruas(masuk, .55 + i * .007, .74 + i * .007)), g = Math.pow(ruas(p, .035 + acak(i) * .035, .085 + acak(i) * .035), 2);
      h.el.style.transform = `translate3d(0,${(jatuh(h) * (1 - n + g) - meja.di(h.x, now) * .5).toFixed(1)}px,0) rotate(${((acak(i + 9) - .5) * 90 * g + (1 - n) * (acak(i + 3) - .5) * 60).toFixed(1)}deg)`;
    });
    const muncul = ruas(masuk, .68, .82), pergi = ruas(p, .02, .07);
    for (const el of buka.children) if (el !== judul) { el.style.opacity = muncul * (1 - pergi); el.style.transform = `translate3d(0,${(1 - muncul) * 16 - pergi * 24}px,0)`; }
    buka.style.visibility = p > .13 ? 'hidden' : '';

    if (lewati(TAP)) meja.ombak(k.x + S * .37, 24, now);
    hurufLangkah.forEach((g, n) => {
      const [a, b] = BATAS[n], li = langkah[n], ada = p > a - .005 && p < b + .075;
      li.style.visibility = ada ? 'visible' : 'hidden';
      papan[n].classList.toggle('nyala', p > a + .03 && p < b + .02);
      if (!ada) return;
      const ket = li.querySelector('p'), t = ruas(p, a + .03, a + .06) * (1 - ruas(p, b - .01, b + .02));
      ket.style.opacity = t; ket.style.transform = `translate3d(0,${(1 - t) * 14}px,0)`;
      g.forEach((h, i) => {
        const m = lewat(ruas(p, a + i * .005, a + .05 + i * .005)), x = Math.pow(ruas(p, b + acak(i + n) * .02, b + .045 + acak(i + n) * .02), 2);
        const gepeng = n === 0 ? bukit(p, TAP - .004, TAP + .03 + i * .004) : 0;                      // "Tap" ikut tertekan
        const tangga = n === 2 ? ruas(p, .74, .96) * i * H * (hp ? .004 : .014) : 0;                  // "Upgrade" menaiki tangga
        h.el.style.transform = `translate3d(0,${(jatuh(h) * (1 - m + x) - tangga + gepeng * h.t * .12).toFixed(1)}px,0) rotate(${((acak(i + 20 * n) - .5) * 80 * x).toFixed(1)}deg) scale(${1 + gepeng * .1},${1 - gepeng * .32})`;
      });
    });

    /* --- Ponsel --- */
    const nx = k.x + S * .37 * k.s, ny = garis - S * .94 * k.s, tx = nx + S * (hp ? .3 : .34), ty = hp ? Math.max(ny + S * .33, ujung[1] + 14 + Tp * .55) : ny + S * .33;
    const diam = { x: W * (hp ? .79 : .88), y: hp ? Math.max(garis - Tp * .52, ujung[0] + 12 + Tp * .54) : garis - Tp * .52, r: 10, s: 1 }, tempel = { x: tx, y: ty, r: -12, s: 1 };
    const dekat = { x: W * (hp ? .56 : .77), y: yDekat, r: hp ? 0 : 3, s: besar }, tepi = { x: W * (hp ? .98 : .89), y: hp ? Math.max(garis - Tp * .5, ujung[3] + 12 + Tp * .46) : garis - Tp * .5, r: 6, s: hp ? .86 : .94 };
    const f = kunci(p, [[0, diam], [.1, diam], [.19, { x: tx + S * .5, y: ty - S * .2, r: 16, s: 1 }], [TAP, tempel], [.32, tempel], [.42, dekat], [.6, dekat], [.68, tepi], [1, tepi]]);
    let hentak = 0;
    for (let i = 0; i < 5; i++) hentak += bukit(p, .463 + i * .018, .481 + i * .018) * 9;              // tiap bintang mendarat
    for (let i = 0; i < jumlah; i++) hentak += bukit(p, mulaiUlasan(i) - .012, mulaiUlasan(i) + .02) * 34;   // tiap ulasan melompat keluar
    const datang = lewat(ruas(masuk, .66, 1));
    ponsel.style.transform = `translate3d(${f.x + (1 - datang) * W * .34 - 200}px,${f.y + hentak + meja.di(f.x, now) * .25 - 420}px,0) rotate(${f.r + (1 - datang) * 40}deg) scale(${Tp / 840 * f.s})`;

    /* --- Riak NFC: di pembuka sebesar layar, di meja sebesar kartu --- */
    riak.forEach((el, i) => {
      const pertama = masuk < .5, q = pertama ? ruas(masuk, .1 + i * .045, .34 + i * .045) : ruas(p, TAP + i * .022, TAP + .08 + i * .022);
      const R = pertama ? Math.max(W, H) * (.05 + .75 * q) : S * (.1 + .62 * q);
      el.style.opacity = q > 0 && q < 1 ? (1 - q) * .9 : 0;
      el.style.borderColor = pertama ? '#b4f2c4' : '';
      el.style.transform = `translate3d(${(pertama ? W / 2 : nx) - R}px,${(pertama ? H / 2 : ny) - R}px,0) scale(${R / 50})`;
    });

    /* --- Layar ponsel: pemberitahuan, bintang berjatuhan, mengetik, posting --- */
    $('pemberitahuan').style.transform = `translate3d(0,${(1 - lewat(ruas(p, TAP + .012, TAP + .045))) * 120}px,0)`; $('pemberitahuan').style.opacity = ruas(p, TAP + .01, TAP + .02);
    $('tulis').style.transform = `translate3d(0,${(1 - halus(ruas(p, .325, .385))) * 101}%,0)`;
    hujan.forEach((el, i) => {
      const q = ruas(p, .415 + i * .018, .475 + i * .018), x = 42 + i * 64.5;
      slot[i].classList.toggle('penuh', q >= 1);
      el.style.visibility = q > 0 && q < 1 ? 'visible' : 'hidden';
      el.style.transform = `translate3d(${campur(x + (acak(i) - .5) * 500, x, halus(q))}px,${campur(-900, letakBintang, pantul(q))}px,0) rotate(${(1 - q) * (i % 2 ? 540 : -540)}deg) scale(${campur(2.2, 1, q)})`;
    });
    const n = Math.round(ruas(p, .52, .585) * TULISAN.length);
    tulis(ketikan, n ? TULISAN.slice(0, n) : KOSONG); ketikan.classList.toggle('diisi', n > 0);
    $('posting').classList.toggle('tekan', p > .592 && p < .604);
    $('terkirim').classList.toggle('tampil', p > .606);

    /* --- Ulasan meloncat dari ponsel seperti roti panggang, menyelip di bawah kartu, dan mengangkatnya --- */
    catatan.forEach((el, i) => {
      const a = mulaiUlasan(i), q = i < jumlah ? ruas(p, a, a + LAMA) : 0;
      el.style.visibility = q > 0 ? 'visible' : 'hidden';
      if (!q) return;
      if (lewati(a + LAMA)) meja.ombak(xAkhir, 9, now);
      const mulaiY = hp ? tepi.y - Tp * .3 : garis - Tp * .95 * tepi.s, lompat = hp ? jepit((mulaiY + garis) / 2 - ujung[3] - bata * 1.6, 0, H * .16) : H * (L.datar ? .1 : .24);
      const x = campur(tepi.x, xAkhir + [0, 7, -6, 4][i], halus(q)), y = campur(mulaiY, garis - (i + .5) * bata, q) - Math.sin(Math.PI * q) * lompat + meja.di(xAkhir, now) * q;
      el.style.transform = `translate3d(${x - L.lebarCatatan / 2}px,${y - bata / 2}px,0) rotate(${campur((i % 2 ? 1 : -1) * (hp ? 26 : 380), [-.8, 1, -1.2, .6][i], lewat(q))}deg) scale(${campur(.35, 1, ruas(q, 0, .5))})`;
    });
    $('keterangan').style.opacity = ruas(p, .8, .86);
    papan.forEach(el => { el.style.transform = `translate3d(0,${meja.di(el.offsetLeft + 40, now).toFixed(1)}px,0)`; });
    pLalu = p; mLalu = masuk;
    return meja.gambar(now);
  }

  // Layar kunci memakai jam dan tanggal pengunjung sendiri
  const waktu = () => {
    const d = new Date(), jam = String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0');
    panggung.querySelectorAll('[data-jam]').forEach(el => { el.textContent = jam; });
    $('tanggalKunci').textContent = d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' });
  };
  waktu(); setInterval(waktu, 15000);

  /* =============== 2. KARTU TERURAI =============== */
  const urai = $('keunggulan'), ruangUrai = urai.querySelector('.urai__ruang'), benda = $('uraiBenda'), daftar = [...$('uraiDaftar').children], pin = [...benda.querySelectorAll('.pin')];
  const keping = $('keping'), poseUrai = { rx: 0, ry: 0, rz: 0 }, utusan = $('utusan');
  const BATAS_URAI = [.02, .28, .5, .7, .97], TUJU_URAI = [.25, .44, .6, .95], miring = { x: 0, y: 0, tx: 0, ty: 0 };      // kapan tiap langkah mulai; ke mana guliran saat judulnya diklik
  const lapisDasar = benda.querySelector('.lapis--dasar'), lapisMuka = benda.querySelector('.lapis--muka'), bantu = [...benda.querySelectorAll('.bantu')], bayangUrai = [...benda.querySelectorAll('.lapis__bayang')], tetes = [...benda.querySelectorAll('.tetes')];
  const rel = daftar.slice(0, -1).map(li => { const i = document.createElement('i'); i.className = 'rel'; li.append(i); return i; });     // garis antar nomor yang terisi mengikuti guliran
  let aktifLalu = -1;
  // Keterangan dipecah per kata supaya muncul berurutan
  if (gerak) daftar.forEach(li => { const k = li.querySelector('p'); k.innerHTML = k.textContent.trim().split(/\s+/).map((t, i) => `<span style="--i:${i}">${t}</span>`).join(' '); });
  const KISI = 9, U = 100 / KISI, LEBAR = 21.6 / KISI;
  const potong = Array.from({ length: KISI * KISI }, (_, n) => {
    const i = document.createElement('i'), kx = n % KISI, ky = Math.floor(n / KISI), geser = (awal, k) => (awal + k * LEBAR) / (100 - LEBAR) * 100;
    i.style.cssText = `left:${kx * U}%;top:${ky * U}%;width:${U + .3}%;height:${U + .3}%;background-size:${100 / LEBAR * 100}% auto;background-position:${geser(71.3, kx)}% ${geser(71.9, ky)}%`;
    keping.append(i);
    return { i, tunda: Math.hypot(kx - KISI + 1, ky - KISI + 1) / 14, tinggi: .25 + acak(n) * .75, putar: (acak(n + 50) - .5) * 200 };
  });
  /** Titik terbang dari nomor di daftar ke nomor yang sama di kartu, lalu nomor di kartu memantul. */
  function utus(n) {
    const titik = el => { const r = el.getBoundingClientRect(), q = utusan.parentElement.getBoundingClientRect(); return [r.left + r.width / 2 - q.left, r.top + r.height / 2 - q.top]; };
    const [ax, ay] = titik(daftar[n].querySelector('.nomor')), sasaran = pin.find(el => +el.dataset.pin === n), [bx, by] = titik(sasaran), naik = Math.min(120, Math.abs(bx - ax) * .16 + 30);
    utusan.getAnimations().forEach(x => x.cancel());
    utusan.animate(Array.from({ length: 13 }, (_, i) => { const t = i / 12, e = halus(t); return { transform: `translate(${campur(ax, bx, e)}px,${campur(ay, by, e) - Math.sin(Math.PI * t) * naik}px) scale(${campur(.7, 1.3, Math.sin(Math.PI * t))})`, opacity: t === 0 || t === 1 ? 0 : 1 }; }), { duration: 560, easing: 'linear' });
    sasaran.animate([{ scale: 1 }, { scale: 1.55, offset: .4 }, { scale: 1 }], { duration: 460, delay: 470, easing: 'cubic-bezier(.3,.7,.3,1)' });
  }
  function gambarUrai(p) {
    const rebah = halus(ruas(p, .03, .2)) * (1 - halus(ruas(p, .84, .96)));
    // Di laptop, kartu terus berputar pelan mengikuti guliran dan kursor. Di HP diam di tiap langkah supaya tetap ringan.
    poseUrai.rx = (57 - miring.y * 5) * rebah; poseUrai.rz = (-40 - (L.hp ? 0 : 14 * (halus(ruas(p, .2, .72)) - .5)) + miring.x * 9) * rebah;
    // Lapis bawah lepas lebih dulu, lalu kartu terangkat. Menutupnya juga berurutan. Saat chip dibahas, kartu naik lagi supaya antenanya terlihat.
    const bawah = lewat(ruas(p, .09, .2)) * (1 - lewat(ruas(p, .71, .77))), atasnya = lewat(ruas(p, .13, .26)) * (1 - lewat(ruas(p, .74, .81))), intip = halus(ruas(p, .47, .54)) * (1 - halus(ruas(p, .68, .74)));
    // Transform dipasang langsung ke tiap lapis, bukan lewat variabel CSS: variabel di induk memaksa browser menghitung ulang semua isinya
    const Ku = L.K, buka3 = jepit((bawah + atasnya) / 2, 0, 1), zd = -.46 * Math.max(0, bawah) * Ku, zm = (.46 * Math.max(0, atasnya) + (L.hp ? .08 : .16) * intip) * Ku;
    const rx = poseUrai.rx.toFixed(2), rz = poseUrai.rz.toFixed(2), hadap = `rotateZ(${-rz}deg) rotateX(${-rx}deg)`;
    benda.style.transform = `translateY(${(buka3 * .06 * Ku).toFixed(2)}px) rotateX(${rx}deg) rotateZ(${rz}deg)`;
    lapisDasar.style.transform = `translateZ(${zd.toFixed(2)}px)`; lapisMuka.style.transform = `translateZ(${(zm + 2).toFixed(2)}px)`;
    for (const el of bantu) { el.style.transform = `translateZ(${zd.toFixed(2)}px) rotateZ(40deg) rotateX(90deg) scaleY(${((zm - zd) / Ku).toFixed(4)})`; el.style.opacity = buka3.toFixed(3); }
    for (const el of bayangUrai) el.style.opacity = (buka3 * .34).toFixed(3);
    for (const el of pin) { el.style.transform = `translateZ(${Math.max(Ku * .06, 18).toFixed(1)}px) ${hadap}`; el.style.opacity = buka3.toFixed(3); }
    const aktif = p < .28 ? 0 : p < .5 ? 1 : p < .7 ? 2 : 3;
    rel.forEach((el, i) => { el.style.transform = `scaleY(${i < aktif ? 1 : i > aktif ? 0 : ruas(p, BATAS_URAI[i], BATAS_URAI[i + 1]).toFixed(3)})`; });
    if (aktif === 2) for (const el of tetes) { el.style.setProperty('--dari', zm.toFixed(1) + 'px'); el.style.setProperty('--hadap', hadap); }
    if (aktif !== aktifLalu) {
      daftar.forEach((el, i) => { el.classList.toggle('aktif', i === aktif); el.classList.toggle('lewat', i < aktif); });
      pin.forEach(el => el.classList.toggle('aktif', +el.dataset.pin === aktif));
      benda.dataset.aktif = aktif;
      if (gerak && aktifLalu >= 0 && p > .1) utus(aktif);
      aktifLalu = aktif;
    }
    // Kode QR lepas dari kartu, beterbangan, lalu menyusun diri lagi
    const K = L.K, terbang = p > .28 && p < .54;
    keping.style.display = p > .2 && p < .6 ? '' : 'none'; keping.style.opacity = terbang ? 1 : 0;   // 81 keping hanya dimuat menjelang dipakai
    if (terbang) for (const o of potong) {
      const z = halus(bukit(p, .29 + o.tunda * .06, .46 + o.tunda * .06)) * o.tinggi;
      o.i.style.transform = `translate3d(${z * o.putar * .12}px,${-z * o.putar * .1}px,${z * K * .62}px) rotateX(${z * o.putar}deg) rotateZ(${z * o.putar * .6}deg)`;
    }
  }

  /* =============== 3. SATU KARTU, BERPINDAH DARI BAGIAN KE BAGIAN =============== */
  const pelancong = $('pelancong'), badanP = pelancong.querySelector('.kartu__badan'), bagDomino = $('masalah');
  const tempat = $('tempat'), bagTempat = $('usaha'), kartuTempat = tempat.querySelector('.kartu'), badanTempat = tempat.querySelector('.kartu__badan');
  const peraga = $('peraga'), kartuPeraga = peraga.querySelector('.kartu'), badanPeraga = peraga.querySelector('.kartu__badan'), posePeraga = { rx: 4, ry: -24, rz: 0 };
  const TEGAK = { rx: 4, ry: -14, rz: 0 };
  const domino = gerak && window.Domino(bagDomino, kartuPeraga);                           // tanpa animasi: bagian ini tampil sebagai dua daftar biasa
  const kotak = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, s: r.width }; };
  // Tiap dok: tempat kartu berlabuh. "keluar" dan "masuk" adalah posisi scroll saat kartu pergi dan tiba.
  const dok = !gerak ? [] : [
    { lokal: produk, di: () => ({ ...kotak(kartuHero), ...poseHero }), masuk: () => -1e9, keluar: () => atas(cerita) + tinggi(cerita) - VH },
    { lokal: domino.wadah, di: () => ({ ...kotak(domino.wadah), ...domino.pose }), masuk: () => atas(bagDomino) - VH * .02, keluar: () => atas(bagDomino) + tinggi(bagDomino) - VH },
    { lokal: benda, di: () => ({ ...kotak(ruangUrai), s: L.K, ...poseUrai }), masuk: () => atas(urai) - 2, keluar: () => atas(urai) + tinggi(urai) - VH },
    { lokal: tempat.querySelector('.produk'), di: () => ({ ...kotak(kartuTempat), ...TEGAK }), masuk: () => atas(bagTempat) - VH * .1, keluar: () => atas(bagTempat) + Math.max(40, tinggi(bagTempat) - VH) },
    { lokal: peraga.querySelector('.produk'), di: () => ({ ...kotak(kartuPeraga), ...posePeraga }), masuk: () => tengah(peraga) - VH * .58, keluar: () => 1e9 }
  ];
  const SALTO = [{ rx: -360, ry: 0, rz: 180 }, { rx: 0, ry: 360, rz: 0 }, { rx: 360, ry: 0, rz: -60 }, { rx: -360, ry: 360, rz: 0 }];
  let dokLalu = 0;
  function gambarPelancong(ss) {
    let i = 0;
    while (i < dok.length - 1 && ss >= dok[i + 1].masuk()) i++;
    const jalan = i < dok.length - 1 && ss > dok[i].keluar();
    dok.forEach((d, n) => { d.lokal.style.visibility = n === i && !jalan ? '' : 'hidden'; });
    pelancong.style.visibility = jalan ? 'visible' : 'hidden';
    if (jalan) {
      const t = ruas(ss, dok[i].keluar(), dok[i + 1].masuk()), a = dok[i].di(), b = dok[i + 1].di(), e = halus(t), u = SALTO[i], lengkung = Math.sin(Math.PI * t);
      // rx dan ry berputar penuh lalu berakhir tepat di pose tujuan; rz hanya mengayun
      const pose = { rx: campur(a.rx, b.rx, e) + u.rx * e, ry: campur(a.ry, b.ry, e) + u.ry * e, rz: campur(a.rz, b.rz, e) + u.rz * lengkung * .5 };
      const x = campur(a.x, b.x, e) + lengkung * W * (i % 2 ? -.06 : .06), y = campur(a.y, b.y, t * t * (2 - t)) - lengkung * VH * .1, s = campur(a.s, b.s, e) * (1 + lengkung * .16);
      pelancong.style.transform = `translate3d(${x - 200}px,${y - 200}px,0) scale(${s / 400})`;
      badanP.style.transform = putar3(pose);
    }
    const kini = jalan ? i + .5 : i;
    if (!jalan && dokLalu !== kini) mendarat(i);
    dokLalu = kini;
  }
  /** Yang terjadi saat kartu mendarat di sebuah bagian. */
  function mendarat(i) {
    const hentak = (el, dari) => el.animate([{ transform: dari }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.34,1.8,.5,1)', composite: 'add' });
    if (i === 1) hentak(domino.kartu, 'scale(1.14)');
    if (i === 3) { hentak(kartuTempat, 'scale(1.08)'); cincin(); }
    if (i === 4) hentak(kartuPeraga, 'scale(.92)');
  }

  /* =============== 4. SATU PUTARAN UNTUK SEMUA =============== */
  let ss = 0, jalan = false, lalu = 0, pUrai = null;
  const maju = (el, y) => jepit((y - atas(el)) / Math.max(1, tinggi(el) - VH), 0, 1);
  function putar(now) {
    const dt = Math.min(.05, (now - lalu) / 1000) || .016, ikut = 1 - Math.exp(-dt * 10), y = scrollY; lalu = now;
    ss += (y - ss) * ikut; if (Math.abs(y - ss) < .4) ss = y;
    kursor.x += (kursor.tx - kursor.x) * ikut; kursor.y += (kursor.ty - kursor.y) * ikut;
    if (masuk < 1) masuk = Math.min(1, masuk + dt / (ss > 20 ? .7 : 2.3));               // pengunjung sudah menggulir? percepat
    // Adegan yang sudah lewat dan sudah selesai tidak digambar ulang, supaya HP yang lambat tetap lancar
    let hidup = false;
    if (ss < atas(cerita) + tinggi(cerita) || pLalu < 1 || mLalu < 1) hidup = gambarCerita(maju(cerita, ss), now);
    hidup = domino.gambar((ss - atas(bagDomino)) / VH, dt) || hidup;
    panggung.classList.toggle('jauh', ss > atas(cerita) + tinggi(cerita) + VH * .5 && pLalu === 1 && mLalu === 1);   // lapisan gambarnya dilepas (lihat .jauh di landing.css)
    miring.x += (miring.tx - miring.x) * ikut * .6; miring.y += (miring.ty - miring.y) * ikut * .6;
    const bergoyang = Math.abs(miring.tx - miring.x) + Math.abs(miring.ty - miring.y) > .002, u = maju(urai, ss);
    if (u !== pUrai || bergoyang) gambarUrai(pUrai = u);
    hidup = bergoyang || hidup;
    gambarPelancong(ss);
    for (const langkahi of [lempar, jatuhKaki]) hidup = langkahi(dt, now) || hidup;
    if (hidup || ss !== y || masuk < 1 || Math.abs(kursor.tx - kursor.x) + Math.abs(kursor.ty - kursor.y) > .002) requestAnimationFrame(putar); else jalan = false;
  }
  const bangun = () => { if (!jalan) { jalan = true; lalu = performance.now(); requestAnimationFrame(putar); } };

  /* =============== 5. DOMINO (domino.js): klik tombol, kartu, atau HP untuk merobohkannya lagi =============== */
  if (gerak) for (const el of domino.tombol) el.addEventListener('click', () => { if (domino.putarUlang()) bangun(); });

  /* =============== 6. JENIS USAHA: KARTU DILEMPAR KE TEMPAT BERIKUTNYA =============== */
  const tab = [...$('tab').children], fotoLama = $('fotoLama'), fotoBaru = $('fotoBaru'), cc = $('cincin');
  let giliran = 0;
  function cincin() {
    const k = kotak(kartuTempat), m = cc.parentElement.getBoundingClientRect();
    cc.style.left = k.x - m.left + 'px'; cc.style.top = k.y + k.s * .58 - m.top + 'px';
    cc.animate([{ transform: 'scale(1.6,.7)', opacity: .8 }, { transform: 'scale(9,3.6)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.2,.7,.3,1)' });
  }
  async function pilih(b) {
    if (b.getAttribute('aria-selected') === 'true') return;
    tab.forEach(t => { t.setAttribute('aria-selected', String(t === b)); t.tabIndex = t === b ? 0 : -1; });
    tempat.setAttribute('aria-labelledby', b.id);
    $('tab').scrollTo({ left: b.offsetLeft - ($('tab').clientWidth - b.offsetWidth) / 2, behavior: gerak ? 'smooth' : 'auto' });   // di HP: pilihan digeser ke tengah
    const n = ++giliran, sumber = 'assets/img/foto/' + b.dataset.foto + '.webp', im = new Image();
    im.src = sumber;
    const siap = im.decode().catch(() => {});
    if (gerak) {
      const R = (x, z, y, s) => `translateY(${y}%) scale(${s}) rotateX(${TEGAK.rx + x}deg) rotateY(${TEGAK.ry}deg) rotateZ(${z}deg)`;
      badanTempat.animate([
        { transform: R(0, 0, 0, 1), easing: 'cubic-bezier(.2,.8,.4,1)' }, { transform: R(180, 74, -62, 1.12), offset: .45, easing: 'cubic-bezier(.6,0,.8,.3)' },
        { transform: R(360, 0, 0, 1), offset: .8, easing: 'ease-out' }, { transform: R(354, 3, -9, 1), offset: .9, easing: 'ease-in' }, { transform: R(360, 0, 0, 1) }], { duration: 950 });
      tempat.querySelector('.produk__bayang').animate([{ opacity: 1, transform: 'none' }, { opacity: .3, transform: 'scale(.6)', offset: .45, easing: 'ease-in' }, { opacity: 1, transform: 'none', offset: .8 }, { opacity: 1 }], { duration: 950, easing: 'ease-out' });
      await tunggu(760);
    }
    await siap;
    if (n !== giliran) return;
    $('letak').textContent = b.dataset.letak; $('saat').textContent = b.dataset.saat;
    fotoLama.src = fotoBaru.src; fotoLama.style.objectPosition = fotoBaru.style.objectPosition;
    fotoBaru.src = sumber; fotoBaru.style.objectPosition = b.dataset.fokus;
    if (gerak) { cincin(); const x = L.hp ? 50 : 62; fotoBaru.animate([{ clipPath: `circle(0% at ${x}% 100%)` }, { clipPath: `circle(130% at ${x}% 100%)` }], { duration: 750, easing: 'cubic-bezier(.3,.7,.3,1)' }); }
  }
  $('tab').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pilih(b); });
  $('tab').addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    const b = tab[(tab.indexOf(document.activeElement) + d + tab.length) % tab.length];
    e.preventDefault(); b.focus(); pilih(b);
  });

  /* =============== 7. KARTU YANG BISA DILEMPAR BERPUTAR =============== */
  let tarik = null, vy = 0;
  const pasang = () => { badanPeraga.style.transform = putar3(posePeraga); };
  pasang();
  peraga.addEventListener('pointerdown', e => { tarik = { x: e.clientX, y: e.clientY, t: e.timeStamp }; vy = 0; peraga.setPointerCapture(e.pointerId); peraga.classList.add('ditarik'); });
  peraga.addEventListener('pointermove', e => {
    if (!tarik) return;
    const dx = (e.clientX - tarik.x) * .45, dt = Math.max(8, e.timeStamp - tarik.t) / 1000;
    posePeraga.ry += dx; posePeraga.rx = jepit(posePeraga.rx - (e.clientY - tarik.y) * .12, -16, 20); vy = vy * .6 + dx / dt * .4;
    tarik = { x: e.clientX, y: e.clientY, t: e.timeStamp }; pasang();
  });
  for (const t of ['pointerup', 'pointercancel']) peraga.addEventListener(t, () => { tarik = null; peraga.classList.remove('ditarik'); if (gerak) bangun(); });
  function lempar(dt) {
    if (tarik) return false;
    const jarak = Math.round((posePeraga.ry + vy * .35 + 24) / 360) * 360 - 24 - posePeraga.ry;
    if (Math.abs(vy) < 1 && Math.abs(jarak) < .1) return false;
    vy = Math.abs(vy) > 420 ? vy * Math.exp(-dt * 1.5) : vy + (jarak * 26 - vy * 6.5) * dt;          // cepat: meluncur; pelan: pegas pulang ke depan
    posePeraga.ry += vy * dt; posePeraga.rx += (4 - posePeraga.rx) * Math.min(1, dt * 4);
    pasang(); return true;
  }

  /* =============== 8. KAKI: KARTU DIJATUHKAN KE MEJA =============== */
  const pk = $('produkKaki'), badanK = pk.querySelector('.kartu__badan'), mejaK = Meja($('mejaKaki'));
  let jk = null;
  function jatuhKaki(dt, now) {
    if (!jk) return false;
    if (jk.y || jk.v) {
      jk.v += 3000 * dt; jk.y += jk.v * dt; jk.r += jk.w * dt;
      if (jk.y >= 0) {
        mejaK.ombak(pk.offsetLeft, Math.min(26, jk.v / 55), now);
        jk.y = 0; jk.v = jk.v < 380 ? 0 : jk.v * -.34; jk.w = (Math.round(jk.r / 360) * 360 - jk.r) * 4;
      }
    } else { jk.r -= 360 * Math.round(jk.r / 360); jk.r *= Math.exp(-dt * 12); }
    pk.style.transform = `translate3d(0,${(jk.y + mejaK.di(pk.offsetLeft, now)).toFixed(1)}px,0)`;
    badanK.style.transform = putar3({ rx: 8, ry: -15, rz: jk.r });
    return mejaK.gambar(now) || !!jk.y || !!jk.v || Math.abs(jk.r) > .1;
  }
  pk.addEventListener('click', () => { if (jk && !jk.y) { jk.v = -1150; jk.w = Math.random() < .5 ? -400 : 400; bangun(); } });

  /* =============== MULAI =============== */
  siapkanHuruf(); ukur(); mejaK.ukur(); panggung.classList.add('siap');
  if (!gerak) {
    const diam = () => { ukur(); mejaK.ukur(); gambarCerita(0, 0); gambarUrai(.27); langkah.forEach(el => { el.removeAttribute('style'); el.querySelectorAll('[style]').forEach(x => x.removeAttribute('style')); }); };
    daftar.forEach(li => { li.querySelector('button').disabled = true; });                // semua keterangan sudah terbuka, tidak ada yang perlu diklik
    cerita.append($('langkah')); diam(); addEventListener('resize', diam);
    return;
  }
  domino.ukur(VH);
  ss = scrollY; if (ss > VH * .3) { masuk = mLalu = 1; pLalu = maju(cerita, ss); }
  pk.style.transform = 'translate3d(0,-200vh,0)';
  addEventListener('scroll', bangun, { passive: true });
  const ukurSemua = () => { ukur(); domino.ukur(VH); mejaK.ukur(); pUrai = null; bangun(); };
  addEventListener('resize', () => { if (panggung.clientWidth !== W || tinggiLayar() !== VH) ukurSemua(); });      // hanya bilah alamat yang bergerak: tidak perlu mengukur ulang
  new ResizeObserver(() => { letak.clear(); bangun(); }).observe(document.body);          // isi dari server bisa mengubah tinggi halaman
  document.fonts?.ready.then(ukurSemua);
  new ResizeObserver(() => { ukur(); bangun(); }).observe($('heroSub'));                 // teks dari panel admin bisa lebih panjang
  // Judul diganti dari panel admin → pecah ulang menjadi huruf
  new MutationObserver(() => { if (!judul.querySelector('.hrf')) { siapkanHuruf(); ukur(); bangun(); } }).observe(judul, { childList: true });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    panggung.addEventListener('pointermove', e => {
      kursor.tx = e.clientX / W - .5; kursor.ty = e.clientY / H - .5;
      meja.ditekan = e.clientY - panggung.getBoundingClientRect().top > L.garis - 30; meja.tekan(e.clientX); bangun();
    });
    panggung.addEventListener('pointerleave', () => { meja.ditekan = false; bangun(); });
    urai.addEventListener('pointermove', e => { miring.tx = e.clientX / W - .5; miring.ty = e.clientY / VH - .5; bangun(); });
    urai.addEventListener('pointerleave', () => { miring.tx = miring.ty = 0; bangun(); });
  }
  // Klik judul di daftar: halaman bergulir ke langkah itu
  daftar.forEach((li, i) => li.querySelector('button').addEventListener('click', () => scrollTo({ top: atas(urai) + (tinggi(urai) - VH) * TUJU_URAI[i], behavior: 'smooth' })));
  // Ketuk kartu atau meja kapan saja: gelombang dari titik ketukan
  panggung.addEventListener('click', e => { if (!e.target.closest('a')) { meja.ombak(e.clientX, 26, performance.now()); bangun(); } });
  const lihat = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    jk = { y: -innerHeight * .8, v: 0, r: -200, w: 260 }; bangun();
    lihat.unobserve(e.target);
  }), { rootMargin: '0px 0px -35% 0px' });
  lihat.observe(pk.parentElement);
  bangun();
})();
