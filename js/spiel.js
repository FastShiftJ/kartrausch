'use strict';
/* Spielleitung: Bildschirme, Eingabe, Kamera, Anzeige, Ablauf. Den Mehrspieler hängt mehrspieler.js ein:
   sp.gruppe  Raum mit Freunden (null = allein)      sp.netz  Sitzung eines gemeinsamen Rennens (null = allein) */
{
  const T = THREE, { klemme, misch, winkel, zufall, weich } = KR, $ = id => document.getElementById(id), body = document.body;
  const zeitText = s => { const z = Math.round(s * 10); return `${Math.floor(z / 600)}:${String(Math.floor(z / 10) % 60).padStart(2, '0')},${z % 10}`; };
  const opt = Object.assign({ musik: true, ton: true, autogas: true, fahrer: 0, stufe: 1, kurs: 0 }, (() => { try { return JSON.parse(localStorage.getItem('kartrausch') || '{}'); } catch { return {}; } })());
  const merke = () => { if (sp.gruppe) return; try { localStorage.setItem('kartrausch', JSON.stringify(opt)); } catch { /* ohne Speicher geht es auch */ } };

  const fort = new KR.Fortschritt(); if (!KR.FAHRER[opt.fahrer] || opt.fahrer > 5 || !fort.frei('fahrer', opt.fahrer)) opt.fahrer = 0; if (![0, 1, 2].includes(opt.stufe)) opt.stufe = 1; if (!KR.KURSE[opt.kurs]) opt.kurs = 0;
  const FAHRER = 6, PUNKTE = [10, 8, 6, 5, 4, 3, 2, 1], POKALRUNDEN = 2;

  /* ---------- Eingabe ---------- */
  const tasten = new Set(), tasteFuer = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brems', KeyS: 'brems', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', Space: 'drift', KeyE: 'extra', ShiftLeft: 'extra', ShiftRight: 'extra', Enter: 'extra', KeyP: 'pause', Escape: 'pause' };
  const finger = { lenk: 0, drift: false, brems: false, gas: false };
  let touch = matchMedia('(pointer:coarse)').matches;

  /* ---------- Anzeige ---------- */
  const hud = {
    alt: {}, setz(id, v) { if (this.alt[id] !== v) { this.alt[id] = v; $(id).textContent = v; } },
    meldung(t) { const e = $('meldung'); e.textContent = t; e.classList.add('da'); clearTimeout(this.mt); this.mt = setTimeout(() => e.classList.remove('da'), 1700); },
    gross(t, klein = true, d = 1.5) { $('meldung').classList.remove('da'); const e = $('gross'); e.textContent = t; e.className = ''; void e.offsetWidth; e.style.setProperty('--d', d + 's'); e.className = 'da' + (klein ? ' klein' : ''); },
    tinte() { const e = $('tinte'); e.innerHTML = ''; for (let i = 0; i < 9; i++) { // gezackter Klecks mit Spritzern
      const n = 18, p = Array.from({ length: n }, (_, j) => { const r = j % 2 ? zufall(17, 24) : zufall(28, 44), a = j / n * Math.PI * 2; return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]; }), m = j => { const a = p[j % n], b = p[(j + 1) % n]; return `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`; }, g = zufall(20, 40);
      const k = document.createElement('i'); k.style.cssText = `left:${(i % 3) * 30 + zufall(-6, 14)}%;top:${Math.floor(i / 3) * 24 + zufall(-8, 10)}%;width:${g}vmin;height:${g}vmin;animation-delay:${i * .06}s`; k.innerHTML = `<svg viewBox="0 0 100 100"><path d="M${m(n - 1)}${p.map((q, j) => `Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${m(j)}`).join('')}z"/><circle cx="${zufall(4, 16)}" cy="${zufall(10, 90)}" r="4"/><circle cx="${zufall(82, 95)}" cy="${zufall(10, 90)}" r="5"/><circle cx="${zufall(20, 80)}" cy="94" r="3.5"/><ellipse cx="40" cy="38" rx="8" ry="4" fill="#6A58B8" transform="rotate(-30 40 38)"/></svg>`; e.append(k);
    } clearTimeout(this.tt); this.tt = setTimeout(() => e.innerHTML = '', 6300); },
    radBau() { const n = KR.EXTRAS.length; $('scheibe').style.background = `conic-gradient(from -22.5deg,${KR.EXTRAS.map((e, i) => `${e.farbe} ${i * 45}deg ${(i + 1) * 45}deg`).join()})`; $('scheibe').innerHTML = KR.EXTRAS.map((e, i) => e.bild.replace('<svg ', `<svg style="transform:rotate(${i * 360 / n}deg) translateY(-124%)" `)).join(''); this.w = 0; },
    rad(id) {
      const r = $('rad'), s = $('scheibe'), i = KR.EXTRAS.findIndex(e => e.id === id); r.className = 'da'; $('radText').textContent = ''; this.w = Math.ceil(this.w / 360) * 360 + 360 * 4 - i * 45 + zufall(-14, 14); s.style.transition = 'transform 1.95s cubic-bezier(.12,.62,.16,1)'; s.style.transform = `rotate(${this.w}deg)`;
      let t = 0; for (let k = 0; k < 24; k++) { t = 1.8 * (k / 24) ** 1.9; this.tk = setTimeout(() => sp.modus === 'rennen' && !sp.pausiert && sp.klang.fx('tick'), t * 1000); }
    },
    extraDa(id) { const e = KR.extra(id), g = $('gewinn'); g.innerHTML = e.bild; g.style.setProperty('--b', e.farbe); $('rad').className = 'da fertig'; $('radText').textContent = e.name; $('tExtra').innerHTML = e.bild; $('tExtra').style.background = e.farbe; },
    extraWeg() { $('rad').className = ''; $('tExtra').innerHTML = ''; },
    gerufen(k, id) { if (k === sp.ich) this.extraWeg(); },
    karteBau() {
      const c = this.kc = document.createElement('canvas'); c.width = 320; c.height = 270; const x = c.getContext('2d'), H = sp.welt.haupt; let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (let i = 0; i < H.n; i++) { a = Math.min(a, H.x[i]); b = Math.max(b, H.x[i]); d = Math.min(d, H.z[i]); e = Math.max(e, H.z[i]); }
      const s = Math.min(284 / (b - a), 234 / (e - d)), ox = 160 - (a + b) / 2 * s, oy = 135 - (d + e) / 2 * s; this.kp = (q, z) => [ox + q * s, oy + z * s]; x.lineJoin = x.lineCap = 'round';
      const zug = (p, farbe, br, muster = []) => { x.strokeStyle = farbe; x.lineWidth = br; x.setLineDash(muster); x.beginPath(); for (let i = 0; i < p.anz; i += 3) x.lineTo(...this.kp(p.x[i], p.z[i])); if (p.zu) x.closePath(); x.stroke(); };
      zug(H, '#2A2140', 21); for (const k of sp.welt.kurz) zug(k, '#FFD23F', 5, [3, 9]); zug(H, '#FFF6E4', 11); const o = H.ort(0); x.setLineDash([]); x.fillStyle = '#FF4F79'; const [q, z] = this.kp(o.x, o.z); x.fillRect(q - 3, z - 11, 6, 22);
    },
    // Kleine Streckenbilder für die Auswahl
    kursBild(c, nr) {
      const q = KR.KURSE[nr], P = (this.pk ||= [])[q.welt] ||= new T.CatmullRomCurve3(KR.STRECKEN[q.welt].punkte.map(p => new T.Vector3(p.x, 0, p.z)), true, 'centripetal').getPoints(150), x = c.getContext('2d'), w = c.width, h = c.height, xs = P.map(p => p.x), zs = P.map(p => p.z), a = Math.min(...xs), b = Math.max(...xs), d = Math.min(...zs), e = Math.max(...zs), s = Math.min((w - 26) / (b - a), (h - 26) / (e - d)), m = q.spiegel ? -1 : 1;
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.lineJoin = 'round'; for (const [f, br] of [['#2A2140', 15], [q.welt ? '#FFB3D1' : '#FFF6E4', 7]]) { x.strokeStyle = f; x.lineWidth = br; x.beginPath(); for (const p of P) x.lineTo(w / 2 + (p.x - (a + b) / 2) * s * m, h / 2 + (p.z - (d + e) / 2) * s); x.closePath(); x.stroke(); } x.fillStyle = '#FF7A1A'; x.beginPath(); x.arc(w / 2 + (P[0].x - (a + b) / 2) * s * m, h / 2 + (P[0].z - (d + e) / 2) * s, 7, 0, 7); x.fill();
    },
    // Namensschilder über den Karts der Freunde
    namen(an) {
      const box = $('namen'), V = this.V ||= new T.Vector3(); let n = 0;
      if (an) for (const k of sp.karts) {
        if (!k.mensch || k === sp.ich) continue; V.set(k.x, k.y + 3.1 * k.gr, k.z); const d = V.distanceTo(sp.kam.position); V.project(sp.kam); if (V.z > 1 || d > 95 || Math.abs(V.x) > 1.1 || Math.abs(V.y) > 1.1) continue;
        const e = box.children[n] || box.appendChild(document.createElement('span')); n++; if (e.textContent !== k.name) e.textContent = k.name; e.hidden = false; e.style.transform = `translate(${(((sp.spiegelt ? -V.x : V.x) + 1) / 2 * innerWidth).toFixed(1)}px,${((1 - V.y) / 2 * innerHeight).toFixed(1)}px) translate(-50%,-100%) scale(${klemme(1.15 - d / 110, .55, 1).toFixed(2)})`;
      }
      for (let i = n; i < box.children.length; i++) box.children[i].hidden = true;
    },
    karte() { const c = $('karte').getContext('2d'); c.clearRect(0, 0, 320, 270); c.drawImage(this.kc, 0, 0); const gk = sp.zr?.k; if (gk && sp.zr.sicht) { const [x, y] = this.kp(gk.x, gk.z); c.beginPath(); c.arc(x, y, 9, 0, 7); c.fillStyle = 'rgba(140,205,255,.85)'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#FFF'; c.stroke(); } for (const k of [...sp.karts].sort((a, b) => (a === sp.ich) - (b === sp.ich))) { const [x, y] = this.kp(k.x, k.z), ich = k === sp.ich, freund = k.mensch && !ich; c.beginPath(); c.arc(x, y, ich ? 12 : freund ? 10 : 7.5, 0, 7); c.fillStyle = ich ? '#FF7A1A' : k.farbe; c.fill(); c.lineWidth = ich || freund ? 4 : 2.5; c.strokeStyle = ich || freund ? '#FFF' : '#2A2140'; c.stroke(); } },
    lauf() {
      const k = sp.ich; if (!k) return; if (this.alt.pl !== k.platz) { const e = $('platz'), hoch = k.platz < this.alt.pl; e.firstChild.textContent = k.platz; e.className = `p${k.platz} `; void e.offsetWidth; if (this.alt.pl) e.className += hoch ? 'hoch' : 'runter'; this.alt.pl = k.platz; }
      this.setz('runde', `Runde ${Math.min(k.runde, sp.rundenZahl)}/${sp.rundenZahl}`); this.setz('muenzen', k.muenzen); this.setz('uhr', zeitText(k.fertig ? k.zeit : sp.rz)); if (k.extra !== this.alt.ex) { if (k.extra) this.extraDa(k.extra); this.alt.ex = k.extra; }
      if (sp.zr) { const a = sp.zr.abstand, da = a !== null && !k.fertig; if (this.alt.ga !== da) { this.alt.ga = da; $('geist').hidden = !da; } if (da && (this.gz = (this.gz || 0) + 1) % 6 === 0) { $('geist').firstChild.textContent = `${a < 0 ? '−' : '+'}${Math.abs(a).toFixed(1).replace('.', ',')}`; $('geist').className = a < 0 ? 'vorn' : ''; } }
      const w = !!sp.warn; if (this.alt.w !== w) { this.alt.w = w; $('warnung').hidden = !w; } const b = (k.boost > 0 || k.sogT > 0) && !k.fertig; if (this.alt.b !== b) { this.alt.b = b; $('tempo').classList.toggle('da', b); } if (k.falsch > 1.2 && !k.fertig && sp.uhr > (this.ft || 0)) { this.ft = sp.uhr + 2; this.meldung('Falsche Richtung!'); }
      if ((this.kz = (this.kz || 0) + 1) % 2) this.karte();
    }
  };

  /* ---------- Spiel ---------- */
  const sp = window.kartrausch = Object.assign(Object.create(KR.Rennen), { hud, opt, uhr: 0, modus: 'laden', pausiert: false, menue: false, gruppe: null, netz: null, karts: [], ich: null, wackel: 0, kiTempo: .97, stark: 1, laeuft: false });
  sp.klang = new KR.Klang(opt); sp.merker = (was, x) => fort.merk(was, x); sp.fort = fort; sp.kennung = KR.kennung();
  sp.laut = k => sp.modus === 'titel' || sp.modus === 'wahl' ? 0 : k === sp.ich ? 1 : klemme(1 - Math.hypot(k.x - sp.kam.position.x, k.z - sp.kam.position.z) / 55, 0, 1) * .55;

  const rend = new T.WebGLRenderer({ canvas: $('bild'), antialias: true, powerPreference: 'high-performance' }); rend.autoClear = false;
  let maxPR = Math.min(devicePixelRatio || 1, 1.75), pr = maxPR;
  const licht = (s, k = 1) => { const h = new T.HemisphereLight('#EAF6FF', '#D8A878', 1.75 * k), l = new T.DirectionalLight('#FFF0D0', 2.5 * k); l.position.set(-55, 60, 45); s.add(h, l); return { h, l }; };
  sp.szene = new T.Scene(); sp.szene.fog = new T.Fog('#BFE4EC', 150, 640); const lampen = licht(sp.szene); sp.kam = new T.PerspectiveCamera(68, 1, .3, 1500);
  // Vom Rennkern gerufen, wenn eine andere Strecke steht: Licht, Nebel, Minikarte
  sp.neueWelt = () => { const s = sp.welt.def.stimmung, { h, l } = lampen, f = sp.szene.fog; f.color.set(s.nebel); f.near = s.nah; f.far = s.fern; h.color.set(s.himmel); h.groundColor.set(s.boden); h.intensity = s.hell; l.color.set(s.sonne); l.intensity = s.kraft; l.position.set(...s.richtung); KR.saum.value.set(s.sonne); hud.karteBau(); sp.klang.stueck = sp.welt.def.lied; if (sp.fx) groesse(); };
  // Gespiegelte Kurse: das Bild wird gekippt, Schriften in der Welt kippen zurück
  const spiegle = ja => { ja = !!ja; if (sp.spiegelt === ja) return; sp.spiegelt = ja; body.classList.toggle('spiegel', ja); };
  const schriften = () => { for (const t of sp.welt.schriften) { t.repeat.x = sp.spiegelt ? -1 : 1; } };
  // Drehbühne der Fahrerwahl
  const buehne = { s: new T.Scene(), k: new T.PerspectiveCamera(32, 1, .1, 100), m: [], l: [], w: 0, hell: new T.Color(), ziel: new T.Color() }; licht(buehne.s, 1.05);
  { const c = new KR.Bau().teil(KR.rohr(2.5, 2.7, .35, 40), '#FFF6E4', { o: [0, -.2, 0] }).teil(KR.rohr(2.2, 2.2, .06, 40), '#FF7A1A', { o: [0, 0, 0], sch: 0 }); for (let i = 0; i < 12; i++) c.teil(KR.kugel(.12, 8, 6), '#FFD23F', { o: [Math.cos(i * .5236) * 2.62, -.08, Math.sin(i * .5236) * 2.62], sch: 0 }); buehne.dreh = new T.Group(); buehne.dreh.add(c.netz()); buehne.s.add(buehne.dreh); }

  const groesse = () => { const w = innerWidth, h = innerHeight; rend.setPixelRatio(pr); rend.setSize(w, h, false); const a = w / h; for (const k of [sp.kam, buehne.k]) { k.aspect = a; k.updateProjectionMatrix(); } sp.hoch = a < 1; const px = h * pr; sp.fx.rauch.mat.uniforms.h.value = sp.fx.licht.mat.uniforms.h.value = px * .75; for (const w of sp.welten) for (const m of [w?.lichtMat, w?.schnee]) if (m) m.uniforms.h.value = px * .75; };
  addEventListener('resize', groesse);

  const zeig = id => { for (const b of ['titel', 'freunde', 'wahl', 'hilfe', 'pause', 'ergebnis', 'erfolge', 'lohn']) $(b).hidden = b !== id; };
  const wer = () => sp.gruppe ? sp.gruppe.f : opt.fahrer;
  const lackVon = f => fort.lack(f);
  const imRennen = ja => { $('hud').hidden = !ja; $('touch').hidden = !ja || !touch; };
  const optionen = () => { for (const b of document.querySelectorAll('[data-opt]')) b.setAttribute('aria-pressed', !!opt[b.dataset.opt]); body.classList.toggle('autogas', opt.autogas); sp.klang.regel(); merke(); };

  /* ---------- Abläufe ---------- */
  // Eine Strecke zum ersten Mal zu bauen dauert einen Moment: vorher Bescheid sagen
  const mitKurs = (nr, dann) => { const q = KR.KURSE[nr]; if (sp.welten[q.welt]) { dann(); return; } $('bauText').textContent = `${q.name.replace(' gespiegelt', '')} wird aufgebaut …`; $('bau').hidden = false; setTimeout(() => { try { sp.welten[q.welt] = KR.baueStrecke(sp.szene, KR.STRECKEN[q.welt]); sp.welten[q.welt].gruppe.visible = false; KR.gelaende = sp.welt.gelaende; dann(); rend.compile(sp.szene, sp.kam); } finally { $('bau').hidden = true; } }, 60); };
  const zrWeg = () => { sp.zr?.weg(); sp.zr = null; $('geist').hidden = true; body.classList.remove('zeitrennen'); };
  const ruhig = () => { zrWeg(); if (sp.pott) sp.pott.visible = false; sp.pausiert = false; sp.menue = false; sp.klang.halt(false); $('tempo').classList.remove('da'); $('tinte').innerHTML = ''; hud.namen(false); $('dreh').hidden = true; body.classList.remove('zaehlt'); };
  const titel = () => { ruhig(); pokal = null; imRennen(false); spiegle(false); sp.aufbau([], null, 1, { kurs: opt.kurs % 2 && sp.welten[1] ? 1 : 0 }); schriften(); sp.modus = 'titel'; sp.laeuft = true; sp.kiTempo = .97; sp.ansicht = 0; titelText(); zeig('titel'); sp.klang.lied('menue'); };
  const wahl = art => { if (sp.modus !== 'titel') titel(); if (['rennen', 'pokal', 'zeit'].includes(art)) sp.wahlArt = art; if (sp.gruppe) sp.wahlArt = 'rennen'; sp.modus = 'wahl'; imRennen(false); zeig('wahl'); fahrerZeigen(); };
  // Anzeige und Steuerung auf Rennbeginn stellen; das Feld steht schon
  const beginne = () => {
    ruhig(); spiegle(sp.spiegel); schriften(); zeig(''); sp.gezaehlt = 4; sp.dreh = 0; hud.alt = {}; hud.extraWeg(); $('gross').className = ''; $('meldung').classList.remove('da'); hud.w = hud.w % 360; imRennen(true); tasten.clear(); sp.kamHart = true; finger.lenk = 0; finger.drift = finger.brems = finger.gas = false;
    if (sp.modus !== 'start') { sp.klang.lied(sp.ich.runde >= sp.rundenZahl ? 'finale' : 'rennen'); hud.meldung('Du bist mittendrin!'); return; } // späterer Einstieg
    body.classList.add('zaehlt'); $('dreh').hidden = false; $('dreh').lastElementChild.textContent = touch ? 'Gas drücken und Nadel ins grüne Feld bringen' : 'Gas halten und Nadel ins grüne Feld bringen'; sp.klang.lied(''); for (const l of sp.welt.ampel) l.material.color.set('#4A3B66');
  };
  let pokal = null; // { nr: laufendes Rennen 0–3, punkte je Fahrernummer, form: Stärke der Gegner über alle Rennen }
  const start = () => {
    const art = sp.wahlArt, nr = art === 'pokal' ? pokal.nr : opt.kurs;
    mitKurs(nr, () => {
      sp.netz = null; fort.neuesRennen(); sp.aufbau([{ f: opt.fahrer, lack: lackVon(opt.fahrer) }], opt.fahrer, art === 'zeit' ? 2 : opt.stufe, { kurs: nr, art, runden: art === 'pokal' ? POKALRUNDEN : KR.RUNDEN });
      if (pokal && art === 'pokal') for (const k of sp.pool) k.form = pokal.form[k.fi]; sp.modus = 'start'; beginne();
      if (art === 'zeit') { sp.zr = new KR.Zeitrennen(sp, fort.geist(KR.KURSE[nr].id)); body.classList.add('zeitrennen'); hud.meldung(sp.zr.k ? `Schlag deinen Geist: ${zeitText(sp.zr.zeit)}` : 'Fahr eine Zeit vor. Ab dann fährt dein Geist mit.'); }
      if (art === 'pokal') hud.meldung(`Pokal, Rennen ${pokal.nr + 1} von 4`);
    });
  };
  // Aus der Wahl heraus: beim Pokal werden zwei Gegner zu Rivalen, die über alle vier Rennen stark sind
  const los = () => {
    if (sp.wahlArt === 'pokal') { const g = KR.FAHRER.map((_, i) => i).filter(i => i !== opt.fahrer).sort(() => Math.random() - .5); pokal = { nr: 0, punkte: {}, form: KR.FAHRER.map((_, i) => i === g[0] ? .02 : i === g[1] ? .013 : zufall(-.012, .004)) }; }
    else if (!kursFrei(opt.kurs)) { sp.klang.fx('abgewuergt'); return; } start();
  };
  const kursFrei = nr => !KR.KURSE[nr].spiegel || fort.frei('spiegel');
  const weiter = () => { if (pokal && pokal.nr < 3) { pokal.nr++; start(); } else if (sp.wahlArt === 'pokal') { titel(); wahl('pokal'); } else start(); };
  sp.rundeFertig = (n, z) => { if (n === 1) fort.r.platz1 = sp.ich.platz; if (!sp.zr) return; sp.zr.runden.push(z); hud.meldung(`Runde ${n}: ${zeitText(z)}`); };
  sp.ruettel = (k, ms) => { if (k !== sp.ich) return; try { navigator.vibrate?.(ms); pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: .7, weakMagnitude: .5 })?.catch?.(() => { }); } catch { /* nicht jedes Gerät kann das */ } };
  // Vom Rennkern gerufen
  sp.countdown = dt => {
    const n = Math.ceil(sp.z), gas = !sp.menue && (tasten.has('gas') || finger.gas || pe.gas); if (sp.z < 3.6) sp.dreh = klemme(sp.dreh + (gas ? .62 : -.55) * dt, 0, 1);
    if (n < sp.gezaehlt && n > 0) { sp.gezaehlt = n; hud.gross(n, false, 1); sp.klang.fx('zaehl'); if (n < 4) sp.welt.ampel[3 - n].material.color.set('#FF2D2D'); }
  };
  sp.los = () => {
    hud.gross('Los!', false, 1.1); sp.klang.fx('los'); sp.klang.fx('jubel', .7); sp.klang.lied('rennen'); for (const l of sp.welt.ampel) l.material.color.set('#5CFF6A'); $('dreh').hidden = true; body.classList.remove('zaehlt'); finger.gas = false;
    if (sp.dreh > .6 && sp.dreh < .84) { sp.ich.schub(1.5, 1.42); hud.meldung('Perfekter Start!'); sp.klang.fx('boost'); sp.zaehl(sp.ich, 'start'); } else if (sp.dreh >= .94) { sp.ich.stun = 0; sp.ich.halt = .9; hud.meldung('Motor abgewürgt!'); sp.klang.fx('abgewuergt'); }
  };
  sp.eingabe = () => spielerEingabe();
  sp.ziel = () => { const k = sp.ich; sp.klang.fx('ziel'); sp.klang.fx('jubel'); sp.klang.lied(''); hud.gross(sp.zr ? zeitText(k.zeit) : sp.ich.platz === 1 ? 'Gewonnen!' : `Platz ${sp.ich.platz}!`, true, 2.6); hud.extraWeg(); sp.ich.extra = null; $('touch').hidden = true; for (let i = 0; i < 3; i++) setTimeout(() => sp.ich === k && sp.fx.splitter(k.x, k.y + 5, k.z, ['#FF7A1A', '#FFD23F', '#FF4F79', '#17B9A6', '#FFF6E4'], 40, 9, 9, .8, 3), i * 300); };
  // Siegerehrung: stellt die Karts auf jedem Gerät für sich aufs Podest
  sp.feier = () => {
    const zr = sp.zr, ich = sp.ich, q = KR.KURSE[sp.kurs], solo = !sp.netz, art = sp.art, echt = ich.platz; let neu = null, alt = null, rang = sp.rang, zeitText2 = null;
    if (pokal && solo) { sp.rang.forEach((k, i) => { pokal.punkte[k.fi] = (pokal.punkte[k.fi] || 0) + PUNKTE[i]; k.plus = PUNKTE[i]; }); rang = [...sp.rang].sort((a, b) => pokal.punkte[b.fi] - pokal.punkte[a.fi] || a.platz - b.platz); if (pokal.nr === 3) rang.forEach((k, i) => { k.platz = i + 1; }); }
    if (zr && ich.fertig === 1) { alt = fort.geist(q.id); if (!alt || ich.zeit < alt.zeit) { if (!fort.setzeGeist(q.id, zr.aufnahme())) hud.meldung('Der Geist konnte nicht gespeichert werden.'); zeitText2 = alt ? `${(alt.zeit - ich.zeit).toFixed(1).replace('.', ',')} s schneller als dein Geist.` : 'Dein Geist ist gespeichert und fährt ab jetzt mit.'; } else zeitText2 = `${(ich.zeit - alt.zeit).toFixed(1).replace('.', ',')} s hinter deinem Geist.`; }
    if (solo && ich.fertig === 1) neu = fort.werte({ art: zr ? 'zeit' : 'rennen', kurs: q.id.replace(/-s$/, ''), stufe: sp.stufe, f: ich.fi, platz: echt, zeit: ich.zeit, pokal: pokal?.nr === 3 ? ich.platz : 0 });
    const runden = zr?.runden || []; ruhig(); spiegle(false); schriften(); imRennen(false); sp.warn = false; sp.extras.weg(); sp.fx.weg(); const P = sp.welt.podest;
    trophaee(pokal?.nr === 3 && solo ? rang[0] : null); for (const k of sp.karts) { if (k.ballon) k.ballon.visible = false; const p = k.platz - 1, vorn = p < 3 || k === sp.ich; Object.assign(k, { fern: null, blase: 0, riese: 0, tinte: 0, magnet: 0, halt: 0, klebe: 0, platt: 0, stun: 0, boost: 0, sogT: 0, drift: 0, stufe: 0, st: 0, v: 0, gr: 1, resc: 0, trick: 0, nz: 0, imSog: false, amBoden: true, hoch: 0, offR: false, jubel: vorn, neig: 0, nick: 0, drehx: 0, b: null }); if (p < 3) Object.assign(k, { x: P.x + P.platz[p][0], y: P.y + P.platz[p][1], z: P.z, w: p === 1 ? .3 : p === 2 ? -.3 : 0 }); else Object.assign(k, { x: P.x + (k === sp.ich ? 0 : (p - 5) * 3.6), y: P.y + (k === sp.ich ? .6 : .55), z: P.z + (k === sp.ich ? 5.5 : -3.6), w: k === sp.ich ? .5 : 0 }); }
    const e = sp.ich, spr = ['Das Konfetti gehört dir.', 'Ein Reifenbreit fehlte zum Sieg.', 'Das Podest steht dir gut.']; $('eTitel').textContent = e.platz === 1 ? 'Sieg!' : `Platz ${e.platz}`; $('eText').textContent = `${spr[e.platz - 1] || 'Hinten gibt es dafür die besten Extras.'}${sp.besteR ? ` Schnellste Runde: ${zeitText(sp.besteR)}` : ''}`;
    $('eListe').replaceChildren(...sp.rang.map(k => { const l = document.createElement('li'), b = document.createElement('b'), i = new Image(), n = document.createElement('span'), z = document.createElement('span'); b.textContent = k.platz; i.src = k.d.bild; i.alt = ''; n.textContent = k.name; z.textContent = zeitText(k.zeit); l.append(b, i, n, z); if (k === e) l.className = 'ich'; else if (k.mensch) l.className = 'freund'; return l; })); ergebnisArt(art, solo, e, runden, zeitText2, q, alt); zeig('ergebnis'); sp.klang.lied('sieg'); if (pokal?.nr === 3 && solo && e.platz === 1) sp.klang.fx('pokal'); sp.gruppe?.vorbei();
    if (neu && (neu.neu.length || neu.lohn.length)) { const modus = sp.modus; setTimeout(() => { if (sp.modus === modus && !$('ergebnis').hidden) lohnZeigen(neu); }, 1600); }
  };
  // Goldener Pokal über dem Gesamtsieger
  const trophaee = k => { if (!sp.pott) { const b = new KR.Bau().teil(new T.LatheGeometry([[0, 0], [.75, 0], [.75, .22], [.22, .4], [.16, .9], [.5, 1.2], [.92, 1.75], [1, 2.5], [.88, 2.5], [.75, 1.8], [0, 1.35]].map(q => new T.Vector2(...q)), 24), '#FFC21A', { sch: .25 }); for (const s of [-1, 1]) b.teil(new T.TorusGeometry(.42, .09, 8, 16, Math.PI * 1.25), '#FFD95E', { o: [s * 1, 1.95, 0], r: [0, 0, s > 0 ? -1.9 : 1.2], sch: 0 }); sp.pott = b.teil(KR.kugel(.26, 12, 9), '#FF7A1A', { o: [0, 1.95, .95], s: [1, 1, .4], sch: 0 }).netz(KR.glanz); sp.szene.add(sp.pott); } sp.pott.traeger = k; sp.pott.visible = !!k; };
  // Ergebnisliste je nach Rennart
  const ergebnisArt = (art, solo, e, runden, text, q, alt) => {
    $('bNochmal').textContent = art === 'zeit' ? 'Noch ein Versuch' : pokal && solo ? pokal.nr < 3 ? `Weiter zu Rennen ${pokal.nr + 2}` : 'Neuer Pokal' : 'Noch ein Rennen'; $('bWechsel').textContent = pokal && solo ? pokal.nr < 3 ? 'Pokal abbrechen' : 'Zum Menü' : 'Fahrer und Strecke'; $('ergebnis').classList.toggle('zeit', art === 'zeit');
    if (pokal && solo) {
      const rang = [...sp.karts].sort((a, b) => pokal.punkte[b.fi] - pokal.punkte[a.fi] || a.platz - b.platz), p = rang.indexOf(e) + 1, ende = pokal.nr === 3; $('eTitel').textContent = ende ? p === 1 ? 'Pokalsieg!' : `Pokal: Platz ${p}` : `Rennen ${pokal.nr + 1} von 4`; $('eText').textContent = ende ? p === 1 ? 'Der Pott gehört dir.' : `${rang[0].name} holt den Pott.` : `Im Rennen Platz ${e.platz}, in der Gesamtwertung Platz ${p}.`;
      $('eListe').replaceChildren(...rang.map((k, i) => zeile(i + 1, k.d.bild, k.name, `+${k.plus}`, `${pokal.punkte[k.fi]}`, k === e ? 'ich' : '')));
    } else if (art === 'zeit') {
      const m = KR.medaille(q.id, e.zeit), z = KR.MEDAILLEN[q.id.replace(/-s$/, '')]; $('eTitel').textContent = !alt || e.zeit < alt.zeit ? 'Bestzeit!' : zeitText(e.zeit); $('eText').textContent = text || ''; const naechste = m < 3 ? ` Für ${KR.MEDAILLE[m + 1]} brauchst du ${zeitText(z[m])}.` : ''; $('eText').textContent += naechste;
      $('eListe').replaceChildren(...runden.map((r, i) => zeile('', '', `Runde ${i + 1}`, '', zeitText(r), r === Math.min(...runden) ? 'freund' : '')), zeile('', '', 'Gesamt', KR.MEDAILLE[m], zeitText(e.zeit), 'ich'), ...(alt ? [zeile('', '', 'Dein Geist', '', zeitText(alt.zeit), '')] : []));
    }
  };
  const zeile = (nr, bild, name, mitte, rechts, kl) => { const l = document.createElement('li'), b = document.createElement('b'), n = document.createElement('span'), m = document.createElement('small'), z = document.createElement('span'); b.textContent = nr; n.textContent = name; m.textContent = mitte; z.textContent = rechts; l.className = kl; n.append(' ', m); if (bild) { const i = new Image(); i.src = bild; i.alt = ''; l.append(b, i, n, z); } else l.append(n, z); return l; };

  /* ---------- Sterne und Erfolge ---------- */
  const el = (art, text, kl = '') => { const e = document.createElement(art); e.textContent = text; e.className = kl; return e; }, sternBild = '<svg class="stern" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1.800l3.100 6.500 7.100.9-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500L7 14.100 1.800 9.200l7.100-.9z"/></svg>';
  const eintrag = (name, text, s, fertig, stand) => { const l = document.createElement('li'), d = document.createElement('div'), m = document.createElement('i'); m.innerHTML = sternBild; if (s) m.append(s); d.append(el('b', name), el('span', text)); if (!fertig && stand && stand[1] > 1) { const p = document.createElement('div'), f = document.createElement('i'); p.className = 'balken'; f.style.width = `${stand[0] / stand[1] * 100}%`; p.append(f, el('small', `${stand[0]} / ${stand[1]}`)); d.append(p); } l.append(m, d); l.className = fertig ? 'fertig' : ''; return l; };
  const LEER = { zahl: {}, abk: [], art: '', platz: 9, f: -1 };
  const titelText = () => { $('tSterne').textContent = fort.sterne; const t = fort.tagesaufgabe; $('tTag').hidden = false; $('tTag').replaceChildren(el('b', t.fertig ? 'Heute geschafft: ' : 'Tagesaufgabe: '), t.text); $('tTag').classList.toggle('fertig', t.fertig); };
  const erfolge = () => {
    $('eSterne').textContent = fort.sterne; const t = fort.tagesaufgabe; const u = document.createElement('ul'); u.append(eintrag(t.fertig ? 'Geschafft! Morgen gibt es eine neue.' : 'Tagesaufgabe', t.text, 1, t.fertig)); $('eTag').replaceChildren(u);
    $('eErfolge').replaceChildren(...[...KR.ERFOLGE].sort((a, b) => fort.d.erfolge.includes(a.id) - fort.d.erfolge.includes(b.id)).map(e => { const f = fort.d.erfolge.includes(e.id); return eintrag(e.name, e.text, e.s, f, f ? null : e.stand(fort.d, LEER)); }));
    $('eLohn').replaceChildren(...KR.LOHN.map(l => { const f = fort.offen(l); return eintrag(KR.lohnText(l), f ? 'Freigeschaltet' : `Noch ${l.ab - fort.sterne} ${l.ab - fort.sterne === 1 ? 'Stern' : 'Sterne'}`, l.ab, f); })); zeig('erfolge');
  };
  const lohnZeigen = ({ neu, lohn }) => { const n = neu.reduce((a, e) => a + e.s, 0); $('lTitel').textContent = n === 1 ? 'Ein neuer Stern!' : `${n} neue Sterne!`; $('lListe').replaceChildren(...neu.map(e => eintrag(e.name, e.text, e.s, true)), ...lohn.map(l => { const z = eintrag(KR.lohnText(l), 'Ist jetzt freigeschaltet.', 0, true); z.className = 'lohn'; if (l.fahrer) { const i = new Image(); i.src = KR.FAHRER[l.fahrer].bild; i.alt = ''; z.firstChild.replaceChildren(i); } return z; })); const w = fort.naechster; $('lWeiter').textContent = w ? `Nächste Belohnung ab ${w.ab} Sternen: ${KR.lohnText(w)}.` : ''; $('lohn').hidden = false; sp.klang.fx('stern'); $('bLohn').focus({ preventScroll: true }); };
  // Feuerwerk über dem Podest
  const rakete = () => { const o = sp.welt.podest, x = o.x + zufall(-36, 30), z = o.z - zufall(16, 40), y = o.y + zufall(15, 27), f = [[1, .5, .1], [.1, .85, .75], [1, .35, .6], [1, .85, .3], [.6, .6, 1]][Math.floor(Math.random() * 5)]; for (let i = 0; i < 46; i++) { const a = i * 2.4, h = 1 - i / 23, r = Math.sqrt(1 - h * h), v = 9 + Math.random() * 2; sp.fx.licht.neu(x, y, z, Math.cos(a) * r * v, h * v + 2, Math.sin(a) * r * v, 1 + Math.random() * .5, .95, ...f, 1, 6, 0, .97); } };
  sp.feierTakt = dt => { if ((sp.rak = (sp.rak || 0) - dt) < 0) { sp.rak = zufall(.45, 1.1); rakete(); } const po = sp.pott; if (po?.visible) { po.position.set(po.traeger.x, po.traeger.y + 3.4 + Math.sin(sp.uhr * 2) * .15, po.traeger.z); po.rotation.y = sp.uhr * 1.6; if (Math.random() < dt * 20) sp.fx.licht.neu(po.position.x + zufall(-1.2, 1.2), po.position.y + zufall(0, 2.6), po.position.z + zufall(-1, 1), 0, .4, 0, .5, .5, 1, .85, .4); } if (Math.random() < dt * 9) { const P = sp.welt.podest; sp.fx.splitter(P.x + zufall(-9, 9), P.y + 10, P.z + zufall(-4, 6), ['#FF7A1A', '#FFD23F', '#FF4F79', '#17B9A6', '#FFF6E4', '#5EC8FF'], 6, 2, 1, .75, 4); } };
  // Allein hält das Menü das Rennen an, gemeinsam fährt das Feld weiter
  const pause = ja => { if (sp.modus !== 'rennen' && sp.modus !== 'start') return; sp.menue = ja; sp.pausiert = ja && !sp.netz; sp.klang.halt(sp.pausiert); $('pTitel').textContent = sp.netz ? 'Menü' : 'Pause'; $('pText').hidden = !sp.netz; $('bNeu').hidden = !!sp.netz; $('bMenue').textContent = !sp.netz ? 'Zum Menü' : sp.netz.peers ? 'Rennen für alle beenden' : 'Rennen verlassen'; zeig(ja ? 'pause' : ''); tasten.clear(); finger.drift = finger.brems = finger.gas = false; finger.lenk = 0; if (ja) $('bWeiter').focus({ preventScroll: true }); };

  /* ---------- Fahrerwahl ---------- */
  // Eigene Lackierung je Fahrer, im Raum gilt die gespeicherte
  const lackZeigen = F => { const box = $('lacke'), l = lackVon(F); box.hidden = $('lackName').hidden = !!sp.gruppe; if (sp.gruppe) return; const d = KR.FAHRER[F]; box.replaceChildren(...KR.LACKE.map((q, i) => { const b = document.createElement('button'), frei = fort.frei('lack', i), lo = fort.lohnFuer('lack', i); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === l); b.setAttribute('aria-label', q.name + (frei ? '' : `, ab ${lo.ab} Sternen`)); b.style.background = `linear-gradient(135deg,${q.kart || d.kart} 58%,${q.kart2 || d.kart2} 58%)`; b.className = frei ? '' : 'zu'; if (!frei) b.textContent = lo.ab; b.addEventListener('click', () => { sp.klang.an(); if (!frei) { sp.klang.fx('knopf'); $('lackName').textContent = `${q.name}: ab ${lo.ab} Sternen`; return; } sp.klang.fx('platz'); fort.waehleLack(F, i); buehne.pop = 1; fahrerZeigen(); }); return b; })); $('lackName').textContent = KR.LACKE[l].name; };
  const kursZeigen = () => {
    const art = sp.wahlArt, nr = sp.gruppe ? sp.gruppe.kurs : art === 'pokal' ? 0 : opt.kurs, q = KR.KURSE[nr], frei = sp.gruppe?.gast || art === 'pokal' || kursFrei(nr), best = fort.d.zeiten[q.id.replace(/-s$/, '')], g = art === 'zeit' ? fort.geist(q.id) : null; hud.kursBild($('kBild'), nr); $('kurs').classList.toggle('zu', !frei); $('kurs').classList.toggle('pokal', art === 'pokal'); for (const b of ['kZur', 'kVor']) $(b).hidden = art === 'pokal' || !!sp.gruppe?.gast;
    $('kName').textContent = art === 'pokal' ? 'Rummelpokal' : q.name; $('kText').textContent = art === 'pokal' ? 'Vier Rennen, je zwei Runden, Punkte zählen' : !frei ? `Ab ${fort.lohnFuer('spiegel').ab} Sternen` : art === 'zeit' ? g ? `Bestzeit ${zeitText(g.zeit)}${KR.medaille(q.id, g.zeit) ? `, ${KR.MEDAILLE[KR.medaille(q.id, g.zeit)]}` : ''}` : `Bronze gibt es ab ${zeitText(KR.MEDAILLEN[q.id.replace(/-s$/, '')][0])}` : q.satz;
    $('stufe').hidden = art === 'zeit'; $('bLos').disabled = !frei; if (!sp.gruppe) $('wTitel').textContent = { rennen: 'Wer fährt?', pokal: 'Pokal: Wer fährt?', zeit: 'Zeitrennen: Wer fährt?' }[art];
  };
  const kursWechsel = d => { if (sp.gruppe) { if (sp.gruppe.gast) return; let n = sp.gruppe.kurs; do n = (n + d + 4) % 4; while (!kursFrei(n)); sp.gruppe.setzeKurs(n); return; } opt.kurs = (opt.kurs + d + 4) % 4; fahrerZeigen(); };
  const fahrerZeigen = () => { const F = wer(), st = sp.gruppe ? sp.gruppe.stufe : opt.stufe, d = KR.FAHRER[F]; $('fName').textContent = d.name; $('fSatz').textContent = d.satz; $('fWerte').innerHTML = ['Tempo', 'Antritt', 'Lenkung', 'Gewicht', 'Drift'].map((n, i) => `<dt>${n}</dt><dd aria-label="${d.w[i]} von 5">${[1, 2, 3, 4, 5].map(q => `<i class="${q <= d.w[i] ? 'an' : ''}"></i>`).join('')}</dd>`).join(''); for (const b of $('fahrer').children) { const f = +b.dataset.f, o = sp.gruppe?.besitzer(f); b.setAttribute('aria-checked', f === F); const zu = !fort.frei('fahrer', f) && f !== F; b.disabled = !!o && f !== F; b.classList.toggle('zu', zu && !b.disabled); b.lastChild.textContent = o && f !== F ? o : zu ? `Ab ${fort.lohnFuer('fahrer', f).ab} Sternen` : KR.FAHRER[f].name; } for (const b of $('stufe').children) { b.setAttribute('aria-checked', +b.dataset.st === st); b.disabled = !!sp.gruppe?.gast; } if (buehne.f !== F) buehne.pop = 1; buehne.f = F; lackZeigen(F); kursZeigen(); { const l = lackVon(F); if (buehne.l[F] !== l) { buehne.l[F] = l; const { kart = d.kart, kart2 = d.kart2, akz = d.akz } = KR.LACKE[l], n = KR.baueKart({ ...d, kart, kart2, akz }); buehne.dreh.remove(buehne.m[F].g); buehne.dreh.add(n.g); buehne.m[F] = n; } } buehne.ziel.set(d.grund); buehne.m.forEach((m, i) => m.g.visible = i === F); sp.gruppe?.zeige(); merke(); };

  /* ---------- Eine Zeitscheibe ---------- */
  const eing = { gas: false, brems: false, lenk: 0, drift: false };
  const spielerEingabe = () => { if (sp.menue) return Object.assign(eing, { gas: false, brems: false, lenk: 0, drift: false }); const l = (tasten.has('r') ? 1 : 0) - (tasten.has('l') ? 1 : 0); eing.lenk = (l || finger.lenk || pe.lenk) * (sp.spiegelt ? -1 : 1); eing.brems = tasten.has('brems') || finger.brems || pe.brems; eing.gas = (tasten.has('gas') || finger.gas || pe.gas || (touch && opt.autogas)) && !eing.brems; eing.drift = tasten.has('drift') || finger.drift || pe.drift; return eing; };
  const takt = dt => sp.takt(dt);
  // Gamepad: im Rennen fahren, in den Menüs Hauptknopf (A), zurück (B) und Auswahl (Steuerkreuz)
  let pad = null; const pe = { gas: false, brems: false, drift: false, lenk: 0 }, pv = {};
  const gamepad = () => {
    pad = null; for (const p of navigator.getGamepads?.() || []) if (p?.connected && p.mapping === 'standard') { pad = p; break; } if (!pad) { if (pe.war) Object.assign(pe, { gas: false, brems: false, drift: false, lenk: 0, war: false }); return; }
    const b = i => pad.buttons[i]?.pressed || pad.buttons[i]?.value > .4, x = pad.axes[0] || 0, neu = (n, an) => { const r = an && !pv[n]; pv[n] = an; return r; }; Object.assign(pe, { war: true, gas: b(0) || b(7), brems: b(1) || b(6), drift: b(4) || b(5), lenk: b(14) ? -1 : b(15) ? 1 : Math.abs(x) < .14 ? 0 : Math.sign(x) * ((Math.abs(x) - .14) / .86) ** 1.2 });
    const a = neu('a', b(0)), z = neu('b', b(1)), ex = neu('x', b(2) || b(3)), st = neu('st', b(9)), li = neu('l', b(14) || x < -.6), re = neu('r', b(15) || x > .6); if (st) pause(!sp.menue);
    if ((sp.modus === 'rennen' || sp.modus === 'start') && !sp.menue) { if (ex && sp.modus === 'rennen' && !sp.ich.fertig) sp.extras.druecke(); return; }
    if (a) { for (const id of ['lohn', 'pause', 'ergebnis', 'wahl', 'titel']) if (!$(id).hidden) { const k = $(id).querySelector('button.haupt:not([hidden]):not(:disabled)'); k?.click(); break; } } if (z) zurueckTaste(); if ((li || re) && !$('wahl').hidden) andererFahrer(re ? 1 : -1);
  };
  const zurueckTaste = () => { for (const [id, k] of [['lohn', 'bLohn'], ['pause', 'bWeiter'], ['hilfe', 'bHilfeZu'], ['erfolge', 'bErfolgeZu'], ['freunde', 'bFreundeZu']]) if (!$(id).hidden) { $(k).click(); return true; } if (!$('wahl').hidden && !sp.gruppe) { $('bZurueck').click(); return true; } return false; };
  const andererFahrer = d => { let f = wer(); do f = (f + d + FAHRER) % FAHRER; while ((sp.gruppe?.besitzer(f) || !fort.frei('fahrer', f)) && f !== wer()); nimm(f); };
  const nimm = f => { if (!fort.frei('fahrer', f)) { sp.klang.fx('knopf'); if (!sp.gruppe) { $('fSatz').textContent = $('lackName').textContent = `${KR.FAHRER[f].name}: ab ${fort.lohnFuer('fahrer', f).ab} Sternen`; } return; } sp.klang.fx('hupe'); if (sp.gruppe) sp.gruppe.fahrer(f); else { opt.fahrer = f; fahrerZeigen(); } };

  /* ---------- Kamera ---------- */
  const kP = new T.Vector3(), kZ = new T.Vector3(); let kw = 0, ky = 0, fov = 68, abst = 7;
  const kamera = dt => {
    const c = sp.kam; let zf = sp.hoch ? 82 : 66;
    if (sp.modus === 'titel') { // Kamerafahrt mit dem Feld
      sp.ansicht += dt; const szn = Math.floor(sp.ansicht / 9), k = sp.karts.find(q => q.platz === 1 + szn % 4) || sp.karts[0], a = k.w + [2.6, -2.5, .55, -2.2][szn % 4] + sp.ansicht % 9 * .05, d = [8, 10, 7.5, 12][szn % 4], h = [2.6, 5, 2.4, 6.5][szn % 4]; const x = k.x + Math.sin(a) * d, z = k.z + Math.cos(a) * d, y = Math.max(k.y + h, KR.gelaende(x, z) + 1.4); if (szn !== sp.szn) { sp.szn = szn; kP.set(x, y, z); } kP.lerp(kZ.set(x, y, z), Math.min(1, dt * 7)); c.position.copy(kP); const q = sp.hoch ? 0 : 2.6; c.lookAt(k.x + Math.cos(a) * -q * -1, k.y + (sp.hoch ? 2.6 : 1.3), k.z - Math.sin(a) * q); c.fov = sp.hoch ? 74 : 56; c.updateProjectionMatrix(); return; }
    if (sp.modus === 'sieg') { const P = sp.welt.podest, a = Math.sin(sp.siegT * .3) * .35 + .06, d = sp.hoch ? 24 : 16.5, sx = sp.hoch ? 0 : c.aspect > 1.8 ? 7 : 5.2; c.position.set(P.x + Math.sin(a) * d + sx * .6, P.y + 5.6, P.z + Math.cos(a) * d); c.lookAt(P.x + sx, P.y + (sp.hoch ? -2.5 : 2.4), P.z); c.fov = sp.hoch ? 62 : 52; c.updateProjectionMatrix(); return; }
    const k = sp.ich; let ab = 6.7 * (1 + (k.gr - 1) * .75), ho = 3.05 * (1 + (k.gr - 1) * .85), wz = k.w + k.quer * .5 + (k.v < -1 ? 0 : 0);
    if (k.fertig) { wz = k.w + Math.PI + Math.sin(sp.uhr * .5) * .6; ab = 8.5; }
    if (sp.modus === 'start') { const t = weich(3.4, 5.4, sp.z); wz += t * 2.7; ab += t * 9; ho += t * 5; }
    if (sp.kamHart) { kw = wz; ky = k.y; abst = ab; } kw += winkel(wz - kw) * Math.min(1, dt * (sp.modus === 'start' ? 20 : k.fertig ? 2.2 : 6.2)); ky += (k.y - ky) * Math.min(1, dt * (k.amBoden ? 13 : 7)); abst += (ab + (k.boost > 0 ? 1.1 : 0) - abst) * Math.min(1, dt * 4); sp.kamHart = false;
    const st = klemme(k.nz || 0, -.4, .4), x = k.x - Math.sin(kw) * abst, z = k.z - Math.cos(kw) * abst, y = Math.max(ky + ho - st * 3.6, KR.gelaende(x, z) + 1); c.position.set(x, y, z); kZ.set(k.x + Math.sin(kw) * 5, ky + 1.35 + st * 4.5, k.z + Math.cos(kw) * 5);
    if (sp.wackel > 0) { const w = sp.wackel; c.position.x += zufall(-w, w) * .6; c.position.y += zufall(-w, w) * .6; sp.wackel = Math.max(0, w - dt * 1.4); } c.lookAt(kZ); if (k.drift) c.rotateZ(k.drift * -.02);
    zf += klemme(k.v / 34, 0, 1) * 6 + (k.boost > 0 ? 11 : k.sogT > 0 ? 6 : 0); fov += (zf - fov) * Math.min(1, dt * 5); c.fov = fov; c.updateProjectionMatrix();
  };

  /* ---------- Bildschleife ---------- */
  let letzt = 0, last = 0, bn = 0, ms = 0, ruhe = 0;
  const bild = t => {
    requestAnimationFrame(bild); const roh = (t - letzt) / 1000; letzt = t; const dt = klemme(roh, .001, sp.netz ? .25 : .05); // gemeinsam zählt die echte Zeit, auch wenn ein Gerät ruckelt
    // Auflösung an die Leistung anpassen
    if (roh < .2 && !sp.pausiert) { ms += roh; if (++bn >= 50) { const m = ms / bn; bn = ms = 0; if (ruhe-- <= 0) { if (m > .0205 && pr > .75) { pr = Math.max(.75, pr * .86); maxPR = pr; ruhe = 1; groesse(); } } } }
    gamepad(); if (sp.modus === 'wahl') {
      buehne.w += dt * .55; buehne.dreh.rotation.y = buehne.w; const a = innerWidth / innerHeight, m = buehne.m[wer()], tt = t / 1000; buehne.pop = Math.max(0, (buehne.pop || 0) - dt * 3); m.kipp.position.y = Math.sin(buehne.pop * Math.PI) * .7 + Math.sin(tt * 22) * .01; m.fig.rotation.z = Math.sin(tt * 3) * .05; m.zu.position.y = m === buehne.m[1] ? 0 : Math.max(0, Math.sin(tt * 2.2)) ** 6 * .28; const d = a < 1 ? 13 : 9.6, sx = a < 1 ? 0 : 1.35 * Math.min(1.3, a / 1.4); buehne.k.position.set(sx, 3, d); buehne.k.lookAt(sx, a < 1 ? -.9 : .42, 0); buehne.hell.lerp(buehne.ziel, Math.min(1, dt * 7)); rend.setClearColor(buehne.hell, 1); rend.clear(); rend.render(buehne.s, buehne.k); return;
    }
    if (!sp.pausiert) { const n = Math.max(1, Math.round(dt / (1 / 60) - .1)); sp.netz?.vor(dt); for (let i = 0; i < n; i++) takt(dt / n); sp.netz?.nach(dt); sp.gruppe?.takt(); sp.dinge(dt); sp.fx.lauf(dt); for (const k of sp.karts) sp.zeige(k, dt); sp.zr?.zeige(dt); }
    if (sp.modus === 'start') { const g = !sp.menue && (tasten.has('gas') || finger.gas || pe.gas); $('nadel').style.transform = `rotate(${-90 + sp.dreh * 180 + (g ? Math.sin(t * .06) * 1.5 : 0)}deg)`; }
    const k = sp.ich; if (sp.modus === 'rennen' || sp.modus === 'start') { hud.lauf(); const zv = sp.modus === 'start'; sp.klang.motor(zv ? sp.dreh * .8 : klemme(k.v / 42, 0, 1), eing.gas, k.drift && k.amBoden, k.boost > 0, k.offR && k.amBoden, !sp.pausiert && !k.fertig && k.resc <= 0, k.b?.r?.art === 'eis' && k.amBoden); gegnerKlang(k); } else { sp.klang.motor(0, 0, 0, 0, 0, false); sp.klang.gegner(0, 0, 0); }
    if (!sp.pausiert) kamera(dt); if (sp.netz) { sp.kam.updateMatrixWorld(); hud.namen(!k?.fertig); } sp.welt.himmel.position.copy(sp.kam.position); sp.welt.meer.position.x = sp.kam.position.x; sp.welt.meer.position.z = sp.kam.position.z; rend.setClearColor(sp.szene.fog.color, 1); rend.clear(); rend.render(sp.szene, sp.kam);
  };

  // Motor des nächsten Gegners: Lautstärke nach Abstand, Seite nach Richtung
  const gegnerKlang = ich => { let n = null, d = 26; if (!sp.pausiert && sp.modus === 'rennen') for (const k of sp.karts) if (k !== ich) { const q = Math.hypot(k.x - ich.x, k.z - ich.z); if (q < d) { d = q; n = k; } } if (!n) { sp.klang.gegner(0, 0, 0); return; } const dx = n.x - ich.x, dz = n.z - ich.z, s = -(dx * Math.cos(ich.w) - dz * Math.sin(ich.w)) / Math.max(4, d); sp.klang.gegner(klemme(n.v / 42, 0, 1.2), 1 - d / 26, klemme(s * (sp.spiegelt ? -1 : 1), -1, 1) * .8); };

  /* ---------- Bedienung verdrahten ---------- */
  const klick = (id, f) => $(id).addEventListener('click', () => { sp.klang.an(); sp.klang.fx('knopf'); f(); });
  const verdrahte = () => {
    klick('bStart', () => wahl('rennen')); klick('bPokal', () => wahl('pokal')); klick('bZeit', () => wahl('zeit')); klick('bErfolge', erfolge); klick('bErfolgeZu', () => { titelText(); zeig('titel'); }); klick('bLohn', () => { $('lohn').hidden = true; }); klick('kZur', () => kursWechsel(-1)); klick('kVor', () => kursWechsel(1)); let zurueck = 'titel'; klick('bHilfe', () => zeig('hilfe')); klick('bHilfeZu', () => zeig(zurueck)); klick('bZurueck', () => sp.gruppe ? sp.gruppe.verlassen() : titel()); klick('bLos', () => sp.gruppe ? sp.gruppe.los() : los()); klick('bWeiter', () => pause(false)); klick('bPause', () => pause(true)); klick('bNeu', start); klick('bMenue', () => sp.netz ? sp.gruppe.aussteigen() : titel()); klick('bNochmal', () => sp.gruppe ? sp.gruppe.los() : weiter()); klick('bWechsel', () => { if (sp.gruppe || sp.wahlArt !== 'pokal') wahl(); else titel(); });
    for (const b of document.querySelectorAll('[data-opt]')) b.addEventListener('click', () => { opt[b.dataset.opt] = !opt[b.dataset.opt]; sp.klang.an(); optionen(); sp.klang.fx('knopf'); });
    $('fahrer').innerHTML = KR.FAHRER.slice(0, FAHRER).map((d, i) => `<button role="radio" data-f="${i}"><img src="${d.bild}" alt="" style="background:${d.grund}">${d.name}</button>`).join(''); for (const b of $('fahrer').children) b.addEventListener('click', () => { sp.klang.an(); nimm(+b.dataset.f); }); for (const b of $('stufe').children) b.addEventListener('click', () => { sp.klang.an(); sp.klang.fx('knopf'); if (sp.gruppe) sp.gruppe.setzeStufe(+b.dataset.st); else { opt.stufe = +b.dataset.st; fahrerZeigen(); } });
    $('extraListe').innerHTML = KR.EXTRAS.map(e => `<li style="--b:${e.farbe}">${e.bild}<span><b>${e.name}</b>${e.text}</span></li>`).join('');
    addEventListener('keydown', e => {
      sp.klang.an(); if (e.target.matches?.('input')) return; // Tippen löst keine Steuerung aus
      const a = tasteFuer[e.code]; if (touch && a) { touch = false; if (sp.modus === 'rennen' || sp.modus === 'start') $('touch').hidden = true; }
      if (sp.modus === 'wahl' && !$('wahl').hidden && (a === 'l' || a === 'r')) { andererFahrer(a === 'r' ? 1 : -1); e.preventDefault(); return; }
      if (e.code === 'Escape' && sp.modus !== 'rennen' && sp.modus !== 'start' && zurueckTaste()) { e.preventDefault(); return; }
      if (!a || e.repeat && sp.modus !== 'rennen') return; if (a === 'pause') { pause(!sp.menue); e.preventDefault(); return; }
      if (sp.modus !== 'rennen' && sp.modus !== 'start' || sp.menue) return; e.preventDefault(); tasten.add(a); if (a === 'extra' && !e.repeat && sp.modus === 'rennen' && !sp.ich.fertig) sp.extras.druecke();
    });
    addEventListener('keyup', e => tasten.delete(tasteFuer[e.code])); addEventListener('blur', () => tasten.clear());
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (sp.netz) sp.klang.halt(true); else if (sp.modus === 'rennen' && !sp.ich.fertig || sp.modus === 'start') pause(true); else sp.klang.halt(true); } else if (!sp.pausiert) { sp.klang.halt(false); sp.klang.an(); } });
    addEventListener('pointerdown', e => { sp.klang.an(); if (e.pointerType === 'touch' && !touch) { touch = true; if (sp.modus === 'rennen' || sp.modus === 'start') $('touch').hidden = false; } }, true); addEventListener('pointerup', () => sp.klang.an(), true); addEventListener('touchend', () => sp.klang.an(), true);
    for (const n of ['gesturestart', 'contextmenu', 'dblclick']) addEventListener(n, e => { if (!e.target.matches?.('input')) e.preventDefault(); }); document.addEventListener('touchmove', e => { if (!e.target.closest?.('.papier')) e.preventDefault(); }, { passive: false });
    // Lenkfläche: Finger irgendwo links aufsetzen und wischen
    const l = $('lenk'), kn = $('knauf'); let id = null, x0 = 0; const lenke = e => { const w = $('lenkBahn').clientWidth * .3; let d = e.clientX - x0; if (Math.abs(d) > w) { x0 += d - Math.sign(d) * w; d = Math.sign(d) * w; } const q = d / w; finger.lenk = Math.abs(q) < .08 ? 0 : Math.sign(q) * Math.abs(q) ** 1.25; kn.style.transform = `translateX(${d}px)`; }, aus = e => { if (e.pointerId !== id) return; id = null; finger.lenk = 0; kn.style.transform = ''; };
    l.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; try { l.setPointerCapture(id); } catch { /* egal */ } const r = $('lenkBahn').getBoundingClientRect(), m = r.left + r.width / 2; x0 = e.clientX > r.left && e.clientX < r.right && e.clientY > r.top ? m : e.clientX; lenke(e); }); l.addEventListener('pointermove', e => e.pointerId === id && lenke(e)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) l.addEventListener(n, aus);
    const halte = (i, name) => { const b = $(i); b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* egal */ } b.classList.add('an'); if (name === 'extra') { if (sp.modus === 'rennen' && !sp.ich.fertig && !sp.menue) sp.extras.druecke(); } else finger[name] = true; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, () => { b.classList.remove('an'); if (name !== 'extra') finger[name] = false; }); }; halte('tDrift', 'drift'); halte('tBrems', 'brems'); halte('tGas', 'gas'); halte('tExtra', 'extra');
  };
  const zonen = () => { const b = (a, e, f) => { const p = q => { const w = Math.PI * (1 - q); return `${110 + 90 * Math.cos(w)} ${112 - 90 * Math.sin(w)}`; }; return `<path d="M${p(a)}A90 90 0 0 1 ${p(e)}" stroke="${f}"/>`; }; $('zonen').innerHTML = b(0, .6, '#FFD23F') + b(.6, .84, '#7BE04A') + b(.84, .94, '#FFD23F') + b(.94, 1, '#E5262B'); $('strahlen').innerHTML = Array.from({ length: 18 }, (_, i) => { const a = i * Math.PI / 9, e = a + Math.PI / 18; return `<path d="M380 128L${380 + Math.cos(a) * 390} ${128 + Math.sin(a) * 150}L${380 + Math.cos(e) * 390} ${128 + Math.sin(e) * 150}z" fill="${i % 2 ? '#FFD23F' : '#FF4F79'}"/>`; }).join(''); };

  zonen(); setTimeout(() => { // erst den Titel zeigen, dann bauen
    try {
      KR.passbilder(rend); sp.ladeKurs(0); sp.fx = new KR.Effekte(sp.szene); sp.wahlArt = 'rennen'; sp.extras = new KR.Extras(sp);
      sp.pool = KR.FAHRER.map((d, i) => { const k = new KR.Kart(d, i); sp.szene.add(k.m.g); k.sch = sp.fx.schatten(); sp.extras.zubehoer(k); return k; });
      buehne.l = Array(FAHRER).fill(0); buehne.m = KR.FAHRER.slice(0, FAHRER).map(d => { const m = KR.baueKart(d); m.g.visible = false; buehne.dreh.add(m.g); return m; }); buehne.hell.set(KR.FAHRER[opt.fahrer].grund);
      hud.radBau(); verdrahte(); optionen(); groesse(); titel(); rend.compile(sp.szene, sp.kam); body.classList.remove('laden'); sp.bereit = true; dispatchEvent(new Event('kartrausch-bereit')); document.fonts?.load('92px "Lilita One"').then(() => sp.welten[0].bannerNeu()).catch(() => { }); requestAnimationFrame(t => { letzt = t; bild(t); });
    } catch (e) { console.error(e); $('lade').textContent = 'Das Spiel konnte nicht starten. Dein Browser braucht dafür WebGL. Lade die Seite neu oder probiere einen anderen Browser.'; }
  }, 60);
  sp._ = { start, los, mitKurs, kursZeigen, erfolge, beginne, wahl, titel, pause, takt, tasten, finger, zeig, klick, fahrerZeigen, rend };
}
