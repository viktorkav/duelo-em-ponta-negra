import {estrela,afastarCetro} from './respostas.mjs'
// Ações curtas sobre a captura. O tronco trabalha antes dos braços e
// a fase de acomodação termina com uma transferência de apoio.
import {V,rot,rad,curva,ease,sat} from './gesto.mjs'
const {sin,cos,PI}=Math
const guia=(ang,pega=0,abre=0)=>({eixo:V(-.09,sin(ang*rad),cos(ang*rad)).normalize(),pega,abre})
// quadro, avanço, altura, inclinação, pelve, peito, desnível, olhar,
// braço e antebraço direitos, escápula, afastamento do cotovelo
const neutro=[0,0,.94,12,-18,-32,4,4,-71,48,0,.41]
const socos={
 direto:[neutro,[3,-.105,.79,17,-38,-58,13,9,-108,36,-7,.69],
  [5,-.02,.8,24,-4,-32,3,4,-68,27,16,.49],[7,.13,.87,29,21,14,-6,-3,-17,17,29,.17],
  [8,.19,.88,28,29,33,-9,-4,4,10,22,.04],[11,.21,.85,30,32,37,-7,-6,5,9,19,.03],
  [14,.15,.81,25,24,24,-2,-1,-8,21,15,.24],[18,-.065,.84,13,-13,-31,7,6,-84,51,6,.48],
  [23,...neutro.slice(1)]],
 ganchoAlto:[neutro,[3,-.12,.67,32,-36,-54,24,9,-113,8,-7,.48],
  [5,-.11,.58,41,-22,-59,23,-8,-122,13,3,.45],[7,.01,.69,29,16,-23,12,-14,-81,37,22,.31],
  [8,.14,.84,19,32,11,-5,-21,-55,56,23,.19],[9,.2,.99,9,37,35,-12,-26,-19,67,19,.07],
  [12,.18,1.02,-13,36,44,-18,-29,34,94,14,.05],[14,.12,1,-11,29,38,-14,-24,46,88,12,.08],
  [18,.01,.81,9,5,-2,0,-5,-28,65,9,.33],[21,-.02,.87,16,-17,-33,8,4,-79,48,3,.41],
  [24,...neutro.slice(1)]],
 baixo:[neutro,[3,-.16,.64,32,-44,-61,17,7,-108,6,0,.55],[5,-.04,.52,39,-8,-27,9,4,-59,11,19,.43],
  [7,.16,.55,44,24,28,8,0,-24,-15,21,.1],[10,.19,.53,46,31,36,9,-2,-23,-16,17,.12],
  [14,.05,.61,32,13,4,5,4,-54,19,11,.39],[18,-.04,.8,21,-16,-28,4,6,-88,44,4,.43],
  [21,...neutro.slice(1)]]}
