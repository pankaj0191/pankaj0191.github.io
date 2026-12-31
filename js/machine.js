// The line: a hidden-line drawing of a machine that carries a client problem
// from intake to output. Scroll position drives the camera along it.
import * as THREE from 'three';

const root = document.documentElement;
root.classList.add('js');

// ---------- page behaviour (works without WebGL) ----------
const sections = [...document.querySelectorAll('.st[data-x]')];
const railLinks = [...document.querySelectorAll('.rail a')];
const reveal = new IntersectionObserver((entries) => {
  for (const e of entries) if (e.isIntersecting) e.target.classList.add('in');
}, { threshold: 0.12 });
document.querySelectorAll('.panel').forEach((p) => reveal.observe(p));

function markRail() {
  const mid = scrollY + innerHeight * 0.5;
  let current = sections[0];
  for (const s of sections) if (s.offsetTop <= mid) current = s;
  let on = null;
  for (const a of railLinks) {
    const target = document.querySelector(a.getAttribute('href'));
    if (target && target.offsetTop <= current.offsetTop + 1) on = a;
  }
  railLinks.forEach((a) => a.classList.toggle('on', a === on));
}

// Scroll position -> position along the line, from each section's data-x
function lineX() {
  const mid = scrollY + innerHeight * 0.5;
  const pts = sections.map((s) => [s.offsetTop + s.offsetHeight * 0.5, parseFloat(s.dataset.x)]);
  if (mid <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (mid <= pts[i][0]) {
      const t = (mid - pts[i - 1][0]) / (pts[i][0] - pts[i - 1][0]);
      return pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t;
    }
  }
  return pts[pts.length - 1][1];
}

addEventListener('scroll', markRail, { passive: true });
markRail();

// ---------- the drawing ----------
const canvas = document.getElementById('machine');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
} catch (err) {
  root.classList.add('no-webgl');
}

