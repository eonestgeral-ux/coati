// Abre um jogo: descarrega o motor (partilhado) e o pacote do jogo, trata do som em laco, das pausas e da volta a entrada.
'use strict';
const $=(i)=>document.getElementById(i);
const N=24;for(let i=0;i<N;i++)$('lascas').append(document.createElement('i'));
let jogo=null,estado='abrir',saindo=false,aberto=0; // aberto: desde quando se ve o jogo (a folha de carregar saiu)

// ---- som: contextos (tambem os do motor) dormem com a pagina e acordam ao toque
const contextos=[];
for(const k of ['AudioContext','webkitAudioContext']){const O=window[k];if(!O)continue;
 window[k]=new Proxy(O,{construct(t,a){const c=Reflect.construct(t,a);contextos.push(c);return c;}});}
const acordaSom=()=>{if(document.hidden)return;for(const c of contextos)if(c.state!=='running'&&c.state!=='closed')c.resume().catch(()=>{});};
for(const e of ['pointerup','touchend','keydown'])addEventListener(e,acordaSom,{capture:true,passive:true});

const VIVOS=4;           // lacos descodificados ao mesmo tempo
const lacos={};let ctx=null,mestre=null,pasta='',duracoes={};
function motorSom(){if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'playback'});mestre=ctx.createGain();mestre.connect(ctx.destination);acordaSom();}return ctx;}
async function descodifica(b){
 // a 24 kHz ocupa metade da memoria; em musica de fundo nao se nota
 try{const o=new OfflineAudioContext(2,1,24000);return await o.decodeAudioData(b.slice(0));}
 catch(e){return await motorSom().decodeAudioData(b);}}
function som(nome,v){
 const D=duracoes[nome];if(!D)return;
 let l=lacos[nome];
 if(!l){if(v<0.002)return;l=lacos[nome]={v:0,uso:0,tenta:0};}
 l.v=v;
 if(v>=0.002)l.uso=performance.now();
 if(!l.buf&&!l.vem&&v>=0.002&&performance.now()>l.tenta){
  l.vem=fetch(pasta+D.f).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer();}).then(descodifica).then(b=>{l.buf=b;poupa(nome);toca(l,D.d);})
   .catch(()=>{l.tenta=performance.now()+8000;}).finally(()=>{l.vem=null;});
 }else if(l.buf&&!l.no&&v>=0.002)toca(l,D.d);
 if(l.g){l.g.gain.setTargetAtTime(v,ctx.currentTime,0.05);
  if(v<0.002&&performance.now()-l.uso>4000)cala(l);}
}
function toca(l,d){if(l.no||!l.buf)return;motorSom();
 l.g=ctx.createGain();l.g.gain.value=0;l.g.gain.setTargetAtTime(l.v,ctx.currentTime,0.08);l.g.connect(mestre);
 l.no=ctx.createBufferSource();l.no.buffer=l.buf;l.no.loop=true;l.no.loopStart=0.1;l.no.loopEnd=0.1+d; // a cauda do ficheiro repete o inicio: a emenda nao se ouve
 l.no.connect(l.g);l.no.start(0,0.1);}
function cala(l){if(l.no){try{l.no.stop();}catch(e){}l.no.disconnect();l.g.disconnect();l.no=l.g=null;}}
function poupa(novo){
 const c=Object.keys(lacos).filter(k=>lacos[k].buf&&k!==novo&&duracoes[k].d>20).sort((a,b)=>lacos[a].uso-lacos[b].uso);
 while(c.length>=VIVOS){const k=c.shift();if(lacos[k].v>=0.002)continue;cala(lacos[k]);lacos[k].buf=null;}}

// ---- o que o jogo pode pedir a pagina
let deuPronto;const prontoJogo=new Promise(o=>deuPronto=o); // o jogo avisa quando ja preparou os materiais todos
window.coati={
 som,pronto(){deuPronto();},
 lingua(l){if(l)mudaLingua(l);return LINGUA;},
 margens(){const s=getComputedStyle($('medida')),w=innerWidth||1;return (parseFloat(s.paddingLeft)||0)/w+','+(parseFloat(s.paddingRight)||0)/w;},
 // o sitio da aba de sair, para o jogo nao por la nada: altura, esquerda e direita, em partes do ecra. Num jogo em HTML o quadro ja comeca por baixo dela
 topo(){const r=$('sair').getBoundingClientRect(),w=innerWidth||1,h=innerHeight||1;return (r.top+34)/h+','+r.left/w+','+r.right/w;},
 sai(){pergunta();}};
