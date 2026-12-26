// Última passada sobre a pose, depois de contatos e apoios. Todas as
// rotações aqui são desvios da pose de repouso no referencial do tronco.
import {prepararAlcance} from './alcance.mjs'
import {prepararContorno} from './contorno.mjs'
import {prepararPega,palmaCotovelo} from './pega.mjs'
import * as T from 'three'
import {apoioEsquerdo} from './maos.mjs'
import {duasJuntas,assentarPalma,liberarDedos} from './apoios.mjs'
const Q=()=>new T.Quaternion(),V=()=>new T.Vector3()
const {max,min,abs,atan2,cos,sin,PI}=Math,rad=PI/180
const limitar=(v,a,b)=>max(a,min(b,v))
const volta=a=>a-360*Math.floor((a+180)/360)
const eixo=(q,v)=>volta(2*atan2(q.x*v.x+q.y*v.y+q.z*v.z,q.w)/rad)
const alinhar=(v,w)=>Q().setFromUnitVectors(v,w)
const rodar=(v,a)=>Q().setFromAxisAngle(v,a*rad)
const inverter=q=>q.clone().invert()
const angulo=(p,q)=>p.angleTo(q)/rad
const excesso=(x,a,b)=>max(0,a-x,x-b)
const erro=x=>x*x

// Fora, cima, frente. A dobra de referência acompanha o menor arco da
// vertical para o rumo atual do braço ou da coxa. Perto da extensão e
// do polo superior a torção perde sentido, mas o par continua valendo.
function torcaoPar(u,v,perna){
 if(u.y>.77||u.dot(v)>cos(25*rad))return null
 const k=u.z/(1-u.y),x=-u.x*k,y=u.z,z=1-u.z*k,s=perna?-1:1
 return atan2(s*((y*v.z-z*v.y)*u.x+(z*v.x-x*v.z)*u.y+(x*v.y-y*v.x)*u.z),
              s*(x*v.x+y*v.y+z*v.z))/rad
}
function prepararPar(perna,s,pos,pares){
 const alto=pos.Head.clone().sub(pos.Hips).normalize()
 const fora=pos.LeftArm.clone().sub(pos.RightArm).projectOnPlane(alto).normalize()
 const frente=alto.clone().cross(fora)
 if(frente.dot(pos.LeftToeBase.clone().sub(pos.LeftFoot))<0)frente.negate()
 fora.multiplyScalar(s)
 const projetar=(v,p)=>p.set(v.dot(fora),v.dot(alto),v.dot(frente))
 const voltar=v=>fora.clone().multiplyScalar(v.x).addScaledVector(alto,v.y).addScaledVector(frente,v.z)
 const a=V(),b=V(),limite=cos(44.85*rad)
 // Percentis 0,1 e 99,9 das dobras humanas, com 9,7° de folga.
 // Calibrar no carregamento. O segundo esqueleto completa o acervo.
 if(pares.n!==pares.length){
  const valores=pares.map(([u,v])=>torcaoPar(u,v,perna)).filter(t=>t!==null).sort((a,b)=>a-b)
  const i=Math.round((valores.length-1)*.001)
  pares.faixa=[valores[i]-9.7,valores[valores.length-1-i]+9.7]
  pares.n=pares.length
 }
 let ultimo=0
 function erroPar(x,y){
  projetar(x,a);projetar(y,b)
  const t=torcaoPar(a,b,perna)
  const desvio=t===null?0:excesso(t,...pares.faixa)
  if(desvio>0)return desvio
  // A faixa de torção depende do rumo. Só valem amostras cujo
  // primeiro segmento caiba no cone de 44,85° em torno de a.
  // Cada segundo segmento admite um arco da dobra em volta de a.
  // Testar b contra esses cones equivale a testar a união dos arcos.
  // O mesmo vizinho costuma servir no quadro seguinte.
  if(a.dot(pares[ultimo][0])>=limite&&b.dot(pares[ultimo][1])>=limite)return 0
  let melhor=-2
  for(let i=0;i<pares.length;i++){
   const par=pares[i],d=a.dot(par[0])
   if(d<=melhor)continue
   const e=min(d,b.dot(par[1]))
   if(e>=limite){ultimo=i;return 0}
   if(e>melhor)melhor=e
  }
  return Math.acos(melhor)/rad-44.85
 }
 function vizinho(x,y){
  projetar(x,a);projetar(y,b)
  let m=-2,par
  for(const p of pares){
   const d=min(a.dot(p[0]),b.dot(p[1]))
   if(d<=m)continue
   const t=torcaoPar(p[0],p[1],perna)
   if(t!==null&&excesso(t,...pares.faixa))continue
   m=d;par=p
  }
  return par.map(voltar)
 }
 return {erroPar,vizinho}
}