if (renderer) {
  const PAPER = 0xece6d8, FILL = 0xf6f2e8, INK = 0x16140f, SIGNAL = 0xf0461c, SHADE = 0xd9d1bf;
  const BELT = 1.0;            // height of the belt surface
  const START = -3, END = 64;  // ends of the line
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  renderer.setClearColor(PAPER, 1);
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(PAPER, 30, 62);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 200);

  const ink = new THREE.LineBasicMaterial({ color: INK });
  const fills = {};
  const fill = (c) => fills[c] || (fills[c] = new THREE.MeshBasicMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));

  // A solid drawn the way a draughtsman would: flat face, inked edges, hidden lines removed
  function part(geo, color = FILL, parent = scene) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(geo, fill(color)));
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), ink));
    parent.add(g);
    return g;
  }
  const box = (w, h, d, c, p) => part(new THREE.BoxGeometry(w, h, d), c, p);
  const cyl = (r1, r2, h, n, c, p) => part(new THREE.CylinderGeometry(r1, r2, h, n), c, p);
  const at = (o, x, y, z) => (o.position.set(x, y, z), o);

  // floor grid, like squared paper
  const grid = new THREE.GridHelper(160, 80, 0xbfb6a2, 0xd3cbb9);
  grid.position.set(30, 0, 0);
  scene.add(grid);

  // ----- conveyor -----
  const LEN = END - START;
  at(box(LEN, 0.16, 2.6, INK), (START + END) / 2, BELT - 0.08, 0);         // belt
  at(box(LEN, 0.34, 0.14, FILL), (START + END) / 2, BELT - 0.2, 1.37);     // near rail
  at(box(LEN, 0.34, 0.14, FILL), (START + END) / 2, BELT - 0.2, -1.37);    // far rail
  for (let x = START + 1; x < END; x += 4) {
    at(box(0.16, BELT - 0.37, 0.16, FILL), x, (BELT - 0.37) / 2, 1.37);
    at(box(0.16, BELT - 0.37, 0.16, FILL), x, (BELT - 0.37) / 2, -1.37);
    at(box(0.1, 0.1, 2.6, SHADE), x, 0.34, 0);
  }
  const rollers = [];
  for (let x = START + 0.6; x < END; x += 1.3) {
    const r = cyl(0.13, 0.13, 2.5, 8, SHADE);
    r.rotation.x = Math.PI / 2;
    at(r, x, BELT - 0.24, 0);
    rollers.push(r);
  }
  // moving slats so the belt reads as running
  const slats = [];
  for (let i = 0; i < Math.floor(LEN / 1.6); i++) {
    const s = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(0.04, 0.01, 2.3)), new THREE.LineBasicMaterial({ color: 0x8b8474 }));
    s.position.y = BELT + 0.012;
    scene.add(s);
    slats.push(s);
  }

  // ----- station 00: hopper -----
  const hopper = new THREE.Group(); scene.add(hopper); hopper.position.set(0, 0, 0);
  at(cyl(2.1, 0.95, 2.3, 4, FILL, hopper), 0, 4.2, 0).rotation.y = Math.PI / 4;
  at(cyl(0.95, 0.95, 0.7, 4, SHADE, hopper), 0, 2.72, 0).rotation.y = Math.PI / 4;
  for (const [x, z] of [[-1.5, 1.5], [1.5, 1.5], [-1.5, -1.5], [1.5, -1.5]]) at(box(0.14, 5.2, 0.14, FILL, hopper), x, 2.6, z);
  at(box(3.3, 0.14, 0.14, FILL, hopper), 0, 5.25, 1.5);
  at(box(3.3, 0.14, 0.14, FILL, hopper), 0, 5.25, -1.5);

  // ----- station 01: listen (rings the work passes through) -----
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const r = part(new THREE.TorusGeometry(1.75, 0.09, 6, 28), i === 1 ? SIGNAL : FILL);
    r.rotation.y = Math.PI / 2;
    at(r, 13 + i * 1.0, BELT + 1.25, 0);
    rings.push(r);
  }
  at(box(3.4, 0.5, 3.4, SHADE), 14, 0.25, 0);
  const dish = at(cyl(0.9, 0.2, 0.5, 12, FILL), 14, 4.7, -1.2);
  dish.rotation.z = -0.5;
  at(box(0.12, 4.3, 0.12, FILL), 14, 2.3, -1.6);

  // ----- station 02: understand (the press) -----
  for (const z of [1.8, -1.8]) at(box(0.5, 5.2, 0.5, FILL), 26, 2.6, z);
  at(box(1.6, 0.8, 4.4, SHADE), 26, 5.5, 0);
  const ram = at(box(0.36, 2.2, 0.36, FILL), 26, 4.0, 0);
  const head = at(box(1.5, 0.4, 1.9, INK), 26, 2.8, 0);
  const gearA = at(cyl(0.7, 0.7, 0.25, 10, FILL), 26.0, 5.5, -2.35); gearA.rotation.x = Math.PI / 2;
  const gearB = at(cyl(0.42, 0.42, 0.25, 7, SIGNAL), 27.0, 5.0, -2.35); gearB.rotation.x = Math.PI / 2;

  // ----- station 03: act (the arm) -----
  at(cyl(0.9, 1.1, 0.6, 10, SHADE), 38, 0.3, -2.6);
  const armBase = new THREE.Group(); at(armBase, 38, 0.6, -2.6); scene.add(armBase);
  at(cyl(0.5, 0.5, 1.2, 10, FILL, armBase), 0, 0.6, 0);
  const shoulder = new THREE.Group(); at(shoulder, 0, 1.2, 0); armBase.add(shoulder);
  at(box(0.42, 2.6, 0.42, FILL, shoulder), 0, 1.3, 0);
  const elbow = new THREE.Group(); at(elbow, 0, 2.6, 0); shoulder.add(elbow);
  const joint = at(cyl(0.3, 0.3, 0.6, 10, SIGNAL, elbow), 0, 0, 0); joint.rotation.x = Math.PI / 2;
  at(box(0.32, 2.3, 0.32, FILL, elbow), 0, 1.15, 0);
  const hand = new THREE.Group(); at(hand, 0, 2.3, 0); elbow.add(hand);
  at(box(0.7, 0.16, 0.5, INK, hand), 0, 0, 0);
  at(box(0.1, 0.5, 0.1, INK, hand), -0.28, 0.25, 0);
  at(box(0.1, 0.5, 0.1, INK, hand), 0.28, 0.25, 0);

  // ----- station 04: confirm (the gate and its lamp) -----
  for (const z of [1.7, -1.7]) at(box(0.3, 3.6, 0.3, FILL), 50, 1.8, z);
  at(box(0.3, 0.3, 3.7, FILL), 50, 3.6, 0);
  const lampMat = new THREE.MeshBasicMaterial({ color: FILL, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const lampGeo = new THREE.SphereGeometry(0.34, 12, 8);
  const lamp = new THREE.Group();
  lamp.add(new THREE.Mesh(lampGeo, lampMat), new THREE.LineSegments(new THREE.EdgesGeometry(lampGeo, 24), ink));
  at(lamp, 50, 4.15, 0); scene.add(lamp);
  at(box(0.9, 1.3, 0.2, SHADE), 50, 2.2, 1.95);   // the logbook panel

  // ----- station 05: output (finished work, stacked) -----
  at(box(6.2, 0.2, 3.4, SHADE), 60.5, 0.1, 0.2);
  const stack = [];
  for (let layer = 0; layer < 3; layer++) for (let row = 0; row < 2; row++) for (let col = 0; col < 4; col++) {
    const b = at(box(0.8, 0.62, 0.8, SIGNAL), 58.6 + col * 1.15, 0.52 + layer * 0.66, -0.5 + row * 1.2);
    stack.push(b);
  }

  // ----- the work moving down the line -----
  const SPEED = 1.7, GAP = 4.6, COUNT = Math.ceil((LEN - 4) / GAP);
  const rawGeo = [new THREE.IcosahedronGeometry(0.5, 0), new THREE.BoxGeometry(0.95, 0.6, 0.7), new THREE.CylinderGeometry(0.5, 0.5, 0.26, 7)];
  const items = [];
  for (let i = 0; i < COUNT; i++) {
    const raw = part(rawGeo[i % 3], FILL);
    const done = box(0.8, 0.62, 0.8, SIGNAL);
    items.push({ raw, done, spin: 0.6 + (i % 4) * 0.25 });
  }

  // ----- station name plates -----
  const plates = [];
  function plate(text, x, y, z) {
    const c = document.createElement('canvas');
    const g = c.getContext('2d');
    const font = '600 44px "IBM Plex Mono", Menlo, monospace';
    g.font = font;
    const w = Math.ceil(g.measureText(text).width) + 44;
    c.width = w; c.height = 76;
    g.fillStyle = '#16140f'; g.fillRect(0, 0, w, 76);
    g.fillStyle = '#f0461c'; g.fillRect(0, 0, 12, 76);
    g.font = font; g.fillStyle = '#f6f2e8'; g.textBaseline = 'middle';
    g.fillText(text, 28, 40);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, fog: false }));
    s.scale.set(w / 76 * 0.62, 0.62, 1);
    s.position.set(x, y, z);
    scene.add(s);
    const lead = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, y - 0.32, z), new THREE.Vector3(x, y - 1.15, z)]), ink);
    scene.add(lead);
    plates.push({ s, lead, x });
  }
  (document.fonts ? document.fonts.load('600 44px "IBM Plex Mono"') : Promise.resolve()).catch(() => {}).then(() => {
    plate('00 INTAKE', 0, 7.0, 0);
    plate('01 LISTEN', 14, 6.4, 0);
    plate('02 UNDERSTAND', 26, 7.4, 0);
    plate('03 ACT', 38, 7.2, -2.6);
    plate('04 CONFIRM', 50, 5.9, 0);
    plate('05 OUTPUT', 60.5, 4.2, 0);
  });

  // ----- camera and sizing -----
  let cx = lineX(), wide = true;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    wide = innerWidth > 900;
    camera.aspect = w / h;
    camera.fov = wide ? 30 : 34;
    // On a wide screen the text sits on the left, so the drawing is shifted right
    if (wide) camera.setViewOffset(w, h, -w * 0.2, -h * 0.07, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);
  resize();

  const near = (x, station, reach) => Math.max(0, 1 - Math.abs(x - station) / reach);

  function frame(ms) {
    const t = reduced ? 8 : ms / 1000;
    cx += (lineX() - cx) * (reduced ? 1 : 0.07);

    const dist = wide ? 19 : 17;
    camera.position.set(cx + dist * 0.5, wide ? 8.2 : 7.2, dist);
    camera.lookAt(cx + (wide ? 0.5 : 0), 2.3, 0);

    let listen = 0, press = 0, act = 0, check = 0;
    items.forEach((it, i) => {
      const p = ((t * SPEED + i * GAP) % (LEN - 4));   // distance travelled since the drop
      const x = p - 2.2;                               // falls through the hopper first
      const onBelt = x >= 0;
      const pressed = x > 26;
      const obj = pressed ? it.done : it.raw;
      it.raw.visible = !pressed && x < 57.5;
      it.done.visible = pressed && x < 57.5;
      const lift = onBelt ? 0 : Math.pow(-x / 2.2, 1.6) * 3.4;
      obj.position.set(Math.max(x, 0), BELT + 0.33 + lift, 0);
      if (!pressed) { obj.rotation.y = onBelt ? i : t * it.spin; obj.rotation.x = onBelt ? 0 : t * it.spin * 0.7; }
      listen = Math.max(listen, near(x, 14, 1.6));
      press = Math.max(press, near(x, 26, 0.9));
      act = Math.max(act, near(x, 38, 1.5));
      check = Math.max(check, near(x, 50, 0.9));
    });

    // only the plate of the station in view, so they never pile up at the screen edge
    plates.forEach((p) => { p.s.visible = p.lead.visible = Math.abs(p.x - cx) < 8.5; });
    rollers.forEach((r) => (r.rotation.y = -t * 3));
    slats.forEach((s, i) => (s.position.x = START + ((i * 1.6 + t * SPEED) % LEN)));
    rings.forEach((r, i) => { const k = 1 + listen * 0.16 * Math.sin(t * 9 + i * 1.4); r.scale.set(k, k, 1); r.rotation.z = t * (i === 1 ? -0.6 : 0.4); });
    dish.rotation.y = Math.sin(t * 0.7) * 0.5;
    head.position.y = 2.8 - press * 1.08;
    ram.position.y = 4.0 - press * 1.08;
    gearA.rotation.y = t * 1.1; gearB.rotation.y = -t * 1.83;
    armBase.rotation.y = Math.sin(t * 0.5) * 0.25;
    shoulder.rotation.x = 0.15 + act * 0.55;
    elbow.rotation.x = 0.9 + act * 0.5 + Math.sin(t * 1.3) * 0.05;
    lampMat.color.setHex(check > 0.15 ? SIGNAL : FILL);
    const filled = reduced ? stack.length : 6 + (Math.floor(t * SPEED / GAP) % (stack.length - 5));
    stack.forEach((b, i) => (b.visible = i < filled));

    renderer.render(scene, camera);
    if (!reduced) requestAnimationFrame(frame);
  }
  if (reduced) {
    const once = () => frame(0);
    addEventListener('scroll', once, { passive: true });
    addEventListener('resize', once);
    once(); setTimeout(once, 600);
  } else {
    requestAnimationFrame(frame);
  }
}
