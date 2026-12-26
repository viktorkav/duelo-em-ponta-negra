import {tomada} from './peso.mjs'
import {usaCetro,conduzir} from './cetro.mjs'
// O Blender já resolveu o repouso de cada GLB. A trilha em disco usa
// inteiros de 16 bits, bacia em 1/4096 m e quaternion local normalizado.
import {lancar} from './tarrafa.mjs'
import * as T from 'three'
const Q=()=>new T.Quaternion(),V=(...v)=>new T.Vector3(...v)
const sat=x=>Math.min(1,Math.max(0,x)),ease=x=>sat(x)**2*(3-2*sat(x))
const deg=Math.PI/180
const rota=(x,y,z)=>Q().setFromEuler(new T.Euler(x*deg,y*deg,z*deg))
const golpeDePega=p=>p.atingidoPor==='agarrao'&&p.estado==='dano'&&p.t<=4
function tempo(marcas,t){
 for(let i=2;i<marcas.length;i+=2){
  if(t<=marcas[i])return T.MathUtils.lerp(marcas[i-1],marcas[i+1],sat((t-marcas[i-2])/(marcas[i]-marcas[i-2])))
 }
 return marcas.at(-1)
}
// Pares quadro da simulação / quadro reamostrado do FBX. O motor
// resolve antes de incrementar t. O contato de início 8 aparece em t=9.
export const trilhas={
 direto:['golpe',0,4,6,13,9,17,14,19,24,32],
 ganchoAlto:['gancho',0,25,7,41,10,50,15,65,25,91],
 tarrafa:['lança',0,10,3,17,7,26,10,30,12,36,14,43,16,49,17,49,19,49,26,59,32,68,40,77,48,84],
 salto:['chute',0,4,11,28,15,40,20,46,38,76],
 aereo:['perna',0,12,8,34,13,40,28,60],
 baixo:['baixo',0,28,8,54,11,56,22,77],
 rasteira:['rasteira',0,12,10,42,14,56,19,63,39,95],
 agarrao:['agarrar',0,21,7,39,11,57,16,92,25,115,45,180],
 devolucao:['giro',0,0,42,34,54,58,73,87,91,115],
 especial:['rede',0,35,17,87,28,128,39,170,55,216,78,279],
 chuva:['estrelas',0,12,35,90,50,109,77,149],
 estoca:['estoca',0,10,15,34,22,50,28,58,51,91],
 astro:['astro',0,1,25,24,33,36,39,40,66,76],
 gancho:['gancho',0,26,15,50,19,62,35,91],
 varrida:['varrida',0,12,19,56,24,61,46,94],
 ascensao:['alto',0,7,11,35,17,44,42,72],
 cometa:['cometa',0,20,24,76,33,91,41,106,50,119,82,161]
}
const picos={direto:9,ganchoAlto:10,tarrafa:17,salto:15,aereo:8,baixo:8,rasteira:14,agarrao:7,
 devolucao:54,especial:17,chuva:35,estoca:22,astro:33,gancho:15,varrida:19,ascensao:11,cometa:24}
export const reacoes={direto:'rosto',ganchoAlto:'peito',tarrafa:'estomago',baixo:'estomago',rasteira:'esquerda',salto:'impacto',
 aereo:'direita',agarrao:'cair',especial:['estomago','direita','estomago','peito'],devolucao:'impacto',ascensao:'peito',
 estoca:'rosto',gancho:'peito',varrida:'direita',astro:'estomago',chuva:'impacto',cometa:['estomago','esquerda','estomago','peito']}