// Distância entre o antebraço e o eixo de cada volume de apoio.
function folga(a,b,c,d){
 const u=b.clone().sub(a),v=d.clone().sub(c),w=a.clone().sub(c)
 const x=u.dot(u),y=u.dot(v),z=v.dot(v),m=u.dot(w),n=v.dot(w)
 const t=limitar((y*n-z*m)/max(1e-10,x*z-y*y),0,1)
 const h=limitar((y*t+n)/z,0,1)
 return w.addScaledVector(u,limitar((y*h-m)/x,0,1)).addScaledVector(v,-h).length()
}
function prepararMembro(id,lado,perna,all,repouso,pos,alcance){
 const s=lado==='Left'?1:-1,j=id==='j'
 const {erroPar,vizinho}=prepararPar(perna,s,pos,perna?alcance.pares.coxa:alcance.pares.braco)
 const nomes=perna?['UpLeg','Leg','Foot','ToeBase']:['Arm','ForeArm','Hand','HandMiddle1']
 const [a,b,c,d]=nomes.map(n=>lado+n),pai=perna?'Hips':'Spine2'
 const cadeia=[all[a],all[b],all[c]]
 const P=repouso[pai],A=repouso[a],B=repouso[b],C=repouso[c]
 const elo=(a,b)=>pos[b].clone().sub(pos[a])
 const u=elo(a,b),v=elo(b,c),w=elo(c,d).normalize(),L=u.length(),M=v.length()
 u.normalize();v.normalize()
 const alto=elo('Hips','Head').normalize()
 const frente=elo('LeftFoot','LeftToeBase').projectOnPlane(alto).normalize()
 const ladoX=elo('RightArm','LeftArm').normalize()
 // Eixo central da dobra e amplitudes em graus, das capturas Mixamo.
 const centro=perna?7:j?-12:-14
 const horizontal=frente.multiplyScalar(perna?-1:1),vertical=perna?ladoX.multiplyScalar(s):alto
 // Normal da palma no repouso, para medir a mão contra a dobra do cotovelo.
 const palma=perna?null:elo(lado+'HandPinky1',lado+'HandIndex1').cross(elo(c,d)).normalize()
 if(palma&&palma.dot(alto)>0)palma.negate()
 const natural=horizontal.clone().multiplyScalar(cos(centro*rad)).addScaledVector(vertical,sin(centro*rad)).projectOnPlane(u).normalize()
 const ombro=perna?[-69,50]:[-117,87],flexMax=perna?131:j?146:152
 const dobrar=perna?[-49,55]:j?[-114,73]:[-118,65]
 const pulso=j?[-131,79]:[-123,88]
 // A dupla pode ser amostrada antes e depois da separação no mesmo
 // quadro. Reusar apenas cadeias que conservaram as rotações de entrada.
 const amostra=[Q(),Q(),Q(),Q()]
 // As candidatas compartilham temporários. Só a melhor precisa sobreviver
 // à busca. Evita alocar centenas de quaternions num único apoio.
 const tmp=Q(),r=Q(),invR=Q(),local=Q(),base=Q(),solto=Q(),meio=Q(),mao=Q()
 const dobra=V(),pe=V(),alinhada=Q(),x=V(),y=V()
 const limiteFlex=cos(flexMax*rad),limitePunho=cos(44.9*rad)
 let anterior,atual,antes,ultimoTick
 const segura=p=>!j&&(s===-1||apoioEsquerdo(p)>0)
 // Quanto a palma passa do giro que um antebraço alcança, em graus.
 function passaGiro(x,y,mao){
  const g=palmaCotovelo(x,y,palma.clone().applyQuaternion(mao),s)
  return (g<-5?-5-g:g>169?169-g:0)*T.MathUtils.smoothstep(x.angleTo(y)/rad,20,30)
 }
 function gravar(){
  cadeia[0].quaternion.copy(atual.local)
  cadeia[1].quaternion.copy(inverter(A)).multiply(atual.meio).multiply(B)
  cadeia[2].quaternion.copy(inverter(B)).multiply(atual.mao).multiply(C)
  cadeia[0].updateMatrixWorld(true)
 }
 function aplicar(tick,choque,p,relogio,queda=false){
  if(tick!==antes){anterior=tick>antes?atual:null;antes=tick}
  const [superior,inferior,ponta]=cadeia
  const clavicula=perna?Q():superior.parent.quaternion
  if(ultimoTick===relogio&&atual&&amostra[3].equals(clavicula)&&cadeia.every((b,i)=>b.quaternion.equals(amostra[i]))){
   gravar()
   return
  }
  ultimoTick=relogio
  for(let i=0;i<3;i++)amostra[i].copy(cadeia[i].quaternion)
  amostra[3].copy(clavicula)
  const origem=P.clone().multiply(clavicula)
  const primeiro=origem.clone().multiply(superior.quaternion).multiply(inverter(A))
  const segundo=A.clone().multiply(inferior.quaternion).multiply(inverter(B))
  const ultimo=B.clone().multiply(ponta.quaternion).multiply(inverter(C))
  const antebraco=primeiro.clone().multiply(segundo),fim=antebraco.clone().multiply(ultimo)
  const cima=u.clone().applyQuaternion(primeiro),baixo=v.clone().applyQuaternion(antebraco)
  let flex=cima.angleTo(baixo)/rad
  if(queda&&!erroPar(cima,baixo)){
   if(!perna){
    const falta=passaGiro(cima,baixo,fim)
    if(falta){
     ponta.quaternion.copy(inverter(B)).multiply(inverter(antebraco)).multiply(rodar(baixo,s*falta)).multiply(fim).multiply(C)
     ponta.updateMatrixWorld(true)
    }
   }
   registrar(tick);return
  }
  const linha=cima.clone().multiplyScalar(L).addScaledVector(baixo,M).normalize()
  const torcao=eixo(primeiro,u)*s

  const ombroLocal=inverter(origem)
  // Perto de uma dobra completa, a reta quadril–pé quase desaparece.
  // Evitar gastar a rotação do quadril antes de o calcanhar passar.
  const recolhe=perna?limitar((flex-130)/20,0,1):0
  // Na queda ou no passo alto, a ponta livre acompanha a canela.
  // Em apoio, o custo recai integralmente sobre a dobra e o giro.
  const livre=perna&&(p.estado==='dano'&&s===-1&&p.ordem===3&&!p.voo&&!j||p.estado==='dano'&&p.voo&&(p.atingidoPor==='rasteira'&&!j&&s===-1||p.atingidoPor==='varrida'&&j&&s===1)||p.estado==='quique'||p.estado==='base'&&j&&s===-1&&pontoAlto())
  function pontoAlto(){return ponta.getWorldPosition(V()).y>.23}
  // A palma chega perto do tronco quando deixa a areia.
  const proteger=!perna&&(!j&&s===1&&['gancho','varrida','cometa'].includes(p.estado)||p.id==='j'&&s===-1&&(p.estado==='aereo'||p.estado==='rasteira'&&p.t>=22))
  const ponto=b=>V().setFromMatrixPosition(b.matrixWorld)
  const tronco=proteger&&all.Spine2.getWorldQuaternion(Q()).multiply(inverter(P))
  const posA=proteger&&ponto(superior),posC=proteger&&ponto(ponta)
  const comprimento=proteger&&posA.distanceTo(ponto(inferior))
  const volumes=proteger&&[[ponto(all.Hips),ponto(all.Spine2),.307],[ponto(all.Spine2),ponto(all.Neck),.288],[ponto(all[a.replace('Arm','UpLeg')]),ponto(all[a.replace('Arm','Leg')]),.23]]
  const direcaoMao=w.clone().applyQuaternion(fim)
  const guarda=perna&&['base','defesa','vitoria'].includes(p.estado)
  const apoio=perna&&flex>20&&(guarda||p.estado==='levantar'&&!j&&ponta.getWorldPosition(V()).y<.19)
  let melhor=Infinity,solucao,menorMargem=Infinity,maisProxima=0
  // Uma rotação comum dos dois segmentos em volta da linha que une os
  // extremos preserva o alcance. Procurar primeiro sem mover a junta.
  function buscar(orbita,ceder=false){
   if(erro(orbita)*2>melhor)return
   const giro=tmp.setFromAxisAngle(linha,orbita*rad)
   x.copy(cima).applyQuaternion(giro)
   y.copy(baixo).applyQuaternion(giro)
   const punho=ceder||perna||y.dot(direcaoMao)>=limitePunho?0:max(0,y.angleTo(direcaoMao)/rad-44.9)
   let colisao=0
   if(proteger){
    const cotovelo=x.clone().applyQuaternion(tronco).multiplyScalar(comprimento).add(posA)
    for(const [a,b,r] of volumes)colisao=max(colisao,r-.01-folga(cotovelo,posC,a,b))
   }
   let custo=5e8*erro(colisao)+(x.dot(u)>=limiteFlex?0:erro(max(0,x.angleTo(u)/rad-flexMax)))*10000+erro(orbita)*2+erro(punho)*5e7
   if(custo>melhor)return
   // Alinhar a dobra com o pé já plantado. A órbita muda o joelho,
   // mantendo a posição e a orientação do tornozelo.
   if(apoio){
    const jo=x.clone().projectOnPlane(y),pe=direcaoMao.clone().projectOnPlane(y)
    const ang=-s*atan2(y.dot(jo.clone().cross(pe)),jo.dot(pe))/rad
    custo+=2e6*erro(guarda?excesso(ang,-24,26):excesso(ang,-40.8,45.8))
   }
   if(custo>melhor)return
   custo+=3000*erro(alcance[a].distancia(x))
   if(custo>melhor)return
   const margem=erroPar(x,y)
   if(margem){
    if(margem<menorMargem){menorMargem=margem;maisProxima=orbita}
    return
   }
   const swing=alinhada.setFromUnitVectors(u,x)
   const plano=y.clone().applyQuaternion(inverter(swing)).projectOnPlane(u).normalize()
   const ideal=s*atan2(u.dot(natural.clone().cross(plano)),natural.dot(plano))/rad
   const testar=tw=>{
    r.copy(swing).multiply(tmp.setFromAxisAngle(u,s*tw*rad))
    dobra.copy(y).applyQuaternion(invR.copy(r).invert())
    const desvio=volta(atan2(dobra.dot(vertical),dobra.dot(horizontal))/rad-centro)
    const lat=Math.asin(limitar(sin(flex*rad)*sin(desvio*rad),-1,1))/rad
    const fora=perna?excesso(lat,-52,28):excesso(lat,-51,81)
    const inversao=flex>11?max(0,abs(desvio)-87)*3:0
    const custo1=custo+10000*(erro(fora)+erro(inversao))+
     erro(volta(tw-torcao))*.28+erro(volta(tw-ideal)*min(1,flex/45))*.55
    if(custo1>melhor)return
    local.copy(ombroLocal).multiply(r).multiply(A)
    const limGiro=choque?72:perna?47:54
    const custoGiro=q=>(choque?.32:.74)*erro(q)+(choque?800:90000)*erro(max(0,q-limGiro))
    const fixo=custo1+3*erro(tw*recolhe)+(anterior?custoGiro(angulo(anterior.local,local)):0)
    if(fixo>melhor)return
    base.setFromUnitVectors(v,dobra)
    invR.premultiply(tmp.copy(base).invert())
    solto.copy(invR).multiply(fim)
    const previsto=perna?0:eixo(solto,w)*s
    const original=eixo(tmp.copy(invR).multiply(antebraco),v)*s
    function repartir(y){
     let valor=fixo+erro(volta(y-original))*.29+erro(y)*.14
     if(valor>melhor)return
     tmp.setFromAxisAngle(v,s*y*rad)
     meio.copy(base).multiply(tmp)
     if(anterior)valor+=custoGiro(angulo(anterior.meio,meio))
     if(valor>melhor)return
     mao.copy(tmp).invert().multiply(solto)
     if(ceder&&!perna){
      pe.copy(w).applyQuaternion(mao)
      const giro=eixo(mao,w)*s
      mao.copy(Q().rotateTowards(alinhar(w,pe),44.8*rad)).multiply(rodar(w,s*limitar(giro,...pulso)))
     }
     const final=eixo(mao,w)*s
     if(perna){
      pe.copy(w).applyQuaternion(mao)
      const fora=alcance[c].distancia(pe),flexPe=w.angleTo(pe)/rad,lim=j?74:67
      valor+=(livre?3:3000)*(erro(fora)+erro(max(0,flexPe-lim))+erro(excesso(final,-44,j?42:36)))
      if(livre&&(fora||flexPe>lim||final<-44||final>(j?42:36))){
       let melhor=-2,alvo
       for(const t of alcance[c].vetores)if(t.dot(pe)>melhor){melhor=t.dot(pe);alvo=t}
       if(fora)pe.applyQuaternion(Q().slerp(alinhar(pe,alvo),fora/(20+fora)))
       const swing=alinhar(w,pe)
       mao.copy(Q().rotateTowards(swing,lim*rad)).multiply(rodar(w,s*limitar(final,-44,j?42:36)))
      }
     }
     if(!perna)valor+=10000*erro(excesso(final,...pulso))+.2*erro(final)
     if(anterior)valor+=custoGiro(angulo(anterior.mao,mao))
     if(valor<melhor){
      melhor=valor
      solucao??={local:Q(),meio:Q(),mao:Q()}
      solucao.local.copy(local);solucao.meio.copy(meio);solucao.mao.copy(mao)
      solucao.tw=tw;solucao.y=y;solucao.orbita=orbita
     }
    }
    if(perna){
     repartir(limitar(original*.56,...dobrar))
     if(melhor>9000)for(let a=-48;a<=55;a+=8)repartir(a)
    }else{
     // A rotação axial do antebraço reaparece com sinal contrário no
     // punho. Dividi-la mantendo a orientação mundial da palma.
     for(const k of [0,-360,360]){
      const alvo=previsto+k
      const lo=max(dobrar[0],alvo-pulso[1]+3),hi=min(dobrar[1],alvo-pulso[0]-3)
      if(lo<=hi){
       const meta=limitar(.49*original+.31*alvo,lo,hi)
       repartir(meta)
       if(j&&p.estado==='especial'&&s===1&&anterior)repartir(anterior.y+.24*limitar(meta-anterior.y,-16,16))
      }
     }
    }
    if(anterior)repartir(limitar(anterior.y,...dobrar))
   }
   const naturalTw=limitar(ideal,...ombro),originalTw=limitar(torcao,...ombro)
   testar(naturalTw)
   if(originalTw!==naturalTw)testar(originalTw)
   if(anterior&&anterior.tw!==originalTw&&anterior.tw!==naturalTw)testar(anterior.tw)
   testar(limitar(torcao+volta(ideal-torcao)*.58,...ombro))
   if(melhor>6000)for(let t=ombro[0];t<=ombro[1];t+=12)testar(t)
  }
  buscar(0)
  if(melhor>21000)for(let k=1;k<=18;k++){buscar(k*10);buscar(-k*10)}
  if(melhor>100000||apoio&&melhor>3000||menorMargem<Infinity&&solucao?.orbita){
   const torno=solucao?.orbita??maisProxima
   for(let i=-9;i<=9;i+=apoio?.5:2)buscar(torno+i)
  }
  if(!solucao){
   // Nenhuma órbita viável. Ceder apenas o trecho necessário do
   // alcance em direção ao par real mais próximo e levar a mão junto.
   const [a,b]=vizinho(cima,baixo),r=alinhar(cima,a),q=alinhar(baixo,b)
   const inicio=cima.clone(),final=baixo.clone()
   function aproximar(t){
    cima.copy(inicio).applyQuaternion(Q().slerp(r,t))
    baixo.copy(final).applyQuaternion(Q().slerp(q,t))
    return !erroPar(cima,baixo)
   }
   let lo=0,hi=1
   for(let i=1;i<=20;i++)if(aproximar(i/20)){lo=(i-1)/20;hi=i/20;break}
   for(let i=0;i<6;i++){
    const m=(lo+hi)/2
    if(aproximar(m))hi=m
    else lo=m
   }
   aproximar(hi)
   flex=cima.angleTo(baixo)/rad
   buscar(0,true)
  }
  atual=solucao
  // Depois de resolver cotovelo e punho: girar em torno do antebraço
  // não muda nenhum dos dois. O antebraço leva metade do giro. Na luta
  // a mão do cetro já chega resolvida por prepararPega.
  if(!perna&&(queda||!segura(p))){
   const r=origem.clone().multiply(atual.local).multiply(inverter(A)),q=r.clone().multiply(atual.meio)
   const falta=passaGiro(u.clone().applyQuaternion(r),v.clone().applyQuaternion(q),q.clone().multiply(atual.mao))
   if(falta){
    const meta=limitar(atual.y+falta/2,...dobrar),a=meta-atual.y
    atual.meio.multiply(rodar(v,s*a));atual.y=meta
    atual.mao.premultiply(rodar(v,s*(falta-a)))
   }
  }
  gravar()
 }
 // Ao sair de uma queda, a referência de continuidade é a última
 // dobra que o jogador viu, mesmo quando a pose veio de outro clipe.
 function registrar(tick){
  const [sup,inf,fim]=cadeia,local=sup.quaternion.clone()
  const r=P.clone().multiply(perna?Q():sup.parent.quaternion).multiply(local).multiply(inverter(A))
  const meio=A.clone().multiply(inf.quaternion).multiply(inverter(B))
  const mao=B.clone().multiply(fim.quaternion).multiply(inverter(C))
  atual={local,meio,mao,tw:limitar(eixo(r,u)*s,...ombro),y:limitar(eixo(meio,v)*s,...dobrar)}
  antes=tick;ultimoTick=undefined
 }
 // Ao levantar o calcanhar o metatarso continua na mesma marca.
 // Resolver a perna até esse novo tornozelo e testar a dobra de novo.
 function assentar(tick,choque,p,relogio,queda){
  const [quadril,joelho,pe]=cadeia,dedo=all[d]
  const pos=b=>V().setFromMatrixPosition(b.matrixWorld)
  const minimo=(j?60.65:73.6)*rad
  let o=pos(pe),canela=pos(joelho).sub(o),ponta=pos(dedo),sola=ponta.clone().sub(o)
  if(canela.angleTo(sola)>=minimo&&!excesso(eixo(B.clone().multiply(pe.quaternion).multiply(inverter(C)),w)*s,-44,j?42:36))return
  const chao=canela.angleTo(sola)<minimo&&ponta.y<.18
  const q=dedo.getWorldQuaternion(Q())
  for(let n=0;n<4;n++){
   const falta=minimo-canela.angleTo(sola)
   if(falta<=.0001)break
   const eixo=canela.clone().cross(sola).normalize()
   const r=Q().setFromAxisAngle(eixo,falta*(chao&&n<3?1.16:1))
   const rot=pe.getWorldQuaternion(Q()).premultiply(r)
   if(chao&&n<3){
    const alvo=ponta.clone().sub(sola.applyQuaternion(r))
    duasJuntas(quadril,joelho,pe,alvo,pos(joelho).sub(pos(quadril)))
   }
   pe.quaternion.copy(joelho.getWorldQuaternion(Q()).invert()).multiply(rot)
   pe.updateMatrixWorld(true)
   if(chao&&n<3)aplicar(tick,choque,p,relogio,queda)
   o=pos(pe);canela=pos(joelho).sub(o);sola=pos(dedo).sub(o)
  }
  const pontaLocal=B.clone().multiply(pe.quaternion).multiply(inverter(C))
  const giro=eixo(pontaLocal,w)*s
  pe.quaternion.multiply(rodar(w.clone().applyQuaternion(inverter(C)),s*(limitar(giro,-44,j?42:36)-giro)))
  pe.updateMatrixWorld(true)
  if(chao){
   dedo.quaternion.copy(pe.getWorldQuaternion(Q()).invert()).multiply(q)
   dedo.updateMatrixWorld(true)
  }
  registrar(tick)
 }
 function admitir(){
  const [sup,inf,fim]=cadeia
  const inv=P.clone().multiply(all[pai].getWorldQuaternion(Q()).invert())
  const r=inv.clone().multiply(sup.getWorldQuaternion(Q())).multiply(inverter(A))
  const x=u.clone().applyQuaternion(r),y=v.clone().applyQuaternion(inv.clone().multiply(inf.getWorldQuaternion(Q())).multiply(inverter(B)))
  const inversa=inverter(inv),q=Q(),f=V(),g=V(),local=Q()
  return delta=>{
   q.copy(inv).multiply(delta).multiply(inversa)
   f.copy(x).applyQuaternion(q);g.copy(y).applyQuaternion(q)
   if(f.dot(u)<limiteFlex||alcance[a].distancia(f)>1.85)return false
   if(excesso(eixo(local.copy(q).multiply(r),u)*s,...ombro))return false
   return !erroPar(f,g)
  }
 }
 // Custo de um par braço–antebraço, com direções do palco.
 function avaliar(){
  const inv=P.clone().multiply(all[pai].getWorldQuaternion(Q()).invert()),x=V(),y=V()
  return (f,g)=>{
   x.copy(f).applyQuaternion(inv);y.copy(g).applyQuaternion(inv)
   return erroPar(x,y)+alcance[a].distancia(x)+max(0,x.angleTo(u)/rad-flexMax)+max(0,x.angleTo(y)/rad-flexMax)
  }
 }
 return {cadeia,aplicar,registrar,admitir,avaliar,palma,repousoMao:C,assentar:perna?assentar:null}
}

