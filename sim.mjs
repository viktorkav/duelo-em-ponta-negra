import vm from 'node:vm'
import fs from 'node:fs'
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas'
const js=['quadros','motor','combate','palco','hud'].map(n=>fs.readFileSync('jogo/'+n+'.js','utf8')).join('\n')
export const {Luta,pintar,palco,golpes,curva}=vm.runInNewContext(js+'\n;({Luta,pintar,palco,golpes,curva})')
export async function arte(w=1280){
 for (const [nome,f] of [['Impacto','Bangers-Regular'],['Tinta','Knewave-Regular'],['Barra','BarlowCondensed-Bold']])GlobalFonts.registerFromPath('jogo/'+f+'.ttf',nome)
 const c=createCanvas(w,w*9/16),g=c.getContext('2d'),im={}
 g.scale(w/1280,w/1280)
 for(let k of ['confronto','natal','j0','j1','d0','d1','j2','d2'])im[k]=await loadImage('jogo/'+k+(k==='natal'?'.jpg':'.png'))
 return {c,g,im}
}
export function partida(seed,som){
 let rnd=()=>((seed=seed*16807%2147483647)/2147483647)
 const game=new Luta(som,rnd)
 game.iniciar()
 const tecnico=seed%3!==0&&rnd()<.85
 let prev='',next=1,jumps=0
 const tap=k=>{game.comando(k);game.comando(k,false)}
 const andar=k=>{if(prev!==k){if(prev)game.comando(prev,false);if(k)game.comando(k);prev=k}}
 function jogar(){
  const {j,d,tempo}=game,dist=Math.abs(d.x-j.x),frente=j.dir===1?'right':'left',atras=j.dir===1?'left':'right'
  const livre=()=>{andar('');game.comando('guard',false);game.comando('down',false)}
  if(game.fase==='luta'&&!game.pausa&&!game.clarao&&!(game.lento%2===0&&game.lento)){
   if(j.t===13&&j.estado==='direto'&&j.toque&&(!tecnico||rnd()<.44))tap('light')
   if(j.t===13&&j.estado==='ganchoAlto'&&j.toque)tap('heavy')
   if(j.t===24&&j.estado==='tarrafa'&&j.acertou)tap('heavy')
   if(j.t===10&&j.estado==='baixo'&&j.toque)tap('heavy')
   if(d.estado==='chuva'&&d.t>=14&&d.t<=22&&!j.dur&&!j.y){
    livre();tap('heavy');next=tempo+36
   }
   if(tempo>=next&&!j.dur&&tempo>=32&&d.estado!=='chuva'){
    next=tempo+8+Math.floor(rnd()*13)
    const r=rnd(),pre=golpes[d.estado],perigo=pre&&d.t<pre.inicio&&dist<pre.alc+pre.passo+41
    const caido=d.estado==='caido'||d.estado==='levantar'||d.estado==='quique'||d.y>0||d.estado==='dano'&&d.vy>0
    game.comando('guard',false);game.comando('down',false)
    if(j.y>0){if(dist<354&&j.vy<5)tap('light')}
    else if(d.estado==='cometa'&&d.especiais>1&&perigo){andar(atras);next=tempo+pre.inicio-d.t+1}
    else if(perigo&&r<(d.estado==='cometa'?.79:tecnico?.32:.45)){
     andar('');if(pre.nivel==='baixo')game.comando('down')
     game.comando('guard');next=tempo+Math.max(8,pre.fim-d.t+4)
    }else if(caido){andar(dist<333?atras:frente)}
    else if(j.energia===100&&dist<679&&(dist>300||tempo>1150)&&(d.vida<=37||tempo>1290)){
     livre();tap('especial')
    }else if(dist<248&&(d.estado==='defesa'||tecnico)&&r<.69){
     livre();andar(frente);tap('light')
    }else if(tecnico&&dist<314&&r<.61){
     livre();game.comando('down');tap('light');game.comando('down',false)
    }else if(tecnico&&dist<423&&r<.81){
     andar(frente)
    }else if(dist<245&&d.estado==='defesa'&&r<.72){
     andar(frente);tap('light')
    }else if(dist>410&&r<.22){andar(frente);tap('jump');jumps++}
    else if(r<.28&&tempo<980){andar(atras)}
    else if(dist<=328&&r<.79){
     livre()
     if(r<.42){game.comando('down');tap(r<.35?'light':'heavy');game.comando('down',false)}
     else tap('light')
    }else if(dist>340&&dist<610&&r<.46){livre();tap('heavy')}
    else if(dist<414&&r>.83){andar('');game.comando('guard')}
    else andar(frente)
   }
  }
  game.avancar()
 }
 return {game,jogar,saltos:()=>jumps}
}
if(process.argv[2]==='selecionar'){
 const rank=[]
 for(let seed=+(process.argv[3]||1);seed<=+(process.argv[4]||13200);seed++){
  const {game:g,jogar,saltos}=partida(seed)
  while(g.fase!=='fim'&&g.tick<1921)jogar()
  if(g.vencedor!=='j'||g.tick>1920||g.tick<1200)continue
  const r=g.registro,hits=r.filter(e=>e.tipo==='acerto'),distintos=new Set(hits.map(r=>r.acao))
  const j=hits.filter(e=>e.quem==='j')
  const intervalo=Math.max(...j.map((h,i)=>h.t-(j[i-1]?.t||0)))
  if(!distintos.has('devolucao')||!j.some(h=>h.combo>=4)||!hits.some(h=>h.contra)||!hits.some(h=>h.super)||!r.some(h=>h.tipo==='defesa'))continue
  if(!j.some((e,i)=>e.acao==='rasteira'&&j[i-1]?.acao==='baixo'&&e.combo>1))continue
  if(!distintos.has('agarrao')&&!r.some(e=>e.tipo==='quique'))continue
  const nota=30*distintos.has('agarrao')+25*r.some(e=>e.tipo==='quique')+15*distintos.has('cometa')+distintos.size*5+Math.min(3,g.j.bloqueios)*3+Math.min(6,g.d.acertos)*2+Math.min(2,g.d.bloqueios)*2+Math.min(1,saltos())*3-Math.abs(g.tick-1430)/65-g.j.vida/3-intervalo/4+20*(hits.at(-1).acao==='especial')
  rank.push([seed,nota,g.tick,g.j.vida,intervalo,Array.from(distintos)])
 }
 console.log(JSON.stringify(rank.sort((a,b)=>b[1]-a[1]).slice(0,8)))
}
