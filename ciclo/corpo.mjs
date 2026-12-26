// Mede o esqueleto que a arena usa, sem pular os congelamentos de impacto.
import fs from 'node:fs'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {apoiarCetro} from '../aderecos.mjs'
import {bind} from '../rig.mjs'
import {distancia} from '../contorno.mjs'
import {partida} from '../sim.mjs'
import {confronto} from '../confronto.mjs'
const deg=180/Math.PI
// Distâncias em milímetros entre os eixos das falanges, no espaço da mão.
// Uma mão fechada também precisa ter o polegar do lado de fora. Conferir
// só o ângulo do punho deixa o indicador se fechar por cima do polegar.
function medirDedos(pos,l){
 const base=l+'Hand',p=n=>pos(base+n)
 const eixo=p('Middle1').sub(p('')).normalize()
 const normal=p('Index1').sub(p('Pinky1')).cross(eixo).normalize().multiplyScalar(l==='Right'?1:-1)
 const cadeia=dedo=>[1,2,3,4].map(n=>p(dedo+n))
 const polegar=cadeia('Thumb'),indicador=cadeia('Index')
 let menor=Infinity
 for(const dedo of [indicador,cadeia('Middle'),cadeia('Ring'),cadeia('Pinky')]){
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
   menor=Math.min(menor,distancia(polegar[i],polegar[i+1],dedo[j],dedo[j+1]))
  }
 }
 const fecha=indicador[0].clone().sub(indicador[3]).dot(eixo)
 const fora=polegar[3].clone().sub(indicador[3]).dot(normal)
 return {dedos:1000*menor,fechado:fecha>.025,fora:1000*fora}
}
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1})
for(const round of (process.env.RODADAS||'1 2').split(' ').map(Number)){
 const atores={},cena=new T.Scene(),motion=JSON.parse(fs.readFileSync('jogo/movimentos.json'))
 for(const [id,file] of [['j','pescador'],['d','melchior']]){
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const {scene}=await loader.parseAsync(fs.readFileSync('modelos/'+file+'.glb').buffer,'')
  const apoio={giro:0,tick:-1}
  atores[id]=bind(scene,id,motion,id==='d'?(p,tick)=>{
   if(p.estado!=='nocaute'||p.t<5)apoiarCetro(atores.d,tick,apoio)
  }:undefined)
  cena.add(atores[id].actor)
 }
 const {game:G,jogar}=round?confronto(round):partida(32992,()=>{})
 const antes={},dados=[],intervalos=[]
 for(let n=0;G.fase!=='fim'&&n<2400;n++){
  jogar()
  for(const id of ['j','d'])atores[id].anim(G[id],G.tick)
  for(const id of ['j','d']){
   const {all,actor}=atores[id],p=G[id],pos=k=>all[k].getWorldPosition(new T.Vector3())
   // Perfil do tronco até a coxa na Ascensão. Os testes de cada
   // articulação sozinha não detectam um arco excessivo da cadeia.
   if(id==='j'&&p.estado==='dano'&&p.atingidoPor==='ascensao'&&p.t<=14){
    const coluna=pos('Neck').sub(pos('Hips')),coxa=pos('RightUpLeg').sub(pos('RightLeg'))
    const extensao=p.dir*deg*Math.atan2(coxa.x*coluna.y-coxa.y*coluna.x,coxa.x*coluna.x+coxa.y*coluna.y)
    intervalos.push({n,extensao})
   }
   if(id==='d'&&['agarrao','salto'].includes(p.atingidoPor)&&
     (p.estado==='dano'&&p.t>p.voo*.56||p.estado==='caido'&&p.t<6||p.estado==='quique'&&p.t>p.voo*.56)){
    const X=(id,k)=>atores[id].all[k].matrixWorld.elements[12]*G.j.dir
    const frente=Math.max(...['Head','LeftHand','RightHand','LeftLeg','RightLeg','LeftToeBase','RightToeBase'].map(k=>X('j',k)))
    const botas=Math.min(...['LeftFoot','RightFoot','LeftToeBase','RightToeBase'].map(k=>X('d',k)))
    intervalos.push({n,espaco:botas-frente})
   }
   for(const l of ['Right','Left']){
    const nome=id+l[0],prev=antes[nome]||{},a=pos(l+'Arm'),b=pos(l+'ForeArm'),c=pos(l+'Hand'),f=pos(l+'HandMiddle1').sub(c).normalize(),v=c.clone().sub(b).normalize()
    const normal=pos(l+'HandIndex1').sub(pos(l+'HandPinky1')).normalize().cross(f).normalize().applyQuaternion(actor.quaternion.clone().invert())
    const curva=a.sub(b).angleTo(v)*deg
    const h={n,id:nome,k:p.estado,t:p.t,giro:prev.normal?prev.normal.angleTo(normal)*deg:0,desvio:f.angleTo(v)*deg,cotovelo:180-curva,passo:prev.c?prev.c.distanceTo(c):0}
    if(id==='j'){
     Object.assign(h,medirDedos(pos,l))
     if(l==='Left'&&p.estado==='entrada'){
      const tronco=pos('Neck').sub(pos('Hips')),ombros=pos('LeftArm').sub(pos('RightArm'))
      h.inclinacao=Math.abs(Math.atan2(tronco.x,tronco.y))*deg
      h.desnivel=Math.abs(Math.atan2(ombros.y,ombros.x))*deg
     }
    }
    const qs={}
    for(const k of ['Arm','ForeArm','Hand','UpLeg','Leg','Foot','ToeBase',...(l==='Right'?['Hips','Spine2','Head']:[])]){
     const q=all[['Hips','Spine2','Head'].includes(k)?k:l+k].quaternion
     qs[k]=q.clone()
     h[k]=prev.qs?prev.qs[k].angleTo(q)*deg:0
    }
    h.pe=pos(l+'Foot').y;h.ponta=pos(l+'ToeBase').y
    dados.push(h);antes[nome]={normal,qs,c}
   }
  }
 }
 const dir='ciclo/provas/confronto'
 fs.mkdirSync(dir,{recursive:true})
 fs.writeFileSync(dir+'/corpo-'+round+'.json',JSON.stringify(dados,(_,x)=>typeof x==='number'?Math.round(x*1000)/1000:x))
 for(const k of ['giro','desvio','cotovelo','passo','Arm','ForeArm','Hand','UpLeg','Leg','Foot']){
  const v=dados.sort((a,b)=>b[k]-a[k]).slice(0,4)
  console.log(round,k,v.map(x=>x[k].toFixed(2)+' '+x.id+' '+x.k+' t'+x.t+' q'+(x.n+1)).join(' | '))
 }
 for(const k of ['espaco','extensao']){
  const lista=intervalos.filter(x=>k in x).sort((a,b)=>k==='espaco'?a[k]-b[k]:b[k]-a[k])
  if(lista.length)console.log(round,k,lista[0][k].toFixed(3),'q'+(lista[0].n+1))
 }
 const maos=dados.filter(x=>x.id.startsWith('j')),fechadas=maos.filter(x=>x.fechado)
 console.log(round,maos.length,'mãos, menor distância entre eixos (mm)',Math.min(...maos.map(x=>x.dedos)).toFixed(1),
  fechadas.length,'fechadas, menor margem externa (mm)',Math.min(...fechadas.map(x=>x.fora)).toFixed(1))
 if(round===1){
  const entrada=maos.filter(x=>x.inclinacao!==undefined),q=entrada.find(x=>x.n===16)
  if(!q?.fechado)throw Error('Sem amostra da mão esquerda fechada na saudação')
  console.log('Pescador R1 Q17',q.inclinacao.toFixed(1),'tronco',q.desnivel.toFixed(1),'ombros',q.fora.toFixed(1),'mm por fora do indicador')
 }
 // Limites de continuidade das transições voluntárias desta luta.
 // Os choques têm outro ritmo. O teste do punho vale nos dois casos.
 const erros=dados.filter(x=>x.giro>=90||x.desvio>45||Object.values(x).some(v=>typeof v==='number'&&!Number.isFinite(v))||
  x.id.startsWith('j')&&(x.dedos<20||x.fechado&&x.fora<12)||
  x.inclinacao>12||x.desnivel>12||
  x.id==='dL'&&['defesa','base','varrida','cometa'].includes(x.k)&&Math.max(x.Arm,x.ForeArm)>55||
  x.id==='dR'&&x.k==='varrida'&&x.t>=28&&x.giro>50||
  x.id==='jR'&&x.k==='rasteira'&&x.t>=18&&x.t<=24&&x.cotovelo>35||
  x.k==='agachado'&&x.Leg>45)
 if(round===1&&!intervalos.some(x=>Number.isFinite(x.extensao)))throw Error('Sem amostra de Ascensão')
 if(round===2&&!intervalos.some(x=>Number.isFinite(x.espaco)))throw Error('Sem amostra de queda')
 if(intervalos.some(x=>x.extensao>25||x.espaco<.1))throw Error('Arco das costas ou distância das botas fora da margem')
 if(erros.length){
  console.error(erros.slice(0,3))
  process.exitCode=1
 }
}