// Com a coxa quase junto ao peito, a última parte da flexão vem da
// bacia. Pivô na primeira vértebra, que mantém o peito e as palmas
// nos apoios originais. As duas pernas voltam aos mesmos tornozelos.
function prepararBacia(all,repouso,dobrar){
 const {Hips,Spine}=all
 const ponto=b=>V().setFromMatrixPosition(b.matrixWorld)
 const pernas=['Right','Left'].map(l=>[all[l+'UpLeg'],all[l+'Leg'],all[l+'Foot']])

 const fase=(t,a,b)=>{
  const u=limitar((t-a)/(b-a),0,1)
  return u*u*(3-2*u)
 }
 let origem
 return {
  aplicar(p){
   const t=p.t
   let ang=0,giro=0,roll=0
   // A inclinação da carga já vem de receber(). A bacia acompanha
   // o peito e leva as pernas consigo até a soltura.
   if(p.estado==='agarrado')ang=fase(t,6,10)*(17-12*fase(t,12,18))
   if(p.estado==='dano'&&p.atingidoPor==='agarrao')ang=5*(1-fase(t,2,7))
   if(p.estado==='dano'&&p.atingidoPor==='cometa'&&p.ordem===3&&!p.voo)ang=-26*(1-fase(t,4,10))
   if(p.estado==='dano'&&p.atingidoPor==='especial'&&p.ordem===3&&!p.voo)ang=-7*(1-fase(t,4,12))
   if(p.estado==='devolucao')roll=24*fase(t,16,22)*(1-fase(t,25,30))
   if(p.estado==='rasteira')giro=22*fase(t,8,13)*(1-fase(t,22,30))
   // Ao recuperar a guarda, alinhar a bacia com a bota de trás.
   // A sola continua com a mesma marca e o mesmo rumo na areia.
   if(p.id==='d'&&p.estado==='base'){
    const alto=ponto(all.Spine2).sub(ponto(Hips)).normalize()
    const lat=ponto(all.LeftUpLeg).sub(ponto(all.RightUpLeg)).projectOnPlane(alto).normalize()
    const bota=ponto(all.RightToeBase).sub(ponto(all.RightFoot))
    const abre=atan2(-bota.dot(lat),bota.dot(lat.clone().cross(alto)))/rad
    giro=-limitar(abre-52,0,15)
   }
   if(!ang&&!giro&&!roll)return
   origem={pos:Hips.position.clone(),q:Hips.quaternion.clone(),espinha:Spine.quaternion.clone()}
   const r=inverter(repouso.Hips).multiply(Q().setFromEuler(new T.Euler(ang*rad,giro*rad,roll*rad))).multiply(repouso.Hips)
   const alvos=pernas.map(([a,b,c])=>[ponto(c),ponto(b).sub(ponto(a)),c.getWorldQuaternion(Q())])
   const raiz=Spine.position.clone().applyQuaternion(Hips.quaternion)
   Hips.quaternion.multiply(r)
   const carga=p.estado==='agarrado'?fase(t,9,11)*(1-fase(t,13,15.5)):0
   const pivo=ang>0 ? .32+(dobrar?-.28:.13)*carga : 1
   Hips.position.addScaledVector(raiz.sub(Spine.position.clone().applyQuaternion(Hips.quaternion)),pivo)
   if(ang>0){
    const w=p.estado==='agarrado'?fase(t,6,10):1-fase(t,1,6)
    const escala=Hips.parent.getWorldScale(V()).x
    Hips.position.z+=.0095*w/escala
    // O resto do giro pertence ao corpo inteiro. O braço sustenta
    // a cintura e o queixo acompanha o tórax até a saída do arco.
    const voo=p.estado==='dano'?fase(t,1,4)*(1-fase(t,4,7)):0
    const inclina=rodar(V().set(1,0,0),42*w+10*voo)
    Hips.quaternion.multiply(inverter(repouso.Hips).multiply(inclina).multiply(repouso.Hips))
   }
   if(dobrar&&carga){
    // A palma esquerda sustenta o tórax por fora. Afastar a carga
    // 3,5 mm em profundidade no alto do arco, mantendo as botas.
    const normal=V().set(0,0,-p.dir*.0035*carga)
    normal.applyQuaternion(Hips.parent.getWorldQuaternion(Q()).invert())
    Hips.position.add(normal.divideScalar(Hips.parent.getWorldScale(V()).x))
   }
   Spine.quaternion.premultiply(r.invert())
   Hips.updateMatrixWorld(true)
   for(const [i,[a,b,c]] of pernas.entries()){
    const [alvo,polo,orientacao]=alvos[i]
    if(ang>0){
     const w=p.estado==='agarrado'?fase(t,6,9):1-fase(t,1,7)
     polo.z+=(i===1?.035:.010*(1-fase(t,9,12)))*w*p.dir
    }
    duasJuntas(a,b,c,alvo,polo)
    c.quaternion.copy(b.getWorldQuaternion(Q()).invert()).multiply(orientacao)
    c.updateMatrixWorld(true)
   }
  },
  repor(){
   if(!origem)return
   Hips.position.copy(origem.pos);Hips.quaternion.copy(origem.q)
   Spine.quaternion.copy(origem.espinha)
   Hips.updateMatrixWorld(true);origem=null
  }
 }
}

