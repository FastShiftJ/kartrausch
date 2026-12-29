// Sitzung des Gastgebers: Sein Browser rechnet das maßgebliche Rennen. Karts der Mitspieler führt er aus deren Meldungen
// nach, über Würfel, Münzen, Extras, Treffer, KI und Endstand entscheidet er. Mitspieler fragen an, er prüft.
//   Mitspieler → Gastgeber: ['c', Zeit, Kart | 0, Anfragen, eigene Uhr in ms]
//   Gastgeber → Mitspieler: ['u', Zeit, Karts, Ereignisse, eigener Bestand | 0, [Uhr des Mitspielers, Verweildauer] | 0]
import { pack, packGame, packKart, unpackKart } from './codec.js';
import { NetClock, Puppet } from './puppet.js';

const SEND = 0.1;                // Sekunden zwischen zwei Lagemeldungen
const URGENT = 0.045;            // bei Ereignissen, die ein Mensch sofort spürt
const NAH = 16;                  // so weit darf ein angefragter Würfel höchstens vom gemeldeten Kart entfernt sein
const KULANZ = 0.7;              // Sekunden, in denen zwei dasselbe einsammeln dürfen: Jeder sah es auf seinem Gerät noch da
const MAX_ACTS = 40;

/** Ein Mitspieler beim Gastgeber. */
class Peer {
  constructor(session, id, kart) {
    this.session = session;
    this.id = id;
    this.kart = kart;
    this.clock = new NetClock();
    this.puppet = new Puppet(session.sp, this.clock);
    this.latest = null;          // neueste gemeldete Lage, ungeglättet
    this.acts = 0;               // Zahl der bearbeiteten Anfragen
    this.me = '';
    this.echo = null;
    this.ziel = null;            // gemeldete Zielzeit, bis die Lage dazu passt
    this.seen = session.now();
    kart.fern = this.puppet;
  }

  receive([, t, kart, acts, ms]) {
    const { session } = this;
    const { sp } = session;
    this.seen = session.now();
    if (Number.isFinite(ms)) this.echo = [ms, this.seen];
    if (!Number.isFinite(t) || Math.abs(t - sp.zeit) > 5) return;
    this.clock.receive(t);
    const s = kart ? unpackKart(kart) : null;
    if (s) {
      this.puppet.track.push(t, s);
      this.latest = s;
    }
    if (Array.isArray(acts)) {
      this.acts += acts.length;
      for (const a of acts.slice(0, MAX_ACTS)) if (Array.isArray(a)) session.request(this, a[0], a[1]);
    }
    if (this.ziel !== null) session.finish(this);
  }
}

export class HostSession {
  /** people: [{ id, name, f, l }], Gastgeber zuerst. send(id, text) verschickt. */
  constructor(sp, people, stufe, send, now = () => performance.now(), kurs = 0) {
    this.sp = sp;
    this.sendText = send;
    this.now = now;
    this.peers = new Map();
    this.events = [];
    this.sent = new Map();
    this.sinceSend = 0;
    sp.aufbau(people.map(({ f, name, l }) => ({ f, name, lack: l })), people[0].f, stufe, { kurs });
    sp.modus = 'start';
    sp.netz = this;
    for (const { id, f } of people.slice(1)) this.peers.set(id, new Peer(this, id, sp.pool[f]));
  }

  // ---------------------------------------------------------------- Teilnehmer

  /** Nimmt jemanden ins laufende Rennen auf: Er übernimmt das KI-Kart seines Fahrers. Liefert false, wenn das nicht mehr geht. */
  add(id, name, f, lack = 0) {
    const { sp } = this;
    const k = sp.pool[f];
    if (!k || k.mensch || k.fertig || !['start', 'rennen'].includes(sp.modus)) return false;
    k.kiF = 1;
    this.peers.set(id, new Peer(this, id, k));
    this.ereignisAlle('besetzung', { k, name, mensch: true, lack });
    return true;
  }

  /** Die KI fährt für jemanden weiter, der gegangen ist. */
  remove(id) {
    const peer = this.peers.get(id);
    if (!peer) return;
    this.peers.delete(id);
    const k = peer.kart;
    peer.puppet.loese(k);
    if (this.sp.modus !== 'sieg') this.ereignisAlle('besetzung', { k, name: k.d.name, mensch: false });
  }

  ereignisAlle(typ, e) {
    this.sp.wende(typ, e);
    this.ereignis(typ, e);
  }

