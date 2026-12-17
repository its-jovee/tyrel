// Pointer events on the beach canvas, turned into world input in cell
// coordinates. Touch, pen and mouse all arrive as pointers, so two fingers
// are two ids and a pinch needs nothing special here.

export function attachInput(canvas, renderer, send, { enabled = () => true } = {}) {
  const live = new Set();
  const cell = (e) => renderer.toCell(e.clientX, e.clientY);

  canvas.addEventListener('pointerdown', (e) => {
    if (!enabled(e)) return;
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* already released */ }
    live.add(e.pointerId);
    const c = cell(e);
    send('down', e.pointerId, c.x, c.y, e);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!live.has(e.pointerId)) return;
    e.preventDefault();
    const c = cell(e);
    send('move', e.pointerId, c.x, c.y, e);
  });
  const end = (kind) => (e) => {
    if (!live.has(e.pointerId)) return;
    live.delete(e.pointerId);
    const c = cell(e);
    send('move', e.pointerId, c.x, c.y, e);
    send(kind, e.pointerId, c.x, c.y, e);
  };
  canvas.addEventListener('pointerup', end('up'));
  canvas.addEventListener('pointercancel', end('cancel'));

  // Safari's own pinch-zoom, long-press callout and double-tap zoom: not on
  // the beach. touch-action: none in the CSS does most of it; this is the rest.
  for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });

  return { active: () => live.size };
}
