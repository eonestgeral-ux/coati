// Tidemend: as formas. Tudo é feito aqui, em código, sem ficheiros de modelos.
// Cada peça devolve { geo, extra: [{ geo, anima(mesh, t, dt) }] }, com a base no centro da célula, em y = 0.
'use strict';
const H = 0.8;            // altura de um andar
const N = 11;             // a ilha tem N x N células
const D = [[1, 0], [-1, 0], [0, 1], [0, -1]]; // +x, -x, +z, -z: a ordem das faces em todo o lado

const _cA = new THREE.Color(), _cB = new THREE.Color();
class Obra {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; }
  // cor: um tom, ou [em baixo, em cima]
  _cor(cor, k) {
    if (Array.isArray(cor)) { _cA.set(cor[0]); _cB.set(cor[1]); _cA.lerp(_cB, Math.min(1, Math.max(0, k))); } else _cA.set(cor);
    this.c.push(_cA.r, _cA.g, _cA.b);
  }
  tri(a, b, c, cor, glow = 0, y0 = null, y1 = null) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    if (y0 === null) { y0 = Math.min(a[1], b[1], c[1]); y1 = Math.max(a[1], b[1], c[1]); }
    for (const q of [a, b, c]) { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); this._cor(cor, y1 > y0 ? (q[1] - y0) / (y1 - y0) : 1); this.g.push(glow); }
  }
  quad(a, b, c, d, cor, glow = 0, y0 = null, y1 = null) {
    if (y0 === null) { y0 = Math.min(a[1], b[1], c[1], d[1]); y1 = Math.max(a[1], b[1], c[1], d[1]); }
    this.tri(a, b, c, cor, glow, y0, y1); this.tri(a, c, d, cor, glow, y0, y1);
  }
  geo(g, cor, glow = 0, liso = false) {
    if (g.index) g = g.toNonIndexed();
    if (!liso) g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal;
    let y0 = 1e9, y1 = -1e9; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < y0) y0 = y; if (y > y1) y1 = y; }
    for (let i = 0; i < p.count; i++) {
      this.p.push(p.getX(i), p.getY(i), p.getZ(i)); this.n.push(n.getX(i), n.getY(i), n.getZ(i));
      this._cor(cor, (p.getY(i) - y0) / (y1 - y0 || 1)); this.g.push(glow);
    }
    return this;
  }
  caixa(x, y, z, w, h, d, cor, glow = 0, ry = 0) { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y + h / 2, z); return this.geo(g, cor, glow); }
  cil(x, y, z, rc, rb, h, seg, cor, glow = 0, ry = 0) { const g = new THREE.CylinderGeometry(rc, rb, h, seg); if (ry) g.rotateY(ry); g.translate(x, y + h / 2, z); return this.geo(g, cor, glow, seg > 10); }
  cupula(x, y, z, r, cor, alt = r, glow = 0, seg = 16) { const g = new THREE.SphereGeometry(r, seg, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, alt / r, 1); g.translate(x, y, z); return this.geo(g, cor, glow, true); }
  bola(x, y, z, r, cor, glow = 0, sy = 1, det = 1) { const g = new THREE.IcosahedronGeometry(r, det); g.scale(1, sy, 1); g.translate(x, y, z); return this.geo(g, cor, glow); }
  // ponto (u, v) numa face vertical, à distância d do centro
  _face(f, u, v, d) { return f === 0 ? [d, v, -u] : f === 1 ? [-d, v, u] : f === 2 ? [u, v, d] : [-u, v, -d]; }
  arco(f, u, y, w, h, d, cor, glow = 0, ox = 0, oz = 0) { // janela ou porta em arco, colada a uma face
    const r = w / 2, pts = [[u - r, y], [u + r, y]];
    for (let i = 0; i <= 8; i++) { const a = Math.PI * i / 8; pts.push([u + Math.cos(a) * r, y + h - r + Math.sin(a) * r]); }
    const P = pts.map(q => { const t = this._face(f, q[0], q[1], d); t[0] += ox; t[2] += oz; return t; });
    for (let i = 1; i < P.length - 1; i++) this.tri(P[0], P[i], P[i + 1], cor, glow, y, y + h);
    return this;
  }
  faixa(f, u0, y0, u1, y1, w, d, cor, glow = 0) { // risca inclinada numa face
    this.quad(this._face(f, u0 - w / 2, y0, d), this._face(f, u0 + w / 2, y0, d), this._face(f, u1 + w / 2, y1, d), this._face(f, u1 - w / 2, y1, d), cor, glow); return this;
  }
  fim() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('aG', new THREE.Float32BufferAttribute(this.g, 1));
    g.computeBoundingSphere(); return g;
  }
}
const acaso = (s) => { let x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const OURO = ['#d99a2b', '#ffd979'], CREME = ['#e8cfae', '#fff3dc'], TINTA = '#3a2c4a';
const CASAS = [
  { p: ['#d9614f', '#f58e6e'], t: ['#7c2b4b', '#a23d58'] },  // coral
  { p: ['#e9cda6', '#fff0d3'], t: ['#c4493f', '#ec7357'] },  // creme
  { p: ['#1f8d8c', '#57c2b0'], t: ['#123f5e', '#1f5f7c'] },  // água
  { p: ['#e28aa0', '#fac0c3'], t: ['#5b3a7e', '#8158a3'] },  // rosa
  { p: ['#e39a2f', '#ffcf66'], t: ['#1e6f78', '#3a9c97'] },  // mostarda
  { p: ['#3b4d8f', '#6f86c9'], t: ['#e0795a', '#ffae82'] },  // anil
];

// ---------- a casa: muda de forma conforme o que tem ao lado, em cima e em baixo
function geoCasa(o) { // o: c, viz[4], cima, telh[4], canto(sx,sz), vao (andares vazios por baixo), alt (andar), porta, s (semente)
  const b = new Obra(), C = CASAS[o.c % CASAS.length], e = .44;
  const X1 = o.viz[0] ? .5 : e, X0 = o.viz[1] ? -.5 : -e, Z1 = o.viz[2] ? .5 : e, Z0 = o.viz[3] ? -.5 : -e;
  if (!o.viz[0]) b.quad([X1, 0, Z1], [X1, 0, Z0], [X1, H, Z0], [X1, H, Z1], C.p);
  if (!o.viz[1]) b.quad([X0, 0, Z0], [X0, 0, Z1], [X0, H, Z1], [X0, H, Z0], C.p);
  if (!o.viz[2]) b.quad([X0, 0, Z1], [X1, 0, Z1], [X1, H, Z1], [X0, H, Z1], C.p);
  if (!o.viz[3]) b.quad([X1, 0, Z0], [X0, 0, Z0], [X0, H, Z0], [X1, H, Z0], C.p);
  b.quad([X0, H, Z1], [X1, H, Z1], [X1, H, Z0], [X0, H, Z0], C.p[1]);
  if (o.vao) b.quad([X0, 0, Z0], [X1, 0, Z0], [X1, 0, Z1], [X0, 0, Z1], C.p[0]);
  for (let f = 0; f < 4; f++) {
    if (o.viz[f]) continue;
    const r = acaso(o.s + f * 7.3), luz = acaso(o.s + f * 3.1) > .3 ? 1 : .15;
    if (o.porta === f) { b.arco(f, 0, 0, .34, .58, e + .008, CREME); b.arco(f, 0, 0, .25, .52, e + .016, [TINTA, '#6b4262'], .12); } else if (r < .5) { b.arco(f, 0, .2, .27, .46, e + .008, CREME); b.arco(f, 0, .24, .19, .38, e + .016, [TINTA, '#54406b'], luz); } else if (r < .82) for (const u of [-.19, .19]) { b.arco(f, u, .26, .2, .36, e + .008, CREME); b.arco(f, u, .29, .13, .29, e + .016, [TINTA, '#54406b'], luz); } else { b.arco(f, 0, .38, .2, .2, e + .012, [TINTA, '#54406b'], luz); }
    b.faixa(f, 0, H - .07, 0, H - .02, .88, e + .01, CREME[1]);
  }
  if (!o.cima) {
    const so = !o.telh.some(Boolean);
    if (so && o.alt >= 2) { // torre
      b.caixa(0, H, 0, 1.0, .09, 1.0, CREME);
      if (acaso(o.s + 1.7) < .5) { b.cil(0, H + .09, 0, .38, .4, .2, 16, C.p); b.cupula(0, H + .29, 0, .42, C.t, .5); b.cil(0, H + .77, 0, .02, .05, .26, 6, OURO, .2); b.bola(0, H + 1.06, 0, .06, OURO, .3); } else { const g = new THREE.ConeGeometry(.64, 1.05, 4); g.rotateY(Math.PI / 4); g.translate(0, H + .09 + .525, 0); b.geo(g, C.t); b.cil(0, H + 1.1, 0, .015, .02, .3, 5, OURO, .2); b.tri([0, H + 1.38, 0], [0, H + 1.22, 0], [.26, H + 1.3, .02], OURO, .1); b.tri([0, H + 1.38, 0], [.26, H + 1.3, .02], [0, H + 1.22, 0], OURO, .1); }
    } else { // telhado em malha de 3 x 3: junta-se sozinho ao do vizinho
      const h = so ? .5 : .4, y = H - .02, q = .535, xs = [o.telh[1] ? -.5 : -q, 0, o.telh[0] ? .5 : q], zs = [o.telh[3] ? -.5 : -q, 0, o.telh[2] ? .5 : q];
      const alt = (a, c) => (a === 1 && c === 1) ? h : c === 1 ? (o.telh[a === 2 ? 0 : 1] ? h : 0) : a === 1 ? (o.telh[c === 2 ? 2 : 3] ? h : 0) : (o.telh[a === 2 ? 0 : 1] && o.telh[c === 2 ? 2 : 3] && o.canto(a - 1, c - 1)) ? h : 0;
      const P = (a, c) => [xs[a], y + alt(a, c), zs[c]], M = P(1, 1), volta = [[2, 1], [2, 0], [1, 0], [0, 0], [0, 1], [0, 2], [1, 2], [2, 2]];
      for (let i = 0; i < 8; i++) b.tri(M, P(...volta[i]), P(...volta[(i + 1) % 8]), C.t, 0, y, y + h);
      if (acaso(o.s + 9.1) < .45) { const cx = acaso(o.s) < .5 ? .22 : -.22; b.caixa(cx, H + .1, .18, .14, .42, .14, CREME); b.caixa(cx, H + .52, .18, .18, .05, .18, C.t[0]); }
    }
  }
  if (o.vao) { // arco por baixo, quando a casa fica no ar
    const y0 = -o.vao * H - .3, r = .34, ym = -.06 - r;
    for (const [x, z] of [[-.38, -.38], [.38, -.38], [-.38, .38], [.38, .38]]) b.caixa(x, y0, z, .12, -y0, .12, C.p);
    for (let f = 0; f < 4; f++) for (let i = 0; i < 10; i++) {
      const a = Math.PI * i / 10, c = Math.PI * (i + 1) / 10, u0 = Math.cos(a) * r, v0 = ym + Math.sin(a) * r, u1 = Math.cos(c) * r, v1 = ym + Math.sin(c) * r;
      const A = b._face(f, u0, v0, .43), B = b._face(f, u0, 0, .43), Cc = b._face(f, u1, 0, .43), Dd = b._face(f, u1, v1, .43);
      b.quad(Dd, A, B, Cc, C.p[0]); b.quad(Cc, B, A, Dd, C.p[0]);
    }
  }
  return { geo: b.fim(), extra: [] };
}

// ---------- as outras peças
const VERDE = ['#2c7a5b', '#7cc77f'], VERDE2 = ['#1d5a55', '#4aa37c'];
const PECAS = {
  casa: { r: 0, n: 2, nome: ['Casa', 'House'] },
  jardim: { r: 0, n: 1, nome: ['Canteiro', 'Garden bed'], f: () => {
    const b = new Obra(); b.caixa(0, 0, 0, .92, .16, .92, CREME); b.caixa(0, .13, 0, .8, .07, .8, VERDE);
    for (const [x, z, r] of [[-.2, -.18, .2], [.2, -.12, .16], [-.05, .2, .17], [.25, .24, .11]]) b.bola(x, .24 + r * .4, z, r, VERDE);
    for (let i = 0; i < 9; i++) b.bola(acaso(i) * .7 - .35, .3 + acaso(i + 5) * .14, acaso(i + 11) * .7 - .35, .04, ['#ff8f8f', '#ffd166', '#fff3dc'][i % 3], 0, 1, 0);
    return { geo: b.fim() }; } },
  cipreste: { r: 0, n: 1, nome: ['Ciprestes', 'Cypresses'], f: () => {
    const b = new Obra(); b.cil(0, 0, 0, .42, .46, .08, 8, CREME);
    for (const [x, z, h, r] of [[-.12, -.1, 1.25, .2], [.2, .05, .9, .16], [-.08, .24, .66, .13]]) { b.cil(x, .05, z, .04, .05, .14, 6, '#6b4a3a'); b.cil(x, .16, z, r, r * .72, h * .3, 8, VERDE2); b.cil(x, .16 + h * .3, z, .01, r, h * .7, 8, VERDE2); }
    return { geo: b.fim() }; } },
  arco: { r: 0, n: 1, nome: ['Passagem', 'Archway'], f: () => {
    const b = new Obra(), C = ['#d9a07a', '#ffe2bd'], r = .27, d = .17, ym = .45;
    for (const s of [-1, 1]) b.caixa(s * .37, 0, 0, .2, .96, d * 2, C);
    for (let i = 0; i < 12; i++) { const a = Math.PI * i / 12, c = Math.PI * (i + 1) / 12, A = [Math.cos(a) * r, ym + Math.sin(a) * r], B = [Math.cos(c) * r, ym + Math.sin(c) * r]; b.quad([B[0], B[1], d], [A[0], A[1], d], [A[0], .96, d], [B[0], .96, d], C[1]); b.quad([A[0], A[1], -d], [B[0], B[1], -d], [B[0], .96, -d], [A[0], .96, -d], C[1]); b.quad([A[0], A[1], d], [B[0], B[1], d], [B[0], B[1], -d], [A[0], A[1], -d], C[0]); }
    b.caixa(0, .94, 0, 1.02, .09, .46, CREME); for (let i = -2; i <= 2; i++) b.caixa(i * .21, 1.03, 0, .12, .12, .36, C);
    b.bola(0, .86, d + .02, .05, OURO, .3); return { geo: b.fim() }; } },
  banca: { r: 0, n: 1, nome: ['Banca do mercado', 'Market stall'], f: () => {
    const b = new Obra(); b.caixa(0, 0, .05, .84, .3, .5, ['#9a5a43', '#c98057']);
    for (const [x, z] of [[-.4, -.3], [.4, -.3], [-.4, .36], [.4, .36]]) b.caixa(x, 0, z, .05, z < 0 ? .92 : .72, .05, CREME);
    for (let i = 0; i < 6; i++) { const x0 = -.48 + i * .16, c = i % 2 ? '#fff0d8' : '#e2564d'; b.quad([x0, .72, .46], [x0 + .16, .72, .46], [x0 + .16, .96, -.38], [x0, .96, -.38], c); b.quad([x0, .62, .46], [x0 + .16, .62, .46], [x0 + .16, .72, .46], [x0, .72, .46], c); }
    for (let i = 0; i < 10; i++) b.bola(-.33 + (i % 5) * .165, .34, i < 5 ? .18 : -.02, .065, ['#ff9d3c', '#e2564d', '#8fce6a', '#ffd166', '#b06ab3'][i % 5], 0, 1, 0);
    return { geo: b.fim() }; } },
  candeeiro: { r: 1, n: 1, nome: ['Candeeiro', 'Street lamp'], f: () => {
    const b = new Obra(); b.cil(0, 0, 0, .2, .26, .1, 8, CREME); b.cil(0, .1, 0, .03, .05, .95, 8, TINTA); b.caixa(0, 1.0, 0, .5, .04, .04, TINTA);
    for (const s of [-1, 1]) { b.bola(s * .24, .88, 0, .11, ['#ffc35a', '#fff2c0'], 1); b.cil(s * .24, .97, 0, .03, .1, .05, 8, TINTA); } b.bola(0, 1.1, 0, .06, OURO, .2); return { geo: b.fim() }; } },
  laranjeira: { r: 1, n: 1, nome: ['Laranjeira', 'Orange tree'], f: () => {
    const b = new Obra(); b.cil(0, 0, 0, .3, .22, .26, 8, ['#c4583f', '#ee8a5f']); b.cil(0, .24, 0, .05, .07, .42, 6, '#7a5140');
    b.bola(0, .92, 0, .4, VERDE, 0, .92); b.bola(.2, .78, .12, .22, VERDE);
    for (let i = 0; i < 13; i++) { const a = i * 2.4, y = -.7 + 1.5 * i / 12, r = Math.sqrt(Math.max(0, 1 - y * y * .8)) * .39; b.bola(Math.cos(a) * r, .92 + y * .33, Math.sin(a) * r, .065, ['#f07a1f', '#ffb347'], .15, 1, 0); }
    return { geo: b.fim() }; } },
  poco: { r: 1, n: 1, nome: ['Poço', 'Old well'], f: () => {
    const b = new Obra(); b.cil(0, 0, 0, .36, .38, .34, 10, ['#b9a3a8', '#eee0d8']); b.cil(0, .345, 0, .27, .27, .01, 10, ['#2c7fa0', '#57c2cf'], .2);
    for (const s of [-1, 1]) b.caixa(s * .32, .3, 0, .06, .6, .06, '#8a5842');
    b.quad([-.46, .84, .34], [.46, .84, .34], [.46, 1.14, 0], [-.46, 1.14, 0], ['#a93f48', '#ec7357']); b.quad([.46, .84, -.34], [-.46, .84, -.34], [-.46, 1.14, 0], [.46, 1.14, 0], ['#a93f48', '#ec7357']);
    for (const s of [-1, 1]) { const a = [s * .44, .84, .32], c = [s * .44, .84, -.32], t = [s * .44, 1.13, 0]; s > 0 ? b.tri(a, c, t, CREME) : b.tri(c, a, t, CREME); }
    b.cil(0, .5, 0, .07, .06, .12, 8, OURO); b.caixa(0, .6, 0, .015, .28, .015, TINTA); return { geo: b.fim() }; } },
  fonte: { r: 1, n: 1, nome: ['Fonte', 'Fountain'], f: () => {
    const b = new Obra(), A = ['#3aa6bd', '#a8ecec']; b.cil(0, 0, 0, .46, .48, .2, 8, CREME); b.cil(0, .2, 0, .39, .39, .012, 8, A, .25); b.cil(0, .2, 0, .07, .1, .34, 8, CREME); b.cil(0, .52, 0, .24, .1, .1, 8, CREME); b.cil(0, .62, 0, .2, .2, .012, 8, A, .25); b.bola(0, .74, 0, .07, OURO, .3);
    const g = new Obra(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.caixa(Math.cos(a) * .23, .22, Math.sin(a) * .23, .025, .4, .025, '#d8ffff', .5); }
    return { geo: b.fim(), extra: [{ geo: g.fim(), anima: (m, t) => { m.rotation.y = t * .8; m.scale.y = .97 + .05 * Math.sin(t * 9); } }] }; } },
  pombal: { r: 1, n: 1, nome: ['Pombal', 'Dovecote'], f: () => {
    const b = new Obra(); b.cil(0, 0, 0, .3, .36, .95, 12, CREME); b.cil(0, .95, 0, .38, .38, .06, 12, '#e9bd94'); b.cil(0, 1.01, 0, .02, .4, .42, 12, ['#a93f48', '#ec7357']);
    for (let f = 0; f < 4; f++) for (const y of [.4, .66]) b.arco(f, 0, y, .12, .17, .325, TINTA, .4); b.bola(0, 1.46, 0, .05, OURO, .3);
    const ave = () => { const g = new Obra(); g.tri([0, 0, .1], [0, .01, -.1], [.17, .05, -.02], '#ffffff', .2); g.tri([0, .01, -.1], [0, 0, .1], [-.17, .05, -.02], '#ffffff', .2); g.tri([0, 0, .1], [.17, .05, -.02], [0, .01, -.1], '#ffffff', .2); g.tri([0, .01, -.1], [-.17, .05, -.02], [0, 0, .1], '#ffffff', .2); return g.fim(); };
    return { geo: b.fim(), extra: [0, 1, 2].map(i => ({ geo: ave(), anima: (m, t) => { const a = t * (.7 + i * .12) + i * 2.1, r = .7 + i * .22; m.position.set(Math.cos(a) * r, 1.35 + i * .22 + Math.sin(t * 1.3 + i) * .12, Math.sin(a) * r); m.rotation.y = -a; m.scale.y = 1 + Math.sin(t * 14 + i) * 1.6; } })) }; } },
  moinho: { r: 2, n: 1, nome: ['Moinho de vento', 'Windmill'], f: () => {
    const b = new Obra(); b.cil(0, 0, 0, .3, .42, 1.1, 14, ['#e9d5c0', '#fffaf0']); b.cil(0, 0, 0, .43, .44, .14, 14, ['#2c69a8', '#4a90c9']); b.cil(0, 1.1, 0, .03, .38, .42, 14, ['#8c3350', '#d4605f']);
    b.arco(2, 0, 0, .22, .42, .425, ['#2c69a8', '#4a90c9']); b.arco(0, 0, .5, .13, .2, .37, TINTA, 1); b.arco(1, 0, .5, .13, .2, .37, TINTA, 1); b.caixa(0, 1.12, .32, .05, .05, .3, '#7a5140');
    const v = new Obra(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, c = Math.cos(a), s = Math.sin(a), R = (x, y, z) => [x * c - y * s, x * s + y * c, z]; v.quad(R(-.012, 0, 0), R(.012, 0, 0), R(.012, .72, 0), R(-.012, .72, 0), '#7a5140'); v.tri(R(.01, .12, .01), R(.3, .66, .03), R(.01, .7, .01), ['#ffe9c8', '#ffffff'], .15); v.tri(R(.01, .12, .01), R(.01, .7, .01), R(.3, .66, .03), ['#ffe9c8', '#ffffff'], .15); } v.bola(0, 0, .02, .05, OURO, .3);
    return { geo: b.fim(), extra: [{ geo: v.fim(), pos: [0, 1.145, .49], anima: (m, t) => { m.rotation.z = -t * .9; } }] }; } },
  estufa: { r: 2, n: 1, nome: ['Estufa de vidro', 'Glasshouse'], f: () => {
    const b = new Obra(), V = ['#58b8b0', '#d2fff0']; b.caixa(0, 0, 0, .94, .14, .94, CREME); b.caixa(0, .14, 0, .8, .5, .8, V, .55); b.cupula(0, .64, 0, .42, V, .46, .55);
    for (const [x, z] of [[-.41, -.41], [.41, -.41], [-.41, .41], [.41, .41]]) b.caixa(x, .14, z, .05, .54, .05, '#fff7e6'); for (const s of [-1, 1]) { b.caixa(0, .62, s * .41, .86, .05, .05, '#fff7e6'); b.caixa(s * .41, .62, 0, .05, .05, .86, '#fff7e6'); b.caixa(0, .14, s * .405, .035, .5, .03, '#fff7e6'); b.caixa(s * .405, .14, 0, .03, .5, .035, '#fff7e6'); }
    for (const ry of [0, Math.PI / 2]) { const g = new THREE.TorusGeometry(.43, .02, 4, 14, Math.PI); g.rotateY(ry); g.scale(1, 1.08, 1); g.translate(0, .64, 0); b.geo(g, '#fff7e6'); } b.cil(0, 1.1, 0, .02, .05, .2, 6, OURO, .3); return { geo: b.fim() }; } },
  relogio: { r: 2, n: 1, nome: ['Torre do relógio', 'Clock tower'], f: () => {
    const b = new Obra(), P = ['#3b4d8f', '#8fa3dd']; b.caixa(0, 0, 0, .8, .14, .8, CREME); b.caixa(0, .14, 0, .56, 1.0, .56, P); b.caixa(0, 1.14, 0, .74, .08, .74, CREME); b.caixa(0, 1.22, 0, .6, .5, .6, P); b.caixa(0, 1.72, 0, .76, .07, .76, CREME); { const g = new THREE.ConeGeometry(.5, .62, 4); g.rotateY(Math.PI / 4); g.translate(0, 2.1, 0); b.geo(g, ['#d4605f', '#ffae82']); } b.bola(0, 2.45, 0, .06, OURO, .4);
    for (let f = 0; f < 4; f++) { b.arco(f, 0, .14, .2, .4, .288, TINTA, .2); b.arco(f, 0, .7, .14, .26, .288, TINTA, 1); b.arco(f, 0, 1.28, .36, .36, .306, OURO, .2); b.arco(f, 0, 1.31, .3, .3, .312, '#fff8e6', .8); b.faixa(f, 0, 1.45, 0, 1.58, .025, .32, TINTA); b.faixa(f, 0, 1.46, .09, 1.5, .025, .32, TINTA); }
    return { geo: b.fim() }; } },
  observatorio: { r: 2, n: 1, nome: ['Observatório', 'Observatory'], f: () => {
    const b = new Obra(); b.cil(0, 0, 0, .46, .48, .12, 12, CREME); b.cil(0, .12, 0, .38, .4, .55, 12, ['#c8799a', '#f8c3c9']); b.cil(0, .67, 0, .44, .44, .06, 12, CREME); for (let f = 0; f < 4; f++) b.arco(f, 0, f === 2 ? .12 : .26, .18, f === 2 ? .38 : .28, .402, TINTA, .9);
    const c = new Obra(); c.cupula(0, 0, 0, .41, ['#1f5f7c', '#57c2b0'], .42); { const g = new THREE.CylinderGeometry(.07, .09, .62, 10); g.rotateX(Math.PI / 3.4); g.translate(0, .36, .28); c.geo(g, OURO, .25); } for (let i = 0; i < 5; i++) { const a = .35 + i * .27; c.caixa(0, Math.sin(a) * .42 - .02, Math.cos(a) * .41, .17, .04, .05, '#22304f'); }
    return { geo: b.fim(), extra: [{ geo: c.fim(), pos: [0, .73, 0], anima: (m, t) => { m.rotation.y = Math.sin(t * .22) * 1.5; } }] }; } },
  baleia: { r: 3, n: 1, nome: ['Baleia do vento', 'Wind whale'], f: () => {
    const b = new Obra(); b.cil(0, 0, 0, .36, .44, .2, 8, CREME); b.cil(0, .2, 0, .12, .2, .5, 8, ['#1f5f7c', '#57c2b0']); { const g = new THREE.TorusGeometry(.24, .04, 6, 20); g.translate(0, .95, 0); b.geo(g, OURO, .5); } b.bola(0, .95, 0, .09, '#bff6ff', 1);
    const w = new Obra(), A = ['#e9f6ff', '#3f6fc0']; { const g = new THREE.SphereGeometry(.5, 18, 12); g.scale(.72, .62, 1.5); w.geo(g, A, .12, true); } { const g = new THREE.ConeGeometry(.26, 1.0, 10); g.rotateX(-Math.PI / 2); g.translate(0, .03, -1.0); w.geo(g, A, .12); }
    for (const s of [-1, 1]) { const P = (x, y, z) => [x * s, y, z], f = (a, c, d) => { w.tri(a, c, d, '#4f82cf', .12); w.tri(a, d, c, '#4f82cf', .12); }; f(P(0, .05, -1.35), P(.5, .16, -1.75), P(.08, .06, -1.55)); f(P(.3, -.08, .3), P(.95, -.2, -.12), P(.3, -.1, -.12)); w.bola(s * .34, .02, .42, .035, '#101a35', 0, 1, 0); }
    return { geo: b.fim(), extra: [{ geo: w.fim(), baleia: true, anima: (m, t) => { const mini = m.userData.mini; if (mini) { m.position.set(0, 1.75 + Math.sin(t * 1.4) * .08, 0); m.scale.setScalar(.62); m.rotation.y = .7 + Math.sin(t * .5) * .3; return; } const a = t * .11 + (m.userData.fase || 0), R = 6.6; const g = m.parent.position; m.position.set(Math.cos(a) * R - g.x, 5.4 + Math.sin(t * .5) * .5 - g.y, Math.sin(a) * R - g.z); m.rotation.set(Math.sin(t * .5) * .1, -a, Math.sin(t * .7) * .08); } }] }; } },
  lua: { r: 3, n: 1, nome: ['Lua amarrada', 'Tethered moon'], f: () => {
    const b = new Obra(); b.cil(0, 0, 0, .34, .42, .16, 8, CREME); b.cil(0, .16, 0, .08, .16, .18, 8, OURO, .2); for (let i = 0; i < 9; i++) b.bola(0, .4 + i * .1, 0, .028, OURO, .3, 1, 0);
    const l = new Obra(), fora = [], dentro = []; for (let i = 0; i <= 16; i++) { const a = -Math.PI / 2 - .5 + (Math.PI + 1) * i / 16; fora.push([Math.cos(a) * .46, Math.sin(a) * .46]); const k = i / 16 * 2 - 1, y = Math.sin(a) * .46; dentro.push([.17 + Math.cos(a) * .36 * 1 - .02, y * (.86 + .14 * Math.abs(k))]); }
    for (let i = 0; i < 16; i++) for (const z of [.1, -.1]) { const q = [[...fora[i], z * .2], [...fora[i + 1], z * .2], [...dentro[i + 1], z * .2], [...dentro[i], z * .2]], m = [(fora[i][0] + dentro[i][0]) / 2, (fora[i][1] + dentro[i][1]) / 2, z], n = [(fora[i + 1][0] + dentro[i + 1][0]) / 2, (fora[i + 1][1] + dentro[i + 1][1]) / 2, z]; const c = ['#ffd98a', '#fffbe6']; if (z > 0) { l.quad(q[0], q[1], n, m, c, .9); l.quad(m, n, q[2], q[3], c, .6); } else { l.quad(m, n, q[1], q[0], c, .9); l.quad(q[3], q[2], n, m, c, .6); } }
    return { geo: b.fim(), extra: [{ geo: l.fim(), anima: (m, t) => { m.position.set(Math.sin(t * .6) * .05, 1.72 + Math.sin(t * .9) * .07, 0); m.rotation.y = t * .35; } }] }; } },
  torreinv: { r: 3, n: 1, nome: ['Torre às avessas', 'Upside-down tower'], f: () => {
    const b = new Obra(); b.cil(0, 0, 0, .42, .46, .14, 8, CREME); b.cil(0, .14, 0, .34, .34, .012, 8, ['#3aa6bd', '#a8ecec'], .4);
    const t = new Obra(), P = ['#8158a3', '#d79bd0']; t.cil(0, .62, 0, .5, .36, .24, 8, VERDE); t.cil(0, .1, 0, .3, .3, .54, 8, P); t.cil(0, .02, 0, .36, .36, .08, 8, CREME); t.cil(0, -.4, 0, .3, .02, .42, 8, ['#ffae82', '#d4605f']); t.bola(0, -.44, 0, .05, OURO, .5); for (let f = 0; f < 4; f++) { t.arco(f, 0, .24, .13, .26, .305, TINTA, 1); } t.bola(-.2, .95, .1, .2, VERDE); t.bola(.22, .9, -.1, .14, VERDE); t.caixa(.3, -.95, .25, .07, 1.72, .03, ['#7fe0e8', '#e6ffff'], .6);
    return { geo: b.fim(), extra: [{ geo: t.fim(), anima: (m, q) => { m.position.y = 1.15 + Math.sin(q * .8) * .06; m.rotation.y = Math.sin(q * .3) * .4; } }] }; } },
};
const RAR = [{ nome: ['Comum', 'Common'], cor: '#f1e3c8', p: 56 }, { nome: ['Invulgar', 'Uncommon'], cor: '#74dcc0', p: 29 }, { nome: ['Rara', 'Rare'], cor: '#ffc04a', p: 11 }, { nome: ['Lendária', 'Legendary'], cor: '#ff7fa8', p: 4 }];
const TIPOS = Object.keys(PECAS);
const _cache = {};
const forma = (t) => _cache[t] || (_cache[t] = Object.assign({ extra: [] }, PECAS[t].f()));

// ---------- a ilha e os monumentos
const MAPA = ['....000....', '..0011100..', '.011121100.', '.012222110.', '0112333210.', '01234432110', '01234432210', '0012333210.', '0011222110.', '..01111110.', '...000000..'];
const FUNDO = -4; // células de mar
const RUINAS = [ // celulas em (i,k); nivel; modo
  { cel: [[4, 5], [5, 5], [4, 6], [5, 6]], n: 4, modo: 'encaixa' },
  { cel: [[3, 3], [4, 3], [5, 3]], n: 2, modo: 'alinha' },
  { cel: [[7, 8], [8, 8], [7, 9], [8, 9]], n: 1, modo: 'roda' },
  { cel: [[0, 7], [1, 7], [0, 8], [1, 8]], n: 0, modo: 'alinha' },
];
function geoIlha(alt, pal) { // alt(i,k): nível ou FUNDO
  const b = new Obra(), yb = -3.2, cm = (N - 1) / 2;
  for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) {
    const a = alt(i, k); if (a === FUNDO) continue; const x = i - cm, z = k - cm, y = a * H, T = pal.topo[a], cor = T[(i + k) & 1];
    b.quad([x - .5, y, z + .5], [x + .5, y, z + .5], [x + .5, y, z - .5], [x - .5, y, z - .5], cor);
    for (let f = 0; f < 4; f++) {
      const v = alt(i + D[f][0], k + D[f][1]); if (v >= a) continue; const y0 = v === FUNDO ? yb : v * H, W = (u, q, d) => { const p = b._face(f, u, q, d); return [p[0] + x, p[1], p[2] + z]; };
      b.quad(W(-.5, y0, .5), W(.5, y0, .5), W(.5, y, .5), W(-.5, y, .5), pal.lado, 0, yb, 4 * H);
      b.quad(W(-.5, y - .1, .54), W(.5, y - .1, .54), W(.5, y, .54), W(-.5, y, .54), pal.beira); b.quad(W(-.5, y, .54), W(.5, y, .54), W(.5, y, .5), W(-.5, y, .5), pal.beira); b.quad(W(.5, y - .1, .54), W(.5, y - .1, .5), W(.5, y, .5), W(.5, y, .54), pal.beira); b.quad(W(-.5, y - .1, .5), W(-.5, y - .1, .54), W(-.5, y, .54), W(-.5, y, .5), pal.beira);
      const s = acaso(i * 13.1 + k * 7.7 + f * 3.3);
      if (v === a - 1 && s < .2) for (let e = 0; e < 5; e++) { const d = .5 + (5 - e) * .085, h = (e + 1) * H / 5, yy = y0; const A = W(-.2, yy, d), B = W(.2, yy, d); b.quad(A, B, W(.2, yy + h, d), W(-.2, yy + h, d), pal.beira); b.quad(W(-.2, yy + h, d), W(.2, yy + h, d), W(.2, yy + h, .5), W(-.2, yy + h, .5), pal.beira); b.quad(W(.2, yy, d), W(.2, yy, .5), W(.2, yy + h, .5), W(.2, yy + h, d), pal.lado, 0, yb, 4 * H); b.quad(W(-.2, yy, .5), W(-.2, yy, d), W(-.2, yy + h, d), W(-.2, yy + h, .5), pal.lado, 0, yb, 4 * H); } else if (s > .62 && v !== FUNDO) { b.arco(f, 0, y0 + .08, .34, .48, .506, pal.beira, 0, x, z); b.arco(f, 0, y0 + .08, .25, .42, .512, pal.nicho, s > .84 ? .9 : 0, x, z); }
    }
  }
  return b.fim();
}
// devolvem { fixo, partes: [{ geo, c: [x,y,z] }] }: geo já centrada em c
function parte(b) { const g = b.fim(); g.computeBoundingBox(); const c = new THREE.Vector3(); g.boundingBox.getCenter(c); g.translate(-c.x, -c.y, -c.z); g.computeBoundingSphere(); return { geo: g, c }; }
const MONUMENTOS = [
  () => { // torre do sino
    const f = new Obra(), A = ['#c9524e', '#f79a78'], B = ['#1f7f86', '#63cbb8']; f.caixa(0, 0, 0, 1.9, .14, 1.9, CREME); f.caixa(0, .14, 0, 1.6, .8, 1.6, A); f.caixa(0, .9, 0, 1.72, .09, 1.72, CREME);
    for (let q = 0; q < 4; q++) { f.arco(q, 0, .14, .5, .68, .808, CREME); f.arco(q, 0, .14, .38, .6, .815, TINTA, .5); }
    const p1 = new Obra(); p1.caixa(0, .99, 0, 1.24, 1.45, 1.24, ['#e9b48f', '#fff0d3']); p1.caixa(0, .99, 0, 1.3, .07, 1.3, OURO, .25); for (let q = 0; q < 4; q++) for (const u of [-.3, .3]) { p1.arco(q, u, 1.35, .26, .7, .628, A); p1.arco(q, u, 1.4, .17, .6, .634, TINTA, 1); }
    const p2 = new Obra(); p2.caixa(0, 2.44, 0, 1.42, .12, 1.42, CREME); p2.caixa(0, 2.44, 0, 1.46, .05, 1.46, OURO, .25); for (const x of [-.52, .52]) for (const z of [-.52, .52]) p2.caixa(x, 2.56, z, .2, .82, .2, A); p2.cil(0, 2.86, 0, .12, .34, .4, 12, OURO, .35); p2.cil(0, 3.24, 0, .03, .03, .14, 6, TINTA);
    const p3 = new Obra(); p3.caixa(0, 3.38, 0, 1.42, .12, 1.42, CREME); p3.caixa(0, 3.38, 0, 1.46, .05, 1.46, OURO, .25); p3.cil(0, 3.5, 0, .6, .62, .14, 20, A); p3.cupula(0, 3.64, 0, .62, B, .72, 0, 20);
    const p4 = new Obra(); p4.cil(0, 4.33, 0, .1, .16, .12, 10, OURO, .3); p4.cil(0, 4.45, 0, .015, .04, .5, 8, OURO, .4); p4.bola(0, 4.62, 0, .12, OURO, .5); p4.bola(0, 4.96, 0, .05, OURO, .5);
    return { fixo: f.fim(), partes: [p1, p2, p3, p4].map(parte) };
  },
  () => { // porta da lua: um anel inteiro
    const f = new Obra(); f.caixa(0, 0, 0, 2.9, .16, .95, CREME); f.caixa(0, .16, 0, 2.3, .16, .75, ['#c9524e', '#f79a78']); f.caixa(0, .32, 0, 1.1, .12, .55, CREME); for (const s of [-1, 1]) { f.cil(s * 1.25, .16, 0, .1, .13, .5, 8, ['#1f7f86', '#63cbb8']); f.bola(s * 1.25, .76, 0, .13, ['#ffc35a', '#fff2c0'], 1); }
    const R = 1.3, y = .44 + R + .12, P = []; for (let i = 0; i < 6; i++) { const b = new Obra(), g = new THREE.TorusGeometry(R, .22, 4, 7, Math.PI / 3); g.rotateZ(i * Math.PI / 3 + Math.PI / 6); g.translate(0, y, 0); b.geo(g, i % 2 ? ['#e9b48f', '#fff0d3'] : ['#d9614f', '#f9a27f']); const a = i * Math.PI / 3 + Math.PI / 6, h = new THREE.TorusGeometry(R, .245, 4, 1, .07); h.rotateZ(a); h.translate(0, y, 0); b.geo(h, OURO, .4); P.push(parte(b)); }
    const l = new Obra(); l.bola(0, 0, 0, .42, ['#ffd98a', '#fffbe6'], 1, 1, 2); return { fixo: f.fim(), partes: P, premio: { geo: l.fim(), pos: [0, y, 0] } };
  },
  () => { // torre de anéis: a linha dourada tem de ficar inteira
    const f = new Obra(), w = .13, d = .632, T = [['#b06ab3', '#e7a6cf'], ['#e39a2f', '#ffcf66'], ['#1f8d8c', '#57c2b0'], ['#d9614f', '#f58e6e']]; f.caixa(0, 0, 0, 1.9, .14, 1.9, CREME); f.caixa(0, .14, 0, 1.5, .5, 1.5, ['#3b4d8f', '#7f95d6']); f.faixa(2, -.35, .14, -.35, .64, w, .756, OURO, .8); f.quad([-.35 - w / 2, .642, .75], [-.35 + w / 2, .642, .75], [-.35 + w / 2, .642, .6], [-.35 - w / 2, .642, .6], OURO, .8);
    const us = [-.35, .35, -.1, .32, 0], P = []; for (let i = 0; i < 4; i++) { const b = new Obra(), y = .64 + i * .82; b.caixa(0, y, 0, 1.25, .82, 1.25, T[i]); b.caixa(0, y + .76, 0, 1.29, .06, 1.29, CREME); b.caixa(0, y, 0, 1.29, .05, 1.29, CREME); b.faixa(2, us[i], y, us[i + 1], y + .82, w, .652, OURO, .8); for (const q of [0, 1, 3]) { if ((q + i) % 2) for (const u of [-.3, .3]) b.arco(q, u, y + .18, .22, .44, d, TINTA, 1); else { b.arco(q, 0, y + .14, .42, .54, d, CREME); b.arco(q, 0, y + .14, .32, .47, d + .006, TINTA, .6); } } if (i === 3) { b.caixa(0, y + .82, 0, 1.0, .1, 1.0, CREME); b.cupula(0, y + .92, 0, .46, ['#1f5f7c', '#57c2b0'], .55); b.bola(0, y + 1.55, 0, .11, OURO, .6); } const c = new THREE.Vector3(0, y, 0), g = b.fim(); g.translate(0, -y, 0); g.computeBoundingSphere(); P.push({ geo: g, c }); }
    return { fixo: f.fim(), partes: P };
  },
  () => { // farol
    const f = new Obra(); f.cil(0, 0, 0, .92, .98, .2, 10, CREME); f.cil(0, .2, 0, .74, .8, .3, 12, ['#3b4d8f', '#7f95d6']); const P = [], r = (y) => .62 - .055 * (y - .5) * 1.25; for (let i = 0; i < 5; i++) { const b = new Obra(), y = .5 + i * .66; b.cil(0, y, 0, r(y + .66), r(y), .66, 18, i % 2 ? ['#ecd6bf', '#fffaf0'] : ['#c9483f', '#f2785f']); b.cil(0, y, 0, r(y) + .02, r(y) + .02, .05, 18, OURO, .4); if (i % 2 === 0) for (let q = 0; q < 4; q++) b.arco(q, 0, y + .2, .15, .28, r(y) + .004, TINTA, 1); P.push(parte(b)); }
    const t = 3.8, a = new Obra(); a.cil(0, t, 0, .58, .44, .12, 18, CREME); for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5; a.caixa(Math.cos(q) * .53, t + .12, Math.sin(q) * .53, .03, .18, .03, TINTA); } a.cil(0, t + .12, 0, .28, .28, .5, 12, ['#ffc35a', '#fff6d0'], 1); P.push(parte(a));
    const c = new Obra(); c.cil(0, t + .62, 0, .4, .4, .07, 18, CREME); c.cupula(0, t + .69, 0, .37, ['#c9483f', '#f2785f'], .42); c.bola(0, t + 1.16, 0, .07, OURO, .6); P.push(parte(c)); return { fixo: f.fim(), partes: P, farol: t + .37 };
  },
];

