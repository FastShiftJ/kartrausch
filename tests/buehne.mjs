// Prüfstand ohne Browser: lädt die Spieldateien je Gerät in eine eigene Umgebung mit Attrappen für Bild, Ton und Anzeige.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
const code = ['lib/three.min.js', 'js/basis.js', 'js/strecke.js', 'js/deko.js', 'js/rummelinsel.js', 'js/sahnegipfel.js', 'js/fahrer.js', 'js/effekte.js', 'js/extras.js', 'js/rennen.js'].map((f) => new vm.Script(readFileSync(new URL(f, root), 'utf8'), { filename: f }));

/** Nimmt jeden Zugriff und Aufruf hin. */
const stumm = () => {
  const p = new Proxy(function f() {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : p), apply: () => p, set: () => true });
  return p;
};

/** Ein Gerät mit eigener Strecke, eigenen Karts und einem Steuer-Bot anstelle des Spielers. */
export function geraet(name) {
  const window = { devicePixelRatio: 1 };
  const document = { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => stumm(), addEventListener() {} }), createElementNS: () => ({ style: {}, addEventListener() {} }) };
  const ctx = vm.createContext({ window, document, console: { ...console, warn() {} }, performance, setTimeout, clearTimeout, Image: class {} });
  ctx.self = ctx.globalThis;
  for (const s of code) s.runInContext(ctx);
  const KR = window.KR || vm.runInContext('KR', ctx);
  const THREE = vm.runInContext('THREE', ctx);
  const log = [], szene = new THREE.Scene();
  const nichts = () => {};
  const sp = Object.assign(Object.create(KR.Rennen), {
    name, log, uhr: 0, modus: 'titel', karts: [], ich: null, wackel: 0, szene, kam: new THREE.PerspectiveCamera(), laut: () => 0,
    klang: { fx: nichts, lied: nichts }, hud: { meldung: (t) => log.push(['meldung', t]), gross: nichts, tinte: nichts, rad: nichts, gerufen: nichts },
    fx: { rauch: { neu: nichts }, licht: { neu: nichts }, splitter: nichts, spur: nichts, weg: nichts, schatten: () => new THREE.Object3D() },
    countdown: nichts, los: () => log.push(['los']), ziel: () => log.push(['ziel', sp.ich.zeit]), feier: () => { log.push(['feier']); }, feierTakt: nichts,
    halt: null, eingabe() { const e = this.halt || this.ki(this.ich, 1 / 60); this.ich.kiF = 1; return e; },
  });
  sp.kennung = KR.kennung();
  sp.extras = new KR.Extras(sp);
  sp.pool = KR.FAHRER.map((d, i) => { const k = new KR.Kart(d, i); k.sch = sp.fx.schatten(); sp.extras.zubehoer(k); return k; });
  sp.ladeKurs(0);
  // Protokoll aller Wirkungen dieses Geräts
  const wende = sp.wende;
  sp.wende = function w(typ, e) { log.push([typ, e]); wende.call(this, typ, e); };
  sp.KR = KR;
  return sp;
}

export const TICK = 1 / 60;

/** Leitung mit unregelmäßiger Laufzeit; die Reihenfolge je Empfänger bleibt erhalten. */
export class Leitung {
  constructor(min = 0.03, max = 0.09) { Object.assign(this, { min, max, now: 0, wire: [], bytes: 0, count: 0 }); }

  post(to, text) {
    this.bytes += text.length;
    this.count++;
    const letzte = this.wire.findLast((w) => w.to === to)?.at || 0;
    this.wire.push({ to, text, at: Math.max(this.now + this.min + Math.random() * (this.max - this.min), letzte) });
  }

  liefere(ziel) {
    for (let i; (i = this.wire.findIndex((w) => w.at <= this.now)) >= 0;) {
      const [{ to, text }] = this.wire.splice(i, 1);
      ziel(to, JSON.parse(text));
    }
  }
}

export function pruefer() {
  const p = { fehler: 0 };
  p.check = (ok, text) => {
    console.log(ok ? '  ok    ' : '  FEHLER', text);
    if (!ok) { p.fehler++; process.exitCode = 1; }
  };
  return p;
}
