'use strict';
/* Klang: alles wird live erzeugt – Motor, Geräusche und selbst komponierte Musik */
{
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, ton = s => { const m = /^([A-G])(#?)(\d)$/.exec(s); return m ? 12 * (+m[3] + 1) + N[m[1]] + (m[2] ? 1 : 0) : 0; }, hz = m => 440 * 2 ** ((m - 69) / 12);
  const lies = t => { const r = []; let p = 0; for (const w of t.trim().split(/\s+/)) { const [n, l] = w.split(':'); if (n !== '-') r.push([p, ton(n), +l]); p += +l; } return r; };
  // „Rummelrunde“ (G-Dur) – Länge in Sechzehnteln
  const A = `D5:2 B4:1 D5:1 G5:3 -:1 F#5:2 E5:2 D5:2 B4:2  E5:3 G5:3 E5:2 B4:4 -:2 B4:2  C5:2 E5:2 G5:2 A5:3 G5:3 E5:2 C5:2  D5:3 E5:3 F#5:2 A5:6 -:2
             D5:2 B4:1 D5:1 G5:3 -:1 F#5:2 E5:2 D5:2 B4:2  E5:3 G5:3 B5:2 A5:2 G5:2 E5:4  C5:2 B4:2 A4:2 C5:2 D5:2 E5:2 F#5:4  G5:4 D5:2 B4:2 G4:6 -:2`;
  const B = `G5:6 E5:2 C5:4 E5:4  D5:6 B4:2 G4:4 B4:4  G5:3 A5:3 G5:2 E5:4 G5:4  B5:8 -:4 D5:4  C6:3 B5:3 A5:2 E5:4 A5:4  B5:3 A5:3 G5:2 E5:4 G5:4  E5:2 G5:2 C6:2 B5:2 A5:2 G5:2 E5:4  F#5:3 G5:3 A5:2 D5:4 D5:2 E5:1 F#5:1`;
  // „Mondeis“ (a-Moll) für den Sahnegipfel, mit Glockenklang
  const C = `E5:3 A5:3 C6:2 B5:2 A5:2 E5:4  F5:3 A5:3 C6:2 A5:6 -:2  G5:3 E5:3 G5:2 C6:4 B5:2 A5:2  B5:3 G5:3 D5:2 G5:6 -:2
             E5:2 A5:2 B5:2 C6:2 D6:2 C6:2 B5:2 A5:2  C6:3 A5:3 F5:2 A5:4 C6:4  D6:3 C6:3 A5:2 B5:3 G#5:3 E5:2  A5:6 E5:2 A5:6 -:2`;
  const E = `A5:4 C6:4 F6:6 E6:2  D6:4 B5:4 G5:8  E6:3 D6:3 C6:2 G5:4 C6:4  E6:6 C6:2 A5:8  F6:2 E6:2 C6:2 A5:2 C6:4 F5:4  G5:2 A5:2 B5:2 D6:2 G6:6 -:2  F6:3 E6:3 D6:2 A5:4 D6:4  E6:3 D6:3 B5:2 G#5:4 E5:2 G#5:2`;
  const akk = { F: [41, [65, 69, 72]], Dm: [38, [65, 69, 74]], E: [40, [64, 68, 71]], G: [43, [67, 71, 74]], Em: [40, [67, 71, 76]], C: [48, [67, 72, 76]], D: [38, [66, 69, 74]], Am: [45, [69, 72, 76]] };
  const hA = ['G', 'Em', 'C', 'D', 'G', 'Em', ['Am', 'D'], 'G'], hB = ['C', 'G', 'C', 'G', 'Am', 'Em', 'C', 'D'];
  const hC = ['Am', 'F', 'C', 'G', 'Am', 'F', ['Dm', 'E'], 'Am'], hE = ['F', 'G', 'C', 'Am', 'F', 'G', 'Dm', 'E'], folge = (a, ha, b, hb) => [{ m: a, h: ha }, { m: a, h: ha }, { m: b, h: hb }, { m: a, h: ha }];
  const LIEDER = { rummel: folge(lies(A), hA, lies(B), hB), sahne: folge(lies(C), hC, lies(E), hE) };

  KR.Klang = class {
    constructor(o) { this.o = o; this.stueck = 'rummel'; }
    an() { // muss aus einer Berührung heraus starten (iPad)
      if (!this.c) {
        const X = window.AudioContext || window.webkitAudioContext; if (!X) return; const c = this.c = new X(), k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 5; k.connect(c.destination);
        this.mix = c.createGain(); this.mix.connect(k); this.mus = c.createGain(); this.mus.connect(this.mix); this.ger = c.createGain(); this.ger.connect(this.mix);
        const b = this.rb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        // Motor
        const g = this.mg = c.createGain(), f = this.mf = c.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 500; f.connect(g); g.connect(this.ger); this.mo = [['sawtooth', 1, .5], ['square', .5, .5], ['triangle', 2.01, .25]].map(([t, m, v]) => { const q = c.createOscillator(), w = c.createGain(); q.type = t; w.gain.value = v; q.connect(w); w.connect(f); q.start(); q.m = m; return q; });
        // Reifen und Fahrtwind
        const schl = (typ, fr, q) => { const s = c.createBufferSource(), ff = c.createBiquadFilter(), gg = c.createGain(); s.buffer = b; s.loop = true; ff.type = typ; ff.frequency.value = fr; ff.Q.value = q; gg.gain.value = 0; s.connect(ff); ff.connect(gg); gg.connect(this.ger); s.start(); return gg; };
        this.reif = schl('bandpass', 1500, 5); this.wind = schl('highpass', 2600, .5); this.matsch = schl('lowpass', 300, 1); this.eis = schl('bandpass', 5200, 3);
        // Motor des nächsten Gegners, von links oder rechts
        { const o = this.go = c.createOscillator(), ff = c.createBiquadFilter(), gg = this.gg = c.createGain(), pn = this.gp = c.createStereoPanner?.(); o.type = 'sawtooth'; ff.type = 'lowpass'; ff.frequency.value = 620; gg.gain.value = 0; o.connect(ff); ff.connect(gg); if (pn) { gg.connect(pn); pn.connect(this.ger); } else gg.connect(this.ger); o.start(); } this.regel(); this.uhr = setInterval(() => this.takt(), 60);
      }
      if (this.c.state !== 'running') this.c.resume().catch(() => { });
    }
    regel() { if (!this.c) return; const t = this.c.currentTime; this.mus.gain.setTargetAtTime(this.o.musik ? .62 : 0, t, .05); this.ger.gain.setTargetAtTime(this.o.ton ? .75 : 0, t, .05); }
    halt(ja) { if (this.c) this.mix.gain.setTargetAtTime(ja ? 0 : 1, this.c.currentTime, .04); this.pause = ja; if (!ja && this.c) this.nt = Math.max(this.nt || 0, this.c.currentTime + .08); }
    gegner(v, nah, seite) { if (!this.c) return; const t = this.c.currentTime; this.go.frequency.setTargetAtTime(38 + v * 98, t, .08); this.gg.gain.setTargetAtTime(nah * nah * .11, t, .09); this.gp?.pan.setTargetAtTime(seite, t, .08); }
    motor(v, last, reif, boost, off, an, eis) { if (!this.c) return; const t = this.c.currentTime, f = 42 + v * 105 + (boost ? 26 : 0) + (last ? 6 : 0); for (const q of this.mo) q.frequency.setTargetAtTime(f * q.m, t, .05); this.mf.frequency.setTargetAtTime(320 + v * 1100 + (boost ? 900 : 0), t, .06); this.mg.gain.setTargetAtTime(an ? .085 + v * .04 : 0, t, .08); this.reif.gain.setTargetAtTime(an && reif ? .11 : 0, t, .05); this.wind.gain.setTargetAtTime(an ? v * v * .035 + (boost ? .05 : 0) : 0, t, .1); this.matsch.gain.setTargetAtTime(an && off ? .4 * v : 0, t, .05); this.eis.gain.setTargetAtTime(an && eis ? .07 * v : 0, t, .08); }
    pieps(f, d = .1, typ = 'square', v = .15, f2 = 0, start = 0, ziel) { if (!this.c) return; const c = this.c, t = c.currentTime + start, o = c.createOscillator(), g = c.createGain(); o.type = typ; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(ziel || this.ger); o.start(t); o.stop(t + d + .02); }
    zisch(d = .3, fr = 1200, v = .3, f2 = 0, typ = 'bandpass', start = 0, ziel) { if (!this.c) return; const c = this.c, t = c.currentTime + start, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.rb; f.type = typ; f.frequency.setValueAtTime(fr, t); if (f2) f.frequency.exponentialRampToValueAtTime(f2, t + d); f.Q.value = .9; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(f); f.connect(g); g.connect(ziel || this.ger); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
    fx(n, v = 1) {
      if (!this.c || !this.o.ton || v < .04) return; const p = (...a) => { a[3] = (a[3] ?? .15) * v; this.pieps(...a); }, z = (...a) => { a[2] = (a[2] ?? .3) * v; this.zisch(...a); };
      ({
        muenze() { p(1175, .07, 'square', .07); p(1568, .22, 'square', .07, 0, .06); }, wuerfel() { z(.25, 5200, .3, 2400); [1760, 2217, 2637, 3520].forEach((f, i) => p(f, .16, 'triangle', .14, 0, i * .035)); }, tick() { p(1900, .03, 'square', .06); }, gewinn() { [784, 988, 1175, 1568].forEach((f, i) => p(f, .16, 'square', .08, 0, i * .07)); },
        boost() { z(.7, 500, .5, 3600); p(150, .5, 'sawtooth', .13, 620); }, stufe1() { p(660, .1, 'triangle', .2, 880); }, stufe2() { p(880, .1, 'triangle', .2, 1175); }, stufe3() { p(1175, .16, 'triangle', .22, 1760); }, huepf() { p(240, .12, 'sine', .22, 420); }, land() { z(.12, 260, .5, 0, 'lowpass'); }, wand() { z(.14, 700, .45, 200); p(110, .12, 'square', .12, 60); }, rempel() { p(180, .1, 'triangle', .3, 90); z(.08, 1500, .2); },
        treffer() { p(700, .7, 'sawtooth', .14, 90); z(.35, 900, .4, 200); [0, .12, .24].forEach(t => p(520, .1, 'square', .07, 340, t)); }, klebe() { for (let i = 0; i < 5; i++) p(160 + i * 30, .12, 'sine', .3, 80, i * .07); }, drohne() { p(420, .4, 'square', .09, 980); z(.4, 3000, .12); }, warn() { p(1320, .07, 'square', .07); }, blase() { p(320, .4, 'sine', .25, 1100); p(480, .4, 'sine', .12, 1650, .05); }, platz() { p(900, .12, 'sine', .3, 200); z(.15, 3500, .25); }, riese() { [110, 147, 196, 262, 330].forEach((f, i) => p(f, .2, 'sawtooth', .11, f * 1.2, i * .08)); }, klein() { [330, 262, 196, 147].forEach((f, i) => p(f, .14, 'sawtooth', .08, f * .8, i * .06)); }, platt() { p(300, .35, 'sine', .35, 60); z(.2, 400, .5); },
        tinte() { p(260, .5, 'sine', .25, 70); for (let i = 0; i < 6; i++) p(700 - i * 60, .07, 'sine', .14, 300, .1 + i * .06); }, magnet() { for (let i = 0; i < 5; i++) p(150, .14, 'sawtooth', .1, 300, i * .1); }, blitz() { z(.5, 6000, .5, 700); p(1800, .35, 'sawtooth', .13, 120); p(330, .3, 'square', .1, 0, .3); }, platsch() { z(.7, 1800, .6, 300, 'lowpass'); p(500, .3, 'sine', .25, 90); }, zaehl() { p(523, .22, 'square', .16); }, los() { p(1047, .6, 'square', .17); p(1319, .6, 'square', .1); }, knopf() { p(620, .06, 'triangle', .22, 830); }, runde() { [784, 1047, 1319].forEach((f, i) => p(f, .15, 'square', .09, 0, i * .09)); }, letzte() { [784, 784, 784, 1047, 988, 1175].forEach((f, i) => p(f, .13, 'square', .11, 0, i * .11)); }, ziel() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { p(f, .24, 'square', .1, 0, i * .12); p(f / 2, .24, 'triangle', .18, 0, i * .12); }); z(1.4, 2200, .25, 900, 'bandpass', .6); }, hupe() { p(392, .14, 'square', .09); p(494, .14, 'square', .09); }, stern() { [1047, 1319, 1568, 2093].forEach((f, i) => p(f, .3, 'triangle', .2, 0, i * .09)); }, pokal() { [523, 523, 523, 698, 880, 784, 880, 1047].forEach((f, i) => { const t = [0, .12, .24, .36, .6, .78, .9, 1.08][i]; p(f, i === 7 ? .9 : .22, 'square', .1, 0, t); p(f * .75, i === 7 ? .9 : .22, 'sawtooth', .06, 0, t); }); }, jubel() { for (let i = 0; i < 7; i++) z(.5, 800 + Math.random() * 900, .13, 1500 + Math.random() * 800, 'bandpass', i * .13); }, abgewuergt() { for (let i = 0; i < 5; i++) p(120 - i * 12, .08, 'sawtooth', .2, 60, i * .1); }
      })[n]?.();
    }
    lied(art) { this.art = art; if (this.c) this.nt = this.c.currentTime + .12; this.schritt = 0; } // 'menue' | 'rennen' | 'finale' | 'sieg' | ''
    takt() {
      if (!this.art || this.pause || !this.c || this.c.state !== 'running') return; const jetzt = this.c.currentTime, bpm = { menue: 104, rennen: 146, finale: 166, sieg: 126 }[this.art] - (this.stueck === 'sahne' && this.art !== 'menue' && this.art !== 'sieg' ? 8 : 0), s16 = 60 / bpm / 4; if (!this.nt || this.nt < jetzt - .3) this.nt = jetzt + .05;
      while (this.nt < jetzt + .22) { this.spiel(this.schritt, this.nt - jetzt, s16); this.schritt = (this.schritt + 1) % (4 * 8 * 16); this.nt += s16; }
    }
    spiel(st, w, l) {
      w = Math.max(0, w); const glocke = this.stueck === 'sahne' && this.art !== 'menue' && this.art !== 'sieg', teil = LIEDER[glocke ? 'sahne' : 'rummel'][(st / 128) | 0], p = st % 128, takt = (p / 16) | 0, q = p % 16, up = this.art === 'finale' ? 2 : 0, ruhig = this.art === 'menue', M = this.mus; let h = teil.h[takt]; if (Array.isArray(h)) h = h[q < 8 ? 0 : 1]; const [ba, ak] = akk[h];
      for (const [pos, n, len] of teil.m) if (pos === p) { const f = hz(n + up); if (glocke) { this.pieps(f, len * l + .28, 'triangle', .3, 0, w, M); this.pieps(f * 2, len * l * .7 + .1, 'sine', .11, 0, w, M); this.pieps(f * 3.01, .09, 'sine', .07, 0, w, M); if (st >= 256) this.pieps(f / 2, len * l * .9, 'square', .035, 0, w, M); } else this.pieps(f, len * l * .95 + .05, ruhig ? 'triangle' : 'square', ruhig ? .3 : .13, 0, w, M); if (!glocke) this.pieps(f * 1.004, len * l * .95 + .05, 'triangle', .16, 0, w, M); if (st >= 256 && !ruhig && !glocke) this.pieps(f / 2, len * l * .9, 'sawtooth', .05, 0, w, M); }
      const b = { 0: 0, 3: 0, 6: 12, 8: 7, 11: 7, 14: 12 }[q]; if (b !== undefined && (!ruhig || q % 8 === 0)) this.pieps(hz(ba + b + up), l * 2.4, 'triangle', .42, 0, w, M);
      if (q % 4 === 2) for (const n of ak) this.pieps(hz(n + up - 12 * (ruhig ? 0 : 0)), l * 1.3, 'sawtooth', ruhig ? .025 : .04, 0, w, M);
      if (!ruhig) { if (q === 0 || q === 8 || q === 10 && takt % 2) this.pieps(150, .14, 'sine', .6, 45, w, M); if (q === 4 || q === 12) { this.zisch(.13, 1900, .4, 900, 'bandpass', w, M); this.pieps(210, .07, 'triangle', .22, 130, w, M); } if (q % 2 === 0) this.zisch(q % 4 === 2 ? .07 : .03, 7500, .13, 0, 'highpass', w, M); if (takt === 7 && q > 11) this.zisch(.07, 1500 + q * 90, .3, 0, 'bandpass', w, M); }
      else if (q % 4 === 0) this.zisch(.04, 6500, .08, 0, 'highpass', w, M);
    }
  };
}
