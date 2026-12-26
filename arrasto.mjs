import {V,rot,curva,ease,rad} from './gesto.mjs'
// Devolução. Bacia, peito, olhar e mãos têm relógios diferentes.
// quadro, giro no palco, avanço, altura, inclinação, bacia, peito, desnível,
// queixo, olhar, afastamento lateral das mãos, altura e alcance desde o ombro.
const giro=[
 [0,0,.12,.79,34,0,6,5,-6,-12,0,.03,.54],
 [6,0,.01,.61,27,-22,-19,8,16,-16,-.08,-.21,.44],
 [12,0,.18,.71,38,-7,4,-6,6,-9,-.06,-.08,.63],
 [18,7,.29,.78,41,11,1,-8,3,14,-.08,-.05,.67],
 [21,35,.32,.74,26,16,-8,7,10,16,-.26,-.06,.61],
 [26,100,.29,.75,-9,14,-9,18,11,32,-.36,.01,.57],
 [32,166,.12,.69,-21,16,-8,14,5,26,-.28,.07,.59],
 [37,212,-.04,.67,-17,23,-20,12,-9,51,-.39,.11,.52],
 [41,252,-.13,.74,-12,27,-22,11,-11,65,-.44,.13,.45],
 [46,290,-.11,.76,2,25,-19,-8,8,51,-.49,-.09,.39],
 [49,321,.03,.71,14,21,-18,-11,7,31,-.38,-.19,.44],
 [51,345,.12,.73,28,12,-15,-7,1,11,-.26,-.07,.56],
 [53,360,.19,.76,40,-4,6,4,-7,-9,0,.06,.68],
 [56,360,.24,.72,45,-7,9,8,-9,-7,.04,.14,.69],
 [63,360,.22,.69,37,-12,0,5,-2,-12,.02,.01,.64],
 [71,360,.14,.77,24,-19,-12,-4,9,-14,-.08,-.21,.49],
 [78,360,-.09,.82,-6,-27,-41,6,6,-16,-.35,-.16,.23],
 [85,360,-.07,.89,4,-20,-36,6,3,-13,-.29,-.01,.22],
 [91,360,.01,.94,12,-17,-32,4,4,-13,-.22,0,.19]]
// Especial. A mão esquerda busca outro tramo enquanto a direita trava.
// Os dois últimos pares são altura e avanço de cada pulso a partir da axila.
const remadas=[
 [14,.18,.78,33,-8,1,3,-7,-.04,.59,.04,.62],
 [16,.19,.74,37,-8,4,6,-5,.02,.63,.07,.65],
 [18,.14,.71,31,-18,-19,7,3,.21,.38,.01,.65],
 [21,.08,.77,33,-11,-2,-4,3,-.07,.54,-.05,.67],
 [24,-.13,.71,19,-28,-8,-8,8,-.12,.51,-.11,.63],
 [27,-.22,.76,-19,-39,-42,12,-8,-.36,.23,-.32,.38],
 [29,-.26,.79,-11,-37,-39,8,0,-.37,.22,-.27,.41],
 [32,.04,.72,29,-14,-21,5,13,-.25,.32,.01,.64],
 [34,.12,.67,39,-12,-6,-6,8,-.09,.54,-.05,.67],
 [36,-.17,.62,11,-41,-19,-9,9,-.18,.46,-.19,.61],
 [38,-.26,.68,-27,-49,-52,16,-11,-.42,.16,-.39,.33],
 [40,-.25,.7,-18,-43,-46,14,-4,-.39,.18,-.34,.39],
 [44,.04,.56,39,-13,-5,-5,18,-.13,.48,-.13,.61],
 [47,.13,.62,42,-11,-2,-8,12,-.07,.55,-.07,.69],
 [50,-.17,.71,11,-44,-17,4,6,-.09,.53,-.07,.63],
 [52,-.34,.8,-19,-58,-47,9,-6,.11,.29,.12,.43],
 [54,-.27,.79,-32,-64,-72,11,-15,.28,-.01,.29,.32],
 [57,-.28,.74,-24,-58,-68,14,-9,.24,-.02,.25,.29],
 [62,-.24,.68,7,-46,-56,8,17,.05,.12,.13,.34],
 [68,-.14,.77,28,-31,-36,1,19,-.26,.21,-.15,.39],
 [74,-.01,.91,9,-21,-30,5,3,-.1,.24,-.02,.48],
 [78,0,.94,12,-17,-32,4,4,-.05,.18,.01,.44]]
