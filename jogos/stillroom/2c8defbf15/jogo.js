// Stillroom: deslizar as peças até fazer a figura, procurar os objetos, ganhar o cartão (em algumas cenas, um gesto antes).
(() => {
'use strict';
const W = 1280, H = 720;
const palco = document.getElementById('palco');
const Q = new URLSearchParams(location.search);
const coati = (() => { try { return parent !== window && parent.coati || null; } catch (e) { return null; } })();

// ───────── estado e língua
let est = { feitas: {}, facil: false };
try { Object.assign(est, JSON.parse(localStorage.getItem('stillroom') || '{}')); } catch (e) {}
const grava = () => { try { localStorage.setItem('stillroom', JSON.stringify(est)); } catch (e) {} };
let lingua = (() => {
  let l = Q.get('lingua');
  if (!l) try { l = coati && coati.lingua && coati.lingua(); } catch (e) {}
  if (!l) l = est.lingua;
  if (!l) try { l = localStorage.getItem('coati-lingua'); } catch (e) {}
  return /^en/i.test(l || navigator.language || 'pt') ? 'en' : 'pt';
})();
document.documentElement.lang = lingua;
const L = s => { const p = String(s).split('|'); return (lingua === 'pt' ? p[0] : p[1]) || p[0]; };

// ───────── utilidades
const el = (tag, cls, html, pai) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  if (pai) pai.appendChild(e);
  return e;
};
const baralha = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const espera = ms => new Promise(r => setTimeout(r, ms));
const temaDe = id => TEMAS.find(t => t[0] === id);
const cenasDe = id => CENAS.filter(c => c.t === id);
const jogavel = c => !!(c.img && c.cx);
const claro = cor => { const n = parseInt(cor.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * (n >> 8 & 255) + 0.114 * (n & 255)) > 150; };
let vivo = 0; // muda a cada ecrã: o que ficou a meio de um ecrã antigo desiste

function ajusta() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  palco.style.transform = `translate(-50%,-50%) scale(${s})`;
}
addEventListener('resize', ajusta); ajusta();
const ponto = e => { const r = palco.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };

// ───────── som (tudo feito aqui, sem ficheiros)
let ac = null;
const NOTAS = [523.25, 587.33, 659.25, 783.99, 880];
function acorda() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} }
  if (ac && ac.state === 'suspended') ac.resume();
}
addEventListener('pointerdown', () => { acorda(); try { parent !== window && parent.coatiToque && parent.coatiToque(); } catch (e) {} }, true);
function tom(f, dur = .25, vol = .16, quando = 0, tipo = 'sine') {
  if (!ac) return;
  const t = ac.currentTime + quando, o = ac.createOscillator(), g = ac.createGain();
  o.type = tipo; o.frequency.value = f;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0008, t + dur);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur + .05);
}
function sopro(dur = .18, vol = .12) {
  if (!ac) return;
  const n = ac.sampleRate * dur | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = 1800; g.gain.value = vol;
  s.connect(f).connect(g).connect(ac.destination); s.start();
}
const som = {
  pega: () => tom(330, .08, .08),
  desliza: () => { sopro(.07, .06); tom(294, .07, .05, 0, 'triangle'); },
  encaixa: () => { tom(392, .12, .14); tom(587.33, .22, .12, .06); },
  roda: () => tom(440, .06, .07, 0, 'triangle'),
  acha: () => { tom(659.25, .2, .15); tom(880, .35, .13, .1); },
  falha: () => tom(180, .12, .06),
  papel: () => sopro(),
  toca: () => tom(494, .07, .08, 0, 'triangle'),
  certo: () => tom(698.46, .18, .12),
  festa: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tom(f, .5, .13, i * .13)),
};

