import {duasJuntas} from './apoios.mjs'
import {V,rot,curva,fase,sat} from './curvas-peso.mjs'
// Em cada trajetória, a primeira coordenada é a fração do voo. As
// seguintes são pelve, esterno e queixo. Os tempos da cadeia não coincidem.
const varrida=[[0,-28,-9,5],[.16,-57,-12,8],[.42,-86,-37,-14],[.72,-92,-68,-38],[1,-83,-77,-56]]
const peito=[[0,-8,-32,-19],[.24,-14,-54,-73],[.49,-43,-73,-84],[.75,-64,-89,-79],[1,-73,-98,-77]]
const astro=[[0,16,44,55],[.17,2,26,54],[.4,-31,-21,9],[.68,-59,-64,-34],[1,-74,-92,-67]]
const solto=[[0,-54,-80,-30],[.21,-41,-51,-42],[.49,-62,-47,-24],[.78,-89,-72,-49],[1,-87,-78,-58]]
const canto=[[0,-18,-54,-68],[.19,-38,-33,-5],[.46,-61,-43,-16],[.77,-82,-64,-43],[1,-84,-78,-53]]
export function cair({p,t,j,raiz,pe,mirar,coluna,ik,ponto,idade,solo,definir},parede){
 const k=p.estado,g=p.atingidoPor,baixo=g==='varrida'||g==='rasteira',lancado=g==='agarrao',muro=k==='quique'
 const u=solo||k==='levantar'?1:sat((t-1)/p.voo)
 const a=solo||k==='levantar'?Math.max(0,idade):0
 const seq=muro?canto:lancado?solto:baixo?varrida:g==='astro'?astro:peito
 let [quadril,tronco,cabeca]=curva(u,seq)
 // A bacia puxa a descida. Esterno, nuca e botas ainda viajam
 // para cima, depois abrem em momentos diferentes sobre a areia.
 const dobra=!j||g==='astro'
 const arco=dobra?fase(u,.48,.85)*(1-fase(u,.85,1)*.46)*(1-fase(a,0,3)):0
 const solta=dobra?fase(u,.54,.9)*(1-fase(a,0,j?3:5)):0
 if(dobra){
  quadril+=(lancado||muro?34:15)*arco
  tronco+=(lancado||muro?43:51)*arco
  cabeca+=(lancado||muro?20:33)*solta
 }
 const frente=g==='astro'||(g==='especial'||g==='cometa')&&p.ordem%2,choque=p.contra?(frente?12:-13)*(1-fase(u,0,.25)):0
 const alta=!baixo&&!lancado&&!muro
 const atraso=fase(a,0,4),pouso=fase(u,.65,1)
 const altura=j?.203:.212
 const h0=j?.97:1.13
 let h=p.y/170+altura+(h0-altura)*(1-fase(u,0,.94))
 let z=-.11*Math.sin(u*Math.PI)
 if(muro){
  h=altura+(.81+parede-altura)*(1-u**1.64)
  z=-.18*Math.sin(u*Math.PI)
 }
 if(lancado){
  h=p.y/170+altura+.55*(1-fase(u,0,.87))
  z=.306*(1-fase(u,0,.32))
 }
 if(alta)h+=(j?.061:.026)*pouso*(1-atraso)
 if(!j&&solo)h-=.018*fase(a,0,3)+.012*fase(a,2,4)*(1-fase(a,5,7))
 if(j&&solo)h+=.013*fase(a,1,4)
 if(dobra)h-=(j?.06:muro?.071:lancado?.068:.078)*fase(u,.56,.94)*(1-fase(a,0,3))
 // O tecido muda de espessura quando a coxa gira. Assentar a
 // bacia sem levar as escápulas junto para dentro da areia.
 const afunda=j?(baixo?.034*pouso*(1-fase(a,0,3)):0):.041*fase(a,0,3)
 raiz.set(0,h-afunda,z)
 const fim=fase(a,0,5),peso=.18*(1-pouso)
 const sai=lancado?1-fase(u,0,.31):0
 const yaw=(j?1:-1)*(12+15*Math.sin(Math.PI*u))*(1-.7*fim)-(j?13*fase(u,.04,.26)*(1-fase(u,.42,.64)):0)
 coluna([quadril+(-84-quadril)*atraso+afunda*(j?530:245),yaw,4],[tronco+(-87-tronco)*atraso+choque+(j?0:4*fase(a,1,4)),-yaw*.52-50*sai,5*(1-fim)],
  [cabeca+(-81-cabeca)*fase(a,1,6)+choque,(j?-1:1)*(13+39*pouso+45*sai),-4],peso)
 if(sai){
  definir(6,rot(tronco,-yaw*.52+15*sai,5-18*sai),peso)
  definir(4,rot(cabeca+10*sai,30*sai,-6),peso)
 }
 for(const s of [-1,1]){
  const D=s<0,i=D?18:10,curta=j?!D:D
  const atrasoPe=curta?2:j?0:1.48
  const gira=fase(u,baixo?.0:.12,baixo?.45:.87)
  const flex=fase(u,.03,.55)
  const f=fase(a,1+atrasoPe,5+atrasoPe)
  let dz=(D?-.32:.26)*(1-gira)+(curta?.43:j?.82:.98)*gira
  let dy=(h0-.145)*(1-gira)+gira*(curta?-.04:.12)
  if(baixo){
   dz+=(D?.82:.25)*Math.sin(Math.PI*fase(u,0,.57))
   dy-=(D?.54:.4)*Math.sin(Math.PI*fase(u,0,.68))
  }else if(lancado){
   const pend=fase(u,0,.55)
   dz=(D?-.77:-.54)*(1-pend)+(curta?.44:1)*pend
   dy=(D?.86:.94)*(1-pend)+.12*pend
  }else if(muro){
   dz=(D?(j?-.28:-.53):.18)*(1-gira)+(curta?.46:.94)*gira
   dy=.64*(1-gira)
  }else{
   dz+=(D?-.13:.18)*Math.sin(Math.PI*u)
   dy-=(D?.18:.39)*Math.sin(Math.PI*u)
   // O joelho livre segue o giro da pelve na subida. Se a perna
   // pender antes do ápice, forma um arco para trás com as costas.
   if(j&&g==='ascensao'&&D)dz+=.52*(1-fase(u,.24,.54))
  }
  let y=Math.max(.143,h-dy)*(1-pouso)+((j?.104:curta?.156:.13)+(curta?.29:.19)*(1-f)+Math.max(0,h-altura-.09))*pouso
  const chega=lancado?1-fase(u,0,.31):0
  const polo=V(s*(.43+.19*flex),.16+gira,1-.75*gira).lerp(V(s*(D?-.27:-.08),-.39,.4),chega)
  let x=s*(.25+.11*flex)*(1-chega)+(D?.02:.05)*chega
  let ponta=21*chega+18*Math.sin(Math.PI*u)-(curta?24:61)*gira
  if(dobra){
   const sobe=fase(u,D?.38:.56,D?.67:.89)
   const cai=fase(a,D?0:2,D?5:7)
   const alturaPe=curva(u,D?[[0,-.35],[.52,-.07],[.74,.49],[.89,.63],[1,.47]]:
    [[0,-.47],[.62,-.19],[.84,.34],[.94,.38],[1,.27]])[0]
   const aproxima=h-afunda+alturaPe
   const troca=j?sobe*(1-fase(u,D?.79:.82,1)):sobe
   y+=((aproxima*(1-cai)+(D?.13:.127)*cai)-y)*troca
   dz+=((D?.88+.15*cai+.12*fase(u,.83,.97)*(1-cai):1.03)-dz)*troca
   x+=(s*(D?.38+.08*fase(u,.84,.98)*(1-cai):.29)-x)*troca
   polo.lerp(V(s*(D?.91:.47),.91,.21),troca)
   ponta+=((-34-25*cai)-ponta)*troca
  }
  pe(i,x,y,z+dz,polo,ponta,s*(16+12*gira+19*chega))
  const c=fase(u,D?.04:.15,D?.58:.77),r=fase(u,lancado&&!D?.28:.46,1)
  const braco=i-3
  const lado=s*(.44+.36*Math.sin(Math.PI*u))
  let v=V(lado,-.84+.99*c,.24-.87*c)
  let w=V(s*.32,.28+.45*c,.86-.65*c)
  if(lancado){
   const estica=fase(u,.02,.45)
   v=V(s*.82,-.64+.91*estica,-.69+.34*estica).lerp(V(s*.96,D?-.64:-.98,D?-.68:.1),sai)
   w=V(s*.4,-.59+1.02*estica,-.67+1.48*estica).lerp(V(s*.39,-.71,D?-.28:.36),sai)
  }
  if(baixo){v.z-=.51*(1-c);w.y-=.48*(1-c)}
  mirar(braco,v,.19*(1-r));mirar(braco+1,w,.21*(1-r))
  const pos=ponto(braco+2)
  const pesoMao=fase(a,D?3:1,D?8:6)
  const alvo=V(s*(D?.81:.69),Math.max(0,h-altura-.06)+(j?.088:.109)+(D?.39:.26)*(1-pesoMao),z+(D?-.17:.023))
  if(dobra){
   const flutua=fase(u,D?.55:.46,D?.91:.83)*(1-fase(a,D?1:0,j?3:D?5:4))
   alvo.y+=(D?.41:.55)*flutua
   alvo.z-=(D?.26:.01)*flutua
   if(!D)alvo.z+=.26*arco
   if(lancado&&!D)alvo.z+=.45*fase(u,.29,.52)*(1-fase(u,.58,.8))
  }
  if(r)ik(braco,pos.lerp(alvo,r),V(s*.91,-.14,-.63))
 }
}

