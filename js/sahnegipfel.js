'use strict';
/* Der Sahnegipfel: Eisberg bei Nacht mit Polarlicht, Waffelbrücke, Schneckenkurve unter sich selbst hindurch, Kristallhöhle und Eissee */
{
  const T = THREE, { misch, weich, rauschen, Bau, rbox, kugel, rohr, kapsel, punkt: p, deko: D } = KR;
  const VERLAUF = [
    p(-30, 186, 2, 9.5, 5, 'sahne'), p(75, 186, 2, 9.5, 5, 'sahne'), p(168, 172, 3, 9, 5, 'sahne'), p(228, 122, 5, 8.5, 5, 'minze'),
    p(236, 48, 8, 8.5, 5, 'minze'), p(176, 4, 12, 8.5, 5, 'minze'), p(98, 8, 15.5, 8, 5, 'minze'), p(52, -44, 19.5, 8, 5, 'erdbeer'), p(92, -98, 23.5, 8, 5, 'erdbeer'), p(170, -92, 27, 8, 5, 'erdbeer'),
    p(238, -126, 29.5, 8.5, 5, 'erdbeer'), p(226, -196, 30.5, 8.5, 5, 'sahne'), p(148, -214, 30, 8.5, 5, 'sahne'), p(70, -196, 27.5, 8.5, 5, 'sahne'), p(0, -150, 24.5, 8, 5, 'sahne'),
    p(-62, -114, 21.5, 7.5, .5, 'sahne', 'bruecke'), p(-108, -106, 20, 7.5, .5, 'sahne', 'bruecke'), p(-150, -108, 18.6, 7.5, .5, 'sahne', 'bruecke'), p(-202, -92, 16.4, 8, 4, 'blaubeer'), p(-232, -40, 13.6, 8, 4, 'blaubeer'), p(-196, 16, 10.6, 8, 4, 'blaubeer'), p(-134, 14, 8.4, 8, 4, 'blaubeer'), p(-106, -44, 6.8, 8, 4, 'blaubeer'),
    p(-108, -112, 5.6, 8, 4, 'blaubeer'), p(-134, -178, 3.4, 8, 3, 'schoko'), p(-196, -206, 1.6, 7.5, .4, 'schoko', 'steg'), p(-264, -186, 1.6, 7.5, .4, 'schoko', 'steg'), p(-302, -128, 2.4, 8, 3, 'schoko'),
    p(-306, -56, 3.4, 7.8, .5, 'eis', 'tunnel'), p(-300, 14, 3.4, 7.8, .5, 'eis', 'tunnel'), p(-290, 84, 2.8, 10, 5, 'eis', 'eis'), p(-246, 142, 2.2, 11, 5, 'eis', 'eis'), p(-180, 172, 2, 10.5, 5, 'eis', 'eis'), p(-112, 186, 2, 9.5, 5, 'sahne')];

  const eben = [[-20, 138, 24, 2.4], [70, 132, 22, 3]]; // Eiswagen, Siegerpodest
  const natur = (x, z) => {
    const rand = ((Math.abs(x + 30) / 330) ** 4 + (Math.abs(z + 8) / 250) ** 4) ** .25, kueste = 1 - weich(.9, 1.07, rand + (rauschen(x * .017 + 9, z * .017 + 4) - .5) * .2);
    const see = 1 - weich(.62, 1, Math.hypot((x + 226) / 92, (z + 212) / 62) + (rauschen(x * .04, z * .04) - .5) * .25);
    const gipfel = 34 * Math.exp(-((x - 130) ** 2 + (z + 150) ** 2) / 9000) + 14 * Math.exp(-((x - 150) ** 2 + (z + 40) ** 2) / 5000);
    return misch(-6, 3 + gipfel + rauschen(x * .014 + 2, z * .014 + 5) * 12 + rauschen(x * .05, z * .05) * 3, Math.min(kueste, 1 - see));
  };

  KR.STRECKEN.push({
    id: 'sahne', name: 'Sahnegipfel', satz: 'Eisberg bei Nacht, glatt und verschlungen.', punkte: VERLAUF, eben, natur, sanft: true, raster: { X0: -390, Z0: -300, NX: 138, NZ: 112 }, grund: 'sahne', lied: 'sahne',
    farben: ['#E9B872', '#6B3F28', '#B98AA8'], bande: ['#FF7A1A', '#FFF6E4', '#FF6FA5', '#FFF6E4'], gelaender: ['#FF7A1A', '#FFF6E4'],
    belag: { strasse: ['#5D5790', '#645E99'], steg: ['#E8B46C', '#DCA35A'], tunnel: '#3E4C94', schlamm: ['#FFF3F8', '#F6DCE8'], rand: ['#FF7A1A', '#FFF6E4'], eis: ['#9CDCF5', '#8BD0EE'] },
    stimmung: { nebel: '#8E86C9', nah: 120, fern: 620, himmel: '#C9D2FF', boden: '#E79BC0', hell: 1.75, sonne: '#FFE3F0', kraft: 1.9, richtung: [40, 60, 50] },
    kurz: [
      ['Gipfelgrat', 9.62, 12.05, [[214, -152, 30.4], [184, -186, 30.6]], 3.8, .6, 'sahne', 'strasse', .35],
      ['Sahnerutsche', 17.75, 20.75, [[-184, -72, 15.8], [-160, -44, 13], [-146, -14, 10.2]], 5, 1.5, 'sahne', 'schlamm', 0],
      ['Keksschollen', 23.35, 27.25, [[-138, -146, 4], [-184, -146, 3], [-236, -136, 2.4], [-278, -122, 2.6]], 4, .5, 'schoko', 'strasse', .3]],
    spruenge({ haupt, kurz, luecke, rampe }) {
      const s = luecke(haupt, haupt.sBei(25.45), 13); rampe(haupt, s - 9.4, 9.4, 2.1, 0, 15);
      rampe(haupt, haupt.sBei(13.6), 8, 1.7, 0, 6.5);
      rampe(haupt, haupt.sBei(4.7), 8, 1.6, -4, 5);
      rampe(haupt, haupt.sBei(27.35), 8, 1.6, 3.6, 5);
      const k = kurz[2], sK = luecke(k, k.len * .5, 11); rampe(k, sK - 8, 8, 2, 0, 9);
      kurz[1].hell = true; return {};
    },
    dinge: {
      wuerfel: [1.6, 4.25, 7.5, 11.2, 14.55, 19.4, 23.55, 27.05, 31.6], wuerfelKurz: [[0, .5, 0], [1, .5, -1.8], [1, .5, 1.8], [2, .5, 0]],
      muenzen: [[.5, -4, 6, 0], [2.7, 4, 6, 0], [5.1, -4, 6, .2], [6.6, 3.5, 6, 0], [8.4, 4, 6, 0], [10.6, 4, 6, 0], [13, -3.5, 6, .3], [15.4, 0, 6, 0], [18.4, 3.5, 6, 0], [20.9, 3.5, 6, 0], [24.6, 0, 5, 0], [28.6, -3, 7, 0], [30.6, 5, 6, 0], [33.2, -4, 6, 0]],
      felder: [[1.05, 5], [3.3, -4.5], [6.05, 4], [8.95, -4], [12.5, 4], [19.95, -4], [22.55, 3.5], [25.25, 0], [28.1, 3.5], [32.6, 0]], felderKurz: [[1, .2, 0]]
    },
    kulisse
  });

  const POLARLICHT = `vec3 g=fract(floor(n*190.)*vec3(.1031,.1030,.0973));g+=dot(g,g.yzx+33.33);float st=fract((g.x+g.y)*g.z);f+=vec3(1.,.96,.9)*step(.9972,st)*smoothstep(.08,.4,n.y)*(.55+.45*sin(t*2.+st*900.));
    float w1=atan(n.x,-n.z),q=n.y-.30-.07*sin(w1*3.+t*.10)-.035*sin(w1*7.-t*.16);float vor=smoothstep(-.02,.03,q)*exp(-max(q,0.)*6.5)*(.55+.45*sin(w1*26.+sin(w1*9.+t*.4)*2.+t*.7));f+=mix(vec3(.18,1.,.72),vec3(.85,.35,1.),clamp(q*4.,0.,1.))*max(vor,0.)*.62*smoothstep(-1.,.4,-n.z+.5);`;

  function kulisse(szene, w) {
    const rnd = KR.wuerfel(41), H = w.haupt, z = (a, b) => a + rnd() * (b - a), wahl = a => a[Math.floor(rnd() * a.length)], hier = (...a) => D.hier(szene, ...a), setze = (...a) => D.setze(szene, ...a), G = KR.gelaende, licht = (...a) => w.lichter.push(a);
    w.himmel = D.himmel(szene, 'vec3 a=vec3(1.,.62,.66),b=vec3(.50,.36,.74),c=vec3(.10,.09,.34);', POLARLICHT); w.meer = D.meer(szene, w, ['vec3(.25,.12,.07)', 'vec3(.36,.18,.10)', 'vec3(.62,.38,.24)', 'vec3(.50,.36,.52)']);
    // Keksmond mit Biss
    { const b = new Bau().teil(kugel(38, 24, 16), '#F3CE8C', { s: [1, 1, .3], sch: .1 }); for (const [x, y, r] of [[-12, 10, 5], [9, 17, 4], [14, -4, 6], [-5, -14, 5], [-20, -6, 4], [3, 3, 3.5], [-14, 24, 3]]) b.teil(kugel(r, 10, 8), '#7A4A2C', { o: [x, y, 10.5], s: [1, 1, .4], sch: 0 }); const m = b.netz(new T.MeshBasicMaterial({ vertexColors: true, fog: false })); m.lookAt(260, -190, 420); hier(m, -300, 260, -470); m.lookAt(0, 20, 0); }

    // Bauteile für Instanzen
    const eisbaum = kugeln => { const b = new Bau().teil(new T.ConeGeometry(.95, 3.1, 9, 1, true), '#E0A458', { o: [0, 1.5, 0], r: [Math.PI, 0, 0], sch: .3 }).teil(rohr(1, .92, .3, 9), '#C98A42', { o: [0, 3.05, 0] }); kugeln.forEach((c, i) => b.teil(kugel(1.28 - i * .2, 10, 6), c, { o: [Math.sin(i * 2.4) * .16, 3.7 + i * 1.24, Math.cos(i * 2.4) * .12], s: [1, .9, 1], sch: .25 }).teil(new T.TorusGeometry(1.1 - i * .18, .2, 4, 10), c, { o: [Math.sin(i * 2.4) * .16, 3.25 + i * 1.22, 0], r: [1.57, 0, 0], sch: 0 })); return b.teil(kugel(.3, 7, 5), '#E5262B', { o: [.1, 3.75 + kugeln.length * 1.15, 0] }).geo(); };
    const tanne = new Bau().teil(rohr(.25, .35, 1.4, 5), '#6B4A3A', { o: [0, .6, 0] }); for (let i = 0; i < 4; i++) tanne.teil(new T.ConeGeometry(1.9 - i * .38, 1.9, 8, 1, i > 0), '#3E7F86', { o: [0, 1.9 + i * 1.12, 0], sch: .5 }).teil(new T.ConeGeometry(1.32 - i * .28, 1.05, 8, 1, true), '#FFFFFF', { o: [0, 2.36 + i * 1.12, 0], sch: .12 });
    const lutscher = c => { const b = new Bau().teil(rohr(.11, .13, 4.2, 7), '#FFFFFF', { o: [0, 2.1, 0], sch: .1 }).teil(rohr(.95, .95, .36, 16), c, { o: [0, 4.7, 0], r: [1.57, 0, 0], sch: 0 }); for (const q of [-1, 1]) for (let i = 0; i < 15; i++) { const a = i * .66, r = .08 + i * .055; b.teil(kugel(.125, 5, 3), '#FFFFFF', { o: [Math.cos(a) * r, 4.7 + Math.sin(a) * r, q * .18], s: [1.2, 1.2, .5], sch: 0 }); } return b.geo(); };
    const kristall = new Bau(); for (const [x, q, h, r, n] of [[0, 0, 3.6, .7, 0], [.9, .3, 2.3, .5, .35], [-.8, .4, 2.6, .5, -.3], [.2, -.8, 1.8, .45, .1], [-.5, -.6, 1.3, .38, -.5]]) kristall.teil(new T.CylinderGeometry(0, r, h * .45, 6), '#FFFFFF', { o: [x - n * h * .8, h * .78, q], r: [0, 0, n], sch: 0 }).teil(rohr(r, r * .7, h * .6, 6), '#D6E6FF', { o: [x - n * h * .3, h * .28, q], r: [0, 0, n], sch: .3 });
    const keks = new Bau().teil(kugel(1.2, 10, 7), '#C98A4E', { s: [1.2, .7, 1], sch: .35 }).teil(kugel(.22, 6, 5), '#5A3420', { o: [.5, .6, .6], sch: 0 }).teil(kugel(.26, 6, 5), '#5A3420', { o: [-.5, .55, .55], sch: 0 }).teil(kugel(.2, 6, 5), '#5A3420', { o: [0, .8, -.2], sch: 0 }).geo();
    const roellchen = new Bau().teil(rohr(.5, .5, 4.6, 12), '#E8B46C', { o: [0, 2, 0], sch: .3 }).teil(rohr(.36, .36, 4.7, 7), '#6B3F28', { o: [0, 2, 0], sch: 0 }); for (let i = 0; i < 6; i++) roellchen.teil(new T.TorusGeometry(.5, .06, 4, 10), '#B97A3A', { o: [0, .2 + i * .75, 0], r: [1.45, .15, 0], sch: 0 });

    const L = { a: [], b: [], c: [], tanne: [], kristall: [], keks: [], rolle: [] }, frei = [[-20, 138, 24], [70, 132, 27], [140, -152, 24]];
    for (let i = 0; i < 1450; i++) {
      const x = z(-370, 280), q = z(-255, 235), h = G(x, q); if (h < -.5) continue; const ab = KR.abstand(x, q); if (ab < 5 || ab > 58 || frei.some(f => Math.hypot(x - f[0], q - f[1]) < f[2])) continue; const hang = Math.abs(G(x + 3, q) - G(x - 3, q)) + Math.abs(G(x, q + 3) - G(x, q - 3)); if (hang > 7) continue;
      const t = H.t[H.such(x, q).i], r = rnd(), e = [x, h - .25, q, z(.8, 1.55), z(0, 6)];
      if (h < 1) { if (r < .3) L.rolle.push([x, h - .3, q, z(.8, 1.4), z(0, 6)]); else if (r < .55) L.keks.push(e); }
      else if (t > 26.6 && t < 33) { if (r < .22) { L.kristall.push([x, h - .3, q, z(.7, 1.6), z(0, 6), wahl(['#8FE3FF', '#C9A8FF', '#A8FFE6', '#FFB3E0'])]); if (rnd() < .5) licht(x, h + 1.4, q, '#7FD4FF', 5); } else if (r < .5) L.tanne.push(e); }
      else if (r < .3) L.tanne.push(e); else if (r < .56) L[t < 7 ? 'b' : t < 13 ? 'a' : wahl(['a', 'b', 'c'])].push(e); else if (r < .62) L.keks.push([x, h - .1, q, z(.7, 1.8), z(0, 6)]); else if (r < .67) L.rolle.push(e);
    }
    setze(eisbaum(['#FF8FB4', '#FFF3DC']), L.a); setze(eisbaum(['#9FE8C9', '#FFF3DC', '#FF8FB4']), L.b); setze(eisbaum(['#8E9BF2', '#FFC2DA']), L.c); setze(tanne.geo(), L.tanne, true); setze(kristall.geo(), L.kristall); setze(keks, L.keks); setze(roellchen.geo(), L.rolle);
    D.schatten(szene, [[L.a, 1.7], [L.b, 1.8], [L.c, 1.7], [L.tanne, 2.3], [L.keks, 1.6], [L.rolle, 1]]);
    // Bunte Streusel und Schneehäufchen am Straßenrand
    D.rand(szene, w, rnd, [rohr(.1, .1, .62, 5).rotateZ(1.4).translate(0, .1, 0), kugel(.5, 8, 5).scale(1.3, .5, 1)].map(g => new Bau().teil(g, '#FFFFFF', { sch: .1 }).geo()), 1500, (x, q, d, t, r) => r() < .72 ? [0, .8 + r() * .8, ['#FF7A1A', '#FFD23F', '#FF4F79', '#19C9B4', '#6E8BFF'][Math.floor(r() * 5)]] : [1, .7 + r() * 1.3, '#FFFFFF']);

    // Lutscher-Laternen
    { const farben = [['#FF4F79', '#FF7FA0'], ['#FF7A1A', '#FFB45E'], ['#19C9B4', '#6BF5DE']], li = [[], [], []]; let k = 0; for (let s = 24; s < w.L - 20; s += 31, k++) { const i = H.idx(Math.round(s / H.st)); if (H.art[i] !== 'land' && H.art[i] !== 'eis') continue; const se = k % 2 ? 1 : -1, o = H.ort(s, se * (H.hw[i] + H.vg[i] + 2.1)); if (KR.abstand(o.x, o.z) < 1.4) continue; li[k % 3].push([o.x, G(o.x, o.z) - .2, o.z, 1.15, o.w]); licht(o.x, G(o.x, o.z) + 5.2, o.z, farben[k % 3][1], 11); } li.forEach((l, i) => setze(lutscher(farben[i][0]), l)); }

    D.startbogen(szene, w, ['#FF7A1A', '#FFF6E4', '#FF6FA5']); D.tribuenen(szene, w, rnd, [[-85, 170.5, -1], [-38, 170.5, -1], [28, 202.5, 1], [-60, 202.5, 1]], ['#FFF6E4', '#FF6FA5']);
    // Glühbirnenketten über der Zielgeraden und der Waffelbrücke
    const kette = (s, hoch, farben) => { const o = H.ort(s), R = o.hw + 2.2; for (let i = 0; i <= 18; i++) { const q = i / 9 - 1; licht(o.x - o.tz * q * R, o.y + hoch - (1 - q * q) * 1.6, o.z + o.tx * q * R, farben[i % farben.length], 1.7); } return [o, R]; }, mast = new Bau();
    for (const [s, hoch, an] of [[-46, 9, 1], [-24, 9, 1], [26, 9, 1], [52, 9, 1], [80, 9, 1], [H.sBei(15.1), 8, 0], [H.sBei(15.55), 8, 0], [H.sBei(16), 8, 0], [H.sBei(16.45), 8, 0], [H.sBei(16.9), 8, 0]]) { const [o, R] = kette(s, hoch, ['#FFD98A', '#FF9FBE', '#9BF5E4']); for (const q of [-1, 1]) mast.teil(rohr(.12, .16, hoch + 1.5, 6), an ? '#FF7A1A' : '#FFF6E4', { o: [o.x - o.tz * q * R, o.y + hoch / 2 - .7, o.z + o.tx * q * R], sch: 0 }); } szene.add(mast.netz());

    // Waffelbrücke: Pfeiler aus Waffelröllchen und Bogen darunter; Pfosten im Schokosee
    { const b = new Bau(); for (const t of [14.72, 15.35, 16.75, 17.35]) for (const q of [-1, 1]) { const o = H.ort(H.sBei(t), q * 5), g = G(o.x, o.z); if (o.y - g < 1.5) continue; b.teil(rohr(1, 1.15, o.y - g + 1, 12), '#E8B46C', { o: [o.x, (o.y + g) / 2 - .6, o.z], sch: .3 }); for (let y = g + 1; y < o.y - .5; y += 1.7) b.teil(new T.TorusGeometry(1.08, .13, 6, 14), '#B97A3A', { o: [o.x, y, o.z], r: [1.57, 0, 0], sch: 0 }); }
      const v = H.sBei(14.5), e = H.sBei(17.5); for (let s = v; s < e; s += 3) { const A = H.ort(s), B = H.ort(s + 3); if (H.art[A.i] !== 'bruecke') continue; for (const q of [-1, 1]) { const f = (o, y) => [o.x - o.tz * q * (o.hw + .2), o.y + y, o.z + o.tx * q * (o.hw + .2)]; b.viereck(f(A, -1), f(B, -1), f(B, .1), f(A, .1), new T.Color('#C98A42'), [-A.tz * q, 0, A.tx * q]); } const u = (o, q) => [o.x - o.tz * q * o.hw, o.y - 1, o.z + o.tx * q * o.hw]; b.viereck(u(A, 1), u(B, 1), u(B, -1), u(A, -1), new T.Color('#A86E34'), [0, -1, 0]); }
      szene.add(b.netz(KR.mattDoppel)); D.pfosten(szene, w, 'steg', '#E8B46C', 7, .5); }

    // Kristallhöhle
    { const von = H.sBei(27.6), bis = H.sBei(29.4); D.roehre(szene, w, von, bis, ['#7FC4F2', '#B5E2FF', '#2A3C8C', '#364CA8'], ['#7FE6FF', '#C98BFF', '#FF8FD0', '#8BFFD9']); const li = [], geo = kristall.geo();
      for (let s = von + 9; s < bis - 4; s += 7) for (const q of [-1, 1]) if (rnd() < .8) { const o = H.ort(s, q * (H.hw[H.idx(Math.round(s / H.st))] + .9)); li.push([o.x, o.y - .3, o.z, z(.45, .75), z(0, 6), wahl(['#8FE3FF', '#D9A8FF', '#A8FFE6'])]); licht(o.x, o.y + .9, o.z, wahl(['#59C8FF', '#B87BFF', '#5CF2CF']), 4.5); }
      for (const s of [von, bis]) { const o = H.ort(s), R = o.hw + 2.4; for (let i = 0; i < 13; i++) { const a = Math.PI * i / 12, x = -Math.cos(a) * R, y = Math.sin(a) * R * .95; li.push([o.x + o.tz * x, o.y + y - 1.2, o.z - o.tx * x, z(.9, 1.7), z(0, 6), wahl(['#8FE3FF', '#D9A8FF', '#E9F6FF'])]); if (i % 3 === 0) licht(o.x + o.tz * x, o.y + y + 1, o.z - o.tx * x, '#7FD4FF', 7); } } setze(geo, li); }

    // Softeismaschine auf dem Gipfel, dreht ihre Haube
    { const g = new T.Group(), b = new Bau().teil(rbox(17, 20, 13, 2.4), '#FF7A1A', { o: [0, 10, 0] }).teil(rbox(14, 9, 1.4, .7), '#FFF6E4', { o: [0, 13.5, 6.4] }).teil(rbox(18.5, 2.4, 14.5, 1), '#FFF6E4', { o: [0, 20.4, 0] }).teil(rohr(1.1, 1.5, 3, 12), '#C6CED8', { o: [0, 9, 8.2] }).teil(rbox(9, .8, 6, .3), '#C6CED8', { o: [0, 1.6, 8.6] }).teil(new T.ConeGeometry(2.3, 5.4, 14), '#E0A458', { o: [0, 2.6, 9], r: [Math.PI, 0, 0] }); for (const s of [-1, 1]) b.teil(kugel(1.25, 14, 11), '#FFFFFF', { o: [s * 3, 14.6, 7], s: [1, 1.2, .5], sch: 0 }).teil(kugel(.62, 10, 8), '#2A2140', { o: [s * 2.8, 14.5, 7.55], s: [1, 1.2, .5], sch: 0 }); b.teil(new T.TorusGeometry(1.9, .32, 7, 14, Math.PI), '#2A2140', { o: [0, 12.4, 7.2], r: [0, 0, Math.PI], sch: 0 }); for (let i = 0; i < 4; i++) b.teil(new T.TorusGeometry(1.9 - i * .42, .72 - i * .1, 8, 16), '#FFF3DC', { o: [0, 5.4 + i * .85, 9], r: [1.57, 0, 0], sch: .1 }); g.add(b.netz(KR.glanz));
      const h = new Bau(); for (let i = 0; i < 7; i++) h.teil(new T.TorusGeometry(6.4 - i * .95, 2 - i * .2, 10, 24), i % 2 ? '#FF9FC0' : '#FFF3F8', { o: [Math.sin(i * 1.4) * .4, 22.6 + i * 2.1, Math.cos(i * 1.4) * .4], r: [1.57 + .08, 0, 0], sch: .12 }); h.teil(new T.ConeGeometry(1.4, 3.4, 12), '#FFF3F8', { o: [0, 37.6, 0], sch: .1 }).teil(kugel(1.5, 14, 11), '#E5262B', { o: [0, 40, 0] }); const hn = h.netz(KR.glanz); g.add(hn); const y = G(140, -152) - 1; hier(g, 140, y, -152, .35); w.beweglich.push(t => { hn.rotation.y = t * .5; }); for (let i = 0; i < 10; i++) licht(140 + Math.cos(i * .628) * 10.5, y + 21.6, -152 + Math.sin(i * .628) * 9, i % 2 ? '#FFD98A' : '#FF9FBE', 5); licht(140, y + 40, -152, '#FF6B6B', 16); }

    // Eiswagen an der Zielgeraden
    { const b = new Bau().teil(rbox(13, 6.4, 6, 1.1), '#FFF6E4', { o: [0, 5, 0] }).teil(rbox(4, 4.4, 5.6, 1), '#FF6FA5', { o: [8, 4, 0] }).teil(rbox(1, 2.2, 4.4, .3), '#BDEFFF', { o: [9.8, 4.9, 0], sch: 0 }).teil(rbox(13.4, 1.2, 6.3, .5), '#FF6FA5', { o: [0, 2.6, 0] }).teil(rbox(7, 2.6, .5, .2), '#5A3A78', { o: [-1, 5.7, 3], sch: 0 }).teil(rbox(8, .5, 1.5, .2), '#E8B46C', { o: [-1, 4.3, 3.7] }); for (const x of [-4, 7]) for (const q of [-2.8, 2.8]) b.teil(rohr(1.35, 1.35, .9, 16), '#2A2638', { o: [x, 1.35, q], r: [1.57, 0, 0], sch: 0 }).teil(rohr(.6, .6, 1, 12), '#FFD23F', { o: [x, 1.35, q], r: [1.57, 0, 0], sch: 0 }); for (let i = 0; i < 8; i++) b.teil(rbox(1.05, .3, 2.4, .1), i % 2 ? '#FF7A1A' : '#FFF6E4', { o: [-4.7 + i * 1.05, 7.5, 4], r: [.45, 0, 0], sch: 0 }); b.teil(new T.ConeGeometry(1.5, 4, 12), '#E0A458', { o: [-1, 9.6, 0], r: [Math.PI, 0, 0] }).teil(kugel(1.8, 14, 10), '#FF8FB4', { o: [-1, 12.2, 0] }).teil(kugel(1.4, 14, 10), '#9FE8C9', { o: [-1, 14.3, 0] }).teil(kugel(.45), '#E5262B', { o: [-1, 15.9, 0] }); hier(b.netz(), -20, G(-20, 138) - .1, 138, 0, 1.25); for (let i = 0; i < 9; i++) licht(-31 + i * 2.6, G(-20, 138) + 8.8, 143.2, i % 2 ? '#FFD98A' : '#FF9FBE', 2.4); }

    // Seilbahn zum Gipfel
    { const A = [18, 104], B = [118, -166], y = f => { let h = 0; for (const e of [-.06, 0, .06]) { const q = Math.min(1, Math.max(0, f + e)); h = Math.max(h, G(misch(A[0], B[0], q), misch(A[1], B[1], q))); } return h; }, seil = [], b = new Bau(), n = 6; for (let i = 0; i <= n; i++) { const f = i / n, x = misch(A[0], B[0], f), q = misch(A[1], B[1], f), g = G(x, q), o = KR.abstand(x, q) < 3 ? null : g; seil.push(misch(misch(G(...A), G(...B), f), y(f), .7) + 17); if (o !== null) b.teil(rohr(.4, .7, seil[i] - g + 1, 8), '#FFF6E4', { o: [x, (seil[i] + g) / 2, q] }).teil(rbox(7, .7, .7, .2), '#FF7A1A', { o: [x, seil[i], q], r: [0, -Math.atan2(B[1] - A[1], B[0] - A[0]) + 1.57, 0] }); }
      const hoehe = f => { const k = Math.min(n - 1, Math.floor(f * n)), r = f * n - k; return misch(seil[k], seil[k + 1], r) - Math.sin(r * Math.PI) * 1.2; }, dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz), sx = -dz / l * 3, sz = dx / l * 3, po = []; for (const s of [-1, 1]) for (let i = 0; i < 48; i++) for (const k of [i, i + 1]) po.push(A[0] + dx * k / 48 + sx * s, hoehe(k / 48), A[1] + dz * k / 48 + sz * s); const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(po, 3)); szene.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: '#3A2F66' })), b.netz());
      const farben = ['#FF7A1A', '#19C9B4', '#FF6FA5', '#FFD23F'].map(c => new Bau().teil(rbox(3.4, 2.8, 2.8, .7), c, { o: [0, -3.4, 0] }).teil(rbox(3.5, 1.1, 2.4, .3), '#BDEFFF', { o: [0, -3, 0], sch: 0 }).teil(rohr(.08, .08, 2, 5), '#FFF6E4', { o: [0, -1, 0], sch: 0 }).teil(kugel(1.4, 12, 6), '#FFFFFF', { o: [0, -2, 0], s: [1.15, .35, .95], sch: 0 }).geo()), go = Array.from({ length: 8 }, (_, i) => { const m = new T.Mesh(farben[i % 4], KR.matt); m.rotation.y = -Math.atan2(dz, dx); szene.add(m); return m; });
      w.beweglich.push(t => go.forEach((m, i) => { const u = (t * .012 + i / 8) % 1, s = u < .5 ? 1 : -1, f = u < .5 ? u * 2 : 2 - u * 2; m.position.set(A[0] + dx * f + sx * s, hoehe(f), A[1] + dz * f + sz * s); m.rotation.z = Math.sin(t * .9 + i) * .05; })); }

    // Pinguine am Eissee, hüpfen im Takt
    { const b = new Bau().teil(kugel(.6, 10, 7), '#2F3558', { o: [0, .75, 0], s: [1, 1.25, .95], sch: .15 }).teil(kugel(.48, 9, 6), '#FFFFFF', { o: [0, .7, .2], s: [.9, 1.15, .85], sch: 0 }).teil(new T.ConeGeometry(.12, .3, 7), '#FF7A1A', { o: [0, 1.15, .68], r: [1.57, 0, 0], sch: 0 }); for (const s of [-1, 1]) b.teil(kugel(.1, 5, 4), '#FFFFFF', { o: [s * .2, 1.28, .47], sch: 0 }).teil(kugel(.055, 5, 3), '#1E1A2B', { o: [s * .2, 1.28, .55], sch: 0 }).teil(kugel(.2, 6, 4), '#FF7A1A', { o: [s * .25, .05, .2], s: [1, .4, 1.5], sch: 0 }).teil(kugel(.3, 6, 4), '#2F3558', { o: [s * .62, .8, 0], s: [.3, 1, .6], r: [0, 0, s * .5], sch: 0 }); b.teil(new T.TorusGeometry(.42, .11, 5, 10), '#FF4F79', { o: [0, 1.02, .02], r: [1.5, 0, 0], sch: 0 });
      const li = [[], []]; for (let i = 0, n = 0; i < 400 && n < 46; i++) { const s = misch(H.sBei(29.9), H.sBei(33), rnd()), k = H.idx(Math.round(s / H.st)), se = rnd() < .5 ? -1 : 1, o = H.ort(s, se * (H.hw[k] + H.vg[k] + z(2, 6))); if (KR.abstand(o.x, o.z) < 1.5 || G(o.x, o.z) < 0) continue; li[n++ % 2].push([o.x, G(o.x, o.z), o.z, z(.9, 1.35), o.w + (se > 0 ? 1 : -1) * Math.PI / 2 * -1 + Math.PI + z(-.4, .4)]); }
      const geo = b.geo(), ims = li.map(l => { const im = new T.InstancedMesh(geo, KR.matt, l.length), m = new T.Matrix4(); l.forEach(([x, y, q, s, r], i) => im.setMatrixAt(i, m.makeRotationY(r).scale(new T.Vector3(s, s, s)).setPosition(x, y, q))); im.computeBoundingSphere(); szene.add(im); return im; }); w.beweglich.push(t => { ims[0].position.y = Math.max(0, Math.sin(t * 6)) * .45; ims[1].position.y = Math.max(0, Math.sin(t * 6 + 2.6)) * .45; }); }

    // Ferne Eisbecher-Berge rund um die Insel
    { const b = new Bau(); [[-560, -260, 1.3, '#FF9FC0'], [-420, 330, 1, '#9FE8C9'], [-120, -520, 1.5, '#A9B4FF'], [230, -480, 1.2, '#FFE3B0'], [480, -180, 1.4, '#FF9FC0'], [470, 190, 1, '#A9B4FF'], [120, 460, 1.2, '#9FE8C9'], [-220, 480, 1.1, '#FFE3B0']].forEach(([x, q, s, c], i) => { for (const [a, e, r, y] of [[0, 0, 70, 20], [-58, 20, 52, 8], [54, -14, 48, 6]]) b.teil(kugel(r * s, 16, 10), c, { o: [x + a * s, y * s - 14, q + e * s], s: [1, .95, 1], sch: .3 }); b.teil(kugel(72 * s, 16, 8), '#6B3F28', { o: [x, 40 * s - 14, q], s: [.86, .72, .86], sch: .2 }).teil(kugel(11 * s, 10, 8), '#E5262B', { o: [x, 98 * s - 14, q] }).teil(rohr(5 * s, 5 * s, 80 * s, 10), '#E8B46C', { o: [x + 34 * s, 84 * s - 14, q + 4], r: [0, 0, -.35 + i % 3 * .1] }); }); szene.add(b.netz()); }
    D.ballons(szene, w, [[-30, 84, 40, '#FF7A1A', '#FFF6E4'], [-170, 78, 60, '#19C9B4', '#FF9FC0'], [40, 90, -240, '#FF6FA5', '#FFF6E4'], [-230, 82, -110, '#FFD23F', '#FF7A1A']]);
    D.wolken(szene, w, rnd, '#B9A3E0', .75); D.schilder(szene, w, [[.75, -1], [2.05, 1], [33.4, -1], [8.4, 1], [13.1, 1], [20.4, -1]]); D.zwinker(szene, w); D.podest(szene, w, 70, 3, 132);

    // Schneefall: Flocken bleiben rund um die Kamera, gerechnet auf der Grafikkarte
    { const n = 900, po = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) po[i] = rnd() * 60; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(po, 3));
      const mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, h: { value: 800 } }, vertexShader: 'uniform float t,h;varying float a;void main(){vec3 q=position;q.y-=t*(2.2+fract(q.x*7.)*1.6);q.x+=sin(t*.7+q.z)*1.2;vec3 r=mod(q-cameraPosition,60.)-30.;vec4 p=viewMatrix*vec4(cameraPosition+r,1.);a=smoothstep(30.,18.,length(r))*smoothstep(.6,3.,-p.z);gl_Position=projectionMatrix*p;gl_PointSize=min(26.,(.09+fract(position.z*3.)*.09)*h/max(.5,-p.z));}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.98,1.,a*.85*smoothstep(1.,.3,d));}' }), m = new T.Points(g, mat); m.frustumCulled = false; m.renderOrder = 5; szene.add(m); w.schnee = mat; w.beweglich.push(t => { mat.uniforms.t.value = t; }); }
  }
}
