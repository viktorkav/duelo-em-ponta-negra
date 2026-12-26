// Correção da captura no referencial de Melchior. Z aponta para o rival.
// Os tempos são os do motor antes de incrementar t, inclusive nas quatro batidas.
// quadro, Z, altura, inclinação, bacia, peito, desnível, queixo,
// braço e antebraço direitos, cetro, braço e antebraço esquerdos, afastamentos.
// Ângulos no plano da luta, desde a horizontal até o teto.
import * as T from 'three'
const V=(...a)=>new T.Vector3(...a),rad=Math.PI/180
const rot=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x*rad,y*rad,z*rad))
const sat=u=>Math.max(0,Math.min(1,u)),ease=u=>sat(u)**2*(3-2*sat(u))
const guarda=[0,0,1.12,-6,13,28,-6,-8, -58,3,93,-88,32,.38,-.25]
const alto=[0,-.04,1.14,-9,0,-8,-9,-4, 48,104,184,50,113,.18,-.62]
const fundo=[0,.07,.79,48,9,6,4,17, -35,-37,11,-66,-19,.27,-.58]
const arcos={
 estoca:[
  [5,-.09,1.09,-5,-9,-12,-10,2, -21,4,41,-36,5,.30,-.50],
  [11,-.17,1.12,-10,-13,5,-12,-2, -14,7,8,-48,10,.66,-1.0],
  [15,-.11,1.13,-7,4,13,-10,-3, -34,1,3,-36,17,.81,-.92],
  [18,-.06,1.05,3,26,15,-13,-3, -27,-4,-2,-92,12,.92,-.95],
  [20,-.19,1.02,-3,18,18,-10,-2, -23,-7,-4,-116,-57,1.08,-1.16],
  [21,.15,.92,19,29,52,-8,0, 1,-4,5,-134,-101,.62,-1.14],
  [26,.17,.91,20,29,51,-8,0, 1,-4,13,-137,-105,.62,-1.14],
  [29,.17,.87,22,28,50,-9,1, 1,-5,4,-139,-107,.62,-1.14],
  [36,-.13,.94,5,19,15,4,4, -65,18,71,-121,-58,.43,-.3],
  [43,-.11,1.07,-8,13,18,0,-5, -77,24,114,-102,14,.52,-.23]],
 varrida:[
  [5,-.12,.91,8,-23,-29,-12,6, 28,87,151,30,95,.33,-.69],
  [9,-.15,.69,23,-24,-37,-14,12, 38,98,183,42,102,.09,-.83],
  [12,-.11,.62,33,-21,-51,-14,17, 9,56,129,19,73,.87,-.11],
  [14,-.05,.6,43,-9,-31,-7,16, -41,-12,42,-41,31,1.41,.6],
  [16,.07,.6,49,13,8,2,17, -59,-45,-10,-110,-47,1.25,.41],
  [17,.12,.59,51,26,33,4,19, -44,-59,-22,-134,-84,.81,-.11],
  [18,.14,.58,53,32,51,7,19, -40,-69,-26,-154,-124,.25,-.21],
  [21,.14,.58,49,39,68,9,17, -41,-72,-27,-174,-150,.15,-.39],
  [24,.07,.6,42,46,86,12,16, -68,-87,-26,-201,-163,.16,-.73],
  [28,-.04,.66,31,49,106,10,12, -113,-72,-12,-188,-141,.31,-.68],
  [32,-.11,.8,21,41,94,7,8, -120,-34,13,-146,-89,.76,-.26],
  [36,-.12,.99,11,17,32,3,3, -86,-9,65,-109,-12,.51,.14]],
 gancho:[
  [5,-.1,.78,28,1,-18,15,12, -71,-26,25,-89,-31,.96,.24],
  [9,-.12,.65,45,1,-28,19,9, -69,-35,9,-87,-46,1.03,.28],
  [12,-.02,.81,36,23,4,14,2, -66,-31,13,-98,-46,.65,.15],
  [14,.11,1.04,7,28,38,-6,-7, -62,1,41,-126,8,.34,-.19],
  [17,.12,1.15,-13,27,49,-13,-18, -8,46,87,-145,-73,.3,-.24],
  [20,.07,1.18,-26,24,53,-19,-32, 34,83,127,-156,-119,.26,-.17],
  [22,.01,1.14,-24,21,47,-15,-27, 46,98,145,-148,-107,.22,-.18],
  [24,-.04,1.06,-12,19,36,-7,-18, 14,69,127,-123,-48,.43,-.23],
  [29,-.08,.98,11,18,21,3,2, -82,5,80,-79,33,.6,-.24]],
 astro:[
  [8,-.15,.76,17,-19,-36,-15,6, 25,101,185,0,10,.57,-.21],
  [15,...alto.slice(1)], [20,-.08,1.28,-13,2,-5,-8,-4, 60,106,193,59,112,.16,-.67],
  [25,-.08,1.47,-19,12,-4,-8,1, 51,106,195,56,119,.2,-.61],
  [29,.02,1.11,-3,19,2,-7,12, 59,110,183,60,121,.15,-.62],
  [30,.08,.95,12,23,4,-4,16, 40,82,149,42,82,.19,-.64],
  [31,.11,.86,33,18,7,0,17, -4,28,90,-5,32,.2,-.55],
  [32,...fundo.slice(1)], [35,.12,.69,55,12,8,5,21, -54,-44,5,-71,-27,.21,-.54],
  [46,.09,.72,51,12,7,4,17, -51,-42,7,-69,-24,.24,-.52],
  [55,-.11,.97,30,8,5,6,11, -91,-23,36,-84,-21,.43,-.41],
  [61,-.09,1.08,3,11,19,2,1, -81,9,75,-88,21,.52,-.25]],
 chuva:[
  [9,-.15,.78,29,0,3,-4,26, -69,34,83,-87,53,.36,-.65],
  [14,-.04,1.06,6,13,26,-12,-12, -50,42,99,-115,8,.33,-.41],
  [19,-.01,1.11,-17,23,41,-10,-25, 5,33,114,-141,-111,.32,-.09],
  [30,0,1.1,-14,23,42,-11,-25, 4,31,115,-148,-123,.34,-.11],
  [32,.12,1.05,1,29,50,-7,-7, 12,14,70,-148,-126,.19,-.25],
  [34,.16,.91,23,29,46,3,3, -8,-44,-4,-148,-119,.21,-.41],
  [41,.18,.85,30,31,54,8,12, -16,-52,-7,-152,-121,.34,-.22],
  [50,.12,.93,20,24,44,3,4, -9,-43,0,-144,-118,.22,-.34],
  [62,-.07,1.02,9,14,24,4,7, -78,-19,43,-122,-34,.58,-.14]],
 cometa:[
  [9,-.19,.76,22,-23,-33,7,5, -96,17,62,-9,19,.56,-.34],
  [18,-.13,1.14,-18,-15,-29,-11,-7, 41,86,162,0,11,.57,-.16],
  [20,-.02,1.02,0,8,-11,-6,4, 25,62,144,-22,24,.75,-.34],
  [23,.07,.83,26,21,13,5,12, -27,-46,1,-95,16,.51,-.43],
  [25,.08,.77,32,17,21,9,13, -54,-65,-12,-97,17,.47,-.33],
  [28,-.12,.69,35,-13,-23,12,10, -74,-59,-8,-22,24,1.35,.41],
  [31,.02,.79,29,9,2,-9,-2, -66,-18,18,-35,49,.66,-.38],
  [32,.08,.81,27,14,9,-12,-5, -46,9,48,-41,58,.29,-.48],
  [34,.08,.89,21,14,15,-10,-8, -23,22,71,-36,58,.26,-.32],
  [37,-.12,1,-4,27,27,1,0, -64,2,51,-123,12,.88,-.61],
  [40,.06,.93,15,35,65,1,3, 4,-44,1,-153,-54,.21,-.37],
  [42,.08,.89,18,29,59,3,5, -1,-40,8,-154,-72,.25,-.32],
  [46,-.21,1.22,-19,5,1,-8,-4, 58,107,184,52,119,.18,-.66],
  [47,-.14,1.16,-6,13,4,-7,6, 44,89,159,43,86,.19,-.6],
  [49,...fundo.slice(1)],[52,.11,.64,56,10,9,6,23, -54,-43,6,-69,-27,.25,-.52],
  [58,.14,.72,45,14,16,10,11, -51,-34,11,-72,-27,.24,-.54],
  [63,.04,.68,51,8,4,4,16, -67,-36,19,-86,-18,.39,-.38],
  [70,-.14,.95,29,4,-6,4,9, -76,-12,46,-87,-8,.92,.07]]
}
export const usaCetro=k=>Object.hasOwn(arcos,k)
export function conduzir(p,centro,globais,indices,zero,links){
 const k=p.estado,t=p.t-1,seq=arcos[k]
 let i=0
 while(i<seq.length&&t>seq[i][0])i++
 const a=seq[i-1]||guarda,b=seq[i]||[p.dur-1,...guarda.slice(1)]
 const u=sat((t-a[0])/(b[0]-a[0]))
 const [,z,h,lean,pelve,peito,roll,face,r,f,eixo,l,g,rx,fx]=a.map((v,n)=>T.MathUtils.lerp(v,b[n],.59*u+.41*ease(u)))
 centro.lerp(V(0,h,z),.98)
 const alinhar=(n,q,w=.94)=>globais[indices[n]].slerp(q.multiply(zero[n]),w)
 alinhar(0,rot(lean*.32,pelve,roll*.18))
 for(const [n,w] of [[1,.47],[2,.73],[3,1]])alinhar(n,rot(lean*w,T.MathUtils.lerp(pelve,peito,w),roll*w))
 alinhar(4,rot(lean*.42,peito*.43,roll*.45))
 alinhar(5,rot(face,10,roll*.21),.96)
 const janela=(a,b,c,d)=>ease((t-a)/(b-a))*ease((d-t)/(d-c))
 const pega=k==='astro'?janela(9,15,46,54):k==='varrida'?janela(1,5,9,12):k==='estoca'?janela(0,5,9,14):k==='cometa'?janela(40,46,53,60):0
 const abre=k==='astro'?janela(0,5,9,14):k==='chuva'?janela(10,18,51,66):k==='gancho'?janela(0,6,9,14):k==='cometa'?janela(2,8,18,23):janela(14,20,29,40)
 for(const [n,s,br,an,x,y] of [[7,1,l,g,.51,(k==='chuva'||k==='varrida')?-.19+.57*abre:-.19],[15,-1,r,f,rx,fx]]){
  // Ao passar o cabo por cima da cabeça a clavícula esquerda sobe
  // junto com a mão de apoio, antes de largar o cabo para a descida.
  const eleva=k==='varrida'&&s===1?26*janela(5,9,13,16):0
  alinhar(n-1,rot(lean,peito,roll+eleva))
  for(const [j,ang,lado] of [[n,br,x],[n+1,an,y]]){
   const alvo=V(s*lado,Math.sin(ang*rad),Math.cos(ang*rad)).normalize()
   alinhar(j,new T.Quaternion().setFromUnitVectors(links[j].vec,alvo),.97)
  }
 }
 // A haste sai pelo lado do ombro direito e termina do outro lado
 // do joelho, sem inverter o giro na pausa de impacto.
 const passa=k==='varrida'?janela(22,27,28,39):0
 const lado=k==='varrida'?-.91*janela(9,14,15,18)+1.53*janela(18,25,33,41):0
 return {eixo:V(.025+lado,Math.sin(eixo*rad),Math.cos(eixo*rad)-3.7*passa).normalize(),pega,abre}
}