export function escolher(p,tick){
 const {estado:k,t,atingidoPor:golpe}=p,j=p.id==='j'
 const rec=(nome,...marcas)=>({nome,tempo:tempo(marcas,t)})
 if(k==='base'||k==='dash'){
  if(Math.abs(p.v)>1||k==='dash'){
   const frente=p.v*p.dir>0,corre=k==='dash'
   return {nome:corre?(j?'corrida':'reiCorrida'):j?frente?'passo':'volta':frente?'reiPasso':'reiVolta',
    fase:Math.abs(p.passada)/(corre?471:j?243:370),andar:true}
  }
  return {nome:j?'guarda':'rei',tempo:tick,guarda:true}
 }
 if(trilhas[k])return {...rec(...trilhas[k]),espelhar:k==='direto',ataque:true,pico:picos[k]}
 if(k==='agarrado')return {...rec('cair',0,34,4,51,11,88,20,102),pega:true}
 if(k==='caido'||k==='nocaute'&&p.pousou||k==='levantar'){
  const idade=k==='caido'?t:k==='levantar'?t+15:t-p.pousou
  const levanta=k==='levantar'||k==='caido'&&t>=11
  if(levanta)return {nome:j?'subir':'joelho',tempo:tempo(j?[11,159,16,216,20,270,25,315,29,355]:[11,2,16,12,20,37,25,80,29,130],idade),solo:true}
  return {nome:'nocaute',tempo:Math.min(218,142+idade*2),solo:true}
 }
 if(k==='dano'||k==='nocaute'||k==='quique'){
  const reacao=reacoes[golpe],nome=Array.isArray(reacao)?reacao[p.ordem-1]:reacao||'peito'
  if(p.voo&&t>4||k==='quique')return {...rec(k==='nocaute'?'nocaute':'cair',4,k==='nocaute'?65:45,Math.max(8,p.voo),k==='nocaute'?142:102),voo:true}
  return {...rec(nome,1,nome==='cair'?83:11,5,nome==='cair'?89:16,p.dur,nome==='cair'?103:41),dano:true}
 }
 if(k==='bloqueio')return {...rec(j?'bloqueio':'defende',1,11,4,20,p.dur,49),bloqueio:true}
 if(k==='defesa'||k==='agachado')return {nome:p.abaixado?'agachar':j?'aparar':'protege',tempo:tick,ciclo:true}
 if(k==='pulo')return rec('salto',0,26,17,54,36,88)
 if(k==='pouso')return rec('pouso',0,0,5,23)
 if(k==='entrada')return j?rec('grito',0,0,39,48,90,128):rec('saudacao',0,12,52,98,90,183)
 if(k==='vitoria')return j?rec('punho',0,3,23,29,100,105):rec('provoca',0,65,25,113,100,180)
 if(k==='quebra')return rec('quebra',0,25,47,148)
 if(k==='surpresa')return rec('susto',0,4,16,38,55,101)
 throw Error('Sem captura para '+k)
}
export function prepararCaptura(motion,all,id,base,zero,links){
 const {ossos,j,d}=motion.capturas,clips=id==='j'?j:d
 const ordem=motion.names,indices=ordem.map(n=>ossos.indexOf(n)),mapa=ossos.map(n=>ordem.indexOf(n))
 const bones=ossos.map(n=>all[n]),pais=bones.map(b=>bones.indexOf(b.parent)),stride=ossos.length*4+3
 const brutos={},cache={},q=ossos.map(Q),globais=ossos.map(Q),prontos=ossos.map(Q)
 const atual=ossos.map(Q),anterior=ossos.map(Q),vel=ossos.map(Q)
 const atrasos=ossos.map(n=>n.includes('Hand')&&n.at(-1)>0?Math.min(3,+n.at(-1)):
  n==='Head'||n==='LeftForeArm'?3:n==='Spine2'||n==='LeftArm'||n==='Neck'?2:n==='Spine1'||n.endsWith('Shoulder')?1:0)
 const ler=nome=>{
  if(!brutos[nome]){
   const bytes=Uint8Array.from(atob(clips[nome]),x=>x.charCodeAt(0))
   brutos[nome]=new Int16Array(bytes.buffer)
  }
  return brutos[nome]
 }
 function amostra(nome,t,dest){
  const b=ler(nome),n=b.length/stride,frame=Math.min(n-1,Math.max(0,t)),i=Math.floor(frame)*stride,k=Math.min(i+stride,b.length-stride)
  const frac=frame%1,aux=Q()
  for(let a=0;a<ossos.length;a++){
   const j=a*4+3,offset=Math.min(atrasos[a]*stride,i)
   dest[a].fromArray(b,i+j-offset).normalize().slerp(aux.fromArray(b,k+j-offset).normalize(),frac)
  }
  return V().fromArray(b,i).lerp(V().fromArray(b,k),frac).divideScalar(4096)
 }
 function mundo(locais,dest){
  for(let a=0;a<ossos.length;a++){
   if(pais[a]<0)dest[a].copy(locais[a])
   else dest[a].multiplyQuaternions(dest[pais[a]],locais[a])
  }
 }
 let ultimo='',inicio=0,origem=null,ativo=false,raiz=V(),velocidade=V()
 function aplicar(p,tick,qs,pos,dt,reset,queda){
  const c=tomada(p)||escolher(p,tick)
  if(!c){ativo=false;return null}
  const {nome,guarda,andar,dano,ataque,pico}=c
  const fim=ler(nome).length/stride-1
  const tempo=c.fase!=null?c.fase%1*fim:(guarda||c.ciclo)?c.tempo%fim:c.tempo
  const centro=amostra(nome,tempo,q)
  mundo(q,globais)
  if(c.espelhar){
   const clone=globais.map(x=>x.clone())
   for(let i=0;i<ordem.length;i++){
    const n=ordem[i].replace(/Left|Right/,x=>x==='Left'?'Right':'Left'),a=ordem.indexOf(n)
    const delta=clone[indices[a]].multiply(zero[a].clone().invert())
    delta.y*=-1;delta.z*=-1
    globalsSet(i,delta)
   }
   function globalsSet(i,delta){globais[indices[i]].copy(delta).multiply(zero[i])}
  }
  const k=p.estado,pega=c.pega||k==='agarrao'&&p.t>=7&&p.t<=25&&(p.preso||p.acertou)
  if(c.ataque&&!c.espelhar){
   const ang=new T.Euler().setFromQuaternion(globais[0].clone().multiply(zero[0].clone().invert()),'YXZ').y/deg
   const correcao=rota(0,-ang+T.MathUtils.clamp(ang,-42,42),0)
   for(const r of globais)r.premultiply(correcao)
  }
  if(queda)for(const r of globais)r.premultiply(rota(-queda,0,0))
  const multi=k==='cometa'||k==='especial',fimPico=multi?(k==='cometa'?52:58):k==='agarrao'?26:pico+5
  const peso=ataque?ease((p.t-1)/(pico-1))*ease((p.dur-p.t)/(p.dur-fimPico)):dano?1-ease((p.t-(p.contra?12:4))/Math.max(4,p.dur-(p.contra?12:4))):
   c.solo||pega||c.voo?1:c.bloqueio?.97:k==='defesa'||k==='agachado'?.71:k==='vitoria'?.78:.45
  const soco=k==='direto'||k==='ganchoAlto'
  const atuacao=k==='surpresa'||k==='pulo'&&id==='d'||k==='vitoria'
  // Correção do porte da guarda na referência estática. Durante a
  // respiração e a marcha, os desvios do clipe permanecem inteiros.
  if(!cache[nome]){
   const ref=ossos.map(Q)
   const raiz=amostra(nome,0,ref)
   mundo(ref,ref)
   cache[nome]={ref,raiz}
  }
  const ref=cache[nome]
  if(guarda||andar){
   centro.z-=ref.raiz.z+(andar?(ler(nome)[fim*stride+2]/4096-ref.raiz.z)*tempo/fim:0)
   centro.y+=id==='j'?-.035:0
   if(guarda){
    const pulso=Math.sin(tick*(id==='j'?.119:.063))
    centro.z+=pulso*(id==='j'?.073:.021)
    centro.x+=Math.sin(tick*.077)*(id==='j'?.032:.009)
   }
  }else{
   centro.z=(centro.z-ref.raiz.z)*.22+pos.z*.6
   centro.x*=.55
   if(c.voo||c.solo||pega||dano||c.bloqueio||k==='pulo')centro.copy(pos)
   else centro.lerp(pos,atuacao?.89:.72*peso)
  }
  // Reorienta o braço que segurava o escudo, sem perder a rotação
  // do punho nem a transferência de peso.
  for(let i=0;i<ordem.length;i++){
   const n=ordem[i],a=indices[i],r=globais[a],braco=n.endsWith('Arm'),tronco=i<6
   if((k==='tarrafa'||k==='especial'||k==='devolucao'||usaCetro(k))&&i<18&&!(i>=10&&i<=13))continue
   if(guarda||andar){
    if(braco||n.endsWith('Shoulder')||tronco){
     const delta=r.clone().multiply(ref.ref[a].clone().invert())
     const alvo=delta.multiply(qs[i])
     r.slerp(alvo,braco?.91:tronco?.57:.67)
    }
   }else{
    const livre=n.startsWith('Left')&&braco
    const fechado=c.voo||c.solo||pega||dano&&golpeDePega(p)
    const pesoOsso=fechado?(pega||golpeDePega(p)?1:c.solo?.93:.68):
     dano||c.bloqueio?.97:k==='direto'||k==='ganchoAlto'?(braco?.85:tronco?.74:.46):
     livre&&!multi?.67:braco?.97:tronco?.9:.93
    const extremo=soco&&(tronco||n.endsWith('Shoulder'))?.98:atuacao?.86:peso*pesoOsso+(1-peso)*(braco?.38:.26)
    // O clipe de espada faz uma volta completa em alguns ataques.
    // Perto de meia-volta a menor geodésica troca de lado. O corpo
    // usa a torção de palco e tira progressivamente essa volta do osso.
    const distancia=r.angleTo(qs[i])/deg
    r.slerp(qs[i],extremo+(1-extremo)*ease((distancia-92)/86))
   }
   if(guarda&&i<6){
    const ritmo=tick*(id==='j'?.124:.065)-i*.3
    r.premultiply(rota(Math.sin(ritmo)*(i===5?1:3),Math.cos(ritmo)*3,Math.sin(ritmo)*1.7))
   }
   if((guarda||andar||ataque)&&i===5){
    const mirada=rota(id==='j'?4:7,id==='j'?-11:9,0).multiply(zero[i])
    r.slerp(mirada,(1-peso)*(k==='devolucao'?.15:.63))
   }
   if(c.voo){
    const fase=p.t/Math.max(1,p.voo)
    const s=n.startsWith('Left')?1:-1
    const desfase=i<6?i*.46:braco?3.2+s*.74:s*1.2
    const onda=Math.sin(fase*Math.PI*2-desfase)*Math.sin(Math.PI*sat(fase))
    r.premultiply(rota(onda*(i<6?14:braco?31:24),onda*8,s*onda*12))
   }
   if(braco&&!pega){
    const lado=n.startsWith('Left')?1:-1
    r.premultiply(rota(0,0,lado*(n.endsWith('ForeArm')?3:8)*(1-peso*.8)))
   }
  }
  if(k==='tarrafa')lancar(p.t,centro,globais,indices,zero,links)
  const cetro=usaCetro(k)?conduzir(p,centro,globais,indices,zero,links):null
  for(let i=0;i<ordem.length;i++)qs[i].copy(globais[indices[i]])
  const chave=nome+':'+p.estado+(dano||c.bloqueio?p.ordem:'')
  const troca=ultimo!==chave
  if(reset||!ativo)origem=null
  else if(pega||c.solo||dano||c.bloqueio||k==='quebra'||k==='pouso')origem=null
  else if(troca){
   inicio=tick;origem={q:atual.map(r=>r.clone()),v:vel.map(r=>r.clone()),p:raiz.clone(),dp:velocidade.clone()}
  }
  const u=origem?ease(k==='tarrafa'?p.t/3:(tick-inicio+1)/(c.voo?4:ataque?5:7)):1
  if(origem){
   centro.lerp(origem.p.clone().addScaledVector(origem.dp,(tick-inicio+1)*.54),1-u)
   if(u>=1)origem=null
  }
  velocidade.copy(centro).sub(raiz).clampLength(0,.09);raiz.copy(centro)
  ultimo=chave;ativo=true
  return {centro,cetro,peso,c,q,indice:indices,globais,u,origem,tempo}
 }
 function finalizar(p,tick,qs,captura,reset){
  if(!captura)return
  const {u,origem}=captura
  for(let i=0;i<ossos.length;i++){
   const j=mapa[i],pai=pais[i]
   const novo=prontos[i],osso=bones[i]
   if(j>=0){
    novo.copy(qs[j])
    if(pai>=0)novo.premultiply(qs[mapa[pai]].clone().invert())
   }else novo.copy(q[i])
   if(ossos[i].includes('Hand')&&j<0)novo.slerp(osso.quaternion,id==='d'&&ossos[i].startsWith('Right')?.94:.86)
   if(origem){
    const saida=origem.q[i].clone().multiply(Q().slerp(origem.v[i],Math.min(1,(tick-inicio+1)*.61)))
    novo.slerp(saida,1-u)
   }
   if(!reset&&!captura.impacto&&!captura.c.dano&&!captura.c.bloqueio&&!captura.c.pega&&!golpeDePega(p)&&!(p.estado==='agarrao'&&p.t>=7&&p.t<=25)){
    const limite=(j<0?31:ossos[i].endsWith('Arm')?53:ossos[i].endsWith('Leg')?43:36)*deg
    const angulo=atual[i].angleTo(novo)
    if(angulo>limite)novo.slerp(atual[i],1-limite/angulo)
   }
   anterior[i].copy(atual[i]);atual[i].copy(novo)
   vel[i].copy(anterior[i]).invert().multiply(novo)
   if(reset)vel[i].identity()
   if(j<0)osso.quaternion.copy(novo)
  }
  mundo(prontos,globais)
  for(let i=0;i<ordem.length;i++)qs[i].copy(globais[indices[i]])
 }
 // Na troca para o chute ou a devolução, a origem deve incluir a
 // flexão dos joelhos que foi calculada no palco após a captura.
 function guardarApoios(dy,centro){
  if(centro){
   raiz.copy(centro)
   velocidade.set(0,0,0)
  }
  raiz.y+=dy
  for(const j of [10,11,12,13,18,19,20,21]){
   const i=indices[j]
   atual[i].copy(bones[i].quaternion)
   vel[i].identity()
  }
 }
 return {aplicar,finalizar,guardarApoios}
}
