// Comum a entrada e a pagina de jogo: lingua, catalogo e service worker.
'use strict';
// uma so escolha para a Coati e para todos os jogos; enquanto ninguem escolhe, vale a lingua do telemovel
let LINGUA='';try{LINGUA=localStorage['coati-lingua'];}catch(e){}
if(LINGUA!=='pt'&&LINGUA!=='en')LINGUA=(navigator.language||'en').toLowerCase().startsWith('pt')?'pt':'en';
const mudaLingua=(l)=>{if(l!=='pt'&&l!=='en')return;LINGUA=l;try{localStorage['coati-lingua']=l;}catch(e){}document.documentElement.lang=l==='pt'?'pt-PT':'en';poeFrases();};
document.documentElement.lang=LINGUA==='pt'?'pt-PT':'en';
const FRASES={
 roda:['Turn your phone sideways','Deita o telemóvel'],rodaAlto:['Hold your phone upright','Põe o telemóvel ao alto'],
 roda2:['If the screen does not turn, switch off the rotation lock.','Se o ecrã não rodar, desliga o bloqueio de rotação.'],
 primeira:['First time: {0} MB. After this it opens by itself, even offline.','Primeira vez: {0} MB. Depois abre logo, mesmo sem internet.'],
 acorda:['Waking up…','A acordar…'],
 falhaT:['It did not open','Não abriu'],
 falhaRede:['The connection dropped halfway. What was already here is kept.','A ligação caiu a meio. O que já chegou fica guardado.'],
 falha:['Something went wrong while opening the game.','Alguma coisa correu mal ao abrir o jogo.'],
 velho:['This phone needs a newer system to run the games (iOS 16.4 or an up-to-date Chrome).','Este telemóvel precisa de um sistema mais recente para os jogos (iOS 16.4 ou um Chrome atualizado).'],
 perdeuT:['The game fell asleep','O jogo adormeceu'],
 perdeu:['Your phone took the memory back. Your progress is saved.','O telemóvel precisou da memória. O teu progresso está guardado.'],
 outra:['Try again','Tentar de novo'],continua:['Continue','Continuar'],volta:['Back to Coati','Voltar à Coati'],
 joga:['Play','Jogar'],pagina:['Open its page','Abrir a página'],
 so_android:['Android only, for now','Só Android, por agora'],
 pronto:['Ready offline','Pronto sem internet'],tamanho:['{0} MB, first time only','{0} MB, só na primeira vez'],
 mais:['More games on the way','Vêm aí mais jogos'],mais2:['Every new game appears here by itself.','Cada jogo novo aparece aqui sozinho.'],
 instala:['Keep on phone','Pôr no telemóvel'],
 iosT:['Keep Coati on your iPhone','Põe a Coati no iPhone'],
 ios1:['Tap Share, at the bottom of Safari','Toca em Partilhar, em baixo no Safari'],
 ios2:['Choose “Add to Home Screen”','Escolhe «Adicionar ao ecrã principal»'],
 ios3:['Tap Add. The coati stays among your apps.','Toca em Adicionar. O quati fica junto das tuas apps.'],
 iosOutro:['Open this link in Safari first.','Abre primeiro este link no Safari.'],
 andT:['Keep Coati on your phone','Põe a Coati no telemóvel'],
 and1:['Open the browser menu (⋮)','Abre o menu do browser (⋮)'],
 and2:['Choose “Add to Home screen”','Escolhe «Adicionar ao ecrã principal»'],
 and3:['Confirm. The coati stays among your apps.','Confirma. O quati fica junto das tuas apps.'],
 fecha:['Close','Fechar'],semrede:['No connection. Open Coati once with internet.','Sem ligação. Abre a Coati uma vez com internet.'],
 lugar:['Games','Jogos'],
 lingua:['Language: English. Change to Portuguese','Língua: português. Mudar para inglês'],
 sair:['Exit','Sair'],sairJ:['Exit to games','Sair para os jogos'],sairT:['Exit to games?','Sair para os jogos?'],sairP:['Are you sure?','Tens a certeza?'],sairSim:['Yes, exit','Sim, sair'],sairNao:['No, stay here','Não, ficar aqui'],adeusT:['See you soon','Até já'],
 adeusIos:['Swipe up from the bottom of the screen to close Coati.','Desliza de baixo para cima no ecrã para fechar a Coati.'],
 adeusApp:['You can close Coati now.','Já podes fechar a Coati.'],
 adeusSitio:['You can close this tab now.','Já podes fechar este separador.'],
 volta2:['Open again','Abrir outra vez'],
 procura:['Search','Procurar'],procuraJ:['Search for a game','Procurar um jogo'],instala2:['Install','Instalar'],
 filaContinua:['Keep playing','Continuar a jogar'],filaSug:['Suggested for you','Sugestões para ti'],filaPorque:['Because you played {0}','Porque jogaste {0}'],
 filaNovo:['New','Novidades'],novo:['New','Novo'],todos:['All','Todos'],
 nada:['No game called “{0}” yet. Try one of these:','Ainda não há nenhum jogo com «{0}». Experimenta um destes:'],um:['1 game','1 jogo'],varios:['{0} games','{0} jogos'],
 c_acao:['Action','Ação'],c_aventura:['Adventure','Aventura'],c_estrategia:['Strategy','Estratégia'],c_plataformas:['Platforms','Plataformas'],
 c_puzzles:['Puzzles','Puzzles'],c_corridas:['Racing','Corridas'],c_desporto:['Sports','Desporto'],c_cartas:['Cards','Cartas'],c_calma:['Relaxing','Para relaxar'],c_familia:['Family','Em família']};
const T=(k,...a)=>{const f=FRASES[k];let s=f?f[LINGUA==='pt'?1:0]:k;a.forEach((v,i)=>s=s.replace('{'+i+'}',()=>v));return s;};
const doJogo=(v)=>typeof v==='string'?v:(v&&(v[LINGUA]||v.en))||'';
const MB=(b)=>Math.max(1,Math.round(b/1048576));
const poeFrases=()=>document.querySelectorAll('[data-t]').forEach(e=>e.textContent=T(e.dataset.t));poeFrases();
const APP=matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches||navigator.standalone===true;
const IOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
// Uma folha aberta por cima: o botao de voltar do Android e o Escape fecham-na, em vez de fecharem a app
function porCima(fecha){let v=null;const t=(e)=>{if(e.key==='Escape'){e.preventDefault();fecha();}};
 if(window.CloseWatcher){v=new CloseWatcher();v.onclose=()=>{v=null;fecha();};}else addEventListener('keydown',t);
 return ()=>{if(v){v.onclose=null;v.destroy();v=null;}removeEventListener('keydown',t);};}
const catalogo=()=>fetch('catalogo.json').then(r=>{if(!r.ok)throw new Error('catalogo '+r.status);return r.json();});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
