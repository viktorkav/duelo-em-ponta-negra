// Orientação das dobradiças na pose final. Uma linha do ombro ao cotovelo
// não determina o giro do úmero. É preciso conhecer também o lado da mão.
import {V,Q,rad,fase} from './curvas-peso.mjs'
const entre=(a,b)=>Q().setFromUnitVectors(a,b)
const angulo=(e,a,b)=>Math.atan2(e.dot(a.clone().cross(b)),a.dot(b))
const limite=(x,a,b)=>Math.max(a,Math.min(x,b))
const giro=(e,q)=>2*Math.atan2(q.x*e.x+q.y*e.y+q.z*e.z,q.w)
const volta=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function prepararDobras(all){
 const pos=b=>b.getWorldPosition(V()),abs=b=>b.getWorldQuaternion(Q())
 const vet=(a,b)=>pos(b).sub(pos(a)).normalize()
 const frente=V(0,0,1)
 const cadeias=[]
 for(const lado of ['Left','Right'])for(const perna of [true,false]){
  const s=lado==='Left'?1:-1
  const pai=perna?all.Hips:all.Spine2
  const [a,b,c]=(perna?['UpLeg','Leg','Foot']:['Arm','ForeArm','Hand']).map(k=>all[lado+k])
  const [p0,a0,b0]=[pai,a,b].map(abs),u=vet(a,b),v=vet(b,c)
  const dobra=frente.clone().multiplyScalar(perna?-1:1).projectOnPlane(u).normalize()
  const pe0=abs(c).invert(),dedo=perna?vet(c,all[lado+'ToeBase']):null
  cadeias.push(p=>{
   const carga=p.estado==='agarrado'||p.atingidoPor==='agarrao'&&p.estado==='dano'&&p.t===1
   if(perna&&(p.estado==='agarrao'||carga&&s===1))return
   const raiz=abs(pai).multiply(p0.clone().invert())
   const x=vet(a,b),y=vet(b,c),inv=raiz.clone().invert()
   const eixo=x.clone().applyQuaternion(inv)
   const abre=entre(u,eixo)
   const rumo=dobra.clone().applyQuaternion(abre)
   const curva=y.clone().applyQuaternion(inv).projectOnPlane(eixo).normalize()
   const rot=angulo(eixo,rumo,curva)*s
   const faixa=perna?[-60,41]:[-105,77]
   const atualA=abs(a).multiply(a0.clone().invert())
   const origemA=volta(giro(u,abre.clone().invert().multiply(inv).multiply(atualA)))*s
   let torsao=limite(!perna&&(carga||p.atingidoPor==='agarrao'&&p.estado==='dano')?origemA:rot,faixa[0]*rad,faixa[1]*rad)
   // No recolhimento, a perna quase fecha sobre a coxa. O plano dos
   // três pontos fica instável. Distribuir o giro até o apoio no joelho.
   if(perna&&s===-1&&p.id==='j'&&p.estado==='levantar'&&p.t>=3&&p.t<7)
    torsao=(-60+65*fase(p.t,3,7))*rad
   const cima=raiz.multiply(abre).multiply(Q().setFromAxisAngle(u,torsao*s))
   const baixa=cima.clone().multiply(entre(v,y.clone().applyQuaternion(cima.clone().invert())))
   const atual=abs(b).multiply(b0.clone().invert())
   const natural=volta(giro(v,baixa.clone().invert().multiply(atual)))*s
   const pronacao=perna?0:limite(natural,(p.id==='d'&&s===-1?-92:-105)*rad,55*rad)
   const extremo=abs(c)
   baixa.multiply(Q().setFromAxisAngle(v,pronacao*s))
   // Em voo o pé acompanha a canela. Manter uma orientação fixa
   // no palco com o joelho girando faria a bota torcer no tornozelo.
   if(perna&&!carga){
    const local=baixa.clone().invert().multiply(extremo).multiply(pe0)
    const giroPe=volta(giro(dedo,local))
    const abrePe=entre(dedo,dedo.clone().applyQuaternion(local))
    const ang=abrePe.angleTo(Q())
    const maximo=(p.id==='j'?42:26)*rad
    if(ang>maximo)abrePe.slerp(Q(),1-maximo/ang)
    const rola=Q().setFromAxisAngle(dedo,limite(giroPe,-19*rad,19*rad))
    const acompanha=baixa.clone().multiply(abrePe).multiply(rola).multiply(pe0.clone().invert())
    let peso=1
    if(p.id==='j'&&(p.estado==='levantar'||p.estado==='caido')){
     const t=p.estado==='caido'?p.t:15+p.t
     peso=s===1?0:fase(t,9,14)*(1-fase(t,24,28))
    }else if(p.estado==='levantar')peso=1-fase(p.t,2,12)
    else if(p.estado==='dano'&&p.atingidoPor==='agarrao')peso=fase(p.t,1,6)
    extremo.slerp(acompanha,peso)
   }
   a.quaternion.copy(abs(a.parent).invert()).multiply(cima).multiply(a0)
   b.quaternion.copy(cima.multiply(a0).invert()).multiply(baixa).multiply(b0)
   c.quaternion.copy(baixa.multiply(b0).invert()).multiply(extremo)
   a.updateMatrixWorld(true)
  })
 }
 return p=>{
  if(!['agarrao','agarrado','caido','levantar','nocaute','quique'].includes(p.estado)&&!(p.estado==='dano'&&p.voo))return
  for(const resolver of cadeias)resolver(p)
 }
}
