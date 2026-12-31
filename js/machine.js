// Each project section draws its own process line: a hidden-line 3D drawing whose
// stations are that project's real steps. One piece of work is followed down the
// line, and the step list under the drawing lights up as it passes each station.
import * as THREE from 'three';
import { buildScene, ioPanel } from './scenes.js?v=10';

const root = document.documentElement;
root.classList.add('js');
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- reveal, counters, step chains ----------
const seen = new IntersectionObserver((entries) => {
  for (const e of entries) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('in');
    e.target.querySelectorAll('[data-count]').forEach(countUp);
    seen.unobserve(e.target);
  }
}, { threshold: 0.12 });
document.querySelectorAll('.blk').forEach((s) => seen.observe(s));

function countUp(el) {
  const end = Number(el.dataset.count), pre = el.dataset.prefix || '', suf = el.dataset.suffix || '';
  if (reduced) return;
  const t0 = performance.now(), dur = 1300;
  (function tick(now) {
    const k = Math.min(1, (now - t0) / dur), eased = 1 - Math.pow(1 - k, 3);
    el.textContent = pre + Math.round(end * eased).toLocaleString('en-US') + suf;
    if (k < 1) requestAnimationFrame(tick);
  })(t0);
}

// VoiceBridge and LeadForge: a plain step chain that walks itself
document.querySelectorAll('[data-chain]').forEach((list, n) => {
  const items = [...list.children];
  let i = 0;
  const paint = () => items.forEach((li, k) => { li.classList.toggle('now', k === i); li.classList.toggle('done', k < i); });
  paint();
  if (!reduced) setInterval(() => { i = (i + 1) % (items.length + 1); paint(); }, 3500 + n * 300);
});

// ---------- the drawings ----------
const THEMES = {
  light: { bg: 0xece6d8, fill: 0xf6f2e8, shade: 0xd9d1bf, ink: 0x16140f, belt: 0x16140f, grid: 0xd3cbb9, slat: 0x8b8474 },
  tint:  { bg: 0xe3dac6, fill: 0xf6f2e8, shade: 0xcfc5ae, ink: 0x16140f, belt: 0x16140f, grid: 0xcbc1ab, slat: 0x8b8474 },
  dark:  { bg: 0x16140f, fill: 0x26221a, shade: 0x39342a, ink: 0xece6d8, belt: 0x0a0908, grid: 0x2b271f, slat: 0x6b6455 },
};
const SIGNAL = 0xf0461c;
const GAP = 7;      // distance between stations
const BELT = 1.0;   // height of the belt surface

