// Dessin de la salle, vue de dessus. Une case = TILE pixels.
import * as W from './world.js';

export const TILE = 48;

export function draw(g, vw, vh, s) {
  const { world, cam, t } = s;
  const size = W.roomSize(world);
  g.save();
  g.fillStyle = '#0d0620'; g.fillRect(0, 0, vw, vh);
  g.translate(Math.round(vw / 2 - cam.x * TILE), Math.round(vh / 2 - cam.y * TILE));

  // sol : damier aux couleurs de l'arcade
  for (let y = 0; y < size.h; y++) for (let x = 0; x < size.w; x++) {
    const wall = y < 2 || x === 0 || x === size.w - 1 || y === size.h - 1;
    if (wall) continue;
    g.fillStyle = (x + y) % 2 ? '#24124a' : '#2d175c'; g.fillRect(x * TILE, y * TILE, TILE, TILE);
  }
  // moquette « néon » : quelques motifs qui scintillent
  g.globalAlpha = 0.25;
  for (let y = 2; y < size.h - 1; y += 3) for (let x = 1; x < size.w - 1; x += 4) {
    g.strokeStyle = ['#ff3d7f', '#3df5ff', '#ffc83d'][(x + y) % 3];
    g.lineWidth = 2; g.beginPath(); g.arc(x * TILE + 24, y * TILE + 24, 8 + 2 * Math.sin(t * 2 + x + y), 0, 7); g.stroke();
  }
  g.globalAlpha = 1;
  // murs et enseigne
  g.fillStyle = '#120830'; g.fillRect(0, 0, size.w * TILE, 2 * TILE);
  g.fillStyle = '#0a0420';
  g.fillRect(0, 0, TILE, size.h * TILE); g.fillRect((size.w - 1) * TILE, 0, TILE, size.h * TILE); g.fillRect(0, (size.h - 1) * TILE, size.w * TILE, TILE);
  const glow = 0.6 + 0.4 * Math.sin(t * 3);
  g.font = '900 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = '#ff3d7f'; g.shadowBlur = 20 * glow; g.fillStyle = '#ff7ab6';
  g.fillText('★ SALLE D’ARCADE ★', size.w * TILE / 2, TILE);
  g.shadowBlur = 0;
  // porte
  const d = W.doorTile(world);
  g.fillStyle = '#ffc83d'; g.fillRect(d.x * TILE + 6, d.y * TILE, TILE - 12, 8);
  g.fillStyle = '#ffc83d88'; g.font = '12px system-ui'; g.fillText('sortie (bientôt)', d.x * TILE + TILE / 2, d.y * TILE + 28);

  // aide à la construction
  if (s.build) {
    for (let y = 0; y < size.h; y++) for (let x = 0; x < size.w; x++) if (W.canPlace(world, x, y)) {
      g.fillStyle = s.build.hover && s.build.hover.x === x && s.build.hover.y === y ? '#ffc83d66' : '#ffffff12';
      g.fillRect(x * TILE + 3, y * TILE + 3, TILE - 6, TILE - 6);
    }
  }

  // bornes, triées pour le chevauchement
  const cabs = W.cabinets(world).sort((a, b) => a.y - b.y);
  for (const c of cabs) cabinet(g, c, t, s);
  // reflets : fantômes devant leur borne
  for (const r of W.reflets(world)) {
    const c = world.cab[r.cab]; const col = (world.names[r.by] || {}).color || '#ffffff';
    avatar(g, c.x + 0.5 + 0.12 * Math.sin(t * 5 + c.x), c.y + 1.05, col, 0.5 + 0.15 * Math.sin(t * 4), 'up');
  }
  // joueurs
  const actors = [];
  if (s.partner && s.partner.visible) actors.push({ ...s.partner, alpha: 1 });
  actors.push({ ...s.me, alpha: 1 });
  actors.sort((a, b) => a.y - b.y);
  for (const a of actors) { avatar(g, a.x, a.y, a.color, a.alpha, a.dir, a.walk); label(g, a.x, a.y - 0.75, a.name); }
  // destination du toucher
  if (s.target) { g.strokeStyle = '#ffffff88'; g.lineWidth = 2; g.beginPath(); g.arc(s.target.x * TILE, s.target.y * TILE, 8 + 3 * Math.sin(t * 8), 0, 7); g.stroke(); }
  g.restore();
}

