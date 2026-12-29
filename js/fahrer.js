'use strict';
/* Fahrer und Karts – alles aus einfachen Formen gebaut */
{
  const T = THREE, { Bau, rbox, kugel, rohr, kapsel } = KR;
  // Werte 1–5: tempo, antritt, lenkung, gewicht, drift (Summe immer 16)
  KR.FAHRER = [
    { id: 'kaktus', name: 'Kaktus-Kalle', satz: 'Wohnt im Topf, fährt im Topf. Umarmt grundsätzlich jeden.', w: [3, 3, 5, 3, 2], haut: '#4FB94A', haut2: '#3A9A3E', kart: '#17B9A6', kart2: '#FFF6E4', akz: '#FF4F79', grund: '#FFC94D' },
    { id: 'flamingo', name: 'Flora Flamingo', satz: 'Trägt auch im Schatten Sonnenbrille. Bremst nur für Pools.', w: [3, 5, 4, 1, 3], haut: '#FF7FA8', haut2: '#FF5E8F', kart: '#38A9E8', kart2: '#FFF6E4', akz: '#FFD23F', grund: '#7ED6DF' },
    { id: 'ei', name: 'Egon Eidotter', satz: 'Kommt frisch aus der Pfanne und rutscht wie auf Butter.', w: [3, 4, 2, 2, 5], haut: '#FFF4DE', haut2: '#FFE3B0', kart: '#FFC21A', kart2: '#2F3550', akz: '#FF7A1A', grund: '#FF9A5A' },
    { id: 'toast', name: 'Knut Knusper', satz: 'Zwei Scheiben, null Geduld. Wenn er glüht, dann richtig.', w: [5, 2, 2, 5, 2], haut: '#E5383B', haut2: '#C6CED8', kart: '#C6CED8', kart2: '#E5383B', akz: '#FFD23F', grund: '#9BE3C4' },
    { id: 'socke', name: 'Susi Socke', satz: 'Seit der letzten Wäsche allein unterwegs. Sucht ihren Zwilling auf dem Podest.', w: [4, 4, 3, 1, 4], haut: '#FF6FA5', haut2: '#FFF6E4', kart: '#7A5BE0', kart2: '#FFF6E4', akz: '#FFD23F', grund: '#C9B4FF' },
    { id: 'oktopus', name: 'Olga Oktopus', satz: 'Acht Arme, zwei am Lenkrad, sechs winken dem Publikum.', w: [4, 2, 4, 4, 2], haut: '#2FB9A8', haut2: '#8CEBD6', kart: '#F4F7FB', kart2: '#FF7A1A', akz: '#FF4F79', grund: '#8FD3FF' },
    { id: 'ei', name: 'Erna Ei', w: [3, 4, 3, 2, 4], haut: '#D9A06B', haut2: '#F2C99B', kart: '#FF4F9A', kart2: '#FFF6E4', akz: '#38A9E8' },
    { id: 'toast', name: 'Toni Toast', w: [4, 3, 2, 5, 2], haut: '#2F3550', haut2: '#FFC21A', kart: '#2F3550', kart2: '#FFC21A', akz: '#FF7A1A' }];

  const augen = (b, x, y, z, r, gx = 0) => { for (const s of [-1, 1]) b.teil(kugel(r, 12, 10), '#FFFFFF', { o: [s * x, y, z], sch: .05 }).teil(kugel(r * .56, 10, 8), '#1E1A2B', { o: [s * x * .9 + gx, y, z + r * .62], sch: 0 }).teil(kugel(r * .17, 6, 5), '#FFFFFF', { o: [s * x * .9 + gx + r * .18, y + r * .22, z + r * 1.12], sch: 0 }); };
  const laecheln = (b, y, z, r, f = '#1E1A2B', d = .045) => b.teil(new T.TorusGeometry(r, d, 6, 12, Math.PI * .8), f, { o: [0, y, z], r: [0, 0, Math.PI * 1.1], sch: 0 });
  const arme = (b, f, hand, sx = .42, y = .95) => { for (const s of [-1, 1]) b.teil(kapsel(.09, .42, 8), f, { o: [s * (sx - .04), y, .12], r: [1.15, 0, s * .35] }).teil(kugel(.14, 10, 8), hand, { o: [s * .27, y + .08, .4] }); };

  const figur = {
    kaktus(b, z, d) {
      b.teil(kapsel(.38, .75, 14), d.haut, { o: [0, 1.35, -.25], sch: .3 }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; b.teil(kapsel(.05, .78, 6), d.haut2, { o: [Math.sin(a) * .37, 1.33, -.25 + Math.cos(a) * .37], sch: .1 }); }
      for (const s of [-1, 1]) b.teil(kapsel(.13, .22, 10), d.haut, { o: [s * .52, 1.42, -.25], r: [0, 0, s * 1.35] }).teil(kapsel(.13, .26, 10), d.haut, { o: [s * .68, 1.62 + (s > 0 ? .08 : 0), -.25] });
      augen(b, .16, 1.62, .08, .15); laecheln(b, 1.4, .14, .13); arme(b, d.haut2, '#FFF6E4');
      for (const [x, y, q] of [[.3, 1.9, -.1], [-.32, 1.85, -.15], [.36, 1.15, .02], [-.37, 1.2, .0], [.7, 1.85, -.13], [-.7, 1.72, -.13]]) b.teil(new T.ConeGeometry(.03, .14, 5), '#FFF6E4', { o: [x, y, q], r: [1.1, 0, -x], sch: 0 });
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; z.teil(kugel(.15, 8, 6), d.akz, { o: [Math.cos(a) * .17, 2.14, -.25 + Math.sin(a) * .17], s: [1, .5, 1] }); } z.teil(kugel(.11, 8, 6), '#FFD23F', { o: [0, 2.2, -.25] });
    },
    flamingo(b, z, d) {
      b.teil(kugel(.46, 14, 11), d.haut, { o: [0, 1, -.3], s: [.95, .85, 1.15], sch: .3 }); for (const s of [-1, 1]) b.teil(kugel(.34, 10, 8), d.haut2, { o: [s * .42, 1.08, -.36], s: [.35, .7, 1.15], r: [.3, 0, s * -.25] });
      for (let i = 0; i < 4; i++) b.teil(kugel(.17, 8, 6), i % 2 ? d.haut : d.haut2, { o: [(i - 1.5) * .14, 1.25, -.85], s: [.6, .5, 1.4], r: [.7, 0, 0] });
      const k = new T.CatmullRomCurve3([[0, 1.1, -.05], [0, 1.45, .22], [0, 1.8, .02], [0, 2.1, -.12], [0, 2.35, .08]].map(q => new T.Vector3(...q))); b.teil(new T.TubeGeometry(k, 16, .115, 9), d.haut, { sch: .25 });
      b.teil(kugel(.27, 14, 11), d.haut, { o: [0, 2.38, .14], sch: .15 }).teil(new T.ConeGeometry(.15, .38, 10), '#FFF1DC', { o: [0, 2.29, .48], r: [1.75, 0, 0], sch: 0 }).teil(new T.ConeGeometry(.1, .26, 10), '#2A2140', { o: [0, 2.16, .68], r: [2.5, 0, 0], sch: 0 });
      for (const s of [-1, 1]) b.teil(rbox(.25, .19, .09, .04), '#1E1A2B', { o: [s * .15, 2.44, .36], r: [0, s * .3, 0], sch: 0 }).teil(rbox(.29, .23, .06, .03), d.akz, { o: [s * .15, 2.44, .335], r: [0, s * .3, 0], sch: 0 }).teil(rbox(.07, .03, .02, .01), '#FFFFFF', { o: [s * .15 - .04, 2.49, .41], sch: 0 });
      arme(b, d.haut2, d.haut2, .44, .98); for (let i = 0; i < 3; i++) z.teil(kapsel(.045, .2, 6), i === 1 ? d.akz : d.haut2, { o: [0, 2.72, .05 - i * .1], r: [-.3 - i * .45, 0, 0] });
    },
    ei(b, z, d) {
      b.teil(kugel(.52, 18, 14), d.haut, { o: [0, 1.22, -.22], s: [1, 1.28, 1], sch: .25 }); augen(b, .18, 1.45, .2, .16); laecheln(b, 1.2, .27, .17); b.teil(kugel(.09, 8, 6), '#FF9A8A', { o: [.33, 1.24, .19], s: [1.2, .7, .5], sch: 0 }).teil(kugel(.09, 8, 6), '#FF9A8A', { o: [-.33, 1.24, .19], s: [1.2, .7, .5], sch: 0 });
      for (const s of [-1, 1]) b.teil(new T.ConeGeometry(.13, .24, 8), d.akz, { o: [s * .13, .86, .23], r: [0, 0, s * 1.57] }); b.teil(kugel(.07, 8, 6), d.kart2, { o: [0, .86, .27] }); arme(b, d.haut2, '#FFFFFF', .5, 1);
      z.teil(new T.SphereGeometry(.56, 16, 8, 0, Math.PI * 2, 0, Math.PI * .36), d.akz, { o: [0, 1.32, -.22], s: [1, 1.24, 1], sch: .15 }); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; z.teil(new T.ConeGeometry(.14, .2, 4), d.akz, { o: [Math.sin(a) * .5, 1.56, -.22 + Math.cos(a) * .5], r: [Math.PI, a, 0], sch: 0 }); } z.teil(rbox(.16, .06, .8, .03), '#FFFFFF', { o: [0, 1.99, -.22], sch: 0 });
    },
    toast(b, z, d) {
      b.teil(rbox(1.15, .92, .74, .2), d.haut, { o: [0, 1.18, -.25], sch: .28 }).teil(rbox(1.2, .12, .78, .05), d.haut2, { o: [0, .8, -.25] }).teil(rbox(.82, .05, .13, .02), '#241B2E', { o: [0, 1.64, -.12], sch: 0 }).teil(rbox(.82, .05, .13, .02), '#241B2E', { o: [0, 1.64, -.38], sch: 0 });
      augen(b, .22, 1.34, .1, .18); laecheln(b, 1.1, .14, .2, '#241B2E', .055); b.teil(rbox(.12, .3, .1, .04), d.haut2, { o: [.63, 1.3, -.2] }).teil(kugel(.1, 8, 6), d.akz, { o: [.7, 1.42, -.2] }); arme(b, d.haut2, '#FFFFFF', .56, .98);
      for (const q of [-.12, -.38]) z.teil(rbox(.7, .5, .11, .05), '#B9712F', { o: [0, 1.68, q], sch: .1 }).teil(rbox(.58, .4, .125, .05), '#F3C47E', { o: [0, 1.68, q], sch: .05 }).teil(kugel(.17, 8, 6), '#B9712F', { o: [-.2, 1.92, q], s: [1, .6, .33] }).teil(kugel(.17, 8, 6), '#B9712F', { o: [.2, 1.92, q], s: [1, .6, .33] });
    }
  };

  Object.assign(figur, {
    socke(b, z, d) {
      for (let i = 0; i < 7; i++) b.teil(rohr(.33 - i * .008, .35 - i * .008, .19, 16), i % 2 ? d.haut2 : d.haut, { o: [0, .86 + i * .175, -.32 + i * i * .008], sch: .08 });
      b.teil(kugel(.41, 16, 12), d.haut, { o: [0, 2.12, -.02], s: [1, .84, 1.25], sch: .22 }).teil(kugel(.33, 14, 9), '#7A1530', { o: [0, 1.99, .3], s: [1.02, .42, .86], sch: 0 }).teil(kugel(.31, 14, 8), d.haut, { o: [0, 1.84, .2], s: [1.05, .42, 1], sch: .1 }).teil(kugel(.13, 8, 6), '#FF9AB8', { o: [0, 1.94, .46], s: [1, .4, 1], sch: 0 });
      for (const [s, f] of [[-1, '#2A2140'], [1, '#38A9E8']]) { b.teil(rohr(.17, .17, .07, 16), f, { o: [s * .19, 2.38, .24], r: [1.15, 0, -s * .2], sch: 0 }).teil(rohr(.12, .12, .08, 14), '#FFFFFF', { o: [s * .19, 2.385, .245], r: [1.15, 0, -s * .2], sch: 0 }); for (const q of [-1, 1]) b.teil(kugel(.028, 6, 5), f, { o: [s * .19 + q * .045, 2.4, .285], sch: 0 }); }
      for (const [x, y] of [[-.1, 1.12], [.12, 1.47]]) b.teil(rbox(.2, .2, .04, .02), d.akz, { o: [x, y, .02 + (y - 1.1) * .16], r: [0, 0, .2], sch: 0 }).teil(rbox(.13, .025, .05, .01), '#2A2140', { o: [x, y, .03 + (y - 1.1) * .16], r: [0, 0, .2], sch: 0 }); arme(b, d.haut, d.haut2, .36, 1);
      for (let i = 0; i < 9; i++) { const a = i * .7; z.teil(kapsel(.05, .34, 6), i % 3 ? d.akz : '#FF7A1A', { o: [Math.cos(a) * .14, 2.6, -.12 + Math.sin(a) * .12], r: [Math.sin(a) * .7, 0, -Math.cos(a) * .7], sch: .1 }); }
    },
    oktopus(b, z, d) {
      b.teil(kugel(.56, 18, 14), d.haut, { o: [0, 1.62, -.28], s: [1, 1.12, .98], sch: .3 }).teil(kugel(.42, 14, 10), d.haut, { o: [0, 1.08, -.2], s: [1.1, .8, 1], sch: .1 }); for (const [x, y, q, r] of [[.3, 2.02, -.02, .1], [-.36, 1.95, -.1, .13], [.42, 1.74, -.05, .07], [-.18, 2.16, -.12, .07]]) b.teil(kugel(r, 8, 6), d.haut2, { o: [x, y, q], s: [1, 1, .6], sch: 0 });
      augen(b, .21, 1.6, .18, .19); b.teil(new T.TorusGeometry(.085, .035, 7, 12), '#8A1F45', { o: [0, 1.3, .24], sch: 0 }); for (const s of [-1, 1]) b.teil(kugel(.08, 8, 6), '#FF9AB8', { o: [s * .38, 1.42, .16], s: [1.2, .7, .5], sch: 0 }).teil(new T.ConeGeometry(.12, .24, 8), d.akz, { o: [s * .14, 1.02, .22], r: [0, 0, s * 1.57], sch: 0 }); b.teil(kugel(.065, 8, 6), '#FFFFFF', { o: [0, 1.02, .27] });
      const arm = (p, r = .1) => { const k = new T.CatmullRomCurve3(p.map(q => new T.Vector3(...q))); b.teil(new T.TubeGeometry(k, 14, r, 8), d.haut, { sch: .2 }).teil(kugel(r * 1.05, 8, 6), d.haut2, { o: p[p.length - 1], sch: 0 }); for (let i = 2; i < 6; i++) { const q = k.getPoint(i / 6); b.teil(kugel(r * .45, 6, 5), d.haut2, { o: [q.x + Math.sign(q.x) * r * .5, q.y + r * .75, q.z], sch: 0 }); } };
      for (const s of [-1, 1]) { arm([[s * .3, 1.05, 0], [s * .5, 1.12, .3], [s * .27, 1.06, .46]]); arm([[s * .35, .98, -.2], [s * .85, 1.12, -.1], [s * 1.12, .8, .1], [s * 1.2, .95, .35]]); arm([[s * .35, .98, -.4], [s * .85, 1.1, -.6], [s * 1.08, .72, -.75], [s * 1.2, .5, -.6]]); arm([[s * .2, 1, -.6], [s * .4, 1.25, -1.05], [s * .55, 1.05, -1.4], [s * .5, 1.32, -1.62]]); }
      z.teil(rohr(.36, .33, .2, 18), '#FFFFFF', { o: [0, 2.3, -.28], sch: .1 }).teil(rohr(.4, .36, .13, 18), '#FFFFFF', { o: [0, 2.44, -.28], sch: 0 }).teil(rohr(.345, .345, .07, 18), '#2F3550', { o: [0, 2.23, -.28], sch: 0 }).teil(kugel(.09, 8, 6), '#FFC21A', { o: [0, 2.33, .06], s: [1, 1, .5], sch: 0 }).teil(rbox(.42, .04, .22, .02), '#2F3550', { o: [0, 2.2, .1], r: [.2, 0, 0], sch: 0 });
    }
  });

  const kart = (b, d) => {
    const k = d.kart, w = d.kart2, a = d.akz, dk = '#2A2638';
    b.teil(rbox(1.2, .24, 2.3, .11), dk, { o: [0, .36, 0] }).teil(rbox(1, .36, .95, .17), k, { o: [0, .52, .95] }).teil(rbox(.34, .1, .8, .05), w, { o: [0, .7, .98] }).teil(rbox(1.75, .2, .34, .1), w, { o: [0, .36, 1.46] }).teil(rbox(1.5, .2, .26, .1), a, { o: [0, .46, -1.36] });
    for (const s of [-1, 1]) b.teil(rbox(.36, .36, 1.05, .16), k, { o: [s * .74, .5, .02] }).teil(rbox(.1, .12, .8, .05), w, { o: [s * .9, .54, .02] }).teil(rohr(.1, .13, .6, 10), '#AEB6C4', { o: [s * .34, .78, -1.35], r: [-1.05, 0, 0] }).teil(rohr(.07, .07, .04, 10), '#1E1A2B', { o: [s * .34, .94, -1.62], r: [-1.05, 0, 0], sch: 0 }).teil(kugel(.13, 10, 8), '#FFF6C8', { o: [s * .36, .58, 1.4], sch: 0 });
    b.teil(rbox(.85, .42, .5, .13), dk, { o: [0, .66, -1.08] }).teil(rohr(.05, .05, 1.75, 6), '#8A90A0', { o: [0, .36, .88], r: [0, 0, 1.57] }).teil(rohr(.05, .05, 1.8, 6), '#8A90A0', { o: [0, .4, -.88], r: [0, 0, 1.57] }).teil(new T.TorusGeometry(.24, .045, 7, 16), dk, { o: [0, 1, .48], r: [-.6, 0, 0] }).teil(rohr(.03, .03, .4, 6), dk, { o: [0, .84, .62], r: [.95, 0, 0] });
    if (d.id === 'kaktus') b.teil(rohr(.64, .48, .52, 18), '#D9703A', { o: [0, .72, -.25] }).teil(rohr(.7, .7, .16, 18), '#EE8A4E', { o: [0, 1, -.25] }).teil(rohr(.6, .6, .02, 16), '#5A3A26', { o: [0, 1.09, -.25], sch: 0 });
    if (d.id === 'flamingo') { for (let i = 0; i < 8; i++) b.teil(new T.TorusGeometry(.66, .23, 9, 4, Math.PI / 4), i % 2 ? w : a, { o: [0, .78, -.25], r: [Math.PI / 2, 0, i * Math.PI / 4] }); }
    if (d.id === 'ei') b.teil(rohr(.82, .66, .3, 22), d.kart2 === '#FFF6E4' ? '#5A4A78' : d.kart2, { o: [0, .72, -.22] }).teil(rohr(.76, .76, .03, 22), '#FFFFFF', { o: [0, .87, -.22], sch: 0 }).teil(rbox(.2, .1, .95, .05), a, { o: [0, 1.12, -1.45], r: [.42, 0, 0] });
    if (d.id === 'toast') { b.teil(rbox(1, .7, .2, .1), k, { o: [0, 1, -.78] }).teil(rbox(1.7, .08, .36, .04), '#E8EDF4', { o: [0, 1.52, -1.42] }); for (const s of [-1, 1]) b.teil(rbox(.08, .6, .2, .03), dk, { o: [s * .5, 1.2, -1.38] }); for (let i = 0; i < 4; i++) b.teil(rbox(.62, .04, .05, .02), dk, { o: [0, .42 + i * .08, 1.44], sch: 0 }); }
    if (d.id === 'socke') { b.teil(rohr(.78, .62, .5, 20, true), w, { o: [0, .74, -.25] }).teil(new T.TorusGeometry(.79, .07, 7, 22), a, { o: [0, 1, -.25], r: [1.57, 0, 0], sch: 0 }).teil(rohr(.72, .72, .02, 18), '#4A3A78', { o: [0, .9, -.25], sch: 0 }); for (let i = 0; i < 12; i++) { const t = i * Math.PI / 6; b.teil(rbox(.07, .42, .05, .02), k, { o: [Math.sin(t) * .73, .74, -.25 + Math.cos(t) * .73], r: [0, t, 0], sch: 0 }); } for (const s of [-1, 1]) b.teil(rbox(.09, .4, .1, .03), '#D9A066', { o: [s * .62, 1.12, .12], r: [0, 0, s * .15] }).teil(rbox(.02, .2, .12, .01), '#8A5230', { o: [s * .62, 1.22, .12], sch: 0 }); }
    if (d.id === 'oktopus') { b.teil(kugel(.92, 20, 10), k, { o: [0, .86, -.25], s: [.95, .5, 1], sch: .25 }).teil(new T.TorusGeometry(.86, .075, 8, 24), w, { o: [0, 1, -.25], r: [1.57, 0, 0], s: [1, 1.04, 1], sch: 0 }).teil(rohr(.79, .79, .02, 20), '#BDEFFF', { o: [0, .985, -.25], sch: 0 }).teil(rohr(.06, .06, .5, 8), '#FFC21A', { o: [0, 1.22, -1.12] }).teil(rohr(.055, .055, .3, 8), '#FFC21A', { o: [0, 1.45, -1], r: [1.57, 0, 0] }); for (const [x, q, r] of [[.5, .1, .13], [-.55, .02, .16], [.62, -.45, .15], [-.5, -.6, .12], [.3, .3, .1], [-.3, .32, .12], [-.68, -.3, .11]]) b.teil(kugel(r, 9, 7), '#FFFFFF', { o: [x, 1.03, q], sch: 0 }); }
  };
  // Lackierungen: Nummer 0 ist immer das eigene Kleid des Fahrers
  KR.LACKE = [{ name: 'Original' }, { name: 'Kirschkuchen', kart: '#D9203F', kart2: '#FFF1DC', akz: '#7A1530' }, { name: 'Limettensplit', kart: '#9AD62B', kart2: '#1F6B4A', akz: '#FFF36B' }, { name: 'Tiefseetaucher', kart: '#1F4FC4', kart2: '#7FE6FF', akz: '#FF7A1A' }, { name: 'Zuckerwatte', kart: '#FFA9D2', kart2: '#A8E4FF', akz: '#FFFFFF' }, { name: 'Mitternacht', kart: '#241B45', kart2: '#19E3C5', akz: '#FF4FC3' }, { name: 'Goldrausch', kart: '#FFC21A', kart2: '#FFF3B8', akz: '#B96A00' }];
  const radGeo = {}; const rad = (hinten, farbe) => radGeo[hinten + farbe] ||= (() => { const r = hinten ? .42 : .35, b = hinten ? .38 : .3, g = new Bau().teil(new T.TorusGeometry(r - .1, .12, 8, 18), '#2A2638', { r: [0, Math.PI / 2, 0], s: [1, 1, b / .24], sch: 0 }).teil(rohr(r - .08, r - .08, b * .8, 16), '#3A3550', { r: [0, 0, 1.57], sch: 0 }).teil(rohr(r * .55, r * .55, b + .02, 12), farbe, { r: [0, 0, 1.57], sch: 0 }); for (let i = 0; i < 4; i++) g.teil(rbox(b + .05, .07, r * .95, .02), '#FFFFFF', { r: [i * Math.PI / 4, 0, 0], sch: 0 }); return g.geo(); })();

  KR.baueKart = d => {
    const g = new T.Group(), kipp = new T.Group(), b = new Bau(), f = new Bau(), z = new Bau(); kart(b, d); figur[d.id](f, z, d); g.add(kipp);
    const rumpf = b.netz(KR.glanz), fig = new T.Group(), fk = f.netz(KR.figur), zu = z.netz(KR.figur); fig.add(fk, zu); kipp.add(rumpf, fig);
    const raeder = [[-.92, .35, .9, 0], [.92, .35, .9, 0], [-.92, .42, -.86, 1], [.92, .42, -.86, 1]].map(([x, y, q, h]) => { const p = new T.Group(), m = new T.Mesh(rad(h, d.akz), KR.matt); p.position.set(x, y, q); p.rotation.order = 'YXZ'; p.add(m); kipp.add(p); p.rad = m; return p; });
    return { g, kipp, rumpf, fig, zu, raeder };
  };
  // Passbilder fürs Menü
  KR.passbilder = rend => {
    const s = new T.Scene(); s.add(new T.HemisphereLight('#FFFFFF', '#C8A080', 2.2)); const l = new T.DirectionalLight('#FFF3D8', 2.4); l.position.set(-2, 4, 5); s.add(l);
    const k = new T.PerspectiveCamera(26, 1, .1, 50), dpr = rend.getPixelRatio(), alt = rend.getSize(new T.Vector2()); rend.setPixelRatio(1); rend.setSize(256, 256, false); rend.setClearColor(0, 0);
    for (const d of KR.FAHRER) { const m = KR.baueKart(d); m.g.rotation.y = -.45; s.add(m.g); const h = d.id === 'flamingo' ? 1.9 : 1.55; k.position.set(0, h + .25, 5.4); k.lookAt(0, h - .05, 0); rend.clear(); rend.render(s, k); d.bild = rend.domElement.toDataURL('image/png'); s.remove(m.g); }
    rend.setPixelRatio(dpr); rend.setSize(alt.x, alt.y, false);
  };
}
