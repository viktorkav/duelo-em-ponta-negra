// Teste independente da correção do rig. Usa as matrizes dos dois GLBs,
// inclusive durante a pausa, a defesa e o levantamento do agarrão.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {Luta,golpes} from './sim.mjs'
import {bind} from './rig.mjs'

const atores={},motion=JSON.parse(fs.readFileSync('jogo/movimentos.json'))
// Só o esqueleto é necessário no Node. O teste de WebGL carrega as texturas.
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1})
for(const [id,file] of [['j','pescador'],['d','melchior']]){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const {scene}=await loader.parseAsync(fs.readFileSync('modelos/'+file+'.glb').buffer,'')
 atores[id]=bind(scene,id,motion)
}
const pos=(id,k)=>atores[id].all[k].getWorldPosition(new T.Vector3())
function capsulas(id){
 const membros=[],centro=[]
 const linha=(a,b,r,principal=true)=>{
  const c={a:pos(id,a),b:pos(id,b),r}
  membros.push(c)
  if(principal)centro.push(c)
 }
 linha('Hips','Spine2',.22);linha('Spine2','Neck',.21);linha('Neck','Head',.16)
 for(const s of ['Left','Right']){
  linha(s+'UpLeg',s+'Leg',.145)
  linha(s+'Leg',s+'Foot',.095)
  linha(s+'Foot',s+'ToeBase',.09,false)
  linha(s+'Arm',s+'ForeArm',.1,false)
  linha(s+'ForeArm',s+'Hand',.09,false)
  linha(s+'Hand',s+'HandMiddle1',.095,false)
 }
 return {membros,centro}
}
// Distância exata entre dois segmentos finitos (projeção e recorte).
const sat=v=>Math.max(0,Math.min(1,v))
function distancia(p,q){
 const u=p.b.clone().sub(p.a),v=q.b.clone().sub(q.a),w=p.a.clone().sub(q.a)
 const a=u.dot(u),b=u.dot(v),c=v.dot(v),d=w.dot(u),e=w.dot(v),det=a*c-b*b
 let s=det>1e-12?sat((b*e-c*d)/det):0
 const t=sat((b*s+e)/c)
 s=sat((b*t-d)/a)
 return w.addScaledVector(u,s).addScaledVector(v,-t).length()
}
let folgaMao=0,giroTronco=0,pegas=0
let casos=0,quadros=0,pior=0,folga=0
for(const [k,a] of Object.entries(golpes)){
 const max=Math.min(897,a.alc+a.passo)
 for(const dir of [-1,1])for(const dist of [223,(223+max)/2,max])for(const guarda of k==='agarrao'?[false]:[false,true]){
  const g=new Luta(()=>{},()=>.5,false);g.iniciar()
  const p=g[a.dono],o=g[a.dono==='j'?'d':'j']
  p.dir=dir;o.dir=-dir;p.x=900-dir*dist/2;o.x=900+dir*dist/2
  if(k==='aereo'){p.y=90;p.vy=3}
  if(k==='ascensao'&&!guarda)g.pular(o)
  if(guarda){g.mudar(o,'defesa',130);o.abaixado=a.nivel==='baixo'}
  g.atacar(p,k,o)
  let contato=false,levantou=false,apoio,tronco,bota,quadril
  const nome=[k,dir,dist,guarda?'defesa':'acerto'].join(' ')
  for(let i=0;i<190&&p.estado===k;i++){
   g.avancar()
   for(const id of ['j','d'])atores[id].anim(g[id],g.tick)
   if(!p.contato)continue
   const f=g.fx.find(e=>e.acao===k&&e.n===g.tick&&e.tipo===(guarda?'guarda':'impacto'))
   if(f){
    contato=true
    assert.equal(f.osso,a.osso)
    assert.equal(f.quem,p.id)
    if(a.batidas)assert.equal(f.ordem,a.batidas.findIndex(([t])=>t===p.t-1)+1)
    const ponta=pos(p.id,a.osso),centro=pos(o.id,a.alvo)
    if(['Estrela','Malha'].includes(a.osso))assert(Math.abs(ponta.distanceTo(centro)-.218)<.001)
    else{
     const distancia=Math.min(...capsulas(o.id).membros.map(({a,b,r})=>{
      const proximo=new T.Line3(a,b).closestPointToPoint(ponta,true,new T.Vector3())
      return ponta.distanceTo(proximo)-r-(f.osso==='Cetro'?.113:.092)
     }))
     folga=Math.max(folga,distancia)
     assert(distancia<.08,nome+' ficou no vazio por '+distancia)
    }
    apoio=ponta.clone().sub(centro)
   }else if(apoio&&p.t===p.contato.t){
    assert(pos(p.id,a.osso).sub(pos(o.id,a.alvo)).distanceTo(apoio)<1e-5,nome+' variou na pausa')
   }
   if(o.estado==='agarrado'||k==='agarrao'&&f){
    if(o.estado==='agarrado'&&o.t<=10){
     const pe=Math.min(pos(o.id,'RightFoot').y,pos(o.id,'LeftFoot').y)
     const altura=pos(p.id,'Hips').y
     if(o.t<=4)assert(pe<.16,nome+' tirou as botas antes do impulso')
     if(bota!==undefined&&o.t>4){
      assert(pe>=bota-.001,nome+' inverteu a subida')
      assert(altura>=quadril-.001,nome+' perdeu o apoio')
     }
     bota=pe;quadril=altura
    }
    const eixo=pos(o.id,'Neck').sub(pos(o.id,'Hips')).normalize()
    if(tronco)giroTronco=Math.max(giroTronco,eixo.angleTo(tronco)*180/Math.PI)
    tronco=eixo
    const costas=capsulas(o.id).centro
    for(const [lado,n] of [['Right',0],['Left',1]]){
     const {a,b,r}=costas[n],mao=pos(p.id,lado+'HandMiddle1')
     const borda=new T.Line3(a,b).closestPointToPoint(mao,true,new T.Vector3())
     folgaMao=Math.max(folgaMao,mao.distanceTo(borda)-r-.095)
     pegas++
    }
   }
   if(o.estado==='agarrado'&&o.t>=10&&o.t<=14){
    assert(pos(o.id,'Hips').y>pos(p.id,'Head').y+.2,nome)
    levantou=true
   }
   if(p.t-p.contato.t>9&&o.estado!=='agarrado')continue
   const j=capsulas('j'),d=capsulas('d')
   for(const [x,y] of [[j,d],[d,j]])for(const m of x.membros)for(const c of y.centro){
    const pen=m.r+c.r-distancia(m,c)
    pior=Math.max(pior,pen)
    assert(pen<.026,nome+' no quadro '+p.t+' penetrou '+pen)
   }
   quadros++
  }
  assert(contato,nome)
  if(k==='agarrao')assert(levantou)
  casos++
 }
}
console.log(casos,'cenários de contato,',quadros,'quadros, penetração máxima',pior.toFixed(4),'folga máxima',folga.toFixed(4))
console.log(pegas,'apoios no agarrão, maior folga por mão',folgaMao.toFixed(4),'maior giro do tronco',giroTronco.toFixed(1))
assert(pegas>200&&folgaMao<.08&&giroTronco<25)
let tempoPose=-2
// Com o adversário ausente da cena, o teste não confunde deslocamento
// da cabeça com a separação automática das malhas no quadro de contato.
for(const [k,a] of Object.entries(golpes))for(const dir of [-1,1]){
 const id=a.dono==='d'?'j':'d'
 for(let ordem=1;ordem<=(a.batidas?.length||1);ordem++){
  const p={id,dir,x:900,y:0,v:0,t:1,dur:a.stun,estado:'dano',atingidoPor:k,ordem,voo:a.eleva?30:0}
  const medir=(contra)=>{
   atores[id].anim({...p,contra},--tempoPose)
   return -dir*pos(id,'Head').sub(pos(id,'Hips')).x
  }
  const comum=medir(false),contra=medir(true)
  const dobra=['tarrafa','baixo','astro'].includes(k)||(['especial','cometa'].includes(k)&&ordem%2===1)
  if(!dobra)assert(comum>0&&contra>comum,k+' '+ordem+' '+comum+' '+contra)
  else assert(contra<comum,k+' '+ordem)
 }
}