// Sair pergunta sempre primeiro, venha o pedido da aba, do jogo ou do botao de voltar. Enquanto carrega nao ha nada a perder: sai logo.
// A aba fica so invisivel (visibility), para o jogo a continuar a medir se o ecra mudar de tamanho; e o jogo por tras deixa de receber o teclado (inert).
const parado=(v)=>{for(const x of [$('canvas'),$('quadro')])if(x)x.inert=v;};
const pergunta=()=>{if(saindo||!$('certeza').hidden)return;if(!aberto){larga();return;}adormece('volta');$('certeza').hidden=false;$('sair').style.visibility='hidden';parado(true);$('certoNao').focus({preventScroll:true});};
const fica=()=>{$('certeza').hidden=true;$('sair').style.visibility='';parado(false);const q=$('quadro');try{(q||$('canvas')).focus({preventScroll:true});}catch(e){}};
function larga(){if(saindo)return;saindo=true;$('certeza').hidden=true;$('sair').hidden=true;if(alto)try{screen.orientation.unlock();}catch(e){}$('carrega').style.opacity=1;$('carrega').hidden=false;$('nota').textContent='';$('lascas').style.visibility='hidden';
  if(mestre)mestre.gain.setTargetAtTime(0,ctx.currentTime,0.12);
  setTimeout(()=>{ // da tempo de gravar
   // a entrada e o jogo ocupam sempre o mesmo lugar no historico: assim o botao de sair da entrada consegue fechar a app
   if(guarda){history.back();setTimeout(()=>location.replace('./'),120);}else location.replace('./');},estado==='abrir'?0:550);}
$('sair').onmousedown=(e)=>e.preventDefault(); // o teclado continua no jogo
// uma tecla largada com a pergunta aberta ja nao chegava ao jogo, que ficava a andar sozinho depois do "Nao"
addEventListener('keyup',(e)=>{if(e.isTrusted&&!$('certeza').hidden)$('canvas').dispatchEvent(new KeyboardEvent('keyup',{key:e.key,code:e.code,location:e.location}));},true);
// com um dedo preso nos comandos do jogo, o browser nao da clique ao segundo dedo: os tres botoes contam tambem o fim do toque
const botao=(b,faz)=>{b.onclick=faz;b.addEventListener('touchend',(e)=>{const t=e.changedTouches[0],r=b.getBoundingClientRect();e.preventDefault();if(t.clientX>=r.left&&t.clientX<=r.right&&t.clientY>=r.top&&t.clientY<=r.bottom)faz(e);});};
botao($('sair'),(e)=>{if(aberto&&e.timeStamp<aberto+700)larga();else pergunta();}); // um toque dado a carregar chega atrasado (o motor prende a pagina) ou apanha a folha ainda a desaparecer: nao ha nada a perder, sai logo
botao($('certoNao'),fica);botao($('certoSim'),larga);
addEventListener('keydown',(e)=>{if(e.key==='Escape'&&!$('certeza').hidden){e.preventDefault();fica();}});
const adormece=(porque)=>{try{window.coatiEsconde&&window.coatiEsconde(porque);}catch(e){}};
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(estado==='joga')adormece();for(const c of contextos)if(c.state==='running')c.suspend().catch(()=>{});}
 else{acordaSom();acesa();}});
