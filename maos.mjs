import {duasJuntas} from './apoios.mjs'
import * as T from 'three'
const v=(...a)=>new T.Vector3(...a),q=()=>new T.Quaternion()
const PALMA_REDE=65*Math.PI/180,PALMA_GUARDA=30*Math.PI/180
const pos=b=>b.getWorldPosition(v())
function base(z,y){
 const x=v().crossVectors(y,z).normalize()
 return q().setFromRotationMatrix(new T.Matrix4().makeBasis(x,z.clone().cross(x),z))
}
export function prepararMaos(all,order,zero,links,id){
 const maos=['Left','Right'].map(side=>{
  const key=side+'Hand',get=n=>pos(all[key+n]),i=order.indexOf(key),s=side==='Right'?1:-1
  const z=get('Middle1').sub(get('')).normalize(),y=get('Index1').sub(get('Pinky1')).normalize()
  const normal=y.clone().cross(z).normalize().multiplyScalar(s)
  const rest=base(z,y).invert().multiply(zero[i])
  const eixo=links[i-1].vec.clone().applyQuaternion(zero[i-1].clone().invert())
  const foreRest=base(links[i-1].vec,y).invert().multiply(zero[i-1])
  // Cada falange aponta numa direção da base da mão (palma, lateral,
  // frente). No Pescador a base do polegar contorna o indicador e a
  // ponta se apoia por fora. As duas mãos do modelo têm comprimentos
  // diferentes. Melchior conserva a oposição que envolve o cetro.
  const lateral=id==='j'?y.clone().projectOnPlane(z).normalize():y
  const polegar=id==='d'?[[.92,.16,.55],[.27,-.52,1],[-.49,-.82,.81]]:
   s===-1?[[.96,.23,0],[1,-.56,.03],[.47,-.84,1.01]]:
    [[.92,.47,.19],[.97,-.59,.28],[.16,-.95,.7]]
  const dedos=[]
  for(const name of ['Thumb','Index','Middle','Ring','Pinky']){
   const cadeia=q()
   for(let n=1;n<4;n++){
    const b=all[key+name+n],f=get(name+(n+1)).sub(get(name+n)).normalize()
    const segura=id==='d'&&s===1
    const toward=name==='Thumb'?normal.clone().addScaledVector(y,segura?-1.03:-1.45).addScaledVector(z,segura?1.6:.62).normalize():normal
    const axis=f.clone().cross(toward).normalize()
    const local=axis.applyQuaternion(b.getWorldQuaternion(q()).invert())
    const flex=name==='Thumb'?(segura?[0,.82,.65,.64]:[0,.78,.6,.63])[n]:[0,1.07,1.35,.93][n]
    const inicial=b.quaternion.clone(),ref=inicial.clone()
    const abrir=normal.clone().applyQuaternion(b.getWorldQuaternion(q()).invert())
    if(name==='Thumb'){
     const [a,bend,c]=polegar[n-1]
     const alvo=normal.clone().multiplyScalar(a).addScaledVector(lateral,bend).addScaledVector(z,c).normalize()
     const global=b.getWorldQuaternion(q())
     const ajuste=q().setFromUnitVectors(f,alvo.applyQuaternion(cadeia.clone().invert()))
     ref.multiply(global.clone().invert().multiply(ajuste).multiply(global))
     cadeia.multiply(ajuste)
     dedos.push({b,local,flex,ref,name,n,inicial,abrir})
    }else dedos.push({b,local,flex,ref,name,n,abrir})
   }
  }
  return {i,s,rest,eixo,dedos,key,foreRest}
 })
 // Se o golpe for cortado, a mão guarda o feixe na primeira guarda.
 let pendente=false,retorno=0
 return (qs,k,gate,dt,reset,p,tick,captada)=>{
  let sobe=0,abre=0
  if(id==='j'){
   if(reset){pendente=false;retorno=0}
   const lance=k==='tarrafa'||k==='devolucao'||k==='especial'
   const guarda=k==='base'||k==='defesa'||k==='agachado'
   if(lance)pendente=true
   if(!guarda)retorno=0
   if(guarda&&(pendente||retorno))retorno+=dt
   const t=lance?p.t-(k==='tarrafa'?30:k==='devolucao'?63:58):retorno
   if(t>0){
    sobe=T.MathUtils.smoothstep(t,0,9)*(1-T.MathUtils.smoothstep(t,12,18))
    abre=T.MathUtils.smoothstep(t,11,13)*(1-T.MathUtils.smoothstep(t,13,17))
    if(t>=12)pendente=false
    if(t>=18)retorno=0
    // O cotovelo baixa junto às costelas. O antebraço sobe pela
    // lateral da manga e a mão vira para a presilha do ombro.
    const apontar=(i,x,y,z)=>qs[i].slerp(q().setFromUnitVectors(links[i].vec,v(x,y,z).normalize()).multiply(zero[i]),sobe)
    apontar(15,-.385,-1,.14)
    apontar(16,-.322,1,-.136)
   }
  }
  for(const m of maos){
   const {i,s,rest,eixo,dedos}=m
   const dir=eixo.clone().applyQuaternion(qs[i-1]).normalize()
   if(!reset&&m.dir&&!(id==='j'&&captada.impacto)){
    const change=q().setFromUnitVectors(m.dir,dir)
    const limite=Math.min(1.03,.93*dt)
    if(change.angleTo(q())>limite)dir.copy(m.dir).applyQuaternion(q().rotateTowards(change,limite))
   }
   const giro=k==='direto'&&s===1?gate(1,8,13,22):k==='tarrafa'?gate(9,16,24,38)*.43:0
   const apoio=k==='levantar'?gate(-1,2,6,10):0
   const y=v(s*giro,1,0).normalize().applyQuaternion(q().setFromUnitVectors(v(0,0,1),dir))
   if(id==='d'&&s===1&&apoio)y.lerp(v(0,1,0).projectOnPlane(dir).normalize(),apoio).normalize()
   if(id==='j'&&s===1&&(sobe||k==='vitoria')){
    // Com o antebraço em pé, "polegar para cima" não orienta mais nada:
    // a mão passava do ponto em que alguém ainda gira o antebraço, e o
    // ombro se torcia atrás dela. A palma segue a dobra do cotovelo: na
    // vitória, com o mesmo giro da guarda; com a rede, virada ao ombro.
    const ombro=links[i-2].vec.clone().applyQuaternion(zero[i-2].clone().invert()).applyQuaternion(qs[i-2]).negate().projectOnPlane(dir)
    if(ombro.lengthSq()>.02){
     ombro.normalize().applyAxisAngle(dir,k==='vitoria'?PALMA_GUARDA:PALMA_REDE)
     const volta=Math.atan2(dir.dot(y.clone().cross(ombro)),y.dot(ombro))
     y.applyAxisAngle(dir,volta*(k==='vitoria'?1:sobe))
    }
   }
   const plantaDireita=s===1&&captada.palma
   if(plantaDireita)y.copy(dir).cross(v(0,-1,0)).normalize()
   const cetro=s===1&&captada.cetro
   if(cetro)y.copy(cetro.eixo).projectOnPlane(dir).normalize()
   if(!reset&&m.y){
    const anterior=m.y.clone().applyQuaternion(q().setFromUnitVectors(m.dir,dir)).projectOnPlane(dir).normalize()
    let roll=Math.atan2(dir.dot(anterior.clone().cross(y)),anterior.dot(y))
    const voltaCetro=k==='varrida'&&p.t>=27
    const step=plantaDireita?.53:voltaCetro&&cetro?.30:cetro?.71:Math.min(.34,.31*Math.max(0,dt))
    y.copy(anterior).applyAxisAngle(dir,T.MathUtils.clamp(roll,-step,step))
   }
   m.dir=dir;m.y=y
   const aligned=base(dir,y)
   qs[i-1].copy(aligned).multiply(m.foreRest)
   const flexao=cetro?Math.asin(T.MathUtils.clamp(cetro.eixo.dot(dir),-.682,.682)):0
   qs[i].copy(aligned).multiply(q().setFromAxisAngle(v(1,0,0),flexao)).multiply(rest)
   if(s===1&&sobe){
    const alvo=v(.74,.136,-1).normalize()
    qs[i].premultiply(q().rotateTowards(q().setFromUnitVectors(dir,alvo),.777*sobe))
   }
   if(plantaDireita){
    const horizontal=dir.clone().setY(-.07).normalize()
    const alvo=q().setFromUnitVectors(dir,horizontal)
    qs[i].premultiply(q().rotateTowards(alvo,.735*plantaDireita))
   }
   // O punho conserva o balanço gravado em torno do eixo do antebraço.
   // A pega restringe a amplitude, sobretudo quando a estrela toca o alvo.
   const pulso=captada.q[captada.indice[m.i]]
   const alvo=qs[i-1].clone().multiply(pulso)
   const arco=cetro?0:(id==='d'&&s===1?.13:.24)*(1-captada.peso)*(1-apoio)
   qs[i].rotateTowards(alvo,arco)
   const livre=!(id==='d'&&s===1)
   const solo=k==='rasteira'&&s===1?gate(0,5,23,32):0
   const solta=livre&&(k==='agarrado'||k==='quique'||k==='dano'||k==='quebra')?.65+.19*Math.sin(p.t*.27):0
   const relaxa=captada.relaxa||0
   const rede=id==='j'&&k==='tarrafa'?(s===1?gate(11,14,23,30):gate(5,12,24,31)):
    k==='devolucao'?gate(51,54,60,70):k==='especial'?(s===1?.54*gate(10,13,15,18):.44*gate(27,30,31,33)):0
   const susto=k==='surpresa'&&livre?gate(1,6,39,61)*(.92+.08*Math.sin(p.t*.31)):0
   const agarra=k==='agarrao'?gate(-1,3,3,6)*.32+gate(-1,3,27,34)*.68+gate(s===1?24:21,s===1?27:24,28,31)*.32:0
   // A esquerda fecha no cabo e abre antes de sair dele.
   const livreCetro=id==='d'&&s===-1&&['defesa','bloqueio','varrida','cometa'].includes(k)
   const tensao=livreCetro?apoioEsquerdo(p):0
   const open=Math.max(livreCetro?1-tensao:0,captada.cetro&&s===-1?captada.cetro.abre:0,relaxa,solo,solta,susto,rede,agarra,
    k==='nocaute'?.81*gate(0,4,151,155):0,(k==='levantar'||k==='caido')&&(id==='j'||s===-1)?.92*(1-(captada.guarda||0)):0)
   // A mão direita conserva a alça. A esquerda solta a malha, do mínimo ao indicador.
   const liberar={Thumb:.46,Index:1,Middle:.73,Ring:.17,Pinky:.055}
   const carga=captada.peso
   if(reset)m.historico=[open,open,open,open]
   m.historico.unshift(open);m.historico.length=4
   for(const {b,local,flex,ref,name,n,inicial,abrir} of dedos){
    const dedo={Thumb:0,Index:1,Middle:2,Ring:3,Pinky:4}[name]
    const atraso=dedo===0?3:dedo>2?1:2
    const segurando=id==='j'&&s===1&&pendente&&(k==='dano'||k==='devolucao'&&p.t>=55||k==='tarrafa'&&p.t>=22||k==='especial'&&p.t>=55)
    const aberto=s===1&&sobe?abre:segurando?0:livreCetro?open:k==='nocaute'?m.historico[dedo<2?0:dedo<4?1:2]:k==='agarrao'&&p.t>=25?open:m.historico[atraso]
    const separa=[0,.17,.035,-.08,-.23][dedo]
    const picos=k==='especial'?[17,28,39,55]:k==='cometa'?[24,33,41,50]:[captada.c.pico]
    let aperto=0
    if(captada.c.ataque)for(const pico of picos){
     const d=p.t-pico+[0,.5,1,1.6,2.1][dedo]
     aperto=Math.max(aperto,Math.max(0,Math.min(1,(d+5)/5,(9-d)/6)))
    }
    const peso=livre&&!tensao?.24:.113
    const pressao=.041*Math.sin((tick-atraso)*.13+dedo*.62+s)+
     (captada.c.ataque?peso*(aperto-.54)*[.58,1.07,.96,.87,.76][dedo]:carga*(dedo===0?.045:.088))
    const curva=[1.05,.98,1.02,1.07,1.11][dedo]+(n===3&&dedo>2?.16:0)
    const grau=(curva+pressao)*(id==='d'&&(s===1||tensao)?.92:1)
    const planta=id==='j'&&s===1&&(solo||k==='caido'||k==='levantar')
    // Em repouso as falanges conservam a cascata natural. A oposição
    // começa no metacarpo do polegar, sem abrir a pega da haste.
    const livreNoAr=livre&&k!=='agarrao'&&k!=='agarrado'&&!planta&&k!=='nocaute'&&!(s===1&&rede)
    const dobra=n===1?[.65,.12,.21,.3,.41]:n===2?[.42,.19,.28,.37,.46]:[.33,.16,.19,.24,.28]
    // Ao sair da areia os dedos vão fechando, a começar pelo
    // mínimo. A mão de contrapeso também solta a tensão da pega.
    const sai=k==='rasteira'?T.MathUtils.smoothstep(p.t+.38*dedo,18,24):0
    const alivia=k==='varrida'?T.MathUtils.smoothstep(p.t,12,18):0
    const soltar=s===1&&sobe?1:k==='nocaute'?.96:planta?1.08-sai*(.15+dobra[dedo]):livreCetro?.97-.08*Math.sin((p.t-dedo)*.31)-alivia*dobra[dedo]:s===1&&rede?liberar[name]:livreNoAr?1-dobra[dedo]:.94
    if(inicial&&(id==='j'||s===1||livreCetro)){
     const abertura=id==='j'?soltar:.83
     const aperta=id==='j'?.28:n===2?.72:.43
     b.quaternion.copy(ref).slerp(inicial,abertura*aberto)
     b.quaternion.multiply(q().setFromAxisAngle(local,pressao*aperta))
     continue
    }
    b.quaternion.copy(inicial||ref).multiply(q().setFromAxisAngle(local,flex*grau*(1-soltar*aberto)))
    if(n===1&&abrir)b.quaternion.multiply(q().setFromAxisAngle(abrir,s*separa*aberto*(livreCetro?1.35:1)*(planta?-1.35:k==='nocaute'?-.77:livreNoAr?-1.05:k==='tarrafa'?-1.72:1)))
   }
  }
 }
}
export function pegada(all,side){
 const pt=n=>pos(all[side+'Hand'+n])
 const mid=pt('Middle1'),dir=mid.clone().sub(pt('')).normalize()
 const axis=pt('Index1').sub(pt('Pinky1')).projectOnPlane(dir).normalize()
 const normal=axis.clone().cross(dir).multiplyScalar(side==='Right'?1:-1)
 const center=mid.clone().addScaledVector(normal,.042).addScaledVector(dir,-.012)
 return {axis,dir,center,normal}
}

