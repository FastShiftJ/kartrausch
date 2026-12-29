'use strict';
/* Kartrausch – Fast-Shift_J Studios
   Basis: Mathe-Helfer, Geometrie-Baukasten, Texturen */
const KR = {};
{
  const T = THREE;
  KR.klemme = (v, a, b) => v < a ? a : v > b ? b : v;
  KR.misch = (a, b, t) => a + (b - a) * t;
  KR.weich = (a, b, v) => { const t = KR.klemme((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  KR.winkel = a => { a = (a + Math.PI) % (Math.PI * 2); return a < 0 ? a + Math.PI : a - Math.PI; };
  KR.zufall = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
  // Zufall mit Startwert: die Welt sieht bei jedem Laden gleich aus
  KR.wuerfel = saat => () => { saat = (saat + 0x6D2B79F5) | 0; let t = Math.imul(saat ^ saat >>> 15, 1 | saat); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

  // Sanftes Rauschen für Hügel
  const h2 = (x, z) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
  KR.rauschen = (x, z) => {
    const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz, u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    return KR.misch(KR.misch(h2(ix, iz), h2(ix + 1, iz), u), KR.misch(h2(ix, iz + 1), h2(ix + 1, iz + 1), u), v);
  };

  // Abgerundeter Quader
  KR.rbox = (w, h, d, r) => {
    r = Math.min(r, w / 2, h / 2, d / 2);
    const g = new T.BoxGeometry(2, 2, 2, 4, 4, 4), p = g.attributes.position, n = g.attributes.normal;
    const halb = [w / 2 - r, h / 2 - r, d / 2 - r], v = [0, 0, 0], o = [0, 0, 0];
    for (let i = 0; i < p.count; i++) {
      v[0] = p.getX(i); v[1] = p.getY(i); v[2] = p.getZ(i);
      for (let a = 0; a < 3; a++) { const s = Math.sign(v[a]), b = Math.abs(v[a]); o[a] = b > .9 ? s : b > .4 ? s * .42 : 0; }
      const l = Math.hypot(o[0], o[1], o[2]) || 1;
      const q = [0, 1, 2].map(a => Math.sign(Math.abs(v[a]) > .4 ? v[a] : 0) * halb[a] + o[a] / l * r);
      p.setXYZ(i, q[0], q[1], q[2]); n.setXYZ(i, o[0] / l, o[1] / l, o[2] / l);
    }
    return g;
  };
  KR.kugel = (r, a = 14, b = 10) => new T.SphereGeometry(r, a, b);
  KR.rohr = (r1, r2, h, s = 14, offen = false) => new T.CylinderGeometry(r1, r2, h, s, 1, offen);
  KR.kapsel = (r, l, s = 10) => new T.CapsuleGeometry(r, l, 4, s);

  // Baukasten: viele Teile mit Farbe -> ein Netz (= ein Zeichenaufruf)
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), V = new T.Vector3(), N3 = new T.Matrix3(), C = new T.Color();
  KR.Bau = class {
    constructor() { this.p = []; this.n = []; this.c = []; }
    teil(geo, farbe, o = {}) {
      const [x = 0, y = 0, z = 0] = o.o || [], [rx = 0, ry = 0, rz = 0] = o.r || [], s = o.s === undefined ? [1, 1, 1] : typeof o.s === 'number' ? [o.s, o.s, o.s] : o.s;
      M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(...s)); N3.getNormalMatrix(M);
      const g = geo.index ? geo.toNonIndexed() : geo, pa = g.attributes.position, na = g.attributes.normal;
      g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = Math.max(.001, g.boundingBox.max.y - y0), sch = o.sch === undefined ? .22 : o.sch;
      C.set(farbe);
      for (let i = 0; i < pa.count; i++) {
        V.fromBufferAttribute(pa, i); const k = 1 - sch + sch * 1.35 * (V.y - y0) / yh; V.applyMatrix4(M); this.p.push(V.x, V.y, V.z);
        V.fromBufferAttribute(na, i).applyMatrix3(N3).normalize(); this.n.push(V.x, V.y, V.z);
        this.c.push(C.r * k, C.g * k, C.b * k);
      }
      return this;
    }
    viereck(a, b, c, d, farbe, norm = [0, 1, 0]) { // a,b,c,d gegen den Uhrzeigersinn von oben
      for (const q of [a, b, c, a, c, d]) { this.p.push(q[0], q[1], q[2]); this.n.push(...norm); this.c.push(farbe.r, farbe.g, farbe.b); }
    }
    geo() {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
      g.computeBoundingSphere(); return g;
    }
    netz(mat = KR.matt) { return new T.Mesh(this.geo(), mat); }
  };
  KR.matt = new T.MeshLambertMaterial({ vertexColors: true });
  KR.mattDoppel = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  KR.leucht = new T.MeshBasicMaterial({ vertexColors: true });
  KR.glanz = new T.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: 0x555555 });
  KR.figur = new T.MeshLambertMaterial({ vertexColors: true });
  // Lichtsaum: Karts und Figuren heben sich am Rand hell vom Hintergrund ab
  KR.saum = { value: new T.Color('#FFE9C4') };
  for (const m of [KR.glanz, KR.figur]) m.onBeforeCompile = s => { s.uniforms.saum = KR.saum; s.fragmentShader = 'uniform vec3 saum;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight += saum * pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 2.6) * (.12 + .75 * diffuseColor.rgb);\n#include <opaque_fragment>'); };
  // Pflanzen wiegen sich im Wind; gerechnet wird auf der Grafikkarte
  KR.windzeit = { value: 0 }; KR.windig = new T.MeshLambertMaterial({ vertexColors: true });
  KR.windig.onBeforeCompile = s => { s.uniforms.wz = KR.windzeit; s.vertexShader = 'uniform float wz;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
      float wh = min(position.y * position.y, 36.) * .009, wp = instanceMatrix[3].x * .09 + instanceMatrix[3].z * .07; transformed.x += (sin(wz * 1.6 + wp) + .4 * sin(wz * 4.1 + wp * 3.)) * wh; transformed.z += cos(wz * 1.3 + wp) * wh * .6;
    #endif`); };

  KR.leinwand = (w, h, male, wdh) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; male(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; if (wdh) t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  };
}
