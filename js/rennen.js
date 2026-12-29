'use strict';
/* Rennkern: Fahrphysik, KI-Fahrer, Zusammenstöße, Runden und Platzierung.
   Mehrspieler: Jedes Gerät rechnet sein eigenes Kart. Über alles Gemeinsame (Würfel, Münzen, Extras, Treffer, KI, Ziel)
   entscheidet der Gastgeber. Er meldet Ereignisse, deren Wirkung auf jedem Gerät gleich ausgeführt wird (KR.Wirkung).
     gast        true beim Mitspieler: fragt über netz.frage(), statt selbst zu entscheiden
     kart.fern   Puppe eines Karts, das ein anderes Gerät rechnet; null = wird hier gerechnet
     zeit        Partiezeit in Sekunden ab Beginn des Countdowns, bei allen gleich
     art         'rennen' | 'pokal' | 'zeit' (allein gegen die Uhr, ohne Würfel) */
{
  const T = THREE, { klemme, misch, winkel, zufall, weich } = KR, G = 24, GRUND = 30.5, RUNDEN = 3, START = 5.4, NACHZUEGLER = 45;
  KR.RUNDEN = RUNDEN; KR.START = START;
  // Wählbare Kurse: jede Strecke auch gespiegelt. Gespiegelt wird nur das Bild, gerechnet wird immer gleich.
  KR.KURSE = [...KR.STRECKEN.map((s, i) => ({ id: s.id, name: s.name, satz: s.satz, welt: i, spiegel: false })), ...KR.STRECKEN.map((s, i) => ({ id: s.id + '-s', name: s.name + ' gespiegelt', satz: 'Alles verkehrt herum: Links ist rechts.', welt: i, spiegel: true }))];
  const FUNKEN = [null, [.15, 1, .85], [1, .8, .1], [1, .2, .62]]; // Türkis, Gold, Pink

  KR.Kart = class {
    constructor(d, nr) { this.d = d; this.nr = nr; const [t, a, l, g, r] = d.w; this.top = GRUND * (1 + (t - 3) * .014); this.acc = 13 + a * 1.7; this.lenkK = .9 + l * .045; this.gew = .7 + g * .16; this.dk = .8 + r * .075; this.m = KR.baueKart(d); this.alt = [null, null]; this.fi = nr; this.fern = null; this.mensch = false; this.name = d.name; this.lack = 0; this.farbe = d.kart; this.form = 0; this.null0(); }
    // Andere Lackierung: Das Modell wird mit den neuen Farben neu gebaut
    lackiere(nr) {
      const l = KR.LACKE[nr] ? nr : 0; if (l === this.lack) return; this.lack = l; const ort = this.m.g.parent, { kart = this.d.kart, kart2 = this.d.kart2, akz = this.d.akz } = KR.LACKE[l], alt = this.m;
      this.farbe = kart; this.m = KR.baueKart({ ...this.d, kart, kart2, akz }); if (!ort) return; ort.remove(alt.g); ort.add(this.m.g); for (const n of [alt.rumpf, alt.fig.children[0], alt.zu]) n.geometry.dispose();
    }
    null0() { Object.assign(this, { x: 0, y: 0, z: 0, w: 0, v: 0, vy: 0, st: 0, amBoden: true, drift: 0, dl: 0, stufe: 0, dTaste: false, boost: 0, bk: 1, stun: 0, klebe: 0, platt: 0, halt: 0, inv: 0, blase: 0, riese: 0, tinte: 0, magnet: 0, klau: 0, feuer: 0, funken: 0, muenzen: 0, extra: null, radZ: 0, radE: null, prog: 0, s: 0, d: this.d, mi: 0, si: [-1, -1, -1], auf: 0, fertig: 0, zeit: 0, fx: 0, fz: 0, sog: 0, sogT: 0, resc: 0, gr: 1, luft: 0, trick: 0, neig: 0, nick: 0, drehx: 0, offR: false, falsch: 0, platz: 1, route: null, scR: {}, lat: 0, ziel: 0, planT: 0, eig: zufall(-2.2, 2.2), warteE: 0, dZiel: 1, rt: 0, runde: 1, vis: 0, kiF: 1, rstart: 0, feldT: 0, remT: 0, wandT: 0, landT: 0, gezogen: 0, festT: 0, kd: 0, gleich: null, ein: {}, hoch: 0, nz: 0, rut: 0, abkZ: 0, offR: false, imSog: false, magZ: null, b: null }); this.quer = 0; }
    schub(t, k = 1.32) { this.boost = Math.max(this.boost, t); this.bk = Math.max(this.boost > 0 ? this.bk : 1, k); this.v = Math.max(this.v, this.top * .85); this.klebe = 0; }
  };

  KR.Rennen = {
    rundenZahl: RUNDEN, art: 'rennen', kurs: 0,
    /* Kurs wechseln; gebaut wird eine Strecke erst, wenn sie zum ersten Mal gebraucht wird */
    ladeKurs(nr) {
      const q = KR.KURSE[nr] || KR.KURSE[0]; this.kurs = KR.KURSE.indexOf(q); this.spiegel = q.spiegel; const W = this.welten ||= [], w = W[q.welt] ||= KR.baueStrecke(this.szene, KR.STRECKEN[q.welt]);
      if (w === this.welt) return; for (const o of W) if (o) o.gruppe.visible = o === w; this.welt = w; KR.gelaende = w.gelaende; this.neueWelt?.();
    },
    // Zählt mit, was der Spieler allein schafft (Erfolge, Tagesaufgabe); im Mehrspieler wird nichts gespeichert
    zaehl(k, was, x) { if (k === this.ich && !this.netz && !k.fertig) this.merker?.(was, x); },
    vor(a, b) { const L = this.welt.L; return ((b - a) % L + L) % L; },
    // Untergrund an einem Ort; k liefert die Suchhinweise
    boden(x, z, k, t = {}) {
      const W = this.welt, H = W.haupt, a = H.such(x, z, k.mi, 14, this.ra ||= {}); let pf = H, r = a, nr = 0, ub = Math.abs(a.d) - a.wand, sb = Math.abs(a.d) - a.hw;
      for (let i = 0; i < W.kurz.length; i++) { const q = W.kurz[i], v = this.vor(q.s0 - 34, k.s ?? a.s); if (v > this.vor(q.s0, q.s1) + 68) { k.si[i] = -1; continue; } const b = q.such(x, z, k.si[i], 10, (this.rb ||= [{}, {}, {}])[i]); k.si[i] = Math.abs(b.d) < 25 ? b.i : -1; if (b.ausserhalb) continue; const u = Math.abs(b.d) - b.wand, s = Math.abs(b.d) - b.hw; if (sb > .8 && (u < ub && ub > 0 || s < sb && u < 0)) { pf = q; r = b; nr = i + 1; ub = u; sb = s; } }
      let h = r.y, steig = r.steig; t.rampe = null; if (r.art === 'luecke') h = -20;
      for (const p of W.rampen) if (p.pf === pf && r.s >= p.s && r.s < p.s + p.len && Math.abs(r.d - p.d) < p.b / 2 + .4) { h += (r.s - p.s) / p.len * p.h; steig += p.h / p.len; t.rampe = p; }
      t.pf = pf; t.nr = nr; t.h = h; t.steig = steig; t.r = Object.assign(t.rk ||= {}, r); t.d = r.d; t.ueber = ub; t.strasse = sb < .9 && !(pf.belag === 'schlamm'); t.s = pf === H ? r.s : (pf.s0 + this.vor(pf.s0, pf.s1) * klemme(r.s / pf.len, 0, 1)) % W.L; t.mi = pf === H ? r.i : H.idx(Math.round(t.s / H.st)); return t;
    },
    get z() { return START - this.zeit; },
    get rz() { return Math.max(0, this.zeit - START); },
    get menschen() { return this.karts.filter(k => k.mensch); },
    /* Startfeld: menschen = [{ f: Fahrernummer, name }] in der Reihenfolge des Raums, der Rest wird mit KI gefüllt */
    aufbau(menschen, eigener, stufe = 1, { kurs = this.kurs, art = 'rennen', runden = RUNDEN } = {}) {
      this.ladeKurs(kurs); Object.assign(this, { art, rundenZahl: runden });
      for (const k of this.pool) { Object.assign(k, { fern: null, mensch: false, name: k.d.name, jubel: false }); k.lackiere(menschen.find(m => this.pool[m.f] === k)?.lack || 0); }
      const leute = menschen.map(m => Object.assign(this.pool[m.f], { mensch: true, name: m.name || KR.FAHRER[m.f].name }));
      this.karts = art === 'zeit' ? leute : [...this.pool.filter(k => !k.mensch), ...leute]; for (const k of this.pool) if (!this.karts.includes(k)) k.m.g.visible = k.sch.visible = false; this.karts.forEach((k, i) => { k.nr = i; }); this.ich = eigener === null ? null : this.pool[eigener];
      Object.assign(this, { zeit: 0, rate: 1, stufe, kiTempo: [.875, .94, .985][stufe], stark: stufe / 2, laeuft: false, warn: false, wackel: 0, besteR: 0, zielT: 4.2, nachT: 0, vorab: 0, gast: false });
      this.extras.weg(); this.fx.weg(); for (const o of [...this.welt.wuerfel, ...this.welt.muenzen]) Object.assign(o, { da: true, t: 0, x: o.x0, y: o.y0, z: o.z0 });
      if (art === 'zeit') for (const o of this.welt.wuerfel) Object.assign(o, { da: false, t: 1e9 });
      const plaetze = art === 'zeit' ? [0] : [6, 5, 7, 4].slice(0, leute.length), frei = [0, 1, 2, 3, 4, 5, 6, 7].filter(p => !plaetze.includes(p));
      for (const k of this.karts) { k.null0(); const p = k.mensch ? plaetze[leute.indexOf(k)] : frei.shift(), s = -7 - p * 4.6, d = p % 2 ? 3.4 : -3.4, o = this.welt.haupt.ort(s, d); Object.assign(k, { x: o.x, y: o.y, z: o.z, w: o.w, s: this.welt.L + s, prog: s, mi: o.i, lat: d, q: d }); this.zeige(k, 0); }
      if (art === 'zeit') this.ich.extra = 'chili'; this.ordne();
    },

    /* ---------- Ein Takt der Partie ---------- */
    takt(dt) {
      this.uhr += dt; if (this.modus === 'sieg') { this.siegT += dt; this.feierTakt(dt); return; }
      this.zeit += dt * this.rate;
      if (this.modus === 'start') { this.countdown(dt); if (this.zeit >= START) { this.modus = 'rennen'; this.laeuft = true; if (!this.gast) for (const k of this.karts) if (!k.mensch && Math.random() < .25 + this.stark * .35) k.schub(zufall(.6, 1.3), 1.35); this.los(); } return; }
      for (const k of this.karts) { this.uhren(k, dt); if (k.fern) k.fern.fuehre(k, dt); else this.fahr(k, k === this.ich && !k.fertig ? this.eingabe() : this.ki(k, dt), dt); }
      for (const o of this.welt.wuerfel) if (!o.da && (o.t -= dt) <= 0) { o.da = true; o.gr = 0; }
      for (const o of this.welt.muenzen) if (!o.da && (o.t -= dt) <= 0) Object.assign(o, { da: true, x: o.x0, y: o.y0, z: o.z0 });
      this.stoesse(dt); this.extras.lauf(dt); this.runden(); this.ordne(); this.zr?.takt(dt);
      if (this.modus === 'rennen' && !this.gast) this.pruefeEnde(dt);
    },
    // Schluss, wenn alle Menschen im Ziel sind; auf Nachzügler wird begrenzt gewartet
    pruefeEnde(dt) {
      const m = this.menschen; if (!m.some(k => k.fertig)) return; if (!this.nachT && !m.every(k => k.fertig)) this.ereignis('schluss', { t: NACHZUEGLER }); this.nachT += dt; if (m.every(k => k.fertig)) this.zielT -= dt; if (this.zielT > 0 && this.nachT < NACHZUEGLER) return;
      const L = this.welt.L; this.ereignis('sieg', { zeiten: this.karts.map(k => [k, k.fertig ? k.zeit : Math.round((this.rz + Math.max(1, (L * this.rundenZahl - k.prog) / (k.top * Math.min(1, k.kiF) * 1.04))) * 1000) / 1000]) });
    },
    /* Ereignis des Entscheiders: an alle Mitspieler melden und hier ausführen */
    ereignis(typ, e) { this.netz?.ereignis(typ, e); this.wende(typ, e); },
    wende(typ, e) { KR.Wirkung[typ]?.call(this, e); },

    retten(k, r) {
      if (k.resc > 0) return; const W = this.welt, H = W.haupt; let s = k.s; if (k.auf) s = (W.kurz[k.auf - 1].s0 + 6) % W.L; else { let i = k.mi, n = 0; while ((H.art[H.idx(i)] === 'luecke' || H.art[H.idx(i + 3)] === 'luecke' || n < 1 && H.art[H.idx(i - 4)] === 'luecke') && n++ < 14) i++; s = H.idx(i + 3) * H.st; }
      const w = this.vor(k.s, s); k.prog += w > W.L / 2 ? w - W.L : w; k.s = s; const o = H.ort(s); Object.assign(k, { resc: 2, x: o.x, z: o.z, y: o.y + 8, zy: o.y, w: o.w, mi: o.i, v: 0, vy: 0, fx: 0, fz: 0, drift: 0, dl: 0, stufe: 0, boost: 0, auf: 0, route: null, si: [-1, -1, -1], lat: 0, alt: [null, null] });
      if (k === this.ich) { this.klang.fx('platsch'); this.hud.meldung('Platsch! Der Ballon holt dich raus.'); this.kamHart = true; }
    },
    // Laufzeiten aller Zustände, auch bei fremden Karts
    uhren(k, dt) {
      for (const t of ['stun', 'klebe', 'platt', 'halt', 'inv', 'blase', 'riese', 'tinte', 'magnet', 'boost', 'feuer', 'funken', 'sogT', 'gezogen']) if (k[t] > 0) k[t] = Math.max(0, k[t] - dt);
      const zg = k.riese > 0 ? 1.9 : 1; if (zg === 1 && k.gr > 1.85) this.klang.fx('klein', this.laut(k)); k.gr += (zg - k.gr) * Math.min(1, dt * 5);
      if (k.radZ > 0 && (k.radZ -= dt) <= 0) { k.radZ = 0; k.extra = k.radE; k.warteE = zufall(1, 5); if (k === this.ich) this.klang.fx('gewinn'); }
    },
    // Ein Physikschritt; e = { gas, brems, lenk, drift }
    fahr(k, e, dt) {
      const ich = k === this.ich;
      if (k.resc > 0) { k.resc -= dt; k.y = k.zy + weich(0, 1.5, k.resc) * 7; if (k.resc <= 0) { k.y = k.zy; k.amBoden = true; k.v = 10; k.inv = 1.5; } return; }
      let gas = e.gas, lenk = e.lenk, br = e.brems; if (k.stun > 0 || k.halt > 0) { gas = false; lenk = k.stun > 0 ? 0 : lenk * .3; br = false; }
      k.st += (lenk - k.st) * Math.min(1, dt * 10); if (k.boost <= 0) k.bk = 1;
      // Tempo
      let vm = k.top * (1 + k.muenzen * .006) * (k.kiF || 1); if (k.boost > 0) vm *= k.bk; if (k.riese > 0) vm *= 1.12; if (k.sogT > 0) vm *= 1.13; if (k.magnet > 0 && k.magZ) vm *= 1.13; if (k.gezogen > 0) vm *= .92; if (k.tinte > 0) vm *= k === this.ich ? .97 : .91; if (k.klebe > 0) vm *= .34; if (k.platt > 0) vm *= .5; if (k.halt > 0) vm *= .12;
      const gelaende = k.offR && k.amBoden && k.boost <= 0 && k.riese <= 0; if (gelaende) vm *= .5;
      if (gas && k.v < vm) k.v += (k.acc * (1 - (Math.max(0, k.v) / vm) ** 1.7) + (k.boost > 0 ? 34 : 0) + .6) * dt; else if (k.v > vm) k.v -= (k.v - vm) * (gelaende || k.klebe > 0 || k.halt > 0 ? 3.6 : 1.5) * dt; if (!gas) k.v -= Math.sign(k.v) * Math.min(Math.abs(k.v), (k.stun > 0 ? 14 : 8) * dt); if (br) k.v = Math.max(-8, k.v - (k.v > 0 ? 34 : 12) * dt);
      const glatt = k.amBoden && k.b?.r?.art === 'eis';
      // Drift: Taste halten + lenken, Funken steigen Türkis -> Gold -> Pink
      const neu = e.drift && !k.dTaste, los = !e.drift && k.dTaste; k.dTaste = e.drift;
      if (neu && k.stun <= 0) { if (k.amBoden && k.klebe <= 0) { k.vy = 3.6; k.amBoden = false; k.hupf = true; this.klang.fx('huepf', ich ? .8 : 0); } else if (!k.amBoden && k.hoch > .7 && !k.trick) { k.trick = 1; this.klang.fx('stufe1', this.laut(k)); } }
      if (e.drift && !k.drift && k.amBoden && Math.abs(k.st) > .28 && k.v > 13 && k.stun <= 0 && k.klebe <= 0) { k.drift = Math.sign(k.st); k.dl = 0; k.stufe = 0; }
      if (k.drift) {
        if (k.amBoden && !k.offR) k.dl += dt * k.dk * (glatt ? 1.3 : 1) * (.75 + .6 * Math.max(0, k.st * k.drift)); const s = k.dl > 3 ? 3 : k.dl > 1.75 ? 2 : k.dl > .8 ? 1 : 0; if (s > k.stufe) { k.stufe = s; this.klang.fx('stufe' + s, ich ? 1 : 0); }
        if (los || k.v < 9 || k.stun > 0) { if (los && k.stufe) { k.schub([0, .65, 1.15, 1.9][k.stufe], 1.3); this.zaehl(k, 'drift', k.stufe); this.klang.fx('boost', this.laut(k) * .8); } k.drift = 0; k.dl = 0; k.stufe = 0; }
      }
      // Lenken
      const sf = klemme(Math.abs(k.v) / 9, 0, 1) * (1 - .22 * klemme(k.v / 34, 0, 1)) * Math.sign(k.v || 1), om = k.drift ? k.drift * (.93 + .72 * k.st * k.drift) : k.st * 1.62 * (k.tinte > 0 ? .85 : 1); k.w = winkel(k.w - om * k.lenkK * sf * (k.amBoden ? 1 : .55) * dt); k.quer += ((k.drift * .15) - k.quer) * Math.min(1, dt * 6);
      // Auf Eis folgt die Fahrtrichtung dem Lenkrad verzögert
      k.rut = klemme((k.rut + (glatt ? om * k.lenkK * sf * dt * .5 : 0)) * Math.max(0, 1 - (glatt ? 2.1 : 7) * dt), -.34, .34);
      const mw = k.w + k.quer + k.rut; k.x += (Math.sin(mw) * k.v + k.fx) * dt; k.z += (Math.cos(mw) * k.v + k.fz) * dt; const ab = Math.max(0, 1 - 4 * dt); k.fx *= ab; k.fz *= ab;
      // Untergrund und Bande
      let b = this.boden(k.x, k.z, k, k.b ||= {}); const rand = .95 * Math.min(k.gr, 1.3);
      if (b.ueber > -rand) { const r = b.r, pf = b.pf, i = pf.idx(r.i), sg = Math.sign(r.d), tief = b.ueber + rand, nx = pf.tz[i] * sg, nz = -pf.tx[i] * sg; k.x += nx * tief; k.z += nz * tief; const raus = -(Math.sin(mw) * nx + Math.cos(mw) * nz) * k.v; if (raus > 0) { const hart = raus / Math.max(8, Math.abs(k.v)); if (hart > .12 && k.wandT <= 0) { this.klang.fx('wand', this.laut(k) * Math.min(1, hart * 2)); if (ich) this.wackel = Math.max(this.wackel, hart * .35); for (let n = 0; n < 6; n++) this.fx.licht.neu(k.x - nx, k.y + .6, k.z - nz, nx * zufall(2, 7), zufall(1, 6), nz * zufall(2, 7), .35, .35, 1, .7, .2, 1, 14); k.wandT = .25; k.v *= 1 - Math.min(.45, hart * .55); if (hart > .5) { k.drift = 0; k.dl = 0; k.stufe = 0; } } const tw = Math.atan2(pf.tx[i], pf.tz[i]), diff = winkel(tw - k.w); if (Math.abs(diff) < 1.4) k.w = winkel(k.w + diff * Math.min(1, dt * 4.5)); k.fx += nx * raus * .28; k.fz += nz * raus * .28; } b = this.boden(k.x, k.z, k, k.b); }
      k.wandT = Math.max(0, (k.wandT || 0) - dt); k.offR = !b.strasse; k.auf = b.nr; if (b.nr && b.r.s > b.pf.len * .6 && k.abkZ !== k.runde * 9 + b.nr) { k.abkZ = k.runde * 9 + b.nr; this.zaehl(k, 'abk', b.pf.name); }
      // Höhe
      k.hoch = k.y - b.h;
      if (k.amBoden) { const st = (b.h - k.y) / dt; if (st < k.vy - 32) { k.amBoden = false; k.luft = 0; k.trick = 0; k.hupf = false; k.vy = klemme(k.vy, -4, 11); } else { k.vy = k.vy * .4 + st * .6; if (k.vy > 13) k.vy = 3; k.y = b.h; } }
      if (!k.amBoden) { k.luft += dt; k.vy -= G * dt; k.y += k.vy * dt; if (k.y <= b.h) { if (b.h - k.y > 1.6 && k.y < b.h - 1.6) { this.nass(k); return; } const hart = k.vy; k.y = b.h; k.amBoden = true; k.vy = 0; if (k.trick) { k.schub(.8, 1.28); this.zaehl(k, 'rolle'); this.klang.fx('boost', this.laut(k) * .7); } if (hart < -6) { this.klang.fx('land', this.laut(k)); for (let i = 0; i < 8; i++) this.fx.rauch.neu(k.x + zufall(-1, 1), k.y + .2, k.z + zufall(-1, 1), zufall(-3, 3), 1.5, zufall(-3, 3), .5, .8, 1, .95, .85, .6, 0, 2); if (ich) this.wackel = Math.max(this.wackel, .12); } k.luft = 0; k.trick = 0; k.landT = .22; } if (k.y < this.welt.WASSER - .4) { this.nass(k); return; } }
      // Fortschritt
      const v = this.vor(k.s, b.s), ds = v > this.welt.L / 2 ? v - this.welt.L : v; k.prog += ds; k.s = b.s; k.mi = b.mi; k.q = b.pf === this.welt.haupt ? b.d : k.q;
      const i = b.r.i, f = Math.sin(k.w) * b.pf.tx[i] + Math.cos(k.w) * b.pf.tz[i]; k.falsch = f < -.3 && k.v > 4 ? k.falsch + dt : 0; k.nz = b.steig * f;
    },
    nass(k) { this.platscher(k); this.retten(k); },
    platscher(k) { for (let i = 0; i < 26; i++) { const a = zufall(6.28); this.fx.rauch.neu(k.x, this.welt.WASSER + .2, k.z, Math.cos(a) * zufall(1, 6), zufall(4, 12), Math.sin(a) * zufall(1, 6), .9, zufall(.5, 1.2), .82, .97, 1, .9, 20); } if (k !== this.ich) this.klang.fx('platsch', this.laut(k)); },

    /* ---------- KI ---------- */
    ki(k, dt) {
      const W = this.welt, H = W.haupt, L = W.L, e = k.ein ||= {}, v = Math.max(6, k.v), weit = 8 + v * .42; e.gas = true; e.brems = false;
      // Abkürzungen: nur mit gutem Grund
      if (k.route) { const n = this.vor(k.route.s0, k.s), g = this.vor(k.route.s0, k.route.s1); if (n > g && n < L - 40 || !k.auf && n > 40 && n < L - 40) k.route = null; }
      else W.kurz.forEach((q, i) => { const a = this.vor(k.s, q.s0); if (a < 26 && k.scR[i] !== k.runde) { k.scR[i] = k.runde; const kraft = k.extra === 'chili' || k.riese > 2.5 || k.extra === 'riese'; if (q.belag === 'schlamm' ? kraft && Math.random() < .8 : Math.random() < q.wahl) { k.route = q; if (kraft && q.belag === 'schlamm') k.gleich = q; } } });
      if (k.gleich && k.auf && k.extra) { if (!this.extras.nutze(k)) k.gleich = null; k.gleich = null; }
      // Spur planen
      if ((k.planT -= dt) <= 0) {
        k.planT = zufall(.22, .4); const kr = H.kr[H.idx(k.mi + 14)] + H.kr[H.idx(k.mi + 24)], hw = H.hw[k.mi]; let sp = klemme(kr * 95, -1, 1) * hw * .42 + k.eig, best = 0;
        const pruef = (o, w) => { if (o.pf !== H || !o.da && o.da !== undefined) return; const a = this.vor(k.s, o.s); if (a < 7 || a > 48) return; const g = w / (1 + Math.abs(o.d - k.lat) * .35 + a * .02); if (g > best) { best = g; sp = o.d; } };
        if (!k.extra && k.radZ <= 0) for (const o of W.wuerfel) pruef(o, 3 + (o.d * 7 + k.nr * 3) % 1); for (const o of W.felder) pruef(o, 2.4); if (k.muenzen < 10) for (const o of W.muenzen) pruef(o, .9);
        for (const p of this.extras.pPool) if (p.da) { const a = this.vor(k.s, p.s); if (a > 2 && a < 34 && Math.abs(p.d - sp) < 2.6) sp = p.d + (p.d > 0 ? -3.6 : 3.6); }
        for (const o of this.karts) if (o !== k) { const a = this.vor(k.s, o.s); if (a > 1 && a < 9 && o.v < k.v - .5 && Math.abs(o.q - sp) < 2) sp = o.q + (o.q > 0 ? -2.7 : 2.7); }
        k.ziel = klemme(sp, -hw + 1.4, hw - 1.4);
      }
      k.lat += klemme(k.ziel - k.lat, -1, 1) * dt * 6; let o; const q = k.route;
      if (q) { const n = this.vor(q.s0, k.s), p = k.auf && W.kurz[k.auf - 1] === q ? k.b.r.s + weit : weit + (n > L / 2 ? n - L : n); if (p > q.len) o = H.ort(q.s1 + p - q.len + 4, 0, this.oa ||= {}); else if (p > 0 && p < 200) o = q.ort(p, 0, this.oa ||= {}); }
      if (!o) o = H.ort(k.s + weit, k.lat, this.oa ||= {});
      const diff = winkel(Math.atan2(o.x - k.x, o.z - k.z) - k.w), soll = -diff * 3.1 / k.lenkK; // > 0 rechts
      // Drift in langen Kurven
      const kv = H.kr[H.idx(k.mi + 7)], kw = H.kr[H.idx(k.mi + 16)]; let will = e.drift; if (!k.drift && !e.drift && Math.abs(kv) > .0125 && Math.sign(kv) === Math.sign(soll) && Math.abs(soll) > .3 && k.v > 21 && !q && k.amBoden) { will = true; k.dZiel = Math.random() < .25 + this.stark * .35 ? 2 : 1; k.kd = 0; } if (e.drift) { k.kd = (k.kd || 0) + dt; if (k.drift && soll * k.drift < .12 || k.stufe >= k.dZiel && Math.abs(kw) < .011 || k.kd > .5 && !k.drift || k.kd > 4.5) will = false; } e.drift = will;
      e.lenk = k.drift ? klemme((soll * k.drift - .93) / .72, -1, 1) * k.drift : klemme(soll / 1.62, -1, 1); if (Math.abs(diff) > 1.2 && k.v > 12) e.brems = true;
      if (k.tinte > 0) e.lenk = klemme(e.lenk + Math.sin(this.uhr * 5 + k.nr) * .25, -1, 1);
      // Festgefahren?
      k.festT = k.v < 3 && k.resc <= 0 && k.stun <= 0 && k.halt <= 0 ? (k.festT || 0) + dt : 0; if (k.festT > 2.2 && this.laeuft) { this.retten(k); k.festT = 0; }
      // Extra einsetzen
      if (k.extra && this.laeuft && !k.fertig && !k.gleich && (k.warteE -= dt) < 0) {
        const x = k.extra, hinten = this.karts.some(a => a !== k && this.vor(a.s, k.s) < 22), vorn = this.karts.some(a => a !== k && this.vor(k.s, a.s) < 130 && a.prog > k.prog), ger = Math.abs(kv) < .008 && Math.abs(kw) < .01; let ja = k.warteE < -9;
        if (x === 'chili' || x === 'riese') ja ||= ger || k.offR; if (x === 'pfuetze') ja ||= hinten; if (x === 'drohne' || x === 'tinte') ja ||= vorn; if (x === 'blase') ja ||= hinten || this.extras.dPool.some(a => a.da && a.ziel === k); if (x === 'magnet' || x === 'blitz') ja ||= vorn && ger; if (ja) this.extras.nutze(k);
      }
      // Gummiband: hält das Feld zusammen
      let f = this.kiTempo + (k.nr % 4 - 1.5) * .009 + k.form; if (this.modus === 'rennen') { let p = 0, n = 0; for (const o of this.karts) if (o.mensch && !o.fertig) { p += o.prog; n++; } if (n) f += klemme((p / n - k.prog) / 300, -1, 1) * .07; } k.kiF = f; return e;
    },

    /* ---------- Begegnungen ---------- */
    stoesse(dt) {
      const K = this.karts; for (const k of K) { k.magZ = null; if (!k.fern) k.imSog = false; }
      for (let i = 0; i < K.length; i++) for (let j = i + 1; j < K.length; j++) {
        const a = K[i], b = K[j]; if (a.resc > 0 || b.resc > 0) continue; const dx = b.x - a.x, dz = b.z - a.z, r = 1.12 * (a.gr + b.gr), q = dx * dx + dz * dz; if (q > r * r || Math.abs(a.y - b.y) > 2) continue; const l = Math.sqrt(q) || .01, nx = dx / l, nz = dz / l;
        if (!this.gast && a.riese > 0 !== b.riese > 0) { const [g, o] = a.riese > 0 ? [a, b] : [b, a]; if (o.platt <= 0) this.extras.treffer(o, 'platt', g); }
        // Verschoben wird nur, was dieses Gerät selbst rechnet
        const ga = a.gew * (a.riese > 0 ? 6 : 1), gb = b.gew * (b.riese > 0 ? 6 : 1), t = r - l, pa = gb / (ga + gb), st = 5.5; if (!a.fern) { a.x -= nx * t * pa; a.z -= nz * t * pa; a.fx -= nx * st * pa; a.fz -= nz * st * pa; } if (!b.fern) { b.x += nx * t * (1 - pa); b.z += nz * t * (1 - pa); b.fx += nx * st * (1 - pa); b.fz += nz * st * (1 - pa); }
        if (a.remT < this.uhr) { a.remT = this.uhr + .3; this.klang.fx('rempel', Math.max(this.laut(a), this.laut(b)) * .7); if (a === this.ich || b === this.ich) this.wackel = Math.max(this.wackel, .1); }
      }
      // Windschatten und Magnet
      for (const k of K) {
        const sx = Math.sin(k.w), sz = Math.cos(k.w); let bz = 99; for (const o of K) { if (o === k) continue; const dx = o.x - k.x, dz = o.z - k.z, v = dx * sx + dz * sz, q = Math.abs(dx * sz - dz * sx); if (!k.fern && v > 2.4 && v < 15 && q < 1.7 && k.v > 21 && o.v > 17 && Math.abs(o.y - k.y) < 2) k.imSog = true; if (k.magnet > 0 && v > 1 && v < 42 && q < 12 && v < bz && Math.abs(o.y - k.y) < 6) { bz = v; k.magZ = o; } }
        if (!k.fern) { if (k.imSog && k.boost <= 0) { k.sog += dt; if (k.sog > 1.15) { k.sog = 0; k.sogT = 1.5; this.klang.fx('boost', this.laut(k) * .5); if (k === this.ich) this.hud.meldung('Windschatten!'); } } else k.sog = Math.max(0, k.sog - dt * 2); } else k.sog = k.imSog ? .5 : 0;
        if (k.magZ) { k.magZ.gezogen = .2; k.klau += dt; if (!this.gast && k.klau > .8 && bz < 24) { k.klau = 0; if (k.magZ.muenzen > 0 && k.muenzen < 10) this.ereignis('klau', { k, o: k.magZ }); } }
      }
      const W = this.welt;
      for (const k of K) {
        if (k.fern || k.resc > 0) continue; const rw = 2.6 * k.gr;
        if (!k.fertig) W.wuerfel.forEach((o, i) => { if (!o.da || Math.abs(o.y - k.y - 1) > 2.6) return; const dx = o.x - k.x, dz = o.z - k.z; if (dx * dx + dz * dz >= rw * rw * .75) return; if (this.gast) { this.brich(o, k); this.netz.frage('wuerfel', i); } else this.holeWuerfel(k, i); });
        if (!k.fertig) W.muenzen.forEach((o, i) => { if (!o.da) return; const dx = o.x - k.x, dz = o.z - k.z, q = dx * dx + dz * dz; if (k.magnet > 0 && q < 260 && k.muenzen < 10 && Math.abs(o.y - k.y) < 7) { const l = Math.sqrt(q), v = Math.min(l, 52 * dt); o.x -= dx / l * v; o.z -= dz / l * v; o.y += (k.y + .8 - o.y) * dt * 6; } if (q < rw * rw * .62 && Math.abs(o.y - k.y - .8) < 2.2) { if (this.gast) { this.nimm(o, k); k.muenzen = Math.min(10, k.muenzen + 1); this.netz.frage('muenze', i); } else this.holeMuenze(k, i); } });
        if (k.amBoden) for (const f of W.felder) { const dx = f.x - k.x, dz = f.z - k.z; if (dx * dx + dz * dz < 9.5 && Math.abs(f.y - k.y) < 3 && k.feldT < this.uhr) { k.feldT = this.uhr + .8; k.schub(1.15, 1.38); this.klang.fx('boost', this.laut(k)); } }
      }
    },
    // Entscheidungen des Gastgebers
    holeWuerfel(k, i) { this.ereignis('wuerfel', { k, i, x: !k.extra && k.radZ <= 0 && !k.fertig ? this.extras.lose(k.platz) : null }); },
    holeMuenze(k, i) { this.ereignis('muenze', { k, i, n: Math.min(10, k.muenzen + 1) }); },
    // Sichtbarer Teil; beim Mitspieler sofort, noch bevor der Gastgeber antwortet
    brich(o, k) { o.da = false; o.t = 3.2; this.fx.splitter(o.x, o.y, o.z, ['#FF7A1A', '#FFD23F', '#FF4F79', '#17B9A6', '#FFF6E4'], 20, 10, 8, 1.15); for (let i = 0; i < 8; i++) this.fx.licht.neu(o.x, o.y, o.z, zufall(-6, 6), zufall(-1, 6), zufall(-6, 6), .4, 1.1, 1, .6, .2); this.klang.fx('wuerfel', this.laut(k)); },
    nimm(o, k) { o.da = false; o.t = 14; this.zaehl(k, 'muenze'); k.v = Math.min(k.v + .8, k.top * 1.4); this.klang.fx('muenze', this.laut(k) * .8); for (let i = 0; i < 4; i++) this.fx.licht.neu(k.x, k.y + 1, k.z, zufall(-3, 3), zufall(2, 6), zufall(-3, 3), .35, .5, 1, .8, .2); },
    dinge(dt) {
      const W = this.welt, t = this.uhr, M = this.M ||= new T.Matrix4(), Q = this.Q ||= new T.Quaternion(), E = this.E ||= new T.Euler(), P = this.P ||= new T.Vector3(), S = this.S ||= new T.Vector3();
      W.wuerfel.forEach((o, i) => { o.gr = Math.min(1, (o.gr ?? 1) + dt * 4); const g = o.da ? o.gr : 0, y = o.y + Math.sin(t * 2.2 + o.ph) * .18; W.imWuerfel.setMatrixAt(i, M.compose(P.set(o.x, y, o.z), Q.setFromEuler(E.set(t * .9 + o.ph, t * 1.4 + o.ph, .3)), S.setScalar(g))); W.scheinPos[i * 3 + 1] = o.da ? y : -99; }); W.imWuerfel.instanceMatrix.needsUpdate = true; W.schein.geometry.attributes.position.needsUpdate = true;
      W.muenzen.forEach((o, i) => { W.imMuenzen.setMatrixAt(i, M.compose(P.set(o.x, o.y + Math.sin(t * 3 + o.ph) * .08, o.z), Q.setFromEuler(E.set(0, t * 3 + o.ph * .4, 0)), S.setScalar(o.da ? 1 : 0))); }); W.imMuenzen.instanceMatrix.needsUpdate = true;
      W.feldTex.offset.y = -(t * 1.7) % 1; W.meer.material.uniforms.t.value = W.himmel.material.uniforms.t.value = KR.windzeit.value = t; if (W.lichtMat) W.lichtMat.uniforms.t.value = t; for (const f of W.beweglich) f(t);
    },
    ordne() { const r = [...this.karts].sort((a, b) => a.fertig && b.fertig ? a.zeit - b.zeit || a.fi - b.fi : a.fertig ? -1 : b.fertig ? 1 : b.prog - a.prog); r.forEach((k, i) => k.platz = i + 1); this.rang = r; },
    runden() {
      const L = this.welt.L; for (const k of this.karts) {
        const r = klemme(Math.floor(k.prog / L) + 1, 1, 99); if (r > k.runde) { if (k === this.ich && !k.fertig) { const z = this.rz - k.rstart; k.rstart = this.rz; if (!this.besteR || z < this.besteR) this.besteR = z; if (this.art === 'zeit' && r <= this.rundenZahl) k.extra = 'chili'; this.rundeFertig?.(r - 1, z); if (r === this.rundenZahl) { this.klang.fx('letzte'); this.klang.lied('finale'); this.hud.gross('Letzte Runde!'); } else if (r < this.rundenZahl) { this.klang.fx('runde'); this.hud.gross('Runde ' + r); } } k.runde = r; }
        if (!k.fern && !k.fertig && k.prog >= L * this.rundenZahl && this.modus === 'rennen') { const e = { k, zeit: Math.round(this.rz * 1000) / 1000 }; if (this.gast) { this.wende('fertig', e); this.netz.frage('fertig', e.zeit); } else this.ereignis('fertig', e); }
      }
    },

    /* ---------- Darstellung eines Karts ---------- */
    zeige(k, dt) {
      const m = k.m, g = m.g, t = this.uhr, v = k.v, da = Math.min(1, dt * 9); g.visible = true; g.position.set(k.x, k.y, k.z); g.rotation.set(0, k.w, 0); const p = k.platt > 0 ? misch(1, .3, Math.min(1, k.platt * 4)) : 1, l = k.landT > 0 ? 1 - Math.sin(k.landT / .22 * Math.PI) * .18 : 1; k.landT = Math.max(0, (k.landT || 0) - dt); g.scale.set(k.gr * (2 - p) ** .35, k.gr * p * l, k.gr * (2 - p) ** .35);
      const nick = k.amBoden ? -Math.atan(k.nz || 0) : klemme(-k.vy * .035, -.4, .4); k.nick += (nick - k.nick) * da; k.neig += ((k.drift ? -k.drift * .1 : k.st * .05 * klemme(v / 20, 0, 1)) - k.neig) * da; k.drehx += ((k.drift ? -k.drift * .42 - k.st * .08 : -k.st * .08) - k.drehx) * Math.min(1, dt * 8);
      let dr = k.drehx, roll = k.neig; if (k.stun > 0) dr += (1 - (k.stun / 1.15)) ** .7 * Math.PI * 4; if (k.trick) { k.tr = (k.tr || 0) + dt * 13; roll += Math.min(Math.PI * 2, k.tr); } else k.tr = 0; m.kipp.rotation.set(k.nick, dr, roll, 'YXZ'); m.kipp.position.y = (k.amBoden && Math.abs(v) > 2 ? Math.abs(Math.sin(t * 31 + k.nr)) * (k.offR ? .1 : .018) : 0) + (Math.abs(v) < 1 ? Math.sin(t * 22 + k.nr) * .012 : 0) + (k.trick ? .7 * Math.sin(Math.min(Math.PI, k.tr / 2)) : 0);
      const f = m.fig; f.rotation.z = -k.st * .16 - k.neig; f.rotation.x = Math.sin(t * 9 + k.nr) * .02 + (k.boost > 0 ? -.13 : 0); f.rotation.y = -k.st * .22; if (k.jubel) { f.position.y = Math.abs(Math.sin(t * 6 + k.nr)) * .35; f.rotation.z = Math.sin(t * 6 + k.nr) * .15; } else f.position.y = 0; const pop = k.boost > 0 || k.trick || k.jubel ? .3 + Math.sin(t * 20) * .05 : k.stun > 0 ? .5 : 0; k.vis += (pop - k.vis) * Math.min(1, dt * 12); m.zu.position.y = k.d.id === 'flamingo' ? 0 : k.vis; m.zu.rotation.y = k.d.id === 'kaktus' ? k.vis * 6 : 0;
      k.rt += v * dt / .4; m.raeder.forEach((r, i) => { r.rad.rotation.x = k.rt; r.rotation.y = i < 2 ? -k.st * .42 + (k.drift ? k.drift * .3 : 0) : 0; });
      const bh = k.resc > 0 ? k.zy : k.y - Math.max(0, k.hoch || 0); k.sch.visible = bh > -2 && k.b?.r?.art !== 'luecke'; const sg = k.gr * klemme(1.1 - (k.y - bh) * .09, .4, 1.1); k.sch.position.set(k.x, bh + .11, k.z); k.sch.rotation.set(-Math.atan(k.nz || 0), k.w + dr * (k.stun > 0 ? 1 : 1), 0, 'YXZ'); k.sch.scale.set(sg, 1, sg);
      if (k.ballon) k.ballon.visible = k.resc > 0; if (k.resc > 0) { if (!k.ballon) { const b = new KR.Bau().teil(KR.kugel(1.5, 16, 12), '#FF7A1A', { o: [0, 5.4, 0], s: [1, 1.15, 1] }).teil(KR.rohr(.03, .03, 2.4, 4), '#FFF6E4', { o: [0, 2.8, 0] }).teil(new T.ConeGeometry(.25, .35, 8), '#FFD23F', { o: [0, 3.65, 0] }); k.ballon = b.netz(KR.glanz); this.szene.add(k.ballon); } k.ballon.position.set(k.x, k.y, k.z); }
      if (dt && !k.geist) this.funken(k, dt, dr);
    },
    funken(k, dt, dr) {
      const fern = (k.x - this.kam.position.x) ** 2 + (k.z - this.kam.position.z) ** 2; if (fern > 6400 || k.resc > 0) { k.alt = [null, null]; return; } const w = k.w + dr, sx = Math.sin(w), sz = Math.cos(w), g = k.gr, L = this.fx.licht, R = this.fx.rauch, hx = q => k.x - sx * .95 * g - sz * q * .95 * g, hz = q => k.z - sz * .95 * g + sx * q * .95 * g, oft = r => Math.random() < r * dt;
      if (k.drift && k.amBoden) { const c = FUNKEN[k.stufe]; for (const q of [-1, 1]) { if (c) { for (let i = 0; i < 2; i++) if (oft(55)) L.neu(hx(q), k.y + .15, hz(q), -sx * zufall(2, 6) + zufall(-3, 3), zufall(2, 6), -sz * zufall(2, 6) + zufall(-3, 3), .32, zufall(.25, .55), c[0], c[1], c[2], 1, 16); if (oft(40)) L.neu(hx(q), k.y + .2, hz(q), 0, .4, 0, .12, 1.5, c[0], c[1], c[2], .8); } else if (oft(24)) R.neu(hx(q), k.y + .2, hz(q), 0, 1, 0, .5, .5, 1, 1, 1, .5, 0, 1.8); } }
      const spur = k.drift && k.amBoden && !k.offR && fern < 2500; for (const [n, q] of [[0, -1], [1, 1]]) { if (!spur) { k.alt[n] = null; continue; } const x = hx(q), z = hz(q), y = k.y + .1, a = k.alt[n], b = .15 * g, neu = [[x - sz * b, y, z + sx * b], [x + sz * b, y, z - sx * b]]; if (!a) k.alt[n] = neu; else if ((a[0][0] - neu[0][0]) ** 2 + (a[0][2] - neu[0][2]) ** 2 > .8) { this.fx.spur(a, neu); k.alt[n] = neu; } }
      if (k.b?.r?.art === 'eis' && k.amBoden && k.v > 10 && oft(k.drift ? 60 : 22)) { const q = Math.random() < .5 ? -1 : 1; R.neu(hx(q), k.y + .15, hz(q), -sx * 4 + zufall(-2, 2), zufall(1, 4), -sz * 4 + zufall(-2, 2), .5, zufall(.15, .4), .92, .98, 1, .85, 9); }
      if (k.offR && k.amBoden && k.v > 6 && oft(34)) { const c = k.auf && this.welt.kurz[k.auf - 1].belag === 'schlamm' && !this.welt.kurz[k.auf - 1].hell ? [.5, .33, .2] : k.b?.r ? (b => [b.r, b.g, b.b])(k.b.pf.boden[k.b.r.i]) : [.6, .8, .4], q = Math.random() < .5 ? -1 : 1; R.neu(hx(q), k.y + .2, hz(q), -sx * 3 + zufall(-2, 2), zufall(2, 6), -sz * 3 + zufall(-2, 2), .55, zufall(.3, .7), c[0], c[1], c[2], .9, 14); }
      if (k.boost > 0 || k.sogT > 0) for (const q of [-.36, .36]) if (oft(k.feuer > 0 ? 80 : 48)) { const c = k.funken > 0 ? [.75, 1, .35] : Math.random() < .5 ? [1, .48, .1] : [1, .78, .2]; L.neu(k.x - sx * 1.75 * g - sz * q * g, k.y + .95 * g, k.z - sz * 1.75 * g + sx * q * g, -sx * 5, zufall(-.5, 1.5), -sz * 5, .28, (k.feuer > 0 ? 1.35 : .85) * g, c[0], c[1], c[2], .75, 0, -2); }
      if (k.imSog && k.sog > .25 && oft(40)) { const q = zufall(-1.6, 1.6); L.neu(k.x + sx * 4 - sz * q, k.y + zufall(.4, 2.2), k.z + sz * 4 + sx * q, -sx * 9, 0, -sz * 9, .3, .3, .8, .95, 1, .8); }
      if (k.klebe > 0 && oft(20)) R.neu(hx(zufall(-1, 1)), k.y + .3, hz(zufall(-1, 1)), 0, 1.5, 0, .5, .6, .6, .92, .27, .9, 6); if (k.stun > 0 && oft(16)) L.neu(k.x + Math.sin(this.uhr * 8) * .8, k.y + 2.6, k.z + Math.cos(this.uhr * 8) * .8, 0, .5, 0, .5, .8, 1, .85, .2);
    }
  };

  /* ---------- Wirkung der Ereignisse: läuft auf jedem Gerät gleich ab ---------- */
  KR.Wirkung = {
    wuerfel({ k, i, x }) { const o = this.welt.wuerfel[i]; if (o?.da) this.brich(o, k); if (x) { k.radE = x; k.radZ = k === this.ich ? 2.1 : 1.8; if (k === this.ich) this.hud.rad(x); } },
    muenze({ k, i, n }) { const o = this.welt.muenzen[i]; if (o?.da) this.nimm(o, k); if (!(this.gast && k === this.ich)) k.muenzen = n; },
    klau({ k, o }) { o.muenzen = Math.max(0, o.muenzen - 1); k.muenzen = Math.min(10, k.muenzen + 1); this.klang.fx('muenze', this.laut(k)); },
    extra(e) { this.extras.wirke(e); },
    platz({ k }) { this.extras.platze(k); },
    treffer(e) { this.extras.getroffen(e); },
    klebe(e) { this.extras.geklebt(e); },
    drohneWeg(e) { this.extras.drohneWeg(e); },
    nein() { this.vorab = Math.max(0, this.vorab - 1); }, // Anfrage abgelehnt, der Bestand kommt mit der nächsten Meldung
    fertig({ k, zeit }) { const neu = !k.fertig; k.fertig = 1; k.zeit = zeit; this.ordne(); if (neu && k === this.ich) this.ziel(); else if (neu && k.mensch) this.hud.meldung(`${k.name} ist im Ziel!`); },
    schluss({ t }) { this.hud.meldung(this.ich?.fertig ? 'Warte auf die anderen …' : `Noch ${t} Sekunden bis zum Schluss!`); },
    sieg({ zeiten }) { for (const [k, zeit] of zeiten) { k.zeit = zeit; k.fertig ||= 2; } this.ordne(); this.modus = 'sieg'; this.laeuft = false; this.siegT = 0; this.feier(); },
    // Jemand übernimmt ein KI-Kart oder gibt seins ab
    besetzung({ k, name, mensch, lack = 0 }) { const alt = k.name; Object.assign(k, { name, mensch }); k.lackiere(lack); this.hud.meldung(mensch ? `${name} fährt jetzt mit!` : `${alt} ist weg. Die KI fährt weiter.`); }
  };
}
