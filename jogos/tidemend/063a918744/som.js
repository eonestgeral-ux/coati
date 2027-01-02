// Tidemend: som feito em código (sem ficheiros). Tudo na mesma escala, para nenhuma nota soar mal com outra.
'use strict';
const Som = (() => {
  let ac = null, mestre, eco, musica, efeitos, ruido, hum = null, prox = 0, ac0 = 0;
  const op = { musica: true, sons: true };
  const RE = 146.83, ESC = [0, 2, 4, 7, 9], nota = (g) => RE * Math.pow(2, (Math.floor(g / 5) * 12 + ESC[((g % 5) + 5) % 5]) / 12);
  const ACORDES = [[0, 7, 4, 14], [-3, 4, 0, 9], [-7, 0, 7, 12], [-5, 2, 7, 11]]; // meios tons a partir de ré
  const MELODIA = [5, 7, 8, 10, 9, 7, 8, 5, 7, 10, 12, 11, 10, 8, 7, 9]; let passo = 0;
  function acorda() {
    if (!ac) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      try { ac = new A(); } catch (e) { return; }
      mestre = ac.createDynamicsCompressor(); mestre.threshold.value = -16; mestre.ratio.value = 4; mestre.connect(ac.destination);
      musica = ac.createGain(); efeitos = ac.createGain(); eco = ac.createConvolver();
      const n = ac.sampleRate * 2.6 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.8); } eco.buffer = b;
      const e = ac.createGain(); e.gain.value = .34; eco.connect(e); e.connect(mestre); musica.connect(mestre); musica.connect(eco); efeitos.connect(mestre); efeitos.connect(eco);
      const m = ac.sampleRate * 4, r = ac.createBuffer(1, m, ac.sampleRate), q = r.getChannelData(0); let u = 0; for (let i = 0; i < m; i++) { u = u * .97 + (Math.random() * 2 - 1) * .03; q[i] = u * 6; } for (let i = 0; i < 4000; i++) q[i] = q[i] * i / 4000 + q[m - 4000 + i] * (1 - i / 4000); ruido = r;
      const mar = ac.createBufferSource(); mar.buffer = r; mar.loop = true; mar.loopEnd = (m - 4000) / ac.sampleRate; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; const g = ac.createGain(); g.gain.value = .1; const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = .11; lg.gain.value = .06; l.connect(lg); lg.connect(g.gain); l.start(); mar.connect(f); f.connect(g); g.connect(musica); mar.start();
      aplica();
    }
    if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
  }
  const aplica = () => { if (!ac) return; musica.gain.setTargetAtTime(op.musica ? .8 : 0, ac.currentTime, .2); efeitos.gain.setTargetAtTime(op.sons ? 1 : 0, ac.currentTime, .05); };
  const pronto = () => ac && ac.state === 'running';
  function pinga(fq, vol = .2, quando = 0, dura = 1.1, saida = efeitos) { // um toque de kalimba
    if (!pronto()) return; const t = ac.currentTime + quando;
    for (const [m, v, d] of [[1, 1, dura], [2.01, .28, dura * .5], [5.4, .1, .09]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = fq * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + .006); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g); g.connect(saida); o.start(t); o.stop(t + d + .03); }
  }
  function sopro(f0, f1, vol, dura, q = 1, quando = 0, tipo = 'bandpass') {
    if (!pronto()) return; const t = ac.currentTime + quando, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = ruido; s.loop = true; f.type = tipo; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dura); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.02, dura * .2)); g.gain.exponentialRampToValueAtTime(.0005, t + dura); s.connect(f); f.connect(g); g.connect(efeitos); s.start(t, Math.random() * 2); s.stop(t + dura + .02);
  }
  function baque(f = 190, vol = .35, quando = 0) { if (!pronto()) return; const t = ac.currentTime + quando, o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .45, t + .09); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0005, t + .16); o.connect(g); g.connect(efeitos); o.start(t); o.stop(t + .2); }
  // música: um acorde comprido de cada vez e umas notas soltas por cima
  let prox8 = 0, ic = 0;
  setInterval(() => {
    if (!pronto() || !op.musica || ac.currentTime < prox8) return; const t = ac.currentTime + .05, D = 9; prox8 = ac.currentTime + D - .6; const A = ACORDES[ic++ % 4];
    A.forEach((s, i) => { for (const d of [-3, 3]) { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'triangle'; o.detune.value = d; o.frequency.value = RE * Math.pow(2, s / 12); f.type = 'lowpass'; f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(900, t + D / 2); f.frequency.linearRampToValueAtTime(300, t + D); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.028 / (1 + i * .25), t + 2.6); g.gain.linearRampToValueAtTime(0, t + D + 1.4); o.connect(f); f.connect(g); g.connect(musica); o.start(t); o.stop(t + D + 1.5); } });
    for (let i = 0; i < 5; i++) if (Math.random() < .6) pinga(RE * 2 * Math.pow(2, (A[Math.random() * 4 | 0] + (Math.random() < .4 ? 12 : 0)) / 12), .035, .8 + i * 1.5 + Math.random() * .5, 2.2, musica);
  }, 400);
  document.addEventListener('visibilitychange', () => { if (!ac) return; document.hidden ? ac.suspend() : ac.resume().catch(() => {}); });
  return {
    op, aplica, acorda,
    pousa() { baque(170, .32); pinga(nota(MELODIA[passo++ % MELODIA.length]), .2); },
    encaixa(i = 0) { baque(230, .4); sopro(2400, 900, .25, .07, 2); [0, 2, 4].forEach((d, n) => pinga(nota(5 + i * 2 + d), .17, n * .06, 1.5)); },
    tique(k = 0) { sopro(3600, 2600, .22, .03, 5); pinga(1500 + k * 900, .025, 0, .07); },
    lata(k = 0) { sopro(1700 + k * 1600, 1300 + k * 1400, .5, .06, 3); pinga(700 + k * 900, .03, 0, .12); },
    abre() { sopro(900, 4200, .5, .5, 1.2); [0, 4, 7, 9, 12].forEach((d, n) => pinga(nota(7 + d), .15, .05 + n * .05, 1.8)); baque(300, .3); },
    papel() { for (let i = 0; i < 5; i++) sopro(2500 + Math.random() * 3000, 1500, .3, .06, 1.5, i * .035); },
    revela(r) { [[5, 7], [5, 8, 10], [5, 8, 10, 12, 15], [5, 7, 10, 12, 15, 17, 20, 22]][r].forEach((d, n) => pinga(nota(d), .17, n * (r > 1 ? .085 : .07), 1.2 + r * .7)); if (r > 1) sopro(300, 3000, .25, 1.1, .8); },
    onda() { sopro(240, 1100, .5, 1.6, .7); [0, 2, 4, 5, 7, 9, 10, 12].forEach((d, n) => pinga(nota(5 + d), .12, n * .09, 2)); },
    mare() { sopro(900, 160, .9, 4.2, .6, 0, 'lowpass'); for (let i = 0; i < 12; i++) pinga(nota(16 - i), .09, .2 + i * .24, 2); },
    nao() { baque(120, .2); }, plim(i = 0) { pinga(nota(10 + i % 7), .09, 0, .7); }, pega() { sopro(700, 1500, .18, .1, 1); pinga(nota(7), .1, 0, .4); }, botao() { baque(260, .16); pinga(nota(10), .06, 0, .3); },
    // zumbido que fica mais claro à medida que o alinhamento se aproxima (0 a 1)
    perto(k) { if (!pronto()) return; if (!hum && k > .02) { const o = ac.createOscillator(), p = ac.createOscillator(), g = ac.createGain(); o.frequency.value = nota(5); p.frequency.value = nota(8); g.gain.value = 0; o.connect(g); p.connect(g); g.connect(efeitos); o.start(); p.start(); hum = { o, p, g }; } if (hum) { hum.g.gain.setTargetAtTime(k * k * .07, ac.currentTime, .08); hum.p.detune.setTargetAtTime((1 - k) * 70, ac.currentTime, .05); } },
    vibra(ms) { if (op.sons) try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} },
  };
})();
