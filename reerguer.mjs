// Referência P-plevantar_1_1. O relógio começa no pouso e prossegue
// pela troca de estado. A sola esquerda e a palma direita têm alvos em
// espaço de palco. A perna recolhe por baixo da bacia antes de estender.
import {V,rot,curva,fase} from './curvas-peso.mjs'
const levantar=[
 // q    z    h    bacia, peito, cabeça, giro, inclinação lateral
 [ 0,  0, .203, -83,-77,-56, -6, 5],
 [ 4,  0, .211, -84,-88,-65, -7, 1],
 [ 7,-.03,.229, -80,-74,-45,-19,13],
 [10,-.07,.266, -68,-56,-34,-33,19],
 [13,-.09,.271, -49,-36,-18,-39,21],
 [16,-.08,.30, -38,-23, -3,-36,22],
 [18,-.06,.398, -25,-10,  6,-32,24],
 [20,-.02,.535,  -4,  9, 14,-27,25],
 [22, .02,.55,  13, 27, 18,-21,19],
 [24, .07,.622,  15, 36, 16,-17, 9],
 [26, .07,.806,  10, 27,  8,-21, 4],
 [28,  0, .936,   5, 13,  4,-32, 4],
 [29,  0, .940,   5, 12,  4,-32, 4]]
const recolhe=[
 // tempo, tornozelo, polo, inclinação e abertura do pé
 [ 4,-.36,.115, .82, -.62,1.16,.25, -61,-28],
 [ 8,-.35,.125, .73, -.74,1.04,.25, -52,-34],
 [11,-.29,.143, .57, -.94,.72,.48, -34,-40],
 [14,-.11,.150, .35, -.95,.36,.73,  -9,-49],
 [16, .04,.172, .14, -.78,.19,.91,   4,-58],
 [18, .02,.193,-.12, -.64,.00,.98,   6,-51],
 [20,-.13,.219,-.34, -.47,-.18,.92, 11,-43],
 [22,-.24,.248,-.52, -.36,-.23,.81, 25,-39],
 [24,-.26,.284,-.55, -.31,-.13,.69, 27,-33],
 [26,-.26,.221,-.54, -.34,-.07,.91, 18,-25],
 [28,-.26,.143,-.49, -.44,.29,1,    0,-18]]
const apoio=[
 // O braço abre ao lado do corpo. Há uma única fase de carga na mão,
 // que termina assim que o ombro começa a passar à frente do punho.
 [ 4,-.80,.456,-.180],
 [ 7,-.72,.228,-.222],
 [ 9,-.615,.112,-.270],
 [11,-.615,.112,-.270],
 [16,-.615,.112,-.270],
 [18,-.60,.181,-.255],
 [20,-.59,.330,-.207],
 [22,-.59,.463,-.120],
 [24,-.55,.646, .051],
 [26,-.48,1.01, .200],
 [28,-.43,1.25, .360],
 [29,-.43,1.29, .360]]
export function reerguer({idade:a,raiz,coluna,pe,ik,definir,ponto,qs,mirar,links,inv}){
 if(a<3)return
 const [z,h,bacia,peito,face,giro,lado]=curva(a,levantar)
 const rola=fase(a,3,11),retira=fase(a,19,25),guarda=fase(a,23,29)
 const anterior=qs.map(q=>q.clone()),origem=raiz.clone()
 raiz.set(-.064*rola*(1-retira),h,z)
 const inclina=fase(a,8,14)*(1-fase(a,17,24))
 coluna([bacia,giro*.53,lado*.61],[peito,giro-4*inclina,lado+10*inclina],[face,-48+37*fase(a,6,21),lado*.42],.065)
 const planta=fase(a,4,12)
 pe(10,.36-.11*planta,.14,.43+.056*planta,V(.62-.28*planta,1.16,.25+.64*planta),-24*(1-planta),28-12*planta)
 const [x,y,f,px,py,pz,ponta,abre]=curva(a,recolhe)
 pe(18,x,y,f,V(px,py,pz),ponta,abre)
 // A bacia sobe primeiro para abrir espaço para a canela.
 if(a>10&&a<25){
  const [knee,thigh,shin,ankle]=curva(a,[
   [10,.39, 44, 25,.14],
   [12,.38, 52, 52,.15],
   [14,.34, 55, 72,.165],
   [16,.29, 52, 89,.18],
   [18,.25, 48,108,.242],
   [19,.214, 48,121.5,.289],
   [20,.17, 52,130,.339],
   [21,.112, 60,140,.32],
   [22,.079, 76,155,.302],
   [23,.13, 90,160,.31],
   [24,.23,105,163,.27],
   [25,.30,115,170,.25]])
  const w=fase(a,10,13)*(1-fase(a,22,25))
  const [u,v]=[qs[18].clone(),qs[19].clone()]
  const direcao=(dy,ang,l)=>{
   const r=Math.sqrt(Math.max(.0001,l*l-dy*dy))
   return V(Math.sin(ang*Math.PI/180)*r,dy,Math.cos(ang*Math.PI/180)*r)
  }
  mirar(18,direcao(knee-ponto(18).y,-thigh,links[18].len))
  mirar(19,direcao(ankle-ponto(19).y,shin,links[19].len))
  qs[18].slerp(u,1-w);qs[19].slerp(v,1-w)
 }
 // O tórax afunda entre os ombros durante a carga. A elevação é
 // relativa às costelas e deixa a escápula avançar ao estender o braço.
 const torax=qs[3].clone().multiply(inv[3])
 const sustenta=fase(a,4,12)*(1-fase(a,16,24))
 const estende=fase(a,4,13)*(1-fase(a,16,26))
 definir(14,torax.clone().multiply(rot(0,5.5*sustenta,-10.8*sustenta)))
 definir(6,torax.multiply(rot(0,-6*estende,4*estende)))
 const mao=V(...curva(a,apoio))
 ik(15,mao,V(-.35,-.052,-1).lerp(V(-.79,-.33,-.82),fase(a,19,26)))
 const joelho=ponto(11)
 const livre=V(.64,.19,-.02).lerp(joelho.add(V(.056,.143,-.12)),fase(a,4,17))
 livre.y+=.24*Math.sin(Math.PI*fase(a,4,17))
 livre.lerp(V(.26,1.48,.62),guarda)
 ik(7,livre,V(.73,-.42,-.62))
 const entrada=fase(a,3,9)
 raiz.lerp(origem,1-entrada)
 qs.forEach((q,i)=>q.slerp(anterior[i],1-entrada))
}