export function puxar(p,g){
 const t=p.t-1,volta=p.estado==='devolucao'
 const [,ang,z,h,lean,pel,peito,roll,face,olhar,x,y,d]=curva(giro,t)
 const [,a,b,c,e,f,l,m,rh,rz,lh,lz]=curva(remadas,t)
 const inversa=rot(0,volta?-ang:0)
 const avanco=V(0,0,z).applyQuaternion(inversa)
 const resistencia=ease((t-41)/5)*ease((52-t)/4)
 if(volta)g.tronco(avanco.z,h,lean,pel,peito,roll,face,olhar,22)
 else{
  // Toma a última braçada com o peso atrás. O cabo fica esticado
  // antes de levar o cotovelo de volta, longe do bico da rede.
  const trava=ease((t-39)/4)*ease((53-t)/4)
  g.tronco(a-.31*trava-.26*resistencia,b,c-17*trava-29*resistencia,e,f,l,m,-13,18)
 }
 const meio=g.ombro(7).lerp(g.ombro(15),.5)
 for(const [i,s] of [[7,1],[15,-1]]){
  const direito=i===15
  let alvo
  if(volta){
   const abre=ease((t-51)/3)*(1-ease((t-62)/8))
   alvo=meio.clone().add(V(x+s*(.165+.105*abre),y+s*.026,d+s*.041))
  }else{
   const ombro=ease((t-49)/5)*(1-ease((t-58)/10))
   alvo=meio.clone().add(V(s*(.095+.059*ease((55-t)/9))-.18*ombro,direito?rh:lh,direito?rz:lz))
   // O cabo corre ao nível dos ombros na última puxada.
   alvo.y-=.29*ombro
   alvo.z+=.13*ombro
   alvo.z-=.16*ease((t-39)/4)*ease((53-t)/4)+.082*resistencia
   if(direito)alvo.add(V(-.16,.13,0).multiplyScalar(ease((t-16)/2)*(1-ease((t-18)/3))))
  }
  g.pega(i,alvo,V(s*.89,-1,-.72))
 }
 const solta=volta?ease((t-75)/14):ease((t-65)/13)
 if(solta){g.braco(15,-71,48,.42,-.11,solta);g.braco(7,-34,44,.33,-.13,solta)}
 return {ang:volta?ang:0,x:volta?avanco.x:0}
}
// Marcas de apoio no palco. Durante a volta, a sola esquerda pivota,
// a direita pousa e recebe o peso antes do último passo.
export function baseRede(p,g,centro,avanco,ang){
 const t=p.t-1,volta=p.estado==='devolucao',inv=rot(0,-ang)
 const arco=u=>Math.sin(Math.PI*u)
 for(const [i,s] of [[10,1],[18,-1]]){
  const frente=i===10
  let x=s*.26,y=.143,z=frente?.47:-.45,curvaPe=0,vira=frente?9:-44
  if(volta){
   const viraPe=ease((t-18)/17),entra=ease((t-34)/14)
   if(frente){
    x=.22-.51*viraPe+.51*entra
    z=.42-.35*viraPe+(.54+avanco)*entra
    y+=.175*arco(entra)
    vira=7-8*arco(entra)
    curvaPe=21*arco(viraPe)-18*arco(entra)
   }else{
    const voa=ease((t-15)/17),impulso=ease((t-39)/14),segue=ease((t-56)/13)
    x=-.28+.58*voa-.57*impulso
    z=-.45+.33*voa+(avanco-.32)*impulso+.14*segue
    y+=.215*arco(voa)+.13*arco(segue)
    curvaPe=52*ease((t-7)/11)*(1-voa)+47*impulso*(1-segue)
    // No segundo apoio o pé pivota com o joelho aberto e volta
    // à direção do lançamento quando a outra perna recebe o peso.
    const pivo=ease((t-33)/5)*ease((48-t)/6)
    vira=-42+36*ease((t-6)/11)-32*segue-15*pivo
   }
   const retorno=ease((t-(frente?71:77))/12)
   z+=(avanco+s*.45-z)*retorno;y+=.13*arco(retorno)
  }else{
   const passo=ease((t-5)/8),atras=ease((t-43)/8),retorna=ease((t-(frente?59:65))/12)
   z=frente?.44+(.033+avanco)*passo:-.44+avanco*passo-.29*atras
   z+=(avanco+s*.44-z)*retorna
   y+=.12*arco(retorna)+(frente?.11*arco(passo):.14*arco(atras))
   const estende=frente?0:passo*(1-ease((t-21)/5))+ease((t-29)/4)*(1-ease((t-34)/4))+ease((t-40)/5)*(1-atras)
   curvaPe=48*estende;vira+=31*estende
   if(frente){
    const finca=ease((t-32)/6)*(1-ease((t-53)/7))
    z-=.30*finca
    y-=.05*finca
    curvaPe=-13*finca
   }
  }
  y+=.105*Math.sin(curvaPe*rad)
  const alvo=V(x,y,z-avanco).applyQuaternion(inv)
  const abre=volta?ease((t-14)/9)*ease((50-t)/9):0
  g.perna(i,alvo,V(s*(.53+.76*abre),.12,1),curvaPe,vira)
 }
}
