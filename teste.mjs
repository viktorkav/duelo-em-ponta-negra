import fs from 'node:fs'
import {Luta,partida,golpes} from './sim.mjs'
import assert from 'node:assert/strict'
let g,j,d
function novo(dist=292,ia=false){g=new Luta(()=>{},()=>.66,ia);g.iniciar();j=g.j;d=g.d;d.x=j.x+dist}
function tap(k){g.comando(k);g.comando(k,false)}
function roda(n){for(let i=0;i<n;i++)g.avancar()}
novo(801);tap('light');roda(36);assert.equal(d.vida,100)
novo(290);tap('light');roda(31);assert.equal(d.vida,91)
novo(555);tap('heavy');roda(40);assert(d.vida<100);assert(d.x-j.x<346)
novo(794);tap('heavy');roda(45);assert.equal(d.vida,100)
novo(300);g.comando('guard');g.atacar(d,'gancho',j);roda(31);assert.equal(j.vida,100);assert.equal(j.bloqueios,1)
novo(312);g.comando('left');g.atacar(d,'gancho',j);roda(31);assert.equal(j.vida,100);assert.equal(j.bloqueios,0)
novo(280);g.comando('right');tap('jump');roda(42);assert(j.x>d.x);assert(j.dir===-1&&d.dir===1);assert.equal(j.y,0)
novo(223);g.comando('guard');for(let i=0;i<5;i++){d.x=j.x+247;g.atacar(d,'astro',j);roda(80)}assert(j.vida<100)
novo(460,true);roda(3100);assert.equal(g.vencedor,'d')
novo(510);roda(3720);assert.equal(g.vencedor,'')
novo(680);g.atacar(d,'chuva',j);roda(65);assert.equal(j.vida,84)
novo(680);g.atacar(d,'chuva',j);roda(14);tap('heavy');roda(125);assert.equal(j.vida,100);assert.equal(d.vida,74)
let q=partida(6438);while(q.game.fase!=='fim')q.jogar()
assert.equal(q.game.vencedor,'j');assert(q.game.registro.some(e=>e.combo>=4))
console.log('13 cenários originais OK')
function ate(cond,n=140){
 while(!cond()&&n-->0)g.avancar()
 assert(cond(),`Estado inesperado no quadro ${g.tick} — ${j.estado} ${j.t}, ${d.estado} ${d.t}`)
}
const {poses}=JSON.parse(fs.readFileSync('jogo/movimentos.json'))
for(const [k,a] of Object.entries(golpes)){
 assert(['j','d'].includes(a.dono)&&['leve','medio','forte','super'].includes(a.peso),k)
 const v=poses[k]
 assert(v.length>=4&&v.length<=7&&v.every(row=>row.length===16&&row.every(Number.isFinite)),k)
 assert(v.slice(1,-1).every(([t],i)=>t>v[i][0]&&t<a.total),k)
 assert(v.some(([t])=>t>=a.inicio&&t<=a.fim),k)
}
novo();g.iniciar(true);assert(g.entrada>0&&g.entrada<=100)
assert.equal(g.j.estado,'entrada');assert.equal(g.d.estado,'entrada')
roda(g.entrada);assert.equal(g.tempo,0);assert.equal(g.d.estado,'base')
for(const k of ['light','heavy','jump','guard','down','left','right','especial']){
 g.iniciar(true);roda(9);tap(k);assert.equal(g.entrada,0);assert.equal(g.tempo,0)
}
novo();g.comando('down');roda(3);assert.equal(j.estado,'agachado')
for(const baixo of [true,false]){
 for(const [tecla,k] of [['light','baixo'],['heavy','rasteira']]){
  novo(247);g.mudar(d,'defesa',50);d.abaixado=baixo
  g.comando('down');tap(tecla);roda(golpes[k].inicio+1)
  assert.equal(j.estado,k);assert.equal(d.vida===100,baixo)
  if(!baixo)assert.equal(d.reacao,'baixo')
 }
 novo(258);g.mudar(d,'defesa',50);d.abaixado=baixo
 tap('jump');roda(7);tap('heavy');roda(8);assert.equal(j.estado,'aereo');assert.equal(d.vida===100,!baixo)
 for(const k of ['varrida','astro']){
  novo();g.comando('guard');if(baixo)g.comando('down')
  g.atacar(d,k,j);roda(golpes[k].inicio+1);assert.equal(j.vida===100,baixo===(k==='varrida'))
  if(j.vida===100)assert(j.emp<0&&j.estado==='bloqueio')
 }
}
novo();j.guarda=4;g.comando('guard');g.atacar(d,'astro',j);roda(33)
assert.equal(j.estado,'quebra');assert.equal(j.vy,0);assert.equal(g.registro.at(-1).tipo,'quebra')
for(const lado of ['left','right']){
 novo(224);g.mudar(d,'defesa',37);g.comando(lado);tap('light');roda(7)
 assert.equal(d.estado,'agarrado');assert.equal(d.vida,100)
 j.energia=100;tap('especial');roda(22)
 assert.equal(j.estado,'agarrao');assert(d.vida<100&&d.vy>0&&d.emp>0)
}
novo(262);g.comando('right');tap('light');roda(1);assert.equal(j.estado,'direto')
novo(234);tap('light');roda(1);assert.equal(j.estado,'direto')
novo(240);tap('light');roda(1);const carga=j.energia;assert(carga>0)
roda(8);assert(j.energia>carga&&d.energia>0);assert.equal(d.reacao,'alto')
const leve=g.pausa,vida=d.vida,stun=d.dur
roda(leve);assert.equal(j.t,9);assert.equal(d.t,1)
novo(240);g.atacar(j,'ganchoAlto',d);roda(10);const medio=g.pausa
novo(240);g.atacar(j,'salto',d);roda(15);assert(g.pausa>medio&&medio>leve)
assert(d.reacao==='forte'&&d.vy>0)
ate(()=>d.estado==='caido');assert(g.fx.some(e=>e.tipo==='queda'))
ate(()=>d.estado==='levantar');ate(()=>d.estado==='base')
novo(240);j.x=1435;d.x=1675;g.atacar(j,'salto',d)
ate(()=>d.estado==='quique');assert(d.emp<0&&g.fx.some(e=>e.tipo==='quique'))
ate(()=>d.estado==='caido')
novo(240);tap('jump');g.atacar(d,'ascensao',j);roda(11);assert.equal(j.reacao,'ar')
novo(240);tap('light');g.atacar(d,'astro',j);roda(9)
assert(g.registro.at(-1).contra&&g.lento>0&&g.fx.some(e=>e.tipo==='contra'))
assert(d.vida<vida&&d.dur>stun&&g.pausa>leve)
roda(g.pausa);let tempo=g.tempo;roda(10);assert.equal(g.tempo,tempo+5)
novo(240);tap('light')
for(const [t,k] of [[13,'light'],[13,'heavy'],[24,'heavy']]){
 ate(()=>j.t===t&&!g.pausa);tap(k);roda(1)
}
ate(()=>j.acertos===4);assert.equal(j.combo,4)
assert.equal(g.registro.filter(e=>e.tipo==='acerto').map(e=>e.acao).join(','),'direto,ganchoAlto,tarrafa,salto')
novo(240);g.comando('down');tap('light');roda(9);tap('heavy')
ate(()=>j.acertos===2);assert.equal(j.estado,'rasteira')
novo();j.energia=99;tap('especial');roda(3);assert(!g.clarao&&j.energia===99)
novo(765);j.energia=100;tap('light');roda(9);tap('especial');roda(10)
assert.equal(j.estado,'direto');assert.equal(j.energia,100)
novo();j.energia=95;tap('light');roda(9);assert.equal(j.energia,100)
tap('especial');roda(g.pausa+1);assert.equal(j.estado,'especial');assert.equal(j.energia,0)
for(const k of ['cometa','especial']){
 novo(592)
 const [p,o]=k==='cometa'?[d,j]:[j,d]
 p.energia=100;g.atacar(p,k,o)
 assert.equal(g.clarao.quem,p.id);assert.equal(p.energia,0);assert(g.fx.some(e=>e.tipo==='super'))
 roda(38);assert.equal(g.clarao.t,38);assert.equal(g.tempo,0);assert.equal(p.t,0)
 roda(1);assert.equal(g.clarao,null);ate(()=>p.acertos===4)
 const hits=g.registro.filter(e=>e.super)
 assert.equal(hits.length,4);assert.equal(o.vida,100-golpes[k].dano)
 assert.equal(p.combo,4);assert(o.vy>0&&o.emp*p.dir>0)
 if(k==='especial')assert(hits[0].dist-hits.at(-1).dist>200)
}
function cpu(dist){novo(dist,true);g.rand=()=>.2;g.decisao=0}
cpu(270);j.y=95;roda(1);assert.equal(d.estado,'ascensao')
cpu(378);g.atacar(j,'direto',d);j.t=15;roda(1);assert.equal(d.estado,'estoca')
cpu(493);d.energia=100;roda(1);assert.equal(d.estado,'cometa')
cpu(680);roda(1);assert.equal(d.estado,'chuva')
const demo=partida(JSON.parse(fs.readFileSync('demo.json')).semente)
while(demo.game.fase!=='fim'&&demo.game.tick<1800)demo.jogar()
const luta=demo.game
assert(luta.tick>=1080&&luta.fase==='fim'&&luta.vencedor==='j'&&luta.j.estado==='vitoria'&&!luta.d.vida)
assert(luta.registro.some(e=>e.contra)&&luta.registro.some(e=>e.super)&&luta.registro.some(e=>e.combo>=4))
for(const tipo of ['captura','defesa'])assert(luta.registro.some(e=>e.tipo===tipo))
assert(luta.registro.some(e=>e.tipo==='acerto'&&e.acao==='devolucao'))
console.log(`Regras, poses e demo de ${luta.tick} quadros OK`)
for(let n=1;n<=150;n++){
 const {game:g,jogar}=partida(n)
 for(let i=0;i<4300&&g.fase!=='fim';i++){
  jogar()
  for(let p of [g.j,g.d]){
   assert(Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.vida>=0&&p.vida<=100&&p.energia>=0&&p.energia<=100&&p.guarda>=0&&p.guarda<=100)
  }
 }
 assert.equal(g.fase,'fim')
}
console.log('150 partidas completas')