// Os centros das falanges dão a largura e a profundidade útil do punho.
// Tudo é medido na base da palma. O eixo do cabo acompanha a pronação.
export function segurar(all){
 const {min,max}=Math
 const emp=pegada(all,'Right')
 const cavidade=nome=>{
  const pt=i=>pos(all['RightHand'+nome+i])
  const raiz=pt(1),dobra=pt(3).sub(raiz)
  const fundo=max(.029,min(.044,.56*dobra.dot(emp.normal)))
  return raiz.addScaledVector(emp.normal,fundo).addScaledVector(emp.dir,-.012)
 }
 const i=cavidade('Index'),m=cavidade('Middle'),a=cavidade('Ring'),p=cavidade('Pinky')
 emp.axis.copy(i).sub(p).addScaledVector(m.clone().sub(a),.5).projectOnPlane(emp.dir).normalize()
 emp.center.copy(m).lerp(a,.32)
 return emp
}

// A segunda mão pega a extremidade curta. Resolve a posição do punho
// descontando a distância do pulso até a cavidade dos dedos fechados.
export function empunhar(all,dir,peso){
 if(!peso)return
 const {center,axis}=pegada(all,'Right')
 const alvo=center.addScaledVector(axis,-.179)
 const a=all.LeftArm,b=all.LeftForeArm,c=all.LeftHand
 const livre=[a,b,c].map(osso=>osso.quaternion.clone())
 const polo=v(dir*.42,-.35,-dir*1.15)
 for(let n=0;n<4;n++){
  const m=pegada(all,'Left'),pulso=pos(c)
  const ideal=alvo.clone().add(pulso).sub(m.center)
  duasJuntas(a,b,c,ideal,polo.clone())
  const braco=pos(c).sub(pos(b)).normalize()
  const y=axis.clone().projectOnPlane(braco).normalize()
  const flex=Math.asin(T.MathUtils.clamp(axis.dot(braco),-.68,.68))
  const giro=base(braco,y).multiply(q().setFromAxisAngle(v(1,0,0),flex)).multiply(base(m.dir,m.axis).invert())
  const final=giro.multiply(c.getWorldQuaternion(q()))
  c.quaternion.copy(b.getWorldQuaternion(q()).invert()).multiply(final)
  c.updateMatrixWorld(true)
 }
 for(const [i,osso] of [a,b,c].entries())osso.quaternion.slerp(livre[i],1-peso)
 a.updateMatrixWorld(true)
}

