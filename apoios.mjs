import {passada,usaCetro} from './cetro.mjs'
// Ajustes no referencial do palco, depois da transferência de esqueleto.
import * as T from 'three'
const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion()
const pos=b=>V().setFromMatrixPosition(b.matrixWorld)
const sat=x=>Math.max(0,Math.min(1,x))
function girar(b,origem,destino){
 const q=Q().setFromUnitVectors(origem.normalize(),destino.normalize())
 const pai=b.parent.getWorldQuaternion(Q())
 b.quaternion.premultiply(pai.clone().invert().multiply(q).multiply(pai))
 b.updateMatrixWorld(true)
}
// A rotação mínima do segmento mantém a torção longitudinal e a pegada.
export function duasJuntas(a,b,c,alvo,polo){
 const x=pos(a),y=pos(b),z=pos(c),L=x.distanceTo(y),M=y.distanceTo(z)
 const eixo=alvo.clone().sub(x),d=Math.min(L+M-.002,Math.max(.075,eixo.length()))
 eixo.normalize()
 const proj=(d*d+L*L-M*M)/(2*d)
 const v=polo.projectOnPlane(eixo).normalize().multiplyScalar(Math.sqrt(Math.max(0,L*L-proj*proj))).addScaledVector(eixo,proj)
 const pe=c.getWorldQuaternion(Q())
 girar(a,y.sub(x),v.clone())
 girar(b,pos(c).sub(pos(b)),eixo.multiplyScalar(d).sub(v))
 c.quaternion.copy(b.getWorldQuaternion(Q()).invert()).multiply(pe)
 c.updateMatrixWorld(true)
}
// Saltos, giros e deslocamentos forçados têm trajetória própria. Na
// passada, herda-se a âncora até o calcanhar soltar ou a perna estender.
function frear(pes,vinha){
 if(!vinha||!pes.some(pe=>pe.guarda?.passo))return
 const marcas=pes.map(({guarda:g})=>({pe:g.pe.clone(),q:g.q.clone(),qDedo:g.qDedo}))
 const altura=g=>Math.min(g.pe.y-.14,g.dedo.y-.055)
 const livre=altura(pes[0].guarda)>altura(pes[1].guarda)+.005?0:1
 // A perna livre pousa antes de o apoio antigo buscar a base.
 return {livre,marcas,n:0,desvio:pes[0].guarda.desvio}
}
function pousar(freio,pe,alvo,tornozelo,dedao){
 const i=pe.lado===1?0:1
 const de=freio.marcas[i],primeiro=freio.livre===i
 const u=sat((freio.n-(primeiro?0:7))/7),v=u*u*(3-2*u)
 const arco=Math.min(.095,de.pe.distanceTo(alvo)*.16)
 alvo.lerp(de.pe,1-v)
 alvo.y+=Math.sin(Math.PI*u)*Math.max(0,arco-(de.pe.y-.14)*.5)
 tornozelo.slerp(de.q,1-v);dedao.slerp(de.qDedo,1-v)
 pe.recuo={trecho:freio,u:v}
}
export function prepararApoio(all,actor,zero,order){
 const pes=['Left','Right'].map((s,i)=>({a:all[s+'UpLeg'],b:all[s+'Leg'],c:all[s+'Foot'],dedo:all[s+'ToeBase'],lado:i?-1:1}))
 let inicio,trecho,freioRede,caminhando=false
 return (p,captada,reset)=>{
  for(const pe of pes){pe.fixo=false;pe.recuo=null}
  const vinha=caminhando&&!reset
  caminhando=!!captada.passos
  if(captada.passos){
   inicio=trecho=null
   for(const [i,pe] of pes.entries()){
    const {fase,eixo}=captada.passos[i]
    pe.fixo=true;pe.apoiado=fase==='sola';pe.fase=fase;pe.eixo=eixo
    pe.alvo=pe.origem=null
    pe.guarda={pe:pos(pe.c),dedo:pos(pe.dedo),q:pe.c.getWorldQuaternion(Q()),
     qDedo:pe.dedo.getWorldQuaternion(Q()),passo:captada.c.andar||fase!=='sola'}
   }
   return pes
  }
  if(captada.apoio){inicio=trecho=null;return pes}
  if(p.estado==='tarrafa'){
   trecho=null
   if(inicio==null||reset){
    inicio=actor.position.x
    freioRede=frear(pes,vinha)
    for(const pe of pes){
     pe.alvo=pe.origem=null
     pe.base=reset?null:pe.guarda
    }
   }
   plantarTarrafa(p,pes,actor,inicio,zero,order,freioRede)
   return pes
  }
  inicio=null
  const {andar,guarda,ataque,pico}=captada.c
  const defende=['agachado','defesa','bloqueio','quebra'].includes(p.estado)
  const contra=p.estado==='dano'&&p.contra&&!p.voo
  const fixar=!p.y&&(defende||contra||usaCetro(p.estado)||['direto','ganchoAlto','baixo'].includes(p.estado))
  if(fixar){
   const nome=defende?'defesa':p.estado
   if(reset||!trecho||nome!==trecho.nome||trecho.dir!==p.dir||Math.abs(trecho.x-actor.position.x)>1.65){
    trecho={nome,dir:p.dir,x:actor.position.x}
    if(p.id==='j'&&p.estado==='defesa')trecho.freio=frear(pes,vinha)
    for(const pe of pes){
     pe.alvo=pe.origem=null
     pe.defesa=pe.reposicao=0
     pe.entrada=pos(pe.c)
     pe.rotacao=pe.c.getWorldQuaternion(Q());pe.dedao=pe.dedo.getWorldQuaternion(Q())
     if(!reset&&pe.guarda&&pe.entrada.distanceTo(pe.guarda.pe)<.34){
      pe.entrada.copy(pe.guarda.pe);pe.rotacao.copy(pe.guarda.q)
     }
    }
   }
   firmar(p,pes,actor,trecho,zero,order,pico)
  }else trecho=null
  const piso=(andar||guarda||ataque&&p.t<Math.min(pico,8)||['agachado','defesa'].includes(p.estado))&&!p.y
  if(!fixar)for(const pe of pes){
   const {a,b,c,dedo,lado}=pe
   const livre=pos(c),altura=Math.min(livre.y-.13,pos(dedo).y-.055)
   pe.apoiado=false
   const reposicionado=Math.abs(pe.x-p.x)>90
   pe.x=p.x
   if(reset||!piso||pe.dir!==p.dir||reposicionado){pe.alvo=null;pe.origem=null}
   pe.dir=p.dir
   if(p.id==='j'&&(andar||ataque||p.estado==='pulo')){
    const avanco=andar?sat((livre.y-.12)*7):ataque?sat((p.t-2)/(pico-2))*sat((pico+4-p.t)/5):sat((8-p.t)/8)
    dedo.rotateX(-.28*avanco);dedo.updateMatrixWorld(true)
   }
   if(!piso)continue
   const centro=pos(a),dist=centro.distanceTo(pos(b))+pos(b).distanceTo(livre)
   if(pe.alvo&&(altura>.065||pe.alvo.distanceTo(livre)>.29||centro.distanceTo(pe.alvo)>dist-.002)){
    pe.origem=pe.alvo;pe.alvo=null;pe.t=0
   }
   if(pe.origem){
    const u=++pe.t/5
    const ponto=pe.origem.clone().lerp(livre,u*u*(3-2*u))
    ponto.y+=.08*Math.sin(Math.PI*u)
    duasJuntas(a,b,c,ponto,V(lado*.31,0,1).applyQuaternion(actor.quaternion))
    if(u===1)pe.origem=null
   }else{
    if(!pe.alvo&&altura<.026&&centro.distanceTo(livre)<dist-.003)pe.alvo=livre.clone()
    if(!pe.alvo)continue
    const polo=pos(b).sub(centro).projectOnPlane(livre.sub(centro).normalize())
    polo.addScaledVector(V(lado*.4,0,1).applyQuaternion(actor.quaternion),.055)
    duasJuntas(a,b,c,pe.alvo,polo)
    pe.apoiado=true
   }
  }
  if(p.estado==='rasteira'){
   const {a,b,c,dedo}=pes[0]
   // Ao recolher a perna, a ponta do pé passa por baixo do metatarso.
   if(p.t<8){
    const livre=pes[1],calcanhar=pos(livre.c)
    const dy=Math.max(.14-calcanhar.y,.057-pos(livre.dedo).y,.042-pos(all.RightToe_End).y)
    if(dy>0)duasJuntas(livre.a,livre.b,livre.c,calcanhar.add(V(0,dy,0)),pos(livre.b).sub(pos(livre.a)))
   }
   const passo=sat((p.t-5)/7),apoio=pos(c)
   // A transição do soco baixo traz o tornozelo, mas perde a
   // orientação do antepé. A sola gira rente à areia até a mão sustentar o peso.
   const base=actor.quaternion.clone().multiply(Q().setFromAxisAngle(V(0,1,0),.08+1.21*passo))
   const i=order.indexOf('LeftFoot')
   const volta=sat((p.t-23)/10)
   const q=base.clone().multiply(zero[i]).slerp(c.getWorldQuaternion(Q()),volta)
   const ponta=pos(dedo).sub(apoio).applyQuaternion(q.clone().multiply(c.getWorldQuaternion(Q()).invert()))
   const alvo=apoio.clone()
   if(p.t<=1||reset||!pes[0].origemBaixa)pes[0].origemBaixa=apoio.clone()
   alvo.lerp(pes[0].origemBaixa,1-passo)
   alvo.y=Math.max(.136,.056-ponta.y)+.005*Math.sin(Math.PI*passo)
   duasJuntas(a,b,c,alvo.lerp(apoio,volta),pos(b).sub(pos(a)))
   c.quaternion.copy(b.getWorldQuaternion(Q()).invert()).multiply(q)
   dedo.quaternion.copy(q.invert()).multiply(base.multiply(zero[i+1]))
   c.updateMatrixWorld(true)
  }
  for(const pe of pes){
   const guarda=pe.guarda??={pe:V(),dedo:V(),q:Q()}
   guarda.passo=false
   guarda.pe.setFromMatrixPosition(pe.c.matrixWorld)
   guarda.dedo.setFromMatrixPosition(pe.dedo.matrixWorld)
   pe.c.getWorldQuaternion(guarda.q)
  }
  return pes
 }
}
// Apoios em coordenadas da areia. O metatarso de trás fica plantado
// durante o impulso. Só depois de receber peso na frente o lutador
// recolhe a outra perna, com uma fase de voo curta.
function firmar(p,pes,actor,trecho,zero,order,pico){
 const {t,dir:s,estado:k}=p,j=p.id==='j',x=actor.position.x
 const ease=x=>sat(x)**2*(3-2*sat(x))
 const defesa=trecho.nome==='defesa',contra=k==='dano',ataque=!contra&&!defesa
 const cetro=usaCetro(k)
 const soco=k==='direto'||k==='ganchoAlto'
 const arranque=ataque?ease((t-(soco?4:1))/(pico-(soco?5:2))):0
 const recolhe=ataque?ease((t-pico-5)/Math.max(6,p.dur-pico-9)):0
 const pivo=arranque*(1-recolhe)
 let avanco=(x-trecho.x)*s
 if(k==='estoca'){
  // Em vazio, complete a passada que falta ao deslocamento físico.
  // O pé de trás conserva a marca de entrada até o regresso à guarda.
  const falta=.82*ease((t-8)/14)*(1-ease(avanco/.37))
  const passo=falta*ease((48-t)/16)
  actor.children[0].position.z+=passo/actor.scale.x
  actor.updateMatrixWorld(true)
  avanco+=passo
 }
 const entrada=defesa?1:ease(t/4)
 if(trecho.freio&&++trecho.freio.n>14)trecho.freio=null
 let baixar=0
 for(const pe of pes){
  const {a,b,c,dedo,lado}=pe
  const marca=cetro?passada(p,pe,avanco,trecho.x):null
  const frente=marca?marca.frente:lado===(j||!ataque?1:-1)
  const i=order.indexOf(lado===1?'LeftFoot':'RightFoot')
  const curva=marca?marca.curva:frente?-.22*Math.sin(Math.PI*arranque):(j?.97:.83)*pivo
  const giroApoio=k==='baixo'?.76-.49*pivo:1.18-.91*pivo
  const vira=marca?lado*(.52-(frente?.38:.2)*marca.pivo):frente?.08:lado*(ataque?giroApoio:.59)
  const base=actor.quaternion.clone().multiply(Q().setFromAxisAngle(V(0,1,0),vira))
  const tornozelo=base.clone().multiply(Q().setFromAxisAngle(V(1,0,0),curva)).multiply(zero[i])
  tornozelo.slerp(pe.rotacao,1-entrada)
  if(k==='baixo'&&!frente){
   // O calcanhar acompanha o joelho na descida e volta por último.
   const levanta=.21*(1-ease((t-2)/4))+.33*Math.sin(Math.PI*ease((t-13)/8))
   const lateral=V(1,0,0).applyQuaternion(base)
   tornozelo.premultiply(Q().setFromAxisAngle(lateral,levanta))
  }
  const dedao=base.multiply(zero[i+1]).slerp(k==='cometa'?pe.dedao:dedo.getWorldQuaternion(Q()),1-entrada)
  const ponta=pos(dedo).sub(pos(c)).applyQuaternion(tornozelo.clone().multiply(c.getWorldQuaternion(Q()).invert()))
  const alcance=j?.44:.36
  let distancia=frente?alcance:-alcance,altura=0
  if(marca){
   distancia=marca.distancia;altura=marca.altura
  }else if(ataque){
   if(frente){
    const ini=soco?s*(pe.entrada.x-trecho.x):alcance
    distancia=ini*(1-arranque)+.52*arranque+avanco*(soco?arranque:1)
    altura=.095*Math.sin(Math.PI*arranque)
   }else{
    const longe=sat(((p.distContato||0)-218)/77)
    const impulsao=k==='direto'?-.097+.105*longe:k==='ganchoAlto'?.195+.052*longe:-.31
    distancia=impulsao*(1-recolhe)+(avanco-alcance)*recolhe
    altura=.115*Math.sin(Math.PI*recolhe)
   }
  }else if(contra){
   const passo=ease((t-(frente?6:1))/7)
   distancia+=avanco-(frente?.12:.21)*passo*(1-ease((t-15)/12))
   altura=.15*Math.sin(Math.PI*passo)
   if(frente){distancia-=.24*(1-ease((t-4)/8));altura+=.16*(1-ease((t-2)/5))}
  }else{
   // Os empurrões da defesa chegam em parcelas. O pé de trás
   // recebe o recuo antes da reposição do pé dianteiro.
   const rejeita=avanco-pe.defesa
   if(Math.abs(rejeita)>(frente?.11:.065)||pe.reposicao){
    pe.reposicao=(pe.reposicao||0)+1
    pe.defesa+=rejeita/(5-pe.reposicao)
    altura=.049*Math.sin(Math.PI*pe.reposicao/4)
    if(pe.reposicao===4)pe.reposicao=0
   }
   distancia+=pe.defesa
  }
  const alvo=V(trecho.x+s*distancia,(j?.056:.047)+altura,-s*lado*(frente?.235:.32))
  if(!frente&&ataque){
   if(marca)alvo.x+=s*.105
   alvo.sub(ponta)
  }else alvo.y-=ponta.y
  alvo.y=Math.max(.135+altura,alvo.y)
  if(!contra&&pe.entrada.distanceTo(alvo)<.84)alvo.lerp(pe.entrada,1-entrada)
  if(k==='cometa'||k==='baixo')alvo.y=Math.max(alvo.y,.14,.058-ponta.y)
  if(soco&&!frente)alvo.y+=.12*Math.sin(Math.PI*entrada)
  if(trecho.freio)pousar(trecho.freio,pe,alvo,tornozelo,dedao)
  const quadril=pos(a),L=quadril.distanceTo(pos(b))+pos(b).distanceTo(pos(c))-.006
  const margem=Math.sqrt(Math.max(.04,L*L-(quadril.x-alvo.x)**2-(quadril.z-alvo.z)**2))
  baixar=Math.max(baixar,quadril.y-alvo.y-margem)
  if(marca?.recuo!=null){
   // A distância final entre os atores só é conhecida na trava do par.
   pe.recuo={trecho,u:marca.recuo}
  }
  pe.meta={alvo,tornozelo,dedao,frente}
  pe.fixo=true;pe.apoiado=altura<.002
 }
 actor.position.y-=baixar;actor.updateMatrixWorld(true)
 for(const {a,b,c,dedo,lado,meta} of pes){
  const {alvo,tornozelo,dedao,frente}=meta
  const polo=V(lado*(cetro?(frente?.86:.49):frente?.41:1.22-.92*pivo),.12,1).applyQuaternion(actor.quaternion)
  duasJuntas(a,b,c,alvo,polo)
  c.quaternion.copy(b.getWorldQuaternion(Q()).invert()).multiply(tornozelo)
  dedo.quaternion.copy(tornozelo.invert()).multiply(dedao)
  c.updateMatrixWorld(true)
 }
}
// Cápsulas do tórax e da coxa. Procura a menor distância entre dois
// segmentos, sem depender dos vértices do figurino.
function recuo(a,b,c,d,r,fora){
 const u=b.clone().sub(a),v=d.clone().sub(c),w=a.clone().sub(c)
 const A=u.dot(u),B=u.dot(v),C=v.dot(v),D=u.dot(w),E=v.dot(w)
 let i=sat((B*E-C*D)/Math.max(1e-9,A*C-B*B))
 const j=sat((B*i+E)/C)
 i=sat((B*j-D)/A)
 const normal=w.addScaledVector(u,i).addScaledVector(v,-j)
 const penetracao=r-normal.length()
 if(penetracao<=0)return
 normal.normalize()
 if(normal.dot(fora)<-.8)normal.copy(fora)
 return {i,normal,penetracao}
}
export function afastarBracos(all){
 const quadril=pos(all.Hips),peito=pos(all.Spine2),pescoco=pos(all.Neck)
 for(const s of ['Left','Right']){
  const a=all[s+'Arm'],b=all[s+'ForeArm'],c=all[s+'Hand'],d=all[s+'HandMiddle1']
  const inicio=pos(a),fora=inicio.clone().sub(pos(all[s==='Left'?'RightArm':'LeftArm'])).normalize()
  const coxa=pos(all[s+'UpLeg'])
  const lateral=coxa.clone().sub(pos(all[s==='Left'?'RightUpLeg':'LeftUpLeg'])).normalize()
  const volumes=[[quadril,peito,.312,fora],[peito,pescoco,.292,fora],[coxa,pos(all[s+'Leg']),.236,lateral]]
  for(let n=0;n<14;n++){
   const cotovelo=pos(b),punho=pos(c),mao=pos(d)
   let pior
   for(const [x,y,r,lado] of volumes)for(const [u,v,palma] of [[cotovelo,punho,false],[punho,mao,true]]){
    const hit=recuo(u,v,x,y,r,lado)
    if(hit&&(!pior||pior.penetracao<hit.penetracao))pior={...hit,palma}
   }
   if(!pior||pior.penetracao<.001)break
   const {i,normal,penetracao,palma}=pior
   const apoio=palma?punho.lerp(mao,i):cotovelo.lerp(punho,i)
   const origem=apoio.clone().sub(inicio)
   const ajuste=normal.addScaledVector(fora,.13).normalize().multiplyScalar(penetracao*1.32)
   girar(a,origem.clone(),origem.add(ajuste))
   if(palma||i>.45){
    const antebraco=pos(c).sub(pos(b))
    girar(b,antebraco.clone(),antebraco.addScaledVector(ajuste,.52))
   }
  }
 }
}
// O braço busca a areia a partir da escápula. Desce a clavícula primeiro,
// assenta a mão e deixa o punho acompanhar a retirada do peso.
export function apoiar(all,p,fator){
 if(!fator)return
 const j=p.id==='j',s=p.dir,a=all.RightArm,b=all.RightForeArm,c=all.RightHand
 const escapula=pos(all.RightShoulder),inicio=pos(a),vetor=inicio.clone().sub(escapula)
 const rasteira=p.estado==='rasteira'
 const alvo=(rasteira?V(-.12*s,.08,.26*s):V(-.04*s,-.26,.13*s)).normalize()
 girar(all.RightShoulder,vetor.clone(),vetor.normalize().lerp(alvo,.87*fator))
 const ombro=pos(a),alvoMao=V(ombro.x+s*(j?-.15:.13),j?(p.estado==='rasteira'?.066:.078):.246,ombro.z+s*(j?.095:.13))
 if(rasteira){
  // A carga sobe até a escápula. O calcanhar da mão procura a areia
  // a quase um braço de distância, com o cotovelo livre para recuar.
  const comprimento=ombro.distanceTo(pos(b))+pos(b).distanceTo(pos(c))-.009
  const abre=Math.sqrt(Math.max(.035,comprimento**2-(ombro.y-alvoMao.y)**2))
  alvoMao.x=ombro.x-s*.88*abre
  alvoMao.z=ombro.z+s*.475*abre
 }
 const livre=pos(c)
 const polo=pos(b).sub(ombro).normalize().lerp(rasteira?V(-1*s,-.12,.54*s):V(j?1.18*s:.65*s,j?-.61:.28,j?.11*s:.72*s),fator)
 duasJuntas(a,b,c,livre.clone().lerp(alvoMao,fator),polo)
 assentarPalma(all,p,fator)
}
export function assentarPalma(all,p,fator){
 const j=p.id==='j',s=p.dir,b=all.RightForeArm,c=all.RightHand,rasteira=p.estado==='rasteira'
 const pulso=pos(c),antebraco=pulso.clone().sub(pos(b)).normalize()
 const atual=pos(all.RightHandMiddle1).sub(pulso).normalize()
 const dir=V(-s*.96,.074,.11*s).normalize()
 if(!j)dir.set(-.84*s,-.38,.12*s).normalize()
 if(rasteira)dir.copy(antebraco).setY(0).normalize().setY(-.065).normalize()
 const correcao=Q().setFromUnitVectors(antebraco,dir)
 const novo=antebraco.clone().applyQuaternion(Q().rotateTowards(correcao,(rasteira?.765:.71)*fator))
 girar(c,atual,novo)
 const y=pos(all.RightHandIndex1).sub(pos(all.RightHandPinky1)).projectOnPlane(novo).normalize()
 const eixo=j?novo.clone().cross(V(0,-1,0)):V(0,1,0).projectOnPlane(novo)
 eixo.normalize()
 const giro=Math.atan2(novo.dot(y.clone().cross(eixo)),y.dot(eixo))
 // O pai também está rodado, por isso se conjuga o eixo
 c.quaternion.multiply(Q().setFromAxisAngle(novo.applyQuaternion(c.getWorldQuaternion(Q()).invert()),giro*fator))
 c.updateMatrixWorld(true)
}
// A retirada da palma herda a velocidade da captura. Se alguma
// falange ainda ocupa a areia, levanta o braço inteiro no ombro.
// Assim a articulação do punho não ganha flexão adicional.
export function liberarDedos(all){
 const ombro=pos(all.RightArm)
 const dedos=['Thumb','Index','Middle','Ring','Pinky'].map(n=>pos(all['RightHand'+n+'4']))
 const ponta=dedos.reduce((a,b)=>a.y<b.y?a:b)
 if(ponta.y>=.016)return
 const v=ponta.sub(ombro),d=v.length(),eixo=V(-v.z,0,v.x).normalize()
 const giro=Math.asin(Math.max(-1,(.016-ombro.y)/d))-Math.asin(v.y/d)
 girar(all.RightArm,v.clone(),v.applyAxisAngle(eixo,giro))
}
// O punho já está sobre o alvo. Gira apenas o plano do cotovelo em
// torno do eixo ombro–punho, conservando a posição da mão e do cetro.
export function abrirCotovelo(all){
 const a=all.RightArm,b=all.RightForeArm,c=all.RightHand
 const x=pos(a),y=pos(b),z=pos(c),eixo=z.clone().sub(x).normalize()
 const perna=pos(all.RightUpLeg),joelho=pos(all.RightLeg)
 const fora=perna.clone().sub(pos(all.LeftUpLeg)).normalize()
 const custo=v=>recuo(v,z,perna,joelho,.235,fora)?.penetracao||0
 let menor=custo(y)
 if(!menor)return
 const polo=y.clone().sub(x)
 let melhor
 for(let passo=1;passo<=12&&menor>.002;passo++)for(const lado of [-1,1]){
  const teste=polo.clone().applyAxisAngle(eixo,lado*passo*.14)
  const custoAtual=custo(teste.clone().add(x))
  if(custoAtual<menor){melhor=teste;menor=custoAtual}
 }
 if(melhor)duasJuntas(a,b,c,z,melhor)
}
// A ponta do pé traseiro é o eixo da arrancada. O dianteiro faz um
// passo curto enquanto descarregado. A altura da bacia respeita ambas
// as pernas antes de resolver os dois joelhos.
function plantarTarrafa(p,pes,actor,inicio,zero,order,freio){
 if(freio)freio.n=p.t
 const ease=x=>sat(x)**2*(3-2*sat(x)),t=p.t,s=p.dir
 const avanco=ease((t-8)/8),retorno=ease((t-27)/16),pivo=avanco*(1-retorno)
 // A galeria mantém o ator parado. Complete só a parcela do
 // avanço que o motor não aplicou e devolva-a durante a recolha.
 const deslocamento=(actor.position.x-inicio)*s
 actor.children[0].position.z+=Math.max(0,.25-deslocamento)*pivo/actor.scale.x
 actor.updateMatrixWorld(true)
 let baixar=0
 for(const pe of pes){
  const {a,b,c,dedo,lado,base}=pe,frente=lado===1
  const i=order.indexOf(frente?'LeftFoot':'RightFoot')
  const alivio=ease(t/3)*(1-ease((t-3)/4))
  const vira=frente?.06:-1.18+.99*pivo
  const curva=frente?-.31*alivio:1.01*pivo
  const q=actor.quaternion.clone().multiply(Q().setFromEuler(new T.Euler(curva,vira,0,'YXZ')))
  const tornozelo=q.clone().multiply(zero[i])
  const dedao=actor.quaternion.clone().multiply(Q().setFromAxisAngle(V(0,1,0),vira)).multiply(zero[i+1])
  if(base&&!freio)tornozelo.slerp(base.q,1-ease(t/5))
  const rot=tornozelo.clone().multiply(c.getWorldQuaternion(Q()).invert())
  const ponta=pos(dedo).sub(pos(c)).applyQuaternion(rot)
  const origem=V(inicio+s*(frente?.47:-.45),frente?.14:.055,s*(frente?-.21:.39))
  if(base&&!freio){
   const ponto=frente?base.pe:base.dedo
   if(Math.abs(ponto.x-origem.x)<.28)origem.copy(ponto)
  }
  const alvo=origem.clone()
  if(frente){
   const passo=ease((t-2)/5),volta=ease((t-29)/12)
   alvo.lerp(V(inicio+s*.51,.141,-s*.23),passo)
   alvo.x+=s*(deslocamento-.11)*volta
   alvo.y+=.083*alivio+.108*Math.sin(Math.PI*volta)
  }else{
   const passo=ease((t-40)/8)
   alvo.lerp(V(actor.position.x-s*.43,.055,s*.41),passo)
   alvo.y+=.09*Math.sin(Math.PI*passo)
   alvo.sub(ponta)
  }
  if(freio&&t<14)pousar(freio,pe,alvo,tornozelo,dedao)
  const x=pos(a),L=x.distanceTo(pos(b))+pos(b).distanceTo(pos(c))-.005
  const margem=Math.sqrt(Math.max(.01,L*L-(x.x-alvo.x)**2-(x.z-alvo.z)**2))
  baixar=Math.max(baixar,x.y-alvo.y-margem)
  pe.meta={alvo,tornozelo,dedao}
  pe.apoiado=frente?t>=13:t<8
 }
 actor.position.y-=baixar;actor.updateMatrixWorld(true)
 for(const {a,b,c,dedo,lado,meta} of pes){
  const {alvo,tornozelo,dedao}=meta
  const polo=V(lado===1?.31:-1.21+.95*pivo,.18,1).applyQuaternion(actor.quaternion)
  duasJuntas(a,b,c,alvo,polo)
  c.quaternion.copy(b.getWorldQuaternion(Q()).invert()).multiply(tornozelo)
  dedo.quaternion.copy(tornozelo.invert()).multiply(dedao)
  c.updateMatrixWorld(true)
 }
}

