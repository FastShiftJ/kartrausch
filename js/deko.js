'use strict';
/* Kulissenteile, die beide Strecken benutzen: Himmel, Meer, Bepflanzung, Startbogen, Tribünen, Röhren, Schilder, Podest */
{
  const T = THREE, { klemme, misch, weich, rauschen, Bau, rbox, kugel, rohr, kapsel } = KR, D = KR.deko = {};
  const hier = (szene, m, x, y, q, ry = 0, s = 1) => { m.position.set(x, y, q); m.rotation.y = ry; m.scale.setScalar(s); szene.add(m); return m; };
  D.hier = hier;

  // Himmelskugel: farben setzt a (Horizont), b (Mitte), c (Zenit); dazu malt Sonne, Sterne oder Polarlicht
  const SONNE = 'float d=max(0.,dot(n,normalize(vec3(-.55,.5,.45))));f+=vec3(1.,.8,.45)*(pow(d,220.)*1.3+pow(d,14.)*.22);';
  D.himmel = (szene, farben, dazu = SONNE) => {
    const himmel = new T.Mesh(new T.SphereGeometry(800, 24, 14), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', uniforms: { t: { value: 0 } }, fragmentShader: `uniform float t;varying vec3 p;void main(){float h=clamp(p.y,0.,1.);${farben}vec3 f=mix(a,b,smoothstep(0.,.16,h));f=mix(f,c,smoothstep(.12,.75,h));vec3 n=normalize(p);${dazu}gl_FragColor=vec4(f,1.);}` }));
    himmel.renderOrder = -10; szene.add(himmel); return himmel;
  };
  D.meer = (szene, w, f = ['vec3(.03,.50,.60)', 'vec3(.08,.68,.70)', 'vec3(.85,1.,.97)', 'vec3(.62,.87,.93)']) => {
    const m = new T.Mesh(new T.PlaneGeometry(1800, 1800, 1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 w;varying float e;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;vec4 v=viewMatrix*q;e=-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: `uniform float t;varying vec3 w;varying float e;void main(){vec2 p=w.xz*.16;float a=sin(p.x+t*.9+sin(p.y*1.3+t*.5)*1.4)+sin(p.y*1.15-t*.7+sin(p.x*.8-t*.35)*1.6);float n=smoothstep(1.25,1.5,a)*(1.-smoothstep(60.,260.,e));vec3 c=mix(${f[0]},${f[1]},a*.25+.5);c=mix(c,${f[2]},n*.65);c=mix(c,${f[3]},smoothstep(120.,640.,e));gl_FragColor=vec4(c,1.);}` }));
    m.position.y = w.WASSER; szene.add(m); return m;
  };

  // Gleiche Dinge an vielen Stellen: Einträge [x, y, z, Größe, Drehung, Farbe]
  D.setze = (szene, geo, liste, wind) => {
    if (!liste.length) return; // nach Gegend bündeln, damit unsichtbare Teile wegfallen
      const eimer = {}; for (const q of liste) (eimer[(q[0] > 0 ? 1 : 0) + (q[2] > 0 ? 2 : 0)] ||= []).push(q);
      for (const li of Object.values(eimer)) { const im = new T.InstancedMesh(geo, wind ? KR.windig : KR.matt, li.length), m = new T.Matrix4(), c = new T.Color(); li.forEach(([x, y, q, s, r, f], i) => { m.makeRotationY(r).scale(new T.Vector3(s, s, s)).setPosition(x, y, q); im.setMatrixAt(i, m); im.setColorAt(i, c.set(f || '#fff')); }); im.computeBoundingSphere(); szene.add(im); }
  };

  // Startbogen mit Ampel
  D.startbogen = (szene, w, f = ['#FF7A1A', '#FFF6E4', '#FFD23F']) => {
      const o = w.haupt.ort(0), b = new Bau(), hw = w.haupt.hw[0] + 2.4; for (const s of [-1, 1]) { b.teil(rohr(1, 1.2, 8.5, 12), f[0], { o: [0, 4.2, s * hw] }); for (let i = 0; i < 4; i++) b.teil(rohr(1.13, 1.16, .9, 12), f[1], { o: [0, 1.2 + i * 2, s * hw] }); b.teil(kugel(1.5, 12, 9), f[2], { o: [0, 9, s * hw] }); }
      b.teil(rbox(1.5, 3, hw * 2 + 1, .7), f[0], { o: [0, 9.2, 0] }); hier(szene, b.netz(), o.x, o.y, o.z);
      const schrift = KR.leinwand(1024, 128, (c, W, h) => { c.fillStyle = '#FFF6E4'; c.fillRect(0, 0, W, h); c.fillStyle = '#B63E00'; c.font = '900 92px "Lilita One","Arial Black",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('KARTRAUSCH', W / 2, h / 2 + 6, 900); });
      w.bannerNeu = () => { const c = schrift.image.getContext('2d'); c.fillStyle = '#FFF6E4'; c.fillRect(0, 0, 1024, 128); c.fillStyle = '#B63E00'; c.font = '92px "Lilita One","Arial Black",sans-serif'; c.fillText('KARTRAUSCH', 512, 70, 900); schrift.needsUpdate = true; };
      w.schriften.push(schrift); for (const s of [-1, 1]) hier(szene, new T.Mesh(new T.PlaneGeometry(17, 2.1), new T.MeshBasicMaterial({ map: schrift })), o.x + s * .8, o.y + 9.2, o.z, s * Math.PI / 2);
      const kasten = new Bau().teil(rbox(.6, 1.7, 5.4, .3), '#2A2140', { o: [0, 6.6, 0] }); hier(szene, kasten.netz(), o.x - .5, o.y, o.z);
      w.ampel = [-1.6, 0, 1.6].map(q => { const m = new T.Mesh(kugel(.62, 14, 10), new T.MeshBasicMaterial({ color: '#4A3B66' })); m.position.set(o.x - .9, o.y + 6.6, o.z + q); szene.add(m); return m; });
  };

  // Tribünen mit hüpfendem Publikum: orte = [x, z, Richtung]
  D.tribuenen = (szene, w, rnd, orte, f) => {
      const z = (a, c) => a + rnd() * (c - a), wahl = a => a[Math.floor(rnd() * a.length)], b = new Bau(), li = [[], []]; for (const [x0, zz, s] of orte) for (let r = 0; r < 4; r++) { const q = zz + s * r * 1.7, y = KR.gelaende(x0, zz) + .2 + r * .95; b.teil(rbox(28, 1.1, 1.8, .15), r % 2 ? f[0] : f[1], { o: [x0, y, q] }); for (let i = 0; i < 15; i++) li[(i + r) % 2].push([x0 - 13 + i * 1.86 + z(-.25, .25), y + 1.05, q, wahl(['#FF7A1A', '#FFD23F', '#FF4F79', '#5EC8FF', '#B77BFF', '#7CCB45'])]); }
      szene.add(b.netz()); const g = new Bau().teil(new T.CapsuleGeometry(.38, .5, 3, 8), '#FFFFFF').teil(kugel(.33, 7, 5), '#FFE0BD', { o: [0, .75, 0] }).geo();
      const ims = li.map(l => { const im = new T.InstancedMesh(g, KR.matt, l.length), m = new T.Matrix4(), c = new T.Color(); l.forEach(([x, y, q, f], i) => { im.setMatrixAt(i, m.makeTranslation(x, y, q)); im.setColorAt(i, c.set(f)); }); im.computeBoundingSphere(); szene.add(im); return im; });
      w.beweglich.push(t => { ims[0].position.y = Math.abs(Math.sin(t * 5)) * .35; ims[1].position.y = Math.abs(Math.cos(t * 5)) * .35; });
  };

  // Röhre über der Strecke mit Leuchtringen; f = [außen, außen, innen, innen]
  D.roehre = (szene, w, von, bis, f, nf) => {
      const H = w.haupt, b = new Bau(), n = 10, neon = new Bau(), [f1, f2, d1, d2] = f.map(c => new T.Color(c));
      const pkt = (s, a, r) => { const o = H.ort(s), R = o.hw + 1.2 + r; return [o.x - o.tz * Math.cos(a) * R, o.y - .4 + Math.sin(a) * R * .92, o.z + o.tx * Math.cos(a) * R]; };
      let k = 0; for (let s = von; s < bis; s += 4, k++) for (let i = 0; i < n; i++) { const a = Math.PI * i / n, e = Math.PI * (i + 1) / n, m = (a + e) / 2, nr = [Math.cos(m) * .3, Math.sin(m), .2]; b.viereck(pkt(s, a, .7), pkt(s, e, .7), pkt(s + 4, e, .7), pkt(s + 4, a, .7), (i + k) % 2 ? f1 : f2, nr); b.viereck(pkt(s, e, 0), pkt(s, a, 0), pkt(s + 4, a, 0), pkt(s + 4, e, 0), (i + (k >> 1)) % 2 ? d1 : d2, [0, 1, 0]); }
      szene.add(b.netz(KR.mattDoppel)); k = 0;
      for (let s = von + 6; s < bis - 3; s += 10, k++) { const c = new T.Color(nf[k % 4]); for (let i = 0; i < 16; i++) { const a = Math.PI * i / 16, e = Math.PI * (i + 1) / 16; neon.viereck(pkt(s, a, -.05), pkt(s, e, -.05), pkt(s + .6, e, -.05), pkt(s + .6, a, -.05), c); } }
      szene.add(neon.netz(new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })));
  };

  // Heißluftballons
  D.ballons = (szene, w, orte) => {
    for (const [x, y, q, c1, c2] of orte) {
      const b = new Bau(), n = 12; for (let i = 0; i < n; i++) b.teil(new T.SphereGeometry(7, 2, 10, i / n * Math.PI * 2, Math.PI * 2 / n), i % 2 ? c1 : c2, { s: [1, 1.15, 1] }); b.teil(rbox(2.2, 1.7, 2.2, .3), '#9A6236', { o: [0, -11, 0] }); for (const a of [-1, 1]) for (const e of [-1, 1]) b.teil(rohr(.06, .06, 4, 4), '#FFF6E4', { o: [a * 1.2, -8.6, e * 1.2] }); const m = b.netz(); szene.add(m); w.beweglich.push(t => { m.position.set(x + Math.sin(t * .05 + q) * 20, y + Math.sin(t * .4 + x) * 2, q + Math.cos(t * .04 + x) * 20); });
    }
  };

  D.wolken = (szene, w, rnd, farbe = '#FFFFFF', deck = .92) => {
      const z = (a, c) => a + rnd() * (c - a), b = new Bau(); for (let i = 0; i < 26; i++) { const a = z(0, 6.28), r = z(330, 620), x = Math.cos(a) * r, q = Math.sin(a) * r, y = z(90, 190); for (let k = 0; k < 5; k++) b.teil(kugel(z(12, 24), 8, 6), farbe, { o: [x + (k - 2) * 15, y + z(-4, 5) - Math.abs(k - 2) * 3, q + z(-7, 7)], s: [1.2, .62, 1], sch: .12 }); }
      const m = b.netz(new T.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: deck })); szene.add(m); w.beweglich.push(t => { m.rotation.y = t * .003; });
  };

  // Kurvenschilder und Werbebanden: werbung = [Streckenabschnitt, Seite]
  D.schilder = (szene, w, werbung) => {
      const H = w.haupt, tex = KR.leinwand(256, 128, c => { c.fillStyle = '#FFF6E4'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#FF7A1A'; for (let i = 0; i < 3; i++) { const x = 20 + i * 76; c.beginPath(); c.moveTo(x, 18); c.lineTo(x + 34, 18); c.lineTo(x + 66, 64); c.lineTo(x + 34, 110); c.lineTo(x, 110); c.lineTo(x + 32, 64); c.fill(); } }), mm = new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide }), g = new T.PlaneGeometry(5, 2.4), li = []; let letzte = -99;
      for (let i = 0; i < H.n; i += 3) if (Math.abs(H.kr[i]) > .0135 && i - letzte > 9 && (H.art[i] === 'land' || H.art[i] === 'eis')) { letzte = i; const re = H.kr[i] > 0, o = H.ort(i * H.st, (re ? -1 : 1) * (H.hw[i] + H.vg[i] + 2.2)); if (w.kurz.some(k => { const r = k.such(o.x, o.z); return Math.abs(r.d) < r.wand + 3 && !r.ausserhalb; })) continue; li.push([o, re]); }
      const im = new T.InstancedMesh(g, mm, li.length), m = new T.Matrix4(); li.forEach(([o, re], i) => { m.makeRotationY(o.w + Math.PI).scale(new T.Vector3(re ? 1 : -1, 1, 1)).setPosition(o.x, o.y + 2.2, o.z); im.setMatrixAt(i, m); }); im.computeBoundingSphere(); szene.add(im);
      const wt = KR.leinwand(1024, 160, (c, W, h) => { c.fillStyle = '#2A2140'; c.fillRect(0, 0, W, h); c.fillStyle = '#FF7A1A'; c.fillRect(0, h - 18, W, 18); c.fillStyle = '#FFF6E4'; c.font = '900 84px "Arial Black",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('Fast-Shift_J Studios', W / 2, h / 2 - 6, 940); });
      w.schriften.push(wt); const wm = new T.MeshBasicMaterial({ map: wt, side: T.DoubleSide }); for (const [t, s] of werbung) { const o = H.ort(H.sBei(t)); const q = H.ort(H.sBei(t), s * (o.hw + H.vg[o.i] + 1.8)); hier(szene, new T.Mesh(new T.PlaneGeometry(13, 2), wm), q.x, q.y + 1.9, q.z, o.w + (s > 0 ? 1 : -1) * Math.PI / 2); }
  };

  // Zwinkergesichter an den Abkürzungen
  D.zwinker = (szene, w) => {
    for (const k of w.kurz) { const o = k.ort(16, k.hw[5] + 2), b = new Bau().teil(rohr(.14, .14, 3, 6), '#8A5230', { o: [0, 1.5, 0] }).teil(kugel(1, 12, 9), '#FFD23F', { o: [0, 3.5, 0], s: [1, 1, .45] }).teil(kugel(.16), '#2A2140', { o: [-.32, 3.7, -.42], sch: 0 }).teil(rbox(.5, .12, .1, .04), '#2A2140', { o: [.32, 3.7, -.42], sch: 0 }).teil(new T.TorusGeometry(.42, .08, 6, 10, Math.PI), '#2A2140', { o: [0, 3.45, -.42], r: [0, 0, Math.PI], sch: 0 }); hier(szene, b.netz(), o.x, o.y, o.z, o.w); }
  };

  // Pfosten unter Stegen und Brücken
  D.pfosten = (szene, w, art, farbe, hoch = 7, dick = .4) => {
    const H = w.haupt, li = []; for (let i = 0; i < H.n; i += 5) if (H.art[i] === art) for (const s of [-1, 1]) li.push(H.ort(i * H.st, s * (H.hw[i] + .1))); const im = new T.InstancedMesh(rohr(dick, dick, hoch, 8), new T.MeshLambertMaterial({ color: farbe }), li.length), m = new T.Matrix4(); li.forEach((o, i) => im.setMatrixAt(i, m.makeTranslation(o.x, o.y - hoch / 2 + .2, o.z))); im.computeBoundingSphere(); szene.add(im);
  };

  // Siegerpodest
  D.podest = (szene, w, x0, y0, z0) => {
      const b = new Bau().teil(rohr(13, 14, .7, 32), '#FFF6E4', { o: [0, .2, 0] }).teil(rohr(11.6, 11.6, .1, 32), '#17B9A6', { o: [0, .6, 0], sch: 0 }), nr = [[0, 2.6, '#FF7A1A'], [-4.4, 1.7, '#FFD23F'], [4.4, 1.1, '#FF4F79']]; for (const [x, h, c] of nr) b.teil(rbox(4.1, h, 4.4, .25), c, { o: [x, .6 + h / 2, 0] });
      for (let i = 0; i < 7; i++) b.teil(rbox(3.4, 9, .4, .1), i % 2 ? '#FFF6E4' : '#FF7A1A', { o: [(i - 3) * 3.3, 5, -7 + Math.abs(i - 3) * .7], r: [0, -(i - 3) * .16, 0] }); hier(szene, b.netz(), x0, y0, z0);
      w.podest = { x: x0, y: y0, z: z0, platz: nr.map(([x, h]) => [x, .6 + h]) };
      nr.forEach(([x, h], i) => { const t = KR.leinwand(128, 128, c => { c.fillStyle = '#FFF6E4'; c.font = '900 104px "Arial Black",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, 64, 70); }); w.schriften.push(t); hier(szene, new T.Mesh(new T.PlaneGeometry(1.1, 1.1), new T.MeshBasicMaterial({ map: t, transparent: true })), x0 + x, y0 + .65 + h / 2, z0 + 2.23); });
  };

  // Zirkuszelt
  D.zelt = (szene, x, q, r, c1, c2, dreh) => {
      const b = new Bau(), n = 12; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, s = Math.PI * 2 / n; b.teil(new T.CylinderGeometry(r, r, r * .75, 2, 1, true, a, s), i % 2 ? c1 : c2, { o: [0, r * .37, 0] }).teil(new T.CylinderGeometry(.05, r * 1.15, r * .8, 2, 1, true, a, s), i % 2 ? c1 : c2, { o: [0, r * 1.14, 0] }); }
      b.teil(rohr(.08, .08, r * .5, 5), '#FFF6E4', { o: [0, r * 1.7, 0] }).teil(rbox(r * .35, r * .18, .06, .02), '#FFD23F', { o: [r * .18, r * 1.85, 0] }); hier(szene, b.netz(KR.mattDoppel), x, KR.gelaende(x, q) - .3, q, dreh);
  };

  // Weiche Schatten unter Bäumen und Büschen, ans Gelände angelegt: ein Zeichenaufruf je Viertel
  D.schatten = (szene, listen) => {
    const tex = KR.leinwand(64, 64, c => { const g = c.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(24,16,50,.5)'); g.addColorStop(.6, 'rgba(24,16,50,.3)'); g.addColorStop(1, 'rgba(24,16,50,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
    const mat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), geo = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), eimer = {}, G = KR.gelaende;
    for (const [liste, r] of listen) for (const [x, , z, s] of liste) (eimer[(x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)] ||= []).push([x + .5, z - .4, r * s]);
    const m = new T.Matrix4(), q = new T.Quaternion(), n = new T.Vector3(), oben = new T.Vector3(0, 1, 0);
    for (const li of Object.values(eimer)) { const im = new T.InstancedMesh(geo, mat, li.length); li.forEach(([x, z, r], i) => { n.set(G(x - 2, z) - G(x + 2, z), 4, G(x, z - 2) - G(x, z + 2)).normalize(); q.setFromUnitVectors(oben, n); im.setMatrixAt(i, m.compose(new T.Vector3(x, G(x, z) + .12, z), q, new T.Vector3(r * 2, 1, r * 2))); }); im.computeBoundingSphere(); im.renderOrder = 1; szene.add(im); }
  };
  // Kleinkram am Straßenrand (Grasbüschel, Blüten, Streusel): geben(x, z, Abstand, t, rnd) liefert [Sorte, Größe, Farbe] oder nichts
  D.rand = (szene, w, rnd, geos, menge, geben) => {
    const H = w.haupt, listen = geos.map(() => []);
    for (let i = 0; i < menge; i++) { const s = rnd() * w.L, k = Math.floor(s / H.st); if (H.art[k] !== 'land') continue; const se = rnd() < .5 ? -1 : 1, d = H.hw[k] + H.vg[k] + 1.4 + rnd() ** 1.6 * 13, o = H.ort(s, se * d); if (KR.abstand(o.x, o.z) < 1.2) continue; const y = KR.gelaende(o.x, o.z); if (y < -.4) continue; const e = geben(o.x, o.z, d, H.t[k], rnd); if (e) listen[e[0]].push([o.x, y - .04, o.z, e[1], rnd() * 6.3, e[2]]); }
    listen.forEach((l, i) => D.setze(szene, geos[i], l, true));
  };
}
