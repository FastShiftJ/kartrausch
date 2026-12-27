// Jede Aktion muss beim Gastgeber und bei allen Mitspielern ankommen, unmögliche Anfragen dürfen nichts bewirken.
// Ohne Browser. Aufruf: node tests/actions.mjs
import { HostSession } from '../js/net/hostSession.js';
import { packKart, unpackKart } from '../js/net/codec.js';
import { RemoteSession } from '../js/net/remoteSession.js';
import { geraet, Leitung, pruefer, TICK } from './buehne.mjs';

const { check } = pruefer();
const leitung = new Leitung(0.02, 0.06);
const ms = () => leitung.now * 1000;
const [A, B, C] = ['Anna', 'Ben', 'Cem'].map(geraet);
const host = new HostSession(A, [A, B, C].map((s, i) => ({ id: i, name: s.name, f: i })), 1, (id, t) => leitung.post(id, t), ms);
const ruhe = { gas: false, brems: false, lenk: 0, drift: false };
for (const s of [A, B, C]) s.halt = ruhe;
// Die KI steht still und setzt nichts ein, damit nur die geprüfte Aktion wirkt
A.ki = () => ruhe;
const alle = [A, B, C];
const gaeste = new Map();
const rein = (id, s) => gaeste.set(id, new RemoteSession(s, JSON.parse(JSON.stringify(host.snapshot(id))), (m) => leitung.post(0, JSON.stringify([id, m])), ms));
rein(1, B);
rein(2, C);
const lauf = (t) => {
  for (const ende = leitung.now + t; leitung.now < ende;) {
    leitung.now += TICK;
    for (const s of [host, ...gaeste.values()]) { s.vor(TICK); s.sp.takt(TICK); s.nach(TICK); }
    leitung.liefere((to, m) => { if (to) gaeste.get(to)?.receive(m); else host.peers.get(m[0])?.receive(m[1]); });
  }
};
/** Stellt ein Kart auf dem Gerät, das es rechnet, an Streckenmeter s. */
const stelle = (f, s, d = 0) => {
  const sp = f === 1 ? B : f === 2 ? C : A, k = sp.pool[f], o = sp.welt.haupt.ort(s, d);
  Object.assign(k, { x: o.x, y: o.y, z: o.z, w: o.w, v: 0, vy: 0, s, mi: o.i, si: [-1, -1, -1], auf: 0, prog: s, lat: d, q: d, fx: 0, fz: 0, amBoden: true });
};
const frei = () => { for (const sp of alle) for (const k of sp.pool) Object.assign(k, { stun: 0, klebe: 0, platt: 0, halt: 0, inv: 0, blase: 0, riese: 0, tinte: 0, magnet: 0, boost: 0, muenzen: 0, extra: null, radZ: 0 }); };
const ueberall = (f, test) => alle.every((sp) => test(sp.pool[f]));
const gib = (f, id) => { A.pool[f].extra = id; lauf(0.4); };

lauf(5.6);
check(alle.every((s) => s.modus === 'rennen'), 'alle starten');
check(Math.max(...alle.map((s) => s.zeit)) - Math.min(...alle.map((s) => s.zeit)) < 0.04, 'gemeinsame Uhr auf 40 ms genau');
// Ben 40 m hinter Anna, Cem 40 m vor ihr, KI weit weg
const reihe = () => { [[0, 440], [1, 400], [2, 480], [3, 1000], [4, 1010], [5, 1020], [6, 1030], [7, 1040]].forEach(([f, s]) => stelle(f, s)); lauf(0.8); frei(); };
reihe();
check([0, 1, 2].every((f) => ueberall(f, (k) => Math.hypot(k.x - A.pool[f].x, k.z - A.pool[f].z) < 0.3)), 'Karts stehen überall am selben Ort');
check(alle.every((s) => s.rang.map((k) => k.fi).join() === A.rang.map((k) => k.fi).join()), 'gleiche Platzierung');

console.log('Bewegung');
const x0 = B.ich.x, z0 = B.ich.z;
B.halt = { ...ruhe, gas: true };
lauf(1.5);
B.halt = ruhe;
lauf(3);
const weit = Math.hypot(B.ich.x - x0, B.ich.z - z0);
check(weit > 15 && ueberall(1, (k) => Math.hypot(k.x - B.ich.x, k.z - B.ich.z) < 0.4), `Ben fährt ${weit.toFixed(0)} m, alle sehen ihn am selben Ort`);

