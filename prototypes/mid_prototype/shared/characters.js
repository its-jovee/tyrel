// The people on the beach, drawn over the sand from the game's state: the
// kid and the ball, the neighbour and their flag, and you, when you sit.
// Reads the sim, never writes it.

const clamp01 = (v) => Math.max(0, Math.min(1, v));

function person(ctx, x, y, { shirt, skin = '#C98A5E', hair = '#3A2A22', scale = 1, stride = 0, hat = null, facing = 1 }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * facing, scale);
  ctx.fillStyle = 'rgba(120,80,45,0.22)';
  ctx.beginPath(); ctx.ellipse(0, 1, 13, 4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = skin; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-3, -12); ctx.lineTo(-3 - stride * 7, 0); ctx.moveTo(3, -12); ctx.lineTo(3 + stride * 7, 0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-7, -24); ctx.lineTo(-10 + stride * 6, -15); ctx.moveTo(7, -24); ctx.lineTo(10 - stride * 6, -15); ctx.stroke();
  ctx.fillStyle = shirt;
  ctx.beginPath(); ctx.roundRect(-8, -28, 16, 18, 6); ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(0, -35, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = hair;
  ctx.beginPath(); ctx.arc(0, -36.5, 7.6, Math.PI, 0); ctx.fill();
  if (hat) {
    ctx.fillStyle = hat;
    ctx.beginPath(); ctx.ellipse(0, -39, 13, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -39.5, 7, Math.PI, 0); ctx.fill();
  }
  ctx.restore();
}

function bubble(ctx, W, x, y, text) {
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

export function drawCharacters(ctx, api, sim, now) {
  const s = sim.state;
  const sand = sim.sand;
  const W = api.width;
  const sc = api.scale / 3.25; // drawn for a 390px phone; grows with the grid

  // The kid, chasing a ball toward the sea.
  if (s.kid && s.setback) {
    const p = s.setback.t / s.setback.dur;
    const k = s.kid;
    const at = (x) => api.toScreen(x, sand.baseline[Math.max(0, Math.min(sand.cols - 1, Math.round(x)))]);
    const ball = at(k.ball);
    const by = ball.y - 9 * sc - Math.abs(Math.sin(now / 110)) * 12 * sc;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.arc(ball.x, by, 9 * sc, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F2B544'; ctx.beginPath(); ctx.moveTo(ball.x, by); ctx.arc(ball.x, by, 9 * sc, 0.2, 1.4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#E8553D'; ctx.beginPath(); ctx.moveTo(ball.x, by); ctx.arc(ball.x, by, 9 * sc, 2.4, 3.6); ctx.closePath(); ctx.fill();
    const q = at(k.x);
    person(ctx, q.x, q.y, { shirt: '#2BB3A3', scale: 1.25 * sc, stride: Math.sin(now / 70), facing: -1 });
    if (p > 0.45 && p < 0.95) bubble(ctx, W, Math.max(60, Math.min(q.x, W - 60)), q.y - 62 * sc, 'Sorry!!');
  }

  // The neighbour, on top of their castle, with their flag.
  const n = s.neighbour;
  if (n) {
    const x = Math.min(sand.cols - 5, n.front + 16);
    const q = api.toScreen(x, sand.topAt(x));
    const busy = s.setback && s.setback.type === 'neighbour';
    person(ctx, q.x, q.y, { shirt: '#5B7DB1', skin: '#E0B08A', hat: '#F3E3B3', scale: 1.15 * sc, stride: busy ? Math.sin(now / 160) * 0.5 : 0, facing: -1 });
    if (n.flag) api.flagStanding(n.flag.x, n.flag.y, now + 400, '#3F6FB0', 13);
    if (busy && s.setback.t / s.setback.dur > 0.5) bubble(ctx, W, q.x - 40, q.y - 58 * sc, 'Just a bit more room!');
  } else if (s.phase === 'round' && s.round === 3) {
    // They arrive during round 3, so the third setback has a face before it happens.
    const a = clamp01((s.roundT - 9000) / 1500);
    if (a > 0) {
      const x = sand.cols + 4 - a * 7;
      const q = api.toScreen(x, sand.topAt(Math.min(sand.cols - 1, Math.round(x))));
      person(ctx, q.x, q.y, { shirt: '#5B7DB1', skin: '#E0B08A', hat: '#F3E3B3', scale: 1.15 * sc, stride: a < 1 ? Math.sin(now / 160) * 0.5 : 0, facing: -1 });
    }
  }

  // You, on a towel, when you sit and watch the sea.
  if (s.sitting) {
    const x = sand.cols - 14;
    const q = api.toScreen(x, sand.topAt(x));
    ctx.save();
    ctx.translate(q.x, q.y);
    ctx.scale(sc, sc);
    ctx.fillStyle = '#F4F1E6';
    ctx.beginPath(); ctx.roundRect(-34, -6, 68, 8, 3); ctx.fill();
    ctx.fillStyle = '#E8553D';
    for (const dx of [-22, -2, 18]) ctx.fillRect(dx, -6, 8, 8);
    ctx.fillStyle = '#F2B544';
    ctx.beginPath(); ctx.roundRect(-10, -26, 20, 22, 8); ctx.fill();
    ctx.fillStyle = '#C98A5E';
    ctx.beginPath(); ctx.arc(0, -33, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3A2A22';
    ctx.beginPath(); ctx.arc(0, -33, 8.2, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
    ctx.restore();
  }
}
