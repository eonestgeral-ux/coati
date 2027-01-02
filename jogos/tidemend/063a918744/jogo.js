// Tidemend: arranjar o monumento, abrir a lata, pousar as peças, devolver a cor, ver a maré descer.
(() => {
'use strict';
const $ = (id) => document.getElementById(id), V3 = THREE.Vector3, Q = new URLSearchParams(location.search);
const coati = (() => { try { return parent !== window && parent.coati || null; } catch (e) { return null; } })();
const limita = (x, a, b) => Math.min(b, Math.max(a, x)), mistura = (a, b, k) => a + (b - a) * k, volta = (a) => { a = (a + Math.PI) % (Math.PI * 2); return (a < 0 ? a + Math.PI * 2 : a) - Math.PI; };

// ───────── língua
const TX = {
  lema: ['Uma vila adormecida debaixo de água. Arranja o que se partiu, pousa o que a maré traz e vê a cor voltar.', 'A town asleep under the water. Mend what broke, place what the tide brings in, and watch the colour return.'],
  comeca: ['Começar', 'Begin'], continua: ['Continuar', 'Continue'],
  encaixa: ['Arrasta cada pedaço até ao seu lugar', 'Drag each piece back to its place'],
  alinha: ['Roda a ilha até os pedaços parecerem inteiros', 'Turn the island until the pieces look whole'],
  roda: ['Roda cada anel até a linha dourada ficar inteira', 'Turn each ring until the golden line is whole'],
  rola: ['Arrasta para a direita para rolar a tampa', 'Drag right to roll back the lid'],
  desembrulha: ['Toca nos embrulhos', 'Tap the parcels'], guarda: ['Guardar', 'Keep them'], novo: ['Nova', 'New'],
  pousa: ['Toca na terra cinzenta para pousar. A cor volta.', 'Tap the grey land to place a piece. Colour returns.'],
  lados: ['Toca num telhado para subir, ou numa parede para construir ao lado', 'Tap a roof to go up, or a wall to build sideways'],
  gira: ['Arrasta para rodar a ilha, dois dedos para aproximar', 'Drag to turn the island, pinch to zoom'],
  tira: ['Carrega sem largar numa peça para a voltares a ter na mão', 'Press and hold a piece to take it back'],
  mare1: ['A maré desceu', 'The tide went down'], molhado: ['Aqui ainda há água', 'Still under water'],
  caderno: ['Caderno', 'Notebook'], cadTxt: ['{0} de {1} peças. Abriste {2} latas. As latas ganham-se a jogar e nunca se compram.', '{0} of {1} pieces. {2} tins opened. Tins are earned by playing, never bought.'],
  opcoes: ['Opções', 'Options'], lingua: ['Língua', 'Language'], lin: ['Português', 'English'], musica: ['Música', 'Music'], sons: ['Sons e vibração', 'Sounds and vibration'], sim: ['Ligado', 'On'], nao: ['Desligado', 'Off'],
  nova: ['Nova ilha', 'New island'], novaT: ['Começar uma ilha nova?', 'Start a new island?'], novaP: ['Esta ilha deixa de existir. O caderno fica contigo.', 'This island will be gone. Your notebook stays with you.'], fica: ['Ficar nesta', 'Stay here'], vai: ['Nova ilha', 'New island'], ver: ['Ver', 'See'],
  fimT: ['A vila acordou', 'The town is awake'], fimP: ['A maré desceu toda e as luzes acenderam-se. Podes ficar a construir, que as latas continuam a chegar, ou partir para outra ilha.', 'The tide is all the way out and the lights are on. Stay and keep building, the tins keep coming, or set off for another island.'],
  torre: ['Torre', 'Tower'], torreP: ['Três casas em altura', 'Three houses high'], ponte: ['Ponte', 'Bridge'], ponteP: ['Uma casa no ar', 'A house in mid-air'], praca: ['Quarteirão', 'City block'], pracaP: ['Quatro casas juntas', 'Four houses together'], suspenso: ['Jardim suspenso', 'Hanging garden'], suspensoP: ['Verde em cima de um telhado', 'Green on a rooftop'],
  achados: ['Achados', 'Discoveries'], semGl: ['Este aparelho não consegue mostrar o jogo (falta o WebGL).', 'This device cannot show the game (WebGL is missing).'],
};
const est = { v: 1, ilha: 0, fase: 0, rep: [0, 0, 0, 0], blocos: [], mao: [], sel: 0, cor: '', latas: 0, semL: 0, pend: null, cad: {}, ach: {}, visto: {}, fim: false, musica: true, sons: true };
const CHAVE = 'tidemend';
try { const g = JSON.parse(localStorage.getItem(CHAVE) || 'null'); if (g && g.v === 1 && !Q.has('zero')) Object.assign(est, g); } catch (e) {}
let ling = (() => { let l = Q.get('lingua'); if (!l) try { l = coati && coati.lingua && coati.lingua(); } catch (e) {} if (!l) l = est.lingua; if (!l) try { l = localStorage.getItem('coati-lingua'); } catch (e) {} return /^pt/i.test(l || navigator.language || 'pt') ? 0 : 1; })();
const L = (k, ...a) => { let s = (Array.isArray(k) ? k : TX[k])[ling]; a.forEach((v, i) => { s = s.replace('{' + i + '}', v); }); return s; };
let corD = (est.cor && est.cor.length === N * N) ? est.cor.split('').map(Number) : new Array(N * N).fill(0);
const grava = () => { est.cor = corD.join(''); est.blocos = [...blocos.values()].map(b => [b.i, b.y, b.k, b.t, b.c, b.s]); try { localStorage.setItem(CHAVE, JSON.stringify(est)); } catch (e) {} };

// ───────── motor
let rend; try { rend = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('lema').textContent = L('semGl'); $('comeca').hidden = true; try { coati && coati.pronto && coati.pronto(); } catch (x) {} return; }
rend.autoClear = false; rend.setClearColor(0, 0); rend.shadowMap.enabled = true; rend.shadowMap.type = THREE.PCFSoftShadowMap; rend.shadowMap.autoUpdate = false;
const cena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-5, 5, 5, -5, .1, 120), cenaL = new THREE.Scene(), camL = new THREE.PerspectiveCamera(35, 2, .1, 60); camL.position.z = 12;
const corB = new Uint8Array(N * N * 4), texC = new THREE.DataTexture(corB, N, N, THREE.RGBAFormat); texC.magFilter = texC.minFilter = THREE.LinearFilter;
const U = { uMar: { value: 0 }, uCeuA: { value: new THREE.Color() }, uCeuB: { value: new THREE.Color() }, uRes: { value: new THREE.Vector2(1, 1) }, uNoite: { value: 0 }, uTempo: { value: 0 }, uAw: { value: texC } };
const CEU = 'uniform vec3 uCeuA,uCeuB;uniform vec2 uRes;vec3 ceu(){float y=gl_FragCoord.y/uRes.y;return mix(uCeuB,uCeuA,smoothstep(-.05,1.05,y));}';
function novoMat(o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }), u = { uKeep: { value: o.solto ? 1 : 0 }, uMar: o.seco ? { value: -99 } : U.uMar, uNoite: o.noite != null ? { value: o.noite } : U.uNoite };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uAw: U.uAw, uCeuA: U.uCeuA, uCeuB: U.uCeuB, uRes: U.uRes, uTempo: U.uTempo }, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aG;varying float vG;varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG;vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vG;varying vec3 vW;uniform sampler2D uAw;uniform float uKeep,uMar,uNoite,uTempo;${CEU}`).replace('#include <dithering_fragment>', `
      vec3 k=gl_FragColor.rgb;float l=dot(k,vec3(.3,.59,.11));
      float aw=max(uKeep,texture2D(uAw,(vW.xz+${(N / 2).toFixed(1)})/${N.toFixed(1)}).r);
      vec3 dorme=mix(vec3(.20,.23,.36),vec3(.80,.82,.88),l*l*.55+l*.45);
      k=mix(dorme,k,aw);k*=mix(vec3(1.),vec3(.44,.47,.78),uNoite);
      k=mix(k,k*.3+vec3(1.,.72,.34),clamp(vG*uNoite*aw,0.,1.));
      float fundo=uMar+.025*sin(vW.x*3.1+uTempo*1.3)+.025*sin(vW.z*3.7-uTempo)-vW.y;
      if(fundo>0.)k=mix(k*vec3(.55,.78,.85),ceu(),1.-exp(-fundo*.85));
      k=mix(k,mix(vec3(1.),vec3(.7,.75,1.),uNoite),.75*smoothstep(.055,.03,abs(fundo)));
      gl_FragColor=vec4(k,1.);`);
  };
  return m;
}
const matMundo = novoMat(), matSolto = novoMat({ solto: 1, seco: 1 }), matLata = novoMat({ solto: 1, seco: 1, noite: .25 });
const luz = new THREE.DirectionalLight('#fff4e0', .62), hemi = new THREE.HemisphereLight('#ffffff', '#a795c9', .6); luz.castShadow = true; luz.shadow.mapSize.set(2048, 2048); Object.assign(luz.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 50 }); luz.shadow.bias = -.0009; luz.shadow.normalBias = .025; luz.target.position.set(0, 1.6, 0); cena.add(luz, luz.target, hemi);
{ const a = new THREE.DirectionalLight('#fff4e0', .6), b = new THREE.HemisphereLight('#ffffff', '#a795c9', .62); a.position.set(-3, 5, 6); cenaL.add(a, b); }
const ceuM = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'void main(){gl_Position=vec4(position.xy,.9999,1.);}', fragmentShader: CEU + 'void main(){gl_FragColor=vec4(ceu(),1.);}' })); ceuM.frustumCulled = false; ceuM.renderOrder = -10; cena.add(ceuM);
const mar = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, vertexShader: 'varying vec3 vW;void main(){vW=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.);}', fragmentShader: 'varying vec3 vW;uniform float uTempo,uNoite;' + CEU + `
  void main(){vec2 p=vW.xz;float q=sin(p.x*.9+sin(p.y*.7+uTempo*.35)*1.4+uTempo*.25)*sin(p.y*1.3-uTempo*.3+sin(p.x*.5)*1.2);
  float risca=smoothstep(.93,.985,sin(p.y*5.+p.x*1.2+q*2.6+uTempo*.5))*smoothstep(.1,.7,q);
  float longe=smoothstep(26.,7.,length(p));gl_FragColor=vec4(mix(ceu(),vec3(1.),.10+risca*.8),(.16+.34*risca*(1.-.4*uNoite))*longe);}` })); mar.rotation.x = -Math.PI / 2; mar.renderOrder = 5; cena.add(mar);

// ───────── tempo: tudo o que espera passa por aqui; limpar a lista pára o que estiver a meio
const anims = []; let tempo = 0;
const suave = (k) => k * k * (3 - 2 * k), sai = (k) => 1 - Math.pow(1 - k, 3), salta = (k) => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
const anim = (d, f, e = suave, atraso = 0) => new Promise(ok => anims.push({ t: -atraso, d, f, e, ok })), pausa = (d) => anim(d, () => {});

// ───────── poeira
class Poeira {
  constructor(c, n) { this.n = n; this.m = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(1), new THREE.MeshBasicMaterial(), n); this.m.frustumCulled = false; this.l = Array.from({ length: n }, () => ({ v: 0 })); this.i = 0; this.o = new THREE.Object3D(); this.c = new THREE.Color(); for (let i = 0; i < n; i++) { this.o.scale.setScalar(0); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); this.m.setColorAt(i, this.c); } c.add(this.m); this.vivo = true; }
  poe(p, cor, v, vida = .8, tam = .06, g = 3) { const i = this.i = (this.i + 1) % this.n, q = this.l[i]; q.p = p.clone(); q.d = v; q.v = q.V = vida * (.7 + Math.random() * .6); q.t = tam * (.6 + Math.random() * .8); q.g = g; q.r = Math.random() * 9; this.m.setColorAt(i, this.c.set(cor)); this.m.instanceColor.needsUpdate = true; this.vivo = true; }
  estoira(p, cores, n, f = 1.6, tam = .06, g = 3, vida = .8) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, u = Math.random(); this.poe(p, cores[i % cores.length], new V3(Math.cos(a) * f * (.4 + u), f * (.4 + Math.random()), Math.sin(a) * f * (.4 + u)), vida, tam, g); } }
  passo(dt) { if (!this.vivo) return; let ha = false; for (let i = 0; i < this.n; i++) { const q = this.l[i]; if (q.v <= 0) continue; q.v -= dt; ha = true; q.d.y -= q.g * dt; q.p.addScaledVector(q.d, dt); this.o.position.copy(q.p); this.o.rotation.set(q.r + q.v * 5, q.r, q.v * 4); this.o.scale.setScalar(q.v > 0 ? q.t * Math.min(1, q.v / q.V * 2) : 0); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); } this.m.instanceMatrix.needsUpdate = true; this.vivo = ha; }
}
const po = new Poeira(cena, 260), poL = new Poeira(cenaL, 200);

// ───────── a ilha
const espelho = () => est.ilha % 2 === 1, pal = () => ILHAS[est.ilha % ILHAS.length], CM = (N - 1) / 2;
const alt = (i, k) => { if (i < 0 || k < 0 || i >= N || k >= N) return FUNDO; const c = MAPA[k][espelho() ? N - 1 - i : i]; return c === '.' ? FUNDO : +c; };
const celR = (r) => RUINAS[r].cel.map(([i, k]) => [espelho() ? N - 1 - i : i, k]);
const ruinaEm = (i, k) => RUINAS.findIndex((_, r) => celR(r).some(c => c[0] === i && c[1] === k));
const marDe = (f) => est.fim ? -.62 : (3 - f) * H - .28;
const blocos = new Map(), ch = (i, y, k) => i + ',' + y + ',' + k, em = (i, y, k) => blocos.get(ch(i, y, k)), casaEm = (i, y, k) => { const b = em(i, y, k); return !!b && b.t === 'casa'; };
let ilhaM = null, ruinas = [], sujo = true;
const corV = new Float32Array(N * N), corT = new Float32Array(N * N);
const secas = () => { const l = []; for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { const a = alt(i, k); if (a !== FUNDO && a >= 3 - est.fase) l.push([i, k]); } return l; };
const parteCor = () => { const s = secas(); return s.filter(([i, k]) => corD[k * N + i]).length / s.length; };
function acordaCel(i, k, atraso = 0) { if (i < 0 || k < 0 || i >= N || k >= N || alt(i, k) === FUNDO || corD[k * N + i]) return false; corD[k * N + i] = 1; corT[k * N + i] = tempo + atraso; return true; }
const pos = (i, y, k) => new V3(i - CM, y * H, k - CM);

function grupoDe(f, mat, mini) { const g = new THREE.Group(), m = new THREE.Mesh(f.geo, mat); m.castShadow = m.receiveShadow = !mini; g.add(m); g.userData.corpo = m; g.userData.extra = []; for (const e of f.extra || []) { const x = new THREE.Mesh(e.geo, e.baleia && !mini ? matSolto : mat); if (e.pos) x.position.set(...e.pos); x.userData.anima = e.anima; x.userData.mini = mini; x.castShadow = false; if (e.baleia) { x.userData.fase = Math.random() * 6.28; x.frustumCulled = false; } g.add(x); g.userData.extra.push(x); } return g; }
const mexe = (g, t) => { for (const x of g.userData.extra) x.userData.anima(x, t); };
function refaz(b) {
  if (b.t !== 'casa') { if (!b.g) { b.g = grupoDe(forma(b.t), matMundo); b.g.position.copy(pos(b.i, b.y, b.k)); b.g.userData.corpo.userData.b = b; if (!['baleia', 'lua', 'torreinv'].includes(b.t)) b.g.rotation.y = Math.floor(b.s * 4) * Math.PI / 2; cena.add(b.g); } return; }
  const { i, y, k } = b, g0 = alt(i, k), viz = D.map(d => casaEm(i + d[0], y, k + d[1])), livre = (a, c) => casaEm(a, y, c) && !em(a, y + 1, c); let vao = 0; if (y > g0 && !em(i, y - 1, k)) for (let q = y - 1; q >= g0 && !em(i, q, k); q--) vao++;
  let an = 0; for (let q = y - 1; casaEm(i, q, k); q--) an++;
  let porta = -1; if (y === g0) { const c = [0, 1, 2, 3].filter(f => !viz[f] && alt(i + D[f][0], k + D[f][1]) <= y), m = c.filter(f => alt(i + D[f][0], k + D[f][1]) === y), u = m.length ? m : c; if (u.length) porta = u[Math.floor(b.s * 97) % u.length]; }
  const f = geoCasa({ c: b.c, viz, cima: !!em(i, y + 1, k), telh: D.map(d => livre(i + d[0], k + d[1])), canto: (sx, sz) => livre(i + sx, k + sz), vao, alt: an, porta, s: b.s * 100 });
  if (!b.g) { b.g = grupoDe(f, matMundo); b.g.position.copy(pos(i, y, k)); cena.add(b.g); b.g.userData.corpo.userData.b = b; } else { b.g.userData.corpo.geometry.dispose(); b.g.userData.corpo.geometry = f.geo; }
}
function refazVolta(i, k) { for (const b of blocos.values()) if (Math.abs(b.i - i) < 2 && Math.abs(b.k - k) < 2) refaz(b); sujo = true; }
const molas = new Set(); function mola(b, v) { b.mola = { x: 0, v }; molas.add(b); }
function tiraBloco(b) { blocos.delete(ch(b.i, b.y, b.k)); molas.delete(b); cena.remove(b.g); if (b.t === 'casa') b.g.userData.corpo.geometry.dispose(); }

// ───────── monumentos
const matFant = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .16, depthWrite: false });
function montaRuinas() {
  ruinas = RUINAS.map((d, r) => {
    const M = MONUMENTOS[r](), c = celR(r), g = new THREE.Group(), cx = c.reduce((s, q) => s + q[0], 0) / c.length, ck = c.reduce((s, q) => s + q[1], 0) / c.length; g.position.copy(pos(cx, d.n, ck));
    const fx = new THREE.Mesh(M.fixo, matMundo); fx.castShadow = fx.receiveShadow = true; fx.userData.ruina = r; g.add(fx);
    const R = { r, modo: d.modo, g, M, fx, partes: M.partes.map((p, n) => { const m = new THREE.Mesh(p.geo, matMundo); m.castShadow = m.receiveShadow = true; m.position.copy(p.c); m.userData.ruina = r; m.visible = false; g.add(m); return { m, casa: p.c, n, feita: false }; }) };
    R.partes.forEach(p => { p.m.userData.p = p; }); cena.add(g); if (est.rep[r]) poeInteira(R); return R;
  });
}
function poeInteira(R) { for (const p of R.partes) { p.feita = true; p.m.visible = true; p.m.material = matMundo; p.m.castShadow = true; p.m.position.copy(p.casa); p.m.rotation.set(0, 0, 0); } if (R.M.premio && !R.premio) { const m = R.premio = new THREE.Mesh(R.M.premio.geo, matMundo); m.position.set(...R.M.premio.pos); R.g.add(m); } sujo = true; }
const activa = () => { const R = ruinas[est.fase]; return R && R.viva && !est.rep[est.fase] ? R : null; };
const dirCam = (y = yaw) => new V3(Math.sin(y) * Math.cos(ELEV), Math.sin(ELEV), Math.cos(y) * Math.cos(ELEV));
async function surge() { // o monumento da maré atual aparece partido
  const R = ruinas[est.fase]; if (!R || est.rep[est.fase] || R.viva) return; R.viva = true; foca();
  if (R.modo === 'encaixa') {
    const d = new V3(Math.cos(yaw), 0, -Math.sin(yaw)), f = new V3(Math.sin(yaw), 0, Math.cos(yaw)), lug = [[-2.5, .5, .6], [2.5, .45, .5], [-2.9, 2.1, 0], [2.7, 2.0, 0]];
    R.partes.forEach((p, n) => { const q = lug[(n * 3 + 1) % 4]; p.alvo = d.clone().multiplyScalar(q[0]).addScaledVector(f, q[2]); p.alvo.y = q[1] + .5; p.torto = new THREE.Quaternion().setFromEuler(new THREE.Euler((n % 2 ? .35 : -.3), n * .8 + .4, (n % 2 ? -.4 : .45))); p.m.material = matSolto; p.m.castShadow = false; p.m.visible = true; p.m.position.copy(p.alvo).y -= 1.4; p.m.quaternion.copy(p.torto); p.gh = new THREE.Mesh(p.m.geometry, matFant); p.gh.position.copy(p.casa); R.g.add(p.gh); });
  } else if (R.modo === 'alinha') {
    const cand = est.fase === 1 ? [2.7, -2.7] : [-.6, -2.2, .9], far = cand.map(c => [Math.abs(volta(c - yaw)), c]).sort((a, b) => b[0] - a[0]); R.yaw = (far.find(x => x[0] < 2.4 && x[0] > .9) || far[0])[1];
    const d = dirCam(R.yaw), s = [1.2, 3.6, .4, 2.7, 4.6, 1.9, 3.1]; R.partes.forEach((p, n) => { p.longe = s[n % 7]; p.fora = p.casa.clone().addScaledVector(d, p.longe); p.m.material = matSolto; p.m.castShadow = false; p.m.visible = true; p.m.position.copy(p.casa); });
    anim(1.6, k => R.partes.forEach(p => p.m.position.lerpVectors(p.casa, p.fora, k)), sai); R.antes = null;
  } else {
    yawAlvo = .5; const v = [1, 2, 3, 1]; R.partes.forEach((p, n) => { p.m.material = matSolto; p.m.visible = true; p.ang = v[n] * Math.PI / 2; p.m.position.copy(p.casa); anim(.9, k => { p.m.rotation.y = p.ang * k; sujo = true; }, sai, n * .15); });
  }
  sujo = true; dica(R.modo, 0);
}
function brilho(p, R) { // clarão dourado na junta
  const m = new THREE.Mesh(p.m.geometry, new THREE.MeshBasicMaterial({ color: '#ffd979', transparent: true, opacity: .8, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.copy(p.casa); R.g.add(m); anim(.7, k => { m.material.opacity = .8 * (1 - k); m.scale.setScalar(1 + k * .12); }, sai).then(() => { R.g.remove(m); m.material.dispose(); });
  const w = p.casa.clone().add(R.g.position); po.estoira(w, ['#ffd979', '#fff3dc', '#ff9f6b'], 16, 1.9, .06, 2.5);
}
function firma(p, R) { p.feita = true; p.m.castShadow = true; p.m.position.copy(p.casa); p.m.rotation.set(0, 0, 0); if (p.gh) { R.g.remove(p.gh); p.gh = null; } const n = R.partes.filter(q => q.feita).length; Som.encaixa(n); Som.vibra(14); brilho(p, R); sujo = true; anim(.3, k => { p.m.scale.setScalar(1 + .07 * Math.sin(k * Math.PI)); }).then(() => p.m.scale.setScalar(1)); if (n === R.partes.length) conclui(R); }
async function encaixaParte(p, R) { p.feita = true; const a = p.m.position.clone(), q = p.m.quaternion.clone(), z = new THREE.Quaternion(); await anim(.18, k => { p.m.position.lerpVectors(a, p.casa, k); p.m.quaternion.copy(q).slerp(z, k); }, sai); firma(p, R); }
async function alinhou(R) {
  ocupado = true; R.viva = false; yawV = 0; yawAlvo = null; dica(''); const y0 = yaw, dy = volta(R.yaw - yaw); await anim(.35, k => { yaw = y0 + dy * k; }); Som.perto(0); Som.pega();
  const o = [...R.partes].sort((a, b) => a.casa.y - b.casa.y); await Promise.all(o.map((p, n) => anim(.55, k => { p.m.position.lerpVectors(p.fora, p.casa, k); }, suave, .15 + n * .16).then(() => firma(p, R))));
}
async function conclui(R) {
  const r = R.r; ocupado = true; R.viva = false; est.rep[r] = 1; dica(''); const raio = r === 0 ? 1.25 : 2.1, c = R.g.position; await pausa(.45); R.partes.forEach(p => { p.m.material = matMundo; }); poeInteira(R); if (R.premio) anim(.9, k => R.premio.scale.setScalar(Math.max(.001, k)), salta);
  Som.onda(); Som.vibra(30); for (const [i, k] of celR(r)) acordaCel(i, k, 0); for (let i = 0; i < N; i++) for (let k = 0; k < N; k++) { const a = alt(i, k), d = Math.hypot(i - CM - c.x, k - CM - c.z); if (a >= 3 - est.fase && d <= raio) acordaCel(i, k, d * .25); }
  const p = new V3(); for (let n = 0; n < 70; n++) { const a = n / 70 * 6.283; p.set(c.x + Math.cos(a) * .8, c.y + .3, c.z + Math.sin(a) * .8); po.poe(p, ['#ffd979', '#fff3dc', '#ff9f6b', '#8fe6cf'][n % 4], new V3(Math.cos(a) * 2.6, .9 + Math.random() * 1.6, Math.sin(a) * 2.6), 1.3, .06, 1.2); }
  est.pend = gera(r === 0 ? 'primeira' : 'monumento'); grava(); hud(); foca(); await pausa(1.9); abreLata();
}

// ───────── câmara
const ELEV = .6; let yaw = .7, yawV = 0, yawAlvo = null, zoom = 1, meia = 5, meiaA = 5; const olha = new V3(0, 3, 0), olhaA = new V3(0, 3, 0);
function foca() { const f = est.fim ? 4 : est.fase, R = activa(), m = [4.5, 5.0, 5.6, 6.2, 6.4][f], y = [4.2, 3.6, 3.0, 2.5, 2.5][f]; olhaA.set(0, y - m * .1, 0); meiaA = m; if (R) { const c = R.g.position; olhaA.lerp(new V3(c.x, c.y + 1.9, c.z), .6); meiaA = m * .84; } if (camL.aspect < 1.25) meiaA *= limita(1.25 / camL.aspect, 1, 1.9); }
function camara(dt) {
  const k = 1 - Math.exp(-dt * 2.6); olha.lerp(olhaA, k); meia = mistura(meia, meiaA, k); const a = camL.aspect, h = meia / zoom; lado = mistura(lado, comecou ? 0 : a > 1.2 ? .42 : 0, comecou ? k : 1); const dl = lado * h * a; Object.assign(cam, { left: -h * a - dl, right: h * a - dl, top: h, bottom: -h }); cam.updateProjectionMatrix();
  cam.position.copy(olha).addScaledVector(dirCam(), 45); cam.lookAt(olha); cam.updateMatrixWorld();
  const l = yaw - .95, e = .86; luz.position.set(Math.sin(l) * Math.cos(e), Math.sin(e), Math.cos(l) * Math.cos(e)).multiplyScalar(22).add(luz.target.position);
}
function tamanho() { const w = innerWidth || 1, h = innerHeight || 1; rend.setPixelRatio(Math.min(devicePixelRatio || 1, fraco ? 1.25 : 2)); rend.setSize(w, h, false); rend.getDrawingBufferSize(U.uRes.value); camL.aspect = w / h; camL.updateProjectionMatrix(); foca(); if (lata) lata.arruma(); }
let fraco = false, lado = 0;

// ───────── interface
let dicaT = 0; function dica(k, seg = 6) { const e = $('dica'); dicaT = 0; if (!k) { e.classList.add('fora'); return; } e.dataset.k = k; e.textContent = L(k); e.classList.remove('fora'); if (seg) dicaT = tempo + seg; }
const ensina = (k, seg) => { if (est.visto[k]) return false; est.visto[k] = 1; dica(k, seg); return true; };
const mini = (() => {
  let rt, ce, ca, cv, tmp; const feitas = {}; return (t, c = 0) => {
    const id = t + (t === 'casa' ? c : ''); if (feitas[id]) return feitas[id]; const S = 176;
    if (!rt) { rt = new THREE.WebGLRenderTarget(S, S); ce = new THREE.Scene(); const a = new THREE.DirectionalLight('#fff4e0', .6), b = new THREE.HemisphereLight('#ffffff', '#a795c9', .62); a.position.set(-3, 5, 6); ce.add(a, b); ca = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 40); cv = document.createElement('canvas'); cv.width = cv.height = S; tmp = new Uint8Array(S * S * 4); }
    const g = grupoDe(formaDe(t, c), matLata, true); g.rotation.y = -.6; mexe(g, 1.2); ce.add(g); g.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(g), m = b.getCenter(new V3()), s = b.getSize(new V3()), h = Math.max(s.x, s.y * 1.02, s.z) * .6; Object.assign(ca, { left: -h, right: h, top: h, bottom: -h }); ca.updateProjectionMatrix(); ca.position.set(m.x, m.y + 8 * Math.sin(.5), m.z + 8 * Math.cos(.5)); ca.lookAt(m);
    rend.setRenderTarget(rt); rend.clear(); rend.render(ce, ca); rend.readRenderTargetPixels(rt, 0, 0, S, S, tmp); rend.setRenderTarget(null); ce.remove(g); if (t === 'casa') g.userData.corpo.geometry.dispose();
    const x = cv.getContext('2d'), d = x.createImageData(S, S); for (let y = 0; y < S; y++) d.data.set(tmp.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4); x.putImageData(d, 0, 0); return (feitas[id] = cv.toDataURL());
  };
})();
function formaDe(t, c) { return t === 'casa' ? geoCasa({ c, viz: [0, 0, 0, 0], cima: false, telh: [0, 0, 0, 0], canto: () => 0, vao: 0, alt: 0, porta: 2, s: 3.3 + c }) : forma(t); }
function hud() {
  const p = est.fim ? 1 : parteCor(), li = $('regua').querySelectorAll('li'); li.forEach((e, n) => { const f = est.fim || n < est.fase; e.classList.toggle('feito', f); e.firstChild.style.transform = `scaleY(${f ? 1 : n === est.fase ? p : 0})`; }); $('pct').textContent = Math.floor(p * 100) + '%';
  const m = $('mao'); if (est.sel >= est.mao.length) est.sel = Math.max(0, est.mao.length - 1);
  while (m.children.length > est.mao.length) m.lastChild.remove();
  est.mao.forEach((q, n) => { let b = m.children[n]; const id = q.t + '/' + q.c; if (!b) { b = document.createElement('button'); b.innerHTML = '<img alt=""><span></span>'; b.onclick = () => { est.sel = [...m.children].indexOf(b); Som.botao(); hud(); }; m.append(b); } if (b.dataset.id !== id) { b.dataset.id = id; b.firstChild.src = mini(q.t, q.c); b.style.setProperty('--r', RAR[PECAS[q.t].r].cor); } b.setAttribute('aria-label', L(PECAS[q.t].nome)); b.lastChild.textContent = q.n; b.lastChild.hidden = q.n < 2; b.setAttribute('aria-pressed', n === est.sel); });
  m.classList.toggle('fora', !est.mao.length || !!lata || !comecou || !!(activa() && est.fase === 0));
  for (const i of ['regua', 'botoes']) $(i).style.opacity = comecou && !lata ? 1 : 0; $('botoes').style.pointerEvents = comecou && !lata ? '' : 'none';
}
let achT; function achado(k) { if (est.ach[k]) return; est.ach[k] = 1; const e = $('achado'); e.innerHTML = `<b>${L(k)}</b>${L(k + 'P')}`; e.classList.remove('fora'); clearTimeout(achT); achT = setTimeout(() => e.classList.add('fora'), 3000); Som.revela(2); for (let n = 0; n < 3; n++) fagulha(n * .25); }
function anuncia(t) { const e = $('achado'); e.innerHTML = `<b>${t}</b>`; e.classList.remove('fora'); clearTimeout(achT); achT = setTimeout(() => e.classList.add('fora'), 3200); }

// ───────── folhas
let depois = null; const folha = (h, pronto) => { const f = $('folha'); f.firstElementChild.innerHTML = `<button class="x" aria-label="×">×</button>` + h; f.hidden = false; f.firstElementChild.scrollTop = 0; f.querySelector('.x').onclick = fecha; pronto && pronto(f); }, fecha = () => { if ($('folha').hidden) return; $('folha').hidden = true; Som.botao(); if (depois) { const d = depois; depois = null; d(); } };
$('folha').addEventListener('click', e => { if (e.target === $('folha')) fecha(); });
function caderno() {
  $('bCad').classList.remove('novo'); const t = TIPOS.filter(x => est.cad[x]).length;
  folha(`<h2>${L('caderno')}</h2><p>${L('cadTxt', t, TIPOS.length, est.latas)}</p><div id="chances">${RAR.map(r => `<span style="--r:${r.cor}">${L(r.nome)} ${r.p}%</span>`).join('')}</div><div id="grade">${TIPOS.map(x => `<figure class="${est.cad[x] ? '' : 'falta'}" style="--r:${RAR[PECAS[x].r].cor}"><img alt="" src="${mini(x, x === 'casa' ? 1 : 0)}">${est.cad[x] ? L(PECAS[x].nome) : '?'}</figure>`).join('')}</div><h2>${L('achados')}</h2><div id="grade">${['torre', 'ponte', 'praca', 'suspenso'].map(k => `<figure class="${est.ach[k] ? '' : 'falta'}" style="--r:${est.ach[k] ? RAR[2].cor : '#ffffff33'};padding:9px 6px">${est.ach[k] ? `<b>${L(k)}</b><br>${L(k + 'P')}` : '?'}</figure>`).join('')}</div>`);
}
function opcoes() {
  const v = (b) => `<b>${L(b ? 'sim' : 'nao')}</b>`;
  folha(`<h2>${L('opcoes')}</h2><div class="linhas"><button data-o="lingua">${L('lingua')}<b>${L('lin')}</b></button><button data-o="musica">${L('musica')}${v(est.musica)}</button><button data-o="sons">${L('sons')}${v(est.sons)}</button><button data-o="nova">${L('nova')}<b>→</b></button></div>`, f => f.querySelectorAll('[data-o]').forEach(b => { b.onclick = () => {
    const o = b.dataset.o; if (o === 'nova') return perguntaNova(); if (o === 'lingua') { ling = 1 - ling; est.lingua = ling ? 'en' : 'pt'; try { coati && coati.lingua && coati.lingua(est.lingua); } catch (e) {} textos(); } else { est[o] = !est[o]; Som.op[o] = est[o]; Som.aplica(); } Som.botao(); grava(); opcoes(); }; }));
}
function perguntaNova() { folha(`<h2>${L('novaT')}</h2><p>${L('novaP')}</p><div class="dois"><button id="fFica" class="placa">${L('fica')}</button><button id="fVai" class="placa sim">${L('vai')}</button></div>`, () => { $('fFica').onclick = fecha; $('fVai').onclick = () => { fecha(); novaIlha(); }; }); }
function textos() { document.documentElement.lang = ling ? 'en' : 'pt'; $('lema').textContent = L('lema'); $('comeca').textContent = L(est.rep[0] || est.ilha ? 'continua' : 'comeca'); $('guarda').textContent = L('guarda'); $('bCad').setAttribute('aria-label', L('caderno')); $('bOp').setAttribute('aria-label', L('opcoes')); if (!$('dica').classList.contains('fora') && $('dica').dataset.k) $('dica').textContent = L($('dica').dataset.k); hud(); }

// ───────── pousar
let ocupado = false, comecou = false;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), noEcra = (x, y) => ndc.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2);
function acerta(x, y) { ray.setFromCamera(noEcra(x, y), cam); const l = [ilhaM]; for (const b of blocos.values()) l.push(b.g.userData.corpo); for (const R of ruinas) { l.push(R.fx); for (const p of R.partes) if (p.m.visible) l.push(p.m); } return ray.intersectObjects(l, false)[0] || null; }
const topoCol = (i, k) => { let y = alt(i, k); for (const b of blocos.values()) if (b.i === i && b.k === k && b.y >= y) y = b.y + 1; return y; };
function alvoDe(h, t) { // onde a peça cai, ou o motivo para não cair
  const u = h.object.userData; if (u.ruina != null) return { nao: 1 }; const n = h.face.normal; let i, y, k; const f = Math.abs(n.x) > Math.abs(n.z) ? (n.x > 0 ? 0 : 1) : (n.z > 0 ? 2 : 3);
  if (u.b) { const b = u.b; if (b.t !== 'casa') return { nao: 1, b }; i = b.i; k = b.k; if (h.point.y < b.y * H - .03) { y = alt(i, k); while (em(i, y, k)) y++; } else if (n.y > .3) y = b.y + 1; else { i += D[f][0]; k += D[f][1]; y = b.y; } } else { i = Math.round(h.point.x - n.x * .1 + CM); k = Math.round(h.point.z - n.z * .1 + CM); if (n.y > .5) y = alt(i, k); else { i += D[f][0]; k += D[f][1]; y = topoCol(i, k); } }
  if (i < 0 || k < 0 || i >= N || k >= N || ruinaEm(i, k) >= 0) return { nao: 1, b: u.b }; const g = alt(i, k); y = Math.max(y, g); if (t !== 'casa' && y > g && !em(i, y - 1, k)) y = topoCol(i, k);
  if (y * H < U.uMar.value) return { nao: 1, molhado: 1 }; const baixo = em(i, y - 1, k), cima = em(i, y + 1, k); if (em(i, y, k) || (baixo && baixo.t !== 'casa') || (t !== 'casa' && cima) || y - Math.max(0, g) > 8) return { nao: 1, b: u.b || baixo }; return { i, y, k };
}
function fagulha(atraso = 0, de = null) { // uma gota de cor que corre para a célula cinzenta mais próxima
  const c = de || new V3(0, 4, 0); let m = null, md = 1e9; for (const [i, k] of secas()) { if (corD[k * N + i] || reserv.has(k * N + i)) continue; const r = ruinaEm(i, k); if (r >= 0 && !est.rep[r]) continue; const d = Math.hypot(i - CM - c.x, k - CM - c.z); if (d < md) { md = d; m = [i, k]; } } if (!m) return; const id = m[1] * N + m[0]; reserv.add(id); const a = c.clone(), b = pos(m[0], alt(...m), m[1]), q = new V3();
  anim(.55 + md * .06, k => { q.lerpVectors(a, b, k); q.y += Math.sin(k * Math.PI) * 1.3; po.poe(q, k * 7 % 1 < .5 ? '#ffd979' : '#fff3dc', new V3(0, .1, 0), .45, .07, 0); }, suave, atraso).then(() => { reserv.delete(id); acordaCel(m[0], m[1]); Som.plim(nPlim++); po.estoira(b, ['#ffd979', '#fff3dc'], 6, 1, .05); grava(); hud(); verifica(); });
}
const reserv = new Set(); let nPlim = 0;
function pousaPeca(a) {
  const q = est.mao[est.sel], b = { i: a.i, y: a.y, k: a.k, t: q.t, c: q.c, s: Math.random() }; blocos.set(ch(b.i, b.y, b.k), b); if (--q.n <= 0) est.mao.splice(est.sel, 1); refazVolta(b.i, b.k); mola(b, -7.5); b.g.scale.set(.7, .5, .7); for (const d of D) for (let y = b.y - 1; y <= b.y + 1; y++) { const v = em(b.i + d[0], y, b.k + d[1]); if (v && !v.mola) mola(v, -1.6); }
  Som.pousa(); Som.vibra(9); const p = pos(b.i, b.y, b.k); po.estoira(p, ['#fff3dc', '#ffd979', CASAS[b.c % 6].p[1]], 12, 1.7, .05); acordaCel(b.i, b.k, .05); D.forEach((d, n) => { const i = b.i + d[0], k = b.k + d[1], r = ruinaEm(i, k); if (alt(i, k) >= 3 - est.fase && !(r >= 0 && !est.rep[r])) acordaCel(i, k, .15 + n * .06); }); fagulha(.1, p.clone().setY(p.y + .5));
  if (b.t === 'casa') { if (casaEm(b.i, b.y - 1, b.k) && casaEm(b.i, b.y - 2, b.k)) achado('torre'); if (b.y > alt(b.i, b.k) && !em(b.i, b.y - 1, b.k)) achado('ponte'); for (const sx of [-1, 1]) for (const sz of [-1, 1]) if (casaEm(b.i + sx, b.y, b.k) && casaEm(b.i, b.y, b.k + sz) && casaEm(b.i + sx, b.y, b.k + sz)) achado('praca'); } else if (['jardim', 'cipreste', 'laranjeira'].includes(b.t) && casaEm(b.i, b.y - 1, b.k)) achado('suspenso');
  est.postas = (est.postas || 0) + 1; if (est.postas === 2) ensina('lados', 7); else if (est.postas === 5) ensina('gira', 6); else if (est.postas === 8) ensina('tira', 7); else if ($('dica').dataset.k === 'pousa') dica('');
  grava(); hud(); verifica();
}
function daMao(t, c, n) { const q = est.mao.find(x => x.t === t && x.c === c); if (q) q.n += n; else est.mao.push({ t, c, n }); }
function recolhe(b) { if (em(b.i, b.y + 1, b.k)) { mola(b, -2); Som.nao(); return; } const p = pos(b.i, b.y, b.k); p.y += .4; tiraBloco(b); daMao(b.t, b.c, 1); est.sel = est.mao.findIndex(x => x.t === b.t && x.c === b.c); refazVolta(b.i, b.k); Som.pega(); Som.vibra(18); po.estoira(p, ['#fff3dc', '#8fe6cf'], 12, 1.4, .05); grava(); hud(); }
let aVerificar = false;
function verifica() { // o que vem a seguir: a maré desce, chega uma lata, ou nada
  if (ocupado || aVerificar || lata || !est.rep[est.fase]) return; if (!est.fim && parteCor() >= 1) { ocupado = true; aVerificar = true; pausa(.9).then(() => { aVerificar = false; est.fase < 3 ? desce() : final(); }); return; }
  if (!est.mao.length && !reserv.size) { ocupado = true; est.pend = gera('mao'); grava(); pausa(1.0).then(abreLata); }
}
async function desce() {
  est.fase++; grava(); hud(); anuncia(L('mare1')); Som.mare(); foca(); const a = U.uMar.value, b = marDe(est.fase); let u = 0; await anim(4.2, k => { U.uMar.value = mistura(a, b, k); if (++u % 4 === 0) { const an = Math.random() * 6.28, r = 2 + est.fase * .9 + Math.random() * 1.5; po.poe(new V3(Math.cos(an) * r, U.uMar.value + .05, Math.sin(an) * r), '#ffffff', new V3(0, .9, 0), .7, .05, 2); } }); ocupado = false; surge(); hud();
}
async function final() {
  est.fim = true; grava(); hud(); foca(); Som.mare(); const a = U.uMar.value; anim(5, k => { U.uMar.value = mistura(a, marDe(3), k); }); acendeFarol(); let n = 0; anim(7, k => { if (k * 60 > n) { n++; const an = Math.random() * 6.28, r = Math.random() * 5.5; po.poe(new V3(Math.cos(an) * r, 1.5, Math.sin(an) * r), ['#ffc35a', '#ffe7a8', '#ff9f6b'][n % 3], new V3(0, .8, 0), 4.5, .1, -.05); } yawV = .12; }, x => x);
  await pausa(1.2); Som.revela(3); await pausa(4); folha(`<h2>${L('fimT')}</h2><p>${L('fimP')}</p><div class="dois"><button id="fFica" class="placa">${L('fica')}</button><button id="fVai" class="placa sim">${L('vai')}</button></div>`, () => { depois = () => { ocupado = false; verifica(); }; $('fFica').onclick = fecha; $('fVai').onclick = () => { depois = null; fecha(); novaIlha(); }; });
}
let feixe = null; function acendeFarol() { if (feixe) return; const R = ruinas[3], g = new THREE.BufferGeometry(), v = []; for (const s of [1, -1]) v.push(0, .06, 0, s * 9, .9, 0, s * 9, -.9, 0, 0, -.06, 0, 0, .06, 0, s * 9, -.9, 0); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); feixe = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying float x;void main(){x=abs(position.x)/9.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float x;void main(){gl_FragColor=vec4(vec3(1.,.82,.5)*pow(1.-x,1.6)*.5,1.);}' })); feixe.position.y = R.M.farol; R.g.add(feixe); }

// ───────── a lata
function gera(como) { // 4 peças; a última é sempre a melhor. Lendária garantida à quinta lata sem nenhuma
  est.latas++; const casa = () => ({ t: 'casa', c: Math.random() * CASAS.length | 0, n: 2 }); if (como === 'primeira' && !est.ilha) { est.semL = 1; return [{ t: 'casa', c: 0, n: 2 }, { t: 'casa', c: 2, n: 2 }, { t: 'laranjeira', c: 0, n: 1 }, { t: 'moinho', c: 0, n: 1 }]; }
  const tira = (min, usados) => { let r = 0, x = Math.random() * 100; for (let q = 3, a = 0; q >= 0; q--) { a += RAR[q].p; if (x < a) { r = q; break; } } r = Math.max(r, min); let l = TIPOS.filter(t => t !== 'casa' && PECAS[t].r === r && !usados.includes(t)); const falta = l.filter(t => !est.cad[t]); if (falta.length && Math.random() < .75) l = falta; return { t: l[Math.random() * l.length | 0], c: 0, n: 1 }; };
  const s = [casa(), casa()]; if (s[0].c === s[1].c) s[1].c = (s[1].c + 1 + (Math.random() * 4 | 0)) % CASAS.length; const a = tira(0, []), b = tira(est.semL >= 4 ? 3 : como === 'monumento' ? 2 : 1, [a.t]); s.push(a, b); est.semL = s.some(q => PECAS[q.t].r === 3) ? 0 : est.semL + 1; return s.sort((p, q) => PECAS[p.t].r - PECAS[q.t].r);
}
let lata = null;
const texRaios = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.translate(128, 128); const g = x.createRadialGradient(0, 0, 4, 0, 0, 126); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; for (let i = 0; i < 14; i++) { const a = i * Math.PI / 7; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 126, a, a + (i % 2 ? .16 : .26)); x.fill(); } x.beginPath(); x.arc(0, 0, 60, 0, 7); x.globalAlpha = .8; x.fill(); return new THREE.CanvasTexture(c); })();
const raios = (cor, t) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(t, t), new THREE.MeshBasicMaterial({ map: texRaios, color: cor, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); return m; };
function rotulo() { // a tampa: desenhada aqui, com a maré do momento
  const c = document.createElement('canvas'); c.width = 1024; c.height = 640; const x = c.getContext('2d'), rr = (a, b, w, h, r) => { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }; const P = [['#d9614f', '#fff0d3', '#1f5f7c', '#ffcf66'], ['#1f8d8c', '#fff0d3', '#7c2b4b', '#ffcf66'], ['#e39a2f', '#fff0d3', '#3b4d8f', '#d9614f'], ['#3b4d8f', '#fff0d3', '#d9614f', '#ffcf66']][est.latas % 4];
  rr(2, 2, 1020, 636, 120); x.save(); x.clip(); x.fillStyle = P[0]; x.fillRect(0, 0, 1024, 640); x.fillStyle = P[3]; x.beginPath(); x.arc(512, 330, 190, 0, 7); x.fill(); x.fillStyle = P[1]; x.fillRect(430, 170, 60, 190); x.fillRect(500, 220, 90, 140); x.fillRect(600, 250, 60, 120); x.fillStyle = P[2]; x.beginPath(); x.moveTo(420, 172); x.lineTo(460, 110); x.lineTo(500, 172); x.fill(); x.beginPath(); x.arc(545, 222, 45, Math.PI, 0); x.fill(); x.fillRect(446, 210, 26, 46); x.fillRect(530, 262, 30, 50); x.fillRect(618, 290, 22, 34);
  for (let l = 0; l < 6; l++) { x.fillStyle = l % 2 ? P[1] : P[2]; x.beginPath(); x.moveTo(0, 700); for (let a = 0; a <= 1024; a += 16) x.lineTo(a, 360 + l * 42 + Math.sin(a / 52 + l * 1.7) * 13); x.lineTo(1024, 700); x.fill(); }
  x.strokeStyle = P[1]; x.lineWidth = 9; rr(30, 30, 964, 580, 96); x.stroke(); x.fillStyle = P[2]; x.fillRect(262, 520, 500, 74); x.fillStyle = P[1]; x.font = '50px Titulo, serif'; x.textAlign = 'center'; x.fillText('TIDEMEND', 512, 575); x.restore(); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
const arred = (w, h, r) => { const s = new THREE.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5); return s; };
function abreLata() {
  if (lata || !est.pend) return; ocupado = true; Som.perto(0); const itens = est.pend, melhor = Math.max(...itens.map(q => PECAS[q.t].r)), g = new THREE.Group(), W = 4.4, A = 2.75, LC = 4.16; dica('');
  const metal = (geo, c, gl = 0) => { const o = new Obra(); o.geo(geo, c, gl); return new THREE.Mesh(o.fim(), matLata); }, PR = ['#8894b0', '#eef1f8'];
  const s = arred(W, A, .55), furo = arred(W - .22, A - .22, .46); s.holes.push(furo); const par = new THREE.ExtrudeGeometry(s, { depth: .8, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2, curveSegments: 8 }); par.translate(0, 0, -.8); const corpo = metal(par, PR), fun = metal(new THREE.ShapeGeometry(furo), ['#5d6788', '#aeb7cf']); fun.position.z = -.74; g.add(corpo, fun);
  const halo = raios('#ffffff', 7.5); halo.position.z = .1; g.add(halo); const geoT = new THREE.PlaneGeometry(LC, A - .24, 72, 1), base = geoT.attributes.position.array.slice(), tex = rotulo(), mF = new THREE.MeshBasicMaterial({ map: tex, alphaTest: .5 }), mT = new THREE.MeshBasicMaterial({ map: tex, alphaTest: .5, color: '#aab3c9', side: THREE.BackSide }); mT.onBeforeCompile = (q) => { q.fragmentShader = q.fragmentShader.replace('#include <map_fragment>', 'diffuseColor.a*=texture2D(map,vUv).a;diffuseColor.rgb*=.82+.25*sin(vUv.x*60.)*.3+.2*vUv.y;'); };
  const tampa = new THREE.Group(); tampa.add(new THREE.Mesh(geoT, mF), new THREE.Mesh(geoT, mT)); tampa.position.z = .06; g.add(tampa);
  const chave = new THREE.Group(); { const o = new Obra(); o.cil(0, -1.55, 0, .07, .07, 3.3, 10, ['#b98a2f', '#ffe3a0']); const t = new THREE.TorusGeometry(.34, .08, 8, 20); t.translate(0, 2.05, 0); o.geo(t, ['#b98a2f', '#ffe3a0'], 0, true); chave.add(new THREE.Mesh(o.fim(), matLata)); } tampa.add(chave);
  const veu = new THREE.Mesh(new THREE.PlaneGeometry(200, 80), new THREE.MeshBasicMaterial({ color: '#161c38', transparent: true, opacity: 0, depthWrite: false })); veu.position.z = -7; veu.renderOrder = -5; cenaL.add(veu, g);
  const est0 = lata = { g, veu, halo, p: 0, alvo: 0, t: 'entra', itens, embr: [], tique: 0, giro: 0, parada: 0, abertos: 0, arruma: null }; let esc = 1, esp = 2.6;
  lata.arruma = () => { const w = 7.57 * camL.aspect; esc = Math.min(1.12, w * .86 / W); esp = Math.min(2.7, w * .92 / itens.length); est0.esc = esc; if (est0.t !== 'entra' && est0.t !== 'sai') g.scale.setScalar(esc); est0.embr.forEach((e, n) => { e.x = (n - (itens.length - 1) / 2) * esp; if (e.pousado) { e.g.position.x = e.x; } e.tam = Math.min(1, esp / 2.2); if (e.nome && !e.grande) poeNome(e); }); };
  const poeNome = (e) => { const v = new V3(e.x, -1.25 * Math.min(1, e.tam + .15), 0).project(camL); e.nome.style.left = (v.x + 1) / 2 * innerWidth + 'px'; e.nome.style.top = (1 - v.y) / 2 * innerHeight + 'px'; e.nome.style.width = Math.min(160, innerWidth / itens.length) + 'px'; };
  const enrola = (p) => { const a = geoT.attributes.position, pl = p * LC, r = .2 + .07 * p; for (let i = 0; i < a.count; i++) { const q = base[i * 3] + LC / 2; if (q >= pl) { a.array[i * 3] = base[i * 3]; a.array[i * 3 + 2] = 0; } else { const th = (pl - q) / r, rr = Math.max(.07, r - .008 * th); a.array[i * 3] = pl - rr * Math.sin(th) - LC / 2; a.array[i * 3 + 2] = r - rr * Math.cos(th); } } a.needsUpdate = true; chave.position.set(pl - LC / 2, 0, r); chave.rotation.y = -pl / r; };
  enrola(0); lata.arruma(); g.rotation.set(-.35, .12, -.05); Som.mare && Som.pega(); hud();
  anim(.5, k => { veu.material.opacity = .72 * k; }); anim(.9, k => { g.position.y = mistura(-7, .1, k); g.scale.setScalar(esc * k); g.rotation.z = mistura(-.9, -.05, k); }, salta).then(() => { lata.t = 'rola'; dica('rola', 0); });
  const COR = RAR[melhor].cor, branco = new THREE.Color('#fff3dc'), alvoC = new THREE.Color(COR);
  lata.passo = (dt) => {
    const z = lata; if (z.t === 'rola') { const a = z.p; z.p += (z.alvo - z.p) * Math.min(1, dt * 14); if (z.p < .004 && z.alvo === 0) { z.parada += dt; const b = Math.max(0, Math.sin(z.parada * 2.4)) * .035; enrola(b); } else enrola(z.p); const q = Math.floor(z.p * 18); if (q > z.tique) { z.tique = q; Som.lata(z.p); Som.vibra(6); if (melhor > 1 && z.p > .5) poL.estoira(new V3(mistura(-2, 2, z.p) * esc, 0, .5), [COR, '#ffffff'], 3, 2, .05, 1); }
      halo.material.opacity = z.p * .95; halo.material.color.copy(branco).lerp(alvoC, limita((z.p - .35) / .4, 0, 1)); g.rotation.y = .12 - z.p * .22; g.position.x = (melhor > 1 ? Math.sin(tempo * 46) * .025 * limita(z.p * 2 - .8, 0, 1) : 0); if (a > .965) abriu(); }
    halo.rotation.z += dt * .3; for (const e of z.embr) { e.r.rotation.z += dt * (.3 + e.raro * .2); if (e.item) { e.item.rotation.y += dt * .8; mexe(e.item, tempo); } else if (e.pousado) { e.emb.rotation.y += dt * .5; e.emb.position.y = Math.sin(tempo * 2 + e.n) * .06; if (e.raro > 1) e.emb.rotation.z = Math.sin(tempo * 22 + e.n) * .05 * (e.raro - 1); } }
  };
  async function abriu() {
    lata.t = 'salta'; dica(''); Som.abre(); Som.vibra(35); poL.estoira(new V3(0, 0, .6), [COR, '#ffffff', '#ffd979'], 40, 3.4, .07, 4, 1.1); anim(.8, k => { tampa.position.set(k * 5, k * 3 - k * k * 2, .06 + k * 4); tampa.rotation.set(k * 3, k * 2, -k * 4); }, x => x).then(() => { tampa.visible = false; });
    itens.forEach((q, n) => { const raro = PECAS[q.t].r, e = { n, q, raro, g: new THREE.Group(), emb: new THREE.Group() }; const ico = new THREE.IcosahedronGeometry(.6, 2), p = ico.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = acaso(Math.round(v.x * 50) * .7 + Math.round(v.y * 50) * 1.9 + Math.round(v.z * 50) * 3.1 + n); v.multiplyScalar(.9 + a * .17); p.setXYZ(i, v.x, v.y, v.z); } const o = new Obra(); o.geo(ico, ['#cdb592', '#fff6e2']); o.cil(0, .52, 0, .26, .05, .3, 7, '#fff6e2'); o.cil(0, .5, 0, .1, .1, .07, 8, RAR[1 + (n % 3)].cor); e.emb.add(new THREE.Mesh(o.fim(), matLata)); e.r = raios(RAR[raro].cor, 3.6); e.r.position.z = -1; e.g.add(e.r, e.emb); e.g.visible = false; cenaL.add(e.g); lata.embr.push(e); }); lata.arruma();
    anim(.7, k => { g.position.y = mistura(.1, -6.5, k); g.rotation.x = -.35 - k * .5; }, k => k * k, .55); for (const e of lata.embr) { anim(.65, k => { e.g.visible = true; e.g.position.set(mistura(e.x * .3, e.x, k), mistura(-.4, 0, k) + Math.sin(k * Math.PI) * 1.9, .5); e.g.scale.setScalar(e.tam * mistura(.35, 1, k)); e.r.material.opacity = k * (.12 + e.raro * .12); }, suave, .15 + e.n * .13).then(() => { e.pousado = true; Som.plim(e.n * 2); }); }
    await pausa(1.15); lata.t = 'embrulhos'; if (est.latas < 3) dica('desembrulha', 0);
  }
  lata.toca = async (x) => {
    if (lata.t !== 'embrulhos') return; const e = lata.embr.find(q => q.grande); if (e) { if (e.podeFechar) recua(e); return; } const mx = ((x / innerWidth) * 2 - 1) * 7.57 / 2 * camL.aspect; const c = lata.embr.filter(q => !q.aberto).sort((a, b) => Math.abs(a.x - mx) - Math.abs(b.x - mx))[0]; if (!c || Math.abs(c.x - mx) > esp * .75) return; c.aberto = true; dica(''); Som.papel(); Som.vibra(8);
    await anim(c.raro > 1 ? .6 : .2, k => { c.emb.scale.setScalar(1 + .15 * k); c.emb.rotation.z = Math.sin(k * 30) * .12; c.r.material.opacity = .12 + c.raro * .12 + k * .4; }); c.g.remove(c.emb); poL.estoira(new V3(c.x, 0, .6), ['#fff6e2', '#e8d6b5', RAR[c.raro].cor], 22 + c.raro * 14, 2.6, .08, 5, 1);
    const novo = !est.cad[c.q.t]; est.cad[c.q.t] = (est.cad[c.q.t] || 0) + c.q.n; if (novo) $('bCad').classList.add('novo'); const it = c.item = grupoDe(formaDe(c.q.t, c.q.c), matLata, true), b = new THREE.Box3().setFromObject(grupoMedido(it)), h = Math.max(1.1, b.max.y), e0 = 1.75 / Math.max(1.3, h); c.e0 = e0; it.position.y = -.85; it.rotation.x = .16; c.g.add(it); Som.revela(c.raro); Som.vibra(c.raro > 1 ? 40 : 12); anim(.5, k => it.scale.setScalar(Math.max(.01, e0 * k)), salta); c.r.material.opacity = .25 + c.raro * .2;
    const d = c.nome = document.createElement('div'); d.innerHTML = `<b>${L(PECAS[c.q.t].nome)}${c.q.n > 1 ? ' ×' + c.q.n : ''}${novo ? `<em>${L('novo')}</em>` : ''}</b><i style="color:${RAR[c.raro].cor}">${L(RAR[c.raro].nome)}</i>`; lata.abertos++;
    if (c.raro > 1) { c.grande = true; d.className = 'grande'; d.style.left = '50%'; d.style.top = '76%'; $('nomes').append(d); c.g.position.z = 1.5; anim(.5, k => { c.g.position.x = mistura(c.x, 0, k); c.g.position.y = .55 * k; c.g.scale.setScalar(mistura(c.tam, 1.45, k)); }, salta); lata.embr.forEach(q => { if (q !== c) { q.g.visible = false; if (q.nome) q.nome.hidden = true; } }); if (c.raro === 3) for (let n = 0; n < 5; n++) anim(.01, () => {}, suave, n * .22).then(() => poL.estoira(new V3((Math.random() - .5) * 5, 1.5, .5), [RAR[3].cor, '#ffd979', '#8fe6cf', '#ffffff'], 24, 2.6, .07, 2, 1.4)); pausa(.7).then(() => { c.podeFechar = true; }); pausa(3.4).then(() => { if (c.grande) recua(c); }); } else { $('nomes').append(d); poeNome(c); acabou(); }
  };
  const grupoMedido = (o) => { o.updateMatrixWorld(true); mexe(o, 1.2); return o; };
  function recua(c) { if (!c.grande) return; c.grande = false; c.nome.className = ''; poeNome(c); lata.embr.forEach(q => { q.g.visible = true; if (q.nome) q.nome.hidden = false; }); const a = c.g.position.clone(), s = c.g.scale.x; anim(.35, k => { c.g.position.set(mistura(a.x, c.x, k), mistura(a.y, 0, k), mistura(a.z, .5, k)); c.g.scale.setScalar(mistura(s, c.tam, k)); }); acabou(); }
  function acabou() { if (lata.abertos === itens.length && !lata.embr.some(q => q.grande)) { $('guarda').hidden = false; } }
  $('guarda').onclick = async () => {
    if (lata.t !== 'embrulhos') return; lata.t = 'sai'; $('guarda').hidden = true; $('nomes').innerHTML = ''; Som.acorda(); for (const q of itens) daMao(q.t, q.c, q.n); est.pend = null; est.sel = 0; grava();
    await Promise.all(lata.embr.map(e => anim(.45, k => { e.g.position.set(mistura(e.x, e.x * .3, k), -4.6 * k * k, .5); e.g.scale.setScalar(e.tam * (1 - k * .8)); e.r.material.opacity *= .9; }, x => x, e.n * .07).then(() => Som.plim(e.n * 2)))); await anim(.3, k => { veu.material.opacity = .72 * (1 - k); }); limpaLata(); ocupado = false; hud(); if (!activa()) ensina('pousa', 0); verifica();
  };
}
function limpaLata() { if (!lata) return; cenaL.remove(lata.g, lata.veu); lata.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material !== matLata) { if (o.material.map && o.material.map !== texRaios) o.material.map.dispose(); o.material.dispose(); } }); for (const e of lata.embr) { cenaL.remove(e.g); e.r.geometry.dispose(); e.r.material.dispose(); e.emb.children[0].geometry.dispose(); if (e.item && e.q.t === 'casa') e.item.userData.corpo.geometry.dispose(); } $('nomes').innerHTML = ''; $('guarda').hidden = true; lata = null; }

// ───────── dedos
const dedos = new Map(); let gesto = null; const cv = $('c');
const noPlano = (x, y, ref) => { const v = new V3(...noEcra(x, y).toArray(), 0).unproject(cam), d = dirCam(); return v.addScaledVector(d, -v.clone().sub(ref).dot(d)); };
cv.addEventListener('pointerdown', e => {
  Som.acorda(); try { parent !== window && parent.coatiToque && parent.coatiToque(); } catch (x) {} if (!comecou) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) {} const x = e.clientX, y = e.clientY; dedos.set(e.pointerId, { x, y });
  if (lata) { if (!gesto) gesto = { m: 'lata', id: e.pointerId, x, y, x0: x, t: tempo }; return; }
  if (dedos.size === 2) { if (gesto && gesto.m === 'pedaco') larga(); if (gesto && gesto.m === 'anel') soltaAnel(); const [a, b] = [...dedos.values()]; gesto = { m: 'pinca', d: Math.hypot(a.x - b.x, a.y - b.y), z: zoom }; return; } if (dedos.size > 2) return;
  const R = activa(); gesto = { m: 'talvez', id: e.pointerId, x, y, x0: x, y0: y, t: tempo }; yawV = 0;
  if (R && R.modo === 'encaixa') { let m = null, md = Math.max(48, innerHeight * .13); for (const p of R.partes) { if (p.feita) continue; const v = p.m.getWorldPosition(new V3()).project(cam), d = Math.hypot((v.x + 1) / 2 * innerWidth - x, (1 - v.y) / 2 * innerHeight - y); if (d < md) { md = d; m = p; } } const h = m ? null : acerta(x, y); if (!m && h && h.object.userData.p && !h.object.userData.p.feita && h.object.userData.ruina === R.r) m = h.object.userData.p; if (m) { gesto.m = 'pedaco'; gesto.p = m; gesto.sobe = e.pointerType === 'touch' ? .55 : 0; gesto.pega = m.m.getWorldPosition(new V3()).sub(noPlano(x, y, m.m.getWorldPosition(new V3()))); Som.pega(); return; } }
  if (R && R.modo === 'roda') { const h = acerta(x, y); let p = h && h.object.userData.ruina === R.r && h.object.userData.p; if (!p || p.feita) { p = null; let md = Math.max(44, innerHeight * .12); for (const q of R.partes) { if (q.feita) continue; const v = q.casa.clone().add(R.g.position).add(new V3(0, .35, 0)).project(cam), px = Math.abs((v.x + 1) / 2 * innerWidth - x), py = Math.abs((1 - v.y) / 2 * innerHeight - y); if (px < 80 && py < md) { md = py; p = q; } } } if (p && !p.feita) { gesto.m = 'anel'; gesto.p = p; gesto.d = Math.round(p.ang / .26); p.larg = null; Som.pega(); return; } }
  if (!ocupado) gesto.longo = setTimeout(() => { if (gesto && gesto.m === 'talvez' && !ocupado && !lata) { const h = acerta(gesto.x0, gesto.y0), b = h && h.object.userData.b; if (b) { gesto.m = 'nada'; recolhe(b); } } }, 480);
});
cv.addEventListener('pointermove', e => {
  const q = dedos.get(e.pointerId); if (!q || !gesto) return; const dx = e.clientX - q.x; q.x = e.clientX; q.y = e.clientY;
  if (gesto.m === 'lata') { if (e.pointerId === gesto.id && lata && lata.t === 'rola' && dx > 0) lata.alvo = Math.min(1, lata.alvo + dx / (innerWidth * .46)); return; }
  if (gesto.m === 'pinca') { if (dedos.size < 2) return; const [a, b] = [...dedos.values()]; zoom = limita(gesto.z * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(20, gesto.d), .7, 2.6); return; }
  if (e.pointerId !== gesto.id) return; if (gesto.m === 'talvez' && Math.hypot(q.x - gesto.x0, q.y - gesto.y0) > 9) { gesto.m = 'gira'; clearTimeout(gesto.longo); yawAlvo = null; }
  if (gesto.m === 'gira' && !(ocupado && activa() === null && ruinas[est.fase] && ruinas[est.fase].modo === 'alinha' && !est.rep[est.fase])) { yaw -= dx * .0075; yawV = -dx * .0075 * 60 * .55; gesto.tm = tempo; }
  if (gesto.m === 'pedaco') { gesto.x = q.x; gesto.y = q.y; }
  if (gesto.m === 'anel') { const p = gesto.p; p.ang += dx * .0115; p.m.rotation.y = p.ang; sujo = true; const d = Math.round(p.ang / .26); if (d !== gesto.d) { gesto.d = d; Som.tique(); Som.vibra(4); } if (Math.abs(volta(p.ang)) < .07) { gesto.m = 'nada'; p.ang = 0; firma(p, activa()); } }
});
const levaPedaco = (p, R) => { p.alvo.copy(noPlano(gesto.x, gesto.y, p.casa.clone().add(R.g.position))).add(gesto.pega).addScaledVector(new V3(0, 1, 0).applyQuaternion(cam.quaternion), gesto.sobe).sub(R.g.position); };
function larga() { const p = gesto.p, R = activa(); if (R && !p.feita) { levaPedaco(p, R); if (distEcra(p, R, p.alvo) < 1.0) { gesto = null; encaixaParte(p, R); return; } } gesto = null; }
function soltaAnel() { const p = gesto.p, R = activa(), a = p.ang, b = Math.round(a / (Math.PI / 2)) * Math.PI / 2; gesto = null; p.larg = {}; const meu = p.larg; anim(.22, k => { if (p.larg !== meu || p.feita) return; p.ang = mistura(a, b, k); p.m.rotation.y = p.ang; sujo = true; }, sai).then(() => { if (p.larg !== meu || p.feita) return; Som.tique(1); if (Math.abs(volta(b)) < .01 && R) { p.ang = 0; firma(p, R); } }); }
const distEcra = (p, R, q = p.m.position) => { const d = q.clone().sub(p.casa), c = dirCam(); return d.addScaledVector(c, -d.dot(c)).length(); };
function sobeDedo(e) {
  if (!dedos.has(e.pointerId)) return; dedos.delete(e.pointerId); if (!gesto) return; const g = gesto; if (g.m === 'lata') { if (e.pointerId !== g.id) return; gesto = null; if (lata && e.type === 'pointerup' && Math.abs(e.clientX - g.x0) < 12) { if (lata.t === 'rola') lata.alvo = Math.min(1, lata.alvo + .17); else lata.toca(e.clientX); } return; }
  if (g.m === 'pinca') { gesto = dedos.size ? { m: 'nada' } : null; return; } if (g.id !== undefined && e.pointerId !== g.id) return; clearTimeout(g.longo); if (g.m === 'pedaco') return larga(); if (g.m === 'anel') return soltaAnel(); if (g.m === 'gira' && tempo - (g.tm || 0) > .08) yawV = 0; gesto = null; if (g.m === 'talvez' && e.type === 'pointerup') toca(g.x0, g.y0);
}
cv.addEventListener('pointerup', sobeDedo); cv.addEventListener('pointercancel', sobeDedo); cv.addEventListener('wheel', e => { if (!lata) zoom = limita(zoom * Math.exp(-e.deltaY * .001), .7, 2.6); }, { passive: true });
function toca(x, y) {
  if (lata) return; const h = acerta(x, y), m = new V3(), pl = new THREE.Plane(new V3(0, 1, 0), -U.uMar.value); const agua = () => { ray.setFromCamera(noEcra(x, y), cam); if (ray.ray.intersectPlane(pl, m)) { po.estoira(m, ['#ffffff', '#c9efe6'], 9, 1.3, .045); Som.plim(nPlim++); } };
  if (!h || h.point.y < U.uMar.value - .03) return agua(); if (ocupado) return; const q = est.mao[est.sel], u = h.object.userData; if (!q || (activa() && est.fase === 0)) { if (u.b) { mola(u.b, -2.4); Som.plim(u.b.y * 2 + u.b.i); } return; }
  const a = alvoDe(h, q.t); if (a.nao) { if (a.b) mola(a.b, -2); if (a.molhado) { agua(); dica('molhado', 2); } else Som.nao(); return; } pousaPeca(a);
}

// ───────── arranque
function monta() { // constrói a ilha a partir do que está guardado
  if (ilhaM) { cena.remove(ilhaM); ilhaM.geometry.dispose(); } for (const R of ruinas) cena.remove(R.g); feixe = null; ilhaM = new THREE.Mesh(geoIlha(alt, pal()), matMundo); ilhaM.castShadow = ilhaM.receiveShadow = true; cena.add(ilhaM); montaRuinas();
  for (const [i, y, k, t, c, s] of est.blocos) if (PECAS[t]) blocos.set(ch(i, y, k), { i, y, k, t, c, s }); for (const b of blocos.values()) refaz(b); for (let i = 0; i < N * N; i++) { corV[i] = corD[i]; corT[i] = 0; } U.uMar.value = marDe(est.fase); ceuJa(1); if (est.fim) acendeFarol(); foca(); olha.copy(olhaA); meia = meiaA * 1.25; sujo = true; hud();
}
const _a = new THREE.Color(); function ceuJa(k) { const f = est.fim ? 4 : est.fase, c = pal().ceu[f]; U.uCeuA.value.lerp(_a.set(c[0]), k); U.uCeuB.value.lerp(_a.set(c[1]), k); U.uNoite.value = mistura(U.uNoite.value, [0, 0, .2, .55, .95][f], k); }
function novaIlha() {
  anims.length = 0; limpaLata(); reserv.clear(); gesto = null; ocupado = false; aVerificar = false; for (const b of [...blocos.values()]) tiraBloco(b); est.ilha++; est.fase = 0; est.rep = [0, 0, 0, 0]; est.blocos = []; est.mao = []; est.sel = 0; est.pend = null; est.fim = false; corD = new Array(N * N).fill(0); zoom = 1; yaw = .7; yawV = 0; yawAlvo = null; dica(''); monta(); grava(); Som.mare(); segue();
}
function segue() { if (est.pend) { ocupado = true; pausa(.8).then(abreLata); } else if (!est.rep[est.fase]) pausa(.7).then(surge); else { verifica(); if (est.mao.length && !est.visto.pousa) ensina('pousa', 0); } }
function comeca() { if (comecou) return; comecou = true; Som.acorda(); Som.botao(); $('inicio').classList.add('fora'); hud(); segue(); }
$('inicio').addEventListener('click', comeca); $('bCad').onclick = () => { Som.botao(); caderno(); }; $('bOp').onclick = () => { Som.botao(); opcoes(); };
addEventListener('pointerup', () => Som.acorda(), true); addEventListener('resize', tamanho); document.addEventListener('contextmenu', e => e.preventDefault());
for (const t of ['gesturestart', 'dblclick']) document.addEventListener(t, e => e.preventDefault());
window.coatiPausa = () => { if (!$('folha').hidden) fecha(); else if (comecou && !lata) opcoes(); }; addEventListener('keydown', e => { if (e.key === 'Escape') window.coatiPausa(); });

let ult = 0, media = 16, lentos = 0; const _v = new V3(), _z = new THREE.Quaternion();
function passo(agora) {
  requestAnimationFrame(passo); const bruto = agora - ult; ult = agora; const dt = limita(bruto / 1000, .001, .05); tempo += dt; U.uTempo.value = tempo; if (bruto < 200) media = mistura(media, bruto, .04); if (!fraco && tempo > 4 && media > 38 && ++lentos > 90) { fraco = true; luz.shadow.mapSize.set(1024, 1024); if (luz.shadow.map) { luz.shadow.map.dispose(); luz.shadow.map = null; } sujo = true; tamanho(); }
  for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i]; a.t += dt; if (a.t < 0) continue; const k = Math.min(1, a.t / a.d); a.f(a.e(k)); if (k >= 1) { const n = anims.indexOf(a); if (n >= 0) anims.splice(n, 1); a.ok(); } }
  const y0 = yaw; if (yawAlvo != null) { const d = volta(yawAlvo - yaw); yaw += d * Math.min(1, dt * 2.4); if (Math.abs(d) < .005) yawAlvo = null; } else if (!gesto || gesto.m !== 'gira') { yaw += yawV * dt; yawV *= Math.exp(-dt * 3.2); } if (!comecou) yaw += dt * .06; if (Math.abs(yaw - y0) > 1e-5) sujo = true;
  camara(dt); ceuJa(1 - Math.exp(-dt * .9)); mar.position.y = U.uMar.value; if (dicaT && tempo > dicaT) dica('');
  let mudou = false; for (let i = 0; i < N * N; i++) { const a = corD[i] && tempo >= corT[i] ? 1 : 0; if (corV[i] !== a) { corV[i] = Math.abs(a - corV[i]) < .01 ? a : mistura(corV[i], a, 1 - Math.exp(-dt * 6)); mudou = true; } } if (mudou || !passo.ja) { passo.ja = 1; for (let i = 0; i < N * N; i++) corB[i * 4] = corV[i] * 255; texC.needsUpdate = true; }
  for (const b of molas) { const m = b.mola; m.v += (-m.x * 420 - m.v * 15) * dt; m.x += m.v * dt; const s = 1 + limita(m.x, -.5, .5); b.g.scale.set(1 - m.x * .45, s, 1 - m.x * .45); if (Math.abs(m.x) < .002 && Math.abs(m.v) < .03) { b.g.scale.set(1, 1, 1); b.mola = null; molas.delete(b); } sujo = true; }
  for (const b of blocos.values()) if (b.g.userData.extra.length) mexe(b.g, tempo + b.s * 9); for (const R of ruinas) if (R.premio) R.premio.position.y = R.M.premio.pos[1] + Math.sin(tempo) * .06; if (feixe) feixe.rotation.y = tempo * .35;
  const R = activa(); if (R && R.modo === 'encaixa') { matFant.opacity = .15 + .07 * Math.sin(tempo * 2.6); for (const p of R.partes) { if (p.feita) continue; const meu = gesto && gesto.m === 'pedaco' && gesto.p === p; if (meu) { levaPedaco(p, R); gesto.pega.multiplyScalar(Math.exp(-dt * 7)); } p.m.position.lerp(_v.copy(p.alvo).setY(p.alvo.y + (meu ? 0 : Math.sin(tempo * 1.5 + p.n * 1.7) * .09)), 1 - Math.exp(-dt * (meu ? 22 : 5))); const d = distEcra(p, R); _z.identity(); p.m.quaternion.slerp(meu ? p.torto.clone().slerp(_z, limita(1.6 - d * .8, 0, 1)) : p.torto, 1 - Math.exp(-dt * 10)); if (meu && d < .42) { gesto = { m: 'nada', id: gesto.id }; encaixaParte(p, R); } } }
  if (R && R.modo === 'alinha' && !ocupado) { const d = volta(yaw - R.yaw), a = R.antes; R.antes = d; Som.perto(limita(1 - Math.abs(d) / .75, 0, 1)); if (Math.abs(d) < .075 || (a != null && a * d < 0 && Math.abs(d) < .5 && Math.abs(a) < .5)) { gesto = gesto ? { m: 'nada', id: gesto.id } : null; alinhou(R); } }
  if (lata) lata.passo(dt); po.passo(dt); poL.passo(dt); if (sujo) { rend.shadowMap.needsUpdate = true; sujo = false; }
  rend.clear(); rend.render(cena, cam); if (lata || poL.vivo) { rend.clearDepth(); rend.render(cenaL, camL); }
}
Som.op.musica = est.musica; Som.op.sons = est.sons; monta(); tamanho(); textos(); requestAnimationFrame(passo);
if (document.fonts) document.fonts.load('20px Titulo'); try { coati && coati.pronto && coati.pronto(); } catch (e) {}
if (Q.has('ensaio')) window.E = { est, blocos, ruinas, get yaw() { return yaw; }, set yaw(v) { yaw = v; }, get lata() { return lata; }, get ocupado() { return ocupado; }, cam, U, rend, activa, firma, alinhou, hud, verifica, toca, pos, parteCor, secas, alt, daMao, gera, abreLata, get media() { return media; }, V3, grava, ruinaEm, corD: () => corD, zoom: (z) => { zoom = z; }, get modo() { return gesto && gesto.m; } };
})();
