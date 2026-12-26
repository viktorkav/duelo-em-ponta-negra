import * as T from 'three'
const V=(...a)=>new T.Vector3(...a),{sin,cos,min,max,PI,abs}=Math
const sat=x=>max(0,min(1,x)),ease=x=>sat(x)**2*(3-2*sat(x))
const pos=b=>V().setFromMatrixPosition(b.matrixWorld)

// A pose fornece o instante de cada puxão. A mesma tarrafa, inclusive seus
// chumbos, é desenhada depois que o segundo esqueleto e a câmera estão prontos.
export function redeEspecial(actor,all){
 const fase=actor.userData.arrasto={puxao:0}
 return p=>{
  fase.puxao=0
  if(p.estado!=='especial')return
  for(const t of [16,27,38,54]){
   const u=p.t-t
   fase.puxao+=ease((u+4)/4)*ease((6-u)/6)
  }
 }
}

// Em voo a boca é um disco oblíquo. No contato os chumbos correm até os
// joelhos e cada altura da malha passa a seguir o volume do esqueleto.
export function armar(j,d,guarda){
 const centro=V(),lateral=V(),alto=V(0,1,0),frente=V(),apice=V()
 const tmp=V(),baseSolta=V(),base=V(),apoios=[],secoes=Array.from({length:9},()=>V())
 let fecha,abre,pulso,raio,altura,dir,bolsa=0,soltura=0
 const inicio=V(),boca=V(),eixo=V(),giro=V(),estrela=V(),vela=V(),passado=V()
 let elevar=0,especial=false,queda=0,voo=0,onda=0,limiteBoca=Infinity,minimo=-Infinity
 // Durante a captura, o braço e as duas pontas do cetro definem o
 // plano mais próximo que os fios podem alcançar na direção do rival.
 function limitar(topo){
  const mao=pos(d.all.RightHand),peito=pos(d.all.Neck)
  const cabo=mao.clone().lerp(topo,-.58)
  limiteBoca=min(peito.dot(lateral)-.31,mao.dot(lateral)-.17,cabo.dot(lateral)-.08,topo.dot(lateral)-.215)
  minimo=pos(j.all.Head).dot(lateral)+.252
  limiteBoca=max(limiteBoca,minimo+.308)
 }
 let toqueFinal=-1,ultimo=-1,acao='',contato=false,pegouEm=0,largura=0,vertical=0,impulso=0,abertura=0
 // Na troca da tarrafa pela devolução preservamos o disco em coordenadas
 // do mundo. Os chumbos continuam o voo enquanto a boca se fecha.
 function devolver(p,mao,troca,dt,cam){
  const bacia=pos(j.all.Hips),cabeca=pos(j.all.Head)
  const eixoPelve=pos(j.all.RightUpLeg).sub(pos(j.all.LeftUpLeg))
  eixo.set(eixoPelve.z,0,-eixoPelve.x).normalize()
  if(troca){
   inicio.copy(apice);boca.copy(centro)
   largura=raio;vertical=altura;impulso=pulso;abertura=abre
   giro.set(dir,0,0)
  }
  // A velocidade de giro vem da bacia. A inércia dos chumbos retarda
  // a mudança de direção em relação ao ombro, mesmo num giro irregular.
  const saida=ease((p.t-42)/9)
  const arco=ease((p.t-39)/7)*ease((54-p.t)/4)
  if(dt>0){
   eixo.lerp(tmp.set(dir,0,0),saida).normalize()
   giro.lerp(eixo,1-.56**dt).normalize()
  }
  const fechaBoca=ease((p.t-1)/8),subir=ease((p.t-4)/12)
  bolsa=fechaBoca*(1-.66*saida)
  abre=(abertura+(1-abertura)*fechaBoca)*(1-ease((p.t-54)/16));fecha=0
  raio=largura;altura=vertical;pulso=impulso
  vela.copy(bacia).addScaledVector(giro,.91+.44*saida)
  vela.y=max(cabeca.y+.44,mao.y+.09)
  vela.y+=(mao.y-.09-vela.y)*saida*(1-arco)+.23*arco
  // Ao encurtar o raio do giro, preserva espaço para as chumbadas
  // e mantém o saco de estrelas à frente do rosto na descida da mão.
  const tela=tmp.copy(vela).project(cam)
  tela.x=max(-.79,min(.79,tela.x))
  tela.y=min(.64+.045*arco,tela.y)
  vela.copy(tela.unproject(cam))
  centro.copy(boca).addScaledVector(lateral,-.055*fechaBoca).lerp(vela,subir)
  if(p.t<=12)centro.addScaledVector(lateral,min(0,limiteBoca-.17-centro.dot(lateral)))
  apice.copy(inicio).lerp(tmp.copy(mao).lerp(centro,.22),ease((p.t-1)/8))
  // Na troca de lado, o saco contorna o alto da cabeça. A tração
  // eleva primeiro o nó, depois as chumbadas seguem o giro das mãos.
  apice.y+=(max(apice.y,cabeca.y+.464)-apice.y)*arco
  apice.addScaledVector(lateral,.315*ease((p.t-48)/3)*ease((55-p.t)/4))
  // As estrelas ficam no bojo, abaixo da boca franzida, até o lançamento.
  estrela.copy(apice).lerp(centro,.72).addScaledVector(lateral,.19)
  estrela.y+=.055-.013*arco
  return {apice,centro:estrela,abre,fecha,folga:.024+.034*(1-subir),fase:.33+.21*abre}
 }
 function vestir(topo){
  const osso=n=>pos(d.all[n])
  const cabeca=osso('Head'),pescoco=osso('Neck'),quadril=osso('Hips')
  const coroa=cabeca.clone().sub(pescoco).normalize().multiplyScalar(.27).add(cabeca)
  const joelho=osso('RightLeg').lerp(osso('LeftLeg'),.5)
  const peito=pescoco.clone().lerp(quadril,.39)
  apoios.length=0
  const inclui=(p,r)=>apoios.push({p,r})
  inclui(coroa,.166);inclui(cabeca,.183);inclui(peito,.265);inclui(quadril,.28)
  for(const lado of ['Left','Right']){
   inclui(osso(lado+'Arm'),.106)
   inclui(osso(lado+'ForeArm'),.121)
   inclui(osso(lado+'Hand'),.103)
   inclui(osso(lado+'Leg'),.115)
  }
  inclui(topo,.147);inclui(topo.clone().lerp(osso('RightHand'),.5),.049)
  secoes[0].copy(coroa).addScaledVector(alto,.085).addScaledVector(lateral,-.047-pulso*.042)
  secoes[1].copy(coroa)
  secoes[2].copy(cabeca)
  secoes[3].copy(pescoco)
  secoes[4].copy(peito)
  secoes[5].copy(peito).lerp(quadril,.51)
  secoes[6].copy(quadril)
  secoes[7].copy(quadril).lerp(joelho,.48)
  secoes[8].copy(joelho).lerp(quadril,.13)
 }
 function assentado(v,a,h){
  // A boca sobe pelas seções do corpo e só recolhe depois da coroa.
  const subir=ease((soltura-1)/7),abrir=ease(soltura/3)
  if(soltura<8){
   // O nó acompanha o ponto mais alto, mesmo quando o rei se curva
   // e o cetro ultrapassa a coroa. A borda desce até os joelhos.
   const barra=secoes[6].y+(.26+.74*queda)*(secoes[8].y-secoes[6].y)
   const ondaBarra=.081*cos(3*a+.37)+.054*sin(a-.4)+.036*sin(5*a+onda*.21)
   const altura=barra+h*ondaBarra+.073*pulso*max(0,-cos(a))
   // Na descida o topo chega à coroa antes da barra de chumbo.
   guarda.vestir(v,dir*cos(a),sin(a),h,altura,pulso,subir,especial?.38+.62*queda:1)
   if(!subir)return v
   baseSolta.copy(v)
  }
  const x=h*8*(1-subir)*(especial?.76+.24*queda:1),k=min(7,Math.floor(x))
  base.copy(secoes[k]).lerp(secoes[k+1],x-k)
  const dx=dir*cos(a),dz=sin(a)
  // Função de suporte em torno do eixo da coluna. A superfície cede no
  // intervalo entre apoios, mas abre uma saliência para mão, gema e cotovelo.
  let r=.147
  for(const q of apoios){
   const ox=q.p.x-base.x,oz=q.p.z-base.z
   const proj=dx*ox+dz*oz,trans=abs(dx*oz-dz*ox)
   const fora=max(0,abs(base.y-q.p.y)-q.r*.57)
   r=max(r,proj+q.r-.78*fora-1.03*max(0,trans-q.r*.54))
  }
  const chumbo=ease((h-.76)/.24)*(1-abrir)
  const perna=apoios[7].p // Joelho esquerdo
  const rx=.164+abs(perna.x-secoes[8].x),rz=.15+abs(perna.z-secoes[8].z)
  const perimetro=Math.sqrt(rx*rx*dx*dx+rz*rz*dz*dz)
  r=r*(1-chumbo)+perimetro*chumbo
  r=(r+.017+.024*(1-pulso)+.012*cos(a*4+8*h))*ease(h/.126)
  if(soltura>0){
   // A borda de chumbo continua aberta no ar enquanto o rei sai
   // por baixo. A boca se dobra só depois de passar pela coroa.
   const leque=subir*(1-ease((soltura-10)/7))
   const folga=(.58-.22*subir+.39*leque+.055*sin(5*a+subir*3))*ease(h/.86)
   r=max(r*(1-subir),folga*abrir)
   base.y+=subir*(.36-.26*h)+abrir*.043*sin(a*3)*h+leque*(.21+h*(.27*cos(a)-.11))
   base.addScaledVector(lateral,-subir*(.31-.31*h)-.41*leque-1.58*ease((soltura-8)/5))
  }
  v.copy(base);v.x+=dx*r;v.z+=dz*r
  v.y+=.032*sin(4*a+h*7)*h+.086*pulso*h*max(0,-dx*dir)
  if(especial)v.y+=h*h*(.105*cos(3*a+.37)+.084*sin(a-.4)+.05*sin(5*a+onda*.21))*(1-subir)
  if(soltura<8)v.lerp(baseSolta,1-subir)
  if(soltura>0)v.addScaledVector(frente,.64*ease(soltura/7))
  return v
 }
 // Com o rival perto a boca vira para cima. O bico segue a ponta dos
 // dedos e o bojo abre no plano transversal, sem comprimir os fios.
 const bico=V(),aro=V(),fundo=V(),suporte=V(),alvo=V()
 let proxima=0,erguida=0,franzir=0
 function ajustar(p,mao,cam,topo,tick,chuva){
  const volta=p.estado==='devolucao',t=p.t
  const muda=p.estado!==acao||tick<ultimo||tick-ultimo>6
  const lance=voar(p,mao,cam,topo,tick,chuva)
  if(!volta||muda){
   const distancia=abs(d.all.Hips.matrixWorld.elements[12]-j.all.Head.matrixWorld.elements[12])
   const colhe=chuva&&p.estado==='tarrafa'||volta&&p.anterior==='tarrafa'
   proxima=colhe?ease((2.65-distancia)/.45):0
  }
  erguida=proxima*(volta?1-ease((t-6)/7):ease((t-12)/3)*ease((34-t)/10))
  if(erguida<=0)return lance
  let ponta=-Infinity
  for(const lado of ['Left','Right'])for(const dedo of ['Index','Middle','Ring','Pinky','Thumb']){
   suporte.setFromMatrixPosition(j.all[lado+'Hand'+dedo+'4'].matrixWorld)
   ponta=max(ponta,suporte.dot(lateral))
  }
  const puxar=volta?ease((t-1)/6):0
  franzir=volta?ease((t-2)/8):0
  bico.copy(mao).addScaledVector(lateral,ponta+.067-mao.dot(lateral))
  bico.y=max(mao.y+.086,1.385+.148*puxar)
  bico.z=max(.166,mao.z+.045)
  aro.copy(bico).addScaledVector(lateral,-.29+.29*franzir)
  aro.y=bico.y+.628-.26*franzir-.089*puxar
  aro.z=.42+.19*puxar
  fundo.copy(bico).lerp(aro,.691-.14*franzir)
  alvo.copy(lance.centro).lerp(fundo,erguida)
  return {...lance,centro:alvo,folga:lance.folga*(1-erguida),erguida,franzir}
 }
 function voar(p,mao,cam,topo,tick,chuva){
  const supergolpe=p.estado==='especial',volta=p.estado==='devolucao'
  especial=supergolpe;elevar=ease((p.t-11)/4)
  queda=ease((p.t-13)/6)
  const dt=tick-ultimo,novo=ultimo<0||dt<0||dt>6
  // Na última pausa o chumbo continua correndo, mesmo com o corpo
  // imóvel. Dissipar esse avanço antes de a linha chegar às mãos.
  if(novo||!supergolpe||p.t<55)toqueFinal=-1
  if(supergolpe&&p.t>=55&&toqueFinal<0)toqueFinal=tick
  soltura=supergolpe&&p.acertou?max(0,p.t-55):0
  if(toqueFinal>=0&&p.acertou)soltura+=1.85*ease((tick-toqueFinal)/13)*ease((65-p.t)/7)
  const anterior=novo?'':acao,troca=anterior!==p.estado
  voo=supergolpe?0:volta?1-ease((p.t-1)/9):1
  onda=tick*.27
  lateral.setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(p.dir)
  limiteBoca=Infinity;minimo=-Infinity
  if(!supergolpe&&(chuva||volta&&p.t<13))limitar(topo)
  ultimo=tick;acao=p.estado;dir=p.dir
  if(volta&&(anterior==='tarrafa'||!troca))return devolver(p,mao,troca,dt,cam)
  bolsa=0
  const t=volta?(p.antT??18):p.t
  const pegou=!volta&&(p.preso||p.acertou)
  if(troca)contato=false
  if(pegou&&!contato){passado.copy(centro);pegouEm=novo?t-8:t}
  contato=!!pegou
  pulso=supergolpe?j.actor.userData.arrasto.puxao:ease((t-17)/6)
  abre=supergolpe?ease((t-9)/6)*ease((65-t)/10):ease((t-7)/9)*ease((40-t)/14)
  if(soltura>0)abre=1-ease((soltura-10)/12)
  if(p.estado==='tarrafa')abre=t<=11?0:ease((t-10)/6)*ease((40-t)/10)
  if(!volta&&p.toque&&!pegou&&!supergolpe)abre*=1-ease((t-17)/12)
  // A boca já deve estar sobre os ombros no primeiro quadro da pausa.
  const alcanca=abs(p.x-p.alvo)<706&&!p.toque
  fecha=supergolpe&&(pegou||alcanca)?ease((t-11)/5):pegou?ease((t-pegouEm)/7):0
  frente.setFromMatrixColumn(cam.matrixWorld,2);frente.y=0;frente.normalize()
  const face=pos(j.all.Head),quadril=pos(j.all.Hips)
  centro.copy(pos(d.all.Hips)).lerp(pos(d.all.Neck),.39)
  const espaco=abs(centro.x-quadril.x)
  const curta=chuva?ease((3.38-espaco)/.95):0
  if(!pegou){
   const alcance=supergolpe?min(4.2,abs(centro.x-quadril.x))-.46*(1-ease((t-12)/5)):1.45+1.98*ease((t-14)/10)
   centro.x=quadril.x+dir*(chuva?min(1.84-.25*curta,alcance):p.toque?min(espaco,alcance):alcance)
   centro.y=supergolpe?quadril.y+.35:face.y*.62+mao.y*.38;centro.z=quadril.z+.53*curta
  }else if(!novo)centro.lerp(passado,1-ease((t-pegouEm)/5))
  raio=(supergolpe?1.10:.875)-.082*pulso-.21*curta
  altura=(supergolpe?1.16:.875)+.06*pulso-.17*curta
  apice.copy(mao)
  const limite=face.dot(lateral)+.29
  apice.addScaledVector(lateral,max(limite-apice.dot(lateral),min(-.64-tmp.subVectors(apice,centro).dot(lateral),supergolpe?.44:.17)))
  apice.addScaledVector(frente,max(0,.44-.39*curta-tmp.subVectors(apice,centro).dot(frente))*.95)
  apice.y=min(apice.y,face.y-.33)
  if(p.estado==='tarrafa'&&!pegou){
   const solta=ease((t-13)/3)*ease((22-t)/5)
   centro.x+=dir*.29*solta
   apice.x+=dir*.21*solta
  }
  if(!pegou&&isFinite(limiteBoca)){
   const margem=min(.49,.29+.16*(1-curta))
   const livre=limiteBoca-face.dot(lateral)
   const curto=ease((1.73-livre)/.94)
   raio*=1-.44*curto;altura*=1-.24*curto
   centro.addScaledVector(lateral,min(0,limiteBoca-margem-centro.dot(lateral)))
   apice.addScaledVector(lateral,min(0,centro.dot(lateral)-.122-apice.dot(lateral)))
  }
  if(volta)return devolver(p,mao,true,dt,cam)
  if(fecha>0)vestir(soltura>=4?pos(d.all.RightHand):topo)
  const folga=(1-pulso)*min(1,mao.distanceTo(apice)*1.25)*(.112+.175*ease((face.dot(lateral)-mao.dot(lateral))/.51))
  // O pano perde a torção do lançamento ao assentar nos ombros.
  const fase=.33+.21*abre-(supergolpe?.09*ease((t-16)/2):0)
  return {apice,centro,abre,folga,fecha,fase}
 }
 function ponto(v,a,h){
  if(fecha===1&&!soltura){
   assentado(v,a,h)
   v.y=max(.046,v.y)
   return v
  }
  const s=sin(a),c=cos(a),b=sin(h*PI)
  const w=h+.18*b
  const bojo=w+bolsa*(.48*sin(PI*h*.94)+.08*h-w)
  v.copy(apice).lerp(centro,h)
  v.addScaledVector(lateral,h*.23+raio*bojo*(.76*s+.14*c))
  v.addScaledVector(frente,raio*bojo*(-.66*s+.13*c)+b*.26-h*.12)
  v.addScaledVector(alto,altura*bojo*c+b*(.055+.12*pulso))
  if(voo>0){
   // O alto abre primeiro. O chumbo na parte baixa responde mais tarde
   // ao giro, e o mesmo deslocamento vale para a boca e o fim de cada fio.
   const baixo=.5-.5*c,fase=onda-1.62*baixo
   const peso=voo*h*h
   const ondula=.077*sin(3*a+fase)+.044*sin(5*a-fase*.73)+.022*cos(9*a+fase)
   v.addScaledVector(lateral,peso*(ondula*s-.19*baixo*baixo-.076))
   v.addScaledVector(frente,peso*(.086*sin(4*a+fase)-.096*baixo))
   v.y+=peso*(c*ondula+.058*c*c+.043*sin(2*a-fase))
   // Comprimir a borda próxima suavemente, sem formar um corte reto.
   const perto=ease((1.18-(limiteBoca-minimo))/.74)
   if(perto>0)v.y+=(centro.y-v.y)*.36*perto
   const atras=v.dot(lateral)-minimo
   if(atras<.125)v.addScaledVector(lateral,.125*Math.exp((atras-.125)/.125)-atras)
   const dist=limiteBoca-v.dot(lateral)
   if(dist<.19)v.addScaledVector(lateral,dist-.19*Math.exp((dist-.19)/.19))
  }
  if(erguida>0){
   const raio=(h*(1-.79*franzir)+.39*franzir*b)*(1+.057*sin(3*a+onda)+.031*cos(5*a-onda))
   suporte.copy(bico).lerp(aro,h)
   suporte.addScaledVector(lateral,raio*(.494*s+.036*c))
   suporte.y+=raio*(.18*c+.067*s)-.02*b
   suporte.z+=raio*(-.384*c+.093*s)
   v.lerp(suporte,erguida)
  }
  if(especial&&fecha<1){
   // Elevar o bico e virar a boca sobre a coroa antes da descida.
   v.y+=elevar*(.8-.56*h*c)
   v.x-=dir*.36*elevar*h
   v.addScaledVector(frente,.59*elevar)
  }
  if(fecha>0)v.lerp(assentado(tmp,a,h),fecha)
  v.y=max(.046,v.y);return v
 }
 return {ajustar,ponto}
}

