import {prepararDobras} from './dobras.mjs'
import {prepararAnatomia} from './anatomia.mjs'
import {prepararPassada} from './passada.mjs'
import {apararSolo} from './aterrissagem.mjs'
import {prepararPeso} from './peso.mjs'
import {atuar,chutar} from './atuacao.mjs'
import {erguerRei} from './levantar.mjs'
import {prepararGesto} from './gesto.mjs'
import {puxar,baseRede} from './arrasto.mjs'
import {lancar} from './tarrafa.mjs'
import {usaCetro} from './cetro.mjs'
import {ancorarRetorno,prepararApoio,afastarBracos,apoiar,liberarDedos} from './apoios.mjs'
import {prepararCaptura} from './captura.mjs'
import {juntar} from './separacao.mjs'
import {redeEspecial} from './rede.mjs'
import {prepararMaos,empunhar} from './maos.mjs'
import * as T from 'three'
const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion()
const {sin,cos,PI,abs,min,max,sqrt}=Math,rad=PI/180
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),rot=(axis,a)=>Q().setFromAxisAngle(axis,a*rad)
const sat=x=>min(1,max(0,x)),ease=x=>sat(x)**2*(3-2*sat(x))
const next={Arm:'ForeArm',ForeArm:'Hand',UpLeg:'Leg',Leg:'Foot',Foot:'ToeBase',Shoulder:'Arm'}
const mix=(a,b,s)=>a.map((v,i)=>v+(b[i]-v)*s)
// Envelope contínuo da camada de exagero a 60 Hz.
function desenho(seq,t,dur){
 let i=1
 while(i<seq.length-1&&t>=seq[i][0])i++
 const a=seq[i-1],b=seq[i],end=b[0]||dur-1,n=end-a[0]
 const dt=t-a[0]
 const u=ease(dt/n)
 return mix(a,b,u)
}
// Cada reação começa no extremo. A coluna cede antes dos braços e do
// queixo. No lado do cetro o cotovelo fica abaixo da linha do ombro.
function reacao(p){
 const {atingidoPor:k,ordem}=p
 const preso=[0,-.16,.76,64,12,62,-19,-129,-52,-133,-48,-.33,.04,.45,0,0]
 switch(k){
  case 'direto':return [0,-.03,1.11,-18,-49,-43,29,-132,-101,-131,-104,.25,0,-.46,.06,0]
  case 'ganchoAlto':return [0,.06,1.19,-48,18,-76,-24,-108,-67,-152,-127,.29,.11,-.36,.15,.1]
  case 'tarrafa':return preso
  case 'baixo':return [0,-.26,.7,49,-31,49,17,-61,-38,-144,-109,-.42,0,.46,.16,0]
  case 'rasteira':return [0,-.12,.91,-17,-37,-29,21,-139,-117,-17,19,-.26,.39,.23,.02,0]
  case 'salto':return [0,-.18,1.03,-38,37,-52,-23,-132,-115,-154,-87,.21,.25,-.42,.11,0]
  case 'aereo':return [0,-.22,.94,-21,-31,-35,19,-133,-92,-100,-42,-.42,0,.45,.12,0]
  case 'agarrao':return [0,.16,1.14,-10,2,-37,-5,-157,-162,-171,-158,-.16,.26,-.16,.26,.49]
  case 'especial':return [
   [0,-.11,.98,32,-33,23,17,-108,-63,-101,-49,-.34,0,.24,0,0],
   [0,.14,1.12,-24,51,-36,-31,-146,-96,-58,-34,.51,.13,-.31,0,0],
   [0,-.25,.58,78,-16,66,21,-139,-61,-137,-63,-.42,0,.52,.24,0],
   [0,.09,1.17,-53,-31,-79,-24,-112,-127,-151,-139,.31,.23,-.32,.16,.13]][ordem-1]
  case 'devolucao':return [0,-.13,1.02,-39,-51,-47,22,-152,-126,-33,31,-.29,0,.33,.32,0]
  case 'ascensao':return [0,-.11,1.05,-14,16,-35,-12,-121,-106,-146,-136,-.36,.1,-.18,.14,0]
  case 'estoca':return [0,-.1,.93,-23,-21,-55,-9,-98,-76,-118,-64,-.34,0,.37,.22,0]
  case 'gancho':return [0,-.06,1.03,-38,-26,-68,-17,-137,-98,-91,-43,-.42,0,.04,.24,0]
  case 'varrida':return [0,-.17,.78,-16,24,-22,-23,-133,-96,134,152,-.48,.28,.27,.14,0]
  case 'astro':return [0,-.15,.51,66,-42,63,-24,-139,-112,-97,-13,-.57,0,.41,.06,0]
  case 'chuva':return [0,-.19,.9,-52,-37,-66,-19,-145,-167,19,67,-.42,0,.53,.42,.09]
  case 'cometa':return [
   [0,-.17,.81,41,-32,19,16,-98,-44,-96,-17,-.42,0,.39,0,0],
   [0,.02,.94,-25,47,-32,-23,-151,-92,-81,19,-.36,.24,.31,0,0],
   [0,-.22,.55,69,-38,58,26,-147,-93,-66,9,-.43,0,.32,.32,0],
   [0,.12,.94,-44,-12,-57,-19,-147,-161,51,83,-.31,.26,.32,.21,.08]][ordem-1]
  default:return preso
 }
}
function impacto(p){
 const a=reacao(p)
 if(!p.contra)return a
 // A dobra da rede e a do golpe no ventre ganham compressão. Nos
 // demais, peito e queixo abrem contra o sentido do ataque.
 const dobra=a[3]>0
 a[1]-=.09;a[3]+=dobra?12:-18;a[5]+=dobra?10:-17
 a[6]*=1.22;a[7]-=13;a[9]-=17
 if(!dobra)a[14]+=.16
 return a
}
// A queda termina sobre uma escápula. O calcanhar solto bate por último.
// A subida usa os três últimos tempos do caído e preserva a janela de defesa.
function areia(p,t){
 const j=p.id==='j',torce=j?14:-9
 const ombro=1-ease(t/4),cabeca=1-ease((t-3)/6)
 return [0,0,j?1.04:1.19,10-16*ombro,torce,10-19*cabeca,j?8:-6,
  -93,-89,-94,-87,.1,.26,-.08,.08,.085*sin(PI*sat(t/7))+.059*ombro]
}
function apoio(p,base){
 const j=p.id==='j',t=p.estado==='levantar'?p.t+3:p.estado==='caido'?p.t-12:-20
 const idade=p.estado==='nocaute'?p.t-p.pousou:p.estado==='caido'?p.t:15
 const rola=j?ease((t+6)/7):ease((t+1)/3),ajoelha=j?ease((t-1)/7):ease((t-3)/3),sobe=ease((t-9)/3),fim=ease((t-14)/3)
 const lado=j?1:-1
 const rolar=[0,-.09,.25,j?34:12,41*lado,43,33*lado,-108,-38,-91,-16,.33,0,.44,0,0]
 const joelho=[0,-.13,j?.51:.53,68,-26*lado,7,16*lado,-78,-21,-95,-44,j?-.63:.43,0,j?.41:-.7,0,0]
 const impulso=[0,.04,j?.68:.82,36,-18*lado,0,6*lado,-99,17,-73,7,j?-.53:.4,0,j?.47:-.51,0,0]
 const a=mix(mix(mix(mix(areia(p,idade),rolar,rola),joelho,ajoelha),impulso,sobe),base,fim)
 return {a,queda:(-90+46*rola)*(1-ajoelha),chao:{idade,rola,ajoelha,sobe,fim}}
}
function voo(p){
 const {t,estado:k,atingidoPor:golpe}=p
 const lado=['rasteira','varrida','astro','devolucao'].includes(golpe)?-1:1
 const joelho=golpe==='rasteira'||golpe==='varrida'
 const arremesso=golpe==='agarrao',contra=golpe==='ascensao'
 const v=t/max(1,p.voo),subida=ease((t-(contra?5:2))/max(6,p.voo*.48))
 const chega=ease((v-.58)/.42)
 const solto=[0,-.08,1.06,12*lado,-24*lado,26*lado,15*lado,-138,-111,-72,-13,
    joelho?.66:.25,.47,joelho?-.31:.58,.22,.14]
 const choque=k==='quique'?[0,0,.82,54,-39,36,21,-115,-58,-98,-48,.51,.33,-.24,.29,0]:impacto(p)
 const a=mix(mix(choque,solto,subida),areia(p,0),chega)
 const inicio=arremesso?-73:contra?-9:joelho?-7:-4
 const queda=inicio+(-68-inicio)*subida-22*chega
 return {a,queda}
}
function postura(p,poses,tick){
 const {estado:k,t,dur}=p,j=p.id==='j',base=poses[p.id]
 const seq=poses[k],s=sin(tick*.092+(j?0:1.9)),u=t/max(1,dur)
 let a=base.slice(),giro=0,queda=0,chao=null
 if(usaCetro(k)||k==='salto'||k==='aereo'||k==='especial'||k==='devolucao')return {a,giro,queda,chao}
 if(seq){
  a=desenho(seq,max(0,t-1),dur)
  // O punho ainda viaja no último quadro antes da colisão.
  if(p.distContato&&['direto','ganchoAlto','gancho','baixo'].includes(k)){
   const impulso=sat((p.distContato-218)/77)*ease((dur-t)/9)
   a[1]+=.21*impulso;a[3]+=7*impulso
   if(k==='ganchoAlto'){a[7]-=4*impulso;a[8]-=12*impulso}
   if(k==='direto'||k==='ganchoAlto')a[12]+=.18*impulso
  }
  if(k==='direto'||k==='ganchoAlto'){
   // A escápula avança por fora da costela. O esterno mantém a
   // diagonal de câmera enquanto o quadril conduz o giro.
   const alto=k==='ganchoAlto',pico=alto?10:9
   const dispara=ease((t-5)/(pico-5)),volta=ease((t-15)/8)
   a[4]=(-58+26*dispara)*(1-volta)-32*volta
   a[6]+=(8-11*sat(((p.distContato||0)-218)/77))*dispara*(1-volta)
   if(!alto){a[7]-=6*dispara*(1-volta);a[8]-=7*dispara*(1-volta)}
   a[1]-=(alto?.16:.063)*dispara*(1-volta)
   a[9]+=27*dispara*(1-volta);a[10]+=42*dispara*(1-volta)
  }
  if(k==='ascensao'&&p.contato&&!p.contato.noAr){
   const recuo=ease((18-t)/6)
   a[7]-=24*recuo;a[8]-=18*recuo;a[15]*=1-recuo
  }
 }else if(k==='dash'){
  const dist=158,fase=(p.passada/dist%2+2)%2
  const pe=x=>x<1?[(.5-x)*dist/170,0]:[(ease(x-1)-.5)*dist/170,sin((x-1)*PI)*.34]
  const r=pe(fase),l=pe((fase+1)%2),braco=cos(fase*PI)*47
  a=[0,0,(j?.94:1.12)-.055*cos(2*PI*fase),39,(j?-14:12)+braco*.7,2,braco*.15,
   (j?-62:-53)-braco,(j?31:5)-braco*.74,-64+braco,38+braco*.78,...r,...l,j?0:.035+.04*s]
 }else if(['defesa','bloqueio','agachado','pouso'].includes(k)){
  const baixo=p.abaixado||k==='pouso',h=k==='bloqueio'?1-ease(u):0
  a=[0,-.09-.15*h,(baixo?(j?.55:.68):(j?.85:1.06))-.09*h,(baixo?38:j?21:9)-h*26,j?-14:24,12-16*h,7,
    j?-24:-42,j?87:46,j?-41:-26,73,j?-.46:.44,0,j?.45:-.46,0,0]
  if(k==='bloqueio'&&p.atingidoPor==='direto'){
   a[7]=-72;a[8]=60;a[9]=-13;a[10]=58
  }
  if(k==='bloqueio'&&['ascensao','gancho','ganchoAlto'].includes(p.atingidoPor)){
   a[9]=5;a[10]=82;a[7]=-3;a[8]=69
  }
  if(k==='bloqueio'&&p.atingidoPor===(j?'cometa':'especial')){
   const n=p.ordem-1,forca=[.72,.88,.81,1.13][n],lado=[1,-1,.7,-.8][n]
   const impacto=atraso=>ease((t+1-atraso)/3)*(1-ease((t-4-atraso)/6))*forca
   const pulso=impacto(0),ombro=impacto(1),joelho=impacto(3),cabeca=impacto(2)
   a=[0,-.05-.018*n-.15*ombro,(j?.91:1.06)-.022*n-.14*joelho,
    (j?19:11)+11*joelho-34*ombro,(j?-26:21)+lado*23*ombro,9-26*cabeca,lado*(4+15*ombro),
    (j?-16:-41)-22*pulso+9*lado,(j?76:47)+24*pulso,(j?-30:-18)-14*ombro-8*lado,
    63+21*pulso,j?-.43:.38,0,j?.41:-.43,0,0]
  }
  if(k==='agachado'||k==='pouso'){a[7]=-78;a[8]=13;a[9]=-38;a[10]=43}
 }else if(k==='pulo'){
  const subindo=p.vy>0
  a=j?[0,0,.95,subindo?19:36,-34,24,9,-119,-38,12,61,-.56,.26,.37,subindo?.52:.27,0]:
      [0,0,1.09,-19,27,12,-12,47,71,-139,-89,.39,.48,-.34,.15,.03]
  if(!j){
   const arco=atraso=>sin(PI*sat((t-atraso)/32))
   const estica=ease((t-19)/16)
   a=[0,.09*arco(1),1.03,-28+46*estica,32-47*arco(0),-21+51*arco(5),-16+28*estica,
    -22+96*arco(2),12+92*arco(5),-94-51*arco(4)+64*estica,-24-76*arco(7),
    .31+.22*arco(0),.08+.57*arco(0),-.31-.18*arco(3),.08+.21*arco(6),0]
  }
 }else if(k==='entrada'){
  const h=ease((t-52)/33)
  a=mix(j?[0,-.12,.75,42,-49,36-43*ease(t/38),11,-99,-49,-37,11,-.46,0,.51,0,0]:
    [0,0,1.17,-13,46,-23+25*ease(t/46),-13,61,83,-131,-104,.29,.29,-.24,.03,0],base,h)
  if(j)a[8]+=102*sin(PI*ease(t/63))
  giro=j?-27*(1-h):36*(1-h)
 }else if(k==='vitoria'){
  const h=ease((t-4)/19)
  a=mix(base,j?[0,.09,.98,-14,-48,-15,-13,61,89,-110,4,-.34,0,.46,0,0]:
    [0,0,1.19,-13,40,-21,-9,38,75,-145,-158,.3,0,-.3,0,0],h)
  const pulso=d=>h*sin((tick-d)*.115)
  a[1]+=.074*pulso(0);a[2]+=.042*pulso(1)
  a[3]+=7*pulso(2);a[4]+=9*pulso(3);a[5]+=10*pulso(6)
  a[7]+=12*pulso(4);a[8]+=14*pulso(7);a[9]-=12*pulso(5);a[10]+=18*pulso(8)
  giro=0
 }else if(k==='surpresa'){
  const recuo=d=>ease((t-d)/9)*(1-ease((t-d-13)/26))
  const olha=ease((t-21)/16)*(1-ease((t-49)/23))
  a=[0,-.045-.17*recuo(0)+.09*s,1.04+.08*recuo(2)+.045*s,8-37*recuo(0)+7*s,
     21-36*olha,-6-29*recuo(3)+29*olha,6+11*recuo(2),-69+38*recuo(1),-21+52*recuo(5),
     -59+83*recuo(2)+14*s,14+41*recuo(6)-18*s,.37,.19*recuo(1),-.43,0,0]
 }else if(k==='quebra'){
  a=[0,-.1+.11*sin(t*.19),j?.7:.86,47+18*sin(t*.22),30*cos(t*.2),56+15*cos(t*.3),13*s,-99,-68,-114,-76,-.39,0,.43,0,0]
 }else if(k==='agarrado'){
  const h=sat((t-4)/6),solta=ease((t-14)/5)
  a=mix([0,0,.89,16,3,22,2,-113,-87,-119,-85,-.26,0,-.33,0,0],
    [0,0,1.14,-10,2,-37,-5,-157,-162,-171,-158,-.34,.21,-.44,.29,0],h)
  queda=-88*h+15*solta
  a[11]=a[13]=-.32-.46*sin(PI*h)+.22*solta
  a[12]=a[14]=.17*h+.11*solta
 }else if(k==='caido'||k==='levantar'||k==='nocaute'&&p.pousou){
  ;({a,queda,chao}=apoio(p,base))
 }else if(k==='dano'||k==='quique'||k==='nocaute'){
  if(p.voo||k!=='dano')({a,queda}=voo(p))
  else{
   const multi=['especial','cometa'].includes(p.atingidoPor)
   const volta=multi?(p.ordem===3?14:9):dur
   const segura=p.contra?12:p.atingidoPor==='chuva'?8:4
   a=mix(impacto(p),base,ease((t-segura)/max(1,volta-segura))*(multi?.7:1))
   if(p.contra){
    const cede=ease((t-1)/8),voltaPe=ease((t-8)/14)
    a[1]-=.095*cede*(1-voltaPe)
    a[2]-=.14*cede*(1-voltaPe)
    a[3]+=((j?8:3)-a[3])*cede*.81
    a[5]+=(4-a[5])*ease((t-4)/10)*.8
    a[12]*=1-cede;a[14]*=1-cede
   }
  }
 }
 if(k==='agarrao'&&(p.preso||p.acertou)&&t>=7&&t<=25){
  const u=sat((t-10)/6),v=ease((t-20)/5)
  a=mix(mix([0,.11,.63,29,-5,-4,2,-21,16,-2,34,-.45,0,.49,0,0],
   [0,-.08,1.02,-16,-31,-39,-3,68,79,48,81,-.32,0,.37,0,0],u),
   [0,.19,.78,36,-17,0,-6,23,38,32,41,-.53,0,.57,0,0],v)
  const [torce,suspende]=({11:[10,5],12:[23,11],13:[12,8],14:[-2,4],23:[10,6],24:[15,11],25:[4,15]})[t]||[0,0]
  a[4]-=torce;a[6]+=suspende
 }
 if(chao)return {a,giro,queda,chao}
 a[3]+=1.35*s;a[5]+=2.1*sin(tick*.105);a[7]+=1.6*s;a[9]-=1.9*s
 return {a,giro,queda}
}
export function bind(model,id,motion,apoiarCetro){
 const actor=new T.Group(),rest=new T.Group(),all={}
 actor.add(rest);rest.add(model);model.rotation.y=-PI/2;model.updateMatrixWorld(true)
 model.traverse(o=>{if(o.isBone)all[o.name.replace('mixamorig','').replace(':','')]=o})
 const order=motion.names,bones=order.map(k=>all[k]),scale=id==='j'?1.99:2.19
 const paiQ=Q(),paiPos=V(),paiEscala=V()
 const zero=bones.map(b=>b.getWorldQuaternion(Q())),base=bones.map(b=>b.getWorldPosition(V()).multiplyScalar(scale))
 const links=order.map((name,i)=>{
  const m=name.match(/^(Left|Right)(.*)$/),end=m&&next[m[2]]?order.indexOf(m[1]+next[m[2]]):-1
  if(end<0)return null
  const vec=base[end].clone().sub(base[i]),len=vec.length()
  return {end,vec:vec.normalize(),len}
 })
 const anatomia=prepararAnatomia(id,all,motion.capturas,prepararDobras(all),apoiarCetro,p=>ancorarRetorno(actor,p))
 const passo=prepararPassada(id,zero,links,base,actor,all)
 const comporPeso=prepararPeso(base,zero,links,order,all,actor)
 const captura=prepararCaptura(motion,all,id,base,zero,links)
 const plantar=prepararApoio(all,actor,zero,order)
 const resolverMaos=prepararMaos(all,order,zero,links,id)
 actor.scale.setScalar(scale)
 const rede=id==='j'?redeEspecial(actor,all):null
 const memoria=[all.RightHand,all.RightForeArm,all.RightArm,all.LeftArm].map(b=>({b,q:Q()}))
 let partida=0,lastTick=-1,lastState='',lastT=-1,rotacao=0,antes=null,origem=null,inicio=0
 function aplicar(p,tick,distancia){
  const k=p.estado,t=p.t
  if(tick===lastTick&&k===lastState&&lastT===t)return
  const reset=tick<lastTick||lastTick<0,dt=reset?1:tick-lastTick
  if(!reset&&lastState===k&&lastT===t&&t>0&&p.dur){
   lastTick=tick
   return
  }
  if(reset){antes=origem=null;lastState='';rotacao=p.dir*90}
  const desenhoAtual=postura(p,motion.poses,tick)
  let {a,queda,giro,chao}=desenhoAtual
  if(lastState!==k){
   partida=p.x;origem=antes;inicio=tick
   if(['dano','quebra','agarrado','caido','levantar','nocaute','quique','bloqueio'].includes(k))origem=null
  }
  if(origem){
   const blend=ease((tick-inicio+1)/(k==='base'?5:3))
   a=mix(origem,a,blend)
   if(blend===1)origem=null
  }
  antes=a;lastTick=tick;lastState=k;lastT=t
  const [,z,altura,lean,yaw,face,roll,armR,foreR,armL,foreL,rz,ry,lz,ly,lift]=a
  const gate=(a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))
  const qs=zero.map(q=>q.clone())
  const orientar=(i,q)=>qs[i].premultiply(q)
  const corpo=(peso)=>rot(X,lean*peso).multiply(rot(Y,yaw*peso)).multiply(rot(Z,roll*peso))
  const pelve=corpo(.42),peito=corpo(1)
  orientar(0,pelve);orientar(1,corpo(.6));orientar(2,corpo(.82));orientar(3,peito)
  const rosto=chao?-p.dir*(77-46*chao.rola-24*chao.ajoelha):p.atingidoPor==='ascensao'&&k==='dano'?-43*p.dir*(1-ease((t-7)/9)):yaw*.29+(id==='j'?-8:8)
  orientar(4,chao?rot(X,face).multiply(rot(Y,rosto*.85)):corpo(.65));orientar(5,rot(X,face).multiply(rot(Y,rosto)).multiply(rot(Z,roll*.33)))
  const pernas=[]
  let h=altura
  for(const [lado,s,br,an,pz,py] of [['Right',-1,armR,foreR,rz,ry],['Left',1,armL,foreL,lz,ly]]){
   const i=order.indexOf(lado+'Arm'),l=order.indexOf(lado+'UpLeg')
   orientar(i-1,peito)
   if(s===-1&&(k==='direto'||k==='ganchoAlto'))qs[i-1].premultiply(rot(Y,31*gate(5,9,15,21)))
   // O cotovelo se afasta da costela na guarda e fecha a linha no soco.
   const preso=k==='dano'&&(p.atingidoPor==='tarrafa'||p.atingidoPor==='especial'&&p.ordem<4)
   const abre=preso?.11:.12+.49*sat(abs(br)/83)
   const vetor=(ang,lateral)=>V(s*lateral,sin(ang*rad),cos(ang*rad)).normalize()
   const mirar=(i,v)=>orientar(i,Q().setFromUnitVectors(links[i].vec,v))
   mirar(i,vetor(br,abre));mirar(i+1,vetor(an,-.26*abre))
   const coxa=base[l].clone().sub(base[0]).applyQuaternion(pelve)
   const alvo=V(s*(.22+.09*sat(abs(pz))),.14+py,pz-z).sub(coxa)
   const L=links[l].len,M=links[l+1].len,raio=L+M-.002
   if(!chao&&py<.16)h=min(h,alvo.y+sqrt(max(.09,raio**2-alvo.x**2-alvo.z**2)))
   pernas.push({s,l,alvo,L,M,raio,py,mirar})
  }
  // Cinemática inversa de dois segmentos, com polos para fora e tornozelos
  // plantados. O quadril cede antes de forçar o comprimento da tíbia.
  for(const {s,l,alvo,L,M,raio,py,mirar} of pernas){
   alvo.y-=h
   const d=max(.09,min(raio,alvo.length())),eixo=alvo.normalize()
   const proj=(L*L+d*d-M*M)/(2*d)
   const joelho=V(s*.42,.39,1).projectOnPlane(eixo).normalize().multiplyScalar(sqrt(max(0,L*L-proj*proj))).addScaledVector(eixo,proj)
   mirar(l,joelho.clone().normalize());mirar(l+1,eixo.multiplyScalar(d).sub(joelho).normalize())
   const pe=rot(Y,s*(py>.2?5:19)).multiply(rot(X,py>.2?12:0))
   orientar(l+2,pe);orientar(l+3,pe)
  }
  if(k==='agarrado'||p.atingidoPor==='agarrao'&&(k==='dano'||k==='nocaute')&&t<7){
   const pega=k==='agarrado',fase=pega?max(0,min(6,t-4)):6,solta=pega?ease((t-14)/5):1
   const volta=pega?0:ease((t-1)/6)
   const cima=[-19,3,9,15,33,75,94][fase]-10*solta
   const baixo=[-6,4,0,-7,-7,43,59][fase]+6*solta
   for(const {l,s,mirar} of pernas){
    const lateral=[.11,.06,.184,.18,.067,.439,.18][fase]
    const vetor=(a,b)=>V(s*b,-cos(a*rad),sin(a*rad)).normalize().applyQuaternion(rot(X,-queda))
    const anterior=qs[l].clone(),canela=qs[l+1].clone()
    mirar(l,vetor(cima+s*1.3,lateral));mirar(l+1,vetor(baixo-s*2.5,lateral*.42))
    qs[l].slerp(anterior,volta);qs[l+1].slerp(canela,volta)
   }
  }
  if(chao){
   const {idade,rola,ajoelha,sobe,fim}=chao,j=id==='j'
   const solo=rot(X,queda),inverso=solo.clone().invert()
   const art=(i,q)=>base[i].clone().sub(base[0]).applyQuaternion(q)
   const offset=(a,b,q)=>base[b].clone().sub(base[a]).applyQuaternion(q)
   const alturaSolo=(j?.21:.215)*(1-rola)+altura*rola+lift
   h=alturaSolo-lift
   const inicia=1-ease((idade-2)/8),cai=1-ease((idade-5)/7)
   // Alvos no referencial do chão, independentes da rotação da coluna.
   function dobrar(i,alvo,polo){
    const L=links[i].len,M=links[i+1].len,d=min(L+M-.001,max(j&&i===18?.165:.052,alvo.length()))
    const eixo=alvo.normalize(),a=(L*L+d*d-M*M)/(2*d)
    const junta=polo.projectOnPlane(eixo).normalize().multiplyScalar(sqrt(max(0,L*L-a*a))).addScaledVector(eixo,a)
    for(const [n,v] of [[i,junta],[i+1,eixo.multiplyScalar(d).sub(junta)]]){
     const q=Q().setFromUnitVectors(links[n].vec,v.clone().applyQuaternion(inverso).normalize()).multiply(zero[n])
     qs[n].slerp(q,1-fim)
    }
    return junta
   }
   for(const {s,l} of pernas){
    const i=l-3,frente=j?s===1:s===-1
    const coxa=art(l,pelve).applyQuaternion(solo),centro=V(0,alturaSolo,z)
    const tornozelo=V(s*(frente?.28:.34),.122+(frente?.34*inicia:.27*cai),frente?(j?.31:.27):(j?.91:1.065))
     .lerp(V(s*.29,.14,frente?.45:.1),rola).lerp(V(s*.25,.14,s===-1?rz:lz),ajoelha)
    const polo=V(s*.24,1,.14).lerp(V(s*.56,.61,1),rola)
    if(!frente&&j){
     // A canela recolhe por dentro do cotovelo. O joelho desce
     // pelo lado de fora enquanto o tornozelo cruza sob a coxa.
     tornozelo.x=-.31+.26*sin(PI*ajoelha)
     tornozelo.z+=.18*rola*(1-ajoelha)-.17*sin(PI*ajoelha)
     tornozelo.y+=.095*ajoelha*(1-sobe)
     polo.lerp(V(-1,.51,.56),rola).lerp(V(-.57,-1,.36),ease((ajoelha-.4)/.6)).lerp(V(-.38,.23,1),sobe)
    }else if(!frente)polo.lerp(V(s*.24,-1,.3),ajoelha*(1-sobe))
    const joelho=dobrar(l,tornozelo.sub(centro).sub(coxa),polo).add(coxa).add(centro)
    const pe=rot(Y,s*(frente?17:39)).multiply(rot(X,(-56+25*Number(frente))*(1-rola)+(!frente?36:0)*ajoelha*(1-sobe)))
    const local=inverso.clone().multiply(pe)
    for(const n of [l+2,l+3])qs[n].slerp(local.clone().multiply(zero[n]),1-fim)
    const ombro=art(1,pelve).add(offset(1,2,corpo(.6))).add(offset(2,3,corpo(.82))).add(offset(3,i,peito)).applyQuaternion(solo).add(centro)
    const aberto=frente
    const mao=aberto?V(s*.78,.102+.29*cai,-.22):V(s*.045,.485+.18*inicia,-.21)
    mao.lerp(aberto?V(s*.33,.38,.28):V(s*.4,.075,-.045),rola)
    const suporte=j?joelho.clone().add(V(.05,.127,-.12)):V(-.25,.255,.42)
    mao.lerp(aberto?suporte:V(s*.39,j?.285:.16,.31),ajoelha)
    if(j&&!frente){
     const retira=sin(PI*ajoelha)
     mao.y+=.23*retira
     mao.x-=.23*retira
    }
    mao.lerp(aberto?V(s*.35,j?.61:.59,.55):V(s*.51,.59,-.34),sobe)
    dobrar(i,mao.sub(ombro),V(s*.65,-.29,.21).lerp(V(s*.32,.24,-.71),ajoelha))
   }
  }
  if(k==='agarrao'&&p.preso){
   const i=order.indexOf('RightShoulder')
   qs[i].premultiply(rot(Y,28*gate(10,12,12,14)+22*gate(21,24,24,25)))
  }
  const tombado=sat(-queda/85)
  const captada=captura.aplicar(p,tick,qs,V(0,chao?h:h*(1-tombado)+.193*tombado,z),dt,reset,queda)
  const gesto=prepararGesto(captada.centro,qs,zero,links,base)
  passo.aplicar(p,tick,gesto,captada,reset)
  if(!chao&&!queda)atuar(p,gesto,captada,tick)
  if(chao&&id==='d'){
   const g=prepararGesto(captada.centro,qs,zero,links,base)
   const solo=rot(X,queda),inversa=solo.clone().invert()
   for(const q of qs)q.premultiply(solo)
   captada.cetro=erguerRei(p,g,captada.centro)
   if(captada.cetro)captada.cetro.eixo.applyQuaternion(inversa)
   for(const q of qs)q.premultiply(inversa)
   captada.apoio=true
  }
  const avanco=(p.x-partida)*p.dir/170
  if(k==='devolucao'||k==='especial'){
   const g=prepararGesto(captada.centro,qs,zero,links,base)
   if(k==='especial'&&t<=15){
    lancar(t*16/15,captada.centro,captada.globais,captada.indice,zero,links)
    for(let i=0;i<order.length;i++)qs[i].copy(captada.globais[captada.indice[i]])
    captada.centro.z+=.27*ease((t-7)/8)
   }else{
    const giroRede=puxar(p,g)
    giro=giroRede.ang;captada.centro.x=giroRede.x
   }
   baseRede(p,g,captada.centro,avanco,giro)
   captada.apoio=true
  }
  if(k==='salto'||k==='aereo')chutar(p,prepararGesto(captada.centro,qs,zero,links,base),captada)
  // Os clipes de varredura e antiaéreo têm translação residual na
  // recuperação. Recolhe a raiz antes de passar os apoios à guarda.
  if(k==='ascensao'||k==='rasteira'){
   const volta=ease((t-(p.dur-14))/13)
   captada.centro.lerp(V(0,id==='j'?.89:1.073,0),volta)
   if(k==='ascensao'&&volta){
    gesto.perna(10,V(.235,.141,.338),V(.69,.1,1),0,5,volta)
    gesto.perna(18,V(-.235,.141,-.338),V(-.69,.1,1),0,-28,volta)
   }
  }
  if(k==='rasteira'){
   const g=prepararGesto(captada.centro,qs,zero,links,base)
   const bate=gate(5,13,21,29),volta=ease((t-23)/15)
   g.braco(7,-38+19*bate,28+20*bate,.48,-.11)
   g.orientar(20,rot(Y,-12).multiply(rot(X,-21)),bate)
   g.orientar(21,rot(Y,-12).multiply(rot(X,-21)),bate)
   if(volta){
    g.perna(18,V(-.28,.143+.14*sin(PI*volta),.48-.95*volta),V(-.66,.24,1),0,-23,volta)
    g.perna(10,V(.25,.143+.07*sin(PI*volta),-.29+.74*volta),V(.69,.27,1),0,14,volta)
   }
   // Inclinar a coluna sobre o apoio deixa o cotovelo dobrar e a
   // base da palma tocar a areia dentro da amplitude do punho.
   const inclina=gate(7,13,21,27)
   for(const i of [1,2,3,6,14])qs[i].premultiply(rot(X,(-22-1.36*max(0,t-14))*inclina))
  }
  // A manga acompanha a elevação da escápula. O punho descreve
  // um arco ao lado da cabeça sem esticar o braço na vertical.
  const apontar=(i,x,y,z,w)=>qs[i].slerp(Q().setFromUnitVectors(links[i].vec,V(x,y,z).normalize()).multiply(zero[i]),w)
  if(id==='j'&&(k==='dash'||k==='pulo')){
   // A mão livre desce pela lateral da costela durante a impulsão.
   const impulso=k==='dash'?ease((t-10)/5):1-ease((t-4)/7)
   apontar(7,.54,-.88,-.31,impulso)
   apontar(8,.28,.48,.91,impulso)
  }
  if(k==='vitoria'&&id==='j'){
   const sobe=ease((t-5)/15),impulso=sin(PI*ease((t-8)/19)),arco=sin((t-5)*.115)
   apontar(14,-.52,.33+.07*arco,-.66,sobe)
   apontar(15,-.68,.41+.39*impulso+.18*arco,-.51+.19*impulso,sobe)
   apontar(16,.14+.15*sin((t-9)*.115),1,.21+.38*impulso,ease((t-3)/15))
  }
  if(id==='d'&&k==='dano'&&p.voo&&p.atingidoPor!=='agarrao'){
   // Afasta o cabo já no contato. A mão sai pelo lado de fora
   // da cabeça enquanto a escápula acompanha a queda.
   const peso=.23+.77*ease((t-1)/7)
   apontar(15,-.78,.66,.67,peso)
   apontar(16,-.72,.14,.93,peso)
  }
  if(k==='baixo'){
   const avanca=gate(4,8,11,15)
   qs[14].premultiply(rot(Y,25*avanca))
  }
  const peso=comporPeso(p,qs,captada,reset,queda)
  if(peso){queda=0;chao=null}
  resolverMaos(qs,k,gate,dt,reset,p,tick,captada)
  captura.finalizar(p,tick,qs,captada,reset)
  passo.plantar(captada,qs,gesto)
  if(k==='rasteira'&&t>8&&t<14){
   // O calcanhar contorna a bacia por fora. O apoio da mão libera a
   // perna para abrir rente à areia sem cruzar o eixo do quadril.
   const u=ease((t-6)/8),arco=sin(PI*u)
   gesto.perna(18,V(-.31-.2*arco+.1*u,.157+.07*arco,-.19+.98*u),
    V(-.93,.26,1),-18*u,-32+20*u,gate(8,10,13,14))
  }
  rotacao+=(p.dir*90-rotacao)*min(1,dt*.5)
  actor.rotation.y=(rotacao+p.dir*giro)*rad
  actor.position.set((p.x-900)/170,0,0)
  rest.quaternion.copy(rot(X,queda))
  rest.position.copy(base[0]).applyQuaternion(rest.quaternion).multiplyScalar(-1)
  const centro=captada.centro
  // À queima-roupa, carrega sobre a perna traseira até o último passo.
  // A mão continua no cabo. São os quadris que encurtam o alcance.
  if(k==='estoca'||k==='gancho'){
   const curto=ease((355-distancia)/155)
   centro.z-=curto*(k==='estoca'?.34*gate(7,16,19,22):.17*gate(2,8,12,15))
  }
  // No gancho alto o pé livre já sobe na reação. O impulso da
  // captura não pode somar altura a uma perna de apoio no chão.
  const noChao=captada.apoio&&k==='dano'&&p.atingidoPor==='ganchoAlto'&&!p.voo
  if(!peso)centro.y+=p.y/170+(captada.passos||noChao?0:lift)
  rest.position.add(centro).divideScalar(scale)
  // A lista de pose está ordenada do quadril para as pontas. Cada
  // pai já foi atualizado quando o filho precisa da rotação global.
  bones[0].parent.updateWorldMatrix(true,false)
  const raiz=actor.quaternion.clone().multiply(rest.quaternion)
  for(let i=0;i<bones.length;i++){
   const b=bones[i]
   b.parent.matrixWorld.decompose(paiPos,paiQ,paiEscala)
   b.quaternion.copy(paiQ.invert()).multiply(raiz).multiply(qs[i])
   b.updateWorldMatrix(false,false)
  }
  actor.updateMatrixWorld(true)
  if(peso){
   apararSolo(p,all,actor)
   actor.userData.pega=0
   for(const m of memoria)m.q.copy(m.b.quaternion)
   return true
  }
  if(!captada.altura&&!captada.apoio&&!captada.cetro&&k!=='tarrafa'&&!chao&&!queda&&!p.y&&!lift&&k!=='bloqueio'&&k!=='dano'&&k!=='agarrado'&&!(k==='agarrao'&&t>=7&&t<=25)){
   const piso=min(...['Left','Right'].flatMap(n=>[all[n+'ToeBase'].matrixWorld.elements[13]-.055,all[n+'Foot'].matrixWorld.elements[13]-.13]))
   actor.position.y-=piso;actor.updateMatrixWorld(true)
  }
  if(chao&&chao.rola&&id==='j'||queda&&k==='dano'&&t<4){
   const piso=min(...['LeftToeBase','RightToeBase'].map(n=>all[n].matrixWorld.elements[13]-.055))
   if(piso<0||chao){actor.position.y-=piso;actor.updateMatrixWorld(true)}
  }
  // Apoios finais após o amortecimento das rotações. No ar preserva
  // o deslocamento vertical. Em terra retira o resíduo de altura do clipe.
  const assentar=captada.apoio&&!chao&&k!=='pulo'&&k!=='aereo'&&k!=='salto'||
    k==='rasteira'&&t>23||k==='dano'&&t>10&&!p.voo&&p.atingidoPor!=='agarrao'
  if(assentar&&!p.y&&(!lift||noChao)&&!queda){
   // O calcanhar da frente sustenta o terceiro puxão com a ponta erguida.
   const calcanhar=k==='especial'?.042*gate(33,39,54,61):0
   const piso=min(...['Left','Right'].flatMap(n=>[all[n+'ToeBase'].matrixWorld.elements[13]-.055,all[n+'Foot'].matrixWorld.elements[13]-.139+(n==='Left'?calcanhar:0)]))
   actor.position.y-=piso;actor.updateMatrixWorld(true)
  }
  // Retirar a ponta do pé da areia ao arrancar ou armar o chute.
  if(id==='j'&&k==='salto'&&t<7){
   const fundo=min(...['Left','Right'].map(n=>all[n+'ToeBase'].matrixWorld.elements[13]-.055))
   if(fundo<0){actor.position.y-=fundo;actor.updateMatrixWorld(true)}
  }
  // No antiaéreo a impulsão ocorre na animação, sem trocar
  // a caixa de contato do motor. O pé de apoio descreve um arco
  // balístico único, com decolagem e pouso no mesmo plano.
  if(k==='ascensao'){
   const arco=p.contato&&!p.contato.noAr?0:.0084*max(0,(t-9)*(25-t))
   const piso=min(...['Left','Right'].flatMap(n=>[all[n+'ToeBase'].matrixWorld.elements[13]-.055,all[n+'Foot'].matrixWorld.elements[13]-.14]))
   actor.position.y+=arco-piso;actor.updateMatrixWorld(true)
  }
  const palma=k==='rasteira'?gate(6,13,20,26):chao?(id==='j'?ease((chao.rola-.24)/.62)*(1-ease((chao.ajoelha-.26)/.56)):0):0
  apoiar(all,p,palma)
  actor.userData.pes=plantar(p,captada,reset)
  if(k==='tarrafa'||actor.userData.pes[0].fixo)captura.guardarApoios(actor.position.y,captada.passos&&centro)
  if(!chao&&!queda&&!(k==='agarrao'&&p.preso)&&k!=='agarrado')afastarBracos(all)
  actor.userData.pega=captada.cetro?.pega||0
  empunhar(all,p.dir,actor.userData.pega)
  for(const m of memoria){
   if(!reset&&(chao||k==='dano'&&t>1)){
    const solta=id==='j'&&k==='dano'&&p.atingidoPor==='gancho'&&t===2
    m.b.quaternion.copy(m.q.rotateTowards(m.b.quaternion,solta?.63:1.08))
    m.b.updateMatrixWorld(true)
   }
   m.q.copy(m.b.quaternion)
  }
  if(id==='j'&&(k==='rasteira'||chao&&chao.rola))liberarDedos(all)
  return true
 }
 const anim=juntar(motion,id,actor,all,aplicar,rede,anatomia)
 return {actor,all,anim}
}