addEventListener('pagehide',()=>{if(estado==='joga'&&!saindo)adormece();});
addEventListener('pageshow',(e)=>{if(e.persisted)location.reload();});
// cada jogo diz como se segura o telemovel: deitado (quase todos) ou ao alto ("alto" no catalogo). Com ele mal virado aparece o aviso de rodar.
// "fixa": app instalada no Android, que nasce deitada pelo manifesto; ai rodar o telemovel nao muda nada, por isso o aviso nunca aparece (seria um beco sem saida)
let alto=false,fixa=false,virado=false;
const mqAlto=matchMedia('(orientation:portrait) and (pointer:coarse)'),mqDeit=matchMedia('(orientation:landscape) and (pointer:coarse)');
const torto=()=>alto?mqDeit.matches&&!fixa:mqAlto.matches;
mqAlto.addEventListener('change',()=>{if(torto()&&estado==='joga')adormece();});
// um pedido de cada vez: um segundo pedido cancelava o primeiro (dois toques seguidos enquanto o ecra roda)
let pede=null;
const vira=()=>pede||(pede=(async()=>{try{await screen.orientation.lock(alto?'portrait':'landscape');virado=true;}catch(e){virado=false;}return virado;})().finally(()=>{pede=null;}));
// sair do ecra inteiro solta a tranca: a app instalada volta a pedi-la, o separador pede-a no toque seguinte
document.addEventListener('fullscreenchange',()=>{if(alto&&!document.fullscreenElement){virado=false;if(fixa)vira();}});
function segura(j){alto=!!j.alto;fixa=alto&&APP&&!IOS;const c=document.documentElement.classList;c.add(alto?'alto':'deita');
 if(alto){document.querySelector('#roda h2').textContent=T('rodaAlto');if(fixa){c.add('fixa');vira();}}}

// o botao de voltar do Android poe em pausa e pergunta se e para sair; outra vez fecha a pergunta
let guarda=false;
const recua=(arma)=>{if($('certeza').hidden)pergunta();else fica();if(!saindo&&arma)arma();};
// o browser so avisa a janela que tem o foco: num jogo web o foco esta dentro do quadro, por isso ha um vigia em cada janela; so se rearma o que fechou
const olha=(W)=>{try{const v=new W.CloseWatcher();v.onclose=()=>{if(!saindo)recua(()=>olha(W));};}catch(e){}};
function vigia(){
 if(window.CloseWatcher&&matchMedia('(pointer:coarse)').matches){olha(window);try{const q=$('quadro');if(q&&q.contentWindow.CloseWatcher)olha(q.contentWindow);}catch(e){}return;}
 history.pushState({jogo:1},'');guarda=true;}
addEventListener('popstate',()=>{if(saindo||!guarda)return;guarda=false;recua(vigia);});

// ecra inteiro no Android quando se joga dentro do browser, e ecra sempre aceso
let tranca=null;
async function acesa(){try{if(estado==='joga'&&navigator.wakeLock&&!document.hidden)tranca=await navigator.wakeLock.request('screen');}catch(e){}}
// A app instalada ja nasce deitada e em ecra inteiro (manifesto). Um jogo ao alto pede ao telemovel para virar; se o browser recusar sem ecra inteiro, pede-o primeiro.
const ecraInteiro=async()=>{if(!jogo||IOS||!matchMedia('(pointer:coarse)').matches)return;
 if(APP&&(!alto||virado||await vira()))return;
 if(document.fullscreenElement||!document.documentElement.requestFullscreen)return;
 try{await document.documentElement.requestFullscreen({navigationUI:'hide'});await vira();}catch(e){}};
addEventListener('pointerup',ecraInteiro,{passive:true});
for(const e of ['gesturestart','dblclick','contextmenu'])addEventListener(e,(x)=>x.preventDefault(),{passive:false});

// ---- avisos e barra
function aviso(t,p,botao,faz){estado='aviso';$('avT').textContent=t;$('avP').textContent=p;$('avOutra').textContent=botao;$('avSai').textContent=T('volta');
 $('avOutra').onclick=faz;$('avSai').onclick=()=>location.replace('./');$('aviso').hidden=false;}
const recarrega=()=>location.reload();
function barra(f){const n=Math.round(f*N);[...$('lascas').children].forEach((e,i)=>e.classList.toggle('acesa',i<n));$('lascas').setAttribute('aria-valuenow',Math.round(f*100));}
window.alert=(t)=>console.warn(t); // o motor avisa em ingles numa janela do browser, que prende a pagina por cima da folha
$('canvas').addEventListener('webglcontextlost',(e)=>{e.preventDefault();if(!saindo)aviso(T('perdeuT'),T('perdeu'),T('continua'),recarrega);});

