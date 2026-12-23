/* PATRA — alat gerak bersama: rumus, meja berbilah, huruf, dan kartu yang jatuh. Dipakai adegan.js. */
(function (w) {
  'use strict';
  const jepit = (v, a, b) => Math.min(b, Math.max(a, v));
  const ruas = (p, a, b) => jepit((p - a) / (b - a), 0, 1);
  const campur = (a, b, t) => a + (b - a) * t;
  const halus = t => t * t * (3 - 2 * t);
  const lewat = t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);              // melewati target lalu kembali
  const pantul = t => t < 1 / 2.75 ? 7.5625 * t * t : t < 2 / 2.75 ? 7.5625 * (t -= 1.5 / 2.75) * t + .75 : t < 2.5 / 2.75 ? 7.5625 * (t -= 2.25 / 2.75) * t + .9375 : 7.5625 * (t -= 2.625 / 2.75) * t + .984375;
  const acak = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };   // tetap sama tiap kali
  /** Nilai di antara titik-titik kunci: [[p, {x, y, ...}], ...] */
  const kunci = (p, titik) => {
    let i = 0;
    while (i < titik.length - 2 && p > titik[i + 1][0]) i++;
    const [pa, a] = titik[i], [pb, b] = titik[i + 1], t = halus(ruas(p, pa, pb)), h = {};
    for (const k in a) h[k] = campur(a[k], b[k], t);
    return h;
  };

  /** Simpangan gelombang: diam sampai muka gelombang tiba, lalu berayun dan mereda. */
  const simpang = (jarak, umur, kuat) => {
    const s = umur - jarak / 1500;
    return s <= 0 ? 0 : kuat * Math.sin(s * 15) * Math.exp(-s * 4.2) * Math.exp(-jarak / 1300);
  };

  /** Meja kasir dari bilah-bilah. ombak(x) mengirim gelombang, tekan(x) menekan bilah di bawah kursor. */
  function Meja(el) {
    const ruang = el.querySelector('.meja__bilah');
    let bilah = [], ombak = [], kursor = null, kedalaman = 0;
    const m = {
      ukur() {
        const n = Math.ceil(el.clientWidth / 36.5) + 1;
        if (n === bilah.length) return;
        ruang.replaceChildren(...Array.from({ length: n }, () => document.createElement('i')));
        bilah = [...ruang.children];
      },
      ombak(x, kuat, now) { ombak.push({ x, kuat, t: now }); if (ombak.length > 6) ombak.shift(); },
      tekan(x) { kursor = x; },
      di(x, now) {
        let y = 0;
        for (const o of ombak) y += simpang(Math.abs(x - o.x), (now - o.t) / 1000, o.kuat);
        if (kedalaman > .01 && kursor != null) y += 13 * kedalaman * Math.exp(-Math.pow((x - kursor) / 62, 2));
        return y;
      },
      /** Mengembalikan true selama masih bergerak. */
      gambar(now) {
        ombak = ombak.filter(o => now - o.t < 2600);
        const ingin = m.ditekan ? 1 : 0; kedalaman += (ingin - kedalaman) * .16;
        bilah.forEach((b, i) => { b.style.transform = `translate3d(0,${m.di(i * 36.5 + 18, now).toFixed(2)}px,0)`; });
        return ombak.length > 0 || Math.abs(ingin - kedalaman) > .01;
      }
    };
    return m;
  }

  /** Pecah judul menjadi huruf; pembaca layar tetap mendengar kalimat utuh. */
  function pecah(el) {
    const teks = el.textContent.trim();
    el.setAttribute('aria-label', teks);
    const kata = teks.split(/\s+/).map(k => {
      const s = document.createElement('span'); s.className = 'kata'; s.setAttribute('aria-hidden', 'true');
      for (const c of k) { const h = document.createElement('span'); h.className = 'hrf'; h.textContent = c; s.append(h); }
      return s;
    });
    el.replaceChildren(...kata.flatMap((k, i) => i ? [' ', k] : [k]));
    return [...el.querySelectorAll('.hrf')];
  }

  w.Gerak = { jepit, ruas, campur, halus, lewat, pantul, acak, kunci, simpang, Meja, pecah };
})(window);
