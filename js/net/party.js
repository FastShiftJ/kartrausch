// Gruppe: verbindet den Raum im Netz mit Lobby und Rennen. Der Gastgeber verwaltet Teilnehmer, Vorgaben und Start,
// Mitspieler folgen ihm. Nichts davon wird gespeichert.
//   Mitspieler → Gastgeber: hi {v,name,f} · me {name,f} · in · out · c … (Lage und Anfragen)
//   Gastgeber → Mitspieler: lobby {players,options,running} · start Zustand · stop · no Text · u … (Lage)
import { Emitter } from '../core/emitter.js';
import { worldMark } from './codec.js';
import { HostSession } from './hostSession.js';
import { RemoteSession } from './remoteSession.js';
import { ClientRoom, HostRoom } from './room.js';

const SILENT_PEER = 25;          // Sekunden ohne Lebenszeichen, nach denen ein Mitspieler als gegangen gilt
const SILENT_HOST = 20;
const DRIVERS = 6;               // wählbare Fahrer; jeder fährt nur einmal mit
const VERSION_TEXT = 'Eure Spielversionen unterscheiden sich. Ladet beide die Seite neu und versucht es noch einmal.';

const cleanName = (n) => String(n ?? '').replace(/[\p{C}]/gu, '').trim().slice(0, 14) || 'Spieler';
const cleanLevel = (n) => (n === 0 || n === 2 ? n : 1);
const cleanIndex = (n, max) => (Number.isInteger(n) && n >= 0 && n < max ? n : 0);

/** Ereignisse: change · start · stop · notice {text} · lost {text, host} */
export class Party extends Emitter {
  /** sp ist das Spiel, me() liefert { name, f, l }: eigener Name, Wunschfahrer und Lackierung. */
  constructor(sp, me) {
    super();
    this.sp = sp;
    this.me = me;
    this._reset();
    this.error = '';
    this.lastCode = '';
  }

  _reset() {
    this.role = null;            // null | 'host' | 'client'
    this.busy = null;            // 'host' | 'join' während des Verbindungsaufbaus
    this.room = null;
    this.players = [];           // [{ id, name, f, l }], Gastgeber zuerst
    this.options = { stufe: 1, kurs: 0 };
    this.running = false;
    this.session = null;
  }

  get active() { return !!this.role; }
  get code() { return this.room?.code || ''; }
  get id() { return this.room?.id ?? 0; }
  get link() { return `${location.origin}${location.pathname}?room=${this.code}`; }
  get others() { return this.players.filter((p) => p.id !== this.id); }
  get self() { return this.players.find((p) => p.id === this.id); }

  // ---------------------------------------------------------------- Verbindung

  async host(stufe = 1, kurs = 0, code = null) {
    const room = await this._connect('host', () => HostRoom.create(code));
    if (!room) return;
    this.options = { stufe: cleanLevel(stufe), kurs: cleanIndex(kurs, 4) };
    room.on('close', ({ id }) => this._gone(id));
    room.on('message', ({ id, msg }) => this._fromClient(id, msg));
    this._person(0, this.me());
  }

  async join(code) {
    const room = await this._connect('join', () => ClientRoom.join(code));
    if (!room) return;
    room.on('message', ({ msg }) => this._fromHost(msg));
    room.send(['hi', { v: worldMark(this.sp), ...this.me() }]);
    this.emit('change');
  }

  async _connect(kind, open) {
    this.leave();
    this.error = '';
    this.busy = kind;
    const ticket = this.ticket = {};
    this.emit('change');
    let room = null, error = '';
    try {
      room = await open();
    } catch (err) {
      error = err.message;
    }
    // Zwischendurch abgebrochen: die späte Verbindung gleich wieder schließen
    if (this.ticket !== ticket) { room?.destroy(); return null; }
    this.busy = null;
    if (!room) {
      this.error = error;
      this.emit('change');
      return null;
    }
    this.role = kind === 'host' ? 'host' : 'client';
    this.room = room;
    this.lastCode = room.code;
    room.on('lost', ({ reason }) => this._lost(reason));
    return room;
  }

  /** Raum verlassen oder schließen; bricht auch einen laufenden Verbindungsaufbau ab. */
  leave() {
    this.ticket = null;
    clearTimeout(this.meTimer);
    this._drop();
    this.room?.destroy();
    this._reset();
  }

  /** Löst das Rennen vom Netz. */
  _drop() {
    if (this.session && this.sp.netz === this.session) this.sp.netz = null;
    this.session = null;
  }

  _lost(reason) {
    const host = this.role === 'host';
    const text = reason === 'hostleft' ? 'Der Gastgeber hat den Raum verlassen.'
      : host ? 'Die Verbindung zum Vermittler ist abgerissen, der Raum ist geschlossen.' : 'Die Verbindung zum Gastgeber ist abgerissen.';
    // Der Gastgeber fährt ein laufendes Rennen allein weiter, für die anderen übernimmt die KI
    if (host && this.session) for (const id of [...this.session.peers.keys()]) this.session.remove(id);
    this.leave();
    this.error = text;
    this.emit('lost', { text, host });
  }

  // ---------------------------------------------------------------- Eigene Angaben

  /** Name oder Wunschfahrer geändert; beim Tippen kurz warten, damit nicht jeder Buchstabe verschickt wird. */
  updateMe(wait = 0) {
    if (!this.active) return;
    clearTimeout(this.meTimer);
    this.meTimer = setTimeout(() => {
      if (this.role === 'client') this.room.send(['me', this.me()]);
      else if (this.role) this._person(0, this.me());
    }, wait);
  }