// ---- descarregar
class Rede extends Error{}
// saiu uma versao nova a meio: os ficheiros antigos ja nao estao no sitio, por isso recomeca-se com a nova, uma vez
let mudou=false;const SW=navigator.serviceWorker;if(SW&&SW.controller)SW.addEventListener('controllerchange',()=>{mudou=true;});
async function haNova(){try{
 if(!SW||sessionStorage.coatiNova)return false;
 if(!mudou){const r=await SW.getRegistration();if(!r)return false;await r.update();if(!mudou&&!r.installing&&!r.waiting)return false;for(let i=0;i<60&&!mudou;i++)await new Promise(o=>setTimeout(o,200));}
 if(mudou)sessionStorage.coatiNova='1';return mudou;}catch(e){return false;}}
async function traz(url,conta){
 for(let i=0;;i++){let feito=0;
  try{const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);
   const l=r.body.getReader(),p=[];for(;;){const {done,value}=await l.read();if(done)break;p.push(value);feito+=value.length;conta(value.length);}
   return new Blob(p);
  }catch(e){conta(-feito);if(i>=2)throw new Rede(e.message);await new Promise(s=>setTimeout(s,900*(i+1)));}}}
const abre=(b)=>b.stream().pipeThrough(new DecompressionStream('gzip'));
const guiao=(s)=>new Promise((ok,mal)=>{const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=()=>mal(new Rede(s));document.head.append(e);});

// ---- jogo feito em HTML ("web" no catalogo): corre num quadro, sem motor. A pagina continua a tratar de carregar, sair, rodar e manter o ecra aceso.
// O jogo fala com a pagina por parent.coati (sai, pronto); a pagina pede-lhe pausa por coatiPausa(), so no botao de voltar do Android.
async function abreWeb(){
 const w=jogo.web;let feito=0,cab=false;try{cab=(await Promise.all(w.fich.map(x=>caches.match(x.f)))).every(Boolean);}catch(e){}
 $('nota').textContent=cab?T('acorda'):T('primeira',MB(jogo.tam));
 const conta=(n)=>{feito+=n;barra(Math.min(1,feito/jogo.tam));};
 await Promise.all(w.fich.map(x=>traz(x.f,conta))); // fica tudo guardado antes de abrir: depois joga-se sem internet
 $('nota').textContent=T('acorda');$('carrega').classList.add('acorda');
 // dentro do quadro e o jogo que decide o que os dedos fazem (as folhas dele rolam); as margens do telemovel ficam da cor do jogo
 for(const e of [document.documentElement,document.body])e.style.touchAction='auto';document.body.style.background=jogo.fundo;
 const q=document.createElement('iframe');q.id='quadro';q.title=jogo.nome;q.allow='autoplay; fullscreen; clipboard-write';
 await new Promise((ok)=>{q.onload=ok;q.src=w.f;$('canvas').hidden=true;$('canvas').after(q);});
 // um quadro nao da erro quando a pagina falha: ve-se pela resposta. Se veio uma pagina de erro, trata-se como falha de rede
 {let bom=false;try{const n=q.contentWindow.performance.getEntriesByType('navigation')[0];bom=!!q.contentDocument&&!(n&&n.responseStatus>=400);}catch(e){}
  if(!bom){q.remove();$('canvas').hidden=false;throw new Rede(w.f);}}
 window.coatiEsconde=(porque)=>{if(porque==='volta')try{const p=q.contentWindow.coatiPausa;p&&p();}catch(e){}};
 window.coatiToque=ecraInteiro; // um toque dentro do quadro tambem serve para pedir o ecra inteiro
 prontoJogo.then(()=>{try{q.focus();}catch(e){}});}

