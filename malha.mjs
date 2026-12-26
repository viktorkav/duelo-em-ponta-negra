// Uso: node malha.mjs <pasta> [html]. SEMENTES=11,23,47 troca as lutas extras.
// A posição de cada nó é o centro do anel de vértices do tubo desenhado.
// Mede deslocamento relativo ao transporte do conjunto para não confundir
// a velocidade do lançamento com uma deformação instantânea do pano.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
import {partida} from './sim.mjs'
const [dir,html='Duelo-em-Ponta-Negra.html']=process.argv.slice(2)
const extras=(process.env.SEMENTES??'11,23,47').split(',').filter(Boolean).map(Number)
const demo=JSON.parse(fs.readFileSync('demo.json','utf8')).semente
fs.mkdirSync(dir,{recursive:true})
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const cenarios=['tarrafa300','tarrafa430','tarrafa560','defendida','vazio','interrompida','arrasto','arrastoVazio','nocaute']
async function lutar(sem){
 const p=await nav.newPage({viewport:{width:960,height:540}})
 try{
  await p.addInitScript(()=>window.captura=true)
  await p.goto(pathToFileURL(path.resolve(html)).href)
  await p.waitForFunction('window.arenaPronta',null,{timeout:90000})
  await p.addScriptTag({content:'window.partida='+partida.toString()})
  return await p.evaluate(sem=>{
   film.pause();cinema=true
   const isolado=typeof sem==='string'
   function cenario(nome){
    const game=new Luta(()=>{},()=>.5,false);game.iniciar()
    const especial=['arrasto','arrastoVazio','nocaute'].includes(nome)
    const dist=Number(nome.slice(7))||({vazio:870,arrastoVazio:879,interrompida:420}[nome]||430)
    game.pensar=()=>{}
    const {j,d}=game
    j.x=900-dist/2;d.x=900+dist/2
    if(nome==='nocaute')d.vida=d.resto=24
    let q=-24
    return {game,jogar(){
     if(q===0){
      if(nome==='defendida')game.mudar(d,'defesa',55)
      game.atacar(j,especial?'especial':'tarrafa',d)
     }
     if(nome==='interrompida'&&q===15)game.mudar(j,'dano',14)
     game.avancar();q++
    },fim:()=>q>(especial?166:82)}
   }
   const L=isolado?cenario(sem):partida(sem,()=>{}),A=renderArena.atores.j,cena=A.actor.parent,V=A.all.Head.position.constructor
   const partes=[['Malha',7],['Boca',9],['Linha',10]].map(([nome,n])=>{
    const m=cena.getObjectByName(nome),a=m.geometry.attributes.position
    const serie=()=>Array.from({length:a.count/n},()=>new V)
    return {m,a,n,pts:serie(),mov:serie(),vel:serie()}
   })
   const dados=[],tmp=new V,delta=new V,centro=new V,mao=new V,dm=new V,dc=new V,maoE=new V,dmE=new V
   const dobra=cena.getObjectByName('Feixe')||cena.children.find(m=>m.geometry?.attributes.position?.count===7*25*6)
   const chumbo=cena.getObjectByName('Chumbadas')
   const feixe=Array.from({length:175},()=>new V)
   const problemas=[],indicios=[]
   const osso=(id,k)=>new V().setFromMatrixPosition(renderArena.atores[id].all[k].matrixWorld)
   const v=new V,u=new V,w=new V,clamp=t=>Math.max(0,Math.min(1,t))
   // Distância exata do segmento do fio ao eixo da cápsula, incluindo as pontas.
   function passa(a,b,c,d,r){
    if(Math.max(a.x,b.x)<Math.min(c.x,d.x)-r||Math.min(a.x,b.x)>Math.max(c.x,d.x)+r||
       Math.max(a.y,b.y)<Math.min(c.y,d.y)-r||Math.min(a.y,b.y)>Math.max(c.y,d.y)+r||
       Math.max(a.z,b.z)<Math.min(c.z,d.z)-r||Math.min(a.z,b.z)>Math.max(c.z,d.z)+r)return false
    v.subVectors(b,a);u.subVectors(d,c);w.subVectors(a,c)
    const A=v.lengthSq(),B=v.dot(u),C=u.lengthSq(),D=v.dot(w),E=u.dot(w)
    let x=clamp((B*E-C*D)/Math.max(1e-14,A*C-B*B))
    const y=clamp((B*x+E)/C)
    x=clamp((B*y-D)/Math.max(A,1e-14))
    return w.addScaledVector(v,x).addScaledVector(u,-y).lengthSq()<r*r
   }
   function centros(a,n,pts){
    for(let i=0;i<pts.length;i++){
     const t=pts[i].set(0,0,0)
     for(let k=0;k<n;k++)t.add(delta.fromBufferAttribute(a,i*n+k))
     t.divideScalar(n)
    }
   }
   let aberta=0,acerto=-1,diametro=0
   let soltou=false
   function inspecionar(G,q){
    const {j}=G,estado=j.estado,t=j.t
    const ver=partes[0].m.visible,aro=partes[1].m.visible,linha=partes[2].m.visible
    const [pano,boca,cabo]=partes.map(p=>p.pts)
    const marca=(tipo,detalhe)=>problemas.push({tipo,q,estado,t,detalhe})
    if(dobra.visible)centros(dobra.geometry.attributes.position,6,feixe)
    if(!ver&&aro)centros(partes[1].a,9,boca)
    const raio=ver?delta.fromBufferAttribute(partes[0].a,0).distanceTo(pano[0]):0
    if(ver){
     diametro=0
     for(let k=0;k<28;k++)diametro=Math.max(diametro,boca[k].distanceTo(boca[k+28]))
    }else if(diametro){
     if(diametro>.37)marca('TROCA',diametro)
     diametro=0
    }
    let solto=0
    if(aro||chumbo.visible){
     // No feixe recolhido os chumbos acompanham as sete dobras, sem aro avulso.
     for(let i=0;i<56;i+=2){
      const centro=delta.fromArray(chumbo.instanceMatrix.array,i/2*16+12)
      if(chumbo.visible&&aro&&centro.distanceTo(boca[i])>.002)marca('CHUMBO',i)
      if(raio<.001){
       let dist=Infinity
       if(dobra.visible)for(let j=12;j<175;j+=25)dist=Math.min(dist,feixe[j].distanceTo(centro))
       solto=Math.max(solto,dist)
      }
     }
    }
    if(!ver&&linha||solto>.16)marca('ARO',solto)
    if(ver&&(!aro||!linha||!chumbo.visible))marca('INCOMPLETA')
    if(ver){
     let folga=cabo[cabo.length-1].distanceTo(pano[0])
     for(let i=0;i<28;i++)folga=Math.max(folga,pano[i*25].distanceTo(pano[0]),pano[i*25+24].distanceTo(boca[4*Math.floor(i/2)]))
     if(folga>.003)marca('NO',folga)
    }
    const contato=['tarrafa','especial'].includes(estado)&&j.acertou&&j.ordem===1
    if(!contato)acerto=-1
    else if(acerto<0)acerto=q
    if(contato&&q<=acerto+1){
     const cabeça=osso('d','Head'),ombros=['LeftArm','RightArm'].map(k=>osso('d',k))
     let baixo=0
     const min=new V(Infinity,Infinity,Infinity),max=new V(-Infinity,-Infinity,-Infinity)
     for(const a of boca){if(a.y<Math.min(...ombros.map(b=>b.y)))baixo++;min.min(a);max.max(a)}
     indicios.push({q,pausa:q-acerto,baixo,acima:pano[0].y-cabeça.y})
     if(q===acerto+1&&(!ver||pano[0].y<cabeça.y+.12||baixo<28||[cabeça,...ombros].some(a=>a.x<min.x||a.x>max.x||a.z<min.z||a.z>max.z)))
      marca('COBERTURA',{baixo,topo:pano[0],min,max,cabeça,ombros})
    }
    const volta=estado==='tarrafa'?t>=25:estado==='especial'?t>=56:estado==='devolucao'?t>=56:ver
    const punho=osso('j','RightHand'),dedos=osso('j','RightHandMiddle1'),ponta=osso('j','RightHandMiddle4')
    // O feixe sai da presilha nos dois primeiros passos. A soltura é
    // a primeira passagem do punho pelo plano anterior do peito.
    const lancando=(estado==='tarrafa'||estado==='especial')&&t>=3&&t<=(estado==='especial'?16:23)&&!j.toque
    if(!lancando)soltou=false
    if(lancando){
     const frente=(punho.x-osso('j','Spine2').x)*j.dir
     if(frente>.12)soltou=true
     const mao=(ver?pano[0]:feixe[0]).distanceTo(dedos)
     let largura=0
     for(let i=0;i<28;i++)largura=Math.max(largura,boca[i].distanceTo(boca[i+28]))
     if(!soltou&&mao>.25)marca('ANTECIPOU',mao)
     if(!soltou&&largura>.50)marca('ABRIU',largura)
     // Raio de visão até o centro da face. Só conta a parte na frente.
     const rosto=osso('j','Head')
     rosto.addScaledVector(rosto.clone().sub(osso('j','Neck')).normalize(),.084)
     rosto.x+=.033*j.dir
     const camera=renderArena.camera.position
     if(ver){
      for(let i=1;i<pano.length;i++)if(i%25&&passa(pano[i-1],pano[i],rosto,camera,.145)){
       marca('ROSTO',i);break
      }
     }
     let sobra=0,recuo=0
     if(ver&&soltou){
      const eixo=new V().subVectors(cabo.at(-1),cabo[0])
      sobra=-eixo.length();eixo.normalize()
      for(let i=1;i<cabo.length;i++){
       delta.subVectors(cabo[i],cabo[i-1])
       sobra+=delta.length()
       recuo+=Math.max(0,-delta.dot(eixo))
      }
      if(sobra>.085||recuo>.033)marca('ZIGUEZAGUE',{sobra,recuo})
     }
     indicios.push({q,estado,t,frente,soltou,mao,largura,sobra,recuo,rival:G.d.estado})
    }
    let distancia=Infinity
    if(ver&&volta){
     for(const a of cabo)distancia=Math.min(distancia,a.distanceTo(dedos))
     const aberto=ponta.distanceTo(punho)/dedos.distanceTo(punho)
     if(distancia>.105||aberto>1.66)marca('PEGA',{distancia,aberto})
    }
    // Pontos coincidentes tiram o raio do tubo e a corda some da tela
    // com os centros no lugar. Conferir o raio e a ligação mão-topo.
    if(ver){
     const {a,n}=partes[2];let raio=Infinity
     for(let i=0;i<cabo.length;i++)raio=Math.min(raio,delta.fromBufferAttribute(a,i*n).distanceTo(cabo[i]))
     if(!(raio>.004))marca('SUMIU',raio)
     else if(estado==='especial'&&t>16){
      let perto=Infinity
      for(const a of cabo)perto=Math.min(perto,a.distanceTo(dedos))
      const topo=cabo.at(-1).distanceTo(pano[0])
      if(perto>.105||topo>.12)marca('DESLIGOU',{perto,topo})
     }
    }
    // Durante os puxões, a corda passa dentro dos dois punhos em todo
    // quadro, inclusive no primeiro da pausa do acerto.
    if(ver&&estado==='especial'&&t>16&&t<55){
     const folga=s=>{
      const m=osso('j',s+'HandMiddle1');let d=Infinity
      for(const a of cabo)d=Math.min(d,a.distanceTo(m))
      return d
     }
     const direita=folga('Right'),esquerda=folga('Left')
     if(Math.max(direita,esquerda)>.105)marca('ESCAPOU',{direita,esquerda})
     indicios.push({q,estado,t,direita,esquerda})
    }
    // Ao recolher, a linha termina na mão: nenhum trecho passa dela
    // para trás das costas nem fica esticado no ar.
    if(ver&&(estado==='especial'||estado==='tarrafa')&&volta){
     let atras=0
     for(const a of cabo)if(Math.abs(a.y-dedos.y)<.4)atras=Math.max(atras,(dedos.x-a.x)*j.dir)
     if(atras>.2)marca('ATRAS',atras)
     indicios.push({q,estado,t,atras})
    }
    // Núcleos anatômicos, menores que a roupa: não contar roçar a manga.
    for(const id of ['j','d']){
     const pos=k=>osso(id,k)
     const h=pos('Head')
     const ossos=[['tronco',pos('Hips'),pos('Spine2'),.15],['cabeça',h,h.clone().addScaledVector(h.clone().sub(pos('Neck')).normalize(),.12),.108]]
     for(const s of ['Right','Left']){
      const cot=pos(s+'ForeArm')
      ossos.push([s+'Arm',pos(s+'Arm'),cot,.068],[s+'ForeArm',cot,pos(s+'Hand'),.055])
     }
     for(const [nome,pts,n,ativo] of [['malha',pano,25,ver],['aro',boca,57,aro],['feixe',feixe,25,dobra.visible]]){
      if(!ativo)continue
      for(const [parte,c,d,r] of ossos){
       let hit=false
       for(let i=1;i<pts.length;i++)if(i%n&&passa(pts[i-1],pts[i],c,d,r)){marca('CORPO',{id,parte,nome,i});hit=true;break}
       if(hit)break
      }
     }
    }
    if(isolado||volta)indicios.push({q,t,estado,raio,distancia,y:ver?pano[0].y:null})
   }
   for(let q=0;L.game.fase!=='fim'&&!L.fim?.()&&q<2400;q++){
    L.jogar();const G=L.game
    renderArena(G)
    if(!partes[0].m.visible){aberta=0;inspecionar(G,q);continue}
    dc.copy(centro);centro.set(0,0,0)
    dm.copy(mao);mao.setFromMatrixPosition(A.all.RightHand.matrixWorld);dm.subVectors(mao,dm)
    dmE.copy(maoE);maoE.setFromMatrixPosition(A.all.LeftHand.matrixWorld);dmE.subVectors(maoE,dmE)
    // Nos puxões, a corda corre presa: ponta e volta seguem a mão
    // esquerda, a pega segue a direita e só o resto segue a rede.
    const presa=G.j.estado==='especial'&&G.j.t>16&&G.j.t<55
    for(const [j,{a,n,pts,mov}] of partes.entries()){
     for(let i=0;i<pts.length;i++){
      tmp.set(0,0,0)
      for(let k=0;k<n;k++)tmp.add(delta.fromBufferAttribute(a,i*n+k))
      tmp.divideScalar(n)
      if(!j)centro.add(tmp)
      mov[i].subVectors(tmp,pts[i]);pts[i].copy(tmp)
     }
    }
    inspecionar(G,q)
    centro.divideScalar(partes[0].pts.length);dc.subVectors(centro,dc)
    const r={q,t:G.j.t,estado:G.j.estado,transporte:dc.length(),maximo:0,inversao:0,topo:0,malha:0,boca:0,corda:0}
    for(const [j,{pts,mov,vel}] of partes.entries())for(let i=0;i<pts.length;i++){
     const nome=j===2?'corda':j?'boca':i%25?'malha':'topo'
     const h=i/(pts.length-1)
     const ref=j!==2?dc:presa?tmp.copy(dmE).lerp(dm,clamp((h-.25)/.417)).lerp(dc,clamp((h-.667)/.333)):tmp.copy(dm).lerp(dc,h)
     r[nome]=Math.max(r[nome],mov[i].distanceTo(ref))
     r.maximo=Math.max(r.maximo,mov[i].length())
     // Um nó que recua e dispara no sentido oposto em um só quadro
     // também denuncia a troca de forma, mesmo com avanço do conjunto.
     // Profundidade da volta: só contar a parte do caminho de ida
     // efetivamente desfeita. Uma freada ou curva de 90° não é salto.
     const produto=mov[i].dot(vel[i])
     if(aberta>=2&&produto<0){
      const inversao=-produto/Math.max(mov[i].length(),vel[i].length())
      if(inversao>r.inversao){r.inversao=inversao;r.no=[nome,i]}
     }
     vel[i].copy(mov[i])
    }
    if(aberta++)dados.push(r)
   }
   return {sem,dados,problemas,indicios,registro:L.game.registro}
  },sem)
 }finally{await p.close()}
}
try{
 const lutas=[],falhas=[],limite=.48,inversao=.285
 const lista=process.env.CASOS?process.env.CASOS.split(',').map(k=>Number(k)||k):[demo,...extras,...cenarios]
 for(let i=0;i<lista.length;i+=4)for(const luta of await Promise.all(lista.slice(i,i+4).map(lutar))){
  const {sem}=luta
  lutas.push(luta)
  for(const r of luta.problemas)falhas.push({sem,...r})
  console.log(sem,luta.problemas.length,'falhas geométricas')
  for(const r of luta.dados){
   if(Math.max(r.topo,r.malha,r.boca,r.corda)<=limite&&r.inversao<=inversao&&r.maximo<=1.2)continue
   falhas.push({sem,tipo:"SALTO",...r})
   console.log('SALTO',sem,'q'+r.q,r.estado,r.t,...[r.topo,r.malha,r.boca,r.corda,r.maximo,r.inversao].map(v=>v.toFixed(2)))
  }
 }
 fs.writeFileSync(dir+'/malha.json',JSON.stringify({limite,inversao,falhas,lutas},null,1))
 console.log(falhas.length,'falhas da rede')
 if(falhas.length)process.exitCode=1
}finally{await nav.close()}