const extras = [
  ['chili', (k) => k.feuer > 0], ['blase', (k) => k.blase > 0], ['riese', (k) => k.riese > 0], ['magnet', (k) => k.magnet > 0], ['blitz', (k) => k.funken > 0],
];
for (const [f, sp] of [[1, B], [0, A]]) {
  console.log(`Extras von ${sp.name}`);
  for (const [id, test] of extras) {
    reihe();
    gib(f, id);
    const da = sp.ich.extra === id;
    sp.extras.druecke();
    lauf(0.35);
    check(da && ueberall(f, test) && ueberall(f, (k) => k.extra === null), id);
    if (id === 'blitz') check(ueberall(2, (k) => k.halt > 0 || k.stun > 0 || k.v < 1), 'blitz bremst die Vorderen');
  }
  reihe();
  gib(f, 'tinte');
  sp.extras.druecke();
  lauf(0.35);
  check(ueberall(2, (k) => k.tinte > 0), 'tinte trifft Cem vorn');
  reihe();
  gib(f, 'drohne');
  sp.extras.druecke();
  lauf(0.35);                   // Anfrage und Meldung brauchen zusammen bis zu 0,21 s
  const fliegt = alle.every((s) => s.extras.dPool.some((d) => d.da));
  check(fliegt, 'drohne ist überall in der Luft');
  const ziel = f === 1 ? 0 : 2;
  lauf(3);
  check(alle.every((s) => s.log.some(([t, e]) => t === 'treffer' && e.k.fi === ziel && e.von.fi === f)), `drohne trifft ${A.pool[ziel].name}`);
  // Eine zweite Drohne kann noch unterwegs sein; überall muss es dieselbe sein, bis auf die Laufzeit einer Meldung
  const zahl = () => alle.map((s) => s.extras.dPool.filter((d) => d.da).length);
  let gleich = false;
  for (let i = 0; i < 20 && !gleich; i++) { lauf(1 / 60); gleich = new Set(zahl()).size === 1; }
  check(gleich, `gleich viele Drohnen in der Luft (${zahl()})`);
  reihe();
  gib(f, 'pfuetze');
  sp.extras.druecke();
  lauf(0.35);
  const p = alle.map((s) => s.extras.pPool.find((q) => q.da));
  check(p.every((q) => q && Math.hypot(q.x - p[0].x, q.z - p[0].z) < 0.01), 'pfuetze liegt überall am selben Ort');
  const opfer = f === 1 ? C : B;
  stelle(opfer.ich.fi, 1500);
  lauf(0.3);
  Object.assign(opfer.ich, { x: p[0].x, y: p[0].y, z: p[0].z, mi: opfer.welt.haupt.such(p[0].x, p[0].z).i });
  opfer.ich.s = opfer.ich.mi * opfer.welt.haupt.st;
  lauf(0.6);
  check(ueberall(opfer.ich.fi, (k) => k.klebe > 0) && alle.every((s) => !s.extras.pPool.some((q) => q.da)), `pfuetze klebt ${opfer.name} fest und ist überall weg`);
}

console.log('Treffer, Schutz, Riese');
reihe();
A.pool[1].blase = 5;
A.extras.treffer(A.pool[1], 'dreh', A.ich);
lauf(0.3);
check(ueberall(1, (k) => k.blase === 0 && k.stun === 0), 'Schutzblase fängt den Treffer ab');
reihe();
gib(1, 'riese');
B.extras.druecke();
lauf(0.3);
const c = C.ich;
Object.assign(B.ich, { x: c.x - Math.sin(c.w) * 2, z: c.z - Math.cos(c.w) * 2, y: c.y, s: c.s - 2, mi: c.mi });
lauf(0.6);
check(ueberall(2, (k) => k.platt > 0), 'Riese drückt Cem platt');

console.log('Würfel und Münzen');
reihe();
const w = B.welt.wuerfel[0], auf = (sp, o) => { stelle(sp.ich.fi, o.s, o.d); };
auf(B, w);
lauf(0.4);
check(alle.every((s) => !s.welt.wuerfel[0].da), 'Würfel zerspringt überall');
check(A.pool[1].radE && B.ich.radE === A.pool[1].radE, `Glücksrad: Gastgeber lost ${B.ich.radE} für Ben`);
stelle(1, 1500);
lauf(2.4);
check(B.ich.extra === A.pool[1].extra && B.ich.extra !== null, 'Extra liegt nach dem Drehen bereit');
lauf(1.2);
check(alle.every((s) => s.welt.wuerfel[0].da), 'Würfel ist überall wieder da');
frei();
const m = B.welt.muenzen.findIndex((o) => o.pf === B.welt.haupt || !o.pf), mo = B.welt.muenzen[m];
auf(B, mo);
lauf(0.5);
check(B.ich.muenzen >= 1 && ueberall(1, (k) => k.muenzen === B.ich.muenzen) && alle.every((s) => !s.welt.muenzen[m].da), `Münzen stimmen überein (${B.ich.muenzen})`);