(async()=>{
 try{
  const cat=await catalogo().catch(e=>{throw new Rede(e.message);});
  const q=new URLSearchParams(location.search);
  jogo=cat.jogos.find(j=>j.id===q.get('j')&&(j.pck||j.web));if(!jogo){location.replace('./');return;}
  segura(jogo);
  const r=document.documentElement.style;r.setProperty('--cor',jogo.cor);r.setProperty('--claro',jogo.claro||jogo.cor);r.setProperty('--fundo',jogo.fundo);r.setProperty('--capa',`url(${jogo.capa})`);r.setProperty('--foco',jogo.foco.map(x=>x*100+'%').join(' '));
  document.title=jogo.nome;$('nome').textContent=jogo.nome;$('lema').textContent=doJogo(jogo.lema);
  if(!jogo.web&&(typeof DecompressionStream==='undefined'||typeof WebAssembly==='undefined'||!document.createElement('canvas').getContext('webgl2'))){aviso(T('falhaT'),T('velho'),T('volta'),()=>location.replace('./'));$('avSai').hidden=true;return;}
  if('serviceWorker' in navigator&&!navigator.serviceWorker.controller)await Promise.race([new Promise(o=>navigator.serviceWorker.addEventListener('controllerchange',o,{once:true})),new Promise(o=>setTimeout(o,3000))]); // assim fica logo guardado
  if(jogo.web)await abreWeb();else{
  pasta=`jogos/${jogo.id}/sons/`;duracoes=jogo.lacos||{};
  const m=cat.motor,total=m.tam+jogo.pck.tam;let feito=0;
  let cab=false;try{cab=!!(await caches.match(jogo.pck.f))&&!!(await caches.match(m.f+'.bin'));}catch(e){}
  $('nota').textContent=cab?T('acorda'):T('primeira',MB(m.tam+(jogo.tam||jogo.pck.tam)));
  const conta=(n)=>{feito+=n;barra(Math.min(1,feito/total));};
  const [,wasm,pck]=await Promise.all([guiao(m.f+'.js'),traz(m.f+'.bin',conta),traz(jogo.pck.f,conta)]);
  $('nota').textContent=T('acorda');$('carrega').classList.add('acorda');
  // o motor pede "<f>.wasm": da-se o que ja ca esta, a abrir enquanto compila
  const busca=window.fetch;window.fetch=function(u,o){return String(u&&u.url||u).endsWith(m.f+'.wasm')?Promise.resolve(new Response(abre(wasm),{headers:{'content-type':'application/wasm'}})):busca.call(window,u,o);};
  const args=['--main-pack','jogo.pck'];
  if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&q.get('a'))args.push('--',...q.get('a').split(' '));
  const erros=[];
  const motor=new Engine({canvas:$('canvas'),executable:m.f,args,canvasResizePolicy:2,focusCanvas:true,experimentalVK:false,gdextensionLibs:[],fileSizes:{},emscriptenPoolSize:8,godotPoolSize:4,
   onPrintError:(...e)=>{erros.push(e.join(' '));console.error(...e);},onExit:larga});
  window.coatiErros=erros;
  const morre=new Promise((_,mal)=>addEventListener('unhandledrejection',(e)=>{if(estado==='abrir')mal(e.reason||new Error('motor'));}));
  const vive=(async()=>{await motor.init(m.f);
   await motor.preloadFile(await new Response(abre(pck)).arrayBuffer(),'jogo.pck');
   await motor.start({args});})();
  await Promise.race([vive,morre]);
  window.fetch=busca;}
  estado='joga';acesa();try{delete sessionStorage.coatiNova;}catch(e){}
  vigia();
  await Promise.race([prontoJogo,new Promise(o=>setTimeout(o,jogo.avisa?60000:1200))]);
  aberto=performance.now();$('carrega').classList.remove('acorda');$('carrega').style.opacity=0;setTimeout(()=>{if(!saindo)$('carrega').hidden=true;},750);if(torto())adormece();
  setTimeout(async()=>{for(const l of Object.values(duracoes)){if(saindo)return;try{if(!(await caches.match(pasta+l.f)))await (await fetch(pasta+l.f)).blob();}catch(e){}}},12000); // o resto da musica vem devagar, para se jogar sem internet
  navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{});
  try{localStorage['coati-ultimo']=jogo.id;}catch(e){}
 }catch(e){if(e instanceof Rede&&await haNova()){recarrega();return;}console.error(e);aviso(T('falhaT'),T(e instanceof Rede?'falhaRede':'falha'),T('outra'),recarrega);}
})();
