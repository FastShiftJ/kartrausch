'use strict';
/* Die Rummelinsel: Streckenverlauf, Abkürzungen, Gelände und Kulisse */
{
  const T = THREE, { klemme, misch, weich, rauschen, Bau, rbox, kugel, rohr, kapsel } = KR;
  const SCHRITT = 2, WASSER = -1.5;
  KR.WASSER = WASSER;

  const F = { wiese: '#6FC23C', sand: '#F6D58A', holz: '#C98A4B', fels: '#E58A4E', blumen: '#86CF4A', herbst: '#C9B23B', nacht: '#5C4A86' };

  /* Pfad: Mittellinie in gleichmäßigen Schritten mit Breite, Rand und Bodenart */
  class Pfad {
    constructor(pkt, zu) {
      this.zu = zu;
      const k = new T.CatmullRomCurve3(pkt.map(p => new T.Vector3(p.x, p.y, p.z)), zu, 'centripetal'); k.arcLengthDivisions = 5000;
      this.kurve = k; this.len = k.getLength(); this.n = Math.round(this.len / SCHRITT); this.st = this.len / this.n;
      const n = this.n + 1; this.anz = zu ? this.n : n;
      for (const a of ['x', 'y', 'z', 'tx', 'tz', 'hw', 'vg', 'st0', 'kr']) this[a] = new Float32Array(n);
      this.art = []; this.boden = []; this.t = new Float32Array(n);
      const m = zu ? pkt.length : pkt.length - 1, v = new T.Vector3(), c1 = new T.Color(), c2 = new T.Color();
      for (let i = 0; i < n; i++) {
        const t = k.getUtoTmapping(Math.min(1, i / this.n)); k.getPoint(t, v); this.x[i] = v.x; this.y[i] = v.y; this.z[i] = v.z;
        k.getTangent(t, v); const l = Math.hypot(v.x, v.z); this.tx[i] = v.x / l; this.tz[i] = v.z / l;
        const f = t * m, a = Math.min(Math.floor(f), m - 1), b = zu ? (a + 1) % m : a + 1, w = f - a, A = pkt[a], B = pkt[b];
        this.t[i] = f; this.hw[i] = misch(A.hw, B.hw, w); this.vg[i] = misch(A.vg, B.vg, w); this.art[i] = (w < .5 ? A : B).art || 'land';
        this.boden[i] = c1.set(F[A.b]).lerp(c2.set(F[B.b]), weich(.2, .8, w)).clone();
      }
      for (let i = 0; i < n; i++) { const j = this.idx(i + 4), h = this.idx(i - 4); this.kr[i] = (this.tx[h] * this.tz[j] - this.tz[h] * this.tx[j]) / (8 * this.st); } // > 0: Rechtskurve
    }
    idx(i) { return this.zu ? ((i % this.n) + this.n) % this.n : klemme(i, 0, this.n); }
    sBei(t) { let i = 0; while (i < this.n && this.t[i] < t) i++; return i * this.st; }
    // Ort zu Streckenmeter s und Querversatz d (rechts positiv)
    ort(s, d = 0, ziel = {}) {
      let f = s / this.st; if (this.zu) f = ((f % this.n) + this.n) % this.n; else f = klemme(f, 0, this.n);
      const i = Math.min(Math.floor(f), this.n - 1), j = this.idx(i + 1), w = f - i, tx = misch(this.tx[i], this.tx[j], w), tz = misch(this.tz[i], this.tz[j], w);
      ziel.x = misch(this.x[i], this.x[j], w) - tz * d; ziel.z = misch(this.z[i], this.z[j], w) + tx * d; ziel.y = misch(this.y[i], this.y[j], w);
      ziel.w = Math.atan2(tx, tz); ziel.i = i; ziel.hw = this.hw[i]; ziel.tx = tx; ziel.tz = tz; return ziel;
    }
    // Nächster Punkt; mit Startindex nur in der Umgebung
    such(x, z, start = -1, fenster = 14, r = {}) {
      let a = 0, e = this.anz - 1, best = 1e9, bi = 0; if (start >= 0) { a = start - fenster; e = start + fenster; }
      for (let q = a; q <= e; q++) { const i = this.idx(q), dx = x - this.x[i], dz = z - this.z[i], d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } }
      const dx = x - this.x[bi], dz = z - this.z[bi], lang = dx * this.tx[bi] + dz * this.tz[bi];
      r.i = bi; r.s = bi * this.st + lang; r.d = -dx * this.tz[bi] + dz * this.tx[bi]; r.ausserhalb = !this.zu && (r.s < 0 || r.s > this.len);
      const f = klemme(r.s / this.st, 0, this.n), i0 = Math.min(Math.floor(f), this.n - 1), i1 = this.idx(i0 + 1), w = f - i0;
      r.y = misch(this.y[i0], this.y[i1], w); r.hw = this.hw[bi]; r.wand = this.hw[bi] + this.vg[bi]; r.art = this.art[bi]; r.steig = (this.y[i1] - this.y[i0]) / this.st;
      if (this.zu) r.s = ((r.s % this.len) + this.len) % this.len;
      return r;
    }
  }

  const p = (x, z, y, hw, vg, b, art) => ({ x, z, y, hw, vg, b, art });
  const HAUPT = [
    p(-30, 190, 0, 9.5, 5, 'wiese'), p(70, 190, 0, 9.5, 5, 'wiese'), p(165, 184, 0, 9, 5, 'wiese'), p(236, 150, .6, 8.5, 5, 'sand'),
    p(256, 82, 1.3, 7.5, .4, 'sand', 'steg'), p(236, 12, 1.3, 7.5, .4, 'sand', 'steg'), p(260, -58, 1.3, 7.5, .4, 'sand', 'steg'), p(236, -130, 1.8, 8, 4, 'sand'),
    p(168, -166, 4.5, 8, 5, 'fels'), p(104, -132, 9, 8, 5, 'fels'), p(98, -64, 13, 8, 4, 'fels'), p(162, 2, 13.5, 8, 4, 'fels'), p(114, 72, 9.5, 8, 5, 'fels'),
    p(50, 94, 5.5, 8, 5, 'wiese'), p(2, 50, 3.5, 8, 5, 'wiese'), p(18, -30, 3, 7.5, .5, 'nacht', 'tunnel'), p(8, -108, 3, 7.5, .5, 'nacht', 'tunnel'),
    p(-52, -166, 4, 8, 5, 'blumen'), p(-134, -172, 6.5, 8.5, 6, 'blumen'), p(-196, -122, 5.5, 8.5, 6, 'blumen'), p(-172, -50, 3.5, 8, 6, 'blumen'), p(-102, -34, 3, 8, 5, 'blumen'),
    p(-76, 30, 4.5, 8, 5, 'herbst'), p(-122, 75, 4.5, 8, 5, 'herbst'), p(-202, 58, 3.5, 8, 5, 'herbst'), p(-258, 100, 2.2, 8.5, 5, 'herbst'), p(-240, 166, 1, 9, 5, 'wiese'), p(-160, 191, 0, 9.5, 5, 'wiese')];

  KR.baueStrecke = szene => {
    const haupt = new Pfad(HAUPT, true), L = haupt.len;
    const ort = t => haupt.ort(haupt.sBei(t));
    const abk = (name, t0, t1, mitte, hw, vg, b, belag, wurzel) => {
      const a = ort(t0), e = ort(t1), pk = [p(a.x, a.z, a.y, hw, vg, b), ...mitte.map(m => p(m[0], m[1], m[2], hw, vg, b)), p(e.x, e.z, e.y, hw, vg, b)];
      const f = new Pfad(pk, false); f.name = name; f.belag = belag; f.s0 = haupt.sBei(t0); f.s1 = haupt.sBei(t1); f.wahl = wurzel; return f;
    };
    const kurz = [
      abk('Felsspalte', 10.05, 12.1, [[101, -30, 13.4], [104, 22, 12.4]], 3.8, .5, 'fels', 'strasse', .35),
      abk('Blumenschlamm', 17.15, 21.45, [[-84, -150, 4.6], [-101, -112, 5.4], [-104, -72, 4.4], [-91, -38, 3.2]], 5, 1.5, 'blumen', 'schlamm', 0),
      abk('Ententeich', 23.1, 27.55, [[-152, 90, 3.9], [-164, 118, 2.6], [-160, 150, 1.4], [-138, 176, .5]], 5, 1.5, 'herbst', 'schlamm', 0)];
    const alle = [haupt, ...kurz];

    // Rampen, Lücken
    const rampen = [], luecke = (pf, s, len) => { for (let i = 0; i <= pf.n; i++) { const q = i * pf.st; if (q >= s && q < s + len) pf.art[i] = 'luecke'; } return s; };
    const rampe = (pf, s, len, h, d, b) => rampen.push({ pf, s, len, h, d, b });
    const sSteg = luecke(haupt, haupt.sBei(5.42), 12); rampe(haupt, sSteg - 9.2, 9.2, 2, 0, 15);
    rampe(haupt, haupt.sBei(18.35), 8, 1.7, -3.6, 5.5);
    rampe(haupt, haupt.sBei(1.75), 8, 1.6, 4.5, 5);
    rampe(haupt, haupt.sBei(24.45), 8, 1.7, 0, 6);
    const teich = kurz[2], sT = luecke(teich, teich.len * .43, 17); rampe(teich, sT - 9, 9, 2.3, 0, 9.6);
    KR.teichMitte = teich.ort(sT + 8);

    /* ---------- Gelände ---------- */
    const landpkt = [], wasserpkt = [];
    for (const f of alle) for (let i = 0; i < f.anz; i += 2) (f.art[i] === 'steg' || f.art[i] === 'luecke' ? wasserpkt : landpkt).push([f.x[i], f.z[i], f.y[i], f.hw[i] + f.vg[i], f.boden[i]]);
    const eben = [[20, 143, 26, .5], [-62, 140, 22, 1]]; // Riesenrad, Siegerpodest
    const natur = (x, z) => {
      const rand = ((Math.abs(x + 5) / 312) ** 4 + (Math.abs(z - 8) / 240) ** 4) ** .25, kueste = 1 - weich(.88, 1.06, rand + (rauschen(x * .017 + 3, z * .017) - .5) * .2);
      const bucht = 1 - weich(-24, 8, x - 214 + 18 * rauschen(z * .03, 3)) * weich(-125, -85, z) * (1 - weich(85, 125, z));
      const h = 2 + rauschen(x * .013 + 7, z * .013) * 13 + rauschen(x * .045, z * .045) * 3.5 + 9 * Math.exp(-((x - 62) ** 2 + (z + 60) ** 2) / 1500);
      return misch(-6, h, Math.min(kueste, bucht));
    };
    KR.abstand = (x, z) => { let b = 1e9; for (const q of landpkt) { const d = Math.hypot(x - q[0], z - q[1]) - q[3]; if (d < b) b = d; } for (const q of wasserpkt) { const d = Math.hypot(x - q[0], z - q[1]) - q[3]; if (d < b) b = d; } return b; };
    const farbe0 = new T.Color(F.wiese), GR = 5, X0 = -345, Z0 = -275, NX = 138, NZ = 112, hoehe = new Float32Array((NX + 1) * (NZ + 1)), gf = [];
    for (let iz = 0; iz <= NZ; iz++) for (let ix = 0; ix <= NX; ix++) {
      const x = X0 + ix * GR, z = Z0 + iz * GR; let b = 1e9, bq = null, gw = 0; const c = new T.Color(0, 0, 0);
      for (const q of landpkt) { const d = Math.hypot(x - q[0], z - q[1]) - q[3]; if (d < b) { b = d; bq = q; } if (d < 90) { const w = 1 / (9 + Math.max(0, d)) ** 3; gw += w; c.r += q[4].r * w; c.g += q[4].g * w; c.b += q[4].b * w; } }
      if (gw) c.multiplyScalar(1 / gw); else c.copy(farbe0);
      let h = misch(bq[2] - .5, natur(x, z), weich(7, 42, b));
      for (const [ex, ez, er, eh] of eben) h = misch(eh, h, weich(er * .8, er * 1.4, Math.hypot(x - ex, z - ez)));
      let w = 1e9; for (const q of wasserpkt) { const d = Math.hypot(x - q[0], z - q[1]) - q[3]; if (d < w) w = d; }
      if (b > -2) h = Math.min(h, misch(-5, h, weich(3, 13, w)));
      hoehe[iz * (NX + 1) + ix] = h; gf.push(c);
    }
    KR.gelaende = (x, z) => {
      const fx = klemme((x - X0) / GR, 0, NX - .001), fz = klemme((z - Z0) / GR, 0, NZ - .001), ix = Math.floor(fx), iz = Math.floor(fz), a = iz * (NX + 1) + ix;
      return misch(misch(hoehe[a], hoehe[a + 1], fx - ix), misch(hoehe[a + NX + 1], hoehe[a + NX + 2], fx - ix), fz - iz);
    };
    {
      const g = new T.BufferGeometry(), po = [], fa = [], ix = [], sand = new T.Color('#F8DFA0'), nass = new T.Color('#D9B871'), fels = new T.Color('#C97A4A'), c = new T.Color();
      for (let iz = 0; iz <= NZ; iz++) for (let i = 0; i <= NX; i++) {
        const a = iz * (NX + 1) + i, x = X0 + i * GR, z = Z0 + iz * GR, h = hoehe[a]; po.push(x, h, z);
        const st = Math.abs(h - (hoehe[a + 1] ?? h)) + Math.abs(h - (hoehe[a + NX + 1] ?? h));
        c.copy(gf[a]).lerp(fels, weich(3.2, 6.5, st) * .75); c.lerp(sand, 1 - weich(-.4, 1.2, h)); if (h < -1.3) c.copy(nass);
        c.multiplyScalar(.86 + .26 * rauschen(x * .09, z * .09) + (((i >> 1) + (iz >> 1)) % 2 ? .035 : 0)); fa.push(c.r, c.g, c.b);
        if (i < NX && iz < NZ) ix.push(a, a + NX + 1, a + 1, a + 1, a + NX + 1, a + NX + 2);
      }
      g.setAttribute('position', new T.Float32BufferAttribute(po, 3)); g.setAttribute('color', new T.Float32BufferAttribute(fa, 3)); g.setIndex(ix); g.computeVertexNormals();
      szene.add(new T.Mesh(g, KR.matt));
    }

    /* ---------- Fahrbahn ---------- */
    const asphalt = KR.leinwand(256, 512, (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 5200; i++) { const g = 190 + Math.random() * 65 | 0; c.fillStyle = `rgba(${g},${g},${g},.55)`; c.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      c.fillStyle = 'rgba(120,120,140,.12)'; c.fillRect(50, 0, 34, h); c.fillRect(172, 0, 34, h);
    }, true);
    const bohlen = KR.leinwand(256, 256, (c, w, h) => {
      for (let i = 0; i < 8; i++) { const g = 215 + (i * 37 % 40); c.fillStyle = `rgb(${g},${g},${g})`; c.fillRect(0, i * 32, w, 32); c.fillStyle = 'rgba(60,30,10,.75)'; c.fillRect(0, i * 32, w, 3); c.fillStyle = 'rgba(60,30,10,.5)'; for (const x of [14, 120, 236]) c.fillRect(x, i * 32 + 14, 5, 5); }
    }, true);
    const matStr = new T.MeshLambertMaterial({ map: asphalt, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const matSteg = new T.MeshLambertMaterial({ map: bohlen, vertexColors: true });
    const matRand = new T.MeshLambertMaterial({ vertexColors: true });
    const TEILE = 12;
    const band = (pf, von, bis, a, b, ya, yb, farbe, mat, nur, uvL = 16) => {
      const pos = [], nor = [], uv = [], col = []; let n = 0;
      for (let i = von; i < bis; i++) {
        if (!nur(i)) continue; const j = pf.idx(i + 1), k = pf.idx(i), c = farbe(k); n++;
        const pk = (q, d, y) => [pf.x[q] - pf.tz[q] * d, pf.y[q] + y, pf.z[q] + pf.tx[q] * d];
        const A = pk(k, a(k), ya), B = pk(k, b(k), yb), C = pk(j, b(j), yb), D = pk(j, a(j), ya), v0 = i * pf.st / uvL, v1 = (i + 1) * pf.st / uvL;
        for (const [q, u, v] of [[A, 0, v0], [B, 1, v0], [C, 1, v1], [A, 0, v0], [C, 1, v1], [D, 0, v1]]) { pos.push(...q); nor.push(0, 1, 0); uv.push(u, v); col.push(c.r, c.g, c.b); }
      }
      if (!n) return; const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
      szene.add(new T.Mesh(g, mat));
    };
    const cStr = new T.Color('#6E7489'), cStr2 = new T.Color('#747A90'), cHolz = new T.Color('#E3A869'), cHolz2 = new T.Color('#D99B5B'), cTun = new T.Color('#4A3F78'), cSchl = new T.Color('#8A5A34'), cSchl2 = new T.Color('#7E5230'), cR1 = new T.Color('#FF7A1A'), cR2 = new T.Color('#FFF6E4'), cLin = new T.Color('#FFF3D6'), cFels = new T.Color('#9A6A58'), tmp = new T.Color();
    for (const pf of alle) {
      const teile = pf === haupt ? TEILE : 1, istH = pf === haupt, y = istH ? .06 : .03;
      for (let t = 0; t < teile; t++) {
        const v = Math.floor(pf.n * t / teile), b = Math.floor(pf.n * (t + 1) / teile), hw = i => pf.hw[i], land = i => pf.art[pf.idx(i)] === 'land' || pf.art[pf.idx(i)] === 'tunnel', steg = i => pf.art[pf.idx(i)] === 'steg', da = i => pf.art[pf.idx(i)] !== 'luecke';
        const fb = i => !istH ? (pf.belag === 'schlamm' ? (i % 4 < 2 ? cSchl : cSchl2) : cFels) : pf.art[i] === 'tunnel' ? cTun : (i >> 2) % 2 ? cStr : cStr2;
        band(pf, v, b, i => -hw(i), hw, y, y, fb, matStr, land);
        band(pf, v, b, i => -hw(i), hw, y, y, i => (i >> 1) % 2 ? cHolz : cHolz2, matSteg, steg, 6);
        if (istH || pf.belag === 'strasse') {
          const s = istH ? .9 : .4;
          for (const q of [-1, 1]) {
            const a = i => q * hw(i), c = i => q * (hw(i) + s), re = q > 0;
            band(pf, v, b, re ? a : c, re ? c : a, y + (re ? .02 : .05), y + (re ? .05 : .02), i => (i >> 1) % 2 ? cR1 : cR2, matRand, land);
            const l0 = i => q * (hw(i) - .55), l1 = i => q * (hw(i) - .3); if (istH) band(pf, v, b, re ? l0 : l1, re ? l1 : l0, y + .025, y + .025, () => cLin, matRand, da);
          }
          if (istH) band(pf, v, b, () => -.14, () => .14, y + .025, y + .025, () => cLin, matRand, i => i % 5 < 2 && da(i));
        }
        for (const q of [-1, 1]) { const a = i => q * (hw(i) - .2), c = i => q * (hw(i) + pf.vg[i] + 2.4), re = q > 0; band(pf, v, b, re ? a : c, re ? c : a, istH ? .0 : -.03, istH ? .0 : -.03, i => tmp.copy(pf.boden[i]).multiplyScalar((i >> 2) % 2 ? .96 : 1.05), matRand, land); }
      }
    }
    // Start-/Ziellinie
    {
      const b = new Bau(), o = haupt.ort(0), w = new T.Color('#fff'), k = new T.Color('#22252F');
      for (let r = 0; r < 3; r++) for (let q = 0; q < 16; q++) { const u = (haupt.hw[0] * 2) / 16, x = o.x + r * 1.1, z = o.z - haupt.hw[0] + q * u; b.viereck([x, o.y + .1, z], [x, o.y + .1, z + u], [x + 1.1, o.y + .1, z + u], [x + 1.1, o.y + .1, z], (r + q) % 2 ? w : k); }
      szene.add(b.netz(matRand));
    }
    // Rampen: aufblasbare Keile mit Pfeilen
    {
      const c1 = new T.Color('#FFD23F'), c2 = new T.Color('#FF4F79'), c3 = new T.Color('#D93A63'), b = new Bau();
      for (const r of rampen) {
        const n = 10; for (let i = 0; i < n; i++) {
          const a = r.s + r.len * i / n, e = r.s + r.len * (i + 1) / n, y0 = r.h * i / n + .1, y1 = r.h * (i + 1) / n + .1, L0 = r.pf.ort(a, r.d - r.b / 2), R0 = r.pf.ort(a, r.d + r.b / 2), L1 = r.pf.ort(e, r.d - r.b / 2), R1 = r.pf.ort(e, r.d + r.b / 2);
          b.viereck([L0.x, L0.y + y0, L0.z], [R0.x, R0.y + y0, R0.z], [R1.x, R1.y + y1, R1.z], [L1.x, L1.y + y1, L1.z], i % 2 ? c1 : c2, [0, .97, 0]);
          b.viereck([L0.x, L0.y - .4, L0.z], [L0.x, L0.y + y0, L0.z], [L1.x, L1.y + y1, L1.z], [L1.x, L1.y - .4, L1.z], c3, [-.7, .3, 0]); b.viereck([R0.x, R0.y + y0, R0.z], [R0.x, R0.y - .4, R0.z], [R1.x, R1.y - .4, R1.z], [R1.x, R1.y + y1, R1.z], c3, [.7, .3, 0]);
          if (i === n - 1) b.viereck([L1.x, L1.y + y1, L1.z], [R1.x, R1.y + y1, R1.z], [R1.x, R1.y - .4, R1.z], [L1.x, L1.y - .4, L1.z], c3, [0, .4, .6]);
        }
      }
      szene.add(b.netz(KR.mattDoppel));
    }
    // Luftpolster-Bande
    {
      const geo = new T.CylinderGeometry(.5, .5, 3.9, 8, 1).rotateX(Math.PI / 2), posten = [[], [], [], [], [], [], [], []], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), fa = ['#FF7A1A', '#FFF6E4', '#17B9A6', '#FFF6E4'].map(c => new T.Color(c)), hz = ['#8C5A2E', '#FFF6E4'].map(c => new T.Color(c));
      const inAnderem = (pf, x, z) => alle.some(o => { if (o === pf) return false; const r = o.such(x, z); return !r.ausserhalb && Math.abs(r.d) < r.wand + (pf === haupt ? .3 : -.2); });
      for (const pf of alle) for (const seite of [-1, 1]) for (let s = 0, k = 0; s < pf.len - 1; s += 4, k++) {
        const i = pf.idx(Math.round(s / pf.st)); if (pf.art[i] === 'luecke' || pf.art[i] === 'tunnel') continue;
        const o = pf.ort(s + 2, seite * (pf.hw[i] + pf.vg[i] + .55)), o2 = pf.ort(s + 4, seite * (pf.hw[i] + pf.vg[i] + .55)); if (inAnderem(pf, o.x, o.z)) continue;
        const o1 = pf.ort(s, seite * (pf.hw[i] + pf.vg[i] + .55)), dl = Math.hypot(o2.x - o1.x, o2.z - o1.z);
        e.set(-Math.atan2(o2.y - o1.y, dl), Math.atan2(o2.x - o1.x, o2.z - o1.z), 0); q.setFromEuler(e);
        posten[pf === haupt ? Math.floor(i / pf.n * 8) : 3].push([new T.Matrix4().compose(new T.Vector3(o.x, o.y + .42, o.z), q, new T.Vector3(1, 1, dl / 3.9 + .02)), pf.art[i] === 'steg' ? hz[k % 2] : fa[k % 4]]);
      }
      for (const li of posten) { if (!li.length) continue; const im = new T.InstancedMesh(geo, new T.MeshLambertMaterial(), li.length); li.forEach(([mm, c], i) => { im.setMatrixAt(i, mm); im.setColorAt(i, c); }); im.computeBoundingSphere(); szene.add(im); }
    }

    const welt = { haupt, kurz, alle, rampen, L, beweglich: [], WASSER };
    KR.kulisse(szene, welt); KR.gegenstaende(szene, welt);
    return welt;
  };

  /* ---------- Aufsammelbares und Turbofelder ---------- */
  KR.gegenstaende = (szene, w) => {
    const H = w.haupt, s = t => H.sBei(t);
    w.wuerfel = []; w.muenzen = []; w.felder = [];
    const ding = (liste, pf, q, d, h) => { const o = pf.ort(q, d); liste.push({ x: o.x, y: o.y + h, z: o.z, y0: o.y + h, x0: o.x, z0: o.z, d, s: pf === H ? ((q % w.L) + w.L) % w.L : misch(pf.s0, pf.s1, q / pf.len), pf, da: true, t: 0, ph: liste.length * .7 }); };
    for (const t of [1.45, 4.35, 8.5, 12.8, 16.6, 19.3, 22.55, 26.3]) for (const d of [-5.4, -1.8, 1.8, 5.4]) ding(w.wuerfel, H, s(t), d, 1.35);
    ding(w.wuerfel, w.kurz[0], w.kurz[0].len * .5, 0, 1.35); ding(w.wuerfel, w.kurz[1], w.kurz[1].len * .5, -1.8, 1.35); ding(w.wuerfel, w.kurz[1], w.kurz[1].len * .5, 1.8, 1.35);
    for (const [t, d, n, wo] of [[.5, -4, 6, 0], [2.6, 3, 6, -.4], [5.72, 0, 6, 0], [7.5, -4, 6, .3], [9.5, 4, 6, 0], [11, 4, 6, 0], [13.5, -3, 6, 0], [15.4, 3.5, 6, -1], [18.6, -3.6, 6, 0], [20.4, 3, 6, 0], [23.6, 3.6, 5, 0], [25.4, -4, 7, 0], [27.3, 4, 6, 0]]) for (let i = 0; i < n; i++) ding(w.muenzen, H, s(t) + i * 3.4, d + wo * i, .8);
    for (const k of w.kurz) for (let i = 0; i < 5; i++) ding(w.muenzen, k, k.len * .22 + i * 3.2, 0, .8);
    for (const [t, d] of [[.95, -5], [5.18, 0], [7.75, 4], [10.9, -4.5], [14.6, 3.5], [16.95, -4], [20.9, -4], [24.1, 0], [27.05, 4.5]]) { const o = H.ort(s(t), d); w.felder.push({ x: o.x, y: o.y, z: o.z, w: o.w, d, s: s(t), pf: H }); }
    { const k = w.kurz[2], q = k.len * .43 - 16, o = k.ort(q, 0); w.felder.push({ x: o.x, y: o.y, z: o.z, w: o.w, d: 0, s: k.s0 + 20, pf: k }); }
    const pfeil = KR.leinwand(128, 256, (c, W, h) => {
      c.fillStyle = '#4A1D00'; c.fillRect(0, 0, W, h); for (let i = 0; i < 2; i++) { const y = i * 128; c.fillStyle = i ? '#FFD23F' : '#FF7A1A'; c.beginPath(); c.moveTo(10, y + 96); c.lineTo(64, y + 26); c.lineTo(118, y + 96); c.lineTo(118, y + 122); c.lineTo(64, y + 60); c.lineTo(10, y + 122); c.fill(); }
    }, true);
    const mat = new T.MeshBasicMaterial({ map: pfeil, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); w.feldTex = pfeil;
    for (const f of w.felder) { const g = new T.PlaneGeometry(4, 6).rotateX(-Math.PI / 2).rotateY(Math.PI), m = new T.Mesh(g, mat), v = f.pf.such(f.x, f.z); m.position.set(f.x, f.y + .13, f.z); m.rotation.order = 'YXZ'; m.rotation.y = f.w; m.rotation.x = -Math.atan(v.steig); szene.add(m); }

    // Überraschungswürfel: Glücksrad-Muster auf jeder Seite
    const tex = KR.leinwand(256, 256, (c, W) => {
      c.fillStyle = '#FF7A1A'; c.fillRect(0, 0, W, W); c.strokeStyle = '#FFF6E4'; c.lineWidth = 16; c.strokeRect(12, 12, W - 24, W - 24);
      const f = ['#FFD23F', '#FF4F79', '#17B9A6', '#FFF6E4', '#FFD23F', '#FF4F79', '#17B9A6', '#FFF6E4'];
      for (let i = 0; i < 8; i++) { c.fillStyle = f[i]; c.beginPath(); c.moveTo(128, 128); c.arc(128, 128, 82, i * Math.PI / 4, (i + 1) * Math.PI / 4); c.fill(); }
      c.fillStyle = '#7A2A00'; c.beginPath(); c.arc(128, 128, 20, 0, 7); c.fill();
    });
    const gW = new T.BoxGeometry(1.55, 1.55, 1.55), mW = new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: .9 });
    w.imWuerfel = new T.InstancedMesh(gW, mW, w.wuerfel.length); w.imWuerfel.frustumCulled = false; szene.add(w.imWuerfel);
    const gm = new Bau().teil(rohr(.62, .62, .16, 18), '#FFC21A', { r: [Math.PI / 2, 0, 0], sch: 0 }).teil(rohr(.44, .44, .2, 18), '#FFE27A', { r: [Math.PI / 2, 0, 0], sch: 0 }).teil(rbox(.16, .52, .24, .05), '#F09A00', { sch: 0 }).geo();
    w.imMuenzen = new T.InstancedMesh(gm, KR.glanz, w.muenzen.length); w.imMuenzen.frustumCulled = false; szene.add(w.imMuenzen);
    // Lichtschein unter den Würfeln
    const sch = KR.leinwand(64, 64, c => { const g = c.createRadialGradient(32, 32, 2, 32, 32, 32); g.addColorStop(0, 'rgba(255,214,120,1)'); g.addColorStop(.4, 'rgba(255,150,40,.45)'); g.addColorStop(1, 'rgba(255,122,26,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    const pg = new T.BufferGeometry(); w.scheinPos = new Float32Array(w.wuerfel.length * 3); w.wuerfel.forEach((q, i) => w.scheinPos.set([q.x, q.y, q.z], i * 3)); pg.setAttribute('position', new T.BufferAttribute(w.scheinPos, 3));
    w.schein = new T.Points(pg, new T.PointsMaterial({ map: sch, size: 5, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); w.schein.frustumCulled = false; szene.add(w.schein);
  };

  /* ---------- Kulisse ---------- */
  KR.kulisse = (szene, w) => {
    const rnd = KR.wuerfel(77), H = w.haupt, z = (a, b) => a + rnd() * (b - a), wahl = a => a[Math.floor(rnd() * a.length)], hier = (m, x, y, q, ry = 0, s = 1) => { m.position.set(x, y, q); m.rotation.y = ry; m.scale.setScalar(s); szene.add(m); return m; };
    // Himmel
    const himmel = new T.Mesh(new T.SphereGeometry(800, 24, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;void main(){float h=clamp(p.y,0.,1.);vec3 a=vec3(1.,.9,.72),b=vec3(.45,.82,.95),c=vec3(.10,.50,.86);vec3 f=mix(a,b,smoothstep(0.,.16,h));f=mix(f,c,smoothstep(.12,.75,h));vec3 so=normalize(vec3(-.55,.5,.45));float d=max(0.,dot(normalize(p),so));f+=vec3(1.,.8,.45)*(pow(d,220.)*1.3+pow(d,14.)*.22);gl_FragColor=vec4(f,1.);}` }));
    himmel.renderOrder = -10; szene.add(himmel); w.himmel = himmel;
    // Meer
    w.meer = new T.Mesh(new T.PlaneGeometry(1800, 1800, 1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 w;varying float e;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 v=viewMatrix*q;e=-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: `uniform float t;varying vec3 w;varying float e;void main(){vec2 p=w.xz*.16;float a=sin(p.x+t*.9+sin(p.y*1.3+t*.5)*1.4)+sin(p.y*1.15-t*.7+sin(p.x*.8-t*.35)*1.6);float n=smoothstep(1.25,1.5,a)*(1.-smoothstep(60.,260.,e));vec3 c=mix(vec3(.03,.50,.60),vec3(.08,.68,.70),a*.25+.5);c=mix(c,vec3(.85,1.,.97),n*.65);c=mix(c,vec3(.62,.87,.93),smoothstep(120.,640.,e));gl_FragColor=vec4(c,1.);}` }));
    w.meer.position.y = w.WASSER; szene.add(w.meer);

    // Bauteile für Instanzen
    const baum = new Bau().teil(rohr(.28, .42, 2.4, 7), '#8A5230', { o: [0, 1.2, 0] }).teil(kugel(1.7, 9, 7), '#FFFFFF', { o: [0, 3.6, 0], s: [1, .95, 1], sch: .4 }).teil(kugel(1.15, 8, 6), '#FFFFFF', { o: [1, 2.9, .4], sch: .4 }).teil(kugel(1.1, 8, 6), '#F4FFE8', { o: [-.8, 4.5, -.4], sch: .35 }).geo();
    const palme = new Bau(); for (let i = 0; i < 6; i++) palme.teil(rohr(.2, .28, 1.05, 7), i % 2 ? '#B57A42' : '#A2683A', { o: [Math.sin(i * .16) * i * .22, .5 + i * .95, 0], r: [0, 0, -i * .07] });
    for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7; for (let k = 0; k < 3; k++) palme.teil(kugel(.6, 6, 4), k ? '#3FAE4E' : '#57C255', { o: [.95 + Math.cos(a) * (.5 + k * .8), 5.95 - k * k * .28, Math.sin(a) * (.5 + k * .8)], r: [0, -a, -k * .35], s: [.95, .16, .42] }); }
    palme.teil(kugel(.24, 7, 6), '#FF7A1A', { o: [.75, 5.6, .25] }).teil(kugel(.24, 7, 6), '#FF7A1A', { o: [1.15, 5.55, -.2] });
    const blume = new Bau().teil(rohr(.22, .34, 6, 7), '#3E9B3A', { o: [0, 3, 0] }).teil(kugel(.9, 7, 5), '#4FB546', { o: [.9, 1.6, 0], s: [1.1, .22, .6], r: [0, 0, .5] }).teil(kugel(.9, 7, 5), '#4FB546', { o: [-.9, 2.4, 0], s: [1.1, .22, .6], r: [0, 0, -.5] });
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; blume.teil(kugel(.95, 8, 6), '#FFFFFF', { o: [Math.cos(a) * 1.5, 6.2 + Math.sin(a) * 1.35, .28 + Math.sin(a) * .1], s: [.95, .85, .28] }); }
    blume.teil(kugel(.95, 10, 8), '#FFC21A', { o: [0, 6.2, .5], s: [1, 1, .55] }).teil(kugel(.13, 6, 5), '#3A2010', { o: [-.3, 6.4, 1], sch: 0 }).teil(kugel(.13, 6, 5), '#3A2010', { o: [.3, 6.4, 1], sch: 0 }).teil(new T.TorusGeometry(.3, .06, 5, 8, Math.PI), '#3A2010', { o: [0, 6.12, 1], r: [0, 0, Math.PI], sch: 0 });
    const saeule = new Bau(); ['#E8925A', '#F7C88A', '#D9743F', '#F2B173', '#E8925A', '#C9622F'].forEach((c, i) => saeule.teil(rohr(2.3 - i * .26 + (i % 2) * .22, 2.6 - i * .26, 1.7, 9), c, { o: [Math.sin(i) * .15, .8 + i * 1.65, 0], r: [0, i * .5, 0] }));
    const busch = new Bau().teil(kugel(1, 8, 6), '#FFFFFF', { o: [0, .5, 0], s: [1.1, .8, 1], sch: .4 }).teil(kugel(.7, 7, 5), '#FFFFFF', { o: [.8, .35, .3], sch: .4 });
    const setze = (geo, liste, doppel) => { if (!liste.length) return; // nach Gegend bündeln, damit unsichtbare Teile wegfallen
      const eimer = {}; for (const q of liste) (eimer[(q[0] > 0 ? 1 : 0) + (q[2] > 0 ? 2 : 0)] ||= []).push(q);
      for (const li of Object.values(eimer)) { const im = new T.InstancedMesh(geo, doppel ? KR.mattDoppel : KR.matt, li.length), m = new T.Matrix4(), c = new T.Color(); li.forEach(([x, y, q, s, r, f], i) => { m.makeRotationY(r).scale(new T.Vector3(s, s, s)).setPosition(x, y, q); im.setMatrixAt(i, m); im.setColorAt(i, c.set(f || '#fff')); }); im.computeBoundingSphere(); szene.add(im); } };
    const L = { baum: [], palme: [], blume: [], saeule: [], busch: [] }, gruen = ['#5DB83B', '#7CCB45', '#46A544', '#98D14E'], rot = ['#F0842C', '#E8B02E', '#D9552F', '#F2C84B'], bunt = ['#FF5E8A', '#FF9A3D', '#FFF0F5', '#B77BFF', '#FFE14D', '#5EC8FF'];
    const frei = [[20, 143, 34], [-62, 140, 30], [62, 226, 20]];
    for (let i = 0; i < 1500; i++) {
      const x = z(-320, 300), q = z(-250, 250), h = KR.gelaende(x, q); if (h < -.6) continue; const ab = KR.abstand(x, q); if (ab < 5 || ab > 62) continue; if (frei.some(f => Math.hypot(x - f[0], q - f[1]) < f[2])) continue;
      const n = H.such(x, q), t = H.t[n.i], r = rnd(), dreh = Math.atan2(H.x[n.i] - x, H.z[n.i] - q);
      if (h < 1.2 || t > 2.8 && t < 7.6) { if (r < .4 && ab > 5) L.palme.push([x, h - .1, q, z(.9, 1.45), z(0, 6)]); }
      else if (t < 13) { if (t > 7.6 && r < .3) { if (ab > 7) L.saeule.push([x, h - .5, q, z(.7, 1.5), z(0, 6)]); } else if (r < (t > 7.6 ? .4 : .5)) L.baum.push([x, h - .2, q, z(.9, 1.6), z(0, 6), wahl(t > 7.6 ? rot : gruen)]); }
      else if (t > 16.8 && t < 21.8) { if (r < .5) L.blume.push([x, h - .2, q, z(.65, 1.55), dreh + z(-.4, .4), wahl(bunt)]); else if (r < .7) L.busch.push([x, h, q, z(.8, 1.6), z(0, 6), wahl(gruen)]); }
      else if (t >= 21.8 && t < 26) { if (r < .5) L.baum.push([x, h - .2, q, z(.9, 1.7), z(0, 6), wahl(rot)]); else if (r < .6) L.busch.push([x, h, q, z(.8, 1.5), z(0, 6), wahl(rot)]); }
      else if (r < .42) L.baum.push([x, h - .2, q, z(.9, 1.6), z(0, 6), wahl(gruen)]); else if (r < .55) L.busch.push([x, h, q, z(.8, 1.4), z(0, 6), wahl(gruen)]);
    }
    setze(baum, L.baum); setze(palme.geo(), L.palme); setze(blume.geo(), L.blume); setze(saeule.geo(), L.saeule); setze(busch.geo(), L.busch);

    // Riesenrad
    {
      const g = new T.Group(), rad = new Bau(), R = 19, f = ['#FF7A1A', '#FFD23F', '#17B9A6', '#FF4F79'];
      for (const q of [-1.6, 1.6]) { rad.teil(new T.TorusGeometry(R, .32, 6, 40), '#FFF6E4', { o: [0, 0, q] }).teil(new T.TorusGeometry(R * .55, .2, 5, 28), '#FF7A1A', { o: [0, 0, q] }); for (let i = 0; i < 12; i++) rad.teil(rbox(.26, R, .26, .05), i % 2 ? '#FF4F79' : '#FFF6E4', { o: [Math.cos(i * Math.PI / 6) * R / 2, Math.sin(i * Math.PI / 6) * R / 2, q], r: [0, 0, i * Math.PI / 6 - Math.PI / 2], sch: 0 }); }
      rad.teil(rohr(1.4, 1.4, 4.4, 14), '#FFD23F', { r: [Math.PI / 2, 0, 0] }); const rn = rad.netz(); rn.position.y = 23; g.add(rn);
      const go = [], gg = f.map(c => new Bau().teil(rohr(1.5, 1.1, 1.5, 12), c, { o: [0, -2.4, 0] }).teil(rohr(.1, 1.8, 1, 12), '#FFF6E4', { o: [0, -.3, 0] }).teil(rohr(.08, .08, 2, 5), '#FFF6E4', { o: [1.1, -1.3, 0] }).teil(rohr(.08, .08, 2, 5), '#FFF6E4', { o: [-1.1, -1.3, 0] }).geo());
      for (let i = 0; i < 12; i++) { const m = new T.Mesh(gg[i % 4], KR.matt); g.add(m); go.push(m); }
      const st = new Bau(); for (const q of [-3, 3]) for (const s of [-1, 1]) st.teil(rohr(.45, .6, 25, 8), '#17B9A6', { o: [s * 5, 11.4, q], r: [0, 0, s * .42] }); st.teil(rbox(18, 1.2, 10, .4), '#FFD23F', { o: [0, .4, 0] }); g.add(st.netz());
      hier(g, 20, .4, 143, 0); w.beweglich.push(t => { rn.rotation.z = t * .12; go.forEach((m, i) => { const a = t * .12 + i * Math.PI / 6; m.position.set(Math.cos(a) * R, 23 + Math.sin(a) * R, 0); }); });
    }
    // Zelte & Buden
    const zelt = (x, q, r, c1, c2) => {
      const b = new Bau(), n = 12; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, s = Math.PI * 2 / n; b.teil(new T.CylinderGeometry(r, r, r * .75, 2, 1, true, a, s), i % 2 ? c1 : c2, { o: [0, r * .37, 0] }).teil(new T.CylinderGeometry(.05, r * 1.15, r * .8, 2, 1, true, a, s), i % 2 ? c1 : c2, { o: [0, r * 1.14, 0] }); }
      b.teil(rohr(.08, .08, r * .5, 5), '#FFF6E4', { o: [0, r * 1.7, 0] }).teil(rbox(r * .35, r * .18, .06, .02), '#FFD23F', { o: [r * .18, r * 1.85, 0] }); hier(b.netz(KR.mattDoppel), x, KR.gelaende(x, q) - .3, q, rnd() * 6);
    };
    zelt(-6, 226, 7, '#FF7A1A', '#FFF6E4'); zelt(120, 222, 8, '#17B9A6', '#FFF6E4'); zelt(150, 146, 7, '#FF4F79', '#FFF6E4'); zelt(85, 148, 5, '#FFD23F', '#FF7A1A'); zelt(-120, 226, 7, '#FF4F79', '#FFD23F'); zelt(-105, 128, 6, '#17B9A6', '#FFD23F'); zelt(95, 125, 4.5, '#FF7A1A', '#FFF6E4');
    // Startbogen mit Ampel
    {
      const o = H.ort(0), b = new Bau(), hw = H.hw[0] + 2.4; for (const s of [-1, 1]) { b.teil(rohr(1, 1.2, 8.5, 12), '#FF7A1A', { o: [0, 4.2, s * hw] }); for (let i = 0; i < 4; i++) b.teil(rohr(1.13, 1.16, .9, 12), '#FFF6E4', { o: [0, 1.2 + i * 2, s * hw] }); b.teil(kugel(1.5, 12, 9), '#FFD23F', { o: [0, 9, s * hw] }); }
      b.teil(rbox(1.5, 3, hw * 2 + 1, .7), '#FF7A1A', { o: [0, 9.2, 0] }); hier(b.netz(), o.x, o.y, o.z);
      const schrift = KR.leinwand(1024, 128, (c, W, h) => { c.fillStyle = '#FFF6E4'; c.fillRect(0, 0, W, h); c.fillStyle = '#B63E00'; c.font = '900 92px "Lilita One","Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('KARTRAUSCH', W / 2, h / 2 + 6, 900); });
      w.bannerNeu = () => { const c = schrift.image.getContext('2d'); c.fillStyle = '#FFF6E4'; c.fillRect(0, 0, 1024, 128); c.fillStyle = '#B63E00'; c.font = '92px "Lilita One","Arial Black",sans-serif'; c.fillText('KARTRAUSCH', 512, 70, 900); schrift.needsUpdate = true; };
      for (const s of [-1, 1]) hier(new T.Mesh(new T.PlaneGeometry(17, 2.1), new T.MeshBasicMaterial({ map: schrift })), o.x + s * .8, o.y + 9.2, o.z, s * Math.PI / 2);
      const kasten = new Bau().teil(rbox(.6, 1.7, 5.4, .3), '#2A2140', { o: [0, 6.6, 0] }); hier(kasten.netz(), o.x - .5, o.y, o.z);
      w.ampel = [-1.6, 0, 1.6].map(q => { const m = new T.Mesh(kugel(.62, 14, 10), new T.MeshBasicMaterial({ color: '#4A3B66' })); m.position.set(o.x - .9, o.y + 6.6, o.z + q); szene.add(m); return m; });
    }
    // Tribünen mit Publikum
    {
      const b = new Bau(), li = [[], []]; for (const [x0, zz, s] of [[-85, 174.5, -1], [-38, 174.5, -1], [28, 206.5, 1], [-60, 206.5, 1]]) for (let r = 0; r < 4; r++) { const q = zz + s * r * 1.7, y = KR.gelaende(x0, zz) + .2 + r * .95; b.teil(rbox(28, 1.1, 1.8, .15), r % 2 ? '#FFF6E4' : '#17B9A6', { o: [x0, y, q] }); for (let i = 0; i < 15; i++) li[(i + r) % 2].push([x0 - 13 + i * 1.86 + z(-.25, .25), y + 1.05, q, wahl(['#FF7A1A', '#FFD23F', '#FF4F79', '#5EC8FF', '#B77BFF', '#7CCB45'])]); }
      szene.add(b.netz()); const g = new Bau().teil(kapsel(.38, .5, 8), '#FFFFFF').teil(kugel(.33, 8, 7), '#FFE0BD', { o: [0, .75, 0] }).geo();
      const ims = li.map(l => { const im = new T.InstancedMesh(g, KR.matt, l.length), m = new T.Matrix4(), c = new T.Color(); l.forEach(([x, y, q, f], i) => { im.setMatrixAt(i, m.makeTranslation(x, y, q)); im.setColorAt(i, c.set(f)); }); im.computeBoundingSphere(); szene.add(im); return im; });
      w.beweglich.push(t => { ims[0].position.y = Math.abs(Math.sin(t * 5)) * .35; ims[1].position.y = Math.abs(Math.cos(t * 5)) * .35; });
    }
    // Geisterbahn-Tunnel
    {
      const von = H.sBei(14.72), bis = H.sBei(16.3), b = new Bau(), n = 10, neon = new Bau(), f1 = new T.Color('#FF4F79'), f2 = new T.Color('#FFF6E4'), d1 = new T.Color('#2E2358'), d2 = new T.Color('#3A2C6E'), nf = ['#FF7A1A', '#19E3C5', '#FFD23F', '#FF4F9A'];
      const pkt = (s, a, r) => { const o = H.ort(s), R = o.hw + 1.2 + r; return [o.x - o.tz * Math.cos(a) * R, o.y - .4 + Math.sin(a) * R * .92, o.z + o.tx * Math.cos(a) * R]; };
      let k = 0; for (let s = von; s < bis; s += 4, k++) for (let i = 0; i < n; i++) { const a = Math.PI * i / n, e = Math.PI * (i + 1) / n, m = (a + e) / 2, nr = [Math.cos(m) * .3, Math.sin(m), .2]; b.viereck(pkt(s, a, .7), pkt(s, e, .7), pkt(s + 4, e, .7), pkt(s + 4, a, .7), (i + k) % 2 ? f1 : f2, nr); b.viereck(pkt(s, e, 0), pkt(s, a, 0), pkt(s + 4, a, 0), pkt(s + 4, e, 0), (i + (k >> 1)) % 2 ? d1 : d2, [0, 1, 0]); }
      szene.add(b.netz(KR.mattDoppel)); k = 0;
      for (let s = von + 6; s < bis - 3; s += 10, k++) { const c = new T.Color(nf[k % 4]); for (let i = 0; i < 16; i++) { const a = Math.PI * i / 16, e = Math.PI * (i + 1) / 16; neon.viereck(pkt(s, a, -.05), pkt(s, e, -.05), pkt(s + .6, e, -.05), pkt(s + .6, a, -.05), c); } }
      szene.add(neon.netz(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
      for (const [s, dreh] of [[von, Math.PI], [bis, 0]]) { // freundliches Gespenst über dem Eingang
        const o = H.ort(s), g = new Bau(), R = o.hw + 1.9; for (let i = 0; i < 14; i++) { const a = Math.PI * i / 13; g.teil(kugel(1.25, 9, 7), i % 2 ? '#FFD23F' : '#FF7A1A', { o: [Math.cos(a) * R, Math.sin(a) * R * .92 - .4, 0] }); }
        g.teil(kugel(2.9, 16, 12), '#FFFFFF', { o: [0, R * .92 + 2.1, 0], s: [1, 1.1, .7] }).teil(kugel(.55, 9, 8), '#2A2140', { o: [-.95, R * .92 + 2.8, 1.75], s: [.8, 1.2, .5], sch: 0 }).teil(kugel(.55, 9, 8), '#2A2140', { o: [.95, R * .92 + 2.8, 1.75], s: [.8, 1.2, .5], sch: 0 }).teil(kugel(.75, 9, 8), '#FF4F79', { o: [0, R * .92 + 1.4, 1.75], s: [1.2, .8, .5], sch: 0 }); for (const q of [-1, 1]) g.teil(kapsel(.6, 1.7), '#FFFFFF', { o: [q * 3, R * .92 + 2.3, .3], r: [0, 0, -q * .8] });
        hier(g.netz(), o.x, o.y, o.z, o.w + dreh);
      }
    }
    // Leuchtturm, Windmühle, Quietscheente, Schiffe
    {
      const b = new Bau(); for (let i = 0; i < 6; i++) b.teil(rohr(3.4 - i * .32, 3.72 - i * .32, 3.6, 16), i % 2 ? '#FFF6E4' : '#FF4F79', { o: [0, 1.8 + i * 3.6, 0] }); b.teil(rohr(2.6, 2.6, .5, 16), '#2A2140', { o: [0, 21.8, 0] }).teil(rohr(1.3, 1.3, 2.6, 12), '#FFE27A', { o: [0, 23.2, 0], sch: 0 }).teil(rohr(.1, 2.1, 1.9, 14), '#FF7A1A', { o: [0, 25.4, 0] }).teil(kugel(7, 12, 8), '#D9B27A', { o: [0, -4, 0], s: [1.3, .8, 1.2] }); hier(b.netz(), 306, 0, -92);
      const m = new T.Group(), k = new Bau().teil(rohr(2.4, 3.6, 11, 12), '#FFF6E4', { o: [0, 5.5, 0] }).teil(rohr(.2, 3, 3, 12), '#FF7A1A', { o: [0, 12.4, 0] }).teil(rbox(1.5, 2.6, .5, .3), '#8A5230', { o: [0, 1.4, 3.4] }).teil(kugel(.6), '#5EC8FF', { o: [0, 7, 2.9], s: [1, 1, .3] }).netz(), fl = new Bau(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; fl.teil(rbox(1.7, 6.5, .16, .05), i % 2 ? '#FF4F79' : '#FFD23F', { o: [Math.cos(a) * 4.4, Math.sin(a) * 4.4, 0], r: [0, 0, a - Math.PI / 2 + .0] }); } fl.teil(kugel(.7), '#2A2140'); const fn = fl.netz(); fn.position.set(0, 10.4, 3.6); m.add(k, fn); hier(m, -142, KR.gelaende(-142, -108) - .5, -108, .9); w.beweglich.push(t => { fn.rotation.z = t * .8; });
      const en = new Bau().teil(kugel(2.6, 16, 12), '#FFD23F', { s: [1, .75, 1.3] }).teil(kugel(1.6, 16, 12), '#FFD23F', { o: [0, 2.5, 1.7] }).teil(kugel(.7), '#FF7A1A', { o: [0, 2.3, 3.2], s: [1.2, .35, 1] }).teil(kugel(.28), '#2A2140', { o: [-.75, 3, 2.95], sch: 0 }).teil(kugel(.28), '#2A2140', { o: [.75, 3, 2.95], sch: 0 }).teil(kugel(1), '#FFD23F', { o: [0, .9, -3], s: [.8, .6, 1], r: [.6, 0, 0] }).netz(), tm = KR.teichMitte; en.scale.setScalar(1.05); szene.add(en); w.beweglich.push(t => { en.position.set(tm.x - 11.5, w.WASSER + .7 + Math.sin(t * 1.6) * .2, tm.z + 1); en.rotation.set(Math.sin(t * 1.3) * .06, 1.5 + Math.sin(t * .3) * .5, Math.cos(t * 1.1) * .06); });
      const sf = (c, x, q, v) => { const s = new Bau().teil(kugel(3, 12, 8), c, { s: [1, .55, 2.2] }).teil(rohr(.15, .15, 9, 6), '#8A5230', { o: [0, 5, 0] }).teil(new T.ConeGeometry(3.6, 7.5, 3), '#FFF6E4', { o: [0, 5.8, 1.2], s: [.08, 1, 1] }).netz(); szene.add(s); w.beweglich.push(t => { const a = t * v; s.position.set(x + Math.cos(a) * 26, w.WASSER + .5 + Math.sin(t + x) * .3, q + Math.sin(a) * 40); s.rotation.set(0, -a, Math.sin(t * .9 + q) * .08); }); };
      sf('#FF7A1A', 345, 20, .06); sf('#17B9A6', 335, 130, -.05); sf('#FF4F79', -360, -60, .05);
    }
    // Heißluftballons und Wolken
    for (const [x, y, q, c1, c2] of [[-30, 74, 60, '#FF7A1A', '#FFF6E4'], [170, 86, -60, '#17B9A6', '#FFD23F'], [-150, 80, -20, '#FF4F79', '#FFF6E4'], [120, 70, 110, '#FFD23F', '#FF4F79'], [-230, 92, 180, '#5EC8FF', '#FFF6E4']]) {
      const b = new Bau(), n = 12; for (let i = 0; i < n; i++) b.teil(new T.SphereGeometry(7, 2, 10, i / n * Math.PI * 2, Math.PI * 2 / n), i % 2 ? c1 : c2, { s: [1, 1.15, 1] }); b.teil(rbox(2.2, 1.7, 2.2, .3), '#9A6236', { o: [0, -11, 0] }); for (const a of [-1, 1]) for (const e of [-1, 1]) b.teil(rohr(.06, .06, 4, 4), '#FFF6E4', { o: [a * 1.2, -8.6, e * 1.2] }); const m = b.netz(); szene.add(m); w.beweglich.push(t => { m.position.set(x + Math.sin(t * .05 + q) * 20, y + Math.sin(t * .4 + x) * 2, q + Math.cos(t * .04 + x) * 20); });
    }
    {
      const b = new Bau(); for (let i = 0; i < 26; i++) { const a = z(0, 6.28), r = z(330, 620), x = Math.cos(a) * r, q = Math.sin(a) * r, y = z(90, 190); for (let k = 0; k < 5; k++) b.teil(kugel(z(12, 24), 8, 6), '#FFFFFF', { o: [x + (k - 2) * 15, y + z(-4, 5) - Math.abs(k - 2) * 3, q + z(-7, 7)], s: [1.2, .62, 1], sch: .12 }); }
      const m = b.netz(new T.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: .92 })); szene.add(m); w.beweglich.push(t => { m.rotation.y = t * .003; });
    }
    // Kurvenschilder und Werbebanden
    {
      const tex = KR.leinwand(256, 128, c => { c.fillStyle = '#FFF6E4'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#FF7A1A'; for (let i = 0; i < 3; i++) { const x = 20 + i * 76; c.beginPath(); c.moveTo(x, 18); c.lineTo(x + 34, 18); c.lineTo(x + 66, 64); c.lineTo(x + 34, 110); c.lineTo(x, 110); c.lineTo(x + 32, 64); c.fill(); } }), mm = new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }), g = new T.PlaneGeometry(5, 2.4), li = []; let letzte = -99;
      for (let i = 0; i < H.n; i += 3) if (Math.abs(H.kr[i]) > .0135 && i - letzte > 9 && H.art[i] === 'land') { letzte = i; const re = H.kr[i] > 0, o = H.ort(i * H.st, (re ? -1 : 1) * (H.hw[i] + H.vg[i] + 2.2)); if (w.kurz.some(k => { const r = k.such(o.x, o.z); return Math.abs(r.d) < r.wand + 3 && !r.ausserhalb; })) continue; li.push([o, re]); }
      const im = new T.InstancedMesh(g, mm, li.length), m = new T.Matrix4(); li.forEach(([o, re], i) => { m.makeRotationY(o.w + Math.PI).scale(new T.Vector3(re ? 1 : -1, 1, 1)).setPosition(o.x, o.y + 2.2, o.z); im.setMatrixAt(i, m); }); im.computeBoundingSphere(); szene.add(im);
      const wt = KR.leinwand(1024, 160, (c, W, h) => { c.fillStyle = '#2A2140'; c.fillRect(0, 0, W, h); c.fillStyle = '#FF7A1A'; c.fillRect(0, h - 18, W, 18); c.fillStyle = '#FFF6E4'; c.font = '900 84px "Arial Black",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Fast-Shift_J Studios', W / 2, h / 2 - 6, 940); });
      const wm = new T.MeshBasicMaterial({ map: wt, side: T.DoubleSide }); for (const [t, s] of [[.75, -1], [2.05, 1], [27.5, -1], [13.6, 1], [22.4, 1], [8.7, 1]]) { const o = H.ort(H.sBei(t)); const q = H.ort(H.sBei(t), s * (o.hw + H.vg[o.i] + 1.8)); hier(new T.Mesh(new T.PlaneGeometry(13, 2), wm), q.x, q.y + 1.9, q.z, o.w + (s > 0 ? 1 : -1) * Math.PI / 2); }
    }
    // Schilder an den Abkürzungen
    for (const k of w.kurz) { const o = k.ort(16, k.hw[5] + 2), b = new Bau().teil(rohr(.14, .14, 3, 6), '#8A5230', { o: [0, 1.5, 0] }).teil(kugel(1, 12, 9), '#FFD23F', { o: [0, 3.5, 0], s: [1, 1, .45] }).teil(kugel(.16), '#2A2140', { o: [-.32, 3.7, -.42], sch: 0 }).teil(rbox(.5, .12, .1, .04), '#2A2140', { o: [.32, 3.7, -.42], sch: 0 }).teil(new T.TorusGeometry(.42, .08, 6, 10, Math.PI), '#2A2140', { o: [0, 3.45, -.42], r: [0, 0, Math.PI], sch: 0 }); hier(b.netz(), o.x, o.y, o.z, o.w); }
    // Stegpfosten
    { const li = []; for (let i = 0; i < H.n; i += 5) if (H.art[i] === 'steg') for (const s of [-1, 1]) li.push(H.ort(i * H.st, s * (H.hw[i] + .1))); const im = new T.InstancedMesh(rohr(.4, .4, 7, 8), new T.MeshLambertMaterial({ color: '#8A5230' }), li.length), m = new T.Matrix4(); li.forEach((o, i) => im.setMatrixAt(i, m.makeTranslation(o.x, o.y - 3.3, o.z))); im.computeBoundingSphere(); szene.add(im); }
    // Siegerpodest
    {
      const b = new Bau().teil(rohr(13, 14, .7, 32), '#FFF6E4', { o: [0, .2, 0] }).teil(rohr(11.6, 11.6, .1, 32), '#17B9A6', { o: [0, .6, 0], sch: 0 }), nr = [[0, 2.6, '#FF7A1A'], [-4.4, 1.7, '#FFD23F'], [4.4, 1.1, '#FF4F79']]; for (const [x, h, c] of nr) b.teil(rbox(4.1, h, 4.4, .25), c, { o: [x, .6 + h / 2, 0] });
      for (let i = 0; i < 7; i++) b.teil(rbox(3.4, 9, .4, .1), i % 2 ? '#FFF6E4' : '#FF7A1A', { o: [(i - 3) * 3.3, 5, -7 + Math.abs(i - 3) * .7], r: [0, -(i - 3) * .16, 0] }); hier(b.netz(), -62, 1, 140);
      w.podest = { x: -62, y: 1, z: 140, platz: nr.map(([x, h]) => [x, .6 + h]) };
      nr.forEach(([x, h], i) => { const t = KR.leinwand(128, 128, c => { c.fillStyle = '#FFF6E4'; c.font = '900 104px "Arial Black",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, 64, 70); }); hier(new T.Mesh(new T.PlaneGeometry(1.1, 1.1), new T.MeshBasicMaterial({ map: t, transparent: true })), -62 + x, 1.65 + h / 2, 142.23); });
    }
  };
}