// O tórax e o pescoço absorvem parte do giro antes de apontar os braços.
function prepararTronco(all,repouso,pos,alcance,id){
 const alto=pos.Head.clone().sub(pos.Hips).normalize()
 const ponto=b=>V().setFromMatrixPosition(b.matrixWorld)
 const {Spine,Spine1,Spine2,Neck,Head}=all
 const rel=(pai,nome)=>{
  const osso=all[nome]
  return osso.parent===all[pai]?osso.quaternion:osso.parent.quaternion.clone().multiply(osso.quaternion)
 }
 const desvio=(pai,nome)=>repouso[pai].clone().multiply(rel(pai,nome)).multiply(inverter(repouso[nome]))
 function ajustar(pai,nome,lim,lo,hi){
  const q=desvio(pai,nome),{vetores,eixo:u}=alcance[nome],f=u.clone().applyQuaternion(q)
  const tw=eixo(q,u),novo=limitar(tw,lo,hi)
  let alvo=null,melhor=-2
  const aceita=tw===novo?cos(lim*rad):2
  for(const v of vetores){
   const d=v.dot(f)
   if(d>aceita)return null
   if(d>melhor){melhor=d;alvo=v}
  }
  const a=Math.acos(min(1,melhor))/rad
  if(a<lim&&tw===novo)return null
  const dir=a>lim?f.clone().applyQuaternion(Q().slerp(alinhar(f,alvo),1-lim/a)):f
  return inverter(repouso[pai]).multiply(alinhar(u,dir)).multiply(rodar(u,novo)).multiply(repouso[nome])
 }
 return function(p,bacia){
  const maos=['Right','Left'].map(l=>{
   const a=all[l+'Arm'],b=all[l+'ForeArm'],c=all[l+'Hand']
   return {a,b,c,l,alvo:ponto(c),polo:ponto(b).sub(ponto(a)),q:c.getWorldQuaternion(Q())}
  })
  bacia.aplicar(p)
  const antes=Spine.quaternion.clone()
  const costas=ajustar('Hips','Spine',19,-36,29)
  if(costas){
   Spine1.quaternion.premultiply(Spine.quaternion).premultiply(inverter(costas))
   Spine.quaternion.copy(costas);Spine.updateMatrixWorld(true)
  }
  // Na rasteira o tórax se inclina antes de a palma receber o peso.
  const curva=p.estado==='rasteira'?min(1,max(0,(p.t-6)/7))*min(1,max(0,(25-p.t)/4)):0
  if(curva){
   const inclina=14*max(0,1-abs(p.t-10)/3.5)
   const r=inverter(repouso.Spine2).multiply(Q().setFromEuler(new T.Euler(0,-57*curva*rad,inclina*rad))).multiply(repouso.Spine2)
   Spine2.quaternion.multiply(r)
   Neck.quaternion.premultiply(r.invert())
   Spine2.updateMatrixWorld(true)
  }
  const peito=ajustar('Spine','Spine2',20,-35,35)
  if(peito){
   const q=Spine1.quaternion.clone().multiply(Spine2.quaternion).multiply(inverter(peito))
   Spine.quaternion.multiply(q)
   Spine1.quaternion.premultiply(q.invert())
   Spine.updateMatrixWorld(true)
  }
  if(p.estado==='agarrado'||p.estado==='dano'&&p.atingidoPor==='agarrao'){
   // Na suspensão, curvar o dorso enquanto a bacia segue as botas.
   // A torção do peito leva a escápula até o braço estendido. O queixo
   // continua orientado pelo pescoço, sem herdar esse giro extra.
   const r=inverter(Spine.quaternion).multiply(antes)
   const idade=p.estado==='agarrado'?p.t:18+p.t
   const sustenta=limitar((idade-7)/4,0,1)*limitar((17-idade)/3,0,1)
   r.slerp(Q(),-.42+.43*sustenta)
   r.premultiply(inverter(repouso.Spine).multiply(rodar(V().set(0,0,1),18*sustenta)).multiply(repouso.Spine))
   Spine1.quaternion.premultiply(r);Spine2.quaternion.premultiply(inverter(Spine1.quaternion).multiply(r.invert()).multiply(Spine1.quaternion))
   Spine1.updateMatrixWorld(true)
   const giro=limitar((idade-7)/4,0,1)*limitar((25-idade)/5,0,1)*(16+6*sustenta)
   const torce=inverter(repouso.Spine2).multiply(rodar(V().set(0,1,0),giro)).multiply(repouso.Spine2)
   Spine2.quaternion.multiply(torce);Neck.quaternion.premultiply(torce.invert())
   Spine2.updateMatrixWorld(true)
  }
  const cabeca=ajustar('Spine2','Head',19,-81,87)
  if(cabeca){
   const r=cabeca.clone().multiply(inverter(Head.quaternion))
   Neck.quaternion.slerp(r,.6)
   Head.quaternion.copy(inverter(Neck.quaternion)).multiply(cabeca)
   Neck.updateMatrixWorld(true)
  }
  for(const {a,b,c,l,alvo,polo,q} of maos){
   const clav=all[l+'Shoulder'],corr=ajustar('Spine2',l+'Shoulder',9,-43,49)
   if(corr){
    clav.quaternion.copy(corr);clav.updateMatrixWorld(true)
   }
   if(p.id==='d'&&p.atingidoPor==='especial'&&p.estado==='dano'&&l==='Right'&&p.ordem===2){
    const rebate=min(1,max(0,(8-p.t)/4))
    clav.rotateX(-.30*rebate);clav.updateMatrixWorld(true)
    alvo.z+=.39*p.dir*rebate
    alvo.x+=.21*p.dir*rebate
    polo.z+=.38*p.dir*rebate
   }
   if(curva&&l==='Left'){
    // O punho livre protege o esterno sem passar diante do olho.
    const guarda=limitar((p.t-10)/4,0,1)*limitar((24-p.t)/3,0,1)
    const base=ponto(all.Hips)
    alvo.lerp(base.add(V().set(.055*p.dir,.385,-.27*p.dir)),guarda)
    clav.rotateX(.05*curva)
    clav.updateMatrixWorld(true)
   }
   if(curva&&l==='Right'){
    const w=max(0,1-abs(p.t-23)/2)
    clav.quaternion.multiply(Q().setFromEuler(new T.Euler(.5*w,0,-.3*w)))
    clav.updateMatrixWorld(true)
   }
   let contorna=0
   if(p.estado==='dano'&&l==='Right'&&id==='d'&&p.atingidoPor==='especial'&&p.ordem===3){
    const sai=limitar((13-p.t)/6,0,1)
    alvo.z+=.32*p.dir*sai
    polo.z+=.26*p.dir*sai
    contorna=sai
   }
   if(l==='Right'){
    // A empunhadura sobe acima da coxa ao baixar a guarda.
    if(id==='d'&&(p.estado==='bloqueio'||p.estado==='defesa')){
     const ombro=ponto(a)
     alvo.y=max(alvo.y,ombro.y-.102)+.09
     alvo.z-=.025*p.dir;alvo.x+=.071*p.dir
    }
    if(p.estado==='cometa'){
     const ergue=T.MathUtils.smoothstep(p.t,44,46)*(1-T.MathUtils.smoothstep(p.t,48,49))
     const baixa=T.MathUtils.smoothstep(p.t,50,52)*(1-T.MathUtils.smoothstep(p.t,58,61))
     // O arco final encurta no alto e se abre depois do contato.
     alvo.y+=.10*baixa-.094*ergue
     alvo.x+=(.067+.08*(1-T.MathUtils.smoothstep(p.t,53,57)))*p.dir*baixa
     alvo.z-=p.dir*(.065*ergue+(.055*T.MathUtils.smoothstep(p.t,55,58)-.01)*baixa)
     contorna=ergue+baixa
    }
    // O punho sai por fora da coxa antes de esticar a tarrafa.
    if(p.estado==='tarrafa')alvo.z+=.102*p.dir*limitar((6-p.t)/4,0,1)
    if(p.estado==='cometa')alvo.z+=.17*p.dir*limitar((p.t-55)/6,0,1)*limitar((70-p.t)/5,0,1)
    if(p.estado==='dano'&&id==='d'&&!p.voo){
     const folga=p.atingidoPor==='especial'&&p.ordem===2?.12:.06
     alvo.z+=folga*p.dir
    }
   }
   if(p.estado==='cometa'&&l==='Left'){
    const recolhe=limitar((p.t-12)/4,0,1)*limitar((24-p.t)/4,0,1)
    alvo.x-=.32*p.dir*recolhe
    alvo.y-=.15*recolhe
   }
   if(p.estado==='especial'&&l==='Left'){
    const recua=limitar((p.t-38)/5,0,1)*limitar((49-p.t)/4,0,1)
    alvo.x-=.12*p.dir*recua
   }
   if(p.estado==='varrida'&&l==='Right'){
    const abre=limitar((p.t-21)/5,0,1)*limitar((37-p.t)/6,0,1)
    alvo.x+=.24*p.dir*abre
    alvo.z+=.46*p.dir*abre
    polo.z+=.31*p.dir*abre
    contorna=abre
   }
   // A extremidade da clavícula pode descer três centímetros no
   // referencial do peito. A subida se limita à captura mais alta.
   const u0=alcance[l+'Shoulder'].eixo
   const limite=u0.dot(alto)-.0299/ponto(a).distanceTo(ponto(clav))
   const atual0=u0.clone().applyQuaternion(desvio('Spine2',l+'Shoulder'))
   const altura=atual0.dot(alto)
   if(altura<limite&&!(id==='j'&&(p.estado==='caido'||p.estado==='levantar'))){
    const dir=atual0.clone().projectOnPlane(alto).setLength(Math.sqrt(1-limite*limite)).addScaledVector(alto,limite)
    clav.quaternion.premultiply(inverter(repouso.Spine2).multiply(alinhar(atual0,dir)).multiply(repouso.Spine2))
    clav.updateMatrixWorld(true)
   }
   if(curva&&l==='Right'){
    const peso=limitar((p.t-9)/4,0,1)*limitar((25-p.t)/4,0,1)
    const ombro=ponto(a),r=ombro.distanceTo(ponto(b))+ponto(b).distanceTo(ponto(c))-.009
    const abre=Math.sqrt(max(.035,r*r-(ombro.y-.069)**2))
    const lateral=0.88
    const dir=V().set(-Math.sqrt(1-lateral*lateral)*p.dir,0,lateral*p.dir)
    const marca=ombro.clone().addScaledVector(dir,abre)
    marca.y=.069
    const sai=limitar((p.t-18)/4,0,1)
    // O calcanhar da mão sai antes das pontas. Preservar a marca
    // na areia enquanto o peito sobe, sem arrastar a palma com ele.
    if(sai&&p.t<=22){
     const solta=limitar((p.t-21)/2,0,1)
     marca.x=ponto(all.Hips).x-(.78-.27*solta)*p.dir
     marca.z=.43*p.dir
     const dist=(marca.x-ombro.x)**2+(marca.z-ombro.z)**2
     marca.y=max(.069+.28*sai*sai,ombro.y-Math.sqrt(max(.035,r*r-dist)))
    }
    if(p.t===23)marca.y=.285
    alvo.lerp(marca,peso)
    // A mão já chega por fora da bota que recolhe.
    const arco=limitar((p.t-5)/3,0,1)*limitar((13-p.t)/3,0,1)
    alvo.z+=.29*p.dir*arco
    polo.z+=.20*p.dir*arco
    polo.normalize().lerp(V().set(-.84*p.dir,-.87,.09*p.dir),peso)
   }
   // Se faltar alcance, encontrar a menor mudança da clavícula que
   // mantém o punho no alvo sem estender inteiramente o cotovelo.
   const comprimento=ponto(a).distanceTo(ponto(b))+ponto(b).distanceTo(ponto(c))-(curva?.006:.003)
   if((p.estado==='agarrado'||p.estado==='dano'&&p.atingidoPor==='agarrao'||curva)&&ponto(a).distanceTo(alvo)>comprimento&&ponto(c).distanceTo(alvo)>.00001){
    const base=ponto(clav),h=ponto(a).distanceTo(base)
    const pai=Spine2.getWorldQuaternion(Q()).multiply(inverter(repouso.Spine2))
    const atual=ponto(a).sub(base).normalize().applyQuaternion(inverter(pai))
    const destino=alvo.clone().sub(base).applyQuaternion(inverter(pai))
    const {vetores,eixo:u}=alcance[l+'Shoulder']
    let best=Infinity,escolha
    for(const v of vetores){
     if(v.dot(alto)<u.dot(alto)-.0299/h)continue
     const d=max(0,destino.clone().addScaledVector(v,-h).length()-comprimento)
     const custo=erro(d)*5000+v.distanceToSquared(atual)
     if(custo<best){best=custo;escolha=v}
    }
    if(escolha){
     if(destino.clone().addScaledVector(escolha,-h).length()>comprimento){
      const ext=escolha.clone().applyQuaternion(Q().rotateTowards(alinhar(escolha,destino.clone().normalize()),10*rad))
      if(ext.dot(alto)>=u.dot(alto)-.0299/h&&ext.dot(alto)<.63)escolha=ext
     }
     const delta=alinhar(atual,escolha)
     let lo=0,hi=1
     for(let i=0;i<9;i++){
      const m=(lo+hi)*.5,v=atual.clone().applyQuaternion(Q().slerp(delta,m))
      if(destino.clone().addScaledVector(v,-h).length()>comprimento)lo=m
      else hi=m
     }
     const v=atual.clone().applyQuaternion(Q().slerp(delta,hi))
     if(v.dot(alto)<limite)v.projectOnPlane(alto).setLength(Math.sqrt(1-limite*limite)).addScaledVector(alto,limite)
     const ajustada=alinhar(atual,v)
     clav.quaternion.premultiply(inverter(repouso.Spine2).multiply(ajustada).multiply(repouso.Spine2))
     clav.updateMatrixWorld(true)
    }
   }
   if(corr||costas||peito||curva||alvo.distanceTo(ponto(c))>.000001){
    duasJuntas(a,b,c,alvo,polo)
    if(contorna){
     // A pega acompanha só o excesso de arco do antebraço. A estrela
     // continua rente à areia quando a mão recolhe por fora da bota.
     const mao=all.RightHandMiddle1.position.clone().normalize().applyQuaternion(q)
     const braco=ponto(c).sub(ponto(b)).normalize()
     q.premultiply(alinhar(mao,braco).rotateTowards(Q(),43*rad))
    }
    c.quaternion.copy(b.getWorldQuaternion(Q()).invert()).multiply(q)
    c.updateMatrixWorld(true)
    if(curva&&l==='Right'){
     assentarPalma(all,p,limitar((p.t-8)/4,0,1)*limitar((26-p.t)/4,0,1))
     liberarDedos(all)
    }
   }
  }
 }
}

