import {V,Q,fase,curva,rot} from './curvas-peso.mjs'
import {pegada} from './maos.mjs'
// Relógio único. Avanço, altura e ângulos do carregador à esquerda,
// bacia, coluna e queixo do rei à direita. A carga não segue o centro
// do motor enquanto as mãos sustentam o peso.
const dupla=[
 // t   z    y    peito giro    z    y    bacia peito cabeça
 [ 1, .00,.96,   12,-29, 1.31,1.18,  0,  4,  4],
 [ 7, .14,.82,   24,-12,  .95,1.09,  6, 12,  4],
 [ 9, .16,.66,   29, -9,   .97, .96,  0, 19, 18],
 [10, .15,.625,  26,-10,  1.00, .94,-10, 14, 22],
 [12, .12,.728,  16,-19,  .796,1.21,-36, -5,  9],
 [14, .04,.911,   1,-28,  .463,1.64,-59,-42,-13],
 [16,-.02,1.001,-12,-31,  .257,2.013,-82,-72,-43],
 [18,-.05,1.002,-17,-32,  .231,2.062,-89,-87,-59],
 [20,-.04,1.001,-16,-31,  .241,2.059,-87,-89,-65],
 [22, .02,.98,   -8,-24,  .305,2.04,-77,-83,-70],
 [23, .10,.94,    4,-14,  .49,1.96,-68,-85,-69],
 [25, .34,.90,   25, -5, .90,1.82,-54,-80,-66],
 [28, .35,.74,   44, 22, 1.5,1.92,-30,-42,-48],
 [32, .24,.79,   36, 12, 1.8,2.1,-20,-20,-30],
 [40, .02,.94,   14,-27, 2,2,-20,-15,-24]
]
export function carregar({t,raiz,coluna,pe,ik,definir}){
 const [z,y,inclina,giro]=curva(t,dupla)
 // Troca de apoio na descarga e na recuperação. O pé de trás
 // só acompanha o avanço quando o da frente já recebeu o peso.
 const passo=fase(t,19,23),segue=fase(t,23,26)
 const voltaD=fase(t,30,36),voltaE=fase(t,36,43)
 raiz.set(0,y,z)
 coluna([inclina*.46,giro*.64,-3],[inclina,giro,-5],[inclina*.53-24*fase(t,8,16)*(1-fase(t,19,25)),-20,0],.11)
 const bote=fase(t,21,25)*(1-fase(t,25,31))
 const eleva=fase(t,9,15)*(1-fase(t,22,29))
 definir(6,rot(inclina,giro+4*eleva-50*bote-9*fase(t,13,16)*(1-fase(t,21,23)),20*eleva+16*bote))
 definir(14,rot(inclina,giro+68*eleva+22*(1-eleva),-15*eleva))
 for(const s of [-1,1]){
  const D=s<0,i=D?18:10
  const altura=(D?.052*Math.sin(Math.PI*segue):.105*Math.sin(Math.PI*passo))
   +.065*Math.sin(Math.PI*(D?voltaD:voltaE))
  pe(i,s*.244,.143+altura,D?-.37+.19*segue*(1-voltaD):.39+.24*(passo-voltaE),V(s*.52,.21,1),0,D?-33:17)
  const a=fase(t,9,18)-fase(t,20,27),b=fase(t,22,28),volta=fase(t,30,40)
  const alvo=V(s*.36,1.26+(D?-.16:.12)+.63*a,.83-.54*a)
   .lerp(V(s*.42,D?1.5:1.18,D?1.13:1.06),b)
   .lerp(V(s*.42,D?1.27:1.48,D?.36:.61),volta)
  ik(i-3,alvo,V(s*.8,-.67,-.5))
 }
}
export function receber({raiz,coluna,pe,mirar,p,definir},t){
 const [,,,,,y,bacia,peito,queixo]=curva(t,dupla)
 const abre=fase(t,9,17),vira=fase(t,19,25)
 raiz.set(-.004*abre,y,0)
 coluna([bacia+17*fase(t,13,17)*(1-fase(t,20,24)),-3+5*abre-4*vira,3],[peito-(p.contra?6:0),-2-39*fase(t,10,16)-3*vira,5],[queixo+54*abre,24+13*abre,-12],.07)
 const abreRosto=fase(t,12,17)
 definir(6,rot(peito,-2-39*fase(t,10,16)+106*abreRosto,5-21*abreRosto))
 definir(4,rot(queixo+55*abreRosto,25*abreRosto,-27*abreRosto),.09)
 for(const s of [-1,1]){
  const D=s<0,i=D?18:10
  const u=fase(t,D?10:11,D?16:18),v=fase(t,D?12:13,D?20:21)
  const x=s*(.236-.186*fase(t,10,15))+(D?.07:0)*fase(t,10,13)
  const dy=.141+u*(D?1.22:1.02)+.13*v-.63*vira
  const dz=(D?-.29:.13)*(1-u)+u*(D?-.9:-.67)+.13*vira
  pe(i,x,dy,dz,V(s*(.43+(D?0:.075)*(1-fase(t,11,14))-(D?.7:.51)*fase(t,10,15)),.12-.51*u,1-.6*u),21*u,s*(15+20*v))
  const r=fase(t,D?7:8,D?13:14),arrasto=fase(t,D?12:14,D?20:21)
  mirar(i-3,V(s*(.47+.49*r),-.84+1.14*r-(D?.94:1.28)*arrasto,.18-.57*r+(D?-.29:.49)*arrasto),.21)
  const abreMao=D?0:fase(t,14,18)*(1-fase(t,18,22))
  mirar(i-2,V(s*.39,.08+.77*r-1.56*arrasto-.1*abreMao,.9-.41*r-(D?.77:.13)*arrasto),.19)
 }
}
const pt=(a,n)=>V().setFromMatrixPosition(a.all[n].matrixWorld)
export const apoios=[['Right',11938,761],['Left',3501,17655]]
export function tecido(b,v){
 if(!b.tecido)b.actor.traverse(m=>{if(m.isSkinnedMesh&&!b.tecido)b.tecido=m})
 return b.tecido.getVertexPosition(v,V()).applyMatrix4(b.tecido.matrixWorld)
}
export function unir(a,b){
 const {t,dir}=a.p
 if(a.p.estado!=='agarrao'||t>30||t>=7&&!a.p.acertou&&!a.p.preso)return false
 const peso=fase(t,1,7)
 if(t<=25){
  const z=curva(t,dupla)[4],dx=(a.p.x-900)/170+dir*z-pt(b,'Hips').x
  b.actor.position.x+=dx*peso;b.actor.updateMatrixWorld(true)
 }
 a.bracos=[]
 for(const [lado,v,palma] of apoios){
  const D=lado==='Right',s=D?1:-1
  const solta=fase(t,D?25:23,D?30:36)
  const w=peso*(1-solta)
  if(t>25){
   const livre=a.saida?.[lado]
   if(livre)for(const [o,q] of livre){
    a.bracos.push([o,o.quaternion.clone()])
    o.quaternion.slerp(q,1-fase(t,25,30));o.updateMatrixWorld(true)
   }
   continue
  }
  const get=n=>pt(a,lado+n),alvo=tecido(b,v)
  const eleva=fase(t,10,14)
  // A mão esquerda acompanha o novo giro da túnica. Na saída o
  // antebraço passa por fora da coxa até o último quadro de pega.
  if(!D)alvo.addScaledVector(V(-.25*dir,.26,dir*(-.067+.011*fase(t,18,22)+.010*fase(t,22,25))),fase(t,12,15))
  const normal=D?V(dir*(1-eleva),.35-.48*eleva,dir):V(-.3*dir,-.22,-dir)
  const inicio=get('Arm'),meio=get('ForeArm'),fim=tecido(a,palma)
  // O alvo segue a borda carnuda da palma direita e a base dos dedos da esquerda.
  const eixo=alvo.clone().sub(inicio)
  const L=inicio.distanceTo(meio),M=meio.distanceTo(fim)
  const d=Math.min(L+M-.004,Math.max(.24,eixo.length())),proj=(L*L+d*d-M*M)/(2*d)
  eixo.normalize()
  const junta=V(dir*(D?2.65*fase(t,10,16):-.19),-.31,dir*s*1.85).projectOnPlane(eixo).normalize()
   .multiplyScalar(Math.sqrt(Math.max(0,L*L-proj*proj))).addScaledVector(eixo,proj)
  function girar(nome,q){
   const osso=a.all[lado+nome],pai=osso.parent.getWorldQuaternion(Q())
   a.bracos.push([osso,osso.quaternion.clone()])
   osso.quaternion.premultiply(pai.clone().invert().multiply(q).multiply(pai))
   osso.updateMatrixWorld(true)
  }
  girar('Arm',Q().setFromUnitVectors(meio.sub(inicio).normalize(),junta.clone().normalize()))
  const f=tecido(a,palma).sub(get('ForeArm')).normalize(),dest=eixo.multiplyScalar(d).sub(junta).normalize()
  const q=Q().setFromUnitVectors(f,dest)
  const n=(D?tecido(a,palma).sub(get('HandMiddle1')):pegada(a.all,lado).normal).applyQuaternion(q).projectOnPlane(dest).normalize()
  const alvoN=normal.negate().projectOnPlane(dest).normalize()
  const giro=Math.atan2(dest.dot(n.clone().cross(alvoN)),n.dot(alvoN))
  girar('ForeArm',q.premultiply(Q().setFromAxisAngle(dest,giro)))
  for(const [o,ant] of a.bracos.slice(-2))o.quaternion.slerp(ant,1-w)
  a.all[lado+'Arm'].updateMatrixWorld(true)
  if(t===25){
   a.saida??={}
   a.saida[lado]=a.bracos.slice(-2).map(([osso])=>[osso,osso.quaternion.clone()])
  }
 }
 return true
}
