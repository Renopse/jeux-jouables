// Rythme : frapper quand le curseur traverse la zone lumineuse (repris de la forge d'Aurélys).
import { clamp } from './kit.js';

export default {
  id: 'rythme',
  intro: 'Frappez quand le curseur passe dans la zone lumineuse : Espace, ou touchez la piste. Huit coups, de plus en plus vifs.',
  async run(el, k) {
    el.insertAdjacentHTML('beforeend', `<div class="mg-hud" id="rh"></div><div class="rythme" id="rp"><div class="track"><div class="zone" id="rz"></div><div class="cursor" id="rc"></div></div></div><p class="verdict" id="rv" aria-live="polite">&nbsp;</p>`);
    const $ = (id) => el.querySelector('#' + id);
    const N = 8, scores = [];
    let n = 0, zc = 0.5, zw = 0.24, period = 1.6, phase = 0, done = false, resolve;
    const setZone = () => { zw = 0.24 - n * 0.02; period = 1.6 - n * 0.12; zc = 0.16 + Math.random() * 0.68; $('rz').style.left = (zc - zw / 2) * 100 + '%'; $('rz').style.width = zw * 100 + '%'; };
    const pos = () => 0.5 - 0.5 * Math.cos(phase * Math.PI * 2);
    const hud = () => { $('rh').innerHTML = `<span>Coup <b>${Math.min(n + 1, N)}</b> / ${N}</span><span>Précision <b>${scores.length ? Math.round(100 * scores.reduce((a, b) => a + b, 0) / scores.length) + ' %' : '—'}</b></span>`; };
    setZone(); hud();
    const end = new Promise((r) => (resolve = r));
    const strike = (e) => {
      if (e && e.preventDefault) e.preventDefault(); if (done) return;
      const d = Math.abs(pos() - zc), half = zw / 2;
      const sc = d <= half ? 1 - 0.3 * d / half : Math.max(0, 0.6 - (d - half) * 5);
      scores.push(sc); n++;
      $('rp').animate([{ filter: 'brightness(2)' }, { filter: 'none' }], 200);
      const v = $('rv'); v.textContent = sc >= 0.93 ? 'Parfait !' : sc >= 0.75 ? 'Bien' : sc >= 0.4 ? 'Juste' : 'Raté';
      v.className = 'verdict ' + (sc >= 0.75 ? 'good' : sc >= 0.4 ? '' : 'bad');
      hud();
      if (n >= N) { done = true; setTimeout(resolve, 500); } else setZone();
    };
    k.on($('rp'), 'pointerdown', strike);
    k.on(window, 'keydown', (e) => { if (e.code === 'Space' || e.code === 'Enter') strike(e); });
    k.loop((dt) => { phase += dt / period; $('rc').style.left = pos() * 100 + '%'; return !done; });
    await Promise.race([end, new Promise((r) => k.signal.addEventListener('abort', r))]);
    return clamp(scores.reduce((a, b) => a + b, 0) / N);
  },
};