function cabinet(g, c, t, s) {
  const G = W.GAMES[c.game]; const x = c.x * TILE, y = c.y * TILE;
  const near = s.near && s.near.id === c.id;
  g.fillStyle = '#00000055'; g.fillRect(x + 6, y + TILE - 8, TILE - 12, 8);
  g.fillStyle = shade(G.color, -40); g.beginPath(); g.roundRect(x + 5, y - 10, TILE - 10, TILE + 4, 7); g.fill();
  g.fillStyle = G.color; g.beginPath(); g.roundRect(x + 5, y - 10, TILE - 10, 12, [7, 7, 0, 0]); g.fill();
  // écran animé
  const pulse = 0.55 + 0.45 * Math.sin(t * 4 + c.x * 1.7 + c.y);
  g.fillStyle = '#08041a'; g.fillRect(x + 10, y + 5, TILE - 20, 18);
  g.globalAlpha = pulse; g.fillStyle = G.color; g.fillRect(x + 12, y + 7, (TILE - 24) * ((t * 0.7 + c.x * 0.13) % 1), 14); g.globalAlpha = 1;
  g.fillStyle = '#ffffffaa'; g.fillRect(x + 14, y + 27, 6, 6); g.fillRect(x + TILE - 20, y + 27, 6, 6);
  if (near) { g.strokeStyle = '#ffc83d'; g.lineWidth = 3; g.beginPath(); g.roundRect(x + 2, y - 13, TILE - 4, TILE + 10, 9); g.stroke(); }
  g.font = '700 11px system-ui'; g.textAlign = 'center'; g.fillStyle = '#fff';
  g.fillText(G.name, x + TILE / 2, y - 18);
}

export function avatar(g, x, y, color, alpha = 1, dir = 'down', walk = 0) {
  const px = x * TILE, py = y * TILE;
  g.globalAlpha = alpha;
  g.fillStyle = '#00000055'; g.beginPath(); g.ellipse(px, py + 12, 12, 5, 0, 0, 7); g.fill();
  const bob = Math.sin(walk * 12) * 2;
  g.fillStyle = color; g.beginPath(); g.arc(px, py + bob - 2, 13, 0, 7); g.fill();
  g.strokeStyle = '#ffffffaa'; g.lineWidth = 2; g.stroke();
  const ex = dir === 'left' ? -4 : dir === 'right' ? 4 : 0, ey = dir === 'up' ? -6 : dir === 'down' ? 0 : -2;
  if (dir !== 'up') { g.fillStyle = '#fff'; g.beginPath(); g.arc(px - 4 + ex, py - 4 + ey + bob, 3, 0, 7); g.arc(px + 4 + ex, py - 4 + ey + bob, 3, 0, 7); g.fill(); g.fillStyle = '#1a1033'; g.beginPath(); g.arc(px - 4 + ex * 1.3, py - 4 + ey + bob, 1.4, 0, 7); g.arc(px + 4 + ex * 1.3, py - 4 + ey + bob, 1.4, 0, 7); g.fill(); }
  g.globalAlpha = 1;
}
function label(g, x, y, text) {
  if (!text) return;
  g.font = '600 12px system-ui'; g.textAlign = 'center'; const w = g.measureText(text).width + 10;
  g.fillStyle = '#000a'; g.beginPath(); g.roundRect(x * TILE - w / 2, y * TILE - 9, w, 18, 9); g.fill();
  g.fillStyle = '#fff'; g.fillText(text, x * TILE, y * TILE);
}
function shade(hex, d) {
  const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, v + d));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