// Na transição para o apoio no cetro há dois planos diferentes de
// flexão do joelho. A bota não pode descrever o arco por baixo do piso.
export function apararSolo(p,all,actor){
 if(p.id!=='d'||p.estado!=='caido'||p.t<4)return
 const pos=n=>V().setFromMatrixPosition(all[n].matrixWorld)
 const t=p.t
 const elevar=(lado,perna,dy)=>{
  const [a,b,c]=(perna?['UpLeg','Leg','Foot']:['Arm','ForeArm','Hand']).map(n=>lado+n)
  const alvo=pos(c);alvo.y+=dy
  const pulso=perna||lado==='Left'?null:all[c].quaternion.clone()
  duasJuntas(all[a],all[b],all[c],alvo,pos(b).sub(pos(a)))
  if(pulso){
   all[c].quaternion.copy(pulso)
   all[c].updateMatrixWorld(true)
  }
 }
 const piso=Math.max(.145-pos('RightFoot').y,.113-pos('RightToeBase').y)
 if(piso>0)elevar('Right',true,piso)
 // O joelho passa pelo lado da túnica quando o rei recolhe a bota.
 const abre=fase(t,4,7)*(1-fase(t,12,15))
 if(abre){
  const polo=pos('RightLeg').sub(pos('RightUpLeg')).normalize()
  // A bota descreve o arco por fora enquanto o joelho vem para a frente.
  const [x,z,px,py]=curva(t,[
   [4,-.43,1,-.76,.6],[7,-.48,.91,-.89,.49],[8,-.53,.75,-.78,.48],
   [9,-.58,.57,-.55,.45],[10,-.61,.37,-.55,.33],[11,-.63,.16,-.43,.09],
   [12,-.61,-.04,-.29,-.03],[13,-.54,-.21,-.16,-.25],[15,-.36,-.40,-.13,-.28]])
  const fora=V(px,py,.95).normalize().applyQuaternion(actor.quaternion)
  const pe=pos('RightFoot')
  const guia=V(x,0,z).applyQuaternion(actor.quaternion).add(actor.position)
  guia.y=pe.y
  duasJuntas(all.RightUpLeg,all.RightLeg,all.RightFoot,pe.lerp(guia,abre),polo.lerp(fora,abre))
 }
 if(t<=11){
  const y=Math.min(...['Middle4','Pinky4','Index4','Thumb4'].map(n=>pos('LeftHand'+n).y))
  if(y<.012)elevar('Left',false,.012-y)
 }
 if(t<=9){
  const apoio=fase(t,4,7)*(1-fase(t,7,10))
  elevar('Right',false,(.143-pos('RightHand').y)*apoio)
 }
}