// Envoltória por faixas de altura. Cada faixa guarda os planos de apoio
// em doze direções. Propagar os máximos faz o pano descer pelas saliências
// sem reproduzir o relevo de cada dobra da roupa.
function volume(ator,capa,cetro){
 const N=12,M=56,passo=.072,raio=.075,amostras=[],p=V(),local=V()
 const ex=[],ez=[],lim=new Float32Array(M*N)
 for(let i=0;i<N;i++){ex.push(cos(2*PI*i/N));ez.push(sin(2*PI*i/N))}
 let pele
 ator.actor.traverse(m=>{if(m.isSkinnedMesh&&!pele)pele=m})
 const {position:pos,skinIndex,skinWeight}=pele.geometry.attributes,celulas=new Set()
 const {bones,boneInverses}=pele.skeleton
 // Redução espacial no repouso. Conservar as duas margens nas costuras
 // em que muda o osso dominante, especialmente entre punho e coxa.
 for(let i=0;i<pos.count;i++){
  p.fromBufferAttribute(pos,i).applyMatrix4(pele.bindMatrix)
  const id=skinIndex.getX(i)
  const chave=((id*128+Math.round(p.x/.032))*128+Math.round(p.y/.032))*128+Math.round(p.z/.032)
  if(celulas.has(chave))continue
  celulas.add(chave)
  // Só as matrizes de mundo variam. Guardar o ponto local já
  // multiplicado pelo peso evita refazer a transformação de repouso.
  const grupo=[]
  for(let k=0;k<4;k++){
   const w=skinWeight.getComponent(i,k),osso=skinIndex.getComponent(i,k)
   if(w<=0)continue
   local.copy(p).applyMatrix4(boneInverses[osso]).multiplyScalar(w)
   grupo.push({m:bones[osso].matrixWorld.elements,x:local.x,y:local.y,z:local.z,w})
  }
  amostras.push(grupo)
 }
 // Vértices extremos da estrela, gema e haste no espaço do cetro.
 const arma=[]
 if(cetro){
  const vertices=cetro.geometry.attributes.position,vistos=new Set()
  for(let i=0;i<vertices.count;i++){
   p.fromBufferAttribute(vertices,i)
   const chave=(Math.round(p.x*40)*64+Math.round(p.y*40))*64+Math.round(p.z*40)
   if(!vistos.has(chave)){vistos.add(chave);arma.push(p.clone())}
  }
 }
 // Nas mãos, as envoltórias convexas dos dois atores podem coincidir.
 // Guardar a borda da pele por altura e profundidade para que o fio
 // possa deslizar no intervalo real entre os dedos e o adversário.
 const perfil=new Float32Array(96*96)
 let sentido=0
 function indice(y,z){return Math.round(y*25)*96+Math.round(z*25)+48}
 function borda(y,z){
  const i=indice(y,z)
  return max(perfil[i-97],perfil[i-96],perfil[i-95],perfil[i-1],perfil[i],
   perfil[i+1],perfil[i+95],perfil[i+96],perfil[i+97])
 }
 let topo,x0,x1,z0,z1
 function incluir(x,y,z){
  if(sentido){
   const i=indice(y,z)
   perfil[i]=max(perfil[i],x*sentido)
   // No puxão só o perfil do pescador toca a rede esticada.
   if(!cetro)return
  }
  const k=max(0,min(M-1,Math.round(y/passo)))*N
  topo=max(topo,y);x0=min(x0,x);x1=max(x1,x);z0=min(z0,z);z1=max(z1,z)
  // As normais opostas compartilham a projeção.
  for(let i=0;i<N/2;i++){
   const d=ex[i]*x+ez[i]*z
   if(lim[k+i]<d)lim[k+i]=d
   if(lim[k+i+N/2]<-d)lim[k+i+N/2]=-d
  }
 }
 function atualizar(dir){
  sentido=dir
  if(sentido)perfil.fill(-Infinity)
  topo=x1=z1=-Infinity;x0=z0=Infinity;lim.fill(-Infinity)
  for(const grupo of amostras){
   let a=0,b=0,c=0
   for(const {m,x,y,z,w} of grupo){
    a+=m[0]*x+m[4]*y+m[8]*z+m[12]*w
    b+=m[1]*x+m[5]*y+m[9]*z+m[13]*w
    c+=m[2]*x+m[6]*y+m[10]*z+m[14]*w
   }
   incluir(a,b,c)
  }
  if(sentido&&!cetro)return
  // Ao escapar da mão no nocaute, o cetro deixa de sustentar o pano.
  if(cetro&&p.setFromMatrixPosition(ator.all.RightHand.matrixWorld).distanceToSquared(cetro.position)<.49){
   for(const q of arma){
    p.copy(q).applyMatrix4(cetro.matrixWorld)
    incluir(p.x,p.y,p.z)
   }
  }
  if(capa){
   const a=capa.geometry.attributes.position.array
   for(let i=0;i<a.length;i+=15)incluir(a[i],a[i+1],a[i+2])
  }
  for(let i=N;i<lim.length;i++)lim[i]=max(lim[i],lim[i-N]-passo*.93)
  for(let i=lim.length-N-1;i>=0;i--)lim[i]=max(lim[i],lim[i+N]-passo*.93)
 }
 function fora(x,y,z,r){
  return y>topo+r||x<x0-r||x>x1+r||z<z0-r||z>z1+r
 }
 function distancia(x,z,i,j,f){
  j+=i
  return ex[i]*x+ez[i]*z-lim[j]-(lim[j+N]-lim[j])*f
 }
 // Nas passagens por cima e pela frente os nós vizinhos têm
 // de contornar a mesma face, mesmo perto do centro da seção.
 function afastar(v,r,face){
  const folga=r+raio
  if(face==null&&fora(v.x,v.y,v.z,folga))return
  const a=min(M-1.001,max(0,v.y/passo)),k=Math.floor(a)
  if(face!=null){
   const d=distancia(v.x,v.z,face,k*N,a-k)
   if(d<folga){
    const passo=folga-d
    v.x+=ex[face]*passo;v.z+=ez[face]*passo
   }
   return
  }
  let melhor=v.y-topo,plano=-1
  for(let i=0;i<N;i++){
   const d=distancia(v.x,v.z,i,k*N,a-k)
   if(d>=folga)return
   if(d>melhor){melhor=d;plano=i}
  }
  if(plano<0)v.y+=folga-melhor
  else{v.x+=ex[plano]*(folga-melhor);v.z+=ez[plano]*(folga-melhor)}
 }
 // Cortar a seção horizontal da envoltória com um raio que parte
 // do centro do pano. As duas famílias de fios usam a mesma superfície.
 function vestir(v,dx,dz,h,barra,pulso,subir,descida){
  const y=topo+.168-h*(topo+.168-min(topo-.58,barra))*descida*(1-subir)+.28*subir
  const a=min(M-1.001,max(0,min(y,topo-.045)/passo)),k=Math.floor(a),f=a-k,j=k*N
  const cx=(distancia(0,0,6,j,f)-distancia(0,0,0,j,f))*.5
  const cz=(distancia(0,0,9,j,f)-distancia(0,0,3,j,f))*.5
  const margem=.161+.041*(1-pulso)+.05*h*h+.24*subir
  let r=Infinity
  for(let i=0;i<N/2;i++){
   const produto=ex[i]*dx+ez[i]*dz
   if(produto!==0)r=min(r,(margem-distancia(cx,cz,produto>0?i:i+N/2,j,f))/abs(produto))
  }
  r=max(.13,r)*ease(h/.105)
  v.set(cx+dx*r,y,cz+dz*r)
 }
 function erguer(v,r,dir){
  // A rede passa em arco. A borda mais próxima do pescador
  // fica livre para pender abaixo do topo enquanto o cobre.
  let altura=-Infinity
  const i=dir>0?6:0
  for(let k=0;k<M;k++){
   const fora=-dir*v.x-lim[k*N+i]
   altura=max(altura,min(topo,k*passo)-max(0,fora)*1.3)
  }
  altura+=.089+r
  v.y=altura+.32*Math.exp(min(0,(v.y-altura-.32)/.57))+max(0,v.y-altura-.32)
 }
 return {atualizar,afastar,vestir,erguer,borda}
}

