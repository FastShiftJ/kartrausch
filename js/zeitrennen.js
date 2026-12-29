'use strict';
/* Zeitrennen: zeichnet die eigene Fahrt auf und lässt die bisher beste als durchsichtigen Geist mitfahren */
{
  const T = THREE, HZ = 8, W = 6, { misch, winkel, klemme } = KR; // je Messung: x, y, z, Winkel, Fortschritt, Schalter
  const packe = a => { const b = new Uint8Array(Int16Array.from(a).buffer); let s = ''; for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096)); return btoa(s); };
  const entpacke = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer, 0, u.length >> 1); };
  const mat = new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .42, emissive: '#2A6FA8', emissiveIntensity: .55 });

  KR.Zeitrennen = class {
    /* geist: gespeicherte Bestfahrt oder null */
    constructor(sp, geist) {
      this.sp = sp; this.neu = []; this.n = 0; this.runden = []; this.j = 0; this.abstand = null; this.k = null; if (!geist) return;
      try { this.a = entpacke(geist.spur); } catch { return; } if (this.a.length < W * 8 || !KR.FAHRER[geist.f]) return;
      const k = this.k = new KR.Kart(KR.FAHRER[geist.f], 0); k.lackiere(geist.lack || 0); k.geist = true; k.sch = new T.Object3D(); for (const m of [k.m.rumpf, k.m.fig.children[0], k.m.zu, ...k.m.raeder.map(r => r.rad)]) m.material = mat; this.zeit = geist.zeit; sp.szene.add(k.m.g); this.stelle(0, 0);
    }
    // Nach jedem Rechenschritt des Rennens
    takt(dt) { const { sp } = this, k = sp.ich; if (!k.fertig) while (sp.rz >= this.n / HZ) { this.neu.push(k.x * 50, k.y * 100, k.z * 50, winkel(k.w + k.rut * .3) * 5000, k.prog * 4, (k.drift + 1) | (k.boost > 0 ? 4 : 0) | (k.amBoden ? 8 : 0)); this.n++; } if (this.k) { this.stelle(sp.rz, dt); if (!k.fertig) this.vergleiche(k.prog, sp.rz); } }
    stelle(t, dt) {
      const { a, k } = this, m = a.length / W - 1, f = klemme(t * HZ, 0, m), i = Math.min(m - 1, Math.floor(f)), w = f - i, g = (j, q, s) => a[j * W + q] / s, z = (q, s) => misch(g(i, q, s), g(i + 1, q, s), w), bits = a[i * W + 5], x = z(0, 50), y = z(2, 50);
      k.v = dt ? misch(k.v, Math.hypot(x - k.x, y - k.z) / dt, .2) : 0; const w0 = g(i, 3, 5000), dw = winkel(g(i + 1, 3, 5000) - w0); Object.assign(k, { x, y: z(1, 100), z: y, w: winkel(w0 + dw * w), st: klemme(-dw * HZ / 1.6, -1, 1), drift: (bits & 3) - 1, boost: bits & 4 ? .2 : 0, amBoden: !!(bits & 8), hoch: 0 });
      k.m.g.visible = f < m; this.sicht = f < m;
    }
    // Vorsprung oder Rückstand: Wann war der Geist an derselben Stelle?
    vergleiche(prog, t) { const a = this.a, m = a.length / W - 1; while (this.j < m && a[(this.j + 1) * W + 4] / 4 < prog) this.j++; const p0 = a[this.j * W + 4] / 4, p1 = a[Math.min(m, this.j + 1) * W + 4] / 4; this.abstand = prog < 2 ? null : t - (this.j + klemme((prog - p0) / Math.max(.1, p1 - p0), 0, 1)) / HZ; }
    // Der Geist steht einem im Weg, wenn er genau auf dem eigenen Kart liegt: dann ausblenden
    zeige(dt) { const { k, sp } = this; if (!k) return; sp.zeige(k, dt); k.m.g.visible = this.sicht && Math.hypot(k.x - sp.kam.position.x, k.z - sp.kam.position.z) > 5; }
    aufnahme() { const k = this.sp.ich; return { v: 1, f: k.fi, lack: k.lack, zeit: k.zeit, runden: this.runden, spur: packe(this.neu.map(Math.round)) }; }
    weg() { if (!this.k) return; this.sp.szene.remove(this.k.m.g); for (const m of [this.k.m.rumpf, this.k.m.fig.children[0], this.k.m.zu]) m.geometry.dispose(); this.k = null; }
  };
}
