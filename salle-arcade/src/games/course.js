// Course : une route qui défile, on esquive les voitures et on ramasse les tickets.
import { canvas, steer, clamp, rand } from './kit.js';

export default {
  id: 'course',
  intro: 'Esquivez les voitures et ramassez les tickets dorés pendant 40 secondes. Flèches gauche / droite, ou appuyez à gauche / à droite de l’écran.',
  async run(el, k) {
    const W = 320, H = 480, ROAD = { l: 40, r: 280 };
    const { c, g } = canvas(el, W, H);
    const st = steer(k, c);
    const car = { x: W / 2, y: H - 80, w: 26, h: 44 };
    let t = 0, speed = 220, scroll = 0, items = [], spawn = 0, coins = 0, seen = 0, crashes = 0, hurt = 0;
    const LIMIT = 40;
    const hud = document.createElement('div'); hud.className = 'mg-hud'; el.prepend(hud);
    await k.loop((dt) => {
      t += dt; speed = 220 + t * 7; scroll = (scroll + speed * dt) % 40;
      car.x = clamp(car.x + st.dir * 260 * dt, ROAD.l + car.w / 2, ROAD.r - car.w / 2);
      spawn -= dt;
      if (spawn <= 0) {
        spawn = Math.max(0.32, 0.9 - t * 0.012);
        const kind = Math.random() < 0.38 ? 'coin' : 'car';
        if (kind === 'coin') seen++;
        items.push({ kind, x: rand(ROAD.l + 20, ROAD.r - 20), y: -40, w: kind === 'coin' ? 18 : 26, h: kind === 'coin' ? 18 : 44, v: kind === 'car' ? rand(0.35, 0.7) : 1, hue: rand(0, 360) });
      }
      for (const it of items) it.y += speed * it.v * dt;
      for (const it of items) {
        if (it.hit || Math.abs(it.x - car.x) > (it.w + car.w) / 2 - 3 || Math.abs(it.y - car.y) > (it.h + car.h) / 2 - 3) continue;
        it.hit = true;
        if (it.kind === 'coin') coins++; else if (hurt <= 0) { crashes++; hurt = 1; }
      }
      hurt -= dt;
      items = items.filter((it) => it.y < H + 60 && !(it.hit && it.kind === 'coin'));
      draw();
      hud.innerHTML = `<span>Tickets <b>${coins}</b></span><span>Chocs <b>${crashes}</b></span><span>Temps <b>${Math.max(0, Math.ceil(LIMIT - t))} s</b></span>`;
      return t < LIMIT;
    });
    function draw() {
      g.fillStyle = '#1c7a3a'; g.fillRect(0, 0, W, H);
      g.fillStyle = '#2b2d3a'; g.fillRect(ROAD.l, 0, ROAD.r - ROAD.l, H);
      g.fillStyle = '#ffffffcc';
      for (let y = -40 + scroll; y < H; y += 40) { g.fillRect(W / 2 - 2, y, 4, 22); }
      g.fillStyle = '#ff3d7f'; g.fillRect(ROAD.l - 6, 0, 6, H); g.fillRect(ROAD.r, 0, 6, H);
      for (const it of items) {
        if (it.kind === 'coin') {
          g.fillStyle = '#ffc83d'; g.beginPath(); g.arc(it.x, it.y, 9, 0, 7); g.fill();
          g.fillStyle = '#8a5a00'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText('T', it.x, it.y + 4);
        } else carShape(it.x, it.y, `hsl(${it.hue} 80% 55%)`);
      }
      if (hurt <= 0 || Math.floor(hurt * 10) % 2) carShape(car.x, car.y, '#3df5ff', true);
    }
    function carShape(x, y, col, me) {
      g.fillStyle = col; g.beginPath(); g.roundRect(x - 13, y - 22, 26, 44, 7); g.fill();
      g.fillStyle = '#0b1030aa'; g.fillRect(x - 9, y + (me ? -14 : 4), 18, 10);
      g.fillStyle = '#111'; for (const dx of [-15, 13]) for (const dy of [-16, 8]) g.fillRect(x + dx, y + dy, 3, 9);
    }
    // score : part des tickets attrapés, moins 12 % par choc
    return clamp((seen ? coins / seen : 0) * (1 - 0.12 * crashes));
  },
};
