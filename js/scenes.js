// One scene per business. Each is drawn from that project's own objects (a shop's
// stock, a library shelf, a task board, a print shop, a catalogue wall) and plays
// the project's real steps in order. `g` is progress through the steps: 2.5 means
// half-way through the third step.
import * as THREE from 'three';

const SIGNAL = 0xf0461c;
const STEP = 7;                         // seconds per step
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (k) => k * k * (3 - 2 * k);

const SCENES = {
  // ---- BolBill: a shop. Voice note leaves the phone, stock is matched, invoice comes back ----
  bolbill({ T, mk, box, cyl, at, paint, fly, ride, pic }) {
    at(box(0.6, 0.9, 0.6, T.shade), -10, 0.45, 0);
    at(box(1.9, 3.4, 0.3, T.shade), -10, 2.6, 0);                       // the owner's phone
    const screen = at(box(1.5, 2.8, 0.06, T.fill), -10, 2.6, 0.19);
    const rings = [0, 1, 2].map((i) => {
      const r = mk(new THREE.TorusGeometry(1.5, 0.08, 6, 28), i === 1 ? SIGNAL : T.fill);
      r.rotation.y = Math.PI / 2;
      return at(r, -6.3 + i * 0.7, 2.6, 0);
    });
    at(box(2.6, 0.3, 2.6, T.shade), -5.6, 0.15, 0);
    at(box(5, 0.9, 1.4, T.shade), -0.5, 0.45, -1.6);                    // counter with stock on it
    const bags = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) bags.push(at(box(0.8, 0.5, 1.1, T.fill), -2.3 + c * 0.9, 1.17 + r * 0.54, -1.6));
    for (const z of [1.5, -1.5]) at(box(0.26, 3.4, 0.26, T.fill), 4, 1.7, z);
    at(box(0.26, 0.26, 3.26, T.fill), 4, 3.4, 0);
    const lamp = at(mk(new THREE.SphereGeometry(0.36, 12, 8), T.fill), 4, 3.95, 0);
    at(box(2.8, 1.5, 2.2, T.shade), 8.5, 0.75, 0);                      // invoice printer
    at(box(2.0, 0.2, 1.8, T.fill), 8.5, 1.6, 0);
    at(cyl(0.35, 0.6, 1.9, 10, T.fill), -12.3, 0.95, 0.9);              // the shop owner, speaking
    at(mk(new THREE.SphereGeometry(0.42, 12, 8), T.fill), -12.3, 2.35, 0.9);
    const bubble = (x, W, H) => {
      x.fillStyle = '#fff'; x.strokeStyle = '#16140f'; x.lineWidth = 8;
      x.beginPath(); x.roundRect(6, 6, W - 12, H - 46, 22); x.fill(); x.stroke();
      x.beginPath(); x.moveTo(46, H - 42); x.lineTo(34, H - 6); x.lineTo(100, H - 42); x.fill(); x.stroke();
      x.fillRect(52, H - 50, 40, 12);
    };
    const voice = pic(3.0, 2.0, (x, W, H) => {                          // the voice note
      bubble(x, W, H);
      const mid = (H - 40) / 2;
      x.fillStyle = '#16140f'; x.beginPath(); x.moveTo(28, mid - 22); x.lineTo(28, mid + 22); x.lineTo(60, mid); x.fill();
      x.fillStyle = '#f0461c';
      for (let k = 0; k < 13; k++) { const h = 18 + 70 * Math.abs(Math.sin(k * 1.7 + 0.6)); x.fillRect(76 + k * 14, mid - h / 2, 8, h); }
      x.fillStyle = '#5d574b'; x.font = '600 24px Menlo, monospace'; x.fillText('0:07', W - 82, H - 58);
    });
    const words = pic(3.7, 2.33, (x, W, H) => {                          // the same note as text
      bubble(x, W, H);
      x.fillStyle = '#16140f'; x.font = '600 30px Helvetica, Arial, sans-serif';
      ['Gupta ji ka order', '50 bag cement', '20 bag baalu'].forEach((line, k) => x.fillText(line, 26, 50 + k * 40));
    });
    const pdf = pic(2.5, 3.2, (x, W, H) => {                            // the finished invoice
      x.fillStyle = '#fff'; x.strokeStyle = '#16140f'; x.lineWidth = 8;
      x.fillRect(6, 6, W - 12, H - 12);
      x.fillStyle = '#f0461c'; x.fillRect(6, 6, W - 12, 72);
      x.strokeRect(6, 6, W - 12, H - 12);
      x.fillStyle = '#fff'; x.font = '700 34px Helvetica, Arial, sans-serif'; x.fillText('GST INVOICE', 24, 56);
      x.fillStyle = '#b9b2a2';
      for (let k = 0; k < 5; k++) x.fillRect(28, 112 + k * 36, W - 56 - (k % 2 ? 70 : 0), 12);
      x.fillStyle = '#16140f'; x.font = '700 30px Helvetica, Arial, sans-serif'; x.fillText('TOTAL', 28, H - 44);
      x.fillStyle = '#f0461c'; x.fillRect(W - 132, H - 92, 104, 62);
      x.fillStyle = '#fff'; x.font = '700 34px Helvetica, Arial, sans-serif'; x.fillText('PDF', W - 116, H - 48);
    });
    const S = [[-10, 2.9, 1.0], [-5.6, 2.6, 0], [-0.5, 4.0, 0.9], [4, 2.6, 0.5], [8.5, 3.2, 0]];
    return { focus: [-10, -5.6, -0.5, 4, 8.5, -10], update(g, t) {
      const st = Math.floor(g), u = g - st, act = clamp(u * 2 - 1);
      ride(voice, S, g, [-12.1, 3.0, 0.9]);
      words.position.copy(voice.position);
      voice.visible = g < 1.5; words.visible = g >= 1.5 && g < 4.5;
      const beat = st === 0 ? 1 + 0.07 * Math.sin(t * 10) : 1;
      voice.scale.set(3.0 * beat, 2.0 * beat, 1);
      paint(screen, st === 0 || g > 5.8 ? SIGNAL : T.fill);
      rings.forEach((r, i) => { const k = 1 + (st === 1 ? 0.15 * Math.sin(t * 9 + i) : 0); r.scale.set(k, k, 1); r.rotation.z = t * (i === 1 ? -0.7 : 0.45); });
      const scan = st === 2 && u < 0.75 ? Math.floor(t * 5) % bags.length : -1;
      bags.forEach((b, i) => paint(b, i === scan || (g >= 2.75 && (i === 3 || i === 11)) ? SIGNAL : T.fill));
      paint(lamp, g >= 3.5 ? SIGNAL : T.fill);
      pdf.visible = g >= 4.5;
      if (st < 5) at(pdf, 8.5, 2.4 + act * 1.5, 0.3);
      else fly(pdf, [8.5, 3.9, 0.3], [-10, 2.7, 0.7], ease(clamp(u * 1.2)), 0.6);
    } };
  },

  // ---- Document assistant: a library. A document is cut up, shelved, searched and cited ----
  rag({ T, mk, box, at, paint, fly, scene }) {
    for (let i = 0; i < 5; i++) at(box(1.6, 0.14, 2.1, T.fill), -10, 0.07 + i * 0.16, 0);
    const doc = box(1.6, 0.14, 2.1, T.fill);
    at(box(3, 1, 2.6, T.shade), -5, 0.5, 0);                            // cutting table
    for (const z of [1.6, -1.6]) at(box(0.3, 3.6, 0.3, T.fill), -5, 1.8, z);
    at(box(0.5, 0.4, 3.5, T.shade), -5, 3.7, 0);
    const blade = at(box(0.08, 1.0, 2.4, SIGNAL), -5, 3, 0);
    const cells = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) cells.push(at(box(0.62, 0.7, 0.7, T.shade), -0.6 + c * 0.78, 0.6 + r * 0.9, -2));
    at(box(5.2, 0.2, 1, T.shade), 1.35, 0.1, -2);
    const home = [7, 8, 13, 14];
    const slot = (i) => { const c = cells[home[i]].position; return [c.x, c.y, c.z + 0.45]; };
    const chunks = home.map(() => box(0.5, 0.5, 0.14, SIGNAL));
    at(box(3.4, 1, 1.8, T.shade), 8.5, 0.5, 0);                         // the reader's desk and screen
    at(box(3.2, 2.3, 0.2, T.fill), 8.5, 2.5, -0.5);
    const lines = [2.4, 2.0, 2.5, 1.4].map((w, i) => at(box(w, 0.14, 0.04, T.ink), 8.5 - (2.6 - w) / 2, 3.2 - i * 0.42, -0.38));
    const pill = at(box(0.9, 0.36, 0.06, SIGNAL), 9.4, 1.62, -0.38);
    const probe = mk(new THREE.SphereGeometry(0.28, 10, 8), SIGNAL);
    const wire = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(9.4, 1.62, -0.38), new THREE.Vector3(...slot(1))]), new THREE.LineBasicMaterial({ color: SIGNAL }));
    scene.add(wire);
    return { focus: [-10, -5, 1.3, 1.3, 8.5, 8.5], update(g, t) {
      const st = Math.floor(g), u = g - st;
      doc.visible = g < 1.6;
      if (st === 0) fly(doc, [-10, 0.95, 0], [-5, 1.08, 0], ease(u), 1.6); else at(doc, -5, 1.08, 0);
      blade.position.y = 3 - (st === 1 ? Math.sin(Math.PI * clamp(u * 1.6)) * 1.4 : 0);
      chunks.forEach((c, i) => {
        c.visible = g >= 1.5;
        const table = [-5 + (i - 1.5) * 0.55, 1.3, 0];
        if (g < 2) at(c, -5 + (i - 1.5) * 0.55 * clamp((g - 1.5) * 2), 1.3, 0);
        else if (g < 4 || i === 0 || i === 3) fly(c, table, slot(i), ease(clamp((g - 2) * 1.6 - i * 0.15)), 1.6);
        else fly(c, slot(i), [8.5 + (i - 1.5) * 0.7, 1.3, 0.4], ease(clamp((g - 4) * 2)), 1.2);
        paint(c, g < 3 || (g >= 3.7 && (i === 1 || i === 2)) ? SIGNAL : T.fill);
      });
      probe.visible = st === 3;
      fly(probe, [8.5, 2.5, 0.2], [1.3, 2.3, -1.2], ease(clamp(u * 2)), 1);
      const scan = st === 3 && u > 0.4 && u < 0.85 ? Math.floor(t * 10) % cells.length : -1;
      cells.forEach((c, i) => paint(c, i === scan || (g >= 5.3 && i === home[1]) ? SIGNAL : T.shade));
      lines.forEach((l, i) => (l.visible = g >= 4.45 + i * 0.13));
      pill.visible = wire.visible = g >= 5.3;
    } };
  },

  // ---- Voice-to-Task: four channels in, task cards on a board, confirmation back ----
  voicetask({ T, mk, box, at, paint, fly, ride }) {
    const zs = [-3, -1, 1, 3];
    const heads = zs.map((z) => {
      at(box(0.9, 0.2, 0.9, T.shade), -10, 0.1, z);
      at(box(0.14, 3, 0.14, T.fill), -10, 1.6, z);
      return at(box(1.0, 0.7, 0.25, T.fill), -10, 3.3, z);
    });
    const rings = [0, 1, 2].map((i) => {
      const r = mk(new THREE.TorusGeometry(1.5, 0.08, 6, 28), i === 1 ? SIGNAL : T.fill);
      r.rotation.y = Math.PI / 2;
      return at(r, -5.7 + i * 0.7, 2.4, 0);
    });
    at(box(2.6, 0.3, 2.6, T.shade), -5, 0.15, 0);
    at(box(2, 1, 2, T.shade), 0, 0.5, 0);                               // the press that splits a note into tasks
    for (const z of [1.6, -1.6]) at(box(0.4, 4.4, 0.4, T.fill), 0, 2.2, z);
    at(box(1.4, 0.7, 3.8, T.shade), 0, 4.7, 0);
    const head = box(1.3, 0.35, 1.7, SIGNAL);
    at(box(6.6, 4.2, 0.2, T.shade), 7.5, 2.9, -1.6);                    // the task board
    for (const x of [5, 10]) at(box(0.2, 0.8, 0.2, T.fill), x, 0.4, -1.6);
    for (const x of [6.45, 8.55]) at(box(0.06, 3.8, 0.06, T.ink), x, 2.9, -1.48);
    for (const [x, y] of [[5.4, 4.4], [7.5, 4.4], [7.5, 3.7], [9.6, 4.4]]) at(box(1.6, 0.5, 0.08, T.fill), x, y, -1.46);
    const cards = [0, 1, 2].map(() => box(1.6, 0.5, 0.08, SIGNAL));
    const blob = mk(new THREE.IcosahedronGeometry(0.42, 0), SIGNAL);
    const pulse = mk(new THREE.SphereGeometry(0.26, 10, 8), SIGNAL);
    const S = [[-8, 2.4, 0], [-5, 2.4, 0], [0, 1.5, 0]];
    return { focus: [-10, -5, 0, 7.5, -10], update(g, t, lap) {
      const st = Math.floor(g), u = g - st, m = lap % 4, mast = [-10, 3.3, zs[m]];
      heads.forEach((h, i) => paint(h, i === m && (st === 0 || g >= 4.85) ? SIGNAL : T.fill));
      ride(blob, S, Math.min(g, 2.99), mast);
      blob.visible = g < 2.6; blob.rotation.y = t * 2;
      rings.forEach((r, i) => { const s = 1 + (st === 1 ? 0.15 * Math.sin(t * 9 + i) : 0); r.scale.set(s, s, 1); r.rotation.z = t * (i === 1 ? -0.7 : 0.45); });
      at(head, 0, 3.6 - (st === 2 ? Math.sin(Math.PI * clamp(u * 2 - 0.6)) * 1.7 : 0), 0);
      cards.forEach((c, i) => {
        c.visible = g >= 2.6;
        const from = [0, 1.15 + i * 0.2, 0], to = [5.4 + i * 2.1, 3.0 - i * 0.7, -1.45];
        const k = g < 3 ? 0 : ease(clamp((g - 3) * 1.5 - i * 0.2));
        fly(c, from, to, k, 1.8);
        c.rotation.x = -Math.PI / 2 * (1 - k);                          // lies flat on the press, stands up on the board
      });
      pulse.visible = st === 4;
      fly(pulse, [7.5, 2.9, -1.3], mast, ease(clamp(u * 1.3)), 3.5);
    } };
  },

  // ---- Order-to-print: shop, order reader, artwork drawers, carrier switch, printer ----
  print({ T, box, cyl, at, paint, fly, ride }) {
    at(box(3, 2.6, 2.4, T.fill), -10.5, 1.3, -0.4);                     // the Shopify store
    at(box(3.3, 0.22, 1.1, SIGNAL), -10.5, 2.3, 1.2);
    at(box(0.8, 1.5, 0.06, T.shade), -10.5, 0.75, 0.83);
    at(box(2.4, 1, 2.2, T.shade), -6, 0.5, 0);                          // order reader
    const bar = at(box(0.14, 0.14, 2.2, SIGNAL), -6, 1.45, 0);
    const drawers = [];                                                 // the Dropbox artwork library
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) drawers.push(at(box(0.95, 0.7, 1.1, T.shade), -2.9 + c * 1.0, 0.4 + r * 0.76, -2.4));
    const pick = 6;
    at(cyl(0.3, 0.4, 1.2, 8, T.shade), 3, 0.6, 0);                      // carrier switch and two carriers
    const arm = at(box(2.6, 0.16, 0.3, T.fill), 3, 1.3, 0);
    const lanes = [1.9, -1.9].map((z) => at(box(1.6, 1, 1.4, T.fill), 5.2, 0.5, z));
    at(box(3.6, 1.3, 2.6, T.shade), 9, 1.15, 0);                        // the print supplier
    for (const [x, z] of [[7.4, 1.1], [10.6, 1.1], [7.4, -1.1], [10.6, -1.1]]) at(box(0.2, 0.5, 0.2, T.fill), x, 0.25, z);
    const roll = at(cyl(0.32, 0.32, 2.8, 10, T.fill), 9, 2.0, 0);
    roll.rotation.x = Math.PI / 2;
    const ticket = box(1.0, 0.08, 1.4, T.fill);
    const art = box(1.1, 1.3, 0.08, SIGNAL);
    const sheet = box(2.2, 0.05, 2.0, SIGNAL);
    const tag = box(0.5, 0.32, 0.08, SIGNAL);
    const S = [[-8.3, 1.3, 0.6], [-6, 1.06, 0], [-1.5, 1.7, 0], [3, 1.9, 0], [9, 2.6, 0]];
    return { focus: [-10.5, -6, -1.5, 3.5, 9, -10.5], update(g, t) {
      const st = Math.floor(g), u = g - st;
      ride(ticket, S, g, [-10.5, 1, 1]);
      ticket.visible = g < 4.5;
      bar.position.x = -6 + (st === 1 ? Math.sin(u * Math.PI * 3) * 0.45 : 0);
      const scan = st === 2 && u < 0.6 ? Math.floor(t * 9) % drawers.length : -1;
      drawers.forEach((d, i) => { paint(d, i === scan || (i === pick && g >= 2.6) ? SIGNAL : T.shade); d.position.z = -2.4 + (i === pick ? clamp((g - 2.6) * 4) * 0.6 : 0); });
      art.visible = g >= 2.7 && g < 4.5;
      const tp = ticket.position, dp = drawers[pick].position;
      if (g < 3) fly(art, [dp.x, dp.y + 0.2, dp.z + 0.6], [tp.x, tp.y + 0.8, tp.z], ease(clamp((g - 2.7) * 3.4)), 0.8);
      else at(art, tp.x, tp.y + 0.8, tp.z);
      arm.rotation.y = -0.55 * ease(clamp((g - 3.4) * 2.5));
      paint(lanes[0], g >= 3.6 ? SIGNAL : T.fill);
      roll.rotation.y = st === 4 ? t * 6 : 0;
      sheet.visible = g >= 4.5;
      at(sheet, 9 + clamp((g - 4.5) * 2) * 2.6, 1.82, 0);
      tag.visible = g >= 5;
      fly(tag, [9, 2.4, 0], [-10.5, 2.9, -0.4], ease(clamp(u * 1.4)), 3.5);
    } };
  },

  // ---- Catalogue SKUs: a wall of variants, scanned, reported, then updated in batches ----
  sku({ T, box, at, paint }) {
    const cubes = [];
    for (let c = 0; c < 12; c++) for (let r = 0; r < 6; r++) {
      const n = c * 6 + r;
      cubes.push({ q: box(0.66, 0.66, 0.66, T.fill), c, x: -5.2 + c * 0.95, z: -2.4 + r * 0.95, ok: (n * 0.61803) % 1 < 0.449 });
    }
    const demo = cubes.findIndex((c, i) => i > 20 && c.ok);
    at(box(0.2, 3.4, 4.2, T.shade), -9.5, 1.7, 0);                      // supplier lookup table
    const rows = [0, 1, 2, 3, 4, 5].map((i) => at(box(0.08, 0.3, 3.4, i % 2 ? T.fill : SIGNAL), -9.36, 3.0 - i * 0.5, 0));
    const bar = box(0.2, 0.2, 6.6, SIGNAL), p1 = box(0.16, 2, 0.16, T.fill), p2 = box(0.16, 2, 0.16, T.fill);
    at(box(8, 2.6, 0.16, T.shade), 0, 3.4, -4.4);                       // the report board
    for (const x of [-3.5, 3.5]) at(box(0.2, 2.1, 0.2, T.fill), x, 1.05, -4.4);
    at(box(7, 0.7, 0.06, T.fill), 0, 3.4, -4.28);
    const orange = box(1, 0.7, 0.08, SIGNAL);
    const logs = [0, 1, 2, 3, 4].map((i) => at(box(1.8, 0.16, 2.2, i === 4 ? SIGNAL : T.fill), 9.5, 0.08 + i * 0.2, 0));
    return { focus: [0, -9.5, 0, 0, 0, 9.5], update(g) {
      const st = Math.floor(g), u = g - st, sx = -6.2 + 12.4 * clamp(g - 2);
      bar.visible = p1.visible = p2.visible = st === 2;
      at(bar, sx, 2.1, 0); at(p1, sx, 1.05, 3.2); at(p2, sx, 1.05, -3.2);
      rows.forEach((r, i) => (r.visible = g >= 1 + i * 0.14));
      cubes.forEach((cb, i) => {
        const s = ease(clamp(g * 14 - cb.c - 0.5));
        cb.q.visible = s > 0.01;
        cb.q.scale.setScalar(Math.max(s, 0.01));
        const seen = g >= 3 || (g >= 2 && cb.x < sx);
        const reverted = i === demo && g > 5.3 && g < 5.65;
        paint(cb.q, seen && !reverted ? (cb.ok ? SIGNAL : T.shade) : T.fill);
        const hop = st === 4 && cb.ok ? Math.sin(Math.PI * clamp(u * 15 - cb.c)) * 0.5 : 0;
        at(cb.q, cb.x, 0.34 + hop, cb.z);
      });
      const w = 7 * 0.449 * ease(clamp((g - 3) * 1.6));
      orange.visible = w > 0.02;
      orange.scale.x = Math.max(w, 0.02);
      at(orange, -3.5 + w / 2, 3.4, -4.26);
      logs.forEach((l, i) => (l.visible = g >= 5 + i * 0.17));
    } };
  },
};

