'use strict';
/* Fortschritt: Sterne aus Erfolgen und Tagesaufgaben, dafür Belohnungen; dazu Bestzeiten und Geister. Alles bleibt auf diesem
   Gerät. Während eines Rennens wird nur mitgezählt, gewertet und gespeichert wird im Ziel. Im Mehrspieler ruht alles. */
{
  const SCHL = 'kartrausch-fortschritt', GEIST = 'kartrausch-geist-';
  const lies = (k, sonst) => { try { return JSON.parse(localStorage.getItem(k)) ?? sonst; } catch { return sonst; } };
  const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
  const zahl = v => Number.isFinite(v) && v > 0 ? v : 0, liste = v => Array.isArray(v) ? v : [], ding = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};

  // Gefahren wird auf drei Medaillen: Sekunden für Bronze, Silber, Gold über drei Runden
  KR.MEDAILLEN = { rummel: [215, 200, 190], sahne: [240, 224, 213] }; KR.MEDAILLE = ['', 'Bronze', 'Silber', 'Gold'];
  KR.medaille = (id, zeit) => { const m = KR.MEDAILLEN[id.replace(/-s$/, '')]; return zeit <= m[2] ? 3 : zeit <= m[1] ? 2 : zeit <= m[0] ? 1 : 0; };

  // stand(d): [erreicht, nötig]; d sind die gespeicherten Daten, e das gerade beendete Rennen (oder leer)
  const sieg = e => e.art === 'rennen' && e.platz === 1, einmal = (p) => (d, e) => [p(d, e) ? 1 : 0, 1], bis = (f, n) => d => [Math.min(n, f(d)), n];
  KR.ERFOLGE = [
    { id: 'erstes', name: 'Erste Rauschrunde', text: 'Beende ein Rennen.', s: 1, stand: einmal((d, e) => e.art === 'rennen') },
    { id: 'sieg', name: 'Ganz oben', text: 'Gewinne ein Rennen.', s: 1, stand: einmal((d, e) => sieg(e)) },
    { id: 'eis', name: 'Eiskalt', text: 'Gewinne auf dem Sahnegipfel.', s: 1, stand: einmal((d, e) => sieg(e) && e.kurs === 'sahne') },
    { id: 'start', name: 'Frühstarter', text: 'Schaffe 5 perfekte Starts.', s: 1, stand: bis(d => d.zahl.start, 5) },
    { id: 'rolle', name: 'Kopf unter, Räder hoch', text: 'Lande 25 Rollen.', s: 1, stand: bis(d => d.zahl.rolle, 25) },
    { id: 'pink', name: 'Pinke Welle', text: 'Schaffe 25 Drifts mit pinken Funken.', s: 2, stand: bis(d => d.zahl.drift3, 25) },
    { id: 'muenzen', name: 'Klimperkönig', text: 'Sammle 300 Münzen.', s: 2, stand: bis(d => d.zahl.muenze, 300) },
    { id: 'treffer', name: 'Grüße nach vorn', text: 'Erwische 30-mal ein anderes Kart mit einem Extra.', s: 2, stand: bis(d => d.zahl.treffer, 30) },
    { id: 'abk', name: 'Schleichweg-Spürnase', text: 'Fahre alle sechs Abkürzungen einmal.', s: 2, stand: bis(d => d.abk.length, 6) },
    { id: 'alle', name: 'Familientreffen', text: 'Gewinne mit Kalle, Flora, Egon und Knut.', s: 2, stand: bis(d => d.siege.filter(f => f < 4).length, 4) },
    { id: 'sauber', name: 'Blitzblank', text: 'Gewinne, ohne getroffen zu werden.', s: 2, stand: einmal((d, e) => sieg(e) && !e.zahl.autsch) },
    { id: 'jagd', name: 'Aufholjagd', text: 'Gewinne, obwohl du nach der ersten Runde Fünfter oder schlechter warst.', s: 2, stand: einmal((d, e) => sieg(e) && e.platz1 >= 5) },
    { id: 'rausch', name: 'Im Rausch', text: 'Gewinne auf der Stufe Rausch.', s: 3, stand: einmal((d, e) => sieg(e) && e.stufe === 2) },
    { id: 'pokal', name: 'Pokalheld', text: 'Gewinne einen Pokal.', s: 2, stand: einmal((d, e) => e.pokal === 1) },
    { id: 'pokal2', name: 'Goldrausch', text: 'Gewinne den Pokal auf der Stufe Rausch.', s: 3, stand: einmal((d, e) => e.pokal === 1 && e.stufe === 2) },
    { id: 'silber', name: 'Stoppuhr', text: 'Hole im Zeitrennen Silber oder besser.', s: 1, stand: einmal(d => Object.values(d.medaillen).some(m => m >= 2)) },
    { id: 'gold', name: 'Zeitdieb', text: 'Hole Gold im Zeitrennen auf beiden Strecken.', s: 3, stand: bis(d => ['rummel', 'sahne'].filter(k => d.medaillen[k] >= 3).length, 2) },
    { id: 'tage', name: 'Stammgast', text: 'Erledige 5 Tagesaufgaben.', s: 2, stand: bis(d => d.tage, 5) }];

  // Belohnungen nach Sternen
  KR.LOHN = [{ ab: 1, lack: 1 }, { ab: 3, fahrer: 4 }, { ab: 5, lack: 2 }, { ab: 8, spiegel: true }, { ab: 11, fahrer: 5 }, { ab: 14, lack: 3 }, { ab: 18, lack: 4 }, { ab: 23, lack: 5 }, { ab: 30, lack: 6 }];
  KR.lohnText = l => l.fahrer ? `Fahrer ${KR.FAHRER[l.fahrer].name}` : l.lack ? `Lackierung ${KR.LACKE[l.lack].name}` : 'Gespiegelte Strecken';

  // Tagesaufgaben: das Datum entscheidet, welche dran ist
  const kursName = id => KR.KURSE.find(k => k.id === id).name, aufgabe = datum => {
    const w = KR.wuerfel([...datum].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7)); w(); const r = n => Math.floor(w() * n), kurs = ['rummel', 'sahne'][r(2)], f = r(4), art = r(8), eins = p => e => [p(e) ? 1 : 0, 1], menge = (z, n) => e => [e.art === 'zeit' ? 0 : Math.min(n, e.zahl[z] || 0), n];
    return [
      { text: `Gewinne ein Rennen auf dem Kurs ${kursName(kurs)}.`, stand: eins(e => sieg(e) && e.kurs === kurs) },
      { text: `Komm mit ${KR.FAHRER[f].name} unter die ersten drei.`, stand: eins(e => e.art === 'rennen' && e.f === f && e.platz <= 3) },
      { text: 'Sammle 20 Münzen in einem Rennen.', stand: menge('muenze', 20) },
      { text: 'Schaffe 3 pinke Drifts in einem Rennen.', stand: menge('drift3', 3) },
      { text: 'Lande 4 Rollen in einem Rennen.', stand: menge('rolle', 4) },
      { text: 'Erwische 2 andere Karts in einem Rennen.', stand: menge('treffer', 2) },
      { text: 'Nimm 2 Abkürzungen in einem Rennen.', stand: menge('abk', 2) },
      { text: `Fahre ein Zeitrennen auf dem Kurs ${kursName(kurs)} zu Ende.`, stand: eins(e => e.art === 'zeit' && e.kurs === kurs) }][art];
  };
  const heute = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

  KR.Fortschritt = class {
    constructor() {
      const r = ding(lies(SCHL, {})), z = ding(r.zahl);
      this.d = { erfolge: liste(r.erfolge).filter(i => KR.ERFOLGE.some(e => e.id === i)), zahl: Object.fromEntries(['start', 'rolle', 'drift3', 'muenze', 'treffer'].map(k => [k, zahl(z[k])])), abk: liste(r.abk), siege: liste(r.siege), medaillen: ding(r.medaillen), zeiten: ding(r.zeiten), tage: zahl(r.tage), tag: typeof r.tag === 'string' ? r.tag : '', lack: ding(r.lack) };
      this.neuesRennen();
    }
    sichere() { schreib(SCHL, this.d); }
    get sterne() { return this.d.tage + KR.ERFOLGE.reduce((a, e) => a + (this.d.erfolge.includes(e.id) ? e.s : 0), 0); }
    offen(l) { return !l || this.sterne >= l.ab; }
    lohnFuer(art, nr) { return KR.LOHN.find(l => art === 'spiegel' ? l.spiegel : l[art] === nr); }
    frei(art, nr) { return this.offen(this.lohnFuer(art, nr)); }
    get naechster() { return KR.LOHN.find(l => l.ab > this.sterne); }
    get tagesaufgabe() { const h = heute(), a = aufgabe(h); return { text: a.text, fertig: this.d.tag === h, stand: a.stand }; }
    lack(f) { const l = this.d.lack[f]; return KR.LACKE[l] && this.frei('lack', l) ? l : 0; }
    waehleLack(f, l) { this.d.lack[f] = l; this.sichere(); }

    neuesRennen() { this.r = { zahl: {}, abk: [], platz1: 0 }; }
    merk(was, x) { const z = this.r.zahl; if (was === 'drift') was = 'drift' + x; if (was === 'abk') this.r.abk.push(x); z[was] = (z[was] || 0) + 1; }
    /* Im Ziel: e = { art: 'rennen'|'zeit', kurs, stufe, f, platz, zeit, pokal }. Liefert, was neu dazugekommen ist. */
    werte(e) {
      const d = this.d, neu = [], vorher = this.sterne; e = { ...this.r, ...e }; for (const k in d.zahl) d.zahl[k] += e.zahl[k] || 0; for (const n of e.abk) if (!d.abk.includes(n)) d.abk.push(n);
      if (sieg(e) && !d.siege.includes(e.f)) d.siege.push(e.f); if (e.art === 'zeit') { d.medaillen[e.kurs] = Math.max(zahl(d.medaillen[e.kurs]), KR.medaille(e.kurs, e.zeit)); if (!zahl(d.zeiten[e.kurs]) || e.zeit < d.zeiten[e.kurs]) d.zeiten[e.kurs] = e.zeit; }
      const t = this.tagesaufgabe; if (!t.fertig) { const [a, n] = t.stand(e); if (a >= n) { d.tag = heute(); d.tage++; neu.push({ s: 1, name: 'Tagesaufgabe geschafft', text: t.text }); } }
      for (const f of KR.ERFOLGE) if (!d.erfolge.includes(f.id)) { const [a, n] = f.stand(d, e); if (a >= n) { d.erfolge.push(f.id); neu.push(f); } }
      const lohn = KR.LOHN.filter(l => l.ab > vorher && l.ab <= this.sterne); this.neuesRennen(); this.sichere(); return { neu, lohn };
    }
    geist(kurs) { const g = lies(GEIST + kurs, null); return g && Number.isFinite(g.zeit) && typeof g.spur === 'string' ? g : null; }
    setzeGeist(kurs, g) { return schreib(GEIST + kurs, g); }
  };
}
