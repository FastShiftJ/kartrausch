// Karts, die ein anderes Gerät rechnet: Netzuhr mit anpassungsfähigem Puffer, Überblendung zwischen zwei Meldungen
// und Vorlauf entlang der Strecke.
const klemme = (v, a, b) => Math.min(b, Math.max(a, v));
const winkel = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const daempf = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));

/**
 * Schätzt die Zeit der Gegenstelle und läuft ihr mit einem kleinen Rückstand hinterher, damit immer zwei
 * Lagemeldungen zum Überblenden vorliegen. Unregelmäßige Leitungen (HTTP) vergrößern den Rückstand von selbst.
 */
export class NetClock {
  constructor() {
    this.t = null;
    this.latest = 0;
    this.since = 0;
    this.gap = 0.1;
    this.delay = 0.2;
  }

  receive(t) {
    if (this.t === null) this.t = t - this.delay;
    else if (this.since > 0) this.gap = Math.max(Math.min(this.since, 1.2), this.gap * 0.985);
    this.latest = Math.max(this.latest, t);
    this.since = 0;
  }

  advance(dt) {
    if (this.t === null) return 0;
    this.since += dt;
    this.delay = daempf(this.delay, klemme(this.gap * 1.2 + 0.04, 0.14, 0.9), 1.5, dt);
    const err = this.latest + Math.min(this.since, this.gap) - this.delay - this.t;
    this.t = Math.abs(err) > 1.5 ? this.t + err : this.t + dt * (1 + klemme(err * 2, -0.7, 0.7));
    return this.t;
  }
}

/** Zeitreihe von Lagemeldungen { v: [x, y, z, Winkel, Tempo, Steigtempo, Lenkung, Fortschritt], … }. */
export class Track {
  constructor() {
    this.list = [];
  }

  push(t, s) {
    const last = this.list[this.list.length - 1];
    if (last && t <= last.t) return;
    // Nach einer Pause stand das Kart still: Bewegung erst kurz vor der neuen Meldung beginnen
    if (last && t - last.t > 0.45) this.list.push({ ...last, t: t - 0.1 });
    this.list.push({ ...s, t });
    if (this.list.length > 40) this.list.shift();
  }

  /** Zustand zum Zeitpunkt t mit überblendeten Zahlen oder null ohne Meldung. */
  at(t) {
    const { list } = this;
    if (!list.length) return null;
    while (list.length > 2 && list[1].t <= t) list.shift();
    const a = list[0], b = list[1];
    if (!b || t <= a.t) return a;
    const span = b.t - a.t;
    // Kleine Lücken überbrückt die Fortschreibung, danach bleibt das Kart stehen
    const k = Math.min((t - a.t) / span, 1 + 0.12 / span);
    // Versetzt der Rettungsballon ein Kart, wird nicht überblendet
    if (a.resc !== b.resc || Math.hypot(b.v[0] - a.v[0], b.v[2] - a.v[2]) > 8 + span * 70) return k < 1 ? a : b;
    const v = a.v.map((n, i) => (i === 3 ? winkel(n + winkel(b.v[i] - n) * k) : n + (b.v[i] - n) * k));
    return { ...(k < 1 ? a : b), v };
  }
}

const MAX_VORLAUF = 0.6;         // Sekunden, die ein fremdes Kart höchstens vorausgerechnet wird

/**
 * Führt ein fremdes Kart nach. Bei 35 m/s lägen Karts allein durch den Zeitpuffer sechs bis zehn Meter zurück und jeder
 * sähe sich vorn. Darum rückt die Puppe um Tempo × Rückstand entlang der Strecke vor; Kurven und Rampen macht sie mit.
 */
export class Puppet {
  constructor(sp, clock) {
    this.sp = sp;
    this.clock = clock;
    this.track = new Track();
    this.vorlauf = 0;
    this.boden = {};
    this.von = {};
    this.nach = {};
  }

  fuehre(k, dt) {
    const { sp } = this;
    const t = this.clock.t ?? 0;
    const s = this.track.at(t);
    // Gerade erst übernommen, noch keine Meldung: Die KI fährt so lange weiter
    if (!s) { if (!sp.gast) sp.fahr(k, sp.ki(k, dt), dt); return; }
    const [x, y, z, w, v, vy, st, prog] = s.v;
    if (s.resc && !(k.resc > 0)) { sp.platscher(k); this.vorlauf = 0; }
    if (!s.resc && k.resc > 0) k.inv = Math.max(k.inv, 1.5);
    if (s.resc || k.resc > 0) k.si = [-1, -1, -1];
    k.resc = s.resc ? 1 : 0;

    const luecke = klemme(sp.zeit - t, 0, MAX_VORLAUF);
    this.vorlauf = s.resc ? 0 : daempf(this.vorlauf, Math.max(0, v) * luecke, 7, dt);
    const alt = k.mi;
    k.mi = this.mi ?? k.mi;
    let b0 = sp.boden(x, z, k, this.boden);
    // Weit weg von der letzten bekannten Stelle (Ballonrettung, lange Funkpause): auf der ganzen Strecke neu suchen
    if (b0.ueber > 12) { k.mi = -1; b0 = sp.boden(x, z, k, this.boden); }
    this.mi = b0.mi;
    k.mi = alt;
    const { pf, r } = b0;
    const weit = pf === sp.welt.haupt ? this.vorlauf : klemme(this.vorlauf, 0, Math.max(0, pf.len - r.s - 0.5));
    const p = pf.ort(r.s, r.d, this.von), q = pf.ort(r.s + weit, r.d, this.nach);
    k.x = x + q.x - p.x;
    k.z = z + q.z - p.z;
    k.w = winkel(w + winkel(q.w - p.w));
    if (Math.abs(sp.vor(k.s, b0.s) - sp.welt.L / 2) < sp.welt.L / 2 - 40) { k.mi = b0.mi; k.s = b0.s; }
    const b = sp.boden(k.x, k.z, k, k.b ||= {});
    const lage = q.y + y - p.y;
    const amBoden = s.amBoden && lage - b.h < 0.7;
    k.y = s.resc ? y : amBoden ? b.h : Math.max(b.h, lage);
    if (amBoden && !k.amBoden && k.vy < -5) k.landT = 0.22;
    const f = Math.sin(k.w) * Math.sin(q.w) + Math.cos(k.w) * Math.cos(q.w);
    Object.assign(k, {
      v, vy, st, prog: prog + weit, amBoden, s: b.s, mi: b.mi, auf: b.nr, offR: !b.strasse, hoch: k.y - b.h, zy: b.h,
      nz: b.steig * f, drift: s.drift, stufe: s.stufe, trick: s.trick ? 1 : 0, imSog: s.imSog,
    });
    k.boost = s.boost ? Math.max(k.boost, 0.15) : 0;
    k.sogT = s.sogT ? 0.15 : 0;
    if (b.pf === sp.welt.haupt) k.q = b.d;
    k.quer += (k.drift * 0.15 - k.quer) * Math.min(1, dt * 6);
  }

  /** Gibt das Kart an die Rechnung dieses Geräts zurück. */
  loese(k) {
    Object.assign(k, { fern: null, route: null, scR: {}, dTaste: false, drift: 0, dl: 0, stufe: 0, trick: 0, fx: 0, fz: 0, lat: k.q, planT: 0, festT: 0, warteE: 3, gleich: null, sog: 0, ein: {} });
    if (k.resc > 0) k.resc = 1;
  }
}
