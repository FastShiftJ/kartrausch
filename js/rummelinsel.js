'use strict';
/* Die Rummelinsel: Festplatz, Holzsteg, Felsland, Geisterbahn, Riesenblumen, Herbstwald */
{
  const T = THREE, { misch, weich, rauschen, Bau, rbox, kugel, rohr, kapsel, punkt: p, deko: D } = KR;
  const HAUPT = [
    p(-30, 190, 0, 9.5, 5, 'wiese'), p(70, 190, 0, 9.5, 5, 'wiese'), p(165, 184, 0, 9, 5, 'wiese'), p(236, 150, .6, 8.5, 5, 'sand'),
    p(256, 82, 1.3, 7.5, .4, 'sand', 'steg'), p(236, 12, 1.3, 7.5, .4, 'sand', 'steg'), p(260, -58, 1.3, 7.5, .4, 'sand', 'steg'), p(236, -130, 1.8, 8, 4, 'sand'),
    p(168, -166, 4.5, 8, 5, 'fels'), p(104, -132, 9, 8, 5, 'fels'), p(98, -64, 13, 8, 4, 'fels'), p(162, 2, 13.5, 8, 4, 'fels'), p(114, 72, 9.5, 8, 5, 'fels'),
    p(50, 94, 5.5, 8, 5, 'wiese'), p(2, 50, 3.5, 8, 5, 'wiese'), p(18, -30, 3, 7.5, .5, 'nacht', 'tunnel'), p(8, -108, 3, 7.5, .5, 'nacht', 'tunnel'),
    p(-52, -166, 4, 8, 5, 'blumen'), p(-134, -172, 6.5, 8.5, 6, 'blumen'), p(-196, -122, 5.5, 8.5, 6, 'blumen'), p(-172, -50, 3.5, 8, 6, 'blumen'), p(-102, -34, 3, 8, 5, 'blumen'),
    p(-76, 30, 4.5, 8, 5, 'herbst'), p(-122, 75, 4.5, 8, 5, 'herbst'), p(-202, 58, 3.5, 8, 5, 'herbst'), p(-258, 100, 2.2, 8.5, 5, 'herbst'), p(-240, 166, 1, 9, 5, 'wiese'), p(-160, 191, 0, 9.5, 5, 'wiese')];
  const eben = [[20, 143, 26, .5], [-62, 140, 22, 1]]; // Riesenrad, Siegerpodest
  const natur = (x, z) => {
    const rand = ((Math.abs(x + 5) / 312) ** 4 + (Math.abs(z - 8) / 240) ** 4) ** .25, kueste = 1 - weich(.88, 1.06, rand + (rauschen(x * .017 + 3, z * .017) - .5) * .2);
    const bucht = 1 - weich(-24, 8, x - 214 + 18 * rauschen(z * .03, 3)) * weich(-125, -85, z) * (1 - weich(85, 125, z));
    const h = 2 + rauschen(x * .013 + 7, z * .013) * 13 + rauschen(x * .045, z * .045) * 3.5 + 9 * Math.exp(-((x - 62) ** 2 + (z + 60) ** 2) / 1500);
    return misch(-6, h, Math.min(kueste, bucht));
  };

  KR.STRECKEN.push({
    id: 'rummel', name: 'Rummelinsel', satz: 'Festplatz, Holzsteg und Geisterbahn.', punkte: HAUPT, eben, natur, raster: { X0: -345, Z0: -275, NX: 138, NZ: 112 }, grund: 'wiese', lied: 'rummel',
    farben: ['#F8DFA0', '#D9B871', '#C97A4A'], bande: ['#FF7A1A', '#FFF6E4', '#17B9A6', '#FFF6E4'], gelaender: ['#8C5A2E', '#FFF6E4'],
    belag: { strasse: ['#6E7489', '#747A90'], steg: ['#E3A869', '#D99B5B'], tunnel: '#4A3F78', schlamm: ['#8A5A34', '#7E5230'], rand: ['#FF7A1A', '#FFF6E4'] },
    stimmung: { nebel: '#BFE4EC', nah: 150, fern: 640, himmel: '#EAF6FF', boden: '#D8A878', hell: 1.75, sonne: '#FFF0D0', kraft: 2.5, richtung: [-55, 60, 45] },
    kurz: [
      ['Felsspalte', 10.05, 12.1, [[101, -30, 13.4], [104, 22, 12.4]], 3.8, .5, 'fels', 'strasse', .35],
      ['Blumenschlamm', 17.15, 21.45, [[-84, -150, 4.6], [-101, -112, 5.4], [-104, -72, 4.4], [-91, -38, 3.2]], 5, 1.5, 'blumen', 'schlamm', 0],
      ['Ententeich', 23.1, 27.55, [[-152, 90, 3.9], [-164, 118, 2.6], [-160, 150, 1.4], [-138, 176, .5]], 5, 1.5, 'herbst', 'schlamm', 0]],
    spruenge({ haupt, kurz, luecke, rampe }) {
      const sSteg = luecke(haupt, haupt.sBei(5.42), 12); rampe(haupt, sSteg - 9.2, 9.2, 2, 0, 15);
      rampe(haupt, haupt.sBei(18.35), 8, 1.7, -3.6, 5.5);
      rampe(haupt, haupt.sBei(1.75), 8, 1.6, 4.5, 5);
      rampe(haupt, haupt.sBei(24.45), 8, 1.7, 0, 6);
      const teich = kurz[2], sT = luecke(teich, teich.len * .43, 17); rampe(teich, sT - 9, 9, 2.3, 0, 9.6);
      return { teich: teich.ort(sT + 8) };
    },
    dinge: {
      wuerfel: [1.45, 4.35, 8.5, 12.8, 16.6, 19.3, 22.55, 26.3], wuerfelKurz: [[0, .5, 0], [1, .5, -1.8], [1, .5, 1.8]],
      muenzen: [[.5, -4, 6, 0], [2.6, 3, 6, -.4], [5.72, 0, 6, 0], [7.5, -4, 6, .3], [9.5, 4, 6, 0], [11, 4, 6, 0], [13.5, -3, 6, 0], [15.4, 3.5, 6, -1], [18.6, -3.6, 6, 0], [20.4, 3, 6, 0], [23.6, 3.6, 5, 0], [25.4, -4, 7, 0], [27.3, 4, 6, 0]],
      felder: [[.95, -5], [5.18, 0], [7.75, 4], [10.9, -4.5], [14.6, 3.5], [16.95, -4], [20.9, -4], [24.1, 0], [27.05, 4.5]], felderKurz: [[2, .43, 16]]
    },
    kulisse
  });

  function kulisse(szene, w) {
    const rnd = KR.wuerfel(77), H = w.haupt, z = (a, b) => a + rnd() * (b - a), wahl = a => a[Math.floor(rnd() * a.length)], hier = (...a) => D.hier(szene, ...a), setze = (...a) => D.setze(szene, ...a), zelt = (...a) => D.zelt(szene, ...a, rnd() * 6);
    w.himmel = D.himmel(szene, 'vec3 a=vec3(1.,.9,.72),b=vec3(.45,.82,.95),c=vec3(.10,.50,.86);'); w.meer = D.meer(szene, w);

    // Bauteile für Instanzen
    const baum = new Bau().teil(rohr(.28, .42, 2.4, 7), '#8A5230', { o: [0, 1.2, 0] }).teil(kugel(1.7, 9, 7), '#FFFFFF', { o: [0, 3.6, 0], s: [1, .95, 1], sch: .4 }).teil(kugel(1.15, 8, 6), '#FFFFFF', { o: [1, 2.9, .4], sch: .4 }).teil(kugel(1.1, 8, 6), '#F4FFE8', { o: [-.8, 4.5, -.4], sch: .35 }).geo();
    const palme = new Bau(); for (let i = 0; i < 6; i++) palme.teil(rohr(.2, .28, 1.05, 7), i % 2 ? '#B57A42' : '#A2683A', { o: [Math.sin(i * .16) * i * .22, .5 + i * .95, 0], r: [0, 0, -i * .07] });
    for (let i = 0; i < 7; i++) { const a = i * Math.PI * 2 / 7; for (let k = 0; k < 3; k++) palme.teil(kugel(.6, 6, 4), k ? '#3FAE4E' : '#57C255', { o: [.95 + Math.cos(a) * (.5 + k * .8), 5.95 - k * k * .28, Math.sin(a) * (.5 + k * .8)], r: [0, -a, -k * .35], s: [.95, .16, .42] }); }
    palme.teil(kugel(.24, 7, 6), '#FF7A1A', { o: [.75, 5.6, .25] }).teil(kugel(.24, 7, 6), '#FF7A1A', { o: [1.15, 5.55, -.2] });
    const blume = new Bau().teil(rohr(.22, .34, 6, 7), '#3E9B3A', { o: [0, 3, 0] }).teil(kugel(.9, 7, 5), '#4FB546', { o: [.9, 1.6, 0], s: [1.1, .22, .6], r: [0, 0, .5] }).teil(kugel(.9, 7, 5), '#4FB546', { o: [-.9, 2.4, 0], s: [1.1, .22, .6], r: [0, 0, -.5] });
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; blume.teil(kugel(.95, 8, 6), '#FFFFFF', { o: [Math.cos(a) * 1.5, 6.2 + Math.sin(a) * 1.35, .28 + Math.sin(a) * .1], s: [.95, .85, .28] }); }
    blume.teil(kugel(.95, 10, 8), '#FFC21A', { o: [0, 6.2, .5], s: [1, 1, .55] }).teil(kugel(.13, 6, 5), '#3A2010', { o: [-.3, 6.4, 1], sch: 0 }).teil(kugel(.13, 6, 5), '#3A2010', { o: [.3, 6.4, 1], sch: 0 }).teil(new T.TorusGeometry(.3, .06, 5, 8, Math.PI), '#3A2010', { o: [0, 6.12, 1], r: [0, 0, Math.PI], sch: 0 });
    const saeule = new Bau(); ['#E8925A', '#F7C88A', '#D9743F', '#F2B173', '#E8925A', '#C9622F'].forEach((c, i) => saeule.teil(rohr(2.3 - i * .26 + (i % 2) * .22, 2.6 - i * .26, 1.7, 9), c, { o: [Math.sin(i) * .15, .8 + i * 1.65, 0], r: [0, i * .5, 0] }));
    const busch = new Bau().teil(kugel(1, 8, 6), '#FFFFFF', { o: [0, .5, 0], s: [1.1, .8, 1], sch: .4 }).teil(kugel(.7, 7, 5), '#FFFFFF', { o: [.8, .35, .3], sch: .4 });

    const L = { baum: [], palme: [], blume: [], saeule: [], busch: [] }, gruen = ['#5DB83B', '#7CCB45', '#46A544', '#98D14E'], rot = ['#F0842C', '#E8B02E', '#D9552F', '#F2C84B'], bunt = ['#FF5E8A', '#FF9A3D', '#FFF0F5', '#B77BFF', '#FFE14D', '#5EC8FF'];
    const frei = [[20, 143, 34], [-62, 140, 30], [62, 226, 20]];
    for (let i = 0; i < 1500; i++) {
      const x = z(-320, 300), q = z(-250, 250), h = KR.gelaende(x, q); if (h < -.6) continue; const ab = KR.abstand(x, q); if (ab < 5 || ab > 62) continue; if (frei.some(f => Math.hypot(x - f[0], q - f[1]) < f[2])) continue;
      const n = H.such(x, q), t = H.t[n.i], r = rnd(), dreh = Math.atan2(H.x[n.i] - x, H.z[n.i] - q);
      if (h < 1.2 || t > 2.8 && t < 7.6) { if (r < .4 && ab > 5) L.palme.push([x, h - .1, q, z(.9, 1.45), z(0, 6)]); }
      else if (t < 13) { if (t > 7.6 && r < .3) { if (ab > 7) L.saeule.push([x, h - .5, q, z(.7, 1.5), z(0, 6)]); } else if (r < (t > 7.6 ? .4 : .5)) L.baum.push([x, h - .2, q, z(.9, 1.6), z(0, 6), wahl(t > 7.6 ? rot : gruen)]); }
      else if (t > 16.8 && t < 21.8) { if (r < .5) L.blume.push([x, h - .2, q, z(.65, 1.55), dreh + z(-.4, .4), wahl(bunt)]); else if (r < .7) L.busch.push([x, h, q, z(.8, 1.6), z(0, 6), wahl(gruen)]); }
      else if (t >= 21.8 && t < 26) { if (r < .5) L.baum.push([x, h - .2, q, z(.9, 1.7), z(0, 6), wahl(rot)]); else if (r < .6) L.busch.push([x, h, q, z(.8, 1.5), z(0, 6), wahl(rot)]); }
      else if (r < .42) L.baum.push([x, h - .2, q, z(.9, 1.6), z(0, 6), wahl(gruen)]); else if (r < .55) L.busch.push([x, h, q, z(.8, 1.4), z(0, 6), wahl(gruen)]);
    }
    setze(baum, L.baum, true); setze(palme.geo(), L.palme, true); setze(blume.geo(), L.blume, true); setze(saeule.geo(), L.saeule); setze(busch.geo(), L.busch, true);
    D.schatten(szene, [[L.baum, 2.4], [L.palme, 2.2], [L.blume, 2], [L.saeule, 3], [L.busch, 1.6]]);
    // Grasbüschel und kleine Blüten am Straßenrand
    const bueschel = new Bau(); for (let i = 0; i < 6; i++) bueschel.teil(new T.ConeGeometry(.1, .85, 3), '#FFFFFF', { o: [Math.cos(i * 1.05) * .18, .36, Math.sin(i * 1.05) * .18], r: [Math.sin(i * 1.05) * .4, 0, -Math.cos(i * 1.05) * .4], sch: .55 });
    const bluete = new Bau().teil(new T.ConeGeometry(.05, .6, 3), '#4FA63A', { o: [0, .28, 0], sch: 0 }).teil(kugel(.2, 6, 4), '#FFFFFF', { o: [0, .62, 0], s: [1, .5, 1], sch: 0 }).teil(kugel(.09, 5, 4), '#FFC21A', { o: [0, .72, 0], sch: 0 });
    D.rand(szene, w, KR.wuerfel(12), [bueschel.geo(), bluete.geo()], 2200, (x, q, d, t, r) => t > 2.8 && t < 7.6 ? null : t > 7.6 && t < 13 ? (r() < .35 ? [0, .8 + r() * .7, '#D9A441'] : null) : r() < (t > 16 && t < 22 ? .55 : .24) ? [1, .8 + r() * .9, bunt[Math.floor(r() * 6)]] : [0, .8 + r() * .9, t > 21.8 && t < 26 ? '#D8B53A' : ['#5DB83B', '#7CCB45', '#46A544'][Math.floor(r() * 3)]]);
    // Glühbirnen an Startbogen und Zelten
    { const o = H.ort(0), hw = H.hw[0] + 2.4; for (let i = 0; i <= 14; i++) for (const s of [-.85, .85]) w.lichter.push([o.x + s, o.y + 7.9, o.z - hw + i * hw / 7, i % 2 ? '#FFC45E' : '#FF9A6B', 1.6]); }


    // Riesenrad
    {
      const g = new T.Group(), rad = new Bau(), R = 19, f = ['#FF7A1A', '#FFD23F', '#17B9A6', '#FF4F79'];
      for (const q of [-1.6, 1.6]) { rad.teil(new T.TorusGeometry(R, .32, 6, 40), '#FFF6E4', { o: [0, 0, q] }).teil(new T.TorusGeometry(R * .55, .2, 5, 28), '#FF7A1A', { o: [0, 0, q] }); for (let i = 0; i < 12; i++) rad.teil(rbox(.26, R, .26, .05), i % 2 ? '#FF4F79' : '#FFF6E4', { o: [Math.cos(i * Math.PI / 6) * R / 2, Math.sin(i * Math.PI / 6) * R / 2, q], r: [0, 0, i * Math.PI / 6 - Math.PI / 2], sch: 0 }); }
      rad.teil(rohr(1.4, 1.4, 4.4, 14), '#FFD23F', { r: [Math.PI / 2, 0, 0] }); const rn = rad.netz(); rn.position.y = 23; g.add(rn);
      const go = [], gg = f.map(c => new Bau().teil(rohr(1.5, 1.1, 1.5, 12), c, { o: [0, -2.4, 0] }).teil(rohr(.1, 1.8, 1, 12), '#FFF6E4', { o: [0, -.3, 0] }).teil(rohr(.08, .08, 2, 5), '#FFF6E4', { o: [1.1, -1.3, 0] }).teil(rohr(.08, .08, 2, 5), '#FFF6E4', { o: [-1.1, -1.3, 0] }).geo());
      for (let i = 0; i < 12; i++) { const m = new T.Mesh(gg[i % 4], KR.matt); g.add(m); go.push(m); }
      const st = new Bau(); for (const q of [-3, 3]) for (const s of [-1, 1]) st.teil(rohr(.45, .6, 25, 8), '#17B9A6', { o: [s * 5, 11.4, q], r: [0, 0, s * .42] }); st.teil(rbox(18, 1.2, 10, .4), '#FFD23F', { o: [0, .4, 0] }); g.add(st.netz());
      hier(g, 20, .4, 143, 0); w.beweglich.push(t => { rn.rotation.z = t * .12; go.forEach((m, i) => { const a = t * .12 + i * Math.PI / 6; m.position.set(Math.cos(a) * R, 23 + Math.sin(a) * R, 0); }); });
    }
    // Zelte & Buden
    zelt(-6, 226, 7, '#FF7A1A', '#FFF6E4'); zelt(120, 222, 8, '#17B9A6', '#FFF6E4'); zelt(150, 146, 7, '#FF4F79', '#FFF6E4'); zelt(85, 148, 5, '#FFD23F', '#FF7A1A'); zelt(-120, 226, 7, '#FF4F79', '#FFD23F'); zelt(-105, 128, 6, '#17B9A6', '#FFD23F'); zelt(95, 125, 4.5, '#FF7A1A', '#FFF6E4');

    D.startbogen(szene, w);
    D.tribuenen(szene, w, rnd, [[-85, 174.5, -1], [-38, 174.5, -1], [28, 206.5, 1], [-60, 206.5, 1]], ['#FFF6E4', '#17B9A6']);
    // Geisterbahn-Tunnel
    {
      const von = H.sBei(14.72), bis = H.sBei(16.3); D.roehre(szene, w, von, bis, ['#FF4F79', '#FFF6E4', '#2E2358', '#3A2C6E'], ['#FF7A1A', '#19E3C5', '#FFD23F', '#FF4F9A']);
      for (const [s, dreh] of [[von, Math.PI], [bis, 0]]) { // freundliches Gespenst über dem Eingang
        const o = H.ort(s), g = new Bau(), R = o.hw + 1.9; for (let i = 0; i < 14; i++) { const a = Math.PI * i / 13; g.teil(kugel(1.25, 9, 7), i % 2 ? '#FFD23F' : '#FF7A1A', { o: [Math.cos(a) * R, Math.sin(a) * R * .92 - .4, 0] }); }
        g.teil(kugel(2.9, 16, 12), '#FFFFFF', { o: [0, R * .92 + 2.1, 0], s: [1, 1.1, .7] }).teil(kugel(.55, 9, 8), '#2A2140', { o: [-.95, R * .92 + 2.8, 1.75], s: [.8, 1.2, .5], sch: 0 }).teil(kugel(.55, 9, 8), '#2A2140', { o: [.95, R * .92 + 2.8, 1.75], s: [.8, 1.2, .5], sch: 0 }).teil(kugel(.75, 9, 8), '#FF4F79', { o: [0, R * .92 + 1.4, 1.75], s: [1.2, .8, .5], sch: 0 }); for (const q of [-1, 1]) g.teil(kapsel(.6, 1.7), '#FFFFFF', { o: [q * 3, R * .92 + 2.3, .3], r: [0, 0, -q * .8] });
        hier(g.netz(), o.x, o.y, o.z, o.w + dreh);
      }
    }
    // Leuchtturm, Windmühle, Quietscheente, Schiffe
    {
      const b = new Bau(); for (let i = 0; i < 6; i++) b.teil(rohr(3.4 - i * .32, 3.72 - i * .32, 3.6, 16), i % 2 ? '#FFF6E4' : '#FF4F79', { o: [0, 1.8 + i * 3.6, 0] }); b.teil(rohr(2.6, 2.6, .5, 16), '#2A2140', { o: [0, 21.8, 0] }).teil(rohr(1.3, 1.3, 2.6, 12), '#FFE27A', { o: [0, 23.2, 0], sch: 0 }).teil(rohr(.1, 2.1, 1.9, 14), '#FF7A1A', { o: [0, 25.4, 0] }).teil(kugel(7, 12, 8), '#D9B27A', { o: [0, -4, 0], s: [1.3, .8, 1.2] }); hier(b.netz(), 306, 0, -92);
      const m = new T.Group(), k = new Bau().teil(rohr(2.4, 3.6, 11, 12), '#FFF6E4', { o: [0, 5.5, 0] }).teil(rohr(.2, 3, 3, 12), '#FF7A1A', { o: [0, 12.4, 0] }).teil(rbox(1.5, 2.6, .5, .3), '#8A5230', { o: [0, 1.4, 3.4] }).teil(kugel(.6), '#5EC8FF', { o: [0, 7, 2.9], s: [1, 1, .3] }).netz(), fl = new Bau(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; fl.teil(rbox(1.7, 6.5, .16, .05), i % 2 ? '#FF4F79' : '#FFD23F', { o: [Math.cos(a) * 4.4, Math.sin(a) * 4.4, 0], r: [0, 0, a - Math.PI / 2 + .0] }); } fl.teil(kugel(.7), '#2A2140'); const fn = fl.netz(); fn.position.set(0, 10.4, 3.6); m.add(k, fn); hier(m, -142, KR.gelaende(-142, -108) - .5, -108, .9); w.beweglich.push(t => { fn.rotation.z = t * .8; });
      const en = new Bau().teil(kugel(2.6, 16, 12), '#FFD23F', { s: [1, .75, 1.3] }).teil(kugel(1.6, 16, 12), '#FFD23F', { o: [0, 2.5, 1.7] }).teil(kugel(.7), '#FF7A1A', { o: [0, 2.3, 3.2], s: [1.2, .35, 1] }).teil(kugel(.28), '#2A2140', { o: [-.75, 3, 2.95], sch: 0 }).teil(kugel(.28), '#2A2140', { o: [.75, 3, 2.95], sch: 0 }).teil(kugel(1), '#FFD23F', { o: [0, .9, -3], s: [.8, .6, 1], r: [.6, 0, 0] }).netz(), tm = w.merk.teich; en.scale.setScalar(1.05); szene.add(en); w.beweglich.push(t => { en.position.set(tm.x - 11.5, w.WASSER + .7 + Math.sin(t * 1.6) * .2, tm.z + 1); en.rotation.set(Math.sin(t * 1.3) * .06, 1.5 + Math.sin(t * .3) * .5, Math.cos(t * 1.1) * .06); });
      const sf = (c, x, q, v) => { const s = new Bau().teil(kugel(3, 12, 8), c, { s: [1, .55, 2.2] }).teil(rohr(.15, .15, 9, 6), '#8A5230', { o: [0, 5, 0] }).teil(new T.ConeGeometry(3.6, 7.5, 3), '#FFF6E4', { o: [0, 5.8, 1.2], s: [.08, 1, 1] }).netz(); szene.add(s); w.beweglich.push(t => { const a = t * v; s.position.set(x + Math.cos(a) * 26, w.WASSER + .5 + Math.sin(t + x) * .3, q + Math.sin(a) * 40); s.rotation.set(0, -a, Math.sin(t * .9 + q) * .08); }); };
      sf('#FF7A1A', 345, 20, .06); sf('#17B9A6', 335, 130, -.05); sf('#FF4F79', -360, -60, .05);
    }
    D.ballons(szene, w, [[-30, 74, 60, '#FF7A1A', '#FFF6E4'], [170, 86, -60, '#17B9A6', '#FFD23F'], [-150, 80, -20, '#FF4F79', '#FFF6E4'], [120, 70, 110, '#FFD23F', '#FF4F79'], [-230, 92, 180, '#5EC8FF', '#FFF6E4']]);
    D.wolken(szene, w, rnd); D.schilder(szene, w, [[.75, -1], [2.05, 1], [27.5, -1], [13.6, 1], [22.4, 1], [8.7, 1]]); D.zwinker(szene, w); D.pfosten(szene, w, 'steg', '#8A5230'); D.podest(szene, w, -62, 1, 140);
  }
}
