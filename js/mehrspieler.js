// Mehrspieler im Spiel: verbindet Gruppe und Rennen mit Bildschirmen und Knöpfen. Ohne diese Datei läuft das Spiel allein weiter.
/* global KR */
import { Party } from './net/party.js';
import { cleanCode } from './net/room.js';

const sp = window.kartrausch, { FAHRER } = KR, $ = (id) => document.getElementById(id);
let ui, party;
let wunsch = 0;                  // eigener Fahrer im Raum; gilt nur dort und wird nicht gespeichert
let einladung = '';              // Code aus dem Einladungslink
let nachholen = false;           // Rennen begann, während dieser Tab im Hintergrund lag

const name = () => $('gName').value.trim();
const lobbyOffen = () => sp.modus === 'wahl' && !$('wahl').hidden;

/** Was das übrige Spiel vom Raum wissen muss. */
const gruppe = {
  get f() { return party.self?.f ?? wunsch; },
  get stufe() { return party.options.stufe; },
  get kurs() { return party.options.kurs; },
  get gast() { return party.role === 'client'; },
  besitzer: (f) => party.players.find((p) => p.f === f)?.name,
  fahrer(f) { wunsch = f; party.updateMe(); },
  setzeStufe: (n) => party.setLevel(n),
  setzeKurs: (n) => party.setCourse(n),
  los() { if (party.role === 'host') ui.mitKurs(party.options.kurs, () => party.launch()); else party.enter(); },
  // Rennen verlassen, im Raum bleiben
  aussteigen() { party.quit(); ui.wahl(); },
  verlassen() { party.leave(); adresse(); geaendert(); ui.titel(); },
  vorbei() { party.finish(); ergebnis(); },
  takt: () => party.watch(),
  zeige: lobby,
};

// ---------------------------------------------------------------- Bildschirme

function freunde() {
  if (sp.modus !== 'titel') ui.titel();
  ui.zeig('freunde');
  maske();
}

/** Eröffnen, Beitreten, Warten und Fehler. */
function maske() {
  const { busy, error } = party;
  $('gStart').hidden = !!busy;
  $('gWarte').hidden = !busy;
  $('gStand').textContent = busy === 'host' ? 'Raum wird eröffnet …' : `Verbindung zum Raum ${einladung} …`;
  $('gFehler').hidden = !error;
  $('gFehler').textContent = error;
  if (!busy && party.lastCode && !$('gCode').value) $('gCode').value = party.lastCode;
}

/** Zeichnet den Raumteil der Fahrerwahl. */
function lobby() {
  const an = party.active, host = party.role === 'host', { players, running, code } = party;
  $('wahl').classList.toggle('raum', an);
  $('raum').hidden = !an;
  $('raumLink').hidden = !host;
  $('wTitel').textContent = an ? `Raum ${code}` : 'Wer fährt?';
  $('bZurueck').textContent = !an ? 'Zurück' : host ? 'Raum schließen' : 'Raum verlassen';
  $('bLos').hidden = an && !host && !running;
  $('bLos').textContent = !an ? 'Los geht’s' : host ? 'Für alle starten' : 'Mitfahren';
  $('rWarte').hidden = !an || host || running;
  $('rWarte').textContent = players.length ? 'Warte, bis der Gastgeber startet.' : 'Lobby wird geladen …';
  if (!an) return;
  if (host && $('rLink').value !== party.link) $('rLink').value = party.link;
  $('rLeute').replaceChildren(...[0, 1, 2, 3].map((i) => {
    const p = players[i], li = document.createElement('li'), text = document.createElement('span'), note = document.createElement('small');
    text.textContent = p ? p.name : 'Frei';
    note.textContent = !p ? 'KI fährt' : [p.id === 0 && 'Gastgeber', p.id === party.id && 'du'].filter(Boolean).join(', ');
    li.className = p ? '' : 'frei';
    if (p) {
      const bild = new Image();
      bild.src = FAHRER[p.f].bild;
      bild.alt = FAHRER[p.f].name;
      bild.style.background = FAHRER[p.f].grund;
      li.append(bild, text, note);
    } else li.append(document.createElement('i'), text, note);
    return li;
  }));
}

/** Knöpfe nach der Siegerehrung: Das nächste Rennen startet der Gastgeber. */
function ergebnis() {
  if (!party.active && sp.modus !== 'sieg') return;
  const gast = party.role === 'client';
  $('bNochmal').hidden = gast && !party.running;
  $('bNochmal').textContent = gast ? 'Mitfahren' : 'Noch ein Rennen';
  $('bWechsel').textContent = party.active ? 'Zurück zum Raum' : 'Fahrer und Strecke';
  $('eWarte').hidden = !gast || party.running;
}

/** Mitspieler behalten den Code in der Adresse, damit Neuladen wieder in den Raum führt. */
function adresse() {
  try {
    history.replaceState(null, '', party.role === 'client' ? `?room=${party.code}` : location.pathname);
  } catch {
    // Eingebettete Rahmen verbieten das teilweise; das Spiel braucht es nicht
  }
}