// Prova de continuidade independente da câmera e dos efeitos. A amostra
// de cada mão vai da preparação até a volta à guarda. Mede os dois lados.
export async function medirMovimento(){
 const {trilhas,escolher}=await import('./captura.mjs')
 const {partida}=await import('./sim.mjs')
 const nomes=motion.capturas.ossos,rad=180/Math.PI
 assert.equal(nomes.length,65);assert.equal(motion.capturas.fps,60)
 const giros=Object.fromEntries(nomes.map(n=>[n,0]))
 const limites={joelho:[180,0],cotovelo:[180,0]}
 let menorVariacao=Infinity,menorDiferenca=Infinity,deslize=0,apoios=0,contatos=0,penBraco=0,penMao=0
 const ultimos={},ancoras=new Map()
 function medir(p){
  const {id,t,estado:k}=p,ator=atores[id],ossos=ator.all
  const anterior=ultimos[id]
  const atual=nomes.map(n=>ossos[n].quaternion.clone())
  const contato=p.contato?.t===t||t===1&&['bloqueio','dano','agarrado','nocaute'].includes(k)
  if(anterior&&!contato)for(const [i,q] of atual.entries()){
   const angulo=q.angleTo(anterior[i])*rad
   giros[nomes[i]]=Math.max(giros[nomes[i]],angulo)
  }
  ultimos[id]=atual
  for(const lado of ['Right','Left']){
   const pt=n=>pos(id,lado+n)
   for(const [junta,a,b,c] of [['joelho','UpLeg','Leg','Foot'],['cotovelo','Arm','ForeArm','Hand']]){
    const angulo=pt(a).sub(pt(b)).angleTo(pt(c).sub(pt(b)))*rad
    limites[junta][0]=Math.min(angulo,limites[junta][0])
    limites[junta][1]=Math.max(angulo,limites[junta][1])
   }
   if(golpes[k]){
    for(const [origem,fim] of [['ForeArm','Hand'],['Hand','HandMiddle1']]){
     const segmento={a:pt(origem),b:pt(fim)}
     for(const [a,b,raio] of [['Hips','Spine2',.307],['Spine2','Neck',.288],[lado+'UpLeg',lado+'Leg',.23]]){
      const pen=raio-distancia(segmento,{a:pos(id,a),b:pos(id,b)})
      if(origem==='Hand')penMao=Math.max(penMao,pen)
      else penBraco=Math.max(penBraco,pen)
     }
    }
   }
  }
 }
 for(const [k,a] of Object.entries(golpes)){
  const id=a.dono,p={id,x:900,dir:id==='j'?1:-1,y:0,v:0,passada:0,estado:k,t:0,dur:a.total}
  const ator=atores[id]
  const dedos=['Right','Left'].flatMap(s=>['Thumb','Index','Middle','Ring','Pinky'].map(d=>ator.all[s+'Hand'+d+'2']))
  const variacao=dedos.map(()=>0)
  let referencia
  delete ultimos[id]
  for(let t=0;t<a.total;t++){
   p.t=t;ator.anim(p,t);medir(p)
   if(t===0)referencia=dedos.map(b=>b.quaternion.clone())
   dedos.forEach((b,i)=>variacao[i]=Math.max(variacao[i],b.quaternion.angleTo(referencia[i])*rad))
  }
  menorVariacao=Math.min(menorVariacao,...variacao)
  for(const i of [0,5]){
   const valores=variacao.slice(i,i+5)
   menorDiferenca=Math.min(menorDiferenca,Math.max(...valores)-Math.min(...valores))
  }
  for(const [quadro] of a.batidas||[[a.inicio]]){
   p.t=quadro+1
   const marcas=trilhas[k].slice(1),i=marcas.findIndex((v,i)=>i%2===0&&v===p.t)
   assert(i>=0,k+' sem contato em '+quadro)
   const amostra=escolher(p,p.t)
   assert.equal(amostra.tempo,marcas[i+1])
   assert(amostra.tempo<Buffer.from(motion.capturas[id][amostra.nome],'base64').length/(2*(3+4*nomes.length)))
   contatos++
  }
 }
 for(const id of ['j','d']){
  const p={id,x:900,dir:id==='j'?1:-1,y:0,v:0,passada:0,estado:'base',t:0,dur:0}
  delete ultimos[id]
  for(let tick=0;tick<270;tick++){
   p.t=tick
   p.v=p.dir*(tick<40?0:tick<125?5.4:tick<142?0:tick<226?-5.4:0)
   p.passada=p.v?p.passada+p.v*p.dir:0;p.x+=p.v
   const ator=atores[id]
   ator.anim(p,tick);medir(p)
   for(const pe of ator.actor.userData.pes){
    const atual=pe.c.getWorldPosition(new T.Vector3()),anterior=ancoras.get(pe)
    if(pe.apoiado&&anterior){deslize=Math.max(deslize,atual.distanceTo(anterior));apoios++}
    ancoras.set(pe,pe.apoiado?atual:null)
   }
  }
  delete ultimos[id]
 }
 const {game,jogar}=partida(JSON.parse(fs.readFileSync('demo.json')).semente)
 while(game.fase!=='fim'){
  jogar()
  for(const id of ['j','d'])atores[id].anim(game[id],game.tick)
  for(const id of ['j','d'])medir(game[id])
 }
 const maior=Object.entries(giros).sort((a,b)=>b[1]-a[1])[0]
 console.log('Giros máximos em graus fora dos contatos',JSON.stringify(giros,(_,v)=>typeof v==='number'?+v.toFixed(2):v))
 console.log({maior,limites,apoios,deslize,penMao,penBraco,menorVariacao,menorDiferenca,contatos})
 assert(maior[1]<85)
 assert(apoios>180&&deslize<.002)
 for(const [min,max] of Object.values(limites))assert(min>16&&max<178)
 assert(menorVariacao>.15&&menorDiferenca>.15)
 assert(penBraco<.026&&penMao<.026)
}
