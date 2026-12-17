// Draws the beach from the sim's state. Reads, never writes: nothing here can
// change what gets logged or scored. All art is drawn in code.

import { kidCol, kidRowAt, seaFrontRow } from './sim.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
// Accepts '#rrggbb' or the 'rgb(r,g,b)' that mix() returns, so mixes can nest.
const hex = (h) => (h[0] === '#' ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : h.match(/\d+/g).map(Number));
const mix = (a, b, t) => {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * clamp01(t))).join(',')})`;
};

const SAND = { top: '#F9E8BF', side: '#E2C185', deep: '#CFA96B' };
const NEIGHBOUR = { top: '#E4E3D2', side: '#B9BFB4', deep: '#9AA39C' };

export function createRenderer(canvas, sim) {
  const ctx = canvas.getContext('2d');
  const { cols, rows, maxHeight } = sim.cfg.grid;
  const { seaTop, beachTop, beachBottom } = sim.cfg.scene;
  const s = sim.state;

  let W = 0, H = 0, cw = 0, ch = 0, grain = null;
  let prev = new Uint8Array(cols * rows);
  let prevNeighbour = new Uint8Array(cols * rows);
  const pops = new Map(); // cell index -> time of last handful
  const particles = [];
  const ripples = [];
  let wet = 0; // how far up the beach the sand is still dark, in rows
  let lastNow = 0;
  let neighbourRow = null; // where the neighbour settled, once they have

  function resize() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cw = W / cols;
    ch = (H * (beachBottom - beachTop)) / rows;
    // Sand grain, drawn once.
    grain = document.createElement('canvas');
    grain.width = Math.round(W); grain.height = Math.round(H * (1 - beachTop));
    const g = grain.getContext('2d');
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 1400; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(150,105,55,0.22)';
      g.fillRect(rnd() * grain.width, rnd() * grain.height, 1.4, 1.4);
    }
  }

  const beachY = () => H * beachTop;
  const cellX = (c) => (c + 0.5) * cw;
  const cellBase = (r) => beachY() + (r + 0.82) * ch;
  const unit = () => ch * 0.2;

  function ellipse(x, y, rx, ry) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(rx, 0.1), Math.max(ry, 0.1), 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- feedback the app asks for ------------------------------------------

  function puff(x, y, n = 7, color = SAND.top) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI * (0.15 + 0.7 * Math.random());
      const v = 40 + Math.random() * 70;
      particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.45 + Math.random() * 0.25, age: 0, color, size: 1.5 + Math.random() * 2 });
    }
  }
  const ripple = (nx, ny, color = 'rgba(255,255,255,0.8)') => ripples.push({ x: nx * W, y: ny * H, age: 0, color });

  // ---- scene ---------------------------------------------------------------

  function sky(p, q) {
    const g = ctx.createLinearGradient(0, 0, 0, H * seaTop);
    g.addColorStop(0, mix(mix('#8ACDEA', '#F0A56E', p * p), '#B9697B', q));
    g.addColorStop(1, mix(mix('#E6F5F2', '#FFD9A3', p), '#FFB170', q));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H * seaTop + 1);

    const sx = W * (0.2 + 0.52 * p);
    const sy = H * seaTop * (0.18 + 0.7 * p + 0.3 * q);
    const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 90);
    glow.addColorStop(0, `rgba(255,236,170,${0.75})`);
    glow.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(sx - 90, sy - 90, 180, 180);
    ctx.fillStyle = mix('#FFF6CF', '#FF9A55', p);
    ellipse(sx, sy, 19, 19);
    return sx;
  }

  function sea(p, q, sunX, t) {
    const y0 = H * seaTop, y1 = beachY() + ch;
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, mix(mix('#3B9DBB', '#56709F', p), '#5A5C8C', q));
    g.addColorStop(1, mix('#9BE0D5', '#EEC0A0', p * 0.8));
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, W, y1 - y0);
    // The sun's path on the water.
    ctx.fillStyle = `rgba(255,240,200,${0.25 + 0.3 * p})`;
    for (let i = 0; i < 7; i++) {
      const w = 10 + i * 9 + 6 * Math.sin(t / 500 + i);
      ctx.fillRect(sunX - w / 2, y0 + 4 + i * ((beachY() - y0) / 8), w, 2);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 4; i++) {
      const y = y0 + (i + 0.6) * ((beachY() - y0) / 4.4);
      ctx.beginPath();
      for (let x = -10; x <= W + 10; x += 12) ctx.lineTo(x, y + Math.sin(x / 34 + t / (900 + i * 160) + i * 2) * 2.2);
      ctx.stroke();
    }
  }

  function beach(p) {
    const y0 = beachY() - 2;
    const g = ctx.createLinearGradient(0, y0, 0, H);
    g.addColorStop(0, '#D9BA80');
    g.addColorStop(0.16, '#EFD6A2');
    g.addColorStop(1, '#F5E2B6');
    ctx.fillStyle = g;
    ctx.fillRect(0, y0, W, H - y0);
    ctx.drawImage(grain, 0, y0);
    if (wet > 0.05) {
      const g2 = ctx.createLinearGradient(0, y0, 0, y0 + wet * ch + 14);
      g2.addColorStop(0, 'rgba(150,110,70,0.30)');
      g2.addColorStop(0.85, 'rgba(150,110,70,0.24)');
      g2.addColorStop(1, 'rgba(150,110,70,0)');
      ctx.fillStyle = g2;
      ctx.fillRect(0, y0, W, wet * ch + 14);
    }
    void p;
  }

  // Where the water's edge is right now, in rows up the beach.
  function waterReach(t) {
    let reach = 0.18 + 0.1 * Math.sin(t / 1500);
    if (s.wave) reach += Math.sin(Math.PI * clamp01(s.wave.t / s.wave.dur)) * (s.wave.reach + 0.25);
    const sb = s.setback;
    if (sb && sb.type === 'sea') {
      const pr = sb.t / sb.dur;
      reach = pr <= 0.6 ? Math.max(reach, seaFrontRow(pr, rows) + 0.4) : (rows + 0.4) * (1 - (pr - 0.6) / 0.4) ** 1.4;
    }
    return reach;
  }

  function water(reach, t) {
    const edge = (x) => beachY() + reach * ch + Math.sin(x / 38 + t / 650) * 3.5 + Math.sin(x / 15 + t / 420) * 1.5;
    ctx.beginPath();
    ctx.moveTo(0, beachY() - 2);
    for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, edge(x));
    ctx.lineTo(W, beachY() - 2);
    ctx.closePath();
    ctx.fillStyle = 'rgba(150,220,214,0.72)';
    ctx.fill();
    ctx.beginPath();
    for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, edge(x));
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, edge(x) - 9 - 2 * Math.sin(x / 20 + t / 500));
    ctx.stroke();
  }

  // ---- things on the sand --------------------------------------------------

  function pile(c, r, h, pal, shade, pop) {
    const x = cellX(c), by = cellBase(r), u = unit();
    ctx.fillStyle = 'rgba(120,80,45,0.2)';
    ellipse(x - shade * h * u * 0.45, by + 1 + shade * h * 0.8, cw * 0.44 + shade * h * u * 0.35, ch * 0.17);
    for (let k = 0; k < h; k++) {
      const top = k === h - 1;
      const grow = top ? pop : 1;
      const w = cw * (0.92 - 0.085 * k) * (top ? 0.9 + 0.1 * pop : 1);
      const y = by - k * u;
      ctx.fillStyle = k % 2 ? pal.side : pal.deep;
      ctx.beginPath();
      ctx.roundRect(x - w / 2, y - u * grow, w, u * grow + 3, 6);
      ctx.fill();
      ctx.fillStyle = pal.top;
      ellipse(x, y - u * grow, w / 2, ch * 0.1);
    }
    if (h >= maxHeight) {
      // A full tower gets battlements.
      const y = by - h * u, w = cw * 0.5;
      ctx.fillStyle = pal.side;
      for (const dx of [-0.36, 0, 0.36]) ctx.fillRect(x + dx * w - 3.5, y - 6, 7, 7);
      ctx.fillStyle = pal.top;
      for (const dx of [-0.36, 0, 0.36]) ctx.fillRect(x + dx * w - 3.5, y - 7, 7, 2.5);
    }
  }

  const topOf = (c, r) => cellBase(r) - (s.heights[r * cols + c] || 0) * unit() - ch * 0.08;

  function flagStanding(x, y, t, color = '#E8553D', scale = 1) {
    const hgt = 34 * scale;
    ctx.strokeStyle = '#7A5A3A';
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.lineTo(x, y - hgt); ctx.stroke();
    const wv = Math.sin(t / 260) * 2.5;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x + 1, y - hgt);
    ctx.quadraticCurveTo(x + 11 * scale, y - hgt + 3 + wv, x + 21 * scale, y - hgt + 7 * scale + wv);
    ctx.quadraticCurveTo(x + 10 * scale, y - hgt + 11 * scale - wv, x + 1, y - hgt + 14 * scale);
    ctx.closePath();
    ctx.fill();
  }

  function flagLying(x, y, t) {
    if (!s.firstTouch || s.flag.state === 'lying') {
      // A slow pulse so the flag reads as something you can pick up.
      const a = 0.5 + 0.5 * Math.sin(t / 420);
      ctx.strokeStyle = `rgba(232,85,61,${0.18 + 0.22 * a})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(x, y, cw * 0.44 + a * 2, ch * 0.3 + a * 1.5, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.save();
    ctx.translate(x - 13, y + 4);
    ctx.rotate(-0.22);
    ctx.strokeStyle = '#7A5A3A'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(28, 0); ctx.stroke();
    ctx.fillStyle = '#E8553D';
    ctx.beginPath(); ctx.moveTo(28, 0); ctx.lineTo(13, -3); ctx.lineTo(16, -15); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function shell(x, y) {
    ctx.fillStyle = '#F8D2C2';
    ctx.strokeStyle = '#D99A86';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x, y + 5); ctx.arc(x, y + 5, 10, Math.PI * 1.08, Math.PI * 1.92); ctx.closePath(); ctx.fill(); ctx.stroke();
    for (const a of [1.25, 1.5, 1.75]) {
      ctx.beginPath(); ctx.moveTo(x, y + 5);
      ctx.lineTo(x + Math.cos(Math.PI * a) * 9, y + 5 + Math.sin(Math.PI * a) * 9); ctx.stroke();
    }
  }

  function seaweed(x, y) {
    ctx.strokeStyle = '#5E9B6B';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const d of [-6, 0, 6]) {
      ctx.beginPath();
      ctx.moveTo(x + d - 8, y + 5);
      ctx.bezierCurveTo(x + d - 3, y - 6, x + d + 3, y + 9, x + d + 8, y - 4 - Math.abs(d) * 0.3);
      ctx.stroke();
    }
  }

  const drawItem = (it, x, y) => (it.kind === 'shell' ? shell(x, y) : seaweed(x, y));

  // ---- the two visitors and the player -------------------------------------

  function person(x, y, { shirt, skin = '#C98A5E', hair = '#3A2A22', scale = 1, stride = 0, hat = null }) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = 'rgba(120,80,45,0.22)';
    ellipse(0, 1, 13, 4);
    ctx.strokeStyle = skin; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-3, -12); ctx.lineTo(-3 - stride * 7, 0); ctx.moveTo(3, -12); ctx.lineTo(3 + stride * 7, 0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-7, -24); ctx.lineTo(-10 + stride * 6, -15); ctx.moveTo(7, -24); ctx.lineTo(10 - stride * 6, -15); ctx.stroke();
    ctx.fillStyle = shirt;
    ctx.beginPath(); ctx.roundRect(-8, -28, 16, 18, 6); ctx.fill();
    ctx.fillStyle = skin; ellipse(0, -35, 7.5, 7.5);
    ctx.fillStyle = hair;
    ctx.beginPath(); ctx.arc(0, -36.5, 7.6, Math.PI, 0); ctx.fill();
    if (hat) {
      ctx.fillStyle = hat;
      ellipse(0, -39, 13, 3.5);
      ctx.beginPath(); ctx.arc(0, -39.5, 7, Math.PI, 0); ctx.fill();
    }
    ctx.restore();
  }

  function bubble(x, y, text) {
    ctx.font = '600 14px ui-rounded, system-ui, sans-serif';
    const w = ctx.measureText(text).width + 20;
    const bx = Math.min(Math.max(x - w / 2, 6), W - w - 6);
    ctx.fillStyle = 'rgba(255,255,255,0.96)';
    ctx.beginPath(); ctx.roundRect(bx, y - 30, w, 28, 12); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 6, y - 3); ctx.lineTo(x + 6, y - 3); ctx.lineTo(x, y + 5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3B2F2A';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, bx + 10, y - 16);
  }

  function kid(t) {
    const sb = s.setback;
    if (!sb || sb.type !== 'accident') return;
    const p = sb.t / sb.dur;
    const col = kidCol(p, cols);
    const row = kidRowAt(sb, col);
    const x = cellX(col), y = cellBase(row);
    // The ball stays just ahead.
    const bx = x + cw * 1.5, by = cellBase(kidRowAt(sb, col + 1.5)) - 9 - Math.abs(Math.sin(t / 110)) * 10;
    ctx.fillStyle = '#FFFFFF'; ellipse(bx, by, 9, 9);
    ctx.fillStyle = '#F2B544'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.arc(bx, by, 9, 0.2, 1.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#E8553D'; ctx.beginPath(); ctx.moveTo(bx, by); ctx.arc(bx, by, 9, 2.4, 3.6); ctx.closePath(); ctx.fill();
    person(x, y, { shirt: '#2BB3A3', scale: 0.92, stride: Math.sin(t / 70) });
    if (p > 0.5) bubble(Math.min(x, W - 50), Math.max(y - 50, beachY() + 34), 'Sorry!!');
  }

  function neighbour(t) {
    const sb = s.setback;
    const arriving = s.round === 3 && s.phase === 'round' ? clamp01((s.roundT - 9000) / 1500) : 0;
    const here = sb && sb.type === 'neighbour' ? 1 : s.round >= 4 ? 1 : arriving;
    if (!here) return;
    const row = sb && sb.type === 'neighbour' ? sb.target.row : neighbourRow ?? (s.flag.state === 'planted' ? s.flag.row : 6);
    if (sb && sb.type === 'neighbour') neighbourRow = row;
    const x = W + 16 - here * 30, y = cellBase(Math.max(1, row - 1.2));
    person(x, y, { shirt: '#5B7DB1', skin: '#E0B08A', hat: '#F3E3B3', stride: sb ? Math.sin(t / 160) * 0.5 : 0 });
    if (sb && sb.type === 'neighbour' && sb.t / sb.dur > 0.55) bubble(W - 92, y - 50, 'Just a bit more room!');
  }

  function sitter() {
    if (!s.sitting) return;
    const x = W * 0.5, y = H * beachBottom - 8;
    ctx.fillStyle = '#F4F1E6';
    ctx.beginPath(); ctx.roundRect(x - 34, y - 12, 68, 22, 6); ctx.fill();
    ctx.fillStyle = '#E8553D';
    for (const dx of [-22, -2, 18]) ctx.fillRect(x + dx, y - 12, 8, 22);
    ctx.fillStyle = '#F2B544';
    ctx.beginPath(); ctx.roundRect(x - 10, y - 26, 20, 22, 8); ctx.fill();
    ctx.fillStyle = '#C98A5E'; ellipse(x, y - 33, 8, 8);
    ctx.fillStyle = '#3A2A22';
    ctx.beginPath(); ctx.arc(x, y - 33, 8.2, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  }

  // ---- frame ---------------------------------------------------------------

  function trackChanges(now) {
    for (let i = 0; i < prev.length; i++) {
      const h = s.heights[i];
      const c = i % cols, r = Math.floor(i / cols);
      if (h > prev[i]) pops.set(i, now);
      if (h < prev[i]) puff(cellX(c), cellBase(r) - prev[i] * unit() * 0.5, 3 + prev[i], SAND.side);
      if (s.neighbour[i] && !prevNeighbour[i]) puff(cellX(c), cellBase(r) - 8, 5, NEIGHBOUR.top);
      prev[i] = h;
      prevNeighbour[i] = s.neighbour[i];
    }
  }

  function draw(now) {
    const dt = Math.min((now - lastNow) / 1000 || 0, 0.1);
    lastNow = now;
    const p = sim.dayProgress();
    const q = s.phase === 'sunset' ? clamp01(s.sunsetT / sim.cfg.sunsetMs) : s.phase === 'post' ? 1 : 0;
    const shade = 0.4 + 1.5 * p + 0.8 * q;
    trackChanges(now);

    ctx.clearRect(0, 0, W, H);
    const sunX = sky(p, q);
    sea(p, q, sunX, now);
    beach(p);

    const reach = waterReach(now);
    wet = Math.max(reach + 0.3, wet - dt * 0.9);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        if (s.neighbour[i]) pile(c, r, s.neighbour[i], NEIGHBOUR, shade, 1);
        else if (s.heights[i]) {
          const age = (now - (pops.get(i) || 0)) / 200;
          const pop = age < 1 ? 0.55 + 0.45 * (1 - (1 - age) ** 2) + 0.18 * Math.sin(age * Math.PI) : 1;
          pile(c, r, s.heights[i], SAND, shade, pop);
        }
      }
      for (const it of s.items) if (it.state !== 'held' && it.row === r) drawItem(it, cellX(it.col), topOf(it.col, r) - (s.heights[r * cols + it.col] ? 2 : -ch * 0.2));
      if (s.flag.state !== 'held' && s.flag.row === r) {
        const x = cellX(s.flag.col);
        if (s.flag.state === 'planted') flagStanding(x, topOf(s.flag.col, r), now);
        else flagLying(x, cellBase(r) - ch * 0.3, now);
      }
      if (neighbourRow != null && Math.round(neighbourRow) === r && s.neighbour.some((v) => v)) {
        // The neighbour's own flag, on their tallest tower.
        let best = -1;
        for (let c = 0; c < cols; c++) if (s.neighbour[r * cols + c] && (best < 0 || s.neighbour[r * cols + c] > s.neighbour[r * cols + best])) best = c;
        if (best >= 0) flagStanding(cellX(best), cellBase(r) - s.neighbour[r * cols + best] * unit() - ch * 0.08, now + 400, '#3F6FB0', 0.85);
      }
    }

    water(reach, now);
    kid(now);
    neighbour(now);
    sitter();

    // First-time hint: a soft pulse where the sand is.
    if (s.phase === 'round' && s.round === 1 && !s.firstTouch && s.roundT > 3500) {
      const a = (now / 900) % 1;
      ctx.strokeStyle = `rgba(255,255,255,${0.9 * (1 - a)})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cellX(4), cellBase(7) - ch * 0.3, 10 + a * 22, 0, Math.PI * 2); ctx.stroke();
    }

    // Sunset with the flag up: a little light around it.
    if (q > 0 && s.flag.state === 'planted') {
      const x = cellX(s.flag.col), y = topOf(s.flag.col, s.flag.row) - 24;
      for (let i = 0; i < 6; i++) {
        const a = now / 700 + (i * Math.PI) / 3;
        ctx.fillStyle = `rgba(255,244,200,${0.5 * q * (0.6 + 0.4 * Math.sin(now / 200 + i))})`;
        ellipse(x + 8 + Math.cos(a) * 22, y + Math.sin(a) * 16, 2.2, 2.2);
      }
    }

    for (let i = particles.length - 1; i >= 0; i--) {
      const g = particles[i];
      g.age += dt;
      if (g.age >= g.life) { particles.splice(i, 1); continue; }
      g.vy += 260 * dt; g.x += g.vx * dt; g.y += g.vy * dt;
      ctx.globalAlpha = 1 - g.age / g.life;
      ctx.fillStyle = g.color;
      ctx.fillRect(g.x, g.y, g.size, g.size);
    }
    ctx.globalAlpha = 1;
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.age += dt;
      if (rp.age > 0.4) { ripples.splice(i, 1); continue; }
      ctx.globalAlpha = 1 - rp.age / 0.4;
      ctx.strokeStyle = rp.color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, 6 + rp.age * 50, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Evening light over everything.
    ctx.fillStyle = `rgba(255,140,70,${0.1 * p + 0.1 * q})`;
    ctx.fillRect(0, 0, W, H);
    if (s.sitting) {
      ctx.fillStyle = 'rgba(60,40,60,0.08)';
      ctx.fillRect(0, 0, W, H);
    }
  }

  return {
    resize,
    draw,
    puff: (nx, ny) => puff(nx * W, ny * H),
    ripple,
    snapshot: () => canvas.toDataURL('image/jpeg', 0.82),
  };
}
