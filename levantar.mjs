// Sentar, recolher a perna direita, fincar o cetro e levantar.
// A idade é contínua na passagem de caído para levantar. No nocaute
// o gesto termina no primeiro apoio, com a mão livre da haste.
import {curva,rot,V,ease,rad} from './gesto.mjs'
const subida=[
 // tempo, avanço, altura, bacia, peito, cabeça, torção, tornozelo D e E, ângulo da haste
 [0,0,.21,-94,-94,-98,0,.37,.43,.91,.35,9],
 [4,0,.17,-90,-83,-71,4,.38,.24,.93,.19,11],
 [7,-.04,.18,-72,-53,-31,13,.36,.17,.82,.16,14],
 [10,-.11,.23,-44,-14,11,26,.21,.19,.52,.14,21],
 [12,-.13,.28,-26,6,24,32,-.03,.23,.43,.14,37],
 [14,-.1,.37,-9,34,31,26,-.39,.24,.43,.14,58],
 [16,-.07,.49,14,56,39,18,-.59,.206,.43,.14,74],
 [18,-.04,.5,13,57,40,16,-.59,.206,.43,.14,79],
 [20,.02,.58,14,49,36,13,-.59,.206,.43,.14,79],
 [22,.09,.75,12,42,31,12,-.57,.21,.43,.14,76],
 [24,.11,.92,9,33,24,14,-.46,.29,.43,.14,73],
 [26,.04,1.04,3,12,9,21,-.32,.19,.39,.14,83],
 [29,0,1.13,-3,-6,-7,28,-.33,.14,.34,.14,93]]
export function erguerRei(p,g,centro){
 const ko=p.estado==='nocaute',t=ko?p.t-p.pousou:p.estado==='caido'?p.t:15+p.t
 const [,z,h,quadril,peito,face,yaw,dz,dy,ez,ey,haste]=curva(subida,ko?Math.min(t,4):t)
 const senta=ko?0:ease((t-4)/7),ajoelha=ko?0:ease((t-10)/6),sobe=ko?0:ease((t-19)/8)
 const fim=ko?0:ease((t-23)/6),peso=ajoelha*(1-sobe),cai=ease((t-1)/9)
 const planta=ko?0:ease((t-18)/2)*(1-ease((t-20)/4))
 centro.set(0,ko?.183+.04*(1-cai):h-.048*planta,z)
 for(const [i,u] of [[0,0],[1,.38],[2,.74],[3,1],[6,1],[14,1]]){
  g.orientar(i,rot(quadril+(peito+8*planta-quadril)*u+(ko?7.7:0),yaw*(.4+.6*u),-5*senta+12*peso),.995)
 }
 g.orientar(4,rot((peito+face)*.5,yaw*.5))
 g.orientar(5,rot(face,yaw*.34+28*(1-senta)))
 const direita=V(-.32-.14*Math.sin(ajoelha*Math.PI),ko?.161+.22*(1-cai):dy,dz)
 const esquerda=V(.26,ko?.151+.18*(1-cai):ey,ez)
 const dobra=ease((t-9)/7)*(1-sobe)*(ko?0:1)
 const polo=V(-.43,1-senta,.17+senta).lerp(V(-1,-.62,.35),dobra)
 g.perna(18,direita,polo,-33*(1-senta)+49*dobra,-17-33*(1-senta))
 const joelho=g.perna(10,esquerda,V(.32,1-senta,.2+.8*senta),-47*(1-senta),18)
 const mao=V(.56,(ko?.128:.085)+.16*(1-cai),-.39)
 mao.lerp(V(.47,.092,-.29),senta)
 const busca=ko?0:ease((t-10)/5)
 // A palma carrega a parte de fora do joelho. Os dedos deixam
 // a coxa à medida que o peso passa para a bota.
 const solta=ease((t-22)/4)
 mao.lerp(joelho.clone().add(V(.116+.068*solta,.151+.129*solta,-.071)),busca)
 const ampara=busca*(1-solta)
 mao.y+=.09*Math.sin(Math.PI*busca)-.22*ampara
 mao.x+=.14*ampara
 mao.z-=.06*ampara
 g.pega(7,mao,V(.59,-.03-.51*senta,-.72))
 const cabo=V(-.74,.107+.29*(1-cai),-.03)
 if(ko){
  cabo.lerp(V(-.62,.089,.055),cai)
 }else{
  cabo.lerp(V(-.47,.39,.23),senta)
  cabo.lerp(V(-.39,.221,.59),ajoelha)
  cabo.y+=.145*Math.sin(ajoelha*Math.PI)
  // A ponta fica apoiada enquanto o joelho recebe o peso.
  cabo.lerp(V(-.44,.82,.63),ease((t-21)/6))
  cabo.y-=.04*ease((t-17)/3)*(1-ease((t-21)/4))
 }
 g.pega(15,cabo,V(-.36,-.45,-1))
 if(fim){g.braco(7,-88,32,.38,-.18,fim);g.braco(15,-58,3,.38,-.25,fim)}
 return ko?null:{eixo:V(-.09,Math.sin(haste*rad),Math.cos(haste*rad)).normalize(),pega:0,abre:.83}
}