function buildLine(section) {
  const proc = section.querySelector('.proc');
  const steps = [...proc.children];
  const T = THEMES[section.hasAttribute('data-dark') ? 'dark' : section.classList.contains('tint') ? 'tint' : 'light'];
  const canvas = document.createElement('canvas');
  canvas.className = 'line';
  canvas.setAttribute('aria-hidden', 'true');
  proc.before(canvas);

  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' }); }
  catch (err) { canvas.remove(); steps.forEach((s) => s.classList.add('now')); return null; }
  renderer.setClearColor(T.bg, 1);
  const showIO = ioPanel(proc);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 300);
  const ink = new THREE.LineBasicMaterial({ color: T.ink });
  const mats = {};
  const fill = (c) => mats[c] || (mats[c] = new THREE.MeshBasicMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  function part(geo, color = T.fill, parent = scene) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, fill(color)), new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), ink));
    parent.add(g);
    return g;
  }
  const box = (w, h, d, c, p) => part(new THREE.BoxGeometry(w, h, d), c, p);
  const cyl = (r1, r2, h, n, c, p) => part(new THREE.CylinderGeometry(r1, r2, h, n), c, p);
  const at = (o, x, y, z) => (o.position.set(x, y, z), o);

  const last = (steps.length - 1) * GAP;
  const endsInStack = steps[steps.length - 1].dataset.kind === 'stack';
  const START = -4.5, END = endsInStack ? last - 2 : last + 4.5, LEN = END - START;

  const grid = new THREE.GridHelper(200, 100, T.grid, T.grid);
  grid.position.x = last / 2;
  scene.add(grid);

  // conveyor
  at(box(LEN, 0.16, 2.6, T.belt), (START + END) / 2, BELT - 0.08, 0);
  for (const z of [1.37, -1.37]) at(box(LEN, 0.34, 0.14, T.fill), (START + END) / 2, BELT - 0.2, z);
  for (let x = START + 1; x < END; x += 3.5) for (const z of [1.37, -1.37]) at(box(0.16, BELT - 0.37, 0.16, T.fill), x, (BELT - 0.37) / 2, z);
  const slats = [];
  for (let i = 0; i < Math.floor(LEN / 1.6); i++) {
    const s = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.04, 0.01, 2.3)), new THREE.LineBasicMaterial({ color: T.slat }));
    s.position.y = BELT + 0.012;
    scene.add(s);
    slats.push(s);
  }

  // ----- station kinds. Each returns update(t, k): k is how close the work is, 0..1 -----
  const kinds = {
    hopper(x) {
      at(cyl(2.0, 0.9, 2.2, 4, T.fill), x, 4.2, 0).rotation.y = Math.PI / 4;
      at(cyl(0.9, 0.9, 0.7, 4, T.shade), x, 2.75, 0).rotation.y = Math.PI / 4;
      for (const [dx, dz] of [[-1.45, 1.45], [1.45, 1.45], [-1.45, -1.45], [1.45, -1.45]]) at(box(0.14, 5.2, 0.14, T.fill), x + dx, 2.6, dz);
      for (const z of [1.45, -1.45]) at(box(3.1, 0.14, 0.14, T.fill), x, 5.25, z);
      return () => {};
    },
    rings(x) {
      const rs = [0, 1, 2].map((i) => {
        const r = part(new THREE.TorusGeometry(1.7, 0.09, 6, 28), i === 1 ? SIGNAL : T.fill);
        r.rotation.y = Math.PI / 2;
        return at(r, x - 1 + i, BELT + 1.25, 0);
      });
      at(box(3.2, 0.4, 3.3, T.shade), x, 0.2, 0);
      return (t, k) => rs.forEach((r, i) => { const s = 1 + k * 0.16 * Math.sin(t * 9 + i * 1.4); r.scale.set(s, s, 1); r.rotation.z = t * (i === 1 ? -0.7 : 0.45); });
    },
    press(x) {
      for (const z of [1.8, -1.8]) at(box(0.5, 5.2, 0.5, T.fill), x, 2.6, z);
      at(box(1.6, 0.8, 4.4, T.shade), x, 5.5, 0);
      const ram = at(box(0.36, 2.2, 0.36, T.fill), x, 4.0, 0);
      const head = at(box(1.5, 0.4, 1.9, SIGNAL), x, 2.8, 0);
      const gear = at(cyl(0.6, 0.6, 0.25, 9, T.fill), x, 5.5, -2.35); gear.rotation.x = Math.PI / 2;
      return (t, k) => { const d = Math.pow(k, 0.6) * 1.08; head.position.y = 2.8 - d; ram.position.y = 4.0 - d; gear.rotation.y = t * 1.2; };
    },
    arm(x) {
      at(cyl(0.9, 1.1, 0.6, 10, T.shade), x, 0.3, -2.6);
      const base = new THREE.Group(); at(base, x, 0.6, -2.6); scene.add(base);
      at(cyl(0.5, 0.5, 1.2, 10, T.fill, base), 0, 0.6, 0);
      const shoulder = new THREE.Group(); at(shoulder, 0, 1.2, 0); base.add(shoulder);
      at(box(0.42, 2.6, 0.42, T.fill, shoulder), 0, 1.3, 0);
      const elbow = new THREE.Group(); at(elbow, 0, 2.6, 0); shoulder.add(elbow);
      at(cyl(0.3, 0.3, 0.6, 10, SIGNAL, elbow), 0, 0, 0).rotation.x = Math.PI / 2;
      at(box(0.32, 2.3, 0.32, T.fill, elbow), 0, 1.15, 0);
      const hand = new THREE.Group(); at(hand, 0, 2.3, 0); elbow.add(hand);
      at(box(0.7, 0.16, 0.5, T.shade, hand), 0, 0, 0);
      for (const dx of [-0.28, 0.28]) at(box(0.1, 0.5, 0.1, T.shade, hand), dx, 0.25, 0);
      return (t, k) => { base.rotation.y = Math.sin(t * 0.5) * 0.2; shoulder.rotation.x = 0.15 + k * 0.55; elbow.rotation.x = 0.9 + k * 0.5 + Math.sin(t * 1.3) * 0.05; };
    },
    gate(x) {
      for (const z of [1.7, -1.7]) at(box(0.3, 3.6, 0.3, T.fill), x, 1.8, z);
      at(box(0.3, 0.3, 3.7, T.fill), x, 3.6, 0);
      const mat = new THREE.MeshBasicMaterial({ color: T.fill, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
      const geo = new THREE.SphereGeometry(0.36, 12, 8);
      const lamp = new THREE.Group();
      lamp.add(new THREE.Mesh(geo, mat), new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), ink));
      at(lamp, x, 4.2, 0); scene.add(lamp);
      at(box(0.9, 1.3, 0.2, T.shade), x, 2.2, 1.95);
      return (t, k) => mat.color.setHex(k > 0.2 ? SIGNAL : T.fill);
    },
    shelf(x) {   // a rack of files behind the belt; one lights up when the work is matched
      at(box(4.4, 0.16, 1.0, T.shade), x, 0.08, -2.5);
      for (const dx of [-2.1, 2.1]) at(box(0.14, 5.0, 0.9, T.fill), x + dx, 2.5, -2.5);
      const cells = [];
      for (let row = 0; row < 4; row++) {
        at(box(4.3, 0.1, 0.9, T.fill), x, 0.9 + row * 1.15, -2.5);
        for (let col = 0; col < 5; col++) {
          const m = new THREE.MeshBasicMaterial({ color: T.shade, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
          const g = new THREE.BoxGeometry(0.5, 0.82, 0.7);
          const c = new THREE.Group();
          c.add(new THREE.Mesh(g, m), new THREE.LineSegments(new THREE.EdgesGeometry(g), ink));
          at(c, x - 1.6 + col * 0.8, 1.37 + row * 1.15, -2.5); scene.add(c);
          cells.push({ c, m, z: -2.5 });
        }
      }
      return (t, k) => {
        const pick = k > 0.05 ? Math.floor(t * 5) % cells.length : -1;   // scanning the rack
        const found = k > 0.75 ? 7 : -1;
        cells.forEach((cell, i) => { const hit = i === found || (found < 0 && i === pick); cell.m.color.setHex(hit ? SIGNAL : T.shade); cell.c.position.z = cell.z + (i === found ? 0.45 : 0); });
      };
    },
    tower(x) {   // mast with a dish: a message coming in or going out
      at(box(1.6, 0.3, 1.6, T.shade), x, 0.15, -2.6);
      at(box(0.16, 5.6, 0.16, T.fill), x, 2.9, -2.6);
      for (const y of [2, 3.4, 4.8]) at(box(0.9, 0.08, 0.08, T.fill), x, y, -2.6);
      const dish = at(cyl(0.95, 0.2, 0.5, 12, T.fill), x, 5.9, -2.3);
      dish.rotation.x = 1.0;
      const waves = [0, 1, 2].map((i) => {
        const w = new THREE.Mesh(new THREE.TorusGeometry(0.5 + i * 0.5, 0.035, 4, 24, Math.PI * 0.7), new THREE.MeshBasicMaterial({ color: SIGNAL, transparent: true }));
        w.rotation.z = Math.PI * 0.15;
        return at(w, x, 5.9, -1.6 + i * 0.5), scene.add(w), w;
      });
      return (t, k) => { dish.rotation.y = Math.sin(t * 0.7) * 0.35; waves.forEach((w, i) => (w.material.opacity = k > 0.05 ? 0.25 + 0.75 * Math.max(0, Math.sin(t * 6 - i * 1.1)) : 0.12)); };
    },
    stack(x) {
      at(box(5.6, 0.2, 3.4, T.shade), x + 1.2, 0.1, 0);
      const blocks = [];
      for (let layer = 0; layer < 3; layer++) for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) blocks.push(at(box(0.8, 0.62, 0.8, SIGNAL), x - 0.5 + col * 1.1, 0.52 + layer * 0.66, -0.6 + row * 1.2));
      return (t, k, laps) => blocks.forEach((b, i) => (b.visible = i < 5 + (laps * 3) % (blocks.length - 4)));
    },
  };
  const stations = steps.map((li, i) => (kinds[li.dataset.kind] || kinds.gate)(i * GAP));

  // small number plates so the drawing and the list read as one thing
  const plates = steps.map((li, i) => {
    const c = document.createElement('canvas'); c.width = 96; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#f0461c'; g.fillRect(0, 0, 96, 64);
    g.fillStyle = '#fff'; g.font = '700 40px Menlo, monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(i + 1).padStart(2, '0'), 48, 34);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }));
    s.scale.set(1.2, 0.8, 1);
    s.position.set(i * GAP, 7.6, 0);
    scene.add(s);
    return s;
  });

  // ----- the work on the belt -----
  const RAW = {
    voice: () => new THREE.IcosahedronGeometry(0.5, 0),
    order: () => new THREE.BoxGeometry(0.95, 0.6, 0.7),
    doc: () => new THREE.BoxGeometry(0.8, 0.16, 1.05),
    cube: () => new THREE.BoxGeometry(0.55, 0.55, 0.55),
  };
  const DONE = {
    box: () => new THREE.BoxGeometry(0.8, 0.62, 0.8),
    sheet: () => new THREE.BoxGeometry(0.78, 0.07, 1.05),
    card: () => new THREE.BoxGeometry(0.95, 0.1, 0.62),
    chunks: () => new THREE.BoxGeometry(0.34, 0.34, 0.34),
  };
  const itemKind = section.dataset.item, doneKind = section.dataset.done || 'box';
  const convertX = Number(section.dataset.convert || 2) * GAP;
  const matchRate = section.dataset.match ? Number(section.dataset.match) : 1;
  const SPEED = 1.0, SPACING = 4.4, LOOP = LEN + 2.5, COUNT = Math.floor(LOOP / SPACING);
  const mix = ['voice', 'order', 'doc'];
  const items = [];
  for (let i = 0; i < COUNT; i++) {
    const raw = part(RAW[itemKind === 'mix' ? mix[i % 3] : itemKind]());
    const matched = (i * 0.61803) % 1 < matchRate;          // spread the unmatched ones evenly
    const done = new THREE.Group(); scene.add(done);
    if (doneKind === 'chunks') for (const dx of [-0.42, 0, 0.42]) at(part(DONE.chunks(), SIGNAL, done), dx, 0, 0);
    else part(DONE[doneKind](), matched ? SIGNAL : T.shade, done);
    items.push({ raw, done });
  }
  // marker over the one piece of work being followed
  const marker = part(new THREE.ConeGeometry(0.28, 0.6, 4), SIGNAL);
  marker.rotation.x = Math.PI;

  // ----- camera -----
  const dir = new THREE.Vector3(0.52, 0.5, 1).normalize();
  let follow = false, camX = last / 2;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    follow = w < 760;                                   // on a phone the camera travels with the work
    const viewW = follow ? 17 : last + 15;
    const viewH = Math.max(viewW * h / w, follow ? 0 : 11.5);
    const useW = viewH * w / h;
    camera.left = -useW / 2; camera.right = useW / 2; camera.top = viewH / 2; camera.bottom = -viewH / 2;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  let active = -2;
  function draw(t) {
    const lead = (t * SPEED) % LOOP;            // distance the followed piece has travelled
    const laps = Math.floor(t * SPEED / LOOP);
    let leadX = 0;
    const closeness = steps.map(() => 0);
    items.forEach((it, i) => {
      const p = (lead + i * SPACING) % LOOP;
      const x = START + 1 + p - 2.5;            // the first 2.5 units are the drop onto the belt
      const startX = START + 1;
      const onBelt = x >= startX;
      const pressed = x > convertX;
      const show = x < END - 0.3;
      it.raw.visible = show && !pressed;
      it.done.visible = show && pressed;
      const obj = pressed ? it.done : it.raw;
      const lift = onBelt ? 0 : Math.pow((startX - x) / 2.5, 1.6) * 3.2;
      const px = Math.max(x, startX), py = BELT + 0.34 + lift;
      obj.position.set(px, py, 0);
      if (!pressed) { obj.rotation.y = onBelt ? i * 0.9 : t * 1.1; obj.rotation.x = onBelt ? 0 : t * 0.8; }
      steps.forEach((s, k) => (closeness[k] = Math.max(closeness[k], Math.max(0, 1 - Math.abs(px - k * GAP) / 1.5))));
      if (i === 0) { leadX = px; marker.visible = show; marker.position.set(px, py + 1.05 + Math.sin(t * 5) * 0.08, 0); marker.rotation.y = t * 2; }
    });
    slats.forEach((s, i) => (s.position.x = START + ((i * 1.6 + t * SPEED) % LEN)));
    stations.forEach((update, k) => update(t, closeness[k], laps));

    // which named step the followed piece is at
    const now = Math.max(0, Math.min(steps.length - 1, Math.floor((leadX + GAP * 0.45) / GAP)));
    if (now !== active) {
      active = now;
      showIO(now);
      steps.forEach((li, k) => { li.classList.toggle('now', k === now); li.classList.toggle('done', k < now); });
    }
    proc.style.setProperty('--p', Math.max(0, Math.min(1, (leadX + GAP * 0.5) / (steps.length * GAP))).toFixed(3));
    showIO.progress(Math.max(0, (leadX + GAP * 0.45) / GAP) % 1);
    plates.forEach((p, k) => p.scale.setScalar(1).multiply(new THREE.Vector3(k === now ? 1.7 : 1.2, k === now ? 1.13 : 0.8, 1)));

    const target = follow ? leadX : last / 2;
    camX += (target - camX) * (follow ? 0.08 : 1);
    const look = new THREE.Vector3(camX, follow ? 3.2 : 3.3, 0);
    camera.position.copy(look).addScaledVector(dir, 60);
    camera.lookAt(look);
    renderer.render(scene, camera);
  }
  return { section, draw, visible: false };
}