  setLevel(n) {
    if (this.role !== 'host') return;
    this.options.stufe = cleanLevel(n);
    this._share();
  }

  setCourse(n) {
    if (this.role !== 'host' || this.session) return;
    this.options.kurs = cleanIndex(n, 4);
    this._share();
  }

  // ---------------------------------------------------------------- Gastgeber

  _person(id, { name, f, l }) {
    const p = this.players.find((q) => q.id === id);
    let wish = cleanName(name);
    // Gleiche Namen unterscheidbar machen
    for (let n = 2; this.players.some((q) => q !== p && q.name === wish); n++) wish = `${cleanName(name).slice(0, 12)} ${n}`;
    // Ein Fahrer gehört dem, der ihn zuerst wählt. Während des Rennens bleibt jeder bei seinem.
    const free = (i) => Number.isInteger(i) && i >= 0 && i < DRIVERS && !this.players.some((q) => q !== p && q.f === i);
    const racing = p && this.session && (id === 0 || this.session.peers.has(id));
    const driver = racing ? p.f : free(f) ? f : p ? p.f : [0, 1, 2, 3].find(free);
    const paint = racing ? p.l : cleanIndex(l, 7);
    if (p) Object.assign(p, { name: wish, f: driver, l: paint });
    else this.players.push({ id, name: wish, f: driver, l: paint });
    this._share();
  }

  _share() {
    this.room.broadcast(['lobby', { players: this.players, options: this.options, running: this.running }]);
    this.emit('change');
  }

  _fromClient(id, msg) {
    if (!Array.isArray(msg)) return;
    const [type, data] = msg;
    const known = this.players.some((p) => p.id === id);
    if (type === 'c') this.session?.peers.get(id)?.receive(msg);
    else if (type === 'hi' && !known) {
      if (data?.v !== worldMark(this.sp)) {
        this.room.send(id, ['no', VERSION_TEXT]);
        setTimeout(() => this.room?.kick(id), 600);
        return;
      }
      this._person(id, data);
      this._admit(id);
    } else if (!known) return;
    else if (type === 'me' && data) this._person(id, data);
    else if (type === 'in') this._admit(id);
    else if (type === 'out') this.session?.remove(id);
  }

  _gone(id) {
    if (!this.players.some((p) => p.id === id)) return;
    this.session?.remove(id);
    this.players = this.players.filter((p) => p.id !== id);
    this._share();
  }

  /** Nimmt jemanden ins laufende Rennen auf, sofern das KI-Kart seines Fahrers noch unterwegs ist. */
  _admit(id) {
    const s = this.session;
    if (!s || s.peers.has(id)) return;
    const { name, f, l } = this.players.find((p) => p.id === id);
    if (s.add(id, name, f, l)) this._sendStart(id);
  }

  _sendStart(id) {
    this.room.send(id, ['start', this.session.snapshot(id)]);
  }

  /** Startet ein Rennen für alle im Raum. */
  launch() {
    if (this.role !== 'host') return;
    const { room } = this;
    this._drop();
    this.running = true;
    this.session = new HostSession(this.sp, this.players, this.options.stufe, (id, text) => room.sendText(id, text), undefined, this.options.kurs);
    this.emit('start');
    for (const id of this.session.peers.keys()) this._sendStart(id);
    this._share();
  }

  // ---------------------------------------------------------------- Mitspieler

  _fromHost(msg) {
    if (!Array.isArray(msg)) return;
    const [type, data] = msg;
    if (type === 'u') this.session?.receive(msg);
    else if (type === 'lobby') {
      Object.assign(this, { players: data.players, options: data.options, running: data.running });
      this.emit('change');
    } else if (type === 'start') {
      const { room } = this;
      this._drop();
      this.session = new RemoteSession(this.sp, data, (m) => room.send(m));
      this.running = true;
      this.emit('start');
    } else if (type === 'stop') {
      const riding = !!this.session;
      this.running = false;
      this._drop();
      if (riding) this.emit('stop');
      this.emit('change');
    } else if (type === 'no') {
      this.leave();
      this.error = String(data);
      this.emit('lost', { text: this.error });
    }
  }

  /** In das laufende Rennen einsteigen. */
  enter() {
    this.room.send(['in']);
  }

  // ---------------------------------------------------------------- Rennen

  /** Rennen verlassen: Beim Gastgeber ist es für alle vorbei, Mitspieler verlassen nur das Rennen, nicht den Raum. */
  quit() {
    if (!this.session) return;
    this._drop();
    if (this.role === 'client') { this.room.send(['out']); return; }
    this.running = false;
    this.room.broadcast(['stop']);
    this._share();
  }

  /** Das Rennen ist entschieden: Die Siegerehrung läuft auf jedem Gerät für sich. */
  finish() {
    if (!this.session) return;
    this.session.nach(0);        // letzte Ereignisse noch verschicken
    this._drop();
    this.running = false;
    if (this.role === 'host') this._share();
  }

  /** Überwacht während des Rennens, ob alle noch antworten. */
  watch() {
    const s = this.session;
    if (!s) return;
    if (this.role === 'client') {
      if (s.silence > SILENT_HOST) this._lost('silent');
      else if (s.silence > 2) this.emit('notice', { text: 'Verbindung zum Gastgeber stockt' });
      return;
    }
    for (const [id, p] of s.peers) {
      if (performance.now() - p.seen < SILENT_PEER * 1000) continue;
      this.room.kick(id);
      this._gone(id);
    }
  }
}