export function buildScene(section, THEMES) {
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
  const mk = (geo, color = T.fill, parent = scene) => {
    const m = new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    const o = new THREE.Group();
    o.add(new THREE.Mesh(geo, m), new THREE.LineSegments(new THREE.EdgesGeometry(geo, 24), ink));
    o.m = m;
    parent.add(o);
    return o;
  };
  const at = (o, x, y, z) => (o.position.set(x, y, z), o);
  const fly = (o, a, b, k, arc = 0) => at(o, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + Math.sin(Math.PI * k) * arc, a[2] + (b[2] - a[2]) * k);
  const kit = {
    T, scene, mk, at, fly,
    box: (w, h, d, c, p) => mk(new THREE.BoxGeometry(w, h, d), c, p),
    cyl: (r1, r2, h, n, c, p) => mk(new THREE.CylinderGeometry(r1, r2, h, n), c, p),
    paint: (o, c) => o.m.color.setHex(c),
    // a flat picture that always faces the viewer (a speech bubble, a PDF page)
    pic(w, h, drawing) {
      const c = document.createElement('canvas');
      c.width = 320; c.height = Math.round(320 * h / w);
      drawing(c.getContext('2d'), c.width, c.height);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
      o.scale.set(w, h, 1);
      scene.add(o);
      return o;
    },
    // move to station i in the first half of step i, then wait there while the station works
    ride(o, S, g, start) {
      const i = Math.min(Math.floor(g), S.length - 1);
      if (Math.floor(g) >= S.length) return at(o, ...S[i]);
      return fly(o, i === 0 ? start : S[i - 1], S[i], ease(clamp((g - i) * 2)), 0.4);
    },
  };
  scene.add(new THREE.GridHelper(200, 100, T.grid, T.grid));
  const sc = SCENES[section.dataset.scene](kit);
  // a numbered flag over the place where the current step is happening
  const flags = steps.map((_, i) => {
    const c = document.createElement('canvas'); c.width = c.height = 96;
    const x = c.getContext('2d');
    x.fillStyle = '#f0461c'; x.fillRect(0, 0, 96, 96);
    x.fillStyle = '#fff'; x.font = '700 60px Menlo, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(String(i + 1), 48, 52);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex }));
    f.scale.set(1.05, 1.05, 1);
    scene.add(f);
    return f;
  });

  const dir = new THREE.Vector3(0.52, 0.5, 1).normalize();
  let follow = false, camX = 0;
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    follow = w < 560;                                   // on a phone the camera moves to the step in progress
    const viewH = Math.max((follow ? 15 : 30) * h / w, follow ? 0 : 11.5);
    const viewW = viewH * w / h;
    camera.left = -viewW / 2; camera.right = viewW / 2; camera.top = viewH / 2; camera.bottom = -viewH / 2;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  const n = steps.length, total = n * STEP + 2;
  let active = -1;
  function draw(t) {
    const g = Math.min(n - 0.001, (t % total) / STEP);
    const now = Math.floor(g);
    sc.update(g, t, Math.floor(t / total));
    if (now !== active) {
      active = now;
      showIO(now);
      steps.forEach((li, k) => { li.classList.toggle('now', k === now); li.classList.toggle('done', k < now); });
    }
    proc.style.setProperty('--p', ((g + 0.001) / n).toFixed(3));
    showIO.progress(g - now);
    flags.forEach((f, k) => { f.visible = k === now; f.position.set(sc.focus[k], 5.6 + sc.focus[k] * 0.09 + Math.sin(t * 3) * 0.12, 0); });
    camX += ((follow ? sc.focus[now] : 0) - camX) * (follow ? 0.06 : 1);
    const look = new THREE.Vector3(camX, 2.3, 0);
    camera.position.copy(look).addScaledVector(dir, 60);
    camera.lookAt(look);
    renderer.render(scene, camera);
  }
  return { section, draw, visible: false };
}

