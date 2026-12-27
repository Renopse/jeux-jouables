// Saut : on rebondit de plateforme en plateforme le plus haut possible.
import { canvas, steer, clamp, rand } from './kit.js';

export default {
  id: 'saut',
  intro: 'Rebondissez de plateforme en plateforme et montez le plus haut possible en 45 secondes. Les bords de l’écran se rejoignent. Les plateformes roses cassent, les ressorts propulsent.',
  async run(el, k) {
    const W = 320, H = 480, G = 1500, JUMP = -720, TARGET = 9000, LIMIT = 45;
    const { c, g } = canvas(el, W, H);
    const st = steer(k, c);
    const p = { x: W / 2, y: H - 60, vx: 0, vy: JUMP, r: 13 };
    let cam = 0, top = 0, t = 0, over = false;
    const plats = [];
    const add = (y) => {
      const hard = clamp(-y / 12000);
      const r = Math.random();
      plats.push({ x: rand(10, W - 70), y, w: 60 - 15 * hard, kind: r < 0.12 + 0.18 * hard ? 'break' : r < 0.25 + 0.15 * hard ? 'move' : 'plain', spring: Math.random() < 0.06, dx: rand(40, 90) * (Math.random() < 0.5 ? -1 : 1) });
    };
    plats.push({ x: W / 2 - 40, y: H - 30, w: 80, kind: 'plain' });
    let lastY = H - 30;
    while (lastY > -H) { lastY -= rand(55, 85); add(lastY); }
    const hud = document.createElement('div'); hud.className = 'mg-hud'; el.prepend(hud);
    await k.loop((dt) => {
      t += dt;
      p.vx = st.dir * 300; p.x += p.vx * dt; if (p.x < 0) p.x += W; if (p.x > W) p.x -= W;
      p.vy += G * dt; p.y += p.vy * dt;
      for (const pl of plats) {
        if (pl.kind === 'move') { pl.x += pl.dx * dt; if (pl.x < 0 || pl.x + pl.w > W) pl.dx *= -1; }
        if (pl.gone || p.vy <= 0) continue;
        if (p.x > pl.x - 6 && p.x < pl.x + pl.w + 6 && p.y + p.r > pl.y && p.y + p.r < pl.y + 14 + p.vy * dt) {
          if (pl.kind === 'break') { pl.gone = true; continue; }
          p.vy = pl.spring ? JUMP * 1.6 : JUMP; p.y = pl.y - p.r;
        }
      }
      const climb = H * 0.45 - (p.y - cam);
      if (climb > 0) cam -= climb;
      top = Math.max(top, -(p.y - (H - 60)));
      while (lastY > cam - 80) { lastY -= rand(55, 70 + 40 * clamp(top / TARGET)); add(lastY); }
      for (let i = plats.length - 1; i >= 0; i--) if (plats[i].y - cam > H + 40) plats.splice(i, 1);
      if (p.y - cam > H + 40) over = true;
      draw();
      hud.innerHTML = `<span>Hauteur <b>${Math.floor(top / 10)} m</b></span><span>Temps <b>${Math.max(0, Math.ceil(LIMIT - t))} s</b></span>`;
      return !over && t < LIMIT;
    });
    function draw() {
      const sky = g.createLinearGradient(0, 0, 0, H);
      const h = (200 + top / 40) % 360;
      sky.addColorStop(0, `hsl(${h} 70% 22%)`); sky.addColorStop(1, `hsl(${h + 40} 70% 40%)`);
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      for (const pl of plats) {
        if (pl.gone) continue;
        g.fillStyle = pl.kind === 'break' ? '#ff7ab6' : pl.kind === 'move' ? '#ffc83d' : '#3df58a';
        g.beginPath(); g.roundRect(pl.x, pl.y - cam, pl.w, 10, 5); g.fill();
        if (pl.spring) { g.fillStyle = '#e6f0ff'; g.fillRect(pl.x + pl.w / 2 - 6, pl.y - cam - 9, 12, 9); }
      }
      g.fillStyle = '#3d8bff'; g.beginPath(); g.arc(p.x, p.y - cam, p.r, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x - 4, p.y - cam - 3, 3, 0, 7); g.arc(p.x + 5, p.y - cam - 3, 3, 0, 7); g.fill();
    }
    return clamp(top / TARGET);
  },
};
