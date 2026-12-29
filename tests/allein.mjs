// Alles, was man allein spielt, im echten Browser und im Zeitraffer. Aufruf: node tests/allein.mjs [rennen|pokal|zeit|spiegel|stand|abbruch|gamepad] …
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const wurzel = fileURLToPath(new URL('..', import.meta.url)), art = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const server = createServer(async (q, r) => { try { const p = normalize(new URL(q.url, 'http://x').pathname), d = await readFile(join(wurzel, p === '/' ? 'index.html' : p)); r.writeHead(200, { 'content-type': art[extname(p)] || (p === '/' ? 'text/html' : 'application/octet-stream') }); r.end(d); } catch { r.writeHead(404); r.end(); } });
await new Promise((r) => { server.listen(0, r); });
let fehler = 0;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

const faelle = {
  async rennen({ p, ok, zeitraffer }) {
    await p.click('#bStart'); await p.click('#kVor'); await p.click('#stufe [data-st="0"]'); await p.click('#fahrer [data-f="1"]'); await p.click('#bLos');
    await p.waitForFunction(() => window.kartrausch.modus === 'start' && window.kartrausch.kurs === 1);
    const r = await zeitraffer();
    ok(r.modus === 'sieg' && !r.nan && r.platz.length === 8, `Rennen auf dem Sahnegipfel zu Ende, Platz ${r.ich}`);
    const f = await p.evaluate(() => JSON.parse(localStorage.getItem('kartrausch-fortschritt')));
    ok(f.erfolge.includes('erstes') && f.zahl.muenze > 0, `Erfolge ${f.erfolge.join(', ')}`);
    await p.waitForSelector('#lohn:not([hidden])'); ok(/Lackierung Kirschkuchen/.test(await p.textContent('#lListe')), 'Belohnung wird gezeigt'); await p.click('#bLohn');
    await p.click('#bWechsel'); await p.click('#lacke button:nth-child(2)');
    ok(await p.evaluate(() => window.kartrausch.fort.lack(1) === 1), 'Lackierung gewählt');
    await p.click('#bLos'); await p.waitForFunction(() => window.kartrausch.modus === 'start');
    ok(await p.evaluate(() => window.kartrausch.ich.lack === 1 && window.kartrausch.karts.length === 8), 'Lackierung am Kart, acht Karts');
  },
  async pokal({ p, ok, zeitraffer }) {
    await p.click('#bPokal'); await p.click('#bLos'); const kurse = [];
    for (let i = 0; i < 4; i++) {
      await p.waitForFunction(() => window.kartrausch.modus === 'start');
      kurse.push(await p.evaluate(() => `${window.kartrausch.kurs}/${window.kartrausch.rundenZahl}`));
      const r = await zeitraffer(), t = await p.textContent('#eTitel'), punkte = await p.$$eval('#eListe li > span:last-child', (l) => l.map((e) => +e.textContent));
      ok(r.modus === 'sieg' && !r.nan && punkte.reduce((a, b) => a + b, 0) === 39 * (i + 1) && punkte.every((x, k) => !k || x <= punkte[k - 1]), `Rennen ${i + 1}: „${t}“, Punkte ${punkte.join(' ')}`);
      if (await p.waitForSelector('#lohn:not([hidden])', { timeout: 2500 }).then(() => true, () => false)) await p.click('#bLohn');
      if (i < 3) await p.click('#bNochmal');
    }
    ok(kurse.join() === '0/2,1/2,2/2,3/2', `Reihenfolge ${kurse.join(' ')}`); ok(await p.evaluate(() => window.kartrausch.pott.visible), 'Pokal steht auf dem Podest');
    await p.click('#bNochmal'); ok(await p.isVisible('#wahl') && /Pokal/.test(await p.textContent('#wTitel')), 'danach neuer Pokal'); await p.click('#bLos'); await p.waitForFunction(() => window.kartrausch.modus === 'start'); ok(await p.evaluate(() => window.kartrausch.kurs === 0 && !window.kartrausch.pott.visible), 'neuer Pokal beginnt vorn');
  },
  async zeit({ p, ok, zeitraffer }) {
    await p.click('#bZeit'); await p.click('#bLos'); await p.waitForFunction(() => window.kartrausch.modus === 'start');
    ok(await p.evaluate(() => window.kartrausch.karts.length === 1 && !window.kartrausch.zr.k), 'allein auf der Strecke, noch kein Geist');
    const a = await zeitraffer(), g = await p.evaluate(() => localStorage.getItem('kartrausch-geist-rummel'));
    ok(a.modus === 'sieg' && g && g.length < 60000, `Zeit ${a.zeit.toFixed(1)}, Geist ${g?.length} Zeichen, ${await p.textContent('#eText')}`);
    if (await p.waitForSelector('#lohn:not([hidden])', { timeout: 2500 }).then(() => true, () => false)) await p.click('#bLohn');
    await p.click('#bNochmal'); await p.waitForFunction(() => window.kartrausch.modus === 'start');
    const b = await zeitraffer(20); ok(b.geist && b.abstand !== null && b.geistWeg < 60, `Geist fährt mit, ${b.geistWeg.toFixed(1)} m entfernt, Abstand ${b.abstand?.toFixed(2)} s`);
    const c = await zeitraffer(); ok(c.modus === 'sieg', `zweite Zeit ${c.zeit.toFixed(1)}: ${await p.textContent('#eText')}`);
    ok(await p.evaluate((z) => JSON.parse(localStorage.getItem('kartrausch-geist-rummel')).zeit === z, Math.min(a.zeit, c.zeit)), 'nur die bessere Fahrt bleibt gespeichert');
  },
  async spiegel({ p, ok, zeitraffer }) {
    await p.click('#bStart'); await p.click('#kVor'); await p.click('#kVor'); ok(await p.isDisabled('#bLos'), 'Spiegelstrecke anfangs gesperrt'); await p.click('#bZurueck');
    await p.evaluate(() => { window.kartrausch.fort.d.tage = 8; }); await p.click('#bStart'); ok(!await p.isDisabled('#bLos'), 'mit 8 Sternen offen'); await p.click('#bLos'); await p.waitForFunction(() => window.kartrausch.modus === 'start');
    ok(await p.evaluate(() => document.body.classList.contains('spiegel') && window.kartrausch.welt.schriften.every((t) => t.repeat.x === -1)), 'Bild und Schriften gespiegelt');
    await p.evaluate(() => { window.kartrausch.zeit = 5.3; }); await p.waitForFunction(() => window.kartrausch.modus === 'rennen'); await p.keyboard.down('ArrowRight'); await p.waitForTimeout(100);
    ok(await p.evaluate(() => window.kartrausch.eingabe().lenk) === -1, 'Rechts bleibt im gespiegelten Bild rechts'); await p.keyboard.up('ArrowRight');
    const r = await zeitraffer(); ok(r.modus === 'sieg' && await p.evaluate(() => !document.body.classList.contains('spiegel')), 'Siegerehrung wieder ungespiegelt');
  },
  async stand({ p, ok, neu }) {
    await neu({ kartrausch: JSON.stringify({ musik: false, ton: true, autogas: false, fahrer: 3, stufe: 2 }) }); await p.click('#bStart');
    ok(await p.evaluate(() => { const o = window.kartrausch.opt; return !o.musik && !o.autogas && o.fahrer === 3 && o.stufe === 2; }), 'alter Spielstand gilt weiter');
    await neu({ kartrausch: '{"fahrer":99,"stufe":"x","kurs":-4}', 'kartrausch-fortschritt': '{"erfolge":7,"zahl":null,"lack":{"0":44},"tage":"viele"}', 'kartrausch-geist-rummel': '{"zeit":3,"spur":"%%%","f":2}' });
    await p.click('#bZeit'); await p.click('#bLos'); await p.waitForFunction(() => window.kartrausch.modus === 'start'); ok(await p.evaluate(() => window.kartrausch.ich.fi === 0 && window.kartrausch.fort.sterne === 0 && !window.kartrausch.zr.k), 'kaputte Daten werden übergangen');
  },
  async abbruch({ p, ok, zeitraffer }) {
    await p.click('#bStart'); await p.click('#bLos'); await p.waitForFunction(() => window.kartrausch.modus === 'start'); await zeitraffer(400, true);
    ok(await p.evaluate(() => window.kartrausch.ich.fertig === 1 && window.kartrausch.modus === 'rennen'), 'im Ziel'); await p.keyboard.press('p'); await p.click('#bMenue'); await p.waitForTimeout(1200);
    ok(await p.isVisible('#titel'), 'direkt nach dem Ziel ins Menü'); await p.click('#bErfolge'); ok((await p.$$('#eErfolge li')).length === 18, '18 Erfolge gelistet'); await p.keyboard.press('Escape'); ok(await p.isVisible('#titel'), 'Esc führt zurück');
    await p.click('#bPokal'); await p.click('#bLos'); await p.waitForFunction(() => window.kartrausch.modus === 'start'); await p.keyboard.press('p'); await p.click('#bNeu'); await p.waitForFunction(() => window.kartrausch.modus === 'start' && !window.kartrausch.pausiert); ok(await p.evaluate(() => window.kartrausch.art === 'pokal' && window.kartrausch.rundenZahl === 2), 'Neustart mitten im Pokal');
  },
  async gamepad({ p, ok }) {
    await p.evaluate(() => { window.pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [window.pad]; });
    const druck = async (i) => { await p.evaluate((n) => { window.pad.buttons[n].pressed = true; }, i); await p.waitForTimeout(250); await p.evaluate((n) => { window.pad.buttons[n].pressed = false; }, i); await p.waitForTimeout(250); };
    await druck(0); ok(await p.isVisible('#wahl'), 'A öffnet die Fahrerwahl'); await druck(15); ok(await p.evaluate(() => window.kartrausch.opt.fahrer === 1), 'Steuerkreuz wählt den Fahrer'); await druck(0); await p.waitForFunction(() => window.kartrausch.modus === 'start');
    await p.evaluate(() => { window.kartrausch.zeit = 5.3; }); await p.waitForFunction(() => window.kartrausch.modus === 'rennen'); await p.evaluate(() => { window.pad.axes[0] = 1; window.pad.buttons[7].value = 1; window.pad.buttons[5].pressed = true; window.kartrausch.opt.autogas = false; }); await p.waitForTimeout(300);
    ok(await p.evaluate(() => { const e = window.kartrausch.eingabe(); return e.lenk === 1 && e.gas && e.drift; }), 'Stick, Trigger und Schultertaste fahren'); await p.evaluate(() => { window.kartrausch.ich.extra = 'blase'; }); await druck(2); ok(await p.evaluate(() => window.kartrausch.ich.blase > 0), 'X setzt das Extra ein'); await druck(9); ok(await p.isVisible('#pause'), 'Start öffnet die Pause'); await druck(1); ok(!await p.isVisible('#pause'), 'B schließt sie');
  },
};