function geaendert() {
  const neu = party.active && !sp.gruppe;
  sp.gruppe = party.active ? gruppe : null;
  if (neu) { adresse(); ui.wahl(); return; }
  if (!$('freunde').hidden) maske();
  // Neue Strecke schon in der Lobby bauen, damit der Start niemanden aufhält
  if (party.active && sp.modus === 'wahl') ui.mitKurs(party.options.kurs, () => {});
  if (lobbyOffen()) ui.fahrerZeigen(); else lobby();
  ergebnis();
}

// ---------------------------------------------------------------- Ereignisse

function verbinde() {
  party.on('change', geaendert);
  party.on('start', () => {
    // Ein verdeckter Tab kann nicht fahren: Die KI übernimmt, bis er wieder vorn ist
    if (document.hidden && party.role === 'client') { nachholen = true; party.quit(); ui.wahl(); sp.klang.halt(true); return; }
    ui.beginne();
  });
  party.on('stop', () => { ui.wahl(); hinweis('Der Gastgeber hat das Rennen beendet.'); });
  party.on('notice', ({ text }) => sp.hud.meldung(text));
  party.on('lost', ({ text, host }) => {
    const faehrt = ['start', 'rennen'].includes(sp.modus);
    adresse();
    sp.gruppe = null;
    lobby();
    ergebnis();
    // Der Gastgeber fährt allein zu Ende, für alle anderen ist das Rennen aus
    if (host && faehrt) { sp.hud.meldung(text); return; }
    freunde();
  });
  addEventListener('pagehide', () => party.leave());
  addEventListener('pageshow', (e) => { if (e.persisted && sp.gruppe) { sp.gruppe = null; party.error = 'Die Verbindung zum Raum ist beendet.'; freunde(); } });
  // Ein Tab im Hintergrund rechnet nicht weiter: Rennen lieber sauber verlassen, als alle warten zu lassen. In der Lobby
  // und bei der Siegerehrung bleibt die Verbindung bestehen, damit der Gastgeber den Link verschicken kann.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && nachholen) { nachholen = false; if (party.role === 'client' && party.running) party.enter(); }
    if (!document.hidden || !party.session) return;
    const host = party.role === 'host';
    party.leave();
    party.error = host ? 'Du hast den Tab gewechselt. Damit ist der Raum geschlossen und das Rennen beendet.' : 'Du hast den Tab gewechselt und damit den Raum verlassen. Mit „Beitreten“ kommst du zurück.';
    adresse();
    sp.gruppe = null;
    lobby();
    ergebnis();
    freunde();
    sp.klang.halt(true);
  });
}

function hinweis(text) {
  const p = $('rWarte');
  if (!p.hidden) p.textContent = text;
}

async function kopiere(b) {
  const alt = 'Kopieren', link = $('rLink');
  try {
    await navigator.clipboard.writeText(party.link);
    b.textContent = 'Kopiert';
  } catch {
    // Ohne Zugriff auf die Zwischenablage: markieren und über den älteren Weg versuchen
    link.focus();
    link.select();
    b.textContent = document.execCommand('copy') ? 'Kopiert' : 'Link markiert';
  }
  setTimeout(() => { b.textContent = alt; }, 1800);
}

function beitreten(code) {
  einladung = cleanCode(code);
  if (einladung.length !== 4) { $('gCode').focus(); return; }
  party.join(einladung);
}

function knoepfe() {
  const { klick } = ui;
  klick('bFreunde', () => { party.error = ''; freunde(); });
  klick('bFreundeZu', () => { party.leave(); ui.titel(); });
  klick('bRaumNeu', () => { wunsch = sp.opt.fahrer; party.host(sp.opt.stufe, KR.KURSE[sp.opt.kurs].spiegel && !sp.fort.frei('spiegel') ? 0 : sp.opt.kurs); });
  klick('bRaumRein', () => beitreten($('gCode').value));
  klick('bAbbruch', () => { party.leave(); maske(); });
  klick('bKopie', () => kopiere($('bKopie')));
  klick('bTeilen', async () => {
    if (!navigator.share) { kopiere($('bKopie')); return; }
    try {
      await navigator.share({ title: 'Kartrausch', text: 'Fahr mit mir Kartrausch', url: party.link });
    } catch (err) {
      if (err.name !== 'AbortError') kopiere($('bKopie'));
    }
  });
  // Derselbe Name steht auf beiden Bildschirmen
  $('gName').addEventListener('input', () => { $('rName').value = $('gName').value; });
  $('rName').addEventListener('input', () => { $('gName').value = $('rName').value; party.updateMe(250); });
  $('rName').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('rName').blur(); } });
  $('rLink').addEventListener('focus', () => $('rLink').select());
  $('gCode').addEventListener('input', () => { $('gCode').value = cleanCode($('gCode').value); });
  $('gCode').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); beitreten($('gCode').value); } });
  $('gName').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('gName').blur(); } });
}

function los() {
  ui = sp._;
  wunsch = sp.opt.fahrer;
  party = new Party(sp, () => ({ name: name(), f: wunsch, l: sp.fort.lack(wunsch) }));
  sp.party = party;
  verbinde();
  knoepfe();
  // Einladungslink: gleich verbinden
  const code = cleanCode(new URLSearchParams(location.search).get('room'));
  if (code.length === 4) { freunde(); beitreten(code); }
}

if (sp.bereit) los();
else addEventListener('kartrausch-bereit', los, { once: true });