export function protegerRede(j,d,capa,cetro){
 const a=volume(j),b=volume(d,capa,cetro)
 let dir,arco,voo,retorno
 return {
  atualizar(p,fecha,recupera,erguida){
   const especial=p.estado==='especial',lance=p.estado==='tarrafa'
   dir=(lance&&p.acertou||especial&&fecha===1&&p.t<=56)?p.dir:0
   arco=!especial&&fecha>0&&fecha<1
   // Com a boca erguida, o cetro passa ao lado da rede. Empurrar
   // a seção inteira até a ponta da gema dobrava a rede na captura.
   voo=!fecha&&(lance||especial)&&!erguida
   // Uma defesa ou um cancelamento desvia o pano para a frente.
   retorno=recupera>0||voo&&especial&&p.toque
   if(retorno)dir=0
   a.atualizar(dir);b.atualizar(-dir)
  },
  projetar(v,r,p){
   if(retorno){
    a.afastar(v,r,3);b.afastar(v,r,3)
    return
   }
   if(arco){
    b.erguer(v,r,p.dir)
   }else if(voo){
    b.afastar(v,r,p.dir===1?6:0)
   }else b.afastar(v,p.estado==='devolucao'&&p.t<39?r+.032:r)
   if(dir){
    const x=v.x*p.dir,mao=a.borda(v.y,v.z)
    if(x<mao+.037+r){
     const rei=-max(b.borda(v.y,v.z),b.borda(v.y,v.z-.07),b.borda(v.y,v.z+.07))
     v.x=p.dir*max(x,min(mao+.037+r,(mao+rei)*.5))
    }
   }else a.afastar(v,r)
  },
  vestir:b.vestir
 }
}