const lines = [
  ...[...document.querySelectorAll('[data-line]')].map(buildLine),
  ...[...document.querySelectorAll('[data-scene]')].map((s) => buildScene(s, THEMES)),
].filter(Boolean);
// Each process has its own clock. It starts at step 1 when its drawing scrolls into
// view, and rewinds when the visitor scrolls away, so nothing plays unseen.
lines.forEach((l) => { l.t = 0; l.canvas = l.section.querySelector('canvas.line'); });
const onScreen = new IntersectionObserver((entries) => {
  for (const e of entries) {
    const l = lines.find((x) => x.canvas === e.target);
    if (!l) continue;
    l.visible = e.isIntersecting;
    if (!l.visible && !reduced) { l.t = 0; l.draw(0); }
  }
}, { threshold: 0.5 });
lines.forEach((l) => onScreen.observe(l.canvas));

if (reduced) {
  // a still drawing with the work part-way down the line
  const still = () => lines.forEach((l) => l.draw(7.5));
  still(); addEventListener('resize', still); setTimeout(still, 500);
} else {
  lines.forEach((l) => l.draw(0));
  let last = performance.now();
  (function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    for (const l of lines) if (l.visible) { l.t += dt; l.draw(l.t); }
    requestAnimationFrame(loop);
  })(last);
}
