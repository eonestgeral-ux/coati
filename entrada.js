// Entrada da Coati: tudo vem do catalogo. Um jogo novo entra sozinho na capa, nas filas, nas categorias e na procura.
'use strict';
const $=(i)=>document.getElementById(i);
let cat=null,actual=null;
const guardaL=(k,v)=>{try{localStorage[k]=v;}catch(e){}},leL=(k)=>{try{return localStorage[k]||'';}catch(e){return '';}};
// so neste telemovel: que jogos se abriram, quantas vezes e quando
const jogados=()=>{try{const v=JSON.parse(leL('coati-jogados')||'{}');return v&&typeof v==='object'?v:{};}catch(e){return {};}};
const cats=(j)=>j.categorias||[],da=(j)=>!(IOS&&j.so==='android');
const novoJ=(j)=>!!j.data&&Date.now()-Date.parse(j.data)<30*864e5&&!jogados()[j.id];

async function informa(j){
 let t='';
 if(j.pck){let ca=false;try{ca=!!(await caches.match(j.pck.f))&&!!(await caches.match(cat.motor.f+'.bin'));}catch(e){}
  let mot=false;try{mot=!!(await caches.match(cat.motor.f+'.bin'));}catch(e){}
  t=ca?T('pronto'):T('tamanho',MB(j.tam+(mot?0:cat.motor.tam)));
 }else if(j.web){let ca=false;try{ca=(await Promise.all(j.web.fich.map(x=>caches.match(x.f)))).every(Boolean);}catch(e){}
  t=ca?T('pronto'):T('tamanho',MB(j.tam));
 }else if(j.so==='android')t=T('so_android');
 if(actual===j)$('info').textContent=[novoJ(j)?T('novo'):'',t].filter(Boolean).join(' · ');}
function capa(j){ // so ficam no ecra a capa de agora e a que esta a sair
 [...$('capas').children].forEach(e=>e.classList.remove('a'));
 let c=[...$('capas').children].find(e=>e.dataset.j===j.id);
 if(!c){c=document.createElement('div');c.dataset.j=j.id;c.style.backgroundImage=`url(${j.capa})`;c.style.backgroundPosition=j.foco.map(x=>x*100+'%').join(' ');}
 $('capas').append(c);while($('capas').children.length>2)$('capas').firstChild.remove();
 c.getBoundingClientRect();c.classList.add('a');}
function escolhe(j){
 if(actual===j)return;actual=j;
 const r=document.documentElement.style;r.setProperty('--cor',j.cor);r.setProperty('--claro',j.claro||j.cor);r.setProperty('--fundo',j.fundo);
 document.querySelector('meta[name=theme-color]').content=j.fundo;capa(j);
 document.querySelectorAll('#filas .cartao').forEach(e=>e.setAttribute('aria-pressed',e.dataset.j===j.id));
 const h=$('nome');h.textContent='';if(j.logo){const i=new Image();i.src=j.logo;i.alt=j.nome;h.append(i);}else{const s=document.createElement('span');s.textContent=j.nome;h.append(s);}
 $('lema').textContent=doJogo(j.lema);$('desc').textContent=doJogo(j.descricao);
 $('joga').hidden=false;$('joga').textContent=T(j.pck||j.web?'joga':'pagina');$('info').textContent='';informa(j);
 guardaL('coati-ultimo',j.id);}
