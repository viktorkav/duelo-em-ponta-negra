import {unir} from './arremesso.mjs'
import {abrirCotovelo} from './apoios.mjs'
// As duas malhas usam o mesmo conjunto de poses. Resolve o par depois
// da segunda pose e antes da rede, das sombras, dos rastros e da câmera.
import * as T from 'three'
import {pegada,empunhar} from './maos.mjs'
const pares=new WeakMap()
const ponto=(a,n)=>new T.Vector3().setFromMatrixPosition(a.all[n].matrixWorld)
const segmentos=[
 ['Hips','Spine2',.223],['Spine2','Neck',.212],['Neck','Head',.163],
 ...['Left','Right'].flatMap(s=>[
  [s+'UpLeg',s+'Leg',.149],[s+'Leg',s+'Foot',.097],[s+'Foot',s+'ToeBase',.091],
  [s+'Arm',s+'ForeArm',.104],[s+'ForeArm',s+'Hand',.091],[s+'Hand',s+'HandMiddle1',.096]])
]
// Tronco, cabeça, coxas e canelas: onde a mão do cetro não pode parar.
const volumes=a=>segmentos.filter(([n])=>!/Foot|Arm|Hand/.test(n)).map(([n,f,r])=>({a:ponto(a,n),b:ponto(a,f),r}))
// A estrela prende a haste no golpe. Se a mão ainda sobra dentro da
// perna do rival, é o corpo de Melchior que recua o que falta.
function afastar(a,corpos){
 const v=ponto(a,'RightHand'),w=ponto(a,'RightHandMiddle1'),q=new T.Vector3(),l=new T.Line3(),dir=a.p.dir
 let recuo=0
 for(let i=0;i<=4;i++)for(const {a:x,b:y,r} of corpos){
  const m=v.clone().lerp(w,i/4)
  // O ponto mais próximo muda com o recuo: três passos bastam.
  for(let k=0,dx=0;k<3;k++){
   l.set(x,y).closestPointToPoint(m,true,q)
   const h=(r+.085)**2-(m.y-q.y)**2-(m.z-q.z)**2,falta=h>0?dir*(m.x-q.x)+Math.sqrt(h):0
   if(falta<=0)break
   dx+=falta;m.x-=dir*falta;recuo=Math.max(recuo,dx)
  }
 }
 recuo=Math.min(recuo,.12)
 // Na pausa a conta se repete igual; ao sair dela, o recuo se dissolve.
 if(recuo)mover(a,-dir*recuo)
 a.sobra=-dir*recuo
}
function corpo(a){
 const amostras=[]
 for(const [nome,fim,r] of segmentos){
  const v=ponto(a,nome),w=ponto(a,fim),n=Math.ceil(v.distanceTo(w)/.084)
  for(let i=0;i<=n;i++){
   const p=v.clone().lerp(w,i/n)
   amostras.push({x:p.x,y:p.y,z:p.z,r})
  }
 }
 return amostras
}
// Suporte das cápsulas no eixo da luta. Comprime a profundidade para
// também separar silhuetas que passariam uma atrás da outra na lateral.
function limite(v,alvos,dir,profundidade=.38){
 let max=-Infinity
 for(const w of alvos){
  const r=v.r+w.r,dy=v.y-w.y
  if(Math.abs(dy)>=r)continue
  const dz=(v.z-w.z)*profundidade,h=r*r-dy*dy-dz*dz
  if(h>0)max=Math.max(max,dir*(v.x-w.x)+Math.sqrt(h))
 }
 return max
}
function mover(a,dx){
 if(!dx)return
 a.actor.position.x+=dx
 a.actor.updateMatrixWorld(true)
}
function cetro(a){
 const {center,axis}=pegada(a.all,'Right')
 a.all.Cetro.position.copy(center).addScaledVector(axis,.572)
 a.all.Cetro.updateMatrixWorld()
}
// Mira o ponto de apoio sem alongar ossos. O giro vem do ombro ou
// da anca, preservando o alinhamento entre cotovelo, punho e dedos.
function mirar(a,b,c,dir,peso=Math.max(0,1-(a.p.t-c.t)/4)){
 if(!peso||a.p.estado==='agarrao')return
 const pe=c.osso==='RightToeBase',chave=pe?'RightUpLeg':'RightArm'
 const osso=a.all[chave],origem=ponto(a,chave)
 const v=ponto(a,c.osso).sub(origem),w=ponto(b,c.alvo).sub(origem)
 if(pe&&a.p.estado==='rasteira')w.y=Math.min(v.y,.19-origem.y)
 // A escápula lança os nós dos dedos pela borda externa do joelho.
 if(a.p.estado==='baixo')w.z+=.188*dir
 if(c.guia)w.copy(c.guia).sub(origem)
 // O queixo já recuou na pausa. Desce o braço até a borda da gola
 // e dá espaço à ponta longa da estrela, compensando a pega nos dedos.
 if(b.p.contra&&a.p.estado==='estoca')w.y-=.22
 const raio=v.length()
 w.x=dir*Math.sqrt(Math.max(.08,raio*raio-w.y*w.y-w.z*w.z))
 const rot=new T.Quaternion().setFromUnitVectors(v.normalize(),w.normalize())
 const max=pe?.48:c.osso==='Cetro'?.98:.43
 const passo=new T.Quaternion().rotateTowards(rot,max*peso)
 const pai=osso.parent.getWorldQuaternion(new T.Quaternion())
 a.repor={osso,q:osso.quaternion.clone()}
 osso.quaternion.premultiply(pai.clone().invert().multiply(passo).multiply(pai))
 osso.updateMatrixWorld(true)
 if(a.p.estado==='varrida'){
  a.bracos=[a.all.RightForeArm,a.all.RightHand].map(b=>[b,b.quaternion.clone()])
  abrirCotovelo(a.all)
 }
 if(c.osso==='Cetro'){
  cetro(a)
  if(a.actor.userData.pega){
   a.bracos=[a.all.LeftArm,a.all.LeftForeArm,a.all.LeftHand].map(b=>[b,b.quaternion.clone()])
   empunhar(a.all,dir,a.actor.userData.pega)
  }
 }
}
// A faísca da Estrela-Guia fica na borda do tronco ou do escudo.
// Converte as medidas de guia() para o palco pela distância entre as
// vértebras, antes de projetar. A escala da câmera cancela nos dois eixos.
function pontoGuia(b,c,dir,ordem){
 const alvo=ponto(b,'Spine2'),ventre=ponto(b,'Spine1')
 const escala=T.MathUtils.clamp(Math.hypot(alvo.x-ventre.x,alvo.y-ventre.y)/33,.004,.0059)
 const frente=Math.min(dir*alvo.x,dir*ventre.x)
 alvo.x=dir*(frente-(c.defesa?88:52)*escala)
 if(c.defesa)for(const lado of ['LeftHand','RightHand']){
  alvo.x=dir*Math.min(dir*alvo.x,dir*ponto(b,lado).x-.12)
 }
 // Compensa o encurtamento do eixo na órbita da câmera e a diferença
 // entre o centro da palma e o encaixe da gema nas falanges.
 if(!c.defesa){
  alvo.x-=dir*[-.056,.175,.076,.257][ordem-1]
  alvo.y-=[.044,.028,.026,.044][ordem-1]
  if(ordem===1)alvo.z-=dir*.16
 }
 alvo.y-=(c.defesa?[1,44,17,28]:[1,6,17,14])[ordem-1]*escala
 return alvo
}
function resolver(a,b){
 const p=a.p,o=b.p,c=p.contato,dir=Math.sign(o.x-p.x)||p.dir
 const cometa=p.estado==='cometa',batida=cometa&&c&&p.t-c.t<4
 const guia=batida?pontoGuia(b,c,dir,p.ordem):null
 const arma=cometa||c?.osso==='Cetro'||!c&&['varrida','astro','estoca','gancho'].includes(p.estado)
 if(arma)cetro(a)
 const remoto=c?.osso==='Estrela'||c?.osso==='Malha'
 if(cometa&&Number.isFinite(p.alvo)){
  // O avanço extra só existe na apresentação do especial. O motor conserva
  // o alcance, a colisão e o recuo originais, mesmo no limite da arena.
  const u=Math.max(0,Math.min(1,(p.t-9)/14,(79-p.t)/17))
  const avanco=Math.max(0,p.dir*(p.alvo-p.x)/170-1.445)
  mover(a,dir*avanco*u*u*(3-2*u))
  cetro(a)
  if(batida)mirar(a,b,{...c,osso:'Cetro',guia},dir)
  // O segundo arco sobe até a guarda baixa. Antes de a colisão mudar
  // a pose do alvo, já se alinham ombro, antebraço e haste ao escudo.
  if(p.t>=30&&p.t<=32){
   const defesa=o.estado==='defesa'||o.estado==='bloqueio'
   const guia=pontoGuia(b,{defesa},dir,2)
   guia.y-=.045*(33-p.t)
   mirar(a,b,{osso:'Cetro',alvo:'Spine2',guia},dir,(p.t-29)/4)
  }
 }
 if(cometa||Math.abs(o.x-p.x)<640||c&&!remoto){
  // Se a ponta ainda viaja depois da extensão, conduzir a haste
  // até o lado exposto da guarda no mesmo plano do futuro contato.
  if(!c&&p.estado==='estoca'&&p.t>=22&&p.t<28&&o.estado==='defesa'){
   const guia=ponto(a,'Cetro').lerp(ponto(b,'LeftHand'),(p.t-21)/7)
   mirar(a,b,{osso:'Cetro',alvo:'LeftHand',guia},dir,1)
  }
  if(c&&!remoto)mirar(a,b,c,dir,p.estado==='baixo'&&p.t-c.t<3?1:undefined)
  const alvos=corpo(b),partes=corpo(a)
  const profundidade=cometa||arma&&!c?1:c&&!remoto&&(p.estado==='baixo'||p.estado==='rasteira'||p.estado==='ganchoAlto')?1:.38
  let ajuste=-Infinity
  for(const v of partes)ajuste=Math.max(ajuste,limite(v,alvos,dir,profundidade))
  if(arma&&!cometa){
   const ponta=ponto(a,'Cetro')
   ponta.r=o.contra&&p.estado==='estoca'?0.168:c?.113:.15
   ajuste=Math.max(ajuste,limite(ponta,alvos,dir))
  }
  let fechar=0
  if(c&&!remoto&&p.t-c.t<7){
   // O primeiro apoio bloqueia o avanço. Após o impacto, devolve o
   // deslocamento ao recuo físico em seis quadros de simulação.
   const v=ponto(a,c.osso)
   v.r=arma?.113:.092
   const apoio=limite(v,alvos,dir,profundidade)
   if(Number.isFinite(apoio)){
    ajuste=Math.max(ajuste,apoio)
    if(arma){
     // Depois do primeiro impacto o empurrão já pertence ao motor.
     // Dissipa apenas a correção inicial, sem puxar de volta o atingido.
     if(p.t===c.t)a.encoste=apoio
     fechar=(a.encoste||0)*(1-(p.t-c.t)/7)
    }else fechar=Math.min(0,apoio)*(1-(p.t-c.t)/7)
   }
  }
  if(batida){
   const peso=1-(p.t-c.t)/4
   fechar=dir*(ponto(a,'Cetro').x-guia.x)*peso
   ajuste=Math.max(ajuste,fechar)
  }
  const delta=Math.max(ajuste,fechar)*dir
  // O ajuste de contato não arrasta as duas botas do atacante.
  const parcela=arma?0:remoto?.84:.48
  mover(a,-delta*parcela);mover(b,delta*(1-parcela))
  if(arma)cetro(a)
 }
}
// Tempo de contato e distância entre os apoios na pose de extensão.
const passos={varrida:[19,2.5],gancho:[15,1.3],astro:[33,2.04],cometa:[24,1.67]}
// A correção é relativa ao motor. Um novo impacto pode abrir espaço,
// mas só o passo do atacante pode fechar a distância que falta.
function acompanhar(j,d,tick,presos){
 const raiz=a=>(a.p.x-900)/170
 const novo=!j.ultimo||tick<j.ultimo.tick
 const atacante=j.p.contato?j:d.p.contato?d:null
 const toque=atacante&&atacante.p.t===atacante.p.contato.t
 const anterior=a=>novo?0:a.ultimo.desvio
 const alvos=[j.actor.position.x-raiz(j),d.actor.position.x-raiz(d)]
 const dir=d.p.dir,t=d.p.t,k=d.p.estado
 const distancia=Math.abs(raiz(j)-raiz(d))
 const arco=passos[k]
 if(!presos&&arco&&atacante!==j&&distancia<5.5){
  const [fim,alcance]=arco
  const separacao=alvos[1]-alvos[0]
  if(t<fim){
   // Na preparação é o pé de Melchior que encontra a distância.
   const guarda=j.p.estado==='defesa'
   const passo=alcance+(guarda&&k==='cometa'?.24:0)-distancia
   alvos[1]=-dir*(k==='cometa'?passo:Math.max(0,passo))*T.MathUtils.smoothstep(t,Math.max(0,fim-18),fim-2)
   alvos[0]=0
  }else if(atacante===d){
   const defesa=d.p.contato.defesa
   const falta=t-d.p.contato.t
   let passo=separacao
   if(k==='cometa'&&!toque&&t<50){
    const ordem=d.p.ordem
    const proximo=(defesa?[1.86,2,2.1]:[1.57,1.75,1.81])[ordem-1]
    const peso=T.MathUtils.smoothstep(falta,1,7)
    passo=T.MathUtils.lerp(anterior(d)-anterior(j),dir*(distancia-proximo),peso)
   }
   if(k==='cometa'&&defesa&&t>50){
    // Ao baixar a guarda, o cotovelo ainda cobre a barriga. Recolher
    // a estrela pelo lado exposto até a haste subir de novo.
    const espaco=dir*(ponto(j,'LeftForeArm').x-ponto(d,'Cetro').x)
    passo-=dir*Math.max(0,.213-espaco)*(1-T.MathUtils.smoothstep(t,62,73))
   }
   // Só o impacto lança a vítima. O avanço da arma nunca a puxa.
   const sobra=dir*(anterior(d)-anterior(j)-passo)
   alvos[0]=toque?anterior(j)+dir*Math.max(0,sobra-.08):0
   alvos[1]=alvos[0]+passo
  }
 }
 const bote=presos&&k==='varrida'&&j.p.t<6&&!novo
 const inicia=bote&&j.ultimo.estado!=='agarrao'
 for(const [i,a] of [j,d].entries()){
  const x=raiz(a),p=a.p
  let antes=anterior(a),desvio=alvos[i],recuo=0
  // Se o bote interrompe o preparo da varrida, devolver aos poucos
  // o recuo do pé de Melchior. No abraço vale a posição de unir().
  if(a===d&&bote){
   recuo=inicia?antes:a.ultimo.recuo
   desvio+=recuo*(1-j.p.t/6)**1.5
  }
  if(!novo&&!presos){
   const pausa=tick===a.ultimo.tick||p.dur&&p.t>0&&a.ultimo.estado===p.estado&&a.ultimo.t===p.t
   if(pausa)desvio=antes
   else if(!toque){
    const dx=x-a.ultimo.x
    antes+=a.sobra||0
    const ar=p.y&&p.estado==='dano'
    const abre=(desvio-antes)*p.dir<0
    const passo=ar?Math.min(.06,.39*Math.abs(dx)):abre?.092:Math.min(.089,.018+.62*Math.abs(dx)+Math.abs(antes-desvio)*.16)
    desvio=antes+T.MathUtils.clamp(desvio-antes,-passo,passo)
   }
  }
  a.ultimo={tick,estado:p.estado,t:p.t,x,desvio,recuo}
  a.sobra=0
  mover(a,x+desvio-a.actor.position.x)
 }
 if(atacante){
  const c=atacante.p.contato
  if(c.osso==='Cetro')cetro(atacante)
  if(c.osso==='Malha'||c.osso==='Estrela'){
   const b=atacante===j?d:j,v=ponto(b,c.alvo)
   v.x-=atacante.p.dir*.218
   atacante.all[c.osso].position.copy(v);atacante.all[c.osso].updateMatrixWorld()
  }
 }
}
export function juntar(motion,id,actor,all,aplicar,rede,anatomia){
 const par=pares.get(motion)??{}
 pares.set(motion,par)
 for(const n of ['Malha','Estrela','Cetro'])all[n]=new T.Object3D()
 const eu=par[id]={actor,all,rede,anatomia,piso:0}
 return (p,tick)=>{
  anatomia.repor()
  if(eu.bracos){
   for(const [osso,q] of eu.bracos){osso.quaternion.copy(q);osso.updateMatrixWorld(true)}
   eu.bracos=null
  }
  if(eu.repor){
   eu.repor.osso.quaternion.copy(eu.repor.q)
   eu.repor.osso.updateMatrixWorld(true)
   eu.repor=null
  }
  if(aplicar(p,tick,id==='d'&&par.j?.p?Math.abs(p.x-par.j.p.x):Infinity))eu.piso=actor.position.y
  eu.p=p;eu.tick=tick
  const {j,d}=par
  // Na arena a dupla é animada em sequência, antes da renderização.
  // Resolver o Pescador uma só vez, já com os contatos de Melchior.
  // Fora da cena cada ator continua disponível logo após anim().
  eu.aguarda=id==='j'&&d&&actor.parent?.isScene&&actor.parent===d.actor.parent
  if(eu.aguarda)return
  if(!j||!d||id!=='d'||j.tick!==tick){
   anatomia.aplicar(tick,p)
   if(!j||!d)rede?.(p)
   return
  }
  const livres=!j.p.contato&&!d.p.contato&&(j.p.y||d.p.y)&&d.p.estado!=='ascensao'&&j.p.estado!=='aereo'
  for(const a of [j,d]){
   const x=(a.p.x-900)/170
   if(a.actor.position.x!==x||a.actor.position.y!==a.piso){
    a.actor.position.set(x,a.piso,0);a.actor.updateMatrixWorld(true)
   }
  }
  j.anatomia.repor()
  if(!livres)d.anatomia.antecipar(d.p)
  const presos=!livres&&unir(j,d)
  if(!livres&&!presos){
   if(j.p.contato)resolver(j,d)
   else if(d.p.contato)resolver(d,j)
   else if(d.p.estado==='cometa'||(j.p.dur||d.p.dur)&&Math.abs(j.p.x-d.p.x)<480)resolver(d,j)
  }
  // Quando a tarrafa intercepta a chuva à queima-roupa, o braço
  // recolhe a haste por fora dos punhos que ainda seguram a alça.
  if(d.p.estado==='surpresa'&&d.p.t<=3){
   const espaco=Math.abs(d.p.x-j.p.x)/170
   const peso=(1-T.MathUtils.smoothstep(espaco,2.45,3.05))*(1-T.MathUtils.smoothstep(d.p.t,1,4))
   const a=d.all.RightArm
   d.bracos=[[a,a.quaternion.clone()]]
   const eixo=new T.Vector3(0,1,-.31*d.p.dir).normalize().applyQuaternion(a.parent.getWorldQuaternion(new T.Quaternion()).invert())
   a.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(eixo,-.74*peso))
   a.updateMatrixWorld(true)
  }
  acompanhar(j,d,tick,presos)
  j.anatomia.aplicar(tick,j.p)
  const colado=!presos&&Math.abs(j.actor.position.x-d.actor.position.x)<2.2
  const corpos=colado?volumes(j):null
  d.anatomia.aplicar(tick,d.p,corpos)
  if(corpos&&d.p.contato?.osso==='Estrela')afastar(d,corpos)
  // O apoio do arranque é a ponta do pé, já com o tornozelo
  // corrigido. Repor a altura até a sola tangenciar o chão.
  if(j.p.estado==='dash'||j.p.estado==='base'&&j.p.anterior==='dash'&&j.p.t<7){
   const altura=Math.min(...['Left','Right'].map(l=>j.all[l+'ToeBase'].matrixWorld.elements[13]))
   const planta=j.p.estado==='dash'?Math.max(0,.079-altura):Math.min(0,.065-altura)
   if(planta){j.actor.position.y+=planta;j.actor.updateMatrixWorld(true)}
  }
  j.rede(j.p)
 }
}