// paletas das ilhas: cores do chão por nível e quatro horas do dia mais a noite
const ILHAS = [
  { topo: [['#e9c79c', '#f3d6b0'], ['#8cc9a1', '#9dd6ae'], ['#f2b48c', '#f9c5a0'], ['#a8d59a', '#b9e2aa'], ['#ffe3bd', '#fff0d4']], lado: ['#7c3f66', '#f0a183'], beira: '#fff1d9', nicho: '#4a2c50', ceu: [['#f9dcc2', '#3a98a0'], ['#c9efe6', '#1f7f9c'], ['#ffd398', '#bb5870'], ['#f59a85', '#43337a'], ['#39407f', '#10153a']] },
  { topo: [['#d9d2c0', '#e8e1cf'], ['#e7a9b0', '#f2bcc0'], ['#b7c98a', '#c6d79a'], ['#f0c987', '#f9d79c'], ['#fff0dc', '#fffaf0']], lado: ['#234a6b', '#7fb9b4'], beira: '#fffaf0', nicho: '#173451', ceu: [['#fbe0d8', '#6a7fbf'], ['#dff3e4', '#2f8f83'], ['#ffdcae', '#d06a5a'], ['#e59ab4', '#3a3f86'], ['#3b3a78', '#140f33']] },
  { topo: [['#f0cfa8', '#f7dcba'], ['#d88f6a', '#e39f7a'], ['#edc06d', '#f6cd80'], ['#e2a58a', '#ecb59c'], ['#fbe9cc', '#fff5e0']], lado: ['#8a3038', '#eda35c'], beira: '#ffe9c4', nicho: '#4d1d2c', ceu: [['#fff0cf', '#4aa39b'], ['#d4f0ee', '#3377a8'], ['#ffc77d', '#c8495a'], ['#f2876f', '#54286b'], ['#472f70', '#170d33']] },
];
