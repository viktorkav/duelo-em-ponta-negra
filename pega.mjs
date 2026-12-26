// Quem segura uma haste pode rolar a mão em volta dela e subir ou baixar
// o cotovelo sem mover a haste. Escolhe, nesse espaço, o braço que uma
// pessoa usaria: palma dentro do giro do antebraço, punho quase reto.
import * as T from 'three'
import {segurar} from './maos.mjs'
import {duasJuntas} from './apoios.mjs'
const V=()=>new T.Vector3(),Q=()=>new T.Quaternion()
const {max,min,abs,cos,sin,sqrt,atan2,PI}=Math,rad=PI/180
const ponto=b=>V().setFromMatrixPosition(b.matrixWorld)
const erro=x=>x*x,fora=(x,a,b)=>max(0,a-x,x-b)
// Ângulo entre a palma e a dobra do cotovelo, em volta do antebraço:
// 0° é a palma virada para o próprio ombro, 90° o polegar, 180° o dorso.
const o=V(),m=V(),c=V()
export function palmaCotovelo(x,y,normal,s){
 o.copy(x).negate().addScaledVector(y,x.dot(y))
 m.copy(normal).addScaledVector(y,-normal.dot(y))
 const g=s*atan2(y.dot(c.crossVectors(o,m)),o.dot(m))/rad
 return g<-97?g+360:g
}
// Desvio lateral do punho (positivo para o mínimo) e flexão (positiva para
// a palma), no referencial da mão. O punho quase não dobra para os lados.
const lateral=V()
export function dobraPunho(y,mao,normal,polegar){
 const k=y.dot(mao),f=atan2(-y.dot(normal),k)/rad
 lateral.copy(polegar).addScaledVector(mao,-polegar.dot(mao)).normalize()
 return [atan2(y.dot(lateral),k)/rad,f]
}
const PONTA=.572,trecho=new T.Line3()
// Quatro folgas, em graus: a mão rola na haste, o cotovelo gira em volta
// da linha ombro–punho e a haste inclina e desvia em torno da estrela.
const livre=()=>[0,0,0,0],PESO=[.10,.05,.45,.6],LIGA=[.5,.3,1.6,1.6]
const VIZINHOS=[]
for(let i=0;i<4;i++)for(const s of [-1,1]){
 const d=[0,0,0,0];d[i]=s;VIZINHOS.push(d)
 for(let j=0;j<i;j++)for(const r of [-1,1]){const e=[0,0,0,0];e[i]=s;e[j]=r;VIZINHOS.push(e)}
}
export function prepararPega(all,palma,polegar,avaliar){
 const [a,b,h]=[all.RightArm,all.RightForeArm,all.RightHand]
 let antes=livre(),atual=antes,quadro=-1
 const eixo=V(),u=V(),v=V(),w=V(),x=V(),y=V(),n=V(),mao=V(),ded=V(),pulso=V(),r=Q(),r1=Q(),cot=V()
 return (p,tick,solta,rival)=>{
  if(tick!==quadro){
   if(tick<quadro||tick-quadro>6)atual=livre()
   antes=atual;quadro=tick
  }
  if(solta){atual=livre();return}
  const S=ponto(a),E=ponto(b),W=ponto(h),L=S.distanceTo(E),M=E.distanceTo(W)
  const {center,axis}=segurar(all),q=h.getWorldQuaternion(Q())
  const ponta=center.clone().addScaledVector(axis,PONTA)
  const braco=W.clone().sub(ponta),dir=ponto(all.RightHandMiddle1).sub(W).normalize()
  const normal=palma.clone().applyQuaternion(q),dedao=polegar.clone().applyQuaternion(q),testar=avaliar()
  const polo=E.clone().sub(S),palmo=ponto(all.RightHandMiddle1).distanceTo(W)
  // Colado no rival, a mão também não pode parar dentro da perna dele.
  const perto=rival?.filter(({a,b,r})=>trecho.set(a,b).closestPointToPoint(W,true,c).distanceTo(W)<r+.6)
  // O antebraço também não entra na própria bacia nem na coxa.
  const meu=[['Hips','Spine2',.307],['RightUpLeg','RightLeg',.23]].map(([n,f,r])=>[ponto(all[n]),ponto(all[f]),r])
  const inclina=V().set(axis.y,-axis.x,0),desvia=V()
  if(inclina.lengthSq()<.02)inclina.set(0,0,1)
  inclina.normalize().multiplyScalar(axis.x<0?1:-1);desvia.crossVectors(axis,inclina).normalize()
  let melhor=Infinity,escolha=livre(),cotovelo=null,punho=null,final=null
  function tentar(e){
   let custo=0
   for(let i=0;i<4;i++)custo+=PESO[i]*e[i]*e[i]+LIGA[i]*erro(e[i]-antes[i])
   if(custo>=melhor)return
   r.setFromAxisAngle(inclina,e[2]*rad).multiply(r1.setFromAxisAngle(desvia,e[3]*rad)).multiply(r1.setFromAxisAngle(axis,e[0]*rad))
   pulso.copy(braco).applyQuaternion(r).add(ponta)
   eixo.copy(pulso).sub(S)
   const d=eixo.length()
   custo+=4e6*erro(max(0,d-L-M+.004))+4e5*erro(max(0,abs(L-M)+.12-d))+30*erro(max(0,abs(e[2])-38))+30*erro(max(0,abs(e[3])-24))
   if(custo>=melhor)return
   const D=min(d,L+M-.004)
   eixo.normalize()
   const k=(D*D+L*L-M*M)/(2*D),alt=sqrt(max(0,L*L-k*k))
   u.copy(polo).projectOnPlane(eixo).normalize();v.crossVectors(eixo,u)
   cot.copy(S).addScaledVector(eixo,k).addScaledVector(u,alt*cos(e[1]*rad)).addScaledVector(v,alt*sin(e[1]*rad))
   x.copy(cot).sub(S).normalize();w.copy(S).addScaledVector(eixo,D);y.copy(w).sub(cot).normalize()
   mao.copy(dir).applyQuaternion(r);n.copy(normal).applyQuaternion(r)
   const flex=x.angleTo(y)/rad,peso=T.MathUtils.smoothstep(flex,5,10),g=palmaCotovelo(x,y,n,-1)
   ded.copy(dedao).applyQuaternion(r)
   const [desvio,flexao]=dobraPunho(y,mao,n,ded)
   custo+=peso*(8*erro(fora(g,25,138))+300*erro(fora(g,-5,170)))+12*erro(fora(desvio,-8,14))+300*erro(fora(desvio,-15,24))+.4*erro(max(0,abs(flexao)-28))+300*erro(max(0,abs(flexao)-38))
   // Cotovelo acima da linha ombro–punho lê como asa. Só o que passa
   // de dois centímetros, para não mexer na guarda.
   custo+=9000*erro(max(0,cot.y-S.y-eixo.y*k-.02))
   if(custo>=melhor)return
   for(const [p,q,r] of meu)for(let i=1;i<=4;i++){
    m.copy(cot).lerp(w,i/4)
    custo+=5e6*erro(max(0,r-.012-trecho.set(p,q).closestPointToPoint(m,true,c).distanceTo(m)))
   }
   if(perto)for(const {a,b,r} of perto)for(let i=0;i<3;i++){
    m.copy(w).addScaledVector(mao,palmo*i/2)
    custo+=1e6*erro(max(0,r+.075-trecho.set(a,b).closestPointToPoint(m,true,c).distanceTo(m)))
   }
   if(custo>=melhor)return
   custo+=900*erro(testar(x,y))
   if(custo>=melhor)return
   melhor=custo;escolha=e;cotovelo=cot.clone();punho=w.clone();final=r.clone()
  }
  const refinar=passos=>{for(const passo of passos)for(let i=0;i<6;i++){
   const base=escolha
   for(const d of VIZINHOS)tentar(base.map((z,i)=>z+d[i]*passo))
   if(base===escolha)break
  }}
  tentar(livre());tentar(antes)
  if(melhor>30)refinar([12,6,3])
  if(melhor>(perto?.length?1500:6000)){
   for(const i of [0,28])for(let g=-120;g<=150;g+=30)for(let k=-150;k<=180;k+=30)tentar([g,k,i,0])
   refinar([12,6,3])
  }
  if(melhor>4)refinar([1.5,.7,.3])
  atual=escolha
  if(escolha.every(z=>abs(z)<.05))return
  duasJuntas(a,b,h,punho,cotovelo.sub(S))
  h.quaternion.copy(b.getWorldQuaternion(Q()).invert()).multiply(final.multiply(q))
  h.updateMatrixWorld(true)
 }
}