  /** Vollständiger Zustand für jemanden, der jetzt einsteigt. Noch nicht verteilte Ereignisse stecken schon darin. */
  snapshot(id) {
    if (this.events.length) this._distribute();
    return { ...packGame(this.sp), you: this.peers.get(id).kart.fi };
  }

  // ---------------------------------------------------------------- Anfragen der Mitspieler

  /** Prüft und erledigt eine Anfrage. Für Entfernungen zählt die neueste gemeldete Lage. */
  request(peer, typ, q) {
    const { sp } = this;
    const { kart: k, latest } = peer;
    if (sp.modus !== 'rennen' || !latest) return;
    const [x, , z] = latest.v;
    const nah = (o, x0 = o.x, z0 = o.z, r = NAH) => Math.hypot(x0 - x, z0 - z) < r;
    const zuHaben = (o, dauer) => o.da || dauer - o.t < KULANZ || o.t < KULANZ;
    switch (typ) {
      case 'wuerfel': {
        const o = sp.welt.wuerfel[q];
        if (o && !k.fertig && nah(o) && zuHaben(o, 3.2)) sp.holeWuerfel(k, q);
        return;
      }
      case 'muenze': {
        const o = sp.welt.muenzen[q];
        // Mit Magnet fliegen Münzen von weiter her zu
        if (o && !k.fertig && nah(o, o.x0, o.z0, k.magnet > 0 ? 45 : NAH) && zuHaben(o, 14)) sp.holeMuenze(k, q);
        return;
      }
      case 'pfuetze': {
        const p = sp.extras.pPool[q];
        if (p?.da && nah(p)) sp.extras.klebt(k, q);
        return;
      }
      case 'extra':
        if (!k.fertig && k.extra && k.extra === q) sp.extras.nutze(k, true);
        else this.ereignis('nein', {}, peer.id);
        return;
      case 'fertig':
        if (Number.isFinite(q) && !k.fertig) { peer.ziel = q; this.finish(peer); }
        return;
      default:
    }
  }

  /** Zieleinlauf gilt, sobald die gemeldete Lage hinter der Ziellinie liegt. Es zählt die Zeit des Mitspielers. */
  finish(peer) {
    const { sp } = this;
    const { kart: k } = peer;
    if (sp.modus !== 'rennen' || k.fertig) { peer.ziel = null; return; }
    if (peer.latest.v[7] < sp.welt.L * sp.rundenZahl - 2) return;
    const zeit = Math.min(sp.rz, Math.max(sp.rz - 2, peer.ziel));
    peer.ziel = null;
    sp.ereignis('fertig', { k, zeit });
  }

  // ---------------------------------------------------------------- Verteilung

  /** Vom Rennkern gerufen: Etwas ist entschieden. an nennt einen einzelnen Empfänger. */
  ereignis(typ, e, an = null) {
    if (!this.peers.size) return;
    this.events.push({ an, item: [typ, pack(e)] });
    // Was ein Mitspieler unmittelbar spürt, geht schneller hinaus
    if (!['muenze', 'klau'].includes(typ)) this.sinceSend = Math.max(this.sinceSend, SEND - URGENT);
  }

  /** Vor den Rechenschritten eines Bildes. */
  vor(dt) {
    for (const p of this.peers.values()) p.clock.advance(dt);
  }

  /** Nach den Rechenschritten eines Bildes. */
  nach(dt) {
    this.sinceSend += dt;
    if (this.sinceSend >= SEND || this.sp.modus === 'sieg') this._distribute();
  }

  _me({ kart: k, acts }) {
    return JSON.stringify([acts, k.muenzen, k.extra, k.radZ > 0 ? 1 : 0]);
  }

  _distribute() {
    this.sinceSend = 0;
    const { sp } = this;
    const { events } = this;
    this.events = [];
    if (!this.peers.size) return;
    const karts = [];
    for (const k of sp.pool) {
      const p = packKart(k);
      const s = p.join();
      if (this.sent.get(k.fi) === s) continue;
      this.sent.set(k.fi, s);
      karts.push([k.fi, ...p]);
    }
    const shared = JSON.stringify([Math.round(sp.zeit * 1000) / 1000, karts]).slice(1, -1);
    for (const p of this.peers.values()) {
      const me = this._me(p);
      const own = events.filter((e) => e.an === null || e.an === p.id).map((e) => e.item);
      const echo = p.echo ? [p.echo[0], Math.round(this.now() - p.echo[1])] : 0;
      p.echo = null;
      this.sendText(p.id, `["u",${shared},${JSON.stringify(own)},${me === p.me ? 0 : me},${JSON.stringify(echo)}]`);
      p.me = me;
    }
  }
}