// A boca entra por cima da coroa. A queda usa o alcance previsto até o
// primeiro toque e, na pausa, o relógio da luta e a pose já atingida.
export function vestirRede(j,d){
 let toque=-1,chegada=0,fim=-1,ultimo=-1,acao='',soltou=-1
 const apice=V(),centro=V(),alvo=V(),base=V()
 return (p,o,tick)=>{
  const {t,dir}=p,especial=p.estado==='especial'
  const novo=acao!==p.estado||tick<ultimo||tick-ultimo>6||t<7
  if(novo){toque=fim=soltou=-1;acao=p.estado}
  ultimo=tick
  const dx=abs(o.x-p.x)
  if(toque<0){
   chegada=17
   if(!especial)while(chegada<24&&dx>242+337*ease((chegada-16)/8))chegada++
   if(p.acertou){toque=tick;chegada=t}
  }
  const tempo=toque<0?t:max(t,chegada+min(4,tick-toque))
  const captura=toque>=0||(!p.toque&&o.estado!=='defesa'&&dx<=(especial?706:579))
  const cai=ease((tempo-chegada+4)/7)
  if(t>=(especial?55:24)&&fim<0)fim=tick
  const volta=fim<0?0:ease((t-(especial?55:24)+(especial?2*ease((tick-fim)/13):0))/(especial?12:10))
  // A mão sai de trás da bacia e cruza o plano anterior do peito.
  // Medir na pose evita lançar durante a pausa do adversário.
  if(soltou<0&&t>=8&&(pos(j.all.RightHand).x-pos(j.all.Spine2).x)*dir>.12)soltou=novo?min(t,12):t
  const percurso=soltou<0?0:sat((t-soltou)/max(4,chegada-2-soltou))
  const impulso=.38+.23*ease((20-chegada)/3)
  const sai=percurso+(ease(percurso)-percurso)*impulso
  const abre=sai*(1-volta)
  if(!abre)return {abre,apice,centro,fecha:0,fase:0}
  const pulso=especial?j.actor.userData.arrasto.puxao:cai
  if(fim<0||fim===tick){
   if(captura){
    alvo.copy(pos(d.all.Head));alvo.y+=.456
    base.copy(pos(d.all.Hips))
    base.y+=(alvo.y-.47-base.y)*(1-cai)-.36*cai
   }else{
    alvo.copy(pos(j.all.Hips))
    alvo.x+=dir*min(3.26,max(.94,dx/170-.99))
    alvo.y=2.06-.39*cai;alvo.z+=.34
    base.copy(alvo);base.y-=.79+.35*cai
   }
  }
  apice.copy(alvo);centro.copy(base)
  const arco=4*abre*(1-abre)
  const solta=ease(volta/.48)
  const altura=solta*(alvo.y-base.y-.62)
  centro.y+=altura
  const raio=(especial?.77:.735)-.17*cai*pulso+.09*solta
  function ponto(v,a,h){
   const c=cos(a),s=sin(a)
   const boca=ease(h/.312)
   const r=boca*(raio+.043*sin(5*a+3*h+tick*.074)+.044*cos(3*a-h*4)-.062*sin(PI*h))
   v.lerpVectors(apice,centro,h)
   v.x+=dir*c*r
   v.z+=s*r*.89
   v.y+=h*(.057*cos(3*a+.45)+.057*sin(a-.4)+.038*sin(5*a+tick*.16)+.16*c*(1-cai))
   return v
  }
  return {abre,apice,centro,ponto,arco,fecha:0,fase:.33+.12*sai,folga:.058}
 }
}