const suave=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth';
function mostra(j){escolhe(j);$('tudo').scrollTo({top:0,behavior:suave()});}
function abre(j){if(!j)return;
 const v=jogados();v[j.id]={n:((v[j.id]||{}).n||0)+1,q:Date.now()};guardaL('coati-jogados',JSON.stringify(v));
 if(j.pck||j.web)location.replace('jogar.html?j='+encodeURIComponent(j.id));
 else if(/^https:\/\//.test(j.pagina))location.href=j.pagina;}
$('joga').onclick=()=>abre(actual);

// ---- filas
const seta='<svg class="t" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4l8 8-8 8"/></svg>';
function cartao(j,faz){
 const b=document.createElement('button');b.className='cartao';b.dataset.j=j.id;b.style.setProperty('--jc',j.cor);
 const i=new Image();i.loading='lazy';i.alt='';i.src=j.mini||j.capa;i.style.objectPosition=j.foco.map(x=>x*100+'%').join(' ');
 const s=document.createElement('span');s.textContent=j.nome;b.append(i,s);
 if(novoJ(j)){const n=document.createElement('i');n.textContent=T('novo');b.append(n);}
 b.onclick=()=>faz(j);return b;}
function fila(titulo,jogos,c){
 if(!jogos.length)return;const s=document.createElement('section'),h=document.createElement('h2'),d=document.createElement('div');s.className='fila';d.className='corre';
 if(c){const b=document.createElement('button');b.textContent=titulo;b.insertAdjacentHTML('beforeend',seta);b.onclick=()=>procura(c);h.append(b);}
 else{const b=document.createElement('button');b.textContent=titulo;b.tabIndex=-1;b.style.cursor='default';b.disabled=true;h.append(b);}
 for(const j of jogos)d.append(cartao(j,(x)=>actual===x&&$('tudo').scrollTop<40?abre(x):mostra(x)));
 s.append(h,d);$('filas').append(s);}
// O que sugerir: primeiro o que ainda nao se jogou e se parece com o que se joga mais
function sugestoes(){
 const v=jogados(),gosto={};for(const j of cat.jogos)if(v[j.id])for(const c of cats(j))gosto[c]=(gosto[c]||0)+Math.min(5,v[j.id].n);
 const nota=(j)=>cats(j).reduce((s,c)=>s+(gosto[c]||0),0)/Math.max(1,Math.sqrt(cats(j).length))+(novoJ(j)?0.5:0);
 return cat.jogos.filter(j=>!v[j.id]&&da(j)).map(j=>[nota(j),Date.parse(j.data)||0,j]).sort((a,b)=>b[0]-a[0]||b[1]-a[1]).map(x=>x[2]).slice(0,12);}
const categorias=()=>{const n={};for(const j of cat.jogos)for(const c of cats(j))n[c]=(n[c]||0)+1;return Object.keys(n).sort((a,b)=>n[b]-n[a]);};
const nomeCat=(c)=>FRASES['c_'+c]?T('c_'+c):c;
function filas(){
 $('filas').textContent='';const v=jogados();
 const ja=cat.jogos.filter(j=>v[j.id]).sort((a,b)=>v[b.id].q-v[a.id].q),sug=sugestoes();
 fila(T('filaContinua'),ja.slice(0,12));
 const parecidos=ja.length?sug.filter(j=>cats(j).some(c=>cats(ja[0]).includes(c))):[];
 if(parecidos.length)fila(T('filaPorque',ja[0].nome),parecidos);
 const soltos=sug.filter(j=>!parecidos.includes(j));if(soltos.length&&(!parecidos.length||soltos.length>2))fila(T('filaSug'),soltos);
 if(cat.jogos.length>5)fila(T('filaNovo'),cat.jogos.filter(j=>j.data&&Date.now()-Date.parse(j.data)<60*864e5).sort((a,b)=>Date.parse(b.data)-Date.parse(a.data)).slice(0,12));
 for(const c of categorias())fila(nomeCat(c),cat.jogos.filter(j=>cats(j).includes(c)),c);
 const m=document.createElement('div');m.id='mais';m.innerHTML='<b></b><span></span>';m.children[0].textContent=T('mais');m.children[1].textContent=T('mais2');$('filas').append(m);
 document.querySelectorAll('#filas .cartao').forEach(e=>e.setAttribute('aria-pressed',!!actual&&e.dataset.j===actual.id));}
$('tudo').addEventListener('scroll',()=>document.documentElement.style.setProperty('--r',Math.min(1,$('tudo').scrollTop/80).toFixed(2)),{passive:true});
// um jogo que saiu desde a ultima visita vem logo na capa, uma vez
function estreia(){let v=null;try{v=JSON.parse(leL('coati-vistos'));}catch(e){}
 guardaL('coati-vistos',JSON.stringify(cat.jogos.map(j=>j.id)));
 return Array.isArray(v)?cat.jogos.filter(j=>!v.includes(j.id)&&da(j)).sort((a,b)=>(Date.parse(b.data)||0)-(Date.parse(a.data)||0))[0]:null;}
catalogo().then(c=>{cat=c;escolhe(estreia()||cat.jogos.find(j=>j.id===leL('coati-ultimo'))||cat.jogos[0]);filas();}).catch(()=>{$('desc').textContent=T('semrede');});
addEventListener('pageshow',(e)=>{if(e.persisted&&actual){informa(actual);filas();}});

// ---- procurar: por nome, categoria, descricao e palavras do jogo; sem acentos e com um erro de escrita perdoado
const limpa=(s)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const palavras=(s)=>limpa(s).split(/[^a-z0-9]+/).filter(Boolean);
const indices=new Map();
function indice(j){let i=indices.get(j);if(!i){const t=(o)=>!o?'':typeof o==='string'?o:Object.values(o).join(' ');
 i=[[palavras(j.nome),6],[cats(j).flatMap(c=>palavras((FRASES['c_'+c]||[c]).join(' '))),4],[palavras(t(j.lema)+' '+(j.procura||'')),2],[palavras(t(j.descricao)),1]];indices.set(j,i);}return i;}
function quase(a,b){ // a e b diferem no maximo numa letra (trocada, a mais, a menos ou fora de ordem)
 if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;
 let x=a.length,y=b.length;while(x>i&&y>i&&a[x-1]===b[y-1]){x--;y--;}
 return Math.max(x-i,y-i)<=1||(x-i===2&&y-i===2&&a[i]===b[i+1]&&a[i+1]===b[i]);}
function acha(q,c){
 const ts=palavras(q);return cat.jogos.filter(j=>!c||cats(j).includes(c)).map((j,k)=>{let n=0;
  for(const t of ts){let m=0;for(const [ps,peso] of indice(j))for(const p of ps){
    if(p.startsWith(t))m=Math.max(m,peso*(p===t?1.5:1));else if(t.length>3&&(quase(t,p)||(p.length>t.length&&quase(t,p.slice(0,t.length)))))m=Math.max(m,peso*0.5);}
   if(!m)return null;n+=m;}
  return [n,k,j];}).filter(Boolean).sort((a,b)=>b[0]-a[0]||a[1]-b[1]).map(x=>x[2]);}
let catP='',soltaP=null,achados=[];
function pinta(){
 const q=$('texto').value.trim();achados=palavras(q).length||catP?acha(q,catP):[];const vazio=q&&!achados.length;
 let l=achados;if(!l.length){l=sugestoes();if(!l.length)l=cat.jogos.filter(da);}
 $('conta').textContent=vazio?T('nada',q):achados.length?(achados.length===1?T('um'):T('varios',achados.length)):T('filaSug');
 $('achados').textContent='';for(const j of l)$('achados').append(cartao(j,(x)=>{fechaP();mostra(x);}));
 [...$('fichas').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===catP));}
function procura(c=''){
 if(!cat)return;catP=c;$('texto').value='';$('fichas').textContent='';
 for(const k of ['',...categorias()]){const b=document.createElement('button');b.className='talho';b.dataset.c=k;b.textContent=k?nomeCat(k):T('todos');
  b.onclick=()=>{catP=k;pinta();$('corpo').scrollTop=0;};$('fichas').append(b);}
 $('procura').hidden=false;$('tudo').inert=true;pinta();$('corpo').scrollTop=0;
 const f=$('fichas').querySelector('[aria-pressed=true]');if(f)$('fichas').scrollLeft=Math.max(0,f.offsetLeft-60);
 soltaP=porCima(fechaP);
 if(!c&&(matchMedia('(pointer:fine)').matches||innerHeight>innerWidth))$('texto').focus();} // deitado, o teclado tapava as sugestoes
function fechaP(){if($('procura').hidden)return;$('procura').hidden=true;$('tudo').inert=false;$('texto').blur();if(soltaP){soltaP();soltaP=null;}$('abreProcura').focus({preventScroll:true});}
$('texto').placeholder=T('procuraJ');$('texto').setAttribute('aria-label',T('procuraJ'));$('procura').setAttribute('aria-label',T('procura'));
$('abreProcura').setAttribute('aria-label',T('procura'));$('fechaProcura').setAttribute('aria-label',T('fecha'));$('sair').setAttribute('aria-label',T('sair'));
$('texto').oninput=()=>{pinta();$('corpo').scrollTop=0;};
$('texto').onkeydown=(e)=>{if(e.key==='Enter'){$('texto').blur();if(achados.length===1){const j=achados[0];fechaP();mostra(j);}}};
$('abreProcura').onclick=()=>procura();$('fechaProcura').onclick=fechaP;

// ---- portugues ou ingles, para a Coati e para os jogos
$('lingua').setAttribute('aria-label',T('lingua'));
$('lingua').onclick=()=>{mudaLingua(LINGUA==='pt'?'en':'pt');location.reload();};

// ---- sair: fecha a app quando o sistema deixa; quando nao deixa (iPhone, separador do browser), despede-se e diz como fechar
$('sair').onclick=()=>{
 if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 window.close();
 setTimeout(()=>{$('adeusP').textContent=T(!APP?'adeusSitio':IOS?'adeusIos':'adeusApp');$('adeus').hidden=false;$('tudo').inert=true;},180);};
const reabre=()=>{if($('adeus').hidden)return;$('adeus').hidden=true;$('tudo').inert=false;};
$('volta').onclick=reabre;
{let foi=false;document.addEventListener('visibilitychange',()=>{if(document.hidden)foi=true;else if(foi){foi=false;reabre();}});}

// ---- por no telemovel
const traco=(d)=>`<svg viewBox="0 0 34 34" fill="none" stroke="#f0a24a" stroke-width="2.4" aria-hidden="true"><path d="${d}"/></svg>`;
const D={partilha:'M11 13H7v16h20V13h-4M17 21V4M11 10l6-6 6 6',mais:'M5 5h24v24H5zM17 11v12M11 17h12',ok:'M6 18l8 8L28 8',menu:'M17 6v3M17 15.500v3M17 25v3'};
function folha(t,passos){$('fT').textContent=t;$('fL').innerHTML='';
 for(const [d,x] of passos){const li=document.createElement('li');li.innerHTML=traco(D[d]);const s=document.createElement('span');s.textContent=T(x);li.append(s);$('fL').append(li);}
 $('fecha').textContent=T('fecha');$('folha').hidden=false;$('tudo').inert=true;$('fecha').focus();soltaF=porCima(larga);}
let soltaF=null;const larga=()=>{$('folha').hidden=true;$('tudo').inert=false;if(soltaF){soltaF();soltaF=null;}};
$('fecha').onclick=larga;$('folha').onclick=(e)=>{if(e.target===$('folha'))larga();};
let pede=null;const bt=$('instala');
const movel=matchMedia('(pointer:coarse)').matches;
if(!APP&&(IOS||movel))bt.hidden=false;
addEventListener('beforeinstallprompt',(e)=>{if(IOS)return;e.preventDefault();pede=e;bt.hidden=APP;});
addEventListener('appinstalled',()=>{bt.hidden=true;larga();});
bt.onclick=async()=>{
 if(pede){const p=pede;pede=null;p.prompt();try{await p.userChoice;}catch(e){}return;}
 if(IOS)folha(T('iosT'),[...(/crios|fxios|edgios|fban|instagram/i.test(navigator.userAgent)?[['menu','iosOutro']]:[]),['partilha','ios1'],['mais','ios2'],['ok','ios3']]);
 else folha(T('andT'),[['menu','and1'],['mais','and2'],['ok','and3']]);};

// versao nova ou jogo novo: ve-se ao abrir, ao voltar a app e de 5 em 5 minutos; a entrada troca-se sozinha, sem interromper uma procura
if('serviceWorker' in navigator){const sw=navigator.serviceWorker;let tinha=!!sw.controller,ja=false;
 const ocupada=()=>['procura','folha'].some(i=>!$(i).hidden);
 const troca=()=>{if(ja)return;if(ocupada()){setTimeout(troca,700);return;}ja=true;location.reload();};
 sw.addEventListener('controllerchange',()=>{if(!tinha){tinha=true;return;}troca();});
 const ve=()=>{if(!document.hidden)sw.getRegistration().then(r=>r&&r.update()).catch(()=>{});};
 ve();document.addEventListener('visibilitychange',ve);addEventListener('online',ve);setInterval(ve,300000);}
