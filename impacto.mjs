import {V,fase} from './curvas-peso.mjs'

// No contato, t fica em 1 durante toda a pausa. A bacia e o esterno
// devolvem o movimento ao voo primeiro. As extremidades seguem depois.
export function reagir({p,t,raiz,qs,coluna,mirar,pe}){
 const g=p.atingidoPor,rei=p.id==='d'
 const sobe=g==='ascensao',chute=g==='salto'
 const baixo=g==='rasteira'||g==='varrida',astro=g==='astro',fim=g==='especial'&&p.estado==='nocaute'
 if(t>=(astro?15:11)||!baixo&&!astro&&!fim&&!sobe&&!chute&&g!=='devolucao')return false
 const corpo=qs.map(q=>q.clone()),centro=raiz.clone()
 const ar=p.y/170,contra=p.contra?9:0
 const bracos=(e,f,d,h)=>{
  for(const [i,v] of [[7,e],[8,f],[15,d],[16,h]])mirar(i,V(...v))
 }
 const perna=(i,z,h,ang=0,lado=.29)=>pe(i,i===10?lado:-lado,h+ar,z,V(i===10?.52:-.52,.18,1),ang,i===10?14:-19)
 if(baixo){
  // A perna adiantada perde o chão. O cetro leva a do pescador
  // para a frente. No rei, o peito tomba sobre a bacia depois da parada.
  if(rei){
   raiz.set(0,.88+ar,.14)
   const cede=42*fase(t,1,4)-contra
   coluna([-31+cede,7,-6],[15+cede,22,-11],[-9+cede,15,-8],0)
   perna(10,.70,.27,-23);perna(18,-.31,.25)
   bracos([.75,-.53,-.53],[.45,-.7,.34],[-.75,.24,.73],[-.3,.74,.51])
  }else{
   raiz.set(0,.76+ar,-.14)
   coluna([-39,-14,5],[-37-contra,9,12],[-12-contra,-12,5],0)
   perna(10,.73,.43,-27);perna(18,-.43,.20)
   bracos([.69,.17,.68],[.48,.83,.4],[-.7,-.51,-.55],[-.38,-.82,.36])
  }
 }else if(sobe){
  raiz.set(0,.98+ar,-.12)
  // A bacia acompanha o impacto de baixo para cima. Os joelhos
  // seguem à frente do quadril, sem dobrar o dorso sobre a coxa.
  coluna([-31-contra,9,-6],[-43-contra,-12,-11],[-55-contra,-10,-9],0)
  perna(10,.49,.46,-18);perna(18,.12,.24,4)
  bracos([.66,-.4,-.46],[.26,-.79,.57],[-.81,-.46,-.27],[-.64,-.72,.24])
 }else if(astro){
  raiz.set(0,.64+ar,-.12)
  coluna([35,-19,9],[77+contra,-31,12],[84+contra,-13,2],0)
  perna(10,.34,.15);perna(18,-.62,.28,17)
  bracos([.62,-.67,.32],[.16,-.4,.86],[-.55,-.29,-.91],[-.31,-.91,-.1])
 }else{
  const recua=fase(t,1,5)
  raiz.set(0,(fim?1.27:1.04)+ar,-.08)
  coluna([-28,8,-4],[-59-contra,19,-9],[-37-35*recua-contra,7,-4],0)
  perna(10,.57,fim?.64:.42,-17);perna(18,-.36,fim?.33:.20,5)
  bracos([.66,-.79,-.22],[.36,-.63,.61],[-.71,-.43,.49],[-.57,.66,.62])
 }
 if(astro){
  // O quadril recua sob as costelas. As botas seguem para a frente
  // enquanto o peito ainda está curvado sobre o ponto de impacto.
  const bate=fase(t,1,7),abre=fase(t,6,14)
  raiz.lerp(centro,fase(t,1,11))
  raiz.z-=.16*bate*(1-abre)
  qs.forEach((q,i)=>q.slerp(corpo[i],i<7||i===14?fase(t,4,13):fase(t,2,10)))
  const arco=.86*bate*(1-fase(t,9,15))
  for(const i of [10,18]){
   const e=i===10,origem=qs.slice(i,i+4).map(q=>q.clone())
   pe(i,e?.33:-.33,raiz.y-(e?.26:.38),raiz.z+(e?.68:.44),V(e?.7:-.69,1,.2),e?-8:10,e?19:-20)
   for(let k=0;k<4;k++)qs[i+k].slerp(origem[k],1-arco)
  }
  return t===1
 }
 raiz.lerp(centro,fase(t,1,8))
 qs.forEach((q,i)=>q.slerp(corpo[i],i<4||i===6||i===14?fase(t,1,8):fase(t,2,10)))
 return t===1
}
