// Marcas da sola em metros no eixo da luta. A coordenada da marca só
// muda com o pé livre. Calcanhar e antepé são dois pivôs distintos.
import {V,rot,ease,sat,rad} from './gesto.mjs'
const {sin,cos,PI,abs,min,max}=Math
const mistura=(a,b,t)=>a+(b-a)*t
const arco=u=>sin(PI*sat(u))
const entre=(a,b,u)=>ease((u-a)/(b-a))
function mover(pe,origem,fim,u,h){
 for(const k of ['z','x','vira','ang'])pe[k]=mistura(origem[k],fim[k],ease(u))
 pe.y=origem.y*(1-ease(u))+h*arco(u)
 pe.livre=u>0&&u<1||u===0&&origem.livre
}
export function prepararPassada(id,zero,links,base,actor,all){
 const j=id==='j',abertura=j?.443:.338
 const inicial=(s,z)=>({z:z+s*abertura,x:s*(j?.253:.235),vira:s===1?5:j?-47:-28,ang:0,y:0,livre:false})
 let pes,anterior,direcao,andando,passo,tempo,freio,ritmo,pulso,ultimo,onda,peso,alto,volta,rumo
 function iniciar(sentido,z){
  if(j&&sentido<0){
   // O pé traseiro abre o passo. O da frente só sai quando o
   // primeiro pousar. O avanço da simulação determina a fase.
   const indice=passo?.sentido<0?1-passo.indice:pes[0].livre?0:1
   const dist=indice?max(.13,min(.30,.54-(pes[0].z-z))):.30
   return {sentido,indice,inicio:z,dist,origem:{...pes[indice]},apoio:{...pes[1-indice]}}
  }
  if(j&&sentido>0&&(rumo<0&&pes[0].z-z<.37||passo?.inverte&&passo.indice===0)){
   // Ao inverter, o pé da frente sai antes que o de trás o ultrapasse.
   const indice=rumo<0?0:1
   return {sentido,indice,inicio:z,dist:indice?.3:.21,origem:{...pes[indice]},apoio:{...pes[1-indice]},inverte:true}
  }
  const indice=pes[0].livre?0:pes[1].livre?1:sentido*(pes[0].z-pes[1].z)>0?1:0
  const tamanho=sentido<0?.598:j?.735:.873
  const curso=sentido*(pes[1-indice].z-z)+tamanho*.51
  const delta=max(.45,min(1.12,curso/tamanho))
  return {sentido,indice,tamanho,inicio:z,dist:tamanho*delta,origem:{...pes[indice]},apoio:{...pes[1-indice]}}
 }
 function andar(z,sentido){
  if(!passo||passo.sentido!==sentido)passo=iniciar(sentido,anterior)
  if((z-passo.inicio)*sentido>=passo.dist){
   desenhar(1)
   passo=iniciar(sentido,passo.inicio+sentido*passo.dist)
  }
  return desenhar(sat((z-passo.inicio)*sentido/passo.dist))
 }
 function desenhar(u){
  const {sentido,indice,tamanho,inicio,dist,origem,apoio}=passo
  const s=indice?-1:1,recuo=sentido<0,voa=sat((u-.155)/.845)
  const pe=pes[indice],fixo=pes[1-indice]
  const ponta=j?39:31,calcanhar=j?-26:-22
  if(j&&recuo){
   const alvo={x:s*.25,z:inicio-dist+(indice?-.54:.24),vira:indice?-33:10,ang:0}
   mover(pe,origem,alvo,voa,.12)
   pe.ang=origem.ang*(1-entre(0,.51,u))+(indice?31:14)*arco(voa)
   // Se o avanço é interrompido com a perna de trás estendida,
   // o calcanhar só desce quando o quadril passa sobre a marca.
   const estende=indice?0:entre(.54,.76,inicio-apoio.z)
   fixo.ang=mistura(apoio.ang,19*estende,entre(0,.17,u))*(1-entre(.43,1,u))
   fixo.y=apoio.y*(1-entre(0,.16,u))
   fixo.livre=fixo.y>.001
   return {u,s}
  }
  if(passo.inverte){
   mover(pe,origem,{x:s*.24,z:inicio+dist+(indice?-.28:.29),vira:indice?-30:8,ang:0},voa,.085)
   pe.ang+=18*arco(voa)
   fixo.ang=mistura(apoio.ang,indice?0:29,entre(0,.75,u))
   fixo.y=apoio.y*(1-entre(0,.5,u))
   fixo.livre=fixo.y>.001
   return {u,s}
  }
  const chegada=recuo?26:calcanhar
  const alvo={x:s*(recuo?.224:j?.161:.136),z:inicio+sentido*(dist+tamanho*.49),vira:s*(recuo?13:1),ang:chegada}
  mover(pe,origem,alvo,voa,recuo?.091:j?.145:.112)
  const decola=recuo?-11:ponta
  const muda=origem.ang*decola<0&&!origem.livre
  pe.ang=muda?origem.ang*(1-entre(0,.09,u))+decola*entre(.155,.27,u):mistura(origem.ang,decola,entre(0,.18,u))
  pe.ang=mistura(pe.ang,chegada,entre(.31,.88,u))
  pe.y+=.035*arco(voa)**2
  // A sola permanece fixa durante a passagem. No fim o calcanhar
  // sobe sobre o metatarso, enquanto a perna livre procura o chão.
  fixo.ang=apoio.ang*(1-entre(0,.155,u))+(recuo?-9:ponta)*entre(.79,1,u)
  fixo.y=apoio.y*(1-entre(0,.155,u))
  fixo.livre=fixo.y>.001
  return {u,s}
 }
 function parar(z){
  if(!freio){
   const livres=pes.map((pe,i)=>({i,de:{...pe},ate:inicial(i?-1:1,z)}))
   livres.sort((a,b)=>b.de.y-a.de.y||abs(b.de.z-b.ate.z)-abs(a.de.z-a.ate.z))
   freio=livres
  }
  for(const [n,{i,de,ate}] of freio.entries()){
   const u=sat((tempo-7*n)/7)
   mover(pes[i],de,ate,u,.097*min(1,abs(de.z-ate.z)*3))
   if(n===1)pes[i].ang=de.ang*(1-entre(0,4,tempo))
  }
 }
 function aplicar(p,tick,g,c,reset){
  if(p.estado!=='base'){pes=null;return}
  const z=p.dir*p.x/170
  if(!pes||reset||direcao!==p.dir){
   // Recolhe o último quadro do golpe já com a correção do chão.
   volta=null
   if(!reset&&!pes){
    const inv=actor.quaternion.clone().invert()
    const local=b=>b.getWorldPosition(V()).sub(actor.position).applyQuaternion(inv).add(V(0,actor.position.y,0))
    const pernas=['Left','Right'].map((s,i)=>{
     const tornozelo=all[s+'Foot']
     const alvo=local(tornozelo),joelho=local(all[s+'Leg']),coxa=local(all[s+'UpLeg'])
     const polo=joelho.sub(coxa).projectOnPlane(alvo.clone().sub(coxa).normalize()).normalize()
     const giro=tornozelo.getWorldQuaternion(rot()).premultiply(inv)
     return {alvo,polo,giro}
    })
    const centro=local(all.Hips)
    const atraso=pernas[0].alvo.y>pernas[1].alvo.y?[0,5]:[5,0]
    volta={centro,pernas,atraso,inicio:tick}
   }
   onda=peso=alto=0;rumo=0
   anterior=z-p.dir*p.v/170;direcao=p.dir
   pes=[inicial(1,anterior),inicial(-1,anterior)]
   passo=freio=null;tempo=0;ritmo=0;pulso=0;andando=0;ultimo=tick
  }
  let dx=z-anterior
  // A lupa pode recentrar o lutador entre dois trechos.
  if(abs(dx)>.52){
   const salto=dx-p.dir*p.v/170
   for(const pe of pes)pe.z+=salto
   anterior+=salto;dx-=salto;passo=freio=null
  }
  const sentido=abs(dx)>.00001&&abs(p.v)>1?Math.sign(dx):0
  const dt=min(3,max(1,tick-ultimo))
  ultimo=tick
  if(sentido!==andando){
   tempo=0;freio=null
   if(!sentido)passo=null
  }
  tempo+=dt

  if(sentido){
   const {u,s}=andar(z,sentido)
   onda=s*cos(PI*u);peso=.5+.5*cos(2*PI*(u-.16));alto=1-peso
   ritmo=sin(PI*u)*s
  }else if(andando||freio){
   parar(z)
   if(tempo>=14)freio=null
  }else if(j){
   const mexe=(tick+71)%263
   pes[1].y=.066*arco(mexe/16)**2
   pes[1].livre=pes[1].y>.0001
   pes[1].ang=14*arco(mexe/16)**2
  }
  if(sentido)rumo=sentido
  const recuo=rumo<0
  pulso=sat(pulso+(sentido?1:-1)*dt/9)
  const w=ease(pulso)
  const t=tick*(j?.0516:.0371)+.37*sin(tick*.0127)+(j?-.35:1.83)
  const resp=sin(t-.25),ombro=sin(t-.9),mao=sin(t-1.68),balanco=sin(t+.46)+.19*sin(tick*.079)
  const z0=(j?.119:.063)*balanco
  const h0=j?.896-.047*balanco+.023*ombro:1.076-.032*balanco+.012*ombro
  const h1=j&&recuo?.913+.044*alto:(j?1.016:1.175)+(j?.048:.021)*alto-(j?.041:.008)*peso-(recuo?.082:0)
  const inclina=mistura(j?12-11*resp:5-5*ombro,j?(recuo?17+7*ritmo:9)+3*peso:recuo?7:1,w)
  const pelve=mistura((j?-21:12)+7*balanco,(j?-10:1)+rumo*onda*(j?13:17),w)
  const peito=mistura((j?-35:24)-8*ombro,(j?-32:18)-rumo*(j?15*onda+5*ritmo:12*onda),w)
  const rola=mistura((j?4:-3)+5*ombro,4*ritmo,w)
  const balanca=recuo?(j?-.078+.068*onda:.072):.027
  g.tronco(mistura(z0,balanca+.028*alto,w),mistura(h0,h1,w),inclina,pelve,peito,rola,
   (j?5:0)+3*mao*(1-w),j?-10:10)
  c.centro.x+=w*ritmo*(j?.048:.031)
  // A lombar abre antes da cintura escapular. O peito não arrasta o olhar.
  g.orientar(1,rot(.5*inclina+(j?16:6)*resp*(1-w)+4*ritmo,pelve,rola*.5),.87)
  if(j){
   const baixa=entre(.38,.99,-mao)*(1-w)*(.8+.2*sin(tick*.021))
   g.braco(15,-67-12*baixa-4*mao,52+16*(recuo?w:0)-51*baixa+6*ombro+7*ritmo*w,.47,-.18,.91)
   g.braco(7,-32-16*baixa+4*ombro,48-34*baixa+5*mao-7*ritmo*w,.38,-.16,.92)
   c.relaxa=.05+.34*baixa
  }else{
   const gesto=sin(t*1.28-.72)
   g.braco(15,-52+5*ombro,3+5*mao,.37,-.3,.94)
   const solto=recuo?.57*w:w
   g.braco(7,mistura(-87+8*mao,-97+18*onda,solto),mistura(12+17*gesto,-71+21*onda+13*ritmo,solto),.4,-.11,.96)
   const ang=(86+4*mao+2.6*sin(tick*.057)-3*w)*rad
   c.cetro={eixo:V(-.055,sin(ang),cos(ang)).normalize(),abre:mistura(.44+.39*gesto,.71,solto),pega:0}
  }
  c.altura=true
  c.passos=pes.map((pe,i)=>{
   const s=i?-1:1,l=i?18:10,altura=j?.144:.141
   const giro=rot(0,pe.vira),a=rot(pe.ang)
   const apoio=pe.ang>0?(j?.19:.124):j?-.06:-.092
   const eixo=V(0,-altura,apoio)
   const v=eixo.clone().sub(eixo.clone().applyQuaternion(a)).applyQuaternion(giro)
   const alvo=V(pe.x,altura+pe.y,pe.z-z).add(v)
   const polo=V(s*mistura(.69,j&&(recuo||passo?.inverte)?.66:.21,w),.1,1)
   const fase=pe.livre?'ar':pe.ang>.001?'ponta':pe.ang<-.001?'calcanhar':'sola'
   return {alvo,polo,l,fase,eixo,ang:pe.ang,vira:pe.vira}
  })
  if(volta){
   const n=tick-volta.inicio+1
   c.centro.lerp(volta.centro,1-ease(n/8))
   for(const [i,pe] of c.passos.entries()){
    const {alvo,polo,giro}=volta.pernas[i]
    const u=sat((n-(sentido?0:volta.atraso[i]))/7)
    const d=alvo.distanceTo(pe.alvo)
    pe.alvo.lerp(alvo,1-ease(u))
    pe.alvo.y+=min(.067,.2*d)*arco(u)
    pe.polo.lerp(polo,1-ease(n/8))
    pe.giro=giro;pe.u=ease(n/8)
    if(u<1)pe.fase='retorno'
   }
   if(n>=12)volta=null
  }
  anterior=z;andando=sentido
 }
 // Depois do amortecimento da captura, resolve a altura comum às
 // duas pernas antes de dobrar os joelhos. Não estica os ossos.
 function plantar(c,qs,g){
  if(!c.passos)return
  for(const {l,alvo} of c.passos){
   const quadril=base[l].clone().sub(base[0]).applyQuaternion(qs[0].clone().multiply(zero[0].clone().invert()))
   const eixo=quadril.add(c.centro).sub(alvo)
   const limite=links[l].len+links[l+1].len-.004
   c.centro.y-=max(0,eixo.y-Math.sqrt(max(.05,limite**2-eixo.x**2-eixo.z**2)))
  }
  for(const {l,alvo,polo,ang,vira,giro,u} of c.passos){
   g.perna(l,alvo,polo,ang,vira)
   if(giro)qs[l+2].slerp(giro,1-u)
  }
 }
 return {aplicar,plantar}
}
