/* PATRA — domino: lima langkah berdiri berjajar, satu kartu merobohkan empat dan menahan yang kelima. Dipakai adegan.js.
   Dunia 3D: sumbu z searah barisan (HP ke-5 paling dekat ke mata), lantai di y = 0, satuan jarak = tinggi HP. */
(function (w) {
  'use strict';
  const { jepit, ruas, campur, halus, lewat } = w.Gerak;
  const RAD = Math.PI / 180, JARAK = .7, TEBAL = .05, KARTU = .58;
  const Z = [0, 1, 2, 3, 4].map(i => (i - 4) * JARAK);

  /* ---------- Jatuhnya domino: dihitung sekali, lalu diputar maju atau mundur ---------- */
  const RATA = Math.PI / 2 - Math.atan(TEBAL / JARAK);                                        // rebah di atas kaki HP berikutnya
  const sandar = b => Math.min(RATA, b + Math.asin(jepit(JARAK * Math.cos(b) - TEBAL, -1, 1)));   // sudut HP yang bersandar pada HP bersudut b
  const LANGKAH = 1 / 120, TAHAN = .34, rekaman = [], kena = [0];
  (function rekam() {
    const catat = (k, s) => { const r = [0, 0, 0, 0, 0]; r[k] = s; for (let i = k - 1; i >= 0; i--) r[i] = sandar(r[i + 1]); rekaman.push(r); };
    const sentuh = sandar(0);
    let v = 3.4;
    for (let k = 0; k < 4; k++) {
      for (let s = 0; s < sentuh;) { v += 34 * Math.sin(s + .04) * LANGKAH; s += v * LANGKAH; catat(k, Math.min(s, sentuh)); }
      kena.push(rekaman.length * LANGKAH); v *= .6;
    }
    for (let x = 0; x < 1.4; x += LANGKAH) { const y = x - TAHAN; catat(4, y < 0 ? .17 * Math.sin(x / TAHAN * Math.PI / 2) : .17 * Math.exp(-7 * y) * Math.cos(13 * y)); }
  })();
  const sudut = t => t <= 0 ? [0, 0, 0, 0, 0] : rekaman[Math.min(rekaman.length - 1, Math.floor(t / LANGKAH))];

  /* ---------- Urutan waktu (detik) setelah pemicu ---------- */
  const TABRAK = .42, LANDAS = TABRAK + kena[4] + TAHAN, KETUK = LANDAS + .06, BINTANG = LANDAS + .62, SELESAI = BINTANG + 1.35;
  const MULAI = [-.55, -.2, .08, .32, .56], PICU = .92;                                       // dalam tinggi layar, dihitung sejak bagian menempel

  w.Domino = function (bagian, contohKartu) {
    const $ = id => document.getElementById(id);
    const layar = $('dominoLayar'), teks = $('dominoTeks'), skor = $('skor'), angka = $('angka'), cara = $('ketCara'), isi = $('ketIsi'), ulang = $('dominoUlang');
    const dunia = $('dunia'), depan = $('duniaDepan'), hp = [...dunia.children, ...depan.children], wadah = $('kartuDomino'), kartu = contohKartu.cloneNode(true), badan = kartu.querySelector('.kartu__badan');
    const riak = [...$('riakDomino').children], bintang = [...$('bintangDomino').children];
    const [lama, baru] = [...$('dominoDaftar').querySelectorAll('ol')].map(ol => [...ol.children]);
    const nama = lama.map(li => li.lastChild.textContent), penutup = [...$('dominoDaftar').querySelectorAll('p')].map(p => p.textContent), ringkas = baru[0].lastChild.textContent + ', lalu ' + baru[1].lastChild.textContent.toLowerCase();
    const pose = { rx: 0, ry: 0, rz: 0 }, pasang = [0, 0, 0, 0, 0];
    let T = 0, mundur = false, aUlang = null, nilai = 1, kotor = true, aLalu = null, jauh = false, d = {};

    // HP kelima selalu paling depan, jadi punya dunia sendiri: browser tidak perlu mengiris layarnya saat HP keempat bersandar
    bagian.classList.add('siap'); wadah.append(kartu);
    // Badan HP: lapisan tipis untuk sudut yang membulat, tiga dinding dan empat pojok (sisi bawah tidak pernah terlihat), lalu punggungnya
    const tambah = (el, kelas, l) => { const i = document.createElement('i'); i.className = kelas; if (l) i.style.setProperty('--l', l); el.append(i); };
    const lapis = Math.min(innerWidth, innerHeight) < 600 ? 3 : 9;                              // HP kecil cukup sedikit lapisan
    hp.forEach(el => { for (let l = 1; l <= lapis; l++) tambah(el, '', l / (lapis + 1)); for (const n of ['kiri', 'kanan', 'atas']) tambah(el, 'sisi sisi--' + n); for (const n of ['kiri atas', 'kiri bawah', 'kanan atas', 'kanan bawah']) tambah(el, 'pojok ' + n); tambah(el, 'domino__punggung'); });
    const bayang = [0, 1, 2, 3, 4, 5].map(() => { const b = document.createElement('div'); b.className = 'domino__bayang'; dunia.prepend(b); return b; });

    /* ---------- Kamera ---------- */
    const proyeksi = (c, x, y, z) => {
      const s = Math.sin(c.psi * RAD), o = Math.cos(c.psi * RAD), zf = (z - c.fz) * d.h, X = x * d.h * o + zf * s, z1 = -x * d.h * s + zf * o;
      const a = Math.sin(c.phi * RAD), b = Math.cos(c.phi * RAD), Y = y * d.h * b + z1 * a, k = d.P / (d.P - (z1 * b - y * d.h * a) - c.D);
      return { x: c.cx + X * k, y: c.cy + Y * k, k };
    };
    /** Kamera terdekat yang masih memuat semua titik di dalam kotak {kiri, kanan, bawah}; titik ke-4 (puncak) punya batas atasnya sendiri. */
    function kamera(psi, phi, fz, titik, r) {
      const c = { psi, phi, fz, D: 0, cx: 0, cy: 0 };
      let jauh = -d.P * 14, dekat = d.P * .5;
      for (let n = 0; n < 30; n++) {
        c.D = n < 29 ? (jauh + dekat) / 2 : jauh; c.cx = c.cy = 0;
        const q = titik.map(t => proyeksi(c, ...t)), x0 = Math.min(...q.map(t => t.x)), x1 = Math.max(...q.map(t => t.x));
        c.cy = r.bawah - Math.max(...q.map(t => t.y)); c.cx = (r.kiri + r.kanan - x0 - x1) / 2;
        const muat = x1 - x0 <= r.kanan - r.kiri && q.every((t, i) => t.y + c.cy >= (titik[i][3] ?? -1e9));
        if (muat) jauh = c.D; else dekat = c.D;
      }
      return c;
    }
    const sudutHp = (i, atas) => [[-.25, 0, Z[i] + .03], [.25, 0, Z[i] + .03], [-.25, -1, Z[i], atas], [.25, -1, Z[i], atas]];

    function ukur(VH) {
      const W = layar.clientWidth, H = layar.clientHeight, datar = W < 1000 && VH < 480 && W > VH, tegak = W < 900 && !datar;
      const tepi = teks.offsetLeft, bawahTeks = teks.offsetTop + teks.offsetHeight, judul = teks.firstElementChild;
      if (tegak) layar.style.setProperty('--skor', bawahTeks + 10 + 'px'); else layar.style.removeProperty('--skor');
      const bernama = tegak ? H >= 620 : !datar, akhirnya = bernama ? penutup[1] : ringkas;      // layar pendek: nama langkah pindah ke samping angka
      const semula = isi.textContent; isi.textContent = akhirnya; isi.style.minHeight = ''; isi.style.minHeight = isi.offsetHeight + 'px'; isi.textContent = semula;   // tingginya tetap, jadi HP tidak pernah menimpa tulisan
      const bawahSkor = skor.offsetTop + (tegak ? skor.offsetHeight : angka.parentElement.offsetHeight);
      d = { W, H, tegak, datar, bernama, akhirnya, h: Math.round(tegak ? Math.min(H * .46, W * .95) : H * .62) }; d.P = d.h * 5; d.S = d.h * KARTU; d.pergi = bagian.offsetHeight / VH - 1;   // saat kartu terbang ke bagian berikutnya
      layar.style.setProperty('--h', d.h + 'px'); wadah.style.setProperty('--S', d.S + 'px');
      const barisan = (a, b) => [...sudutHp(0, a), ...sudutHp(3, b), ...sudutHp(4, b)], akhir = (atas, kartu) => [...sudutHp(4, atas), [-.82, 0, .2], [-.82, -.56, .2, kartu]];   // kartu di kiri (langkah 1), HP di kanan (langkah 2)
      if (tegak) {
        d.A = kamera(24, 17, Z[2], barisan(bawahSkor + 4, bawahSkor + 4), { kiri: 14, kanan: W - 14, bawah: H - 92 });
        d.B = kamera(-22, 10, Z[4], akhir(bawahSkor + 10), { kiri: 16, kanan: W * .86, bawah: H - (bernama ? 134 : 92) });
      } else if (datar) {
        d.A = kamera(30, 9, Z[2], barisan(78, 78), { kiri: W * .42, kanan: W - 16, bawah: H - 18 });
        d.B = kamera(-22, 8, Z[4], akhir(78), { kiri: W * .45, kanan: W * .84, bawah: H - 18 });
      } else {
        d.A = kamera(40, 9, Z[2], barisan(bawahTeks + 14, bawahSkor + 6), { kiri: tepi * 1.6, kanan: W - tepi * .7, bawah: H - 76 });
        const kotakB = { kiri: tepi, kanan: skor.offsetLeft - 24, bawah: H - 76 }, isiTeks = teks.lastElementChild;
        d.B = kamera(-25, 9, Z[4], akhir(teks.offsetTop + judul.offsetTop + judul.offsetHeight + 32, bawahTeks + 20), kotakB);
        d.B.cx += kotakB.kanan - proyeksi(d.B, .25, -1, Z[4]).x;                              // HP merapat ke angka, kartu di bawah tulisan
        if (proyeksi(d.B, -.25, -1, Z[4]).x < tepi + isiTeks.offsetWidth + 16) d.B = kamera(-25, 9, Z[4], akhir(bawahTeks + 14, bawahTeks + 14), kotakB);
      }
      const jarakNama = proyeksi(d.A, 0, 0, Z[1]).x - proyeksi(d.A, 0, 0, Z[0]).x;
      for (const li of lama) { const l = jepit(jarakNama - 8, 112, 170); li.style.width = l + 'px'; li.style.left = -l / 2 + 'px'; }
      kotor = true;
    }

    /* ---------- Satu bingkai. a = posisi gulir sejak bagian menempel, dalam tinggi layar ---------- */
    function gambar(a, dt) {
      const j = a < -1.3 || a > d.pergi + 1.3; if (j !== jauh) bagian.classList.toggle('jauh', jauh = j);   // jauh dari layar: gambarnya dilepas supaya memori HP lega
      let hidup = false;
      pasang.forEach((v, i) => { const ke = a > MULAI[i] || T > 0 ? 1 : 0; if (v !== ke) { pasang[i] = jepit(v + (ke ? dt * jepit((a - MULAI[i] - .2) * 8, 1, 4) : -dt) / .6, 0, 1); hidup = true; } });
      const maju = a > PICU && !mundur && pasang[4] === 1;
      // Yang menggulir cepat tetap melihat akhirnya: waktu dikejar supaya ulasan sudah terkirim sebelum bagian ini lepas
      if (aUlang !== null && Math.abs(a - aUlang) > .15) aUlang = null;
      const kejar = aUlang === null ? ruas(a, PICU + .3, d.pergi - .15) * SELESAI : 0;
      if (T !== (maju ? SELESAI : 0)) { T = maju ? Math.min(SELESAI, T + jepit(kejar - T, dt, dt * 5)) : Math.max(0, T - dt * 2.8); hidup = true; }
      if (mundur && T === 0) { mundur = false; hidup = true; }
      const berdiri = Math.max(1, pasang.filter(v => v >= .4).length), t = T - TABRAK, ke = t < 0 || !T ? berdiri : t < kena[1] ? 4 : t < kena[3] ? 3 : 2;
      if (Math.abs(ke - nilai) > .002) { nilai += (ke - nilai) * (1 - Math.exp(-dt * 15)); hidup = true; } else nilai = ke;
      const aKini = jepit(a, -1.2, d.pergi + .2);
      if (!hidup && !kotor && aKini === aLalu) return false;
      kotor = false; aLalu = aKini;

      const e = halus(ruas(T, TABRAK + .5, LANDAS + .3)), c = {};
      for (const n in d.A) c[n] = campur(d.A[n], d.B[n], e);
      let guncang = 0;
      if (t > 0) for (const n of kena) if (t > n) guncang += Math.sin((t - n) * 62) * Math.exp((n - t) * 13) * d.h * .009;
      c.cy += guncang;
      dunia.style.transform = depan.style.transform = `translate(${c.cx.toFixed(2)}px,${c.cy.toFixed(2)}px) perspective(${d.P}px) translateZ(${c.D.toFixed(2)}px) rotateX(${-c.phi}deg) rotateY(${c.psi}deg) translateZ(${-c.fz * d.h}px)`;

      const s = sudut(t);
      hp.forEach((el, i) => {
        const m = pasang[i], jatuh = ruas(m, 0, .4), x = ruas(m, .4, 1), miring = s[i] + (i % 2 ? .075 : -.075) * Math.sin(x * 15) * Math.exp(-x * 4) * (1 - x);
        el.style.visibility = m > 0 ? 'visible' : 'hidden';
        el.style.transform = `translate3d(0,${(-.2 * d.h * (1 - jatuh * jatuh)).toFixed(2)}px,${Z[i] * d.h}px) rotateX(${(-miring / RAD).toFixed(3)}deg) scale(${campur(.55, 1, lewat(ruas(m, 0, .3)))})`;
        el.classList.toggle('mati', i < 4 && s[i] > .3);
        bayang[i].style.visibility = m > 0 ? 'visible' : 'hidden'; bayang[i].style.opacity = jatuh * campur(.95, .7, s[i] / 1.5);
        bayang[i].style.transform = `translate3d(0,1px,${(Z[i] - .055) * d.h}px) rotateX(90deg) scaleY(${.11 + Math.max(0, Math.sin(s[i])) * .95})`;
      });

      /* --- Kartu: ancang-ancang, menabrak, melompati barisan yang roboh, lalu menahan HP terakhir --- */
      const mundurDulu = halus(ruas(T, 0, .27)), terjang = Math.pow(ruas(T, .27, TABRAK), 2), u = ruas(T, TABRAK + .03, LANDAS), l = halus(u), Zk = Z[0] - .74;
      const kx = -.52 * l, kz = u ? campur(Z[0] - TEBAL, Z[4] + .2, l) : campur(Zk - .2 * mundurDulu, Z[0] - TEBAL, terjang), ky = -Math.sin(Math.PI * Math.pow(u, .85)) * 1.18;
      const k = proyeksi(c, kx, ky, kz), y = T - LANDAS, ayun = y > 0 ? Math.sin(y * 17) * Math.exp(-y * 6) * 9 : 0;
      wadah.style.zIndex = u > .3 ? 4 : 0;                                                    // baru pindah ke depan setelah melewati puncak HP, jadi tidak terlihat meloncat
      wadah.style.transform = `translate3d(${k.x - d.S / 2}px,${k.y - d.S}px,0) scale(${k.k})`;
      pose.rx = -c.phi + 15 * mundurDulu * (1 - terjang) - 22 * terjang * (1 - ruas(u, 0, .2)) - 360 * l; if (u === 1) pose.rx += 360;
      pose.ry = campur(c.psi, 12, l) + 360 * l - (u === 1 ? 360 : 0); pose.rz = 6 * l - ayun;
      badan.style.transform = `rotateX(${pose.rx.toFixed(2)}deg) rotateY(${pose.ry.toFixed(2)}deg) rotateZ(${pose.rz.toFixed(2)}deg)`;
      bayang[5].style.visibility = 'visible'; bayang[5].style.opacity = .95 * (1 - jepit(-ky * 1.3, 0, 1)) * ruas(a, -.12, 0) * (1 - ruas(a, d.pergi, d.pergi + .12));
      bayang[5].style.transform = `translate3d(${kx * d.h}px,1px,${(kz - .05) * d.h}px) rotateX(90deg) scale(1.12,.12)`;

      /* --- Riak NFC dan layar HP terakhir --- */
      const pusat = proyeksi(c, -.27, -.46, Z[4] + .2);
      riak.forEach((el, i) => {
        const q = ruas(T, KETUK + i * .1, KETUK + .5 + i * .1), R = d.h * pusat.k * (.05 + .36 * q);
        el.style.opacity = q > 0 && q < 1 ? (1 - q) * .9 : 0;
        el.style.transform = `translate3d(${pusat.x - R}px,${pusat.y - R}px,0) scale(${R / 50})`;
      });
      bintang.forEach((el, i) => el.classList.toggle('penuh', T > BINTANG + i * .1));
      $('ulasanDomino').classList.toggle('diisi', T > BINTANG + .7); $('terkirimDomino').classList.toggle('tampil', T > BINTANG + 1.1);

      /* --- Angka, keterangan, dan nama langkah --- */
      angka.style.transform = `translate3d(0,${(-(nilai - 1)).toFixed(4)}em,0)`; angka.parentElement.style.translate = `0 ${guncang.toFixed(2)}px`;
      const tulis = (el, x) => { if (el.textContent !== x) el.textContent = x; };
      tulis(cara, t > 0 ? 'Dengan kartu PATRA' : 'Cara biasa'); tulis(isi, t > 0 ? (T > LANDAS ? d.akhirnya : '') : pasang[4] === 1 && a > .72 ? penutup[0] : nama[berdiri - 1]);
      layar.classList.toggle('selesai', T === SELESAI); layar.classList.toggle('dari-kiri', c.psi > 14); layar.classList.toggle('dari-kanan', c.psi < -14);
      const taruh = (li, x, z, o) => { const q = proyeksi(c, x, 0, z); li.style.opacity = o; li.style.transform = `translate3d(${q.x.toFixed(1)}px,${(q.y + (d.tegak ? 10 : 16)).toFixed(1)}px,0)`; };
      lama.forEach((li, i) => taruh(li, 0, Z[i] + .03, d.tegak || d.datar ? 0 : ruas(pasang[i], .4, .7) * (1 - ruas(t, i < 4 ? kena[i] : 0, (i < 4 ? kena[i] : 0) + .12))));
      baru.forEach((li, i) => taruh(li, i ? .03 : -.52, i ? Z[4] + .03 : Z[4] + .2, !d.bernama ? 0 : ruas(T, LANDAS + .3 + i * .5, LANDAS + .6 + i * .5)));
      return hidup;
    }

    const putarUlang = () => { if (T === SELESAI) { mundur = kotor = true; aUlang = aLalu; return true; } return false; };
    return { ukur, gambar, pose, wadah, kartu, putarUlang, tombol: [ulang, wadah, dunia, depan] };
  };
})(window);