// Última restrição, já no pano transportado. Conferir também o interior
// do segmento evita que duas pontas em lados opostos cortem um braço.
export function volumesRede(j,d){
 const volumes=[],v=V(),w=V(),dif=V()
 function atualizar(rival){
  volumes.length=0
  for(const ator of rival?[j,d]:[j]){
   const ponto=k=>pos(ator.all[k])
   function incluir(a,b,r){
    const u=b.clone().sub(a)
    volumes.push({a,u,r,l:u.lengthSq(),x0:min(a.x,b.x)-r,x1:max(a.x,b.x)+r,
     y0:min(a.y,b.y)-r,y1:max(a.y,b.y)+r,z0:min(a.z,b.z)-r,z1:max(a.z,b.z)+r})
   }
   const h=ponto('Head')
   incluir(h,h.clone().addScaledVector(h.clone().sub(ponto('Neck')).normalize(),.12),.162)
   incluir(ponto('Hips'),ponto('Spine2'),.203)
   for(const lado of ['Right','Left']){
    const cot=ponto(lado+'ForeArm')
    incluir(ponto(lado+'Arm'),cot,.102)
    incluir(cot,ponto(lado+'Hand'),.084)
   }
  }
 }
 function projetar(a,b=a,fixaA=false,fixaB=false){
  let mudou=false
  for(const q of volumes){
   if(min(a.x,b.x)>q.x1||max(a.x,b.x)<q.x0||min(a.y,b.y)>q.y1||max(a.y,b.y)<q.y0||
      min(a.z,b.z)>q.z1||max(a.z,b.z)<q.z0)continue
   const {u,l,r}=q
   w.subVectors(a,q.a);v.subVectors(b,a)
   const A=v.lengthSq(),B=v.dot(u),D=v.dot(w),E=u.dot(w)
   let x=sat((B*E-l*D)/max(1e-14,A*l-B*B))
   const y=sat((B*x+E)/l)
   x=sat((B*y-D)/max(A,1e-14))
   dif.copy(w).addScaledVector(v,x).addScaledVector(u,-y)
   const dist=dif.length()
   if(dist>=r)continue
   dif.setLength(r-dist+.001)
   if(!fixaA)a.addScaledVector(dif,fixaB?1/max(.2,1-x):1)
   if(a!==b&&!fixaB)b.addScaledVector(dif,fixaA?1/max(.2,x):1)
   mudou=true
  }
  return mudou
 }
 function ajustar(pts,n,fixar=false){
  for(let k=0;k<=n;k++)projetar(pts[k])
  for(let i=0;i<7;i++){
   let mudou=false
   for(let k=1;k<=n;k++)if(pts[k].distanceToSquared(pts[k-1])>.005)mudou=projetar(pts[k-1],pts[k],fixar&&k===1,fixar&&k===n)||mudou
   if(!mudou)break
  }
 }
 return {atualizar,ajustar}
}
