// Mehrspieler im echten Browser gegen `wrangler dev --local`. Aufruf: node tests/browser.mjs [ws|http|mix|voll|sonder] …
// Ohne Angabe laufen alle Fälle nebeneinander. Bei „http“ ist window.WebSocket gesperrt.
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = Number(process.env.PORT || 8799), BASE = `http://localhost:${PORT}`;
const warte = (ms) => new Promise((r) => { setTimeout(r, ms); });
let fehler = 0;

const server = spawn('npx', ['wrangler', 'dev', '--local', '--port', String(PORT), '--inspector-port', '0', '--persist-to', mkdtempSync(join(tmpdir(), 'kartrausch-'))], { stdio: ['ignore', 'pipe', 'pipe'], detached: true, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' } });
let ausgabe = '';
for (const s of [server.stdout, server.stderr]) s.on('data', (d) => { ausgabe += d; });
const stopp = () => { try { process.kill(-server.pid); } catch { /* schon beendet */ } };
process.on('exit', stopp);
for (let i = 0; ; i++) {
  const ok = await fetch(`${BASE}/api/room/PING`).then((r) => r.status === 404, () => false);
  if (ok) break;
  if (i > 60) { console.error(ausgabe); process.exit(1); }
  await warte(500);
}

async function fall(art) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const check = (ok, text) => { console.log(`${ok ? '  ok    ' : '  FEHLER'} ${art}: ${text}`); if (!ok) fehler++; };
  /** Öffnet ein Gerät; ohne WebSocket muss der HTTP-Ersatz übernehmen. Gezeichnet wird nicht, das spart Rechenzeit. */
  const oeffne = async (url, ohneWs) => {
    const p = await (await browser.newContext({ viewport: { width: 900, height: 600 } })).newPage();
    p.on('pageerror', (e) => check(false, `Skriptfehler ${e.message}`));
    await p.route(/fonts\.g/, (r) => r.abort());
    if (ohneWs) await p.addInitScript(() => { window.WebSocket = class { constructor() { throw new Error('gesperrt'); } }; });
    await p.addInitScript(() => addEventListener('kartrausch-bereit', () => {
      const s = window.kartrausch;
      s._.rend.render = () => {};
      s.protokoll = [];
      const { wende } = s;
      s.wende = function w(typ, e) { s.protokoll.push(typ); wende.call(this, typ, e); };
    }));
    await p.goto(url);
    await p.waitForFunction(() => window.kartrausch?.party, null, { timeout: 30000 });
    p.setDefaultTimeout(12000);
    return p;
  };
  const bis = async (p, f, text, arg = null, timeout = 30000) => check(await p.waitForFunction(f, arg, { timeout }).then(() => true, () => false), text);
  // Fährt selbst und verkürzt das Rennen, damit das Ziel nach wenigen Metern kommt
  const autopilot = (p) => p.evaluate(() => { const s = window.kartrausch; s.eingabe = function e() { this.ich.warteE = 99; const x = this.ki(this.ich, 1 / 60); this.ich.kiF = 1; return x; }; });
  try {
    const host = await oeffne(BASE, art === 'http');
    await host.click('#bFreunde');
    await host.fill('#gName', 'Wespe');            // W, S, P, E wären Steuertasten
    await host.click('#bRaumNeu');
    await bis(host, () => window.kartrausch.party.role === 'host', 'Raum eröffnet');
    const link = await host.inputValue('#rLink');
    check(/\?room=[A-Z0-9]{4}$/.test(link), `Einladungslink ${link.slice(-10)}`);
    const n = art === 'voll' ? 3 : art === 'mix' ? 2 : 1;
    const gaeste = [];
    for (let i = 0; i < n; i++) gaeste.push(await oeffne(link, art === 'http' || (art !== 'ws' && i % 2 === 0)));
    for (const [i, g] of gaeste.entries()) {
      await bis(g, (z) => window.kartrausch.party.players.length >= z, `Gast ${i + 1} tritt über den Link bei`, i + 2);
      await g.fill('#rName', `Gast ${i + 1}`);
    }
    const wege = await Promise.all([host, ...gaeste].map((p) => p.evaluate(() => { const { socket } = window.kartrausch.party.room; return socket.mode + (socket.receiving && socket.mode === 'http' ? `/${socket.receiving}` : ''); })));
    check(wege.every((w, i) => w.startsWith(art === 'http' || (art !== 'ws' && i % 2 === 1) ? 'http' : 'ws')), `Verbindungen ${wege.join(', ')}`);
    if (art === 'voll') {
      const zuviel = await oeffne(link, false);
      await bis(zuviel, () => /Raum ist voll/.test(document.getElementById('gFehler').textContent), 'der Fünfte wird abgewiesen: „Raum ist voll“');
      const falsch = await oeffne(`${BASE}/?room=ZZZZ`, false);
      await bis(falsch, () => /Raum nicht gefunden/.test(document.getElementById('gFehler').textContent), 'falscher Code wird erklärt');
      await Promise.all([zuviel.context().close(), falsch.context().close()]);
    }
    await bis(host, (z) => { const l = window.kartrausch.party.players; return l.length === z && new Set(l.map((p) => p.f)).size === z && l.slice(1).every((p) => p.name.startsWith('Gast')); }, 'Namen stimmen, jeder hat einen eigenen Fahrer', n + 1);
    // Fahrerwechsel: frei geht, besetzt nicht
    await gaeste[0].evaluate(() => document.querySelector('#fahrer [data-f="3"]').click());
    if (n < 3) await bis(host, () => window.kartrausch.party.players[1].f === 3, 'Gast wechselt den Fahrer');
    check(await gaeste[0].evaluate(() => document.querySelector('#fahrer [data-f="0"]').disabled && document.querySelector('#stufe button').disabled), 'besetzter Fahrer und Schwierigkeit sind beim Gast gesperrt');
    await host.click('#stufe [data-st="2"]');
    await bis(gaeste[0], () => window.kartrausch.party.options.stufe === 2, 'Schwierigkeit kommt beim Gast an');

    // Bei „mix“ und „http“ geht es auf den Sahnegipfel
    const kurs = art === 'mix' || art === 'http' ? 1 : 0;
    if (kurs) { await host.click('#kVor'); await bis(gaeste[0], () => window.kartrausch.party.options.kurs === 1 && document.getElementById('kName').textContent === 'Sahnegipfel', 'Strecke kommt beim Gast an'); }
    check(await gaeste[0].evaluate(() => document.getElementById('kVor').hidden), 'die Strecke stellt nur der Gastgeber');

    await Promise.all([host, ...gaeste].map(autopilot));
    await host.click('#bLos');
    for (const g of gaeste) await bis(g, () => window.kartrausch.modus === 'start' && window.kartrausch.gast, 'Countdown läuft beim Gast');
    const alle = [host, ...gaeste];
    check((await Promise.all(alle.map((p) => p.evaluate(() => window.kartrausch.kurs)))).every((k) => k === kurs), `alle auf derselben Strecke (${kurs})`);
    await Promise.all(alle.map((p) => p.waitForFunction(() => window.kartrausch.modus === 'rennen' && window.kartrausch.rz > 6, null, { timeout: 40000 })));
    const lagen = await Promise.all(alle.map((p) => p.evaluate(() => { const s = window.kartrausch; return { zeit: s.zeit, uhr: Date.now(), k: s.pool.map((k) => [k.x, k.z, k.v]) }; })));
    const ab = lagen.slice(1).map((l) => { const d = l.k.map((k, i) => Math.hypot(k[0] - lagen[0].k[i][0], k[1] - lagen[0].k[i][1])).sort((a, b) => a - b); return d[4]; });
    check(ab.every((d) => d < 6), `Karts am selben Ort (Median ${ab.map((d) => d.toFixed(1)).join(', ')} m, Messungen nacheinander)`);

    // Aktionen in beide Richtungen
    const setze = (p, f, x) => p.evaluate(([i, id]) => { window.kartrausch.pool[i].extra = id; }, [f, x]);
    const f0 = 0, f1 = await gaeste[0].evaluate(() => window.kartrausch.ich.fi);
    await setze(host, f1, 'blase');
    await bis(gaeste[0], () => window.kartrausch.ich.extra === 'blase', 'Extra vom Gastgeber liegt beim Gast bereit');
    await gaeste[0].keyboard.press('e');
    await bis(host, (f) => window.kartrausch.pool[f].blase > 0, 'Gast setzt Schutzblase ein, Gastgeber sieht sie', f1);
    await setze(host, f0, 'riese');
    await host.keyboard.press('e');
    await bis(gaeste[0], (f) => window.kartrausch.pool[f].riese > 0, 'Gastgeber wird riesig, Gast sieht es', f0);
    await host.evaluate((f) => { const s = window.kartrausch, k = s.pool[f]; k.blase = k.inv = k.riese = k.resc = k.stun = 0; s.extras.treffer(k, 'dreh', s.ich); }, f1);
    await bis(gaeste[0], () => window.kartrausch.ich.stun > 0 || window.kartrausch.protokoll.includes('treffer'), 'Treffer kommt beim Gast an');
    await bis(gaeste[0], () => window.kartrausch.protokoll.filter((t) => t === 'wuerfel').length > 2 && window.kartrausch.protokoll.includes('muenze'), 'Würfel und Münzen werden gemeldet');

    // Menü hält das gemeinsame Rennen nicht an
    const vorher = await host.evaluate(() => { window.kartrausch._.pause(true); return window.kartrausch.rz; });
    await warte(1500);
    check(await host.evaluate((v) => window.kartrausch.rz > v + 1 && !document.getElementById('pause').hidden, vorher), 'Menü beim Gastgeber hält das Rennen nicht an');
    await host.click('#bWeiter');

    if (n > 1) {
      // Einer verlässt das Rennen über das Menü und steigt wieder ein, einer schließt den Tab
      const g = gaeste[1], fi = await g.evaluate(() => window.kartrausch.ich.fi);
      await g.evaluate(() => window.kartrausch._.pause(true));
      await g.click('#bMenue');
      await bis(host, (f) => !window.kartrausch.pool[f].mensch && !window.kartrausch.pool[f].fern, 'Gast steigt aus, KI fährt weiter', fi);
      await g.click('#bLos');
      await bis(g, () => window.kartrausch.modus === 'rennen' && window.kartrausch.gast, 'Gast steigt wieder ein');
      await autopilot(g);
    }
    if (n > 2) {
      const g = gaeste.pop(), fi = await g.evaluate(() => window.kartrausch.ich.fi);
      await g.close({ runBeforeUnload: false });
      await bis(host, ([f, z]) => window.kartrausch.party.players.length === z && !window.kartrausch.pool[f].mensch, 'geschlossener Tab wird erkannt, KI übernimmt', [fi, n]);
      await bis(gaeste[0], (f) => !window.kartrausch.pool[f].mensch, 'die anderen erfahren es', fi);
    }
    // Rennen verkürzen: Das Feld springt gemeinsam auf die letzten Meter der dritten Runde
    const sprung = await host.evaluate(() => { const s = window.kartrausch; return s.welt.L * 3 - 260 - Math.max(...s.pool.map((k) => k.prog)); });
    const rest = [host, ...gaeste];
    await Promise.all(rest.map((p) => p.evaluate((m) => { for (const k of window.kartrausch.karts) if (!k.fern) k.prog += m; }, sprung)));
    await Promise.all(rest.map((p) => p.waitForFunction(() => window.kartrausch.modus === 'sieg', null, { timeout: 110000 }).catch(() => {})));
    const ende = await Promise.all(rest.map((p) => p.evaluate(() => { const s = window.kartrausch; return { m: s.modus, r: s.rang.map((k) => `${k.name} ${k.zeit.toFixed(1)}`).join(', '), f: s.ich.fertig, sichtbar: !document.getElementById('ergebnis').hidden }; })));
    check(ende.every((e) => e.m === 'sieg' && e.sichtbar), 'Siegerehrung auf allen Geräten');
    check(ende.every((e) => e.r === ende[0].r), `gleicher Endstand: ${ende.every((e) => e.r === ende[0].r) ? ende[0].r : ende.map((e) => e.r).join(' ≠ ')}`);
    // Zweites Rennen, dann geht der Gastgeber
    await host.click('#bNochmal');
    for (const g of gaeste) await bis(g, () => window.kartrausch.modus === 'start', 'zweites Rennen beginnt');
    check(await gaeste[0].evaluate(() => localStorage.getItem('kartrausch') === null || !/Gast|room/.test(localStorage.getItem('kartrausch'))), 'nichts vom Raum gespeichert');
    check((await Promise.all([host, ...gaeste].map((p) => p.evaluate(() => localStorage.getItem('kartrausch-fortschritt'))))).every((x) => x === null), 'gemeinsame Rennen zählen nicht für Sterne');
    await host.close();
    for (const g of gaeste) await bis(g, () => /Gastgeber hat den Raum verlassen/.test(document.getElementById('gFehler').textContent) && !document.getElementById('freunde').hidden, 'Gastgeber weg: Rennen endet mit Erklärung');
  } catch (e) {
    check(false, e.stack.split('\n').filter((z) => !/node_modules|node:/.test(z)).slice(0, 12).join(' | '));
  } finally {
    await browser.close();
  }
}

/** Leitungsweg Long-Polling, Tabwechsel, unterschiedliche Versionen, Tippen und Abriss. */
async function sonder() {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const check = (ok, text) => { console.log(`${ok ? '  ok    ' : '  FEHLER'} sonder: ${text}`); if (!ok) fehler++; };
  const bis = async (p, f, text, arg = null, timeout = 25000) => check(await p.waitForFunction(f, arg, { timeout }).then(() => true, () => false), text);
  const oeffne = async (url, vorher) => {
    const p = await (await browser.newContext({ viewport: { width: 900, height: 600 } })).newPage();
    p.on('pageerror', (e) => check(false, `Skriptfehler ${e.message}`));
    await p.route(/fonts\.g/, (r) => r.abort());
    if (vorher) await p.addInitScript(vorher);
    await p.addInitScript(() => {
      addEventListener('kartrausch-bereit', () => { window.kartrausch._.rend.render = () => {}; });
      let weg = false;
      Object.defineProperty(document, 'hidden', { get: () => weg });
      window.tab = (w) => { weg = w; document.dispatchEvent(new Event('visibilitychange')); };
    });
    await p.goto(url);
    await p.waitForFunction(() => window.kartrausch?.party, null, { timeout: 30000 });
    return p;
  };
  try {
    const host = await oeffne(BASE);
    await host.click('#bFreunde');
    await host.click('#bRaumNeu');
    await bis(host, () => window.kartrausch.party.role === 'host', 'Raum eröffnet');
    const link = await host.inputValue('#rLink');
    // Netz, das WebSocket sperrt und Dauerverbindungen zurückhält
    const poll = await oeffne(link, () => {
      window.WebSocket = class { constructor() { throw new Error('gesperrt'); } };
      const { fetch } = window;
      window.fetch = (u, o) => (String(u).includes('/h/stream') ? new Promise((_, nein) => { o?.signal?.addEventListener('abort', () => nein(new DOMException('weg', 'AbortError'))); }) : fetch(u, o));
    });
    await bis(poll, () => window.kartrausch.party.players.length === 2 && window.kartrausch.party.room.socket.receiving === 'poll', 'Long-Polling, wenn die Dauerverbindung hängt');
    const alt = await oeffne(link);
    await bis(host, () => window.kartrausch.party.players.length === 3, 'dritter Platz');
    await alt.evaluate(() => { const { party } = window.kartrausch; party.leave(); });
    await bis(host, () => window.kartrausch.party.players.length === 2, 'Verlassen der Lobby wird erkannt');
    await alt.evaluate(() => { const s = window.kartrausch; s.kennung += 'x'; s.party.join(new URLSearchParams(location.search).get('room')); });
    await bis(alt, () => /Spielversionen unterscheiden sich/.test(document.getElementById('gFehler').textContent), 'andere Version wird abgewiesen');
    await host.evaluate(() => { window.tab(true); window.tab(false); });
    await poll.evaluate(() => { window.tab(true); });
    await warte(400);
    check(await host.evaluate(() => window.kartrausch.party.players.length === 2), 'Tabwechsel in der Lobby trennt nicht');
    // Der Gast ist beim Start noch im Hintergrund
    await host.click('#bLos');
    await bis(host, () => window.kartrausch.party.session?.peers.size === 0, 'verdeckter Tab: KI fährt für ihn');
    await poll.evaluate(() => window.tab(false));
    await bis(poll, () => window.kartrausch.gast && ['start', 'rennen'].includes(window.kartrausch.modus), 'wieder vorn: steigt von selbst ein');
    await bis(poll, () => window.kartrausch.modus === 'rennen' && window.kartrausch.rz > 3, 'Rennen läuft über Long-Polling');
    await poll.evaluate(() => window.tab(true));
    await bis(host, () => window.kartrausch.party.players.length === 1, 'Tabwechsel im Rennen verlässt den Raum');
    check(await poll.evaluate(() => /Tab gewechselt/.test(document.getElementById('gFehler').textContent)), 'mit Erklärung');
    // Verbindung des Gastgebers reißt: Er fährt allein weiter
    await host.evaluate(() => window.kartrausch.party.room.socket._finish('lost', true));
    await bis(host, () => window.kartrausch.modus === 'rennen' && !window.kartrausch.netz && !window.kartrausch.gruppe, 'Abriss beim Gastgeber: Rennen geht allein weiter');
    await host.keyboard.press('p');
    check(await host.evaluate(() => window.kartrausch.pausiert), 'danach hält die Pause wieder an');
  } catch (e) {
    check(false, e.message.slice(0, 300));
  } finally {
    await browser.close();
  }
}

const faelle = process.argv.slice(2);
const t0 = Date.now();
await Promise.all((faelle.length ? faelle : ['ws', 'http', 'mix', 'voll', 'sonder']).map((f) => (f === 'sonder' ? sonder() : fall(f))));
console.log(`${fehler ? `${fehler} Fehler` : 'Alle Prüfungen bestanden'} nach ${((Date.now() - t0) / 1000).toFixed(0)} s`);
stopp();
process.exit(fehler ? 1 : 0);