// ───────── peças comuns dos ecrãs
const SETA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 5l-7 7 7 7"/></svg>';
const LANT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M12 3v3M7 9c0-2 2-3 5-3s5 1 5 3v8c0 2-2 3-5 3s-5-1-5-3z"/><path d="M12 16c1.4 0 2.2-1 2.2-2.2 0-1.5-1.4-2-2.2-3.6-.8 1.6-2.2 2.1-2.2 3.6 0 1.2.8 2.2 2.2 2.2z" fill="currentColor"/></svg>';
const PAL = ['#c2603f', '#dd9a8f', '#dba53c', '#93a889'];
const arcos = (x, y, r, g) => PAL.map((c, i) => { const q = r - i * g * 1.25; return `<path d="M${x - q} ${y}a${q} ${q} 0 0 1 ${2 * q} 0" fill="none" stroke="${c}" stroke-width="${g}"/>`; }).join('');
const sol = (x, y, r) => { let s = `<circle cx="${x}" cy="${y}" r="${r}" fill="#dba53c"/>`; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, c = Math.cos(a), n = Math.sin(a), r1 = r + 14, r2 = r + (i % 2 ? 32 : 50); s += `<path d="M${x + c * r1} ${y + n * r1}L${x + c * r2} ${y + n * r2}" stroke="#dba53c" stroke-width="4" stroke-linecap="round"/>`; } return s; };
const ramo = (x, y, s, rot, cor, n, cheio) => { let h = `<path d="M0 0C12 ${-n * 12} -12 ${-n * 24} 0 ${-n * 36 - 20}" fill="none" stroke="${cor}" stroke-width="3" stroke-linecap="round"/>`; for (let i = 0; i < n; i++) { const yy = -24 - i * 36; for (const d of [-1, 1]) h += `<ellipse cx="${d * 22}" cy="${yy - 10}" rx="22" ry="9" transform="rotate(${d * -32} 0 ${yy})" ${cheio ? `fill="${cor}"` : `fill="none" stroke="${cor}" stroke-width="2.5"`}/>`; } return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${h}</g>`; };
const brilho = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-12C1.5-3 3-1.5 12 0 3 1.5 1.5 3 0 12-1.5 3-3 1.5-12 0-3-1.5-1.5-3 0-12z" fill="#c9973f"/>`;
const pintas = l => l.map(([x, y, r, c, rot]) => `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .6}" fill="${PAL[c]}" opacity=".5" transform="rotate(${rot} ${x} ${y})"/>`).join('');
function decor(e, tipo) {
  let s;
  if (tipo === 'inicio') s = sol(236, 168, 84)
    + '<path d="M350 720V330a290 290 0 0 1 580 0v390z" fill="#f1c6b8"/><path d="M372 720V330a268 268 0 0 1 536 0v390" fill="none" stroke="#c9973f" stroke-width="2"/>'
    + arcos(120, 726, 190, 26)
    + ramo(1075, 735, 1.75, 6, '#93a889', 7, 1) + ramo(1178, 745, 1.35, 24, '#c2603f', 6, 0) + ramo(1000, 745, 1.1, -20, '#4a1d33', 5, 0)
    + ramo(1130, -10, 1.15, 168, '#dd9a8f', 5, 1)
    + brilho(985, 120, 1.7) + brilho(1040, 190, .9) + brilho(300, 330, 1.2) + brilho(92, 400, .8) + brilho(1210, 330, 1.1)
    + pintas([[60, 90, 14, 0, 20], [120, 250, 9, 3, -30], [330, 470, 11, 1, 40], [980, 300, 10, 2, 10], [1230, 470, 13, 1, -20], [960, 420, 8, 0, 60], [40, 520, 8, 2, 0]]);
  else s = arcos(1196, 738, 150, 20) + sol(1296, -16, 58) + ramo(34, 742, 1.25, -12, '#93a889', 5, 1) + ramo(84, 748, .95, 16, '#c2603f', 4, 0)
    + brilho(1150, 58, 1.1) + brilho(1105, 92, .7) + brilho(28, 96, .9)
    + pintas([[640, 700, 10, 1, 20], [30, 330, 9, 2, -30], [1256, 380, 10, 0, 40], [520, 82, 7, 3, 0]]);
  el('div', 'decor', `<svg viewBox="0 0 1280 720">${s}</svg>`, e);
}
const ICO = (() => {
  const d = {
    cozinha: '<path d="M9 24h30a15 15 0 0 1-30 0z"/><path d="M5 24h38M18 17c-2-3 2-5 0-8M25 17c-2-3 2-5 0-8M32 17c-2-3 2-5 0-8"/>',
    ervas: '<path d="M24 43V15M24 31c-8 0-12-5-12-11 8 0 12 5 12 11zM24 23c8 0 12-5 12-11-8 0-12 5-12 11z"/>',
    zen: '<ellipse cx="24" cy="37" rx="14" ry="5"/><ellipse cx="24" cy="26" rx="10" ry="4.5"/><ellipse cx="24" cy="16.5" rx="6" ry="3.5"/>',
    yoga: '<path d="M24 38c-9 0-17-5-17-11 7 0 13 4 17 11zM24 38c9 0 17-5 17-11-7 0-13 4-17 11zM24 38c-6-7-6-18 0-27 6 9 6 20 0 27z"/>',
    bemestar: '<path d="M30 7a17 17 0 1 0 11 27A14 14 0 0 1 30 7z"/><path d="M36 12v6M33 15h6"/>',
    casa: '<path d="M7 23L24 8l17 15M11 20v21h26V20M20 41V31a4 4 0 0 1 8 0v10"/>',
    jardim: '<path d="M15 30h18l-2 12H17zM24 30V17M24 23c-7 0-10-3-10-9 7 0 10 3 10 9zM24 19c7 0 10-3 10-9-7 0-10 3-10 9z"/>',
    natureza: '<path d="M4 40l12-18 7 10 5-7 16 15z"/><circle cx="34" cy="13" r="5"/>',
    musica: '<path d="M18 34V12l18-4v22"/><ellipse cx="13.5" cy="34" rx="4.5" ry="3.5"/><ellipse cx="31.5" cy="30" rx="4.5" ry="3.5"/>',
    maos: '<circle cx="21" cy="25" r="13"/><path d="M10 19c7 4 15 4 21-1M8 27c9 5 19 5 26-2M13 35c5 1 11 0 15-3M31 33l11 10"/>',
  };
  return k => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${d[k] || ''}</svg>`;
})();
let voltar = null;
function ecra(cls) {
  vivo++; palco.innerHTML = ''; voltar = null;
  return el('div', 'ecra ' + cls, null, palco);
}
function botaoVolta(pai, fn) {
  const b = el('button', 'volta papel', SETA, pai);
  b.setAttribute('aria-label', L('Voltar|Back'));
  b.onclick = () => { som.toca(); fn(); };
  voltar = fn;
}
function aviso(txt) {
  palco.querySelectorAll('.aviso').forEach(a => a.remove());
  const a = el('div', 'aviso papel', txt, palco);
  setTimeout(() => a.remove(), 2600);
}

// ───────── início
function inicio() {
  const e = ecra('inicio');
  el('h1', 'titulo', 'Stillroom', e);
  el('p', 'lema', L('puzzle · procura · um saber para levar|puzzle · search · a little know-how to keep'), e);
  const col = el('div', 'coluna', null, e);
  const j = el('button', 'bt grande papel', L('Jogar|Play'), col);
  j.onclick = () => { som.toca(); temas(); };
  const n = Object.keys(est.feitas).length;
  const c = el('button', 'bt papel', L('Caderno|Notebook') + (n ? ` · ${n}` : ''), col);
  c.onclick = () => { som.toca(); caderno(); };
  const op = el('div', 'opcoes', null, e);
  const f = el('button', 'bt peq papel', null, op);
  const pinta = () => f.textContent = L('Mais fácil: |Easier: ') + (est.facil ? L('sim|on') : L('não|off'));
  f.onclick = () => { est.facil = !est.facil; grava(); som.toca(); pinta(); }; pinta();
  const li = el('button', 'bt peq papel', lingua === 'pt' ? 'English' : 'Português', op);
  li.onclick = () => {
    lingua = lingua === 'pt' ? 'en' : 'pt'; est.lingua = lingua; grava();
    try { coati && coati.lingua && coati.lingua(lingua); } catch (x) {}
    document.documentElement.lang = lingua; inicio();
  };
}

// ───────── temas
function temas() {
  const e = ecra('temas'); decor(e);
  botaoVolta(e, inicio);
  el('h2', 'cab', L('Escolhe um tema|Choose a theme'), e);
  const g = el('div', 'grelha', null, e);
  TEMAS.forEach(t => {
    const cs = cenasDe(t[0]), f = cs.filter(c => est.feitas[c.id]).length;
    const b = el('button', 'tema' + (claro(t[1]) ? ' claro' : ''), `<span class="ico">${ICO(t[0])}</span><b>${L(t[2])}</b><i>${L(t[3])}</i><span class="prog">${f}/${cs.length}</span>`, g);
    b.style.backgroundColor = t[1];
    b.onclick = () => { som.toca(); tema(t[0]); };
  });
}

function tema(id) {
  const t = temaDe(id), e = ecra('umtema'); decor(e);
  botaoVolta(e, temas);
  el('h2', 'cab', L(t[2]), e);
  const fila = el('div', 'fila', null, e);
  cenasDe(id).forEach((c, i) => {
    const ok = jogavel(c), feita = !!est.feitas[c.id];
    const b = el('button', 'cartaz papel' + (ok ? '' : ' fechada') + (feita ? ' feita' : ''), null, fila);
    const m = el('div', 'mini', null, b);
    if (c.img) m.style.backgroundImage = `url(${c.img})`; else { m.style.backgroundColor = t[1]; m.innerHTML = ICO(t[0]); if (claro(t[1])) m.classList.add('claro'); }
    el('b', '', L(c.n), b);
    const p = el('div', 'pontos', null, b);
    for (let k = 0; k < 5; k++) el('i', k <= i ? 'on' : '', null, p);
    el('em', '', feita ? L('Feita · jogar outra vez|Done · play again') : ok ? L('Jogar|Play') : L('Em breve|Coming soon'), b);
    b.onclick = () => {
      if (!ok) { som.falha(); return aviso(L('Esta cena ainda está a ser pintada.|This scene is still being painted.')); }
      som.toca(); cena(c);
    };
  });
}

// ───────── a cena
// c×r: peças do puzzle de deslizar; mist: passos de mistura; cego: a figura-modelo fica tapada
const NIV = [null,
  { c: 3, r: 3, mist: 30, cego: 0, icones: 1, abas: 0, falsas: 0 },
  { c: 4, r: 3, mist: 50, cego: 0, icones: 1, abas: 1, falsas: 0 },
  { c: 4, r: 4, mist: 80, cego: 0, icones: 0, abas: 2, falsas: 0 },
  { c: 4, r: 4, mist: 90, cego: 1, icones: 0, abas: 3, falsas: 1 },
  { c: 5, r: 4, mist: 120, cego: 1, icones: 0, abas: 3, falsas: 3 }];

function cena(c) {
  const e = ecra('cena'), eu = vivo, t = temaDe(c.t);
  botaoVolta(e, () => tema(c.t));
  const info = el('div', 'info', L(c.n), e);
  let nivel = +Q.get('nivel') || cenasDe(c.t).indexOf(c) + 1;
  if (est.facil) nivel -= 2;
  nivel = Math.max(1, Math.min(5, nivel));
  const N = NIV[nivel];
  const im = new Image();
  im.onload = () => {
    if (eu !== vivo) return;
    const asp = im.width / im.height, bw = Math.min(880, 636 * asp), bh = bw / asp;
    const geo = { bx: 24 + (880 - bw) / 2, by: 66 + (636 - bh) / 2, bw, bh };
    const tab = el('div', 'tabuleiro', null, e);
    Object.assign(tab.style, { left: geo.bx + 'px', top: geo.by + 'px', width: bw + 'px', height: bh + 'px' });
    const fant = el('img', 'fantasma', null, tab); fant.src = c.img; fant.draggable = false;
    const ctx = { c, t, e, eu, im, N, nivel, geo, tab, fant, info };
    const fase = Q.get('fase');
    if (fase === 'procura') procura(ctx); else if (fase === 'gesto') gesto(ctx); else if (fase === 'cartao') cartao(c, () => tema(c.t), true); else puzzle(ctx);
  };
  im.src = c.img;
}

// ───────── 1. o puzzle de deslizar
function puzzle(x) {
  const { c, e, eu, N, geo, tab, fant, info } = x;
  const { bw, bh } = geo, C = N.c, R = N.r, T = C * R, pw = bw / C, ph = bh / R;
  fant.style.opacity = 0; tab.classList.add('desliza', 'semanim');
  const lado = el('div', 'lado', null, e);
  const mol = el('div', 'modelo papel' + (N.cego ? ' tapado' : ''), '<span class="fita"></span>', lado);
  const mi = el('img', '', null, mol); mi.src = c.img; mi.draggable = false;
  el('em', '', L('a figura|the picture'), mol);
  el('p', 'legenda', L('Toca numa peça ao lado do espaço vazio para a deslizar. Arruma-as até a figura ficar certa.|Tap a tile next to the empty space to slide it. Keep going until the picture is right.'), lado);
  const barra = el('div', 'barra', null, e);
  if (N.cego) {
    const ver = el('button', 'bt peq papel', L('Ver a figura|See the picture'), barra);
    let tv = 0;
    ver.onclick = () => { som.toca(); mol.classList.remove('tapado'); clearTimeout(tv); tv = setTimeout(() => mol.classList.add('tapado'), 3000); };
  }
  const lant = el('button', 'lanterna', LANT + `<span>${L('Ajuda|Help')}</span>`, barra);

  // em[casa] = peça que lá está; a última peça é o espaço vazio
  const em = Array.from({ length: T }, (_, i) => i), pecas = [];
  let bur = T - 1, mov = 0, fim = false, ocupado = false;
  for (let i = 0; i < T - 1; i++) {
    const d = el('div', 'ladrilho', null, tab);
    Object.assign(d.style, { width: pw + 'px', height: ph + 'px', backgroundImage: `url(${c.img})`, backgroundSize: `${bw}px ${bh}px`, backgroundPosition: `${-(i % C) * pw}px ${-(i / C | 0) * ph}px` });
    pecas.push(d);
  }
  const poe = (p, k) => { pecas[p].style.transform = `translate(${(k % C) * pw}px,${(k / C | 0) * ph}px)`; };
  em.forEach((p, k) => p < T - 1 && poe(p, k));
  const viz = k => { const a = [], q = k % C, r = k / C | 0; if (q) a.push(k - 1); if (q < C - 1) a.push(k + 1); if (r) a.push(k - C); if (r < R - 1) a.push(k + C); return a; };
  // caminho desde a figura feita até agora, sem voltas: a ajuda anda por ele para trás e chega sempre ao fim
  const caminho = [bur], chaves = [em.join()], visto = new Map([[chaves[0], 0]]);
  const passo = n => {
    const p = em[n]; em[bur] = p; em[n] = T - 1; poe(p, bur); bur = n;
    const k = em.join(), j = visto.get(k);
    if (j != null) { for (let q = chaves.length - 1; q > j; q--) visto.delete(chaves[q]); chaves.length = caminho.length = j + 1; }
    else { caminho.push(n); chaves.push(k); visto.set(k, chaves.length - 1); }
  };
  for (let s = 0, ant = -1; s < 5000 && caminho.length <= N.mist; s++) {
    const v = viz(bur).filter(n => n !== ant), n = v[Math.random() * v.length | 0];
    ant = bur; passo(n);
  }
  void tab.offsetWidth; tab.classList.remove('semanim');
  const conta = () => info.textContent = `${L('Desliza as peças|Slide the tiles')} · ${mov}`;
  conta();

  async function acaba() {
    fim = true; lant.disabled = true;
    await espera(350); if (eu !== vivo) return;
    tab.classList.add('feito'); fant.style.opacity = 1; som.festa();
    await espera(1200); if (eu !== vivo) return;
    pecas.forEach(d => d.remove()); lado.remove(); barra.remove();
    tab.classList.remove('desliza', 'feito', 'semanim'); tab.onpointerdown = null;
    procura(x);
  }
  const ve = () => { if (!fim && caminho.length === 1) acaba(); };
  // toque numa peça da linha ou da coluna do espaço vazio: desliza essa e as que estiverem no caminho
  tab.onpointerdown = ev => {
    if (fim || ocupado) return;
    const r = tab.getBoundingClientRect();
    const q = Math.min(C - 1, Math.max(0, (ev.clientX - r.left) / r.width * C | 0)), l = Math.min(R - 1, Math.max(0, (ev.clientY - r.top) / r.height * R | 0));
    const bq = bur % C, bl = bur / C | 0;
    if ((q === bq) === (l === bl)) { if (q !== bq) som.falha(); return; }
    const d = q === bq ? (l > bl ? C : -C) : (q > bq ? 1 : -1), alvo = l * C + q;
    while (bur !== alvo) passo(bur + d);
    mov++; conta(); som.desliza(); ve();
  };
  lant.onclick = async () => {
    if (fim || ocupado) return; ocupado = true; som.certo();
    for (let s = 0; s < 6 && caminho.length > 1; s++) { passo(caminho[caminho.length - 2]); som.desliza(); await espera(200); if (eu !== vivo) return; }
    ocupado = false; ve();
  };
  if (Q.get('resolve')) setTimeout(() => { if (eu !== vivo || fim) return; while (caminho.length > 1) passo(caminho[caminho.length - 2]); ve(); }, 500);
}

// ───────── 2. a procura
function procura(x) {
  const { c, e, eu, im, N, geo, tab, fant, info } = x;
  const { bw, bh } = geo;
  fant.style.opacity = 1;
  const nomes = c.obj.map(o => L(o));
  const achados = c.obj.map(() => false);
  let n = 0;
  const lista = el('div', 'lista papel', `<h3>${L('Procura|Find')}</h3>`, e);
  if (N.abas) el('p', 'nota2', L('Alguns estão debaixo de um papel: toca no papel para o levantar.|Some are under a paper: tap the paper to lift it.'), lista);
  const itens = c.obj.map((o, i) => {
    const it = el('div', 'item', null, lista);
    if (N.icones) {
      const [u, v, w, h] = c.cx[i], cv = el('canvas', '', null, it); cv.width = cv.height = 124;
      const sw = w * im.width, sh = h * im.height, l = Math.max(sw, sh) * 1.06;
      const g = cv.getContext('2d'); g.fillStyle = '#f3dfd0'; g.fillRect(0, 0, 124, 124);
      g.drawImage(im, u * im.width + sw / 2 - l / 2, v * im.height + sh / 2 - l / 2, l, l, 0, 0, 124, 124);
    }
    el('span', '', nomes[i], it);
    return it;
  });
  const barra = el('div', 'barra', null, e);
  const lant = el('button', 'lanterna', LANT + `<span>${L('Ajuda|Help')}</span>`, barra);
  const conta = () => info.textContent = `${L('Procura os objetos|Find the objects')} · ${n}/${nomes.length}`;
  conta();

  const sobre = el('div', 'sobre', null, tab);
  if (Q.get('caixas')) c.cx.forEach(b => { const d = el('div', 'caixa', null, tab); Object.assign(d.style, { left: b[0] * 100 + '%', top: b[1] * 100 + '%', width: b[2] * 100 + '%', height: b[3] * 100 + '%' }); });

  // papéis por cima: uns escondem um objeto, outros nada
  let amostra = null;
  try { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; amostra = cv.getContext('2d', { willReadFrequently: true }); amostra.drawImage(im, 0, 0, 64, 64); amostra.getImageData(0, 0, 1, 1); } catch (x2) { amostra = null; }
  const corDe = (u, v, w, h) => {
    if (!amostra) return ['#93a889', '#4a1d33', '#dd9a8f', '#dba53c'][Math.random() * 4 | 0];
    const d = amostra.getImageData(Math.max(0, u * 64 | 0), Math.max(0, v * 64 | 0), Math.max(1, w * 64 | 0), Math.max(1, h * 64 | 0)).data;
    let r = 0, g = 0, b = 0, q = d.length / 4;
    for (let i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    return `rgb(${r / q * .8 | 0},${g / q * .8 | 0},${b / q * .8 | 0})`;
  };
  const abas = [];
  const fazAba = (u, v, w, h, de) => {
    const a = el('div', 'aba', null, tab);
    Object.assign(a.style, { left: u * 100 + '%', top: v * 100 + '%', width: w * 100 + '%', height: h * 100 + '%', zIndex: 4 });
    const p = el('div', 'papelito f' + (abas.length % 3), null, a);
    p.style.backgroundColor = corDe(u, v, w, h); p.style.setProperty('--r', (Math.random() * 16 - 8 | 0) + 'deg');
    const o = { a, de, lev: false };
    a.onclick = () => { if (o.lev) return; o.lev = true; a.classList.add('lev'); som.papel(); };
    abas.push(o); return o;
  };
  const escolhidos = baralha(c.cx.map((_, i) => i)).slice(0, N.abas);
  escolhidos.forEach(i => { const [u, v, w, h] = c.cx[i]; fazAba(u - w * .08, v - h * .08, w * 1.16, h * 1.16, i); });
  for (let k = 0, tent = 0; k < N.falsas && tent < 60; tent++) {
    const w = .13 + Math.random() * .05, h = .17 + Math.random() * .06, u = .03 + Math.random() * (.94 - w), v = .05 + Math.random() * (.9 - h);
    const bate = (b) => u < b[0] + b[2] && u + w > b[0] && v < b[1] + b[3] && v + h > b[1];
    if (c.cx.some(bate)) continue;
    fazAba(u, v, w, h, -1); k++;
  }

  const marca = i => {
    achados[i] = true; n++; conta(); itens[i].classList.add('ok'); som.acha();
    const [u, v, w, h] = c.cx[i], d = el('div', 'achado', null, tab), l = Math.max(w * bw, h * bh) * .9;
    Object.assign(d.style, { left: (u + w / 2) * 100 + '%', top: (v + h / 2) * 100 + '%', width: l + 'px', height: l + 'px' });
    if (n === nomes.length) fim();
  };
  sobre.onpointerdown = ev => {
    const r = sobre.getBoundingClientRect(), u = (ev.clientX - r.left) / r.width, v = (ev.clientY - r.top) / r.height, m = .012;
    const i = c.cx.findIndex((b, k) => !achados[k] && u >= b[0] - m && u <= b[0] + b[2] + m && v >= b[1] - m && v <= b[1] + b[3] + m);
    if (i >= 0) return marca(i);
    const f = el('div', 'falha', null, tab); f.style.left = u * 100 + '%'; f.style.top = v * 100 + '%';
    setTimeout(() => f.remove(), 520); som.falha();
  };
  let ultima = 0;
  lant.onclick = () => {
    if (performance.now() - ultima < 1500) return; ultima = performance.now();
    const falta = achados.map((a, i) => a ? -1 : i).filter(i => i >= 0); if (!falta.length) return;
    const i = falta[Math.random() * falta.length | 0], [u, v, w, h] = c.cx[i];
    const ab = abas.find(o => o.de === i && !o.lev); if (ab) ab.a.onclick();
    const d = el('div', 'pista', null, tab), l = Math.max(w * bw, h * bh) * 1.1;
    Object.assign(d.style, { left: (u + w / 2) * 100 + '%', top: (v + h / 2) * 100 + '%', width: l + 'px', height: l + 'px', zIndex: 6 });
    setTimeout(() => d.remove(), 2300); som.certo();
  };
  async function fim() {
    sobre.style.pointerEvents = 'none'; lant.disabled = true;
    await espera(900); if (eu !== vivo) return;
    som.festa(); gesto(x);
  }
  if (Q.get('resolve')) setTimeout(() => c.cx.forEach((_, i) => achados[i] || marca(i)), 400);
}

// ───────── 3. o gesto
function gesto(x) {
  const { c, e, eu, t, info } = x, g = (Q.get('gesto') && CENAS.find(s => s.gesto[0] === Q.get('gesto')) || c).gesto;
  // o jogo de pôr os passos por ordem saiu (o utilizador dispensou-o): essas cenas vão direitas ao cartão
  if (g[0] !== 'respira' && g[0] !== 'melodia') return cartao(c, () => tema(c.t), true);
  info.textContent = L(c.n);
  const veu = el('div', 'veu', null, e), f = el('div', 'folha papel', null, veu);
  const feito = async () => { som.festa(); await espera(900); if (eu !== vivo) return; veu.remove(); cartao(c, () => tema(c.t), true); };

  if (g[0] === 'respira') {
    const insp = g[1], exp = g[3], voltas = Math.max(2, g[5] - (est.facil ? 1 : 0));
    el('h3', '', L('Respira|Breathe'), f);
    el('p', 'dica', L(g[6]), f);
    const s = el('div', 'sopro', null, f), circ = el('div', 'circ', null, s), tx = el('div', 'soproT', null, s);
    const num = el('div', 'soproN', null, f);
    circ.style.backgroundColor = t[1];
    let v = 0, nv = .35, modo = 'espera', ant = performance.now(), dedo = false;
    const diz = () => {
      tx.textContent = modo === 'espera' ? L('Põe o dedo aqui e não tires|Press here and hold') : modo === 'inspira' ? L('Inspira…|Breathe in…') : modo === 'cheio' ? L('Larga e expira|Let go and breathe out') : modo === 'expira' ? L('Expira…|Breathe out…') : '';
      num.textContent = `${Math.min(v + 1, voltas)} / ${voltas}`;
    };
    diz();
    s.onpointerdown = ev => { ev.preventDefault(); dedo = true; try { s.setPointerCapture(ev.pointerId); } catch (x2) {} if (modo === 'espera') { modo = 'inspira'; tom(262, insp, .05); diz(); } };
    const solta = () => {
      if (!dedo) return; dedo = false;
      if (modo === 'cheio') { modo = 'expira'; tom(196, exp, .05); diz(); }
      else if (modo === 'inspira') { modo = 'volta'; tx.textContent = L('Não tires o dedo até encher|Keep holding until it is full'); }
    };
    s.onpointerup = solta; s.onpointercancel = solta;
    const passo = agora => {
      if (eu !== vivo || !veu.isConnected) return;
      const dt = (agora - ant) / 1000; ant = agora;
      if (modo === 'inspira') { nv += .65 * dt / insp; if (nv >= 1) { nv = 1; modo = 'cheio'; som.certo(); diz(); } }
      else if (modo === 'expira') { nv -= .65 * dt / exp; if (nv <= .35) { nv = .35; v++; if (v >= voltas) { modo = 'fim'; tx.textContent = ''; num.textContent = `${voltas} / ${voltas}`; return feito(); } modo = dedo ? 'inspira' : 'espera'; diz(); } }
      else if (modo === 'volta') { nv -= 1.6 * dt; if (nv <= .35) { nv = .35; modo = dedo ? 'inspira' : 'espera'; diz(); } }
      circ.style.transform = `scale(${nv})`;
      requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  } else {
    let seq = g[1].slice(); if (est.facil) seq = seq.slice(0, Math.max(3, seq.length - 2));
    el('h3', '', L('Repete a melodia|Repeat the tune'), f);
    el('p', 'dica', L(g[2]), f);
    const tc = el('div', 'teclas', null, f), estado = el('div', 'estado', null, f);
    const cores = ['#4a1d33', '#93a889', '#dba53c', '#dd9a8f', '#c2603f'];
    let k = 0, livre = false;
    const teclas = NOTAS.map((fq, i) => {
      const b = el('button', 'tecla', null, tc);
      b.style.height = 250 - i * 30 + 'px'; b.style.backgroundColor = cores[i];
      b.onpointerdown = () => {
        if (!livre) return;
        acende(i);
        if (i !== seq[k]) { livre = false; estado.textContent = L('Quase. Ouve outra vez…|Almost. Listen again…'); tc.classList.remove('abana'); void tc.offsetWidth; tc.classList.add('abana'); return setTimeout(toca, 1100); }
        k++; estado.textContent = `${k} / ${seq.length}`;
        if (k === seq.length) { livre = false; feito(); }
      };
      return b;
    });
    const acende = i => { tom(NOTAS[i], .55, .2); teclas[i].classList.add('on'); setTimeout(() => teclas[i].classList.remove('on'), 260); };
    const outra = el('button', 'bt peq papel', L('Ouvir outra vez|Hear it again'), f);
    outra.onclick = () => { if (livre) toca(); };
    async function toca() {
      livre = false; k = 0; estado.textContent = L('Ouve…|Listen…');
      await espera(500);
      for (const i of seq) { if (eu !== vivo || !veu.isConnected) return; acende(i); await espera(560); }
      livre = true; estado.textContent = L('Agora tu|Your turn');
    }
    toca();
  }
  if (Q.get('resolve')) setTimeout(() => veu.isConnected && feito(), 1500);
}

// ───────── 4. o cartão
// o cartão: slides com hierarquia (capa, qtd, passos, nota, grelha, pontos); sem «cart», faz-se a partir do texto
function slidesDe(c) {
  if (c.cart) return c.cart;
  const fr = (L(c.txt).match(/[^.!?]+[.!?]+/g) || [L(c.txt)]).map(x => x.trim()), s = [['capa', fr[0]]];
  if (c.gesto[0] === 'ordem') s.push(['passos', 'Passo a passo|Step by step', 'Como se faz|How to do it', c.gesto.slice(1)]);
  for (let i = 1; i < fr.length; i += 3) s.push(['pontos', 'O pormenor|The detail', i > 1 ? 'E ainda|And also' : 'O que convém saber|Worth knowing', fr.slice(i, i + 3)]);
  return s;
}
const par = s => { const p = L(s).split(' :: '); return p[1] ? '<b>' + p[0] + '</b><span>' + p[1] + '</span>' : '<span>' + p[0] + '</span>'; };
function cartao(c, depois, novo) {
  const t = temaDe(c.t), veu = el('div', 'veu', null, palco), f = el('div', 'folha papel cartao', null, veu);
  const esq = el('div', 'esq', null, f);
  if (c.img) el('img', 'selo', null, esq).src = c.img;
  else { const s = el('div', 'selo vazio' + (claro(t[1]) ? ' claro' : ''), ICO(c.t), esq); s.style.backgroundColor = t[1]; }
  el('i', 'cenaN', L(c.n), esq);
  const dir = el('div', 'dir', null, f), topo = el('div', 'topo', null, dir);
  const fx = el('span', 'faixa' + (claro(t[1]) ? ' claro' : ''), L(t[2]), topo); fx.style.backgroundColor = t[1];
  const conta = el('span', 'conta', '', topo);
  const fim = () => { som.toca(); if (novo) { est.feitas[c.id] = 1; grava(); } veu.remove(); depois && depois(); };
  if (!novo) el('button', 'fecha', '×', topo).onclick = fim;
  const jan = el('div', 'jan', null, dir), S = slidesDe(c);
  const sl = S.map(([tipo, k, tit, itens, pe]) => {
    const d = el('div', 'slide s-' + tipo, null, jan);
    if (tipo === 'capa') {
      el('span', 'kicker', L("O saber desta cena|This scene's know-how"), d);
      el('h3', '', L(c.tit), d);
      el('p', 'gancho', L(k), d);
      if (tit) { const ch = el('div', 'chips', null, d); tit.forEach(x => el('span', 'chip', par(x), ch)); }
      return d;
    }
    el('span', 'kicker', L(k), d); el('h3', '', L(tit), d);
    if (tipo === 'nota') el('p', 'texto', par(itens), d);
    else { const ul = el('div', 'itens', null, d); itens.forEach((x, n) => el('div', 'it', (tipo === 'passos' ? '<em>' + (n + 1) + '</em>' : '') + '<div>' + par(x) + '</div>', ul)); }
    if (pe) el('p', 'pe', L(pe), d);
    return d;
  });
  const nav = el('div', 'nav', null, dir), ant = el('button', 'seta', '‹', nav), pts = el('div', 'pts', null, nav), seg = el('button', 'bt', '', nav);
  let cur = 0;
  const vai = i => {
    if (i < 0 || i >= S.length) return;
    cur = i; const ult = cur === S.length - 1;
    sl.forEach((d, n) => { d.style.transform = 'translateX(' + (n - cur) * 106 + '%)'; d.classList.toggle('on', n === cur); });
    dots.forEach((p, n) => p.classList.toggle('on', n === cur));
    conta.textContent = (cur + 1) + ' / ' + S.length;
    ant.style.visibility = cur ? 'visible' : 'hidden';
    seg.textContent = ult ? (novo ? L('Guardar no caderno|Keep in the notebook') : L('Fechar|Close')) : L('Seguinte|Next');
    seg.classList.toggle('fim', ult);
  };
  const dots = S.map((_, i) => { const p = el('button', 'pt', null, pts); p.onclick = () => { som.toca(); vai(i); }; return p; });
  ant.onclick = () => { som.toca(); vai(cur - 1); };
  seg.onclick = () => cur === S.length - 1 ? fim() : (som.toca(), vai(cur + 1));
  let x0 = null;
  jan.onpointerdown = ev => { x0 = ev.clientX; };
  jan.onpointercancel = () => { x0 = null; };
  jan.onpointerup = ev => { if (x0 == null) return; const dx = ev.clientX - x0; x0 = null; if (Math.abs(dx) > 28) { som.toca(); vai(cur + (dx < 0 ? 1 : -1)); } };
  vai(0);
}

// ───────── caderno
function caderno() {
  const e = ecra('caderno'); decor(e);
  botaoVolta(e, inicio);
  const feitas = CENAS.filter(c => est.feitas[c.id] || Q.get('tudo'));
  el('h2', 'cab', `${L('Caderno|Notebook')} · ${feitas.length}/${CENAS.length}`, e);
  const fs = el('div', 'folhas', null, e);
  if (!feitas.length) return el('p', 'vazio', L('Cada cena que acabares deixa aqui um cartão.|Each scene you finish leaves a card here.'), fs);
  feitas.forEach(c => {
    const t = temaDe(c.t), b = el('button', 'nota papel', `<span class="tira" style="background:${t[1]}"></span><b>${L(c.tit)}</b><i>${L(t[2])}</i>`, fs);
    b.onclick = () => { som.toca(); cartao(c, null, false); };
  });
}

// ───────── Coati: o botão de voltar do Android pede um passo atrás
window.coatiPausa = () => {
  const v = palco.querySelector('.veu .cartao'); if (v && !palco.querySelector('.ecra.cena')) return v.parentNode.remove();
  if (voltar) voltar();
};
addEventListener('keydown', ev => { if (ev.key === 'Escape') window.coatiPausa(); });
document.addEventListener('contextmenu', ev => ev.preventDefault());

const direto = Q.get('cena') && CENAS.find(c => c.id === Q.get('cena'));
if (direto && jogavel(direto)) cena(direto); else if (Q.get('caderno')) caderno(); else inicio();
try { coati && coati.pronto && coati.pronto(); } catch (e) {}
})();
