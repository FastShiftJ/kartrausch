'use strict';
/* Partikel, Splitter, Reifenspuren, Schatten */
{
  const T = THREE;
  class Wolke {
    constructor(szene, max, hell) {
      this.max = max; this.i = 0; this.n = new Float32Array(max * 3); this.f = new Float32Array(max * 4); this.g = new Float32Array(max); this.v = new Float32Array(max * 3); this.l = new Float32Array(max); this.L = new Float32Array(max); this.a = new Float32Array(max); this.sch = new Float32Array(max); this.br = new Float32Array(max); this.wx = new Float32Array(max);
      const q = this.geo = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(this.n, 3)); q.setAttribute('f', new T.BufferAttribute(this.f, 4)); q.setAttribute('g', new T.BufferAttribute(this.g, 1));
      this.mat = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: hell ? T.AdditiveBlending : T.NormalBlending, uniforms: { h: { value: 800 } }, vertexShader: 'attribute vec4 f;attribute float g;uniform float h;varying vec4 c;void main(){c=f;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(180.,g*h/max(.5,-p.z));}', fragmentShader: `varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;gl_FragColor=vec4(c.rgb,c.a*${hell ? '(1.-d)*(1.-d)*1.6' : 'smoothstep(1.,.62,d)'});}` });
      const m = this.netz = new T.Points(q, this.mat); m.frustumCulled = false; m.renderOrder = hell ? 6 : 5; szene.add(m);
    }
    neu(x, y, z, vx, vy, vz, leben, gr, r, g, b, a = 1, schwer = 0, wachs = 0, brems = 1) { const i = this.i = (this.i + 1) % this.max; this.n.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.f.set([r, g, b, a], i * 4); this.g[i] = gr; this.l[i] = this.L[i] = leben; this.a[i] = a; this.sch[i] = schwer; this.wx[i] = wachs; this.br[i] = brems; }
    lauf(dt) {
      const { n, v, l } = this; let lebt = false;
      for (let i = 0; i < this.max; i++) { if (l[i] <= 0) continue; l[i] -= dt; lebt = true; const j = i * 3; if (l[i] <= 0) { this.g[i] = 0; this.f[i * 4 + 3] = 0; continue; } const d = Math.max(0, 1 - this.br[i] * dt); v[j] *= d; v[j + 2] *= d; v[j + 1] = v[j + 1] * d - this.sch[i] * dt; n[j] += v[j] * dt; n[j + 1] += v[j + 1] * dt; n[j + 2] += v[j + 2] * dt; this.g[i] += this.wx[i] * dt; this.f[i * 4 + 3] = this.a[i] * Math.min(1, l[i] / this.L[i] * 1.6); }
      if (lebt || this.war) for (const k of ['position', 'f', 'g']) this.geo.attributes[k].needsUpdate = true; this.war = lebt;
    }
    weg() { this.l.fill(0); this.g.fill(0); this.war = true; }
  }
  KR.Effekte = class {
    constructor(szene) {
      this.rauch = new Wolke(szene, 420, false); this.licht = new Wolke(szene, 520, true); const N = this.N = 200;
      this.im = new T.InstancedMesh(new T.TetrahedronGeometry(.3), new T.MeshBasicMaterial(), N); this.im.frustumCulled = false; this.sp = Array.from({ length: N }, () => ({ l: 0 })); this.k = 0; const m0 = new T.Matrix4().makeScale(0, 0, 0), c = new T.Color(); for (let i = 0; i < N; i++) { this.im.setMatrixAt(i, m0); this.im.setColorAt(i, c); } szene.add(this.im); this.M = new T.Matrix4(); this.Q = new T.Quaternion(); this.E = new T.Euler(); this.P = new T.Vector3(); this.S = new T.Vector3(); this.C = c;
      // Reifenspuren
      const n = this.ns = 260, g = this.sg = new T.BufferGeometry(); this.spos = new Float32Array(n * 18); g.setAttribute('position', new T.BufferAttribute(this.spos, 3)); this.si = 0;
      const sm = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#2A2638', transparent: true, opacity: .32, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); sm.frustumCulled = false; szene.add(sm);
      const tex = KR.leinwand(64, 64, c => { const g = c.createRadialGradient(32, 32, 6, 32, 32, 32); g.addColorStop(0, 'rgba(20,14,40,.62)'); g.addColorStop(.65, 'rgba(20,14,40,.4)'); g.addColorStop(1, 'rgba(20,14,40,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
      this.schMat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }); this.schGeo = new T.PlaneGeometry(2.9, 4).rotateX(-Math.PI / 2); this.szene = szene;
    }
    schatten() { const m = new T.Mesh(this.schGeo, this.schMat); m.renderOrder = 2; this.szene.add(m); return m; }
    spur(a, b) { // a, b: [x,y,z] links/rechts alt -> neu
      const i = this.si = (this.si + 1) % this.ns; this.spos.set([...a[0], ...a[1], ...b[1], ...a[0], ...b[1], ...b[0]], i * 18); this.sg.attributes.position.needsUpdate = true;
    }
    splitter(x, y, z, farben, anz = 16, v = 9, hoch = 7, gr = 1, leben = 1.1) { for (let i = 0; i < anz; i++) { const s = this.sp[this.k = (this.k + 1) % this.N], a = Math.random() * 6.28, q = Math.random(); s.x = x + (Math.random() - .5); s.y = y + (Math.random() - .5); s.z = z + (Math.random() - .5); s.vx = Math.cos(a) * v * q; s.vz = Math.sin(a) * v * q; s.vy = hoch * (.3 + Math.random()); s.l = s.L = leben * (.6 + Math.random() * .7); s.r = Math.random() * 6; s.w = 6 + Math.random() * 12; s.g = gr * (.6 + Math.random()); s.flach = leben > 2; this.im.setColorAt(this.k, this.C.set(farben[i % farben.length])); } this.im.instanceColor.needsUpdate = true; }
    lauf(dt) {
      this.rauch.lauf(dt); this.licht.lauf(dt); let was = false;
      for (let i = 0; i < this.N; i++) { const s = this.sp[i]; if (s.l <= 0) continue; was = true; s.l -= dt; s.vy -= (s.flach ? 5 : 20) * dt; if (s.flach) { s.vy = Math.max(s.vy, -2.4); s.vx *= .99; s.vz *= .99; } s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.r += s.w * dt; const g = s.l > 0 ? s.g * Math.min(1, s.l / s.L * 2) : 0; this.im.setMatrixAt(i, this.M.compose(this.P.set(s.x, s.y, s.z), this.Q.setFromEuler(this.E.set(s.r, s.r * .7, 0)), this.S.set(g, s.flach ? g * .25 : g, g))); }
      if (was) this.im.instanceMatrix.needsUpdate = true;
    }
    weg() { this.rauch.weg(); this.licht.weg(); this.spos.fill(0); this.sg.attributes.position.needsUpdate = true; for (const s of this.sp) s.l = Math.min(s.l, .001); }
  };
}
