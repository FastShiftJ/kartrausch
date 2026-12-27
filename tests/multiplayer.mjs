// Ganzes Rennen mit Gastgeber und drei Mitspielern ohne Browser, gesteuert von Bots. Aufruf: node tests/multiplayer.mjs [Stufe]
import { HostSession } from '../js/net/hostSession.js';
import { RemoteSession } from '../js/net/remoteSession.js';
import { geraet, Leitung, pruefer, TICK } from './buehne.mjs';

const { check } = pruefer();
const stufe = Number(process.argv[2] ?? 1);
const leitung = new Leitung();
const ms = () => leitung.now * 1000;
const sps = ['Anna', 'Ben', 'Cem', 'Dora'].map(geraet);
const people = sps.map((s, i) => ({ id: i, name: s.name, f: i }));
const host = new HostSession(sps[0], people, stufe, (id, t) => leitung.post(id, t), ms);
const clients = new Map();
const join = (id) => clients.set(id, new RemoteSession(sps[id], JSON.parse(JSON.stringify(host.snapshot(id))), (m) => leitung.post(0, JSON.stringify([id, m])), ms));
for (const id of [1, 2, 3]) join(id);

const quant = (l, p) => { const s = [...l].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) * p)] : 0; };
const fremd = [], eigen = [], uhr = [], rang = [];
let geht = false, kommt = false, nan = false;
const t0 = performance.now();
const schritt = (messen = true) => {
  leitung.now += TICK;
  for (const s of [host, ...clients.values()]) { s.vor(TICK); s.sp.takt(TICK); s.nach(TICK); }
  leitung.liefere((to, msg) => { if (to) clients.get(to)?.receive(msg); else host.peers.get(msg[0])?.receive(msg[1]); });
  if (!messen || sps[0].modus !== 'rennen' || Math.round(leitung.now * 60) % 20) return;
  const h = sps[0];
  for (const [id, { sp }] of clients) {
    if (sp.modus !== 'rennen') continue;
    uhr.push(Math.abs(sp.zeit - h.zeit));
    for (const k of sp.pool) {
      const g = h.pool[k.fi];
      if (!Number.isFinite(k.x + k.y + k.z + k.prog) || !Number.isFinite(g.x + g.y + g.z + g.prog)) nan = true;
      if (k.resc > 0 || g.resc > 0) continue;
      const d = Math.hypot(k.x - g.x, k.z - g.z);
      if (k === sp.ich) eigen.push(d); else if (!g.fern) fremd.push(d);
      if (k !== sp.ich && !g.fern) rang.push(k.platz === g.platz ? 1 : 0);
    }
  }
};
while (sps[0].modus !== 'sieg' && leitung.now < 420) {
  schritt();
  // Dora geht nach einer Minute; später steigt sie beim selben Fahrer wieder ein
  if (!geht && leitung.now > 60) { geht = true; host.remove(3); clients.delete(3); check(!sps[0].pool[3].fern && !sps[0].pool[3].mensch, 'Weggang: KI übernimmt das Kart'); }
  if (!kommt && leitung.now > 80) { kommt = true; check(host.add(3, 'Dora', 3), 'Wiedereinstieg ins laufende Rennen'); join(3); }
}
const siegZeit = leitung.now;
for (let i = 0; i < 90; i++) schritt(false);

const h = sps[0];
console.log(`Rennen ${siegZeit.toFixed(0)} s, gerechnet in ${((performance.now() - t0) / 1000).toFixed(0)} s; Daten ${(leitung.bytes / 1024 / leitung.now).toFixed(1)} kB/s bei ${(leitung.count / leitung.now).toFixed(0)} Nachrichten/s für alle zusammen`);
console.log(`Abweichung KI-Karts beim Mitspieler: Median ${quant(fremd, 0.5).toFixed(2)} m, 95 % ${quant(fremd, 0.95).toFixed(2)} m; Mitspieler beim Gastgeber: Median ${quant(eigen, 0.5).toFixed(2)} m, 95 % ${quant(eigen, 0.95).toFixed(2)} m; Uhr 95 % ${(quant(uhr, 0.95) * 1000).toFixed(0)} ms; gleiche Platzanzeige ${(rang.reduce((a, b) => a + b, 0) / rang.length * 100).toFixed(0)} %`);
check(!nan, 'keine unbrauchbaren Zahlen');
check(h.modus === 'sieg', 'Rennen endet');
check(quant(fremd, 0.5) < 1.5 && quant(eigen, 0.5) < 1.5, 'Karts stehen überall am selben Ort (Median unter 1,5 m)');
check(quant(uhr, 0.95) < 0.12, 'gemeinsame Uhr');
for (const [, { sp }] of clients) {
  check(sp.modus === 'sieg' && sp.log.some(([t]) => t === 'feier'), `${sp.name}: Siegerehrung`);
  check(sp.rang.map((k) => k.fi).join() === h.rang.map((k) => k.fi).join() && sp.pool.every((k) => Math.abs(k.zeit - h.pool[k.fi].zeit) < 0.01), `${sp.name}: gleicher Endstand (${sp.rang.map((k) => k.name.split('-')[0]).join(', ')})`);
  check(sp.rang.length === 8 && sp.ich.fertig === 1, `${sp.name}: aus eigener Kraft im Ziel, ${sp.ich.zeit.toFixed(1)} s`);
}
const zahl = (sp, t) => sp.log.filter(([k]) => k === t).length;
for (const t of ['extra', 'treffer', 'klebe', 'platz', 'drohneWeg', 'fertig', 'klau']) console.log(`  ${t}: ${sps.map((s) => zahl(s, t)).join(' / ')}`);
for (const t of ['extra', 'treffer', 'klebe']) check(zahl(sps[1], t) === zahl(h, t) && zahl(sps[2], t) === zahl(h, t), `alle sehen jedes „${t}“`);
check(sps.every((s) => s.extras.pPool.filter((p) => p.da).length === h.extras.pPool.filter((p) => p.da).length), 'gleich viele Klebepfützen');
check(zahl(h, 'nein') === 0, 'Extras beim Gastgeber');
console.log(`  abgelehnte Extras: ${sps.slice(1).map((s) => zahl(s, 'nein')).join(' / ')}`);
