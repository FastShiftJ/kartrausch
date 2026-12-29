'use strict';
/* Die acht Extras und das Glücksrad */
{
  const T = THREE, { Bau, rbox, kugel, rohr, klemme, winkel, zufall } = KR;
  const svg = s => `<svg viewBox="0 0 64 64" aria-hidden="true">${s}</svg>`;
  // vorn/hinten: Gewicht auf Platz 1 bzw. Platz 8 – dazwischen wird gemischt
  KR.EXTRAS = [
    { id: 'chili', name: 'Turbo-Chili', farbe: '#FFD23F', vorn: 12, hinten: 16, text: 'Feuer aus dem Auspuff: ein langer Schub, sogar durch Wiese und Schlamm.', bild: svg('<path d="M20 18c10-6 24 0 28 14 3 11-3 22-10 24 2-10-3-17-11-19C16 34 12 24 20 18z" fill="#E5262B" stroke="#5B0E12" stroke-width="3" stroke-linejoin="round"/><path d="M23 23c7-2 14 1 18 8" fill="none" stroke="#FF9C8F" stroke-width="4" stroke-linecap="round"/><path d="M22 19c-3-3-4-8-1-12" fill="none" stroke="#2E8B3A" stroke-width="6" stroke-linecap="round"/><path d="M14 20c4-5 12-5 14-1-4 5-11 6-14 1z" fill="#3FAE4E" stroke="#1D5A27" stroke-width="2.500"/>') },
    { id: 'pfuetze', name: 'Klebepfütze', farbe: '#FF9AC1', vorn: 30, hinten: 3, text: 'Fällt hinten raus. Wer reinfährt, zieht zähe Fäden und kriecht.', bild: svg('<path d="M10 38c-5-9 5-15 11-13 1-9 16-13 21-4 9-3 17 6 12 14 6 7-1 17-11 14-6 7-17 6-20 0-9 2-17-4-13-11z" fill="#8BDB3A" stroke="#2F6A12" stroke-width="3"/><ellipse cx="25" cy="33" rx="7" ry="4" fill="#D8FF9C"/><circle cx="42" cy="41" r="3.500" fill="#D8FF9C"/><circle cx="35" cy="26" r="2.500" fill="#D8FF9C"/>') },
    { id: 'drohne', name: 'Suchdrohne', farbe: '#7ED6F5', vorn: 6, hinten: 16, text: 'Summt dem Vordermann hinterher und bringt ihn ins Schleudern.', bild: svg('<path d="M14 20l14 12M50 20L36 32" stroke="#2A2140" stroke-width="5" stroke-linecap="round"/><ellipse cx="13" cy="18" rx="12" ry="4" fill="#FFF6E4" stroke="#2A2140" stroke-width="2.500"/><ellipse cx="51" cy="18" rx="12" ry="4" fill="#FFF6E4" stroke="#2A2140" stroke-width="2.500"/><rect x="16" y="26" width="32" height="24" rx="11" fill="#FF7A1A" stroke="#2A2140" stroke-width="3"/><circle cx="32" cy="38" r="8" fill="#fff"/><circle cx="32" cy="38" r="4" fill="#E5262B"/><path d="M23 53l-4 6M41 53l4 6" stroke="#2A2140" stroke-width="4" stroke-linecap="round"/>') },
    { id: 'blase', name: 'Schutzblase', farbe: '#C9F2E6', vorn: 26, hinten: 4, text: 'Hält einen Treffer aus, dann macht es plopp.', bild: svg('<circle cx="32" cy="32" r="24" fill="#55CDE8" fill-opacity=".55" stroke="#0E6E8A" stroke-width="3"/><path d="M17 28c2-7 7-11 13-12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="43" cy="43" r="4" fill="#fff"/><path d="M24 40h16l3-7H28z" fill="#FF7A1A"/><circle cx="27" cy="42" r="4" fill="#2A2140"/><circle cx="38" cy="42" r="4" fill="#2A2140"/>') },
    { id: 'riese', name: 'Riesen-Kart', farbe: '#FFB37A', vorn: 0, hinten: 19, text: 'Doppelt so groß, schneller, geländetauglich – und plättet alles.', bild: svg('<path d="M8 44c0-9 5-12 12-13l5-11h13l6 11c8 1 13 5 13 13z" fill="#FF7A1A" stroke="#2A2140" stroke-width="3" stroke-linejoin="round"/><circle cx="19" cy="46" r="9" fill="#2A2140"/><circle cx="46" cy="46" r="9" fill="#2A2140"/><circle cx="19" cy="46" r="3.500" fill="#FFD23F"/><circle cx="46" cy="46" r="3.500" fill="#FFD23F"/><path d="M32 3l9 10h-6v5h-6v-5h-6z" fill="#FF4F79" stroke="#2A2140" stroke-width="2.500" stroke-linejoin="round"/>') },
    { id: 'tinte', name: 'Tintenwolke', farbe: '#D7C2FF', vorn: 0, hinten: 14, text: 'Schwebt über den Karts vor dir und kleckst ihnen die Sicht zu.', bild: svg('<path d="M14 36c-8-1-9-13 1-14 1-10 15-13 20-5 8-4 17 3 14 10 8 2 6 11-1 11z" fill="#4B3A8C" stroke="#1C1440" stroke-width="3" stroke-linejoin="round"/><circle cx="26" cy="27" r="3.500" fill="#fff"/><circle cx="38" cy="27" r="3.500" fill="#fff"/><path d="M20 43c4 6 4 9 0 10s-5-4 0-10zM33 46c5 7 4 11 0 12s-6-5 0-12zM45 42c4 6 4 9 0 10s-5-4 0-10z" fill="#1C1440"/>') },
    { id: 'magnet', name: 'Magnet', farbe: '#FFE79A', vorn: 14, hinten: 12, text: 'Zieht Münzen an, saugt dich ans nächste Kart und klaut dessen Münzen.', bild: svg('<path d="M12 12h13v22c0 9 14 9 14 0V12h13v22c0 27-40 27-40 0z" fill="#E5262B" stroke="#4A0E12" stroke-width="3" stroke-linejoin="round"/><path d="M12 12h13v10H12zM39 12h13v10H39z" fill="#F2F5FA" stroke="#4A0E12" stroke-width="3"/><path d="M6 5l4 4M32 3v6M58 5l-4 4" stroke="#FF7A1A" stroke-width="4" stroke-linecap="round"/>') },
    { id: 'blitz', name: 'Blitzstart', farbe: '#A8E98A', vorn: 0, hinten: 16, text: 'Alle vor dir sehen kurz Rot und bremsen. Du startest bei Grün durch.', bild: svg('<rect x="8" y="6" width="24" height="52" rx="9" fill="#2A2140" stroke="#120C26" stroke-width="2"/><circle cx="20" cy="17" r="6.500" fill="#E5262B"/><circle cx="20" cy="32" r="6.500" fill="#6B5A2A"/><circle cx="20" cy="47" r="6.500" fill="#7BFF5E"/><path d="M48 8L34 34h10l-6 22 20-29H47z" fill="#FFD23F" stroke="#7A3A00" stroke-width="3" stroke-linejoin="round"/>') }];
  KR.extra = id => KR.EXTRAS.find(e => e.id === id);

  const matBlase = new T.MeshPhongMaterial({ color: '#7FE6FF', transparent: true, opacity: .32, shininess: 120, specular: 0xffffff, depthWrite: false });
  const geoWolke = () => { const b = new Bau(); for (const [x, y, q, r] of [[0, 0, 0, .85], [.8, -.1, .1, .6], [-.8, -.1, -.1, .62], [.35, .4, -.2, .55], [-.35, .3, .3, .5]]) b.teil(kugel(r, 10, 8), '#4B3A8C', { o: [x, y, q], sch: .35 }); for (const s of [-1, 1]) b.teil(kugel(.15, 8, 6), '#FFFFFF', { o: [s * .28, .08, .82], sch: 0 }).teil(kugel(.07, 6, 5), '#1C1440', { o: [s * .28, .06, .95], sch: 0 }); return b.geo(); };
  const geoMagnet = () => { const b = new Bau().teil(new T.TorusGeometry(.42, .16, 8, 14, Math.PI), '#E5262B', { r: [0, 0, Math.PI], sch: .1 }); for (const s of [-1, 1]) b.teil(rohr(.16, .16, .4, 10), '#E5262B', { o: [s * .42, .2, 0], sch: 0 }).teil(rohr(.165, .165, .22, 10), '#F2F5FA', { o: [s * .42, .5, 0], sch: 0 }); return b.geo(); };
  const geoAmpel = () => new Bau().teil(rbox(.8, 1.9, .5, .2), '#2A2140').teil(kugel(.27, 10, 8), '#FF2D2D', { o: [0, .55, .2], sch: 0 }).teil(kugel(.22, 10, 8), '#5A4A2A', { o: [0, 0, .2], sch: 0 }).teil(kugel(.22, 10, 8), '#28502A', { o: [0, -.55, .2], sch: 0 }).geo();
  const geoDrohne = () => { const b = new Bau().teil(kugel(.5, 14, 10), '#FF7A1A', { s: [1.1, .75, 1.1] }).teil(kugel(.3, 12, 9), '#FFFFFF', { o: [0, .02, .36], sch: 0 }).teil(kugel(.16, 10, 8), '#E5262B', { o: [0, .02, .58], sch: 0 }); for (const x of [-1, 1]) for (const q of [-1, 1]) b.teil(rohr(.05, .05, .7, 6), '#2A2140', { o: [x * .42, .15, q * .42], r: [q * 1.2, 0, -x * 1.2] }).teil(rohr(.42, .42, .03, 14), '#FFF6E4', { o: [x * .75, .34, q * .75], sch: 0 }).teil(rohr(.07, .07, .14, 6), '#2A2140', { o: [x * .75, .3, q * .75] }); return b.geo(); };
  const geoPfuetze = () => { const b = new Bau().teil(rohr(1.75, 1.95, .1, 20), '#6CC227', { sch: 0 }).teil(rohr(1.35, 1.5, .1, 18), '#9BEA45', { o: [.1, .05, 0], sch: 0 }); for (let i = 0; i < 9; i++) { const a = i * .7, r = 1.75 + (i % 3) * .14; b.teil(kugel(.42 + (i % 3) * .1, 8, 6), '#6CC227', { o: [Math.cos(a) * r, 0, Math.sin(a) * r], s: [1, .22, 1], sch: 0 }); } for (const [x, q, r] of [[.5, .4, .3], [-.6, -.3, .38], [-.1, .8, .2], [.6, -.7, .24]]) b.teil(kugel(r, 9, 7), '#CFFF86', { o: [x, .08, q], s: [1, .7, 1], sch: .2 }); return b.geo(); };

  KR.Extras = class {
    constructor(sp) {
      this.sp = sp; this.pfuetzen = []; this.drohnen = []; const s = sp.szene; this.G = { wolke: geoWolke(), magnet: geoMagnet(), ampel: geoAmpel(), drohne: geoDrohne(), pfuetze: geoPfuetze(), blase: kugel(1.95, 22, 16) };
      this.pPool = Array.from({ length: 14 }, () => { const m = new T.Mesh(this.G.pfuetze, KR.glanz); m.visible = false; s.add(m); return { m, da: false, t: 0 }; }); this.dPool = Array.from({ length: 8 }, () => { const m = new T.Mesh(this.G.drohne, KR.matt); m.visible = false; s.add(m); return { m, da: false }; });
    }
    zubehoer(k) { const s = this.sp.szene, n = (g, m) => { const q = new T.Mesh(g, m); q.visible = false; s.add(q); return q; }; k.zub = { blase: n(this.G.blase, matBlase), wolke: n(this.G.wolke, KR.matt), magnet: n(this.G.magnet, KR.leucht), ampel: n(this.G.ampel, KR.leucht) }; k.zub.blase.renderOrder = 7; }
    weg() { for (const p of [...this.pPool, ...this.dPool]) { p.da = false; p.m.visible = false; } for (const k of this.sp.pool || []) for (const o of Object.values(k.zub)) o.visible = false; }
    // Auslosung: je weiter hinten, desto stärker
    lose(platz, anz = 8) { const r = (platz - 1) / (anz - 1), g = KR.EXTRAS.map(e => Math.max(0, e.vorn + (e.hinten - e.vorn) * r)); if (platz === 1) g[2] = 0; let z = Math.random() * g.reduce((a, b) => a + b); for (let i = 0; i < g.length; i++) if ((z -= g[i]) <= 0) return KR.EXTRAS[i].id; return 'chili'; }
    /* Entscheidung (nur Gastgeber oder Einzelspiel): wen trifft das Extra, wo landet es? */
    nutze(k, zugesagt = false) { // zugesagt: Ein Mitspieler hat auf seinem Gerät schon ausgelöst
      if (this.sp.gast) return this.bitte(k);
      const sp = this.sp, id = k.extra; if (!id || !zugesagt && (k.resc > 0 || k.stun > 0)) return false; const r = (k.platz - 1) / 7, e = { k, id, r }, vor = sp.karts.filter(o => o !== k && !o.fertig && o.prog > k.prog).sort((a, b) => a.prog - b.prog);
      if (id === 'pfuetze') { let i = this.pPool.findIndex(q => !q.da); if (i < 0) i = this.pPool.reduce((a, p, j) => p.t > this.pPool[a].t ? j : a, 0); const x = k.x - Math.sin(k.w) * 3.4, z = k.z - Math.cos(k.w) * 3.4, o = sp.boden(x, z, k); Object.assign(e, { i, x, z, y: Math.max(-3, o.h), s: k.s, d: o.d }); }
      if (id === 'drohne') { const ziele = vor.slice(0, r > .6 ? 2 : 1); if (!ziele.length) ziele.push(null); e.dr = []; for (const z of ziele) { const i = this.dPool.findIndex((q, j) => !q.da && !e.dr.some(a => a[0] === j)); if (i >= 0) e.dr.push([i, z]); } }
      if (id === 'tinte') e.ziele = vor.slice(0, 2 + Math.round(r * 2)).filter(o => !this.schutz(o));
      if (id === 'blitz') e.ziele = vor.filter(o => !(o.riese > 0) && !this.schutz(o));
      sp.ereignis('extra', e); return true;
    }
    // Mitspieler: eigener Schub sofort, alles Weitere entscheidet der Gastgeber
    bitte(k) {
      const sp = this.sp, id = k.extra; if (!id || k.resc > 0 || k.stun > 0) return false;
      k.extra = null; this.selbst(k, id, (k.platz - 1) / 7); sp.vorab++; sp.netz.frage('extra', id); sp.hud.gerufen(k, id); return true;
    }
    // Taste des Spielers
    druecke() { return this.nutze(this.sp.ich); }
    schutz(o) { if (o.blase > 0) { this.sp.ereignis('platz', { k: o }); return true; } return false; }
    treffer(k, art, von) {
      if (k.inv > 0 || k.riese > 0 || k.resc > 0 || k.stun > 0 || this.schutz(k)) return false;
      this.sp.ereignis('treffer', { k, art, von, n: Math.min(3, k.muenzen) }); return true;
    }
    klebt(k, i) { const p = this.pPool[i], frei = k.riese > 0 || k.inv > 0; this.sp.ereignis('klebe', { k, i, von: p.von, fest: !frei && !this.schutz(k) }); }

    /* Wirkung: auf jedem Gerät gleich */
    selbst(k, id, r) {
      const sp = this.sp, fx = n => sp.klang.fx(n, sp.laut(k));
      if (id === 'chili') { k.schub(1.5 + r * 1.3, 1.42); k.feuer = k.boost; fx('boost'); }
      if (id === 'blase') { k.blase = 9; fx('blase'); }
      if (id === 'riese') { k.riese = 6 + r * 2; k.klebe = 0; k.tinte = 0; fx('riese'); }
      if (id === 'magnet') { k.magnet = 7; k.klau = 0; fx('magnet'); }
      if (id === 'blitz') { k.schub(2 + r, 1.5); k.funken = 2 + r; fx('blitz'); }
      if (id === 'pfuetze') fx('klebe'); if (id === 'drohne') fx('drohne'); if (id === 'tinte') fx('tinte');
    }
    wirke({ k, id, r, i, x, y, z, s, d, dr = [], ziele = [] }) {
      const sp = this.sp; if (k === sp.ich && sp.vorab > 0) sp.vorab--; else { k.extra = null; this.selbst(k, id, r); sp.hud.gerufen(k, id); }
      if (id === 'pfuetze') this.legePfuetze(i, { x, y, z, s, d, von: k, t: 0 });
      for (const [j, ziel] of dr) this.starteDrohne(j, { x: k.x, y: k.y + 1.6, z: k.z, s: k.s, d: k.q, ziel, von: k, t: 0 });
      if (id === 'tinte') for (const o of ziele) { o.tinte = 5.5; if (o === sp.ich) { sp.hud.tinte(); sp.klang.fx('tinte'); } }
      if (id === 'blitz') for (const o of ziele) { o.halt = 1.1 + r * .5; o.drift = 0; }
    }
    legePfuetze(i, o) { const p = this.pPool[i]; if (!p) return; Object.assign(p, o, { da: true, gr: .1, gefragt: 0 }); p.m.position.set(p.x, p.y + .1, p.z); p.m.rotation.y = p.x * 3; p.m.visible = true; }
    starteDrohne(i, o) { const q = this.dPool[i]; if (!q) return; Object.assign(q, o, { da: true, piep: 0 }); q.m.visible = true; }
    platze(o) { o.blase = 0; o.inv = Math.max(o.inv, .8); this.sp.klang.fx('platz', this.sp.laut(o)); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28; this.sp.fx.licht.neu(o.x, o.y + 1, o.z, Math.cos(a) * 7, zufall(-2, 5), Math.sin(a) * 7, .4, .7, .5, .9, 1); } }
    getroffen({ k, art, von, n }) {
      const sp = this.sp; k.muenzen = Math.max(0, k.muenzen - n); k.inv = 2.6; if (von && von !== k) sp.zaehl(von, 'treffer', art); sp.zaehl(k, 'autsch'); if (k.resc > 0) return;
      if (art === 'dreh') { k.stun = 1.15; k.v *= .35; k.vy = 5; k.amBoden = false; sp.klang.fx('treffer', sp.laut(k)); sp.fx.splitter(k.x, k.y + 1, k.z, ['#FF7A1A', '#FFD23F', '#FFF6E4'], 12, 8, 7, .8); }
      if (art === 'platt') { k.platt = 1.8; k.v *= .4; sp.klang.fx('platt', sp.laut(k)); }
      k.drift = 0; k.boost = 0; sp.ruettel?.(k, 160); if (n) sp.fx.splitter(k.x, k.y + 1.4, k.z, ['#FFC21A'], n * 2, 5, 8, .9); if (k === sp.ich) { sp.wackel = .5; sp.hud.meldung(von ? `${von === sp.ich ? 'Eigentor' : von.name + ' hat dich erwischt'}!` : 'Autsch!'); } else if (von && von === sp.ich) sp.hud.meldung(`Volltreffer: ${k.name}!`);
    }
    geklebt({ k, i, von, fest }) {
      const sp = this.sp, p = this.pPool[i]; if (p) { p.da = false; p.m.visible = false; } sp.fx.splitter(k.x, k.y + .4, k.z, ['#9BEA45', '#6CC227'], 12, 6, 6, .8); if (!fest) return;
      if (von !== k) sp.zaehl(von, 'treffer', 'klebe'); sp.zaehl(k, 'autsch'); k.klebe = 1.9; k.drift = 0; k.boost = 0; k.inv = 1; sp.klang.fx('klebe', sp.laut(k)); sp.ruettel?.(k, 90); if (k === sp.ich) sp.hud.meldung(von === k ? 'In die eigene Pfütze!' : `Festgeklebt! Grüße von ${von.name}`); else if (von === sp.ich) sp.hud.meldung(`${k.name} klebt fest!`);
    }
    drohneWeg({ i, traf }) { const d = this.dPool[i]; if (!d?.da) return; if (traf) Object.assign(d, { x: traf.x, y: traf.y + 1, z: traf.z }); d.da = false; d.m.visible = false; this.sp.fx.splitter(d.x, d.y, d.z, ['#FF7A1A', '#2A2140', '#FFF6E4'], 12, 7, 6, .7); }
    lauf(dt) {
      const sp = this.sp, H = sp.welt.haupt, L = sp.welt.L, zeit = sp.uhr;
      this.pPool.forEach((p, i) => {
        if (!p.da) return; p.t += dt; p.gr = Math.min(1, p.gr + dt * 4); p.m.scale.set(p.gr, 1, p.gr); if (p.t > 45) { p.da = false; p.m.visible = false; return; } if (p.gefragt > 0) p.gefragt -= dt;
        for (const k of sp.karts) { if (k.fern || k === p.von && p.t < 1.2 || Math.abs(k.y - p.y) > .9 || k.resc > 0) continue; if ((k.x - p.x) ** 2 + (k.z - p.z) ** 2 < 5.2) { if (!sp.gast) this.klebt(k, i); else if (!(p.gefragt > 0)) { p.gefragt = 1; sp.netz.frage('pfuetze', i); } break; } }
      });
      sp.warn = false;
      // Drohnen fliegen auf jedem Gerät nach denselben Regeln; ob sie treffen, entscheidet der Gastgeber
      this.dPool.forEach((d, i) => {
        if (!d.da) return; d.t += dt; const z = d.ziel; let ende = d.t > 11, traf = null;
        d.s = (d.s + 50 * dt) % L; const o = H.ort(d.s, d.d); let tx = o.x, ty = o.y + 2.6, tz = o.z, nah = false;
        if (z) { const ds = sp.vor(d.s, z.s); if (ds < 24 || ds > L - 30) { nah = true; tx = z.x; ty = z.y + 1; tz = z.z; } else d.d += klemme(z.q - d.d, -3, 3) * dt * 1.5; if (z === sp.ich && (ds < 130 || nah)) { sp.warn = true; d.piep -= dt; if (d.piep <= 0) { d.piep = nah ? .09 : .1 + ds / 260; sp.klang.fx('warn'); } } if (z.fertig || z.resc > 0) ende = true; }
        const dx = tx - d.x, dy = ty - d.y, dz = tz - d.z, l = Math.hypot(dx, dy, dz) || 1, v = Math.min(l, (nah ? 48 : 62) * dt); d.x += dx / l * v; d.y += dy / l * v; d.z += dz / l * v; if (nah) { d.s = z.s; }
        d.m.position.set(d.x, d.y + Math.sin(zeit * 9) * .1, d.z); d.m.rotation.y += winkel(Math.atan2(dx, dz) - d.m.rotation.y) * Math.min(1, dt * 12); d.m.rotation.z = Math.sin(zeit * 30) * .07; if (Math.random() < .5) sp.fx.licht.neu(d.x, d.y, d.z, 0, 0, 0, .35, .6, 1, .45, .1);
        if (sp.gast) { if (d.t > 13) this.drohneWeg({ i }); return; }
        if (nah && l < 1.7) { if (this.treffer(z, 'dreh', d.von)) traf = z; ende = true; } if (ende) sp.ereignis('drohneWeg', { i, traf });
      });
      for (const k of sp.karts) {
        const z = k.zub, g = k.gr; z.blase.visible = k.blase > 0 && (k.blase > 1.5 || Math.sin(zeit * 25) > -.3); if (z.blase.visible) { z.blase.position.set(k.x, k.y + .95 * g, k.z); const q = g * (1 + Math.sin(zeit * 6) * .03); z.blase.scale.set(q, q * .9 + Math.sin(zeit * 8) * .03, q); }
        z.wolke.visible = k.tinte > 0; if (k.tinte > 0) { z.wolke.position.set(k.x, k.y + 3.6 * g + Math.sin(zeit * 4) * .15, k.z); z.wolke.rotation.y = k.w + Math.PI; if (Math.random() < .5) sp.fx.rauch.neu(k.x + zufall(-1, 1), k.y + 3.1 * g, k.z + zufall(-1, 1), 0, -2, 0, .5, .3, .11, .08, .25, .95, 14); }
        z.magnet.visible = k.magnet > 0; if (k.magnet > 0) { z.magnet.position.set(k.x + Math.sin(k.w) * 1.7 * g, k.y + .75 * g, k.z + Math.cos(k.w) * 1.7 * g); z.magnet.rotation.set(1.45 + Math.sin(zeit * 10) * .1, k.w, 0, 'YXZ'); z.magnet.scale.setScalar(1.5 * g); if (Math.random() < .5) { const a = zufall(6.28); sp.fx.licht.neu(k.x + Math.cos(a) * 5, k.y + 1, k.z + Math.sin(a) * 5, -Math.cos(a) * 9, .5, -Math.sin(a) * 9, .4, .45, 1, .6, .2); } }
        z.ampel.visible = k.halt > 0; if (k.halt > 0) { z.ampel.position.set(k.x, k.y + 3.7 * g, k.z); z.ampel.rotation.y = k.w + Math.PI; z.ampel.scale.setScalar(1 + Math.sin(zeit * 14) * .06); }
      }
    }
  };
}
