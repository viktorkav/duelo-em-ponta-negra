// Um duelo de exibição em dois rounds. O motor resolve todos os contatos,
// reações e o KO. Só o controle, a posição inicial e as barras são de treino.
import {Luta} from './sim.mjs'
export function confronto(round,som=()=>{}){
 const game=new Luta(som,()=>.5,false)
 game.iniciar(round===1)
 game.revisao=true
 const {j,d}=game
 // O treino preserva a última batida de cada especial e exibe as duas quebras.
 if(round===1)j.vida=j.resto=117
 else {d.vida=d.resto=120;j.x=906;d.x=1580}
 const dist=()=>d.x-j.x
 const tap=k=>{game.comando(k);game.comando(k,false)}
 const livre=()=>{for(const k of ['left','right','down','guard'])game.comando(k,false)}
 const pronto=()=>!j.dur&&!d.dur&&!j.y&&!d.y&&!game.pausa&&!game.clarao
 function* esperar(n){while(n-->0)yield}
 function* fim(){
  yield
  while(!pronto())yield
  livre();yield* esperar(5)
 }
 // Deslocamentos com as curvas de aceleração e frenagem normais.
 let rei=0
 function* marcar(x,centro=1260){
  for(let i=0;i<110;i++){
   const erro=dist()-x
   if(Math.abs(erro)<12)break
   const frente=erro>0
   const avanca=frente?j.x<(round===1?490:centro):d.x>(round===1?1100:1580)
   if(avanca)game.comando(frente?'right':'left')
   else rei=frente?1:-1
   yield
  }
  livre();rei=0;yield* esperar(9)
 }
 const atacar=k=>game.atacar(d,k,j)
 function* roteiro(){
  while(game.entrada)yield
  yield* esperar(16)
  if(round===1){
   game.comando('left');yield* esperar(15);livre();yield* esperar(7);tap('jump');yield* fim()
   atacar('chuva');yield* fim()
   game.comando('right');yield* esperar(3);livre();tap('right');yield* fim()
   yield* marcar(400)
   game.comando('guard');atacar('estoca');yield* fim()
   yield* marcar(295)
   game.mudar(d,'defesa',19);tap('light');yield* fim()
   yield* marcar(291)
   tap('light');while(j.estado!=='direto'||j.t<13)yield
   tap('light');yield* fim()
   yield* marcar(307)
   atacar('gancho');yield* esperar(11);tap('light');yield* fim()
   yield* marcar(335)
   game.comando('down');yield* esperar(11)
   game.comando('guard');atacar('varrida');yield* fim()
   yield* marcar(335)
   atacar('varrida');yield* fim()
   yield* marcar(304)
   tap('jump');yield* esperar(5);atacar('ascensao');yield* fim()
   yield* marcar(310)
   tap('jump');yield* esperar(12);tap('light');yield* fim()
   yield* marcar(320)
   j.guarda=12;game.comando('guard');atacar('gancho');yield* fim()
   yield* marcar(394)
   atacar('estoca');yield* fim()
   yield* marcar(490)
   atacar('cometa');yield* fim()
   yield* marcar(390)
   atacar('astro');yield* fim()
  }else{
   yield* marcar(530)
   atacar('chuva');yield* esperar(17);tap('heavy');yield* fim()
   yield* marcar(261)
   game.mudar(d,'defesa',18);d.abaixado=true
   game.comando('down');tap('light');yield* fim()
   yield* marcar(295)
   d.guarda=14;game.mudar(d,'defesa',23);tap('light');yield* fim()
   yield* marcar(282)
   game.comando('down');tap('light');livre()
   while(j.estado!=='baixo'||j.t<10)yield
   tap('heavy');yield* fim()
   // Sair do canto antes do arremesso. O rei acompanha o recuo e
   // os dois golpes aéreos têm espaço para terminar a queda.
   game.comando('left');rei=1;yield* esperar(62);livre();rei=0
   yield* marcar(231,740)
   game.comando('right');tap('light');livre();yield* fim()
   yield* marcar(432,740)
   tap('heavy');while(j.estado!=='tarrafa'||j.t<24)yield
   tap('heavy');yield* fim()
   yield* marcar(505)
   tap('especial');yield* fim()
  }
  throw Error('Sem nocaute no round '+round+' · '+JSON.stringify(game.registro))
 }
 const a=roteiro()
 function jogar(){
  if(game.fase==='luta'&&!game.pausa&&!game.clarao&&!(game.lento&&game.lento%2===0))a.next()
  if(game.fase==='luta'&&!game.pausa&&!game.clarao&&!d.dur)d.v+=(rei*d.dir*4.4-d.v)*.22
  game.avancar()
 }
 return {game,jogar}
}