console.log('Rettung');
reihe();
B.retten(B.ich);
let sicht = [0, 0];
for (let i = 1; i < 60 && !(sicht[0] && sicht[1]); i++) { lauf(1 / 60); [A, C].forEach((g, j) => { if (!sicht[j] && g.pool[1].resc > 0) sicht[j] = i / 60; }); }
check(sicht[0] && sicht[1], `Ballonrettung ist überall zu sehen (nach ${sicht.map((t) => t.toFixed(2)).join(' und ')} s)`);
lauf(2.4);
check(ueberall(1, (k) => !(k.resc > 0)) && Math.hypot(A.pool[1].x - B.ich.x, A.pool[1].z - B.ich.z) < 0.5, 'danach wieder am selben Ort');

console.log('Unmögliche Anfragen');
reihe();
const frage = (typ, wert) => { gaeste.get(1).frage(typ, wert); lauf(0.35); };
const fern = B.welt.wuerfel.findIndex((o) => Math.hypot(o.x - B.ich.x, o.z - B.ich.z) > 100);
frage('wuerfel', fern);
check(A.welt.wuerfel[fern].da && !A.pool[1].radE === !B.ich.radE && A.pool[1].radZ <= 0, 'ferner Würfel');
frage('extra', 'blitz');
check(A.pool[1].funken < 0.01 || !A.log.slice(-3).some(([t]) => t === 'extra'), 'Extra, das man nicht besitzt');
frage('fertig', 1);
check(!A.pool[1].fertig, 'Zieleinlauf vor dem Ziel');
gaeste.get(1).acts.push(['pfuetze', 99], ['muenze', 'x'], ['wuerfel', null], [], 7, ['__proto__', {}]);
gaeste.get(1).asked += 6;
lauf(0.3);
check(host.peers.get(1).acts === gaeste.get(1).asked, 'unsinnige Anfragen werden gezählt und übergangen');
const gut = packKart(B.ich);
check(unpackKart(gut) && [[], null, 'x', gut.slice(1), gut.map(() => NaN), gut.map((v, i) => (i ? v : 1e9))].every((p) => unpackKart(p) === null), 'unbrauchbare Lagen werden verworfen');

console.log('Später Beitritt und Weggang');
host.remove(2);
gaeste.delete(2);
lauf(0.3);
check(!A.pool[2].fern && !A.pool[2].mensch && !B.pool[2].mensch, 'Cem weg: KI übernimmt, Ben erfährt es');
gib(0, 'pfuetze');
A.extras.druecke();
Object.assign(A.pool[1], { tinte: 4 });
A.holeWuerfel(A.pool[3], 5);
lauf(0.1);
check(host.add(2, 'Dora', 2), 'Dora steigt ein');
rein(2, C);
check(C.pool[2].name === 'Dora' && C.extras.pPool.filter((q) => q.da).length === A.extras.pPool.filter((q) => q.da).length && !C.welt.wuerfel[5].da && C.pool[1].tinte > 3 && Math.abs(C.zeit - A.zeit) < 0.1, 'Snapshot: Name, Pfützen, Würfel, Zustände, Uhr');
lauf(0.4);
check(B.pool[2].name === 'Dora' && B.pool[2].mensch && A.pool[2].fern, 'die anderen sehen Dora');
check(!host.add(3, 'Emil', 2), 'besetztes Kart wird nicht doppelt vergeben');

console.log('Zieleinlauf');
A.pool[1].fertig = 0;
B.ich.prog = B.welt.L * 3 + 1;
lauf(0.4);
check(ueberall(1, (k) => k.fertig === 1) && Math.abs(A.pool[1].zeit - B.ich.zeit) < 0.01, 'Zielzeit des Mitspielers gilt überall');
check(B.log.some(([t]) => t === 'ziel') && alle.every((s) => s.log.some(([t]) => t === 'schluss')), 'Nachzügler werden gewarnt');
A.nachT = 44.8;
lauf(0.8);
check(alle.every((s) => s.modus === 'sieg' && s.rang.map((k) => k.fi).join() === A.rang.map((k) => k.fi).join()), 'Schluss nach Ablauf der Frist, gleicher Endstand');
