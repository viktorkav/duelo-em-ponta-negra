// Volumes no espaço do palco. A cápsula grossa da mão abre em raios
// menores até as falanges quando se aproxima de uma parte do corpo.
import * as T from 'three'
import {segurar,apoioEsquerdo,firmar} from './maos.mjs'
const V=(...args)=>new T.Vector3(...args),Q=()=>new T.Quaternion()
const {max,min,cos,sin,PI}=Math,grau=PI/180
const ponto=b=>V().setFromMatrixPosition(b.matrixWorld)
const sat=x=>min(1,max(0,x))
const u=V(),v=V(),w=V()
export function distancia(a,b,c,d){
 u.subVectors(b,a);v.subVectors(d,c);w.subVectors(a,c)
 const x=u.lengthSq(),y=u.dot(v),z=v.lengthSq(),m=u.dot(w),n=v.dot(w)
 const t=sat((y*n-z*m)/max(1e-12,x*z-y*y))
 const h=sat((y*t+n)/max(z,1e-12))
 return w.addScaledVector(u,sat((y*h-m)/max(1e-12,x))).addScaledVector(v,-h).length()
}
function corpo(all,l){
 const get=n=>ponto(all[l+n])
 const a=get('Arm'),b=get('ForeArm'),c=get('Hand'),m=get('HandMiddle1')
 const h=get('UpLeg'),k=get('Leg'),p=get('Foot'),t=get('Toe_End')
 return {a,b,c,m,h,k,p,t,get}
}
function arma(all){
 const {center,axis,dir}=segurar(all)
 const ponta=center.clone().addScaledVector(axis,.572)
 return [[center.clone().addScaledVector(axis,-.205),center.clone().addScaledVector(axis,.745),.035],
  [ponta.clone().addScaledVector(dir,-.17),ponta.addScaledVector(dir,.17),.042]]
}
export function prepararContorno(id,all,membros){
 const j=id==='j',direita=membros[3],esquerda=membros[1]
 const historico=new Map()
 // Uma caixa por alvo, reaproveitada em toda a busca do membro.
 const caixas=new Float64Array(6*24)
 function mover(membro,origem,eixos,alvos,tick,p,perna){
  let memoria=historico.get(membro)
  if(!memoria||tick<memoria.tick)historico.set(membro,memoria={q:Q(),anterior:Q()})
  if(tick!==memoria.tick){
   memoria.anterior.copy(memoria.q)
   memoria.tick=tick
  }
  const ant=memoria.anterior
  const q=Q(),A=V(),B=V(),girar=(a,x)=>x.subVectors(a,origem).applyQuaternion(q).add(origem)
  for(let i=0;i<alvos.length;i++){
   const [a,b,r]=alvos[i],k=i*6
   caixas[k]=min(a.x,b.x)-r;caixas[k+1]=max(a.x,b.x)+r
   caixas[k+2]=min(a.y,b.y)-r;caixas[k+3]=max(a.y,b.y)+r
   caixas[k+4]=min(a.z,b.z)-r;caixas[k+5]=max(a.z,b.z)+r
  }
  function custo(limite=Infinity){
   let pior=0
   for(let i=0;i<eixos.length;i++){
    const e=eixos[i],r=e[2]
    girar(e[0],A);girar(e[1],B)
    const x0=min(A.x,B.x)-r,x1=max(A.x,B.x)+r
    const y0=min(A.y,B.y)-r,y1=max(A.y,B.y)+r
    const z0=min(A.z,B.z)-r,z1=max(A.z,B.z)+r
    for(let j=0,k=0;j<alvos.length;j++,k+=6){
     if(y1<caixas[k+2]||y0>caixas[k+3]||x1<caixas[k]||x0>caixas[k+1]||
        z1<caixas[k+4]||z0>caixas[k+5])continue
     const alvo=alvos[j]
     pior=max(pior,alvo[2]+r-distancia(A,B,alvo[0],alvo[1]))
     if(pior>=limite)return pior
    }
   }
   return pior
  }
  const inicial=custo()
  const trava=p.contato?.t===p.t?p.contato.osso:''
  const acerta=trava==='Cetro'?membro===direita:trava.startsWith(membro===direita?'RightHand':'LeftHand')
  if((p.estado==='bloqueio'&&p.t===1&&(j||p.atingidoPor!=='baixo')||p.estado==='agarrao'||acerta)&&inicial<.15){memoria.q.identity();return}
  if(!inicial&&ant.w>.9995){memoria.q.identity();return}
  const valido=membro.admitir()
  const melhor=Q()
  let nota=Infinity
  function tentar(){
   const a=2*Math.acos(min(1,q.w)),b=q.angleTo(ant)
   const valor=a*a+.45*b*b+6*max(0,b-.27)**2
   if(valor>=nota)return
   const pen=custo(Math.sqrt((nota-valor)/2500)),c=valor+2500*pen*pen
   if(c<nota&&(a===0||valido(q))){
    nota=c
    melhor.copy(q)
   }
  }
  tentar()
  if(ant.w<.99999){q.copy(ant);tentar();q.slerp(Q(),.45);tentar()}
  const eixo=eixos[0][1].clone().sub(origem).normalize()
  const x=V(0,1,0)
  if(Math.abs(eixo.y)>.88)x.set(1,0,0)
  x.projectOnPlane(eixo).normalize()
  const y=V().crossVectors(eixo,x),r=V()
  for(let i=0;i<12;i++){
   const t=i*PI/6
   r.copy(x).multiplyScalar(cos(t)).addScaledVector(y,sin(t))
   for(const a of [3,7,12,18,26,35]){
    if((a*grau)**2>=nota)break
    q.setFromAxisAngle(r,a*grau);tentar()
   }
  }
  if(nota>.14&&inicial){
   const giro=Q()
   for(const a of [-12,12,-22,22,-34,34]){
    giro.setFromAxisAngle(eixo,a*grau)
    q.copy(giro);tentar()
    for(let i=0;i<8;i++){
     r.copy(x).multiplyScalar(cos(i*PI/4)).addScaledVector(y,sin(i*PI/4))
     for(const d of [9,18,28]){q.setFromAxisAngle(r,d*grau).multiply(giro);tentar()}
    }
   }
  }
  // Um cotovelo encaixado entre a cintura e o joelho não consegue
  // escapar só com a órbita curta. Abrir o braço por cima, sem sair
  // do cone permitido. Aproximar a borda em passos cada vez menores.
  if(nota>1&&inicial&&!perna){
   const giro=Q()
   for(const a of [0,-45,45,-72,72]){
    giro.setFromAxisAngle(eixo,a*grau)
    for(let i=0;i<16;i++){
     r.copy(x).multiplyScalar(cos(i*PI/8)).addScaledVector(y,sin(i*PI/8))
     for(const d of [15,30,45,60]){q.setFromAxisAngle(r,d*grau).multiply(giro);tentar()}
    }
    if(nota<1)break
   }
  }
  if(nota>.16&&inicial){
   const base=Q()
   for(const a of [8,4,2]){
    base.copy(melhor)
    for(const n of [eixo,x,y])for(const s of [-1,1]){
     q.setFromAxisAngle(n,s*a*grau).multiply(base);tentar()
    }
   }
  }
  memoria.q.copy(melhor)
  if(melhor.w===1)return
  const raiz=membro.cadeia[0],pai=raiz.parent.getWorldQuaternion(Q())
  raiz.quaternion.premultiply(pai.clone().invert().multiply(melhor).multiply(pai))
  raiz.updateMatrixWorld(true)
  if(perna)membro.registrar(tick)
 }
 return (p,tick)=>{
  const base=ponto(all.Hips),peito=ponto(all.Spine2),nuca=ponto(all.Neck),cabeca=ponto(all.Head)
  const tronco=[[base,peito,j?.276:.264],[peito,nuca,j?.246:.202],[nuca,cabeca,.211]]
  const l=corpo(all,'Left'),r=corpo(all,'Right')
  const perna=o=>[[o.h,o.k,j?.218:.267],[o.k,o.p,j?.135:.157],[o.p,o.t,.113]]
  const braco=o=>[[o.a,o.b,.104],[o.b,o.c,.095],[o.c,o.m,.106]]
  if(r.p.y>.175){
   const alvo=perna(l).slice(1)
   mover(membros[2],r.h,[[r.k,r.p,.047],[r.p,r.t,.045]],alvo,tick,p,true)
   r.k=r.get('Leg');r.p=r.get('Foot');r.t=r.get('Toe_End')
  }
  const volumes=[...tronco,...perna(l),...perna(r)]
  // Quadril, bolsos da jardineira e abas do manto sobressaem da coxa.
  for(const o of [l,r]){
   const faixa=o.h.clone().lerp(o.k,.24)
   volumes.push([faixa,base,j?.252:.254])
  }
  // A túnica de Melchior fecha o vão entre as coxas. A barra segue
  // os dois joelhos mesmo quando um deles cruza a frente do quadril.
  if(!j){
   const costura=(o,t)=>o.h.clone().lerp(o.k,t)
   for(const t of [.4,.74])volumes.push([costura(l,t),costura(r,t),.214])
  }
  const prende=!j&&apoioEsquerdo(p)
  function afastar(m,o,outro,cetro){
   // Com as duas mãos no cabo, a distância entre as palmas vem
   // da empunhadura. A cápsula da haste precisa tocar os dedos.
   const rival=braco(outro)
   if(prende>.45){
    rival.length=1
    // Na pega dupla o cabo pode encostar nas falanges. Uma mão
    // continua sendo obstáculo para a outra, inclusive no bloqueio.
    if(m===esquerda)rival.push([outro.c,outro.m,.076])
   }
   const alvos=[...volumes,...rival]
   // Enquanto a mão de apoio chega ao cabo ou sai dele, o antebraço
   // passa rente à cintura e guarda mais distância.
   const chega=m===esquerda&&prende>0&&prende<1
   const eixos=[[o.b,o.c,chega?.052:.032],[o.c,o.m,.065]]
   if(cetro)eixos.push(...arma(all))
   if(alvos.some(([a,b,f])=>distancia(o.c,o.m,a,b)<f+.22)){
    for(const n of ['Thumb','Index','Middle','Ring','Pinky']){
     const raiz=o.get('Hand'+n+'1'),meio=o.get('Hand'+n+'3'),fim=o.get('Hand'+n+'4')
     eixos.push([raiz,meio,.046],[meio,fim,.046])
    }
   }
   mover(m,o.a,eixos,alvos,tick,p,false)
  }
  afastar(direita,r,l,!j&&!(p.estado==='nocaute'&&p.t>3))
  if(prende){
   firmar(all,p,prende)
   esquerda.aplicar(tick,p.estado==='bloqueio'&&p.t===1,p,tick)
  }
  afastar(esquerda,prende?corpo(all,'Left'):l,corpo(all,'Right'),false)
 }
}
