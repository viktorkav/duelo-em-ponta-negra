const $=q=>document.querySelector(q),g=$('canvas').getContext('2d',{alpha:true,willReadFrequently:false}),im={},film=$('video')
g.scale(g.canvas.width/1280,g.canvas.height/720)
const file=k=>window.bundle?.[k]||k
let ativo=false,cinema=false,ac,sons={},time=0,acc=0,ultimo=''
const banco=['ar','agua','metal','queda','leve','medio','forte','guarda','contra','rede','estrela','areia','especial','nocaute','passos','mar']
let ambiente,master,carregando
function som(n,r=1,volume=1){
 if(!ativo||!sons[n])return
 const a=ac.createBufferSource(),v=ac.createGain()
 a.buffer=sons[n];a.playbackRate.value=r;v.gain.value=.51*volume
 a.connect(v).connect(master);a.loop=n==='mar';a.start()
 return a
}
function ambienteDoJogo(){
 if(ativo&&tela==='luta')ambiente??=game.som('mar',1,.22)
 else if(ambiente){ambiente.stop();ambiente=null}
}
// Chamar após cada passo do motor, inclusive quando dois passos caem no mesmo quadro de vídeo.
function sonorizar(luta,anterior){
 const {tick,fx,registro}=luta
 const tocar=(nome,volume=1,tom=1)=>luta.som(nome,tom*(.96+((tick*37+nome.length*7)%17)*.005),volume)
 for(let i=registro.length-1;i>=0&&registro[i].t===tick;i--){
  const r=registro[i]
  if(r.tipo==='captura')tocar('rede',.8,.88)
  if(r.tipo!=='ataque')continue
  if(['tarrafa','devolucao','especial'].includes(r.acao))tocar('rede',.91)
  if(['chuva','astro'].includes(r.acao))tocar('estrela',1.06)
 }
 for(const f of fx){
  if(f.n!==tick||f.acao==='agarrao')continue
  const ordem=f.ordem??4
  if(f.tipo==='areia')tocar(f.forca<.4?'passos':'areia',Math.min(1,f.forca+.35))
  if(f.tipo==='guarda'&&f.acao){
   tocar('guarda',.77)
   if(f.acao==='cometa')tocar('estrela',.4+.09*ordem,1.24-.1*ordem)
  }
  if(f.tipo==='contra')tocar('contra',.54)
  if(f.tipo==='quique')tocar('forte',.66,.79)
  if(f.tipo==='queda'){
   const arremesso=quedaDoAgarrao(luta,f)
   tocar('forte',arremesso?.93:.66,arremesso?.68:.79)
   if(arremesso&&!luta.d.vida)tocar('nocaute',.74)
  }
  if(f.tipo!=='impacto')continue
  const peso=pesoGolpe(f),dono=autorGolpe(f.acao)
  const serie=golpes[f.acao]?.batidas
  if(serie&&ordem>0&&ordem<4){
   tocar(ordem===1?'leve':'medio',.42+.08*ordem,1.28-.1*ordem)
   if(dono==='d')tocar('estrela',.57,.86+ordem*.09)
  }else{
   tocar(peso==='super'?'forte':peso,peso==='super'?.86:.63)
   if(dono==='d')tocar('estrela',.63,.73)
   else if(peso!=='leve'&&f.acao!=='tarrafa'&&!(f.acao==='especial'&&f.forca<1))tocar('agua',.88,1.23)
  }
 }
 if(luta.d.estado==='agarrado'&&anterior.melchior!=='agarrado')tocar('rede',.65,1.46)
 if(luta.clarao&&!anterior.clarao)tocar('especial',.81)
 if(luta.fase==='ko'&&anterior.fase!=='ko'&&!fx.some(f=>f.fatal&&f.acao==='agarrao'))tocar('nocaute',.74)
}
function passoComSom(luta,avancar){
 const anterior={fase:luta.fase,clarao:luta.clarao,melchior:luta.d.estado}
 // O motor também dispara metal diretamente ao descontar a vida.
 const emitir=luta.som
 if(luta.j.estado==='agarrao'&&luta.j.preso===luta.d){
  luta.som=(nome,...args)=>{
   if(nome==='metal'&&luta.fx.some(f=>f.n===luta.tick&&f.acao==='agarrao'))return
   emitir.call(luta,nome,...args)
  }
 }
 try{if(avancar)avancar();else luta.avancar()}
 finally{luta.som=emitir}
 sonorizar(luta,anterior)
}
const game=new Luta(som)
async function audio(){
 ativo=!ativo;film.muted=!ativo;$('#sound').setAttribute('aria-pressed',ativo);$('#sound span').textContent=ativo?'Som ligado':'Som desligado'
 if(ativo&&!ac){
  ac=new AudioContext()
  master=ac.createGain();master.connect(ac.destination)
  carregando=Promise.all(banco.map(async n=>sons[n]=await ac.decodeAudioData(await(await fetch(file(n+'.wav'))).arrayBuffer())))
 }
 if(master)master.gain.value=ativo?1:0
 if(ativo)await Promise.all([ac.resume(),carregando])
 ambienteDoJogo()
}
const botoes=[...document.querySelectorAll('[data-k]')],opcoes=[...document.querySelectorAll('nav button')]
const menuIds={menu:['go','help','back'],pausa:['resume','help','reset','home'],fim:['go','home']}
let tela='carga',origem='menu',selecionado,op=[]
function foco(b,efeito=true){
 if(!b||b===selecionado)return
 selecionado?.classList.remove('foco')
 selecionado=b;b.classList.add('foco')
 if(efeito)som('ar',2.6)
}
function limpar(){
 game.teclas.clear();botoes.forEach(b=>b.classList.remove('ativo'));time=0
}
function exibir(t,alvo){
 tela=t;cinema=t==='filme';ultimo=game.fase
 limpar();ambienteDoJogo()
 $('main').dataset.tela=t
 $('#carga').hidden=true
 film.hidden=$('#skip').hidden=!cinema
 $('#painel').hidden=cinema||t==='luta'
 $('#atalhos').hidden=t==='luta'
 $('#pause').hidden=t!=='luta'||game.fase!=='luta'
 $('#controle').hidden=$('#pause').hidden||!matchMedia('(any-pointer:coarse)').matches
 $('#marca').hidden=t!=='menu';$('#intervalo').hidden=t!=='pausa'
 $('#resumo').hidden=t!=='fim';$('#guia').hidden=t!=='guia'
 $('#brasa').hidden=t!=='menu'
 $('nav').hidden=!menuIds[t];$('#dicas').hidden=t==='guia'
 $('#go').textContent=t==='fim'?'Revanche':'Lutar'
 for(let b of opcoes)b.hidden=!menuIds[t]?.includes(b.id)
 op=t==='guia'?[$('#leave')]:opcoes.filter(b=>!b.hidden)
 if(document.activeElement!==document.body)document.activeElement.blur()
 foco(alvo||op[0],false)
 if(t==='fim'){
  const {j,vencedor:v}=game
  $('#painel').dataset.resultado=v||'empate'
  $('#resumo h2').textContent=v==='j'?'Vitória':v?'Derrota':'Empate'
  $('#resumo strong').textContent=v==='j'?'Pescador vence':v?'Melchior vence':'Tempo esgotado'
  $('#placar').innerHTML='<div><b>'+j.acertos+'</b>'+(j.acertos===1?'Acerto':'Acertos')+'</div><div><b>'+j.bloqueios+'</b>'+(j.bloqueios===1?'Defesa':'Defesas')+'</div><div><b>'+Math.ceil(game.tempo/60)+' s</b>Duração</div>'
 }
}
function intro(){
 film.currentTime=0;film.muted=!ativo;exibir('filme')
 film.play().catch(()=>{if(cinema)menu()})
}
function menu(){film.pause();game.iniciar();game.fase='menu';exibir('menu')}
function start(){film.pause();game.iniciar(true);acc=0;exibir('luta');som('agua',1.35)}
function pausar(){if(tela==='luta'&&game.fase==='luta')exibir('pausa')}
function continuar(){exibir('luta')}
function voltar(){exibir(origem,$('#help'))}
$('#skip').onclick=film.onended=film.onerror=$('#home').onclick=menu
$('#back').onclick=intro;$('#sound').onclick=audio;$('#go').onclick=$('#reset').onclick=start
$('#help').onclick=()=>{origem=tela;exibir('guia')}
$('#leave').onclick=voltar;$('#pause').onclick=pausar;$('#resume').onclick=continuar
for(const b of opcoes){
 b.onpointerenter=e=>{if(e.pointerType==='mouse')foco(b)}
 b.onfocus=()=>foco(b)
}
function send(k,b){game.comando(k,b);botoes.find(e=>e.dataset.k===k)?.classList.toggle('ativo',b)}
for(let b of botoes){
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);send(b.dataset.k,true)}
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>send(b.dataset.k,false)
}
const code={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'down',KeyD:'especial',Space:'guard',KeyA:'light',KeyS:'heavy'}
onkeydown=e=>{
 const k=e.code
 if(tela==='carga'||e.ctrlKey||e.metaKey||e.altKey||!(code[k]||['ArrowDown','Enter','KeyM','KeyR','Escape'].includes(k)))return
 e.preventDefault()
 if(e.repeat)return
 if(k==='KeyM'){audio();return}
 if(cinema){menu();return}
 if(k==='Escape'){
   if(tela==='guia')voltar()
   else if(tela==='pausa')continuar()
   else if(tela==='fim')menu()
   else pausar()
   return
 }
 if(k==='KeyR'&&['luta','pausa','fim'].includes(tela)){start();return}
 if(tela==='luta'){if(code[k]&&game.fase==='luta')send(code[k],true);return}
 if(k==='Enter'||k==='Space'){
  if(document.activeElement===$('#sound'))audio()
  else selecionado?.click()
 }else if(k.startsWith('Arrow')&&op.length){
   document.activeElement.blur()
   foco(op[(op.indexOf(selecionado)+op.length+(['ArrowUp','ArrowLeft'].includes(k)?-1:1))%op.length])
 }
}
onkeyup=e=>{if(code[e.code])send(code[e.code],false)}
onblur=limpar
document.onvisibilitychange=()=>{time=0;if(document.hidden)pausar()}
const especialBotao=$('[data-k=especial]')
function loop(t){
 if(!window.captura&&tela==='luta'&&!document.hidden){
  if(time)acc+=Math.max(0,Math.min(90,t-time));time=t
  while(acc>=1000/60&&game.fase!=='fim'){
   passoComSom(game);acc-=1000/60
  }
  especialBotao.classList.toggle('pronto',game.j.energia>=100)
  if(ultimo!==game.fase)exibir(game.fase==='fim'?'fim':'luta')
  pintar(g,im,game)
 }
 requestAnimationFrame(loop)
}
async function init(){
 await Promise.all([['Impacto','Bangers-Regular'],['Tinta','Knewave-Regular'],['Barra','BarlowCondensed-Bold']].map(async ([nome,f])=>{
  const face=new FontFace(nome,'url("'+file(f+'.ttf')+'")')
  document.fonts.add(await face.load())
 }))
 await Promise.all(['j0','j1','d0','d1','j2','d2','natal','confronto'].map(async id=>{
  let pic=new Image();pic.src=file(id+(id==='natal'?'.jpg':'.png'));await pic.decode();im[id]=pic
 }))
 if(window.captura){window.renderArena=await iniciarArena(file);window.arenaPronta=true;return}
 const poster=window.bundle?URL.createObjectURL(await (await fetch(im.confronto.src)).blob()):im.confronto.src
 $('#sound').addEventListener('click',()=>$('#sound').blur())
 $('main').style.setProperty('--arte','url("'+poster+'")')
 for(let n=0;n<24;n++){
  const a=document.createElement('i')
  a.style.cssText='left:'+((n*37)%99)+'%;top:'+(25+(n*47)%85)+'%;animation-delay:-'+(n*.717)+'s;animation-duration:'+(3+n%5)+'s'
  $('#brasa').append(a)
 }
 film.src=file('abertura.mp4');intro();requestAnimationFrame(loop);window.ready=true
 try{window.renderArena=await iniciarArena(file);if(!window.captura)$('#palco').appendChild(window.renderArena.fundo)}catch(e){console.error('Renderização 3D',e)}
 window.arenaPronta=true
}
init().catch(e=>{console.error(e);$('main').textContent='Não foi possível abrir o jogo.'})



