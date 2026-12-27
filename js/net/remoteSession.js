// Sitzung eines Mitspielers: Das eigene Kart fährt sofort auf diesem Gerät. Alles andere – übrige Karts, Extras, Treffer,
// Endstand – kommt vom Gastgeber. Eingesammeltes und ausgelöste Extras zeigt das Gerät gleich und fragt dafür an.
import { applyGame, packKart, unpack, unpackKart } from './codec.js';
import { NetClock, Puppet } from './puppet.js';

const SEND = 0.1;
const URGENT = 0.045;
const KNOWN = ['wuerfel', 'muenze', 'klau', 'extra', 'platz', 'treffer', 'klebe', 'drohneWeg', 'nein', 'fertig', 'schluss', 'sieg', 'besetzung'];

export class RemoteSession {
  /** send(msg) verschickt eine Nachricht an den Gastgeber. */
  constructor(sp, snap, send, now = () => performance.now()) {
    this.sp = sp;
    this.send = send;
    this.now = now;
    this.clock = new NetClock();
    this.clock.receive(snap.zeit);
    this.rtt = null;
    this.queue = [];
    this.acts = [];
    this.asked = 0;              // Zahl aller bisher gestellten Anfragen
    this.sinceSend = SEND;
    this.heard = now();
    applyGame(sp, snap, snap.you);
    sp.gast = true;
    sp.netz = this;
    sp.karts = [...sp.pool.filter((k) => k !== sp.ich), sp.ich];
    for (const k of sp.pool) if (k !== sp.ich) k.fern = new Puppet(sp, this.clock);
  }

  /** Sekunden seit der letzten Nachricht des Gastgebers. */
  get silence() {
    return (this.now() - this.heard) / 1000;
  }

  receive([, t, karts, events, me, echo]) {
    const { sp } = this;
    this.heard = this.now();
    this.clock.receive(t);
    if (echo) {
      const r = Math.max(0, this.heard - echo[0] - echo[1]) / 1000;
      this.rtt = this.rtt === null || r < this.rtt ? r : this.rtt + (r - this.rtt) * 0.05;
    }
    for (const [fi, ...p] of karts) {
      const k = sp.pool[fi], s = unpackKart(p);
      if (k?.fern && s) k.fern.track.push(t, s);
    }
    for (const e of events) this.queue.push(e);
    if (me) this.queue.push(['me', me]);
  }

  /** Vom Rennkern gerufen: Bitte um eine Entscheidung. */
  frage(typ, wert) {
    this.acts.push([typ, wert]);
    this.asked++;
    this.sinceSend = Math.max(this.sinceSend, SEND - URGENT);
  }

  vor(dt) {
    const { sp, clock } = this;
    clock.advance(dt);
    // Partiezeit des Gastgebers in diesem Augenblick: letzte Meldung, seither vergangene Zeit und halber Weg hin und zurück
    const soll = clock.latest + Math.min(clock.since, 0.6) + Math.min(0.4, (this.rtt ?? 0.06) / 2);
    const err = soll - sp.zeit;
    if (Math.abs(err) > 1) { sp.zeit = soll; sp.rate = 1; } else sp.rate = 1 + Math.min(0.3, Math.max(-0.3, err * 1.5));
    for (const [typ, e] of this.queue.splice(0)) {
      if (typ === 'me') this._setMe(e);
      else if (KNOWN.includes(typ) && (sp.modus !== 'sieg')) sp.wende(typ, unpack(e, sp.pool));
    }
  }

  nach(dt) {
    this.sinceSend += dt;
    if (this.sinceSend < SEND) return;
    this.sinceSend = 0;
    const { sp } = this;
    this.send(['c', Math.round(sp.zeit * 1000) / 1000, packKart(sp.ich), this.acts.splice(0), Math.round(this.now())]);
  }

  /** Bestand laut Gastgeber. Er gilt erst, wenn alle eigenen Anfragen darin berücksichtigt sind. */
  _setMe([acts, muenzen, extra, dreht]) {
    const k = this.sp.ich;
    if (acts !== this.asked || k.fertig) return;
    k.muenzen = muenzen;
    if (dreht || k.radZ > 0) return;
    k.extra = extra;
  }
}