// A mão de apoio envolve a faixa entre a pega direita e o pomo.
// O alvo vem do eixo da haste desenhada, depois de acertar o tronco.
export function apoioEsquerdo(p){
 const k=p.estado,t=p.t
 const janela=(a,b,c,d)=>T.MathUtils.smoothstep(t,a,b)*(1-T.MathUtils.smoothstep(t,c,d))
 if(k==='defesa')return T.MathUtils.smoothstep(t,0,4)
 if(k==='bloqueio')return 1
 if(k==='varrida')return janela(2,5,11,14)
 if(k==='cometa')return janela(40,47,57,61)
 return 0
}
export function firmar(all,p,peso){
 const {center,axis}=segurar(all)
 // Reservar espaço para os nós dos dedos na pegada dupla, em
 // especial quando o cabo gira para a horizontal.
 const baixa=p.estado==='bloqueio'&&p.abaixado
 const alvo=center.addScaledVector(axis,p.estado==='cometa'||baixa?-.155:-.132)
 const a=all.LeftArm,b=all.LeftForeArm,c=all.LeftHand
 const antes=[a,b,c].map(o=>o.quaternion.clone())
 const polo=v(p.dir*.22,-.65,-p.dir*.92)
 for(let i=0;i<5;i++){
  const m=pegada(all,'Left')
  const pulso=pos(c).add(alvo).sub(m.center)
  duasJuntas(a,b,c,pulso,polo.clone())
  const rumo=pos(c).sub(pos(b)).normalize()
  const mao=rumo.clone().projectOnPlane(axis).normalize()
  const giro=base(mao,axis).multiply(base(m.dir,m.axis).invert())
  c.quaternion.copy(b.getWorldQuaternion(q()).invert().multiply(giro).multiply(c.getWorldQuaternion(q())))
  c.updateMatrixWorld(true)
 }
 for(const [i,o] of [a,b,c].entries())o.quaternion.slerp(antes[i],1-peso)
 a.updateMatrixWorld(true)
}
