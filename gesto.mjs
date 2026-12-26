// Alvos no referencial do lutador, em metros. As curvas são amostradas
// no relógio do motor, antes da pausa de impacto e do avanço de t.
import * as T from 'three'
export const V=(...a)=>new T.Vector3(...a),rad=Math.PI/180
export const rot=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x*rad,y*rad,z*rad))
export const sat=u=>Math.max(0,Math.min(1,u)),ease=u=>sat(u)**2*(3-2*sat(u))
export function curva(a,t){
 let i=1
 while(i<a.length-1&&t>a[i][0])i++
 const x=a[i-1],y=a[i],u=sat((t-x[0])/(y[0]-x[0]))
 return x.map((v,j)=>v+(y[j]-v)*(.57*u+.43*ease(u)))
}
// Conserva uma parcela da captura nos eixos do tronco e na torção dos
// membros. A direção final da canela é determinada pelo ponto de apoio.
export function prepararGesto(centro,qs,zero,links,base){
 const orientar=(i,q,w=.96)=>qs[i].slerp(q.multiply(zero[i]),w)
 function eixo(i,j){
  return base[j].clone().sub(base[i]).applyQuaternion(qs[i].clone().multiply(zero[i].clone().invert()))
 }
 const ombro=i=>centro.clone().add(eixo(0,1)).add(eixo(1,2)).add(eixo(2,3)).add(eixo(3,i-1)).add(eixo(i-1,i))
 function tronco(z,h,inclina,pelve,peito,roll,face,olhar,abre=0){
  centro.lerp(V(0,h,z),.99)
  for(const [i,u] of [[0,.27],[1,.48],[2,.72],[3,1]]){
   orientar(i,rot(inclina*u,pelve+(peito-pelve)*(u-.27)/.73,roll*u))
  }
  orientar(4,rot((inclina+face)*.5,(peito+olhar)*.5,roll*.6))
  orientar(5,rot(face,olhar,roll*.23))
  for(const i of [6,14])orientar(i,rot(inclina,peito+(i===6?-abre:abre),roll))
 }
 const aponta=(i,v,w)=>orientar(i,new T.Quaternion().setFromUnitVectors(links[i].vec,v.normalize()),w)
 function braco(i,a,b,x,y,w=.98){
  for(const [j,ang,lat] of [[i,a,x],[i+1,b,y]])aponta(j,V((i===7?1:-1)*lat,Math.sin(ang*rad),Math.cos(ang*rad)),w)
 }
 function dobra(i,origem,alvo,polo,w){
  const L=links[i].len,M=links[i+1].len,dir=alvo.clone().sub(origem)
  const d=T.MathUtils.clamp(dir.length(),.19*(L+M),L+M-.002)
  dir.normalize()
  const a=(d*d+L*L-M*M)/(2*d)
  const meio=polo.projectOnPlane(dir).normalize().multiplyScalar(Math.sqrt(Math.max(0,L*L-a*a))).addScaledVector(dir,a)
  aponta(i,meio.clone(),w);aponta(i+1,dir.multiplyScalar(d).sub(meio),w)
  return meio.add(origem)
 }
 const pega=(i,alvo,polo,w=.99)=>dobra(i,ombro(i),alvo,polo,w)
 function perna(i,alvo,polo,curva=0,vira=0,w=1){
  const joelho=dobra(i,centro.clone().add(eixo(0,i)),alvo,polo,w)
  orientar(i+2,rot(0,vira).multiply(rot(curva)),w)
  orientar(i+3,rot(0,vira).multiply(rot(Math.min(0,curva))),w)
  return joelho
 }
 return {tronco,braco,pega,perna,orientar,ombro}
}