export function atuar(p,g,captada,tick){
 const {estado:k,id,ordem,atingidoPor:golpe}=p,j=id==='j',t=p.t-1
 const fase=(a,b)=>ease((t-a)/(b-a)),janela=(a,b,c,d)=>fase(a,b)*(1-fase(c,d))
 // A respiração da comemoração acompanha o gesto. Seu ponto
 // alto não pode depender do segundo em que saiu o nocaute.
 const relogio=k==='vitoria'&&j?t:tick
 const ar=sin(relogio*.135),onda=cos(relogio*.135-.6)
 if(socos[k]){
  const [,z,h,i,b,c,r,face,a,f,ombro,x]=curva(socos[k],t)
  const u=janela(2,7,13,21),baixo=k==='baixo'
  const sobe=baixo?.057*janela(8,12,14,18):0
  g.tronco(z,h+sobe,i,b,c,r,face,-10,0)
  g.orientar(14,rot(i,c+ombro,r-8*u))
  g.braco(15,a,f,x,-.14+.08*u-(k==='ganchoAlto'?.36*u:0))
  g.braco(7,-34-(baixo?35:25)*u,44+18*u,.49,-.09)
  if(baixo)g.braco(7,-78,28,.59,-.14,u)
  captada.altura=true
 }
 if(['defesa','bloqueio','agachado'].includes(k)){
  const trava=k==='bloqueio',serie=golpe==='especial'||golpe==='cometa'
  const baixo=p.abaixado||k==='agachado'||trava&&(['baixo','rasteira','varrida'].includes(golpe)||serie&&ordem%2===0)
  const golpeia=d=>trava?janela(-2+d,1+d,2+d,10+d)*(serie?.7+.1*ordem:1):0
  const c=golpeia(0),b=golpeia(1),h=golpeia(2)
  // A bacia desce enquanto o joelho fecha. O bloqueio conserva
  // a altura de quem já estava agachado antes do contato.
  const entra=trava||p.anterior==='agachado'||p.anterior==='bloqueio'||p.anterior==='base'&&p.antT===0?1:ease(p.t/6)
  const agacha=k==='agachado'||p.abaixado?entra:baixo?.26+.74*h:0
  const a=(j?.89:1.05)+.033*ar-.31*agacha-.105*h
  const inclina=(j?17:8)+19*agacha-(baixo?3:19)*b+3*onda
  g.tronco(-.052-.13*b+.033*onda,a,inclina,j?-15:12,(j?-21:18)+7*onda-13*c,4+8*c,9+2*ar-8*h,j?-12:8,12)
  if(j){
   g.braco(15,-37-19*c-16*agacha+4*ar,69+11*c-27*agacha,.29,-.26)
   g.braco(7,-27-27*b-24*agacha,66+12*c-33*agacha+4*onda,.26,-.26)
  }else{
   g.braco(15,-39-7*b-17*agacha,26+7*c-41*agacha+5*onda,.08,-.57)
   g.braco(7,-56-15*b,28-25*agacha,.38,-.42)
   captada.cetro=guia(59+6*onda-37*agacha-7*c,.98*entra)
  }
  captada.altura=true
 }
 if(k==='surpresa'){
  // A cabeça segue o arco da estrela. A palma tenta alcançá-la,
  // recua até a guarda e só então ensaia um segundo aparo.
  const recua=janela(0,8,13,29),queixo=janela(2,10,13,24),olha=janela(1,7,17,31)
  const busca=janela(13,25,28,42),susto=janela(27,40,43,57)
  const mao=janela(3,12,15,26),tenta=janela(16,28,31,44),defende=janela(31,44,48,62)
  g.tronco(-.2*recua+.103*busca-.12*susto+.024*onda,.93+(j?0:.15)+.028*ar-.13*janela(7,13,16,25)-.09*busca,
   9-35*recua+16*busca-19*susto+3*ar,j?-26:19,(j?-32:24)+(j?27:-32)*recua+18*busca-17*susto+4*onda,
   4+13*recua-10*busca,8-37*queixo+16*busca-19*susto+4*onda,(j?-10:11)+(j?41:-45)*olha+17*busca-19*susto)
  g.braco(7,-41+24*mao+32*tenta-15*defende+5*ar,43+26*mao-25*tenta+28*defende+6*onda,.37+.79*mao,-.19+.33*mao)
  g.braco(15,-63-48*mao+27*tenta-18*defende+7*onda,33-64*mao-13*tenta+27*defende+5*ar,.44+.41*mao,-.12)
  if(!j)captada.cetro=guia(83-57*mao-29*tenta+21*defende+5*onda,0,.84+.12*onda)
  for(const [i,s] of [[10,1],[18,-1]]){
   const sai=s===1?fase(9,15):fase(1,8),volta=s===1?fase(22,30):fase(28,37)
   g.perna(i,V(s*.27,.143+.107*sin(PI*(sai-volta)),s*(j?.44:.36)-.24*(sai-volta)),V(s*.68,.16,1),0,s*19)
  }
  captada.apoio=true
 }
 if(k==='pulo'||k==='pouso'){
  const pouso=k==='pouso',subida=pouso?0:1-fase(5,17),alto=pouso?0:janela(5,17,20,34)
  const desce=pouso?1-fase(0,4):fase(18,33)
  const cede=pouso?janela(-2,1,1,5):0
  const h=(j?.94:1.09)-(j?.32:.22)*cede+.04*alto
  g.tronco(.08*alto-(j?0:.061*cede),h,12-28*subida+16*alto+27*cede,j?-17:18,(j?-36:27)+31*alto-12*desce,6-17*alto+9*desce,
   7-24*subida+21*alto+12*desce,j?-9:10)
  if(j){
   g.braco(15,-71+61*subida+12*alto-42*desce,37+20*subida+8*alto-76*desce,.59+.23*alto,-.06)
   g.braco(7,-34-77*subida+10*alto+19*desce,44-87*subida-9*alto+2*desce,.46+.47*desce,-.15)
  }else{
   g.braco(15,-71+98*subida+18*alto-42*desce,37+36*subida+44*alto-95*desce,.55,-.12)
   g.braco(7,-34-85*subida+21*alto+33*desce,44-103*subida-37*alto-34*desce,.52,-.21)
   const prepara=pouso?1:fase(15,27),junta=pouso?1:fase(25,36)
   g.braco(7,-68-14*junta,15+12*junta,.85-.42*junta,-.19,prepara)
   g.braco(15,-56,6,.36,-.35,junta)
   captada.cetro=guia(84+21*alto-32*desce+18*junta,.91*junta,.59*(1-junta))
  }
  for(const [i,s] of [[10,1],[18,-1]]){
   const frente=s===1
   const y=.143+(frente?.31*subida+.63*alto:.1*subida+.34*alto)
   const apoio=!j&&!frente&&pouso
   g.perna(i,V(s*.245,y,s*(j?.44:apoio?.26:.35)+(frente?.2:.24)*alto),V(s*(apoio?1.15:.51),.21,1),24*alto+13*subida,s*(apoio?33:15))
  }
  captada.apoio=true
 }
 if(k==='quebra'){
  captada.impacto=t===0
  const tranco=janela(-4,0,4,13),cansa=janela(5,16,25,45),abre=janela(-4,0,9,20)
  g.tronco(-.13*tranco-.08*cansa,(j?.93:1.08)-(.31+.036*ar)*cansa,9-38*tranco+52*cansa+3*ar,j?-16:18,(j?-27:25)+17*tranco-14*cansa,
   7+13*tranco,5-36*tranco+(48+9*onda)*cansa,j?-9:12)
  // A guarda do Pescador cede pelo antebraço esquerdo. A mão
  // acompanha o recuo do cotovelo sem subir de volta para o rosto.
  g.braco(7,-43+54*abre-(51+10*onda)*cansa,43+(j?0:14)*abre-(101+13*ar)*cansa,.45+.87*abre,.07)
  g.braco(15,-69+46*abre-(58-8*ar)*cansa,31+25*abre-(76-9*onda)*cansa,.61+.83*abre,.31)
  if(!j)captada.cetro=guia(78-46*cansa,0,.87)
  captada.altura=true
 }
 if(k==='entrada'||k==='vitoria'){
  const vence=k==='vitoria',peso=vence?fase(11,22):1-fase(55,83)
  const faz=vence?janela(5,17,17,33):janela(9,25,31,58)
  const curva=vence?fase(3,21):1-fase(49,84)
  // Na saudação do Pescador, a elevação vem das pernas e do braço.
  // Conservar o peito sobre a bacia durante a inspiração e o grito.
  const sauda=j&&!vence
  const i=sauda?9*curva+3*onda*peso-6*faz:(vence?-12:-7)*curva+7*onda*peso-9*faz
  const nivel=sauda?4-5*curva+2*onda*peso:4-15*curva+6*onda*peso
  const altura=(j?.94:1.1)+(!j&&vence?.084*curva:0)-.12*(1-curva)*peso+.04*ar*peso+.074*faz
  g.tronco(!j&&vence?.23*fase(10,25):.06*onda*peso,altura,i,j?-24:17,(j?-32:28)+(j?-17:16)*curva+11*ar*peso,nivel,
   sauda?4-9*curva+4*ar*peso-8*faz:4-21*curva+10*ar*peso-14*faz,j?-14:11)
  if(!vence||!j){
   // A saudação sobe com o cotovelo junto à costela. Cruzar
   // 180° na dobra invertia o plano do punho durante o grito.
   if(j)g.braco(15,-67+17*faz+5*onda*peso,38+11*curva+14*faz+4*ar*peso,.57,-.09)
   else g.braco(15,-63+106*curva+19*faz+7*onda*peso,29+51*curva+13*faz+9*ar*peso,.52,-.18)
  }
  if(sauda)g.braco(7,-42-48*curva-19*faz,39-12*curva+10*onda*peso,.41,-.12+1.23*curva)
  else g.braco(7,-42-68*curva-(j?10:27)*faz,39-(j?46:162)*curva+22*onda*peso,.41,-.12)
  if(!j)captada.cetro=guia(85+48*curva+11*ar*peso,0,.56)
  {
   const passo=vence?fase(10,25):fase(25,42)
   for(const [l,s] of [[10,1],[18,-1]]){
    const distancia=!j?.34-(vence?(s===1?0:.57)*passo:0):.44+(vence?.035:-.08)*curva
    const levantar=s===-1&&passo<1?.16*sin(PI*passo):0
    g.perna(l,V(s*(j?.24:.2),.143+levantar,s*distancia),V(s*.55,.14,1),0,s*16)
   }
   captada.apoio=true
  }
 }
 if(k==='dano'&&j&&golpe==='estoca'){
  const susto=1-ease((t-9)/15)
  g.braco(15,-137,-26,.77,-.18,susto)
  g.braco(7,-117,-4,.87,-.14,susto)
 }
 if(k==='dano'&&!p.voo&&golpe!=='agarrao'&&t>=4){
  const u=ease((t-(p.contra?10:4))/Math.max(4,p.dur-(p.contra?11:5)))
  const arruma=1-(1-u)**2
  const passo=sin(PI*u)
  g.braco(7,j?-34:-85,j?44:30,.45,-.15,arruma)
  g.braco(15,j?-71:-58,j?48:3,.41,-.22,u)
  captada.centro.y-=.067*passo
  captada.centro.z-=.044*passo
  if(!p.contra){
   g.perna(18,V(-.29,.144+.108*passo,-.41-.15*passo),V(-.55,.11,1),0,-22,arruma)
  }
 }
 if(k==='dano'&&!p.voo){
  if(j&&golpe==='chuva'){
   // Absorver a estrela com os braços abertos e retomar a guarda
   // em arco, sem passar o antebraço por dentro do ombro.
   const volta=fase(3,18)
   g.braco(15,-125+55*volta,-49+93*volta,.76-.34*volta,.21-.32*volta)
   g.perna(10,V(.28,.144+.19*(1-volta),.37),V(.6,.12,1),0,14)
   g.perna(18,V(-.28,.144,-.37),V(-.66,.14,1),0,-21)
   captada.apoio=true
  }
  if(j&&golpe==='cometa'&&ordem<4)estrela(p,g,captada)
  if(!j&&['direto','ganchoAlto','aereo','baixo','tarrafa','especial'].includes(golpe))afastarCetro(p,g,captada)
 }
}
// O calcanhar sai primeiro. A perna livre dobra durante a extensão e
// amortece a descida antes de o pé atacante voltar para trás da base.
export function chutar(p,g,captada){
 const t=p.t-1,aereo=p.estado==='aereo'
 const u=(a,b)=>ease((t-a)/(b-a))
 const abre=aereo?u(2,7):u(9,14),recolhe=aereo?u(12,18):u(19,26)
 const bate=abre*(1-recolhe),salta=aereo?1-u(12,18):u(5,13)*(1-u(18,26))
 const arma=aereo?1-u(4,7):u(5,10)*(1-u(10,14))
 const carrega=aereo?0:u(-1,4)*(1-u(4,10))
 const pousa=aereo?u(12,18)*(1-u(18,26)):u(20,26)*(1-u(27,37))
 const troca=aereo?u(16,24):u(23,33)
 const h=.93-.32*carrega-.34*pousa+(aereo?-.07:.41)*salta
 const i=11+29*carrega-47*bate+33*pousa
 g.tronco(.12*bate-.08*carrega,h,i,-18+49*bate,-32+39*bate,7+11*bate,6+13*pousa+(aereo?19:-8)*bate,-13)
 g.braco(15,-71-47*carrega+26*arma-29*bate,48-87*carrega-16*arma-43*bate,.62,-.12)
 g.braco(7,-34-107*bate+12*pousa,44-139*bate,.53,.22)
 const alvo=V(-.19,.143,-.44)
 alvo.lerp(V(-.21,aereo?.7:.89,.12),arma).lerp(V(-.09,aereo?.52:1.41,1.04),bate)
 const sai=abre*recolhe
 alvo.z+=.43*sai*(1-troca);alvo.y+=.19*sin(PI*troca)
 g.perna(18,alvo,V(-.31,.4+.7*bate,1),-34*bate+14*arma,-17+16*bate)
 const livre=V(.23,.143,.44-.22*sai*(1-troca))
 livre.lerp(V(.29,aereo?.53:.72,-.26),salta)

 g.perna(10,livre,V(.75,.17,1),34*salta,14)
 captada.apoio=true
}
