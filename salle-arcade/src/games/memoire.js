// Mémoire : retenir l'ordre dans lequel les boutons s'allument (repris de l'alchimie d'Aurélys).
import { clamp } from './kit.js';

const PADS = [['#ff3d7f', 'Rose'], ['#ffb000', 'Ambre'], ['#ffe14d', 'Soleil'], ['#19d3a2', 'Menthe'], ['#3d8bff', 'Azur'], ['#b14dff', 'Violet']];

export default {
  id: 'memoire',
  intro: 'Regardez l’ordre dans lequel les boutons s’allument, puis reproduisez-le. Trois séquences de plus en plus longues ; une erreur est pardonnée par séquence.',
  async run(el, k) {
    el.insertAdjacentHTML('beforeend', `<div class="mg-hud" id="mh"></div><div class="pads">${PADS.map(([c, n], i) => `<button class="pad" data-i="${i}" style="--c:${c}" aria-label="${n}"></button>`).join('')}</div><p class="verdict" id="mi" aria-live="polite">&nbsp;</p>`);
    const pads = [...el.querySelectorAll('.pad')], info = el.querySelector('#mi'), hud = el.querySelector('#mh');
    let good = 0, total = 0, input = null;
    pads.forEach((b, i) => k.on(b, 'pointerdown', (e) => { e.preventDefault(); if (input) input(i); }));
    k.on(window, 'keydown', (e) => { const i = '123456'.indexOf(e.key); if (i >= 0 && input) input(i); });
    for (const len of [4, 6, 8]) {
      if (k.signal.aborted) break;
      total += len;
      const seq = Array.from({ length: len }, () => Math.floor(Math.random() * PADS.length));
      hud.innerHTML = `<span>Séquence de <b>${len}</b></span><span>Justes <b>${Math.max(0, good)}</b> / ${total}</span>`;
      info.textContent = 'Regardez bien…'; pads.forEach((b) => (b.disabled = true));
      await k.wait(600);
      for (const i of seq) { pads[i].classList.add('lit'); await k.wait(len > 6 ? 340 : len > 4 ? 420 : 520); pads[i].classList.remove('lit'); await k.wait(150); }
      info.textContent = 'À vous ! (touches 1 à 6 au clavier)'; pads.forEach((b) => (b.disabled = false));
      let pos = 0, slip = false;
      await new Promise((next) => {
        k.signal.addEventListener('abort', next);
        input = (i) => {
          pads[i].animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], 160);
          if (i === seq[pos]) { pos++; good++; hud.innerHTML = `<span>Séquence de <b>${len}</b></span><span>Justes <b>${Math.max(0, good)}</b> / ${total}</span>`; if (pos === len) { input = null; info.textContent = 'Réussi !'; next(); } }
          else if (!slip) { slip = true; good -= 0.5; info.textContent = 'Presque… une seule erreur permise.'; }
          else { input = null; info.textContent = 'Raté, séquence suivante.'; next(); }
        };
      });
      await k.wait(600);
    }
    return clamp(good / total);
  },
};
