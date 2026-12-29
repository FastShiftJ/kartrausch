'use strict';
/* Streckenbau: aus einer Beschreibung (KR.STRECKEN) werden Fahrbahn, Abkürzungen, Gelände, Banden und Gegenstände.
   Die Strecken selbst stehen in rummelinsel.js und sahnegipfel.js. Jede baut in ihre eigene Gruppe, damit beim Wechsel
   nur eine sichtbar ist. */
{
  const T = THREE, { klemme, misch, weich, rauschen, Bau, rbox, kugel, rohr, kapsel } = KR;
  const SCHRITT = 2, WASSER = -1.5;
  KR.WASSER = WASSER;

  const F = { wiese: '#6FC23C', sand: '#F6D58A', holz: '#C98A4B', fels: '#E58A4E', blumen: '#86CF4A', herbst: '#C9B23B', nacht: '#5C4A86', sahne: '#F6EAF4', minze: '#A9E5CE', erdbeer: '#F7A9C1', blaubeer: '#A9BDF0', schoko: '#7A4B34', eis: '#BFE6F7' };
  KR.STRECKEN = [];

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

  const p = KR.punkt = (x, z, y, hw, vg, b, art) => ({ x, z, y, hw, vg, b, art });

  KR.baueStrecke = (buehne, def = KR.STRECKEN[0]) => {
    const szene = new T.Group(); buehne.add(szene); const haupt = new Pfad(def.punkte, true), L = haupt.len;
    const ort = t => haupt.ort(haupt.sBei(t));
    const abk = (name, t0, t1, mitte, hw, vg, b, belag, wurzel) => {
      const a = ort(t0), e = ort(t1), pk = [p(a.x, a.z, a.y, hw, vg, b), ...mitte.map(m => p(m[0], m[1], m[2], hw, vg, b)), p(e.x, e.z, e.y, hw, vg, b)];
      const f = new Pfad(pk, false); f.name = name; f.belag = belag; f.s0 = haupt.sBei(t0); f.s1 = haupt.sBei(t1); f.wahl = wurzel; return f;
    };
    const kurz = def.kurz.map(q => abk(...q)), alle = [haupt, ...kurz];

    // Rampen, Lücken
    const rampen = [], luecke = (pf, s, len) => { for (let i = 0; i <= pf.n; i++) { const q = i * pf.st; if (q >= s && q < s + len) pf.art[i] = 'luecke'; } return s; };
    const rampe = (pf, s, len, h, d, b) => rampen.push({ pf, s, len, h, d, b });
    const merk = def.spruenge({ haupt, kurz, luecke, rampe }) || {};

    /* ---------- Gelände ---------- */
    const landpkt = [], wasserpkt = [], brueckenpkt = [];
    for (const f of alle) for (let i = 0; i < f.anz; i += 2) (f.art[i] === 'bruecke' ? brueckenpkt : f.art[i] === 'steg' || f.art[i] === 'luecke' ? wasserpkt : landpkt).push([f.x[i], f.z[i], f.y[i], f.hw[i] + f.vg[i], f.boden[i]]);
    const eben = def.eben, natur = def.natur, { X0, Z0, NX, NZ } = def.raster, GR = 5;
    KR.abstand = (x, z) => { let b = 1e9; for (const q of landpkt) { const d = Math.hypot(x - q[0], z - q[1]) - q[3]; if (d < b) b = d; } for (const l of [wasserpkt, brueckenpkt]) for (const q of l) { const d = Math.hypot(x - q[0], z - q[1]) - q[3]; if (d < b) b = d; } return b; };
    const farbe0 = new T.Color(F[def.grund]), hoehe = new Float32Array((NX + 1) * (NZ + 1)), gf = [];
    for (let iz = 0; iz <= NZ; iz++) for (let ix = 0; ix <= NX; ix++) {
      const x = X0 + ix * GR, z = Z0 + iz * GR; let b = 1e9, bq = null, gw = 0, hs = 0, hg = 0; const c = new T.Color(0, 0, 0);
      for (const q of landpkt) { const d = Math.hypot(x - q[0], z - q[1]) - q[3]; if (d < b) { b = d; bq = q; } if (def.sanft) { const w = 1 / (.6 + Math.max(0, d)) ** 3; hg += w; hs += w * q[2]; } if (d < 90) { const w = 1 / (9 + Math.max(0, d)) ** 3; gw += w; c.r += q[4].r * w; c.g += q[4].g * w; c.b += q[4].b * w; } }
      if (gw) c.multiplyScalar(1 / gw); else c.copy(farbe0);
      let h = misch((def.sanft ? hs / hg : bq[2]) - .5, natur(x, z), weich(7, 42, b));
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
      const g = new T.BufferGeometry(), po = [], fa = [], ix = [], [sand, nass, fels] = def.farben.map(q => new T.Color(q)), c = new T.Color();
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
    const matEis = def.belag.eis && new T.MeshPhongMaterial({ map: KR.eisbild(), vertexColors: true, shininess: 45, specular: 0x2A3A4C, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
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
    const b_ = def.belag, [cStr, cStr2, cHolz, cHolz2, cTun, cSchl, cSchl2, cR1, cR2, cEis, cEis2] = [...b_.strasse, ...b_.steg, b_.tunnel, ...b_.schlamm, ...b_.rand, ...(b_.eis || b_.strasse)].map(q => new T.Color(q)), cLin = new T.Color('#FFF3D6'), cFels = new T.Color('#9A6A58'), tmp = new T.Color();
    for (const pf of alle) {
      const teile = pf === haupt ? TEILE : 1, istH = pf === haupt, y = istH ? .06 : .03;
      for (let t = 0; t < teile; t++) {
        const v = Math.floor(pf.n * t / teile), b = Math.floor(pf.n * (t + 1) / teile), hw = i => pf.hw[i], art = i => pf.art[pf.idx(i)], land = i => art(i) === 'land' || art(i) === 'tunnel', eis = i => art(i) === 'eis', fest = i => land(i) || eis(i), steg = i => art(i) === 'steg' || art(i) === 'bruecke', da = i => pf.art[pf.idx(i)] !== 'luecke';
        const fb = i => !istH ? (pf.belag === 'schlamm' ? (i % 4 < 2 ? cSchl : cSchl2) : cFels) : pf.art[i] === 'tunnel' ? cTun : (i >> 2) % 2 ? cStr : cStr2;
        band(pf, v, b, i => -hw(i), hw, y, y, fb, matStr, land); band(pf, v, b, i => -hw(i), hw, y, y, i => (i >> 2) % 2 ? cEis : cEis2, matEis, eis, 24);
        band(pf, v, b, i => -hw(i), hw, y, y, i => (i >> 1) % 2 ? cHolz : cHolz2, matSteg, steg, 6);
        if (istH || pf.belag === 'strasse') {
          const s = istH ? .9 : .4;
          for (const q of [-1, 1]) {
            const a = i => q * hw(i), c = i => q * (hw(i) + s), re = q > 0;
            band(pf, v, b, re ? a : c, re ? c : a, y + (re ? .02 : .05), y + (re ? .05 : .02), i => (i >> 1) % 2 ? cR1 : cR2, matRand, fest);
            const l0 = i => q * (hw(i) - .55), l1 = i => q * (hw(i) - .3); if (istH) band(pf, v, b, re ? l0 : l1, re ? l1 : l0, y + .025, y + .025, () => cLin, matRand, da);
          }
          if (istH) band(pf, v, b, () => -.14, () => .14, y + .025, y + .025, () => cLin, matRand, i => i % 5 < 2 && da(i) && !eis(i));
        }
        for (const q of [-1, 1]) { const a = i => q * (hw(i) - .2), c = i => q * (hw(i) + pf.vg[i] + 2.4), re = q > 0; band(pf, v, b, re ? a : c, re ? c : a, istH ? .0 : -.03, istH ? .0 : -.03, i => tmp.copy(pf.boden[i]).multiplyScalar((i >> 2) % 2 ? .96 : 1.05), matRand, fest); }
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
      const geo = new T.CylinderGeometry(.5, .5, 3.9, 8, 1).rotateX(Math.PI / 2), posten = [[], [], [], [], [], [], [], []], m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), fa = def.bande.map(c => new T.Color(c)), hz = def.gelaender.map(c => new T.Color(c));
      const inAnderem = (pf, x, z) => alle.some(o => { if (o === pf) return false; const r = o.such(x, z); return !r.ausserhalb && Math.abs(r.d) < r.wand + (pf === haupt ? .3 : -.2); });
      for (const pf of alle) for (const seite of [-1, 1]) for (let s = 0, k = 0; s < pf.len - 1; s += 4, k++) {
        const i = pf.idx(Math.round(s / pf.st)); if (pf.art[i] === 'luecke' || pf.art[i] === 'tunnel') continue;
        const o = pf.ort(s + 2, seite * (pf.hw[i] + pf.vg[i] + .55)), o2 = pf.ort(s + 4, seite * (pf.hw[i] + pf.vg[i] + .55)); if (inAnderem(pf, o.x, o.z)) continue;
        const o1 = pf.ort(s, seite * (pf.hw[i] + pf.vg[i] + .55)), dl = Math.hypot(o2.x - o1.x, o2.z - o1.z);
        e.set(-Math.atan2(o2.y - o1.y, dl), Math.atan2(o2.x - o1.x, o2.z - o1.z), 0); q.setFromEuler(e);
        posten[pf === haupt ? Math.floor(i / pf.n * 8) : 3].push([new T.Matrix4().compose(new T.Vector3(o.x, o.y + .42, o.z), q, new T.Vector3(1, 1, dl / 3.9 + .02)), pf.art[i] === 'steg' || pf.art[i] === 'bruecke' ? hz[k % 2] : fa[k % 4]]);
      }
      for (const li of posten) { if (!li.length) continue; const im = new T.InstancedMesh(geo, new T.MeshLambertMaterial(), li.length); li.forEach(([mm, c], i) => { im.setMatrixAt(i, mm); im.setColorAt(i, c); }); im.computeBoundingSphere(); szene.add(im); }
    }

    const welt = { def, gruppe: szene, gelaende: KR.gelaende, haupt, kurz, alle, rampen, L, beweglich: [], lichter: [], schriften: [], WASSER, merk };
    def.kulisse(szene, welt); KR.gegenstaende(szene, welt); KR.lichterkette(szene, welt); for (const t of welt.schriften) t.wrapS = T.RepeatWrapping;
    return welt;
  };

  /* ---------- Aufsammelbares und Turbofelder ---------- */
  KR.gegenstaende = (szene, w) => {
    const H = w.haupt, D = w.def.dinge, s = t => H.sBei(t);
    w.wuerfel = []; w.muenzen = []; w.felder = [];
    const ding = (liste, pf, q, d, h) => { const o = pf.ort(q, d); liste.push({ x: o.x, y: o.y + h, z: o.z, y0: o.y + h, x0: o.x, z0: o.z, d, s: pf === H ? ((q % w.L) + w.L) % w.L : misch(pf.s0, pf.s1, q / pf.len), pf, da: true, t: 0, ph: liste.length * .7 }); };
    for (const t of D.wuerfel) for (const d of [-5.4, -1.8, 1.8, 5.4]) ding(w.wuerfel, H, s(t), d, 1.35);
    for (const [k, a, d] of D.wuerfelKurz) ding(w.wuerfel, w.kurz[k], w.kurz[k].len * a, d, 1.35);
    for (const [t, d, n, wo] of D.muenzen) for (let i = 0; i < n; i++) ding(w.muenzen, H, s(t) + i * 3.4, d + wo * i, .8);
    for (const k of w.kurz) for (let i = 0; i < 5; i++) ding(w.muenzen, k, k.len * .22 + i * 3.2, 0, .8);
    for (const [t, d] of D.felder) { const o = H.ort(s(t), d); w.felder.push({ x: o.x, y: o.y, z: o.z, w: o.w, d, s: s(t), pf: H }); }
    for (const [i, a, vor] of D.felderKurz) { const k = w.kurz[i], q = k.len * a - vor, o = k.ort(q, 0); w.felder.push({ x: o.x, y: o.y, z: o.z, w: o.w, d: 0, s: k.s0 + 20, pf: k }); }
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

  /* ---------- Leuchtpunkte: Glühbirnen, Laternen, Kristalle als ein einziger Zeichenaufruf ---------- */
  KR.lichterkette = (szene, w) => {
    if (!w.lichter.length) return; const n = w.lichter.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), gr = new Float32Array(n), c = new T.Color();
    w.lichter.forEach(([x, y, z, f, g], i) => { pos.set([x, y, z], i * 3); c.set(f); col.set([c.r, c.g, c.b], i * 3); gr[i] = g; });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('f', new T.BufferAttribute(col, 3)); g.setAttribute('g', new T.BufferAttribute(gr, 1));
    w.lichtMat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { h: { value: 800 }, t: { value: 0 } }, vertexShader: 'attribute vec3 f;attribute float g;uniform float h,t;varying vec3 c;varying float e;void main(){c=f;vec4 p=modelViewMatrix*vec4(position,1.);e=1.-smoothstep(120.,330.,-p.z);gl_Position=projectionMatrix*p;gl_PointSize=min(160.,g*(.92+.08*sin(t*3.+position.x*2.+position.z))*h/max(.5,-p.z));}', fragmentShader: 'varying vec3 c;varying float e;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float a=(1.-d)*(1.-d);gl_FragColor=vec4(c*a*.75+vec3(1.)*pow(max(0.,1.-d*3.4),2.),1.)*e;}' });
    const m = new T.Points(g, w.lichtMat); m.frustumCulled = false; m.renderOrder = 4; szene.add(m);
  };
  // Eisfläche: glatt mit feinen Kufenspuren
  KR.eisbild = () => KR.leinwand(512, 512, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); const r = KR.wuerfel(5); c.lineCap = 'round'; for (let i = 0; i < 70; i++) { c.strokeStyle = `rgba(90,130,190,${.08 + r() * .16})`; c.lineWidth = 1 + r() * 2.5; const x = r() * w, y = r() * h, a = r() * 6.3, l = 40 + r() * 160; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * .5 + 20 * r(), y + Math.sin(a) * l * .5, x + Math.cos(a + .5) * l, y + Math.sin(a + .5) * l); c.stroke(); } }, true);
  // Kennung aller Strecken für den Versionsvergleich im Mehrspieler
  KR.kennung = () => { let h = 7; for (const q of JSON.stringify(KR.STRECKEN.map(s => [s.id, s.punkte, s.kurz, s.dinge]))) h = (h * 31 + q.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };
}
