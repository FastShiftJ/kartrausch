// Kompaktes Nachrichtenformat: Lagen als Ganzzahlen, Schalter als Bitfeld, Verweise auf Karts als Nummer.

/** Bei jeder Änderung an Nachrichten oder Spielregeln erhöhen. */
export const PROTOCOL = 2;

/** Kennung, die beim Beitritt verglichen wird: Protokoll und Bauart aller Strecken. */
export const worldMark = (sp) => `${PROTOCOL}.${sp.kennung}`;

const SCALE = [50, 50, 50, 1000, 20, 10, 50, 10];
const FIELDS = ['x', 'y', 'z', 'w', 'v', 'vy', 'st', 'prog'];
const FLAGS = ['amBoden', 'boost', 'sogT', 'imSog', 'resc', 'trick'];

/** [x, y, z, Winkel, Tempo, Steigtempo, Lenkung, Fortschritt, Bitfeld] */
export function packKart(k) {
  let bits = (k.drift + 1) | (k.stufe << 2);
  FLAGS.forEach((f, i) => { if (k[f] === true || k[f] > 0) bits |= 16 << i; });
  return [...FIELDS.map((f, i) => Math.round(k[f] * SCALE[i])), bits];
}

/** Liefert { v, drift, stufe, … } oder null bei unbrauchbaren Werten. */
export function unpackKart(p) {
  if (!Array.isArray(p) || p.length !== 9 || !p.every(Number.isFinite)) return null;
  const v = FIELDS.map((_, i) => p[i] / SCALE[i]);
  if (Math.abs(v[0]) > 3000 || Math.abs(v[1]) > 400 || Math.abs(v[2]) > 3000 || Math.abs(v[4]) > 90 || Math.abs(v[6]) > 1.5) return null;
  const bits = p[8];
  const s = { v, drift: Math.min(1, (bits & 3) - 1), stufe: (bits >> 2) & 3 };
  FLAGS.forEach((f, i) => { s[f] = !!(bits & (16 << i)); });
  return s;
}

// ---------------------------------------------------------------- Ereignisse

/** Ersetzt Karts durch { '@': Nummer } und rundet Zahlen. */
export function pack(v) {
  if (typeof v === 'number') return Math.round(v * 1000) / 1000;
  if (Array.isArray(v)) return v.map(pack);
  if (!v || typeof v !== 'object') return v;
  if (v.d && v.fi !== undefined) return { '@': v.fi };
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pack(x)]));
}

export function unpack(v, pool) {
  if (Array.isArray(v)) return v.map((x) => unpack(x, pool));
  if (!v || typeof v !== 'object') return v;
  if ('@' in v) return pool[v['@']] || null;
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, unpack(x, pool)]));
}

// ---------------------------------------------------------------- Startzustand

const STATE = ['x', 'y', 'z', 'w', 'v', 'vy', 'st', 'amBoden', 's', 'mi', 'q', 'prog', 'auf', 'muenzen', 'extra', 'radE', 'radZ', 'stun', 'klebe', 'platt', 'halt', 'inv', 'blase', 'riese',
  'tinte', 'magnet', 'feuer', 'funken', 'boost', 'bk', 'resc', 'zy', 'gr', 'fertig', 'zeit', 'platz', 'runde', 'rstart', 'hoch'];

/** Vollständiger Zustand der Partie, für Start und späteren Beitritt. */
export function packGame(sp) {
  const { extras: x, welt } = sp;
  const weg = (l) => l.flatMap((o, i) => (o.da ? [] : [[i, pack(o.t)]]));
  return {
    zeit: pack(sp.zeit), modus: sp.modus, stufe: sp.stufe, kurs: sp.kurs, runden: sp.rundenZahl,
    karts: sp.pool.map((k) => [k.name, k.mensch, STATE.map((f) => pack(k[f])), k.lack]),
    wuerfel: weg(welt.wuerfel), muenzen: weg(welt.muenzen),
    pfuetzen: x.pPool.flatMap((p, i) => (p.da ? [pack([i, p.x, p.y, p.z, p.s, p.d, p.von, p.t])] : [])),
    drohnen: x.dPool.flatMap((d, i) => (d.da ? [pack([i, d.x, d.y, d.z, d.s, d.d, d.von, d.ziel, d.t])] : [])),
  };
}

export function applyGame(sp, g, you) {
  const { extras: x, welt } = sp;
  sp.aufbau([], null, g.stufe, { kurs: g.kurs, runden: g.runden });
  g.karts.forEach(([name, mensch, state, lack], i) => {
    const k = sp.pool[i];
    Object.assign(k, { name: String(name).slice(0, 24), mensch: !!mensch });
    STATE.forEach((f, j) => { k[f] = state[j]; });
    k.lat = k.q;
    k.lackiere(lack);
  });
  sp.ich = sp.pool[you];
  Object.assign(sp, { zeit: g.zeit, modus: g.modus, laeuft: g.modus === 'rennen' });
  for (const [i, t] of g.wuerfel) Object.assign(welt.wuerfel[i], { da: false, t });
  for (const [i, t] of g.muenzen) Object.assign(welt.muenzen[i], { da: false, t });
  for (const [i, px, py, pz, s, d, von, t] of unpack(g.pfuetzen, sp.pool)) x.legePfuetze(i, { x: px, y: py, z: pz, s, d, von, t });
  for (const [i, dx, dy, dz, s, d, von, ziel, t] of unpack(g.drohnen, sp.pool)) x.starteDrohne(i, { x: dx, y: dy, z: dz, s, d, von, ziel, t });
  sp.ordne();
}
