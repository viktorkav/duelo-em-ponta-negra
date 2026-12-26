// Referencial do lutador. O eixo Z aponta para o adversário.
// A bacia já acompanha o avanço físico do motor, de 43 px em 16 quadros.
import * as T from 'three'
const rad=Math.PI/180, V=(...a)=>new T.Vector3(...a)
const rot=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x*rad,y*rad,z*rad))
const sat=u=>Math.max(0,Math.min(1,u)),ease=u=>sat(u)**2*(3-2*sat(u))
// t, avanço relativo, altura, inclinação, giro da bacia, giro do peito,
// desnível, braço e antebraço de cada lado (zero para baixo), abertura lateral.
const arcos=[
 [0, .04,.93, 12,-21,-33,  3,  12,126, 52,129, .38,-.23,.21,-.12],
 [3,-.05,.84,  3,-34,-54,  9, -36, 21, 29,121, .37,-.15,.42,-.85],
 [7,-.12,.72, 13,-43,-68, 13, -58,-31, 34,200, .34,-.04,.03,-1.13],
 [9,-.13,.68, 18,-29,-66, 10, -60,-34, 32,204, .35,-.03,.03,-1.1],
 [10,-.12,.69,21,-13,-57,  6, -52,-31, 37,187, .52, .02,.07,-1.12],
 [11,-.13,.74,24,  0,-41,  1, -31,-14, 45,138, .63, .04,.27,-.87],
 [12,-.17,.79, 21, -5,-21, -6,   1, 21, 51,104, .49,-.22,.21,-.53],
 [14,-.12,.81,33, -7,  1,-10,  55, 87, 62, 98, .04,-.32,-.07,-.32],
 [16, -.105,.84,37, -4,  7,  3,  76, 98, 88,108,-.11,-.36,-.09,-.39],
 [19, -.08,.805,40, -6,  9,  7,  81,105, 92,116,-.11,-.36,-.09,-.39],
 [26, -.092,.77, 31, -4,  3,  2,  69, 92, 81,105,-.08,-.39,-.03,-.37],
 [30,-.15,.8, 22,-10,  0, -5,  61, 96, 60,105, .03,-.44,.09,-.43],
 [35,-.25,.82, 3,-23,-23,  1,  -7, 97, 24,123, .28,-.32,.28,-.51],
 [39,-.15,.88,-6,-34,-42,  8, -35, 90, 13,122, .41,-.21,.32,-.43],
 [44,.011,.93, 5,-25,-36,  5,  -9,111, 42,126, .43,-.23,.24,-.23],
 [48, .03,.93,12,-21,-33,  3,  12,126, 52,129, .38,-.23,.21,-.12]
]
function curva(t){
 let i=1
 while(i<arcos.length-1&&t>arcos[i][0])i++
 const a=arcos[i-1],b=arcos[i],u=sat((t-a[0])/(b[0]-a[0]))
 return a.map((x,j)=>T.MathUtils.lerp(x,b[j],.52*u+.48*ease(u)))
}
export function lancar(t,centro,globais,indices,zero,links){
 const [,z,h,lean,pelve,peito,roll,r,f,l,g,rx,fx,lx,gx]=curva(t)
 const peso=.92
 centro.lerp(V(0,h,z),.96)
 // Preserva a torção da captura e corrige a direção do segmento.
 const alinhar=(i,alvo,u=peso)=>globais[indices[i]].slerp(alvo.multiply(zero[i]),u)
 alinhar(0,rot(lean*.32,pelve,roll*.23))
 for(const [i,u] of [[1,.46],[2,.74],[3,1]]){
  alinhar(i,rot(lean*u,T.MathUtils.lerp(pelve,peito,u),roll*u))
 }
 const queixo=ease((t-12)/4)*ease((34-t)/9)
 alinhar(4,rot(lean*.4,peito*.51,roll*.45))
 alinhar(5,rot(4-11*queixo,-14,roll*.18),.94)
 const ombros=ease((t-11)/5)*ease((35-t)/7)
 for(const [i,s,b,a,x,y] of [[7,1,l,g,lx,gx],[15,-1,r,f,rx,fx]]){
  alinhar(i-1,rot(lean,peito-s*17*ombros,roll+s*4*ombros))
  for(const [j,ang,lado] of [[i,b,x],[i+1,a,y]]){
   const alvo=V(s*lado,-Math.cos(ang*rad),Math.sin(ang*rad)).normalize()
   const q=new T.Quaternion().setFromUnitVectors(links[j].vec,alvo)
   alinhar(j,q,.96)
  }
 }
}
