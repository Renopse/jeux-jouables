// Petits outils communs aux mini-jeux.
// Chaque jeu exporte { id, intro, run(el, k) } ; run renvoie une promesse du score, entre 0 et 1.
// k.signal est annulé si le joueur quitte la partie : le jeu doit alors tout arrêter.

export function kit(signal) {
  const on = (target, ev, fn, opts = {}) => target.addEventListener(ev, fn, { ...opts, signal });
  const wait = (ms) => new Promise((res) => { const t = setTimeout(res, ms); signal.addEventListener('abort', () => clearTimeout(t)); });
  // boucle d'animation avec dt en secondes ; s'arrête quand fn renvoie false ou que la partie est quittée
  const loop = (fn) => new Promise((res) => {
    let last = performance.now();
    const step = (t) => {
      if (signal.aborted) return res();
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      if (fn(dt) === false) return res();
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
  return { signal, on, wait, loop };
}

// Toile à taille logique fixe (w × h), mise à l'échelle de l'écran
export function canvas(el, w, h) {
  const c = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = w * dpr; c.height = h * dpr; c.className = 'mg-canvas';
  c.style.aspectRatio = `${w} / ${h}`;
  el.appendChild(c);
  const g = c.getContext('2d'); g.scale(dpr, dpr);
  return { c, g };
}

// Commande gauche / droite : flèches, A/D, Q/D, ou appui sur la moitié gauche / droite de la zone
export function steer(k, area) {
  const s = { left: false, right: false, get dir() { return (s.right ? 1 : 0) - (s.left ? 1 : 0); } };
  const key = (down) => (e) => {
    if (['ArrowLeft', 'KeyA', 'KeyQ'].includes(e.code)) { s.left = down; e.preventDefault(); }
    if (['ArrowRight', 'KeyD'].includes(e.code)) { s.right = down; e.preventDefault(); }
  };
  k.on(window, 'keydown', key(true)); k.on(window, 'keyup', key(false));
  const touches = new Map();
  const upd = () => { s.left = [...touches.values()].some((x) => x < 0); s.right = [...touches.values()].some((x) => x > 0); };
  const side = (e) => { const r = area.getBoundingClientRect(); return e.clientX < r.left + r.width / 2 ? -1 : 1; };
  k.on(area, 'pointerdown', (e) => { e.preventDefault(); touches.set(e.pointerId, side(e)); upd(); });
  k.on(area, 'pointermove', (e) => { if (touches.has(e.pointerId)) { touches.set(e.pointerId, side(e)); upd(); } });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) k.on(area, ev, (e) => { touches.delete(e.pointerId); upd(); });
  return s;
}

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const rand = (a, b) => a + Math.random() * (b - a);
