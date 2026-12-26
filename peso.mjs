import {reagir} from './impacto.mjs'
import {reerguer} from './reerguer.mjs'
// Camada de atuação em metros no referencial do lutador. +Z aponta para
// o adversário. A inclinação de cada segmento é absoluta, nunca do ator.
import * as T from 'three'
import {carregar,receber} from './arremesso.mjs'
import {cair} from './aterrissagem.mjs'
import {V,Q,rot,fase,sat} from './curvas-peso.mjs'
export function tomada(p){
 const {estado:k,atingidoPor:g,voo,t}=p
 if(!voo||!['dano','quique','nocaute'].includes(k)||k==='nocaute'&&p.pousou)return
 const baixa=g==='rasteira'||g==='varrida',solto=g==='agarrao'
 const [nome,a,b]=solto?['cair',82,104]:baixa?['queda',6,57]:['nocaute',65,128]
 return {nome,tempo:a+(b-a)*sat((t-1)/voo),voo:true}
}
export function prepararPeso(base,zero,links,order,all,actor){
 const pais=order.map(n=>order.findIndex(m=>all[m]===all[n].parent))
 const inv=zero.map(q=>q.clone().invert())
 const dif=base.map((v,i)=>v.clone().sub(base[Math.max(0,pais[i])]))
 let parede,entrada
 return function peso(p,qs,cap,reset,queda){
  const {estado:k,t,id}=p,pega=k==='agarrao',preso=k==='agarrado'
  const solto=p.atingidoPor==='agarrao'&&(k==='dano'||k==='nocaute')&&t===1
  const solo=k==='caido'||k==='nocaute'&&p.pousou
  const idade=k==='caido'?t:k==='levantar'?15+t:t-p.pousou
  const ar=!!tomada(p)
  if(!pega&&!preso&&!solo&&!ar&&!solto&&k!=='levantar')return false
  if(pega&&t>6&&!p.preso&&!p.acertou)return false
  const j=id==='j',raiz=cap.centro
  const peso=pega?fase(t,1,6):
   solo&&k!=='nocaute'||k==='levantar'?j?1:1-fase(idade,3,10):1
  if(pega&&t<=1){
   const volta=actor.quaternion.clone().invert()
   entrada=['LeftFoot','RightFoot'].map(n=>all[n].getWorldPosition(V()).sub(actor.position).applyQuaternion(volta).add(V(0,actor.position.y,0)))
  }
  if(!peso){
   if(!j&&(k==='caido'||k==='levantar')){
    for(const q of qs)q.premultiply(rot(queda))
    if(cap.cetro)cap.cetro.eixo.applyQuaternion(rot(queda))
    return true
   }
   return false
  }
  const destino=qs.map(q=>q.clone().premultiply(rot(queda))),original=raiz.clone()
  // A tomada é local aos pais. Reconstruir o movimento original antes
  // de aplicar as restrições de alcance e de orientação do palco.
  const fbx=[]
  for(let i=0;i<qs.length;i++){
   const q=cap.q[cap.indice[i]].clone()
   if(pais[i]>=0)q.premultiply(fbx[pais[i]])
   fbx.push(q)
  }
  function definir(i,q,mix=0){
   const r=qs[i].copy(q).multiply(zero[i])
   if(mix)r.slerp(fbx[i],mix*(1-fase(r.angleTo(fbx[i]),1.9,3)))
  }
  const ponto=i=>i===0?raiz.clone():ponto(pais[i]).add(dif[i].clone().applyQuaternion(inv[pais[i]]).applyQuaternion(qs[pais[i]]))
  function coluna(pelve,peito,cabeca,mix=.16){
   const a=rot(...pelve),b=rot(...peito),c=rot(...cabeca)
   for(const [i,w] of [[0,0],[1,.32],[2,.71],[3,1],[6,1],[14,1]])definir(i,a.clone().slerp(b,w),mix)
   definir(4,b.clone().slerp(c,.63),mix);definir(5,c,mix*.72)
  }
  function mirar(i,dir,peso=0){
   const alvo=dir.clone().normalize()
   if(peso)alvo.lerp(links[i].vec.clone().applyQuaternion(inv[i]).applyQuaternion(fbx[i]),peso).normalize()
   definir(i,Q().setFromUnitVectors(links[i].vec,alvo))
  }
  function ik(i,alvo,polo){
   const eixo=alvo.clone().sub(ponto(i)),l=links[i].len,m=links[i+1].len
   const d=T.MathUtils.clamp(eixo.length(),Math.hypot(l-m,.18),l+m-.003)
   eixo.normalize()
   const a=(d*d+l*l-m*m)/(2*d)
   const junta=polo.clone().projectOnPlane(eixo).normalize().multiplyScalar(Math.sqrt(Math.max(0,l*l-a*a))).addScaledVector(eixo,a)
   mirar(i,junta);mirar(i+1,eixo.multiplyScalar(d).sub(junta))
  }
  function pe(i,x,y,z,polo,ang=0,giro=(i===10?17:-17)){
   ik(i,V(x,y,z),polo)
   for(const n of [i+2,i+3])definir(n,rot(ang,giro))
  }
  const ctx={p,t,j,raiz,definir,coluna,ponto,mirar,ik,pe,idade,solo,fbx,qs,links,inv}
  if(pega)carregar(ctx)
  else if(preso||solto)receber(ctx,solto?25:t+6)
  else{
   if(k==='quique'&&(t===1||!parede||reset))parede=p.y/170
   cair(ctx,parede)
   if(ar&&k!=='quique')cap.impacto=reagir(ctx)
   if(j&&(k==='caido'||k==='levantar')){
    reerguer(ctx)
    cap.palma=fase(idade,3,9)*(1-fase(idade,17,22))
    cap.guarda=fase(idade,21,28)
   }
  }
  if(peso<1){
   raiz.lerp(original,1-peso)
   qs.forEach((q,i)=>q.slerp(destino[i],1-peso))
  }
  if(pega&&entrada&&t<6){
   // A perna livre passa à frente primeiro, sem cruzar os pés sob a areia.
   for(const [n,s] of [[0,1],[1,-1]]){
    const u=fase(t,n?3:1,n?6:3)
    const alvo=entrada[n].clone().lerp(V(s*.244,.143,s===1?.39:-.37),u)
    alvo.y=Math.max(.144,alvo.y)+.05*Math.sin(Math.PI*u)
    pe(n?18:10,alvo.x,alvo.y,alvo.z,V(s*.52,.21,1),0,n?-33:17)
   }
  }
  if(cap.cetro)cap.cetro.eixo.applyQuaternion(rot(queda))
  cap.origem=null
  return true
 }
}
