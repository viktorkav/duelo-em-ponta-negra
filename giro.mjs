// Quanto o braço pode girar depende de para onde ele aponta. Com o cotovelo
// acima da linha do ombro, o antebraço não pende: o ombro trava antes.
// Faixa de 0,5 a 99,5% do giro de quem, nas capturas, tem o braço a até
// 30° do mesmo rumo (mais longe se faltar gente), numa grade de 5° com interpolação.
import * as T from 'three'
const PASSO=5,rad=Math.PI/180
// Quanto o braço recua para trás do plano do tronco, por elevação: 99,5% das
// capturas a até 10° da mesma altura. Quanto mais alto o cotovelo, menos recua.
export function recuoPorAltura(rumos){
 const p=rumos.map(u=>[Math.acos(Math.max(-1,Math.min(1,-u.y)))/rad,Math.asin(Math.max(-1,Math.min(1,-u.z)))/rad])
 const lim=[]
 for(let e=0;e<=180;e+=10){
  const t=p.filter(x=>Math.abs(x[0]-e)<=10).map(x=>x[1]).sort((a,b)=>a-b)
  lim.push(t.length<60?lim.at(-1)??0:t[Math.round((t.length-1)*.995)])
 }
 return u=>{
  const e=Math.acos(Math.max(-1,Math.min(1,-u.y)))/rad/10,i=Math.min(17,Math.floor(e))
  return Math.asin(Math.max(-1,Math.min(1,-u.z)))/rad-lim[i]-(lim[i+1]-lim[i])*(e-i)
 }
}
export function faixaPorRumo(amostras,geral){
 const grade=new Map(),dir=new T.Vector3()
 // O percentil usa sempre a mesma ordem de giro. Ordenar uma vez
 // evita refazer a ordenação em cada direção nova durante o golpe.
 const banco=new Float64Array(amostras.length*4)
 const valores=new Float64Array(amostras.length)
 amostras.sort((a,b)=>a[1]-b[1]).forEach(([u,g],i)=>{
  banco[4*i]=u.x;banco[4*i+1]=u.y;banco[4*i+2]=u.z;banco[4*i+3]=g
 })
 function celula(i,j){
  const chave=i*72+(j%72+72)%72
  let f=grade.get(chave)
  if(f)return f
  const e=i*PASSO*rad,z=j*PASSO*rad
  dir.set(Math.sin(e)*Math.cos(z),-Math.cos(e),Math.sin(e)*Math.sin(z))
  let n=0
  for(let cone=30;n<60&&cone<=60;cone+=10){
   n=0
   const lim=Math.cos(cone*rad)
   for(let a=0;a<banco.length;a+=4){
    if(banco[a]*dir.x+banco[a+1]*dir.y+banco[a+2]*dir.z>lim)valores[n++]=banco[a+3]
   }
  }
  const k=Math.round((n-1)*.005)
  f=n<60?geral:[Math.max(geral[0],valores[k]+4),Math.min(geral[1],valores[n-1-k]-4)]
  grade.set(chave,f)
  return f
 }
 return u=>{
  const e=Math.acos(Math.max(-1,Math.min(1,-u.y)))/rad/PASSO,z=Math.atan2(u.z,u.x)/rad/PASSO
  const i=Math.floor(e),j=Math.floor(z),a=e-i,b=z-j
  const p=celula(i,j),q=celula(i,j+1),r=celula(i+1,j),s=celula(i+1,j+1)
  return [0,1].map(n=>(p[n]*(1-b)+q[n]*b)*(1-a)+(r[n]*(1-b)+s[n]*b)*a)
 }
}