async function lauf(name) {
  const c = await browser.newContext({ viewport: { width: 900, height: 600 } }), p = await c.newPage(), ok = (gut, text) => { console.log(`${gut ? '  ok    ' : '  FEHLER'} ${name}: ${text}`); if (!gut) fehler++; };
  p.on('pageerror', (e) => ok(false, `Skriptfehler ${e.message} ${(e.stack || '').split('\n')[1] || ''}`)); p.on('console', (m) => { if (m.type() === 'error' && !/ERR_|404/.test(m.text())) ok(false, m.text().slice(0, 300)); }); p.setDefaultTimeout(20000); await p.route(/fonts\.g/, (r) => r.abort());
  await p.addInitScript(() => addEventListener('kartrausch-bereit', () => { window.kartrausch._.rend.render = () => {}; }));
  const start = async () => { await p.goto(`http://localhost:${server.address().port}/`); await p.waitForFunction(() => document.body.classList.contains('laden') === false && window.kartrausch?.party, null, { timeout: 40000 }).catch(() => p.waitForSelector('#bStart', { state: 'visible' })); };
  const neu = async (daten) => { await p.evaluate((d) => { localStorage.clear(); for (const [k, v] of Object.entries(d)) localStorage.setItem(k, v); }, daten); await start(); };
  // Rechnet das Rennen ohne Bild durch, höchstens t Sekunden; bisZiel hält im Ziel an, noch vor der Siegerehrung
  const zeitraffer = (t = 480, bisZiel = false) => p.evaluate(([max, halt]) => {
    const s = window.kartrausch; s.pausiert = true; s.eingabe = function e() { const x = this.ki(this.ich, 1 / 60); this.ich.kiF = 1; return x; }; let nan = 0;
    for (let z = 0; z < max && s.modus !== 'sieg' && !(halt && s.ich.fertig); z += 1 / 60) { s.takt(1 / 60); for (const k of s.karts) if (!Number.isFinite(k.x + k.y + k.z + k.v)) nan++; }
    delete s.eingabe; s.eingabe = s.eingabeEcht || s.eingabe; s.pausiert = false; const g = s.zr?.k; return { modus: s.modus, nan, platz: s.rang.map((k) => k.fi), ich: s.ich.platz, zeit: s.ich.zeit, geist: !!g, geistWeg: g ? Math.hypot(g.x - s.ich.x, g.z - s.ich.z) : 0, abstand: s.zr?.abstand ?? null };
  }, [t, bisZiel]);
  await start(); await p.evaluate(() => { const s = window.kartrausch; s.eingabeEcht = s.eingabe; });
  try { await faelle[name]({ p, ok, zeitraffer, neu }); } catch (e) { ok(false, `abgebrochen: ${e.message.slice(0, 400)}`); } await c.close();
}
const wahl = process.argv.slice(2); await Promise.all((wahl.length ? wahl : Object.keys(faelle)).map(lauf)); await browser.close(); server.close();
console.log(fehler ? `${fehler} Fehler` : 'Alle Prüfungen bestanden'); process.exit(fehler ? 1 : 0);