const ataques=luta.registro.filter(e=>e.quem==='j'&&e.tipo==='acerto')
assert(ataques.some((e,i)=>e.acao==='rasteira'&&ataques[i-1]?.acao==='baixo'&&e.combo>1))
assert(ataques.some(e=>e.acao==='agarrao')||luta.registro.some(e=>e.tipo==='quique'))
assert(luta.tick>=1200&&luta.tick<=1920&&luta.d.acertos>=3)
assert(ataques.every((e,i)=>e.t-(ataques[i-1]?.t||0)<360))
const {medirMovimento}=await import('./contato.mjs')
await medirMovimento()

// A animação sozinha não detecta um osso girado depois da trava pelo
// cetro ou outro adereço. Conferir a cena de verdade, depois de pintar.
const {chromium}=await import('playwright-core')
const {pathToFileURL}=await import('node:url')
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
try{
 const pagina=await nav.newPage({viewport:{width:1280,height:720}})
 await pagina.addInitScript(()=>window.captura=true)
 await pagina.goto(pathToFileURL('Duelo-em-Ponta-Negra.html').href)
 await pagina.waitForFunction('window.arenaPronta',null,{timeout:60000})
 await pagina.addScriptTag({content:'window.partida='+partida.toString()})
 const vistos=await pagina.evaluate(semente=>{
  film.pause();cinema=true
  const L=partida(semente,()=>{}),saida={}
  window.auditarPose=(id,all,tick)=>{
   const ossos=saida[id]??=Object.values(all).filter(b=>b.isBone).map(b=>({
    b,q:b.quaternion.clone(),p:b.position.clone(),s:b.scale.clone(),m:b.matrixWorld.clone()
   }))
   ossos.tick=tick
   for(const {b,q,p,s,m} of ossos){
    q.copy(b.quaternion);p.copy(b.position);s.copy(b.scale);m.copy(b.matrixWorld)
   }
  }
  let n=0
  while(L.game.fase!=='fim'&&n<2400){
   L.jogar();pintar(g,im,L.game)
   for(const id of ['j','d']){
    const ossos=saida[id]
    if(!ossos?.length||ossos.tick!==L.game.tick)throw Error('Trava ausente em '+id+' q'+n)
    for(const {b,q,p,s,m} of ossos){
     if(!q.equals(b.quaternion)||!p.equals(b.position)||!s.equals(b.scale)||!m.equals(b.matrixWorld))
      throw Error('Osso modificado depois da trava em '+id+' q'+n+' '+b.name)
    }
   }
   n++
  }
  return n
 },JSON.parse(fs.readFileSync('demo.json')).semente)
 assert.equal(vistos,luta.tick)
 console.log('Pose desenhada igual à saída da trava nos dois lutadores em '+vistos+' quadros')
}finally{await nav.close()}