// A separação corrige a posição do modelo inteiro depois da passada.
// Descontar esse deslocamento do apoio até o pé livre trocar de marca.
// Na extensão máxima a ponta acompanha a anca sem esticar o osso.
export function ancorarRetorno(actor,p){
 if(p.estado!=='base'&&p.estado!=='defesa'&&p.estado!=='tarrafa'&&!usaCetro(p.estado))return
 const dx=actor.position.x-(p.x-900)/170
 for(const pe of actor.userData.pes||[]){
  if(p.estado==='base'&&pe.guarda)pe.guarda.desvio=dx
  if(!pe.recuo)continue
  const {a,b,c,recuo:{trecho,u}}=pe
  trecho.desvio??=dx
  const ajuste=trecho.desvio*(1-u)-dx
  if(Math.abs(ajuste)<.001)continue
  const inicio=pos(a),meio=pos(b),alvo=pos(c)
  const raio=inicio.distanceTo(meio)+meio.distanceTo(alvo)-.006
  const limite=Math.sqrt(Math.max(0,raio**2-(alvo.y-inicio.y)**2-(alvo.z-inicio.z)**2))
  const polo=meio.sub(inicio).projectOnPlane(alvo.clone().sub(inicio).normalize())
  alvo.x=inicio.x+T.MathUtils.clamp(alvo.x+ajuste-inicio.x,-limite,limite)
  duasJuntas(a,b,c,alvo,polo)
 }
}