// Pictures for the steps, so the process reads without the technical words.
const ICONS = {
  mic: 'M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7',
  text: 'M4 6h16M4 10h16M4 14h10M4 18h13',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13zM15.5 15.5L21 21',
  check: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM7.5 12.5l3 3l6-7',
  doc: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
  send: 'M3 11l18-8l-7 18l-3-7zM11 14l10-11',
  upload: 'M12 16V4M7 9l5-5l5 5M4 20h16',
  cut: 'M4 4h16v16H4zM4 12h16M12 4v16',
  db: 'M5 6c0-1.7 3.1-3 7-3s7 1.3 7 3s-3.1 3-7 3s-7-1.3-7-3zM5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3',
  ask: 'M4 4h16v12H10l-5 4v-4H4zM9.5 8.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .8-1 1.7',
  pen: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',
  pin: 'M12 21s-6-6-6-11a6 6 0 0 1 12 0c0 5-6 11-6 11zM12 8a2 2 0 1 0 0 4a2 2 0 0 0 0-4z',
  chat: 'M4 4h16v12H10l-5 4v-4H4zM8 9h8M8 12h5',
  task: 'M4 6l2 2l3-3M4 13l2 2l3-3M12 7h8M12 14h8M12 20h8M4 20h3',
  cart: 'M3 4h3l2.5 11h9L20 7H7M9.5 20a1 1 0 1 0 0-2a1 1 0 0 0 0 2zM17 20a1 1 0 1 0 0-2a1 1 0 0 0 0 2z',
  scan: 'M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16',
  image: 'M4 5h16v14H4zM4 16l5-5l4 4l3-3l4 4M15 7a1 1 0 1 0 0 2a1 1 0 0 0 0-2z',
  truck: 'M3 6h11v10H3zM14 10h4l3 3v3h-7zM7 19a2 2 0 1 0 0-4a2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4a2 2 0 0 0 0 4z',
  print: 'M7 8V3h10v5M7 17H5V8h14v9h-2M7 13h10v8H7z',
  tag: 'M3 12V4h8l10 10l-8 8zM7.5 7a1 1 0 1 0 0 2a1 1 0 0 0 0-2z',
  download: 'M12 4v12M7 11l5 5l5-5M4 20h16',
  table: 'M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  chart: 'M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3',
  batch: 'M4 5h16v4H4zM4 11h16v4H4zM4 17h16v3H4z',
  undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10H8',
  inbox: 'M4 13l3-8h10l3 8v6H4zM4 13h5l1 2h4l1-2h5',
  box: 'M4 8l8-4l8 4v8l-8 4l-8-4zM4 8l8 4l8-4M12 12v8',
};
const svg = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n] || ICONS.box}"/></svg>`;