// Marcas no chão. O pé que irá à frente só troca de âncora durante o passo.
// A ponta do pé que empurra conserva a sua posição durante a elevação do talão.
const passos={
 // frente, saída, planta, amplitude, elevação, início da volta, fim do passo
 estoca:[-1,10,21,.69,.34,31,47],varrida:[1,3,17,.59,.12,29,43],
 gancho:[1,3,13,.42,.13,21,33],astro:[1,18,30,.64,.72,47,63],
 chuva:[1,10,19,.39,.12,53,71],cometa:[1,8,22,.58,.26,61,78]
}
export function passada(p,pe,avanco,inicio){
 const k=p.estado,t=p.t-1,[lado,a,b,passo,h,c,d]=passos[k]
 const frente=pe.lado===lado,salto=k==='astro',impulso=k==='cometa'?ease((t-42)/4)*ease((49-t)/3):0
 const u=ease((t-a)/(b-a)),v=ease((t-c)/(d-c)),arco=Math.sin(Math.PI*u)
 const x=p.dir*(pe.entrada.x-inicio)
 const retorno=avanco+pe.lado*.32
 let distancia=x,altura=0,curva=0
 if(frente){
  distancia=T.MathUtils.lerp(x,avanco+passo,u)
  altura=h*arco+.08*impulso
  curva=(salto?.9:-.27)*arco+.41*impulso
 }else{
  const sai=salto?ease((t-18)/13):ease((t-a)/(b-a))
  const longo=k==='estoca'||k==='chuva'
  const ponta=longo?x:salto?avanco-.63:k==='gancho'?-.22:k==='varrida'?-.18:-.13
  distancia=T.MathUtils.lerp(x,ponta,sai)
  altura=salto?.29*Math.sin(Math.PI*ease((t-20)/11)):0
  curva=.84*sai+.12*impulso
 }
 if(frente&&k==='cometa'&&Number.isFinite(p.alvo)){
  const impulso=sat((p.dir*(p.alvo-p.x)/170-1.445)*.85)
  altura+=impulso*.12*Math.sin(Math.PI*ease((t-8)/14))
 }
 // Na volta a ponta dianteira empurra. A bota traseira recebe
 // o peso antes de a outra deixar o chão. No astro o salto já acabou.
 const troca=c+Math.floor((d-c)*.5)
 // Um pé recebe o peso antes da outra bota deixar a areia.
 const volta=k==='chuva'?(frente?ease((t-c)/(troca-c)):ease((t-troca)/(d-troca))):
  frente?ease((t-troca)/(d-troca)):ease((t-c)/(troca-c))
 distancia=T.MathUtils.lerp(distancia,retorno,volta)
 altura+=(k==='chuva'?.18:frente?.13:.105)*Math.sin(Math.PI*volta)
 curva*=1-volta
 const pivo=u*(1-v)
 const recuo=t>=c&&t<=d&&k!=='chuva'?volta:null
 return {distancia,altura,curva,frente,pivo,recuo}
}