export function prepararAnatomia(id,all,cap,dobrar,apoiarCetro,ancorar){
 const repouso={},pos={}
 for(const [nome,b] of Object.entries(all)){
  repouso[nome]=b.getWorldQuaternion(Q())
  pos[nome]=b.getWorldPosition(V())
 }
 const alcance=prepararAlcance(id,all,pos,repouso,cap)
 const tronco=prepararTronco(all,repouso,pos,alcance,id)
 const bacia=prepararBacia(all,repouso,dobrar)
 const membros=['Left','Right'].flatMap(lado=>[true,false].map(perna=>prepararMembro(id,lado,perna,all,repouso,pos,alcance)))
 const contornar=prepararContorno(id,all,membros)
 const braco=membros[3]
 const acomodar=id==='d'&&prepararPega(all,braco.palma.clone().applyQuaternion(inverter(braco.repousoMao)),braco.avaliar)
 const entrada=[...membros.flatMap(m=>m.cadeia),all.LeftToeBase,all.RightToeBase,all.Spine,all.Spine1,all.Spine2,all.Neck,all.Head,all.LeftShoulder,all.RightShoulder].map(b=>[b,Q()])
 let pronto=false,estado,tempo,quadro
 return {
  // A pega é calculada sobre a superfície deformada da manga.
  // A dobra da vítima precisa entrar antes de medir essa superfície.
  antecipar(p){
   if(dobrar&&(p.estado==='agarrado'||p.estado==='dano'&&p.atingidoPor==='agarrao'&&p.t===1))dobrar(p)
  },
  aplicar(tick,p){
   // Na pausa de impacto o relógio da cena ainda corre. Conservar o
   // mesmo predecessor até o próprio lutador avançar uma amostra.
   if(tick<quadro||!p.dur||p.estado!==estado||p.t!==tempo)quadro=tick
   estado=p.estado;tempo=p.t
   ancorar?.(p)
   for(const [b,q] of entrada)q.copy(b.quaternion)
   // A queda propõe as dobras livres e o cetro propõe a pronação.
   // Ambos entram antes da validação final, inclusive no levantar.
   const solo=p.estado==='caido'||p.estado==='levantar'
   const queda=dobrar&&(solo||p.estado==='quique'||p.estado==='nocaute'||p.estado==='dano'&&p.voo&&(p.atingidoPor!=='agarrao'||p.t>6))
   if(queda){
    if(!solo||id!=='j')tronco(p,bacia)
    dobrar(p)
   }else tronco(p,bacia)
   apoiarCetro?.(p,tick)
   if(acomodar)acomodar(p,quadro,queda||p.estado==='nocaute')
   const choque=p.t===1&&['dano','bloqueio','agarrado','nocaute'].includes(p.estado)
   for(const m of membros)m.aplicar(quadro,choque,p,tick,queda)
   for(const m of membros)m.assentar?.(quadro,choque,p,tick,queda)
   contornar(p,quadro)
   globalThis.auditarPose?.(id,all,tick)
   pronto=true
  },
  repor(){
   if(!pronto)return
   for(const [b,q] of entrada)b.quaternion.copy(q)
   bacia.repor()
   all.Hips.updateMatrixWorld(true)
   pronto=false
  }
 }
}