// The "now happening" card between a drawing and its step list: which step is running,
// what goes into it, and (once the step has done its work) what comes back.
export function ioPanel(proc) {
  const steps = [...proc.children];
  steps.forEach((li) => li.insertAdjacentHTML('afterbegin', `<i class="ic">${svg(li.dataset.ic)}</i>`));
  const el = document.createElement('div');
  el.className = 'io';
  el.innerHTML = '<div class="now"><i class="ic"></i><div><small></small><strong></strong><p></p></div></div><div class="gin"><small>Goes in</small><p></p></div><div class="out"><small>Comes back</small><p></p></div><span class="timer"></span>';
  proc.before(el);
  const q = (sel) => el.querySelector(sel);
  const show = (i) => {
    const li = steps[i];
    q('.now .ic').innerHTML = svg(li.dataset.ic);
    q('.now small').textContent = `Now happening · step ${i + 1} of ${steps.length}`;
    q('.now strong').textContent = li.querySelector('b').textContent;
    q('.now p:last-child').textContent = li.querySelector('span').textContent;
    q('.gin p').textContent = li.dataset.in || '';
    q('.out > p').textContent = li.dataset.out || '';
  };
  show.progress = (u) => { el.style.setProperty('--u', u.toFixed(3)); el.classList.toggle('got', u > 0.5); };
  return show;
}
