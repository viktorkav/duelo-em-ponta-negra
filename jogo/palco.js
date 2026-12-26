function autorGolpe(k){
 return golpes[k]?.dono||(['chuva','estoca','gancho','astro','varrida','ascensao','cometa'].includes(k)?'d':'j')
}
function pesoGolpe(f){
 if(f.tipo==='super'||['especial','cometa'].includes(f.acao))return 'super'
 if(f.fatal||f.tipo==='contra'||f.tipo==='quique')return 'forte'
 return golpes[f.acao]?.peso||(['direto','baixo','gancho'].includes(f.acao)?'leve':f.forca>1.1||golpes[f.acao]?.dano>=15?'forte':'medio')
}
const quedasDoAgarrao=new WeakMap()
const trilhasGuia=new WeakMap(),lancamentos=new WeakMap()
function quedaDoAgarrao(game,f){
 if(f.tipo!=='queda')return false
 if(!quedasDoAgarrao.has(f)){
  const melchior=Math.abs(game.d.x-f.x)<Math.abs(game.j.x-f.x)
  quedasDoAgarrao.set(f,melchior&&game.d.atingidoPor==='agarrao')
 }
 return quedasDoAgarrao.get(f)
}
// O motor registra o dano na soltura. A câmera e o desenho recebem a
// pancada só no contato com a areia, inclusive se houver pausa ou quique.
function efeitosDaCena(game){
 // As duas rajadas da devolução já são pintadas junto aos pés.
 // Não gerar outra nuvem no plano 3D, que atravessaria as canelas.
 const fx=game.j.estado==='devolucao'?game.fx.map(f=>
  f.tipo==='areia'&&f.forca>.8?{...f,tipo:'giro'}:f):game.fx
 if(!fx.some(f=>f.acao==='agarrao'||quedaDoAgarrao(game,f)))return fx
 const cena=fx.filter(f=>f.acao!=='agarrao')
 for(const f of fx)if(quedaDoAgarrao(game,f))cena.push({...f,tipo:'impacto',acao:'agarrao',dir:-f.dir})
 return cena
}
function palco(g,im,game,film=null){
 // A câmera guarda a suavização por identidade da partida.
 const originais=game.fx
 game.fx=efeitosDaCena(game)
 try{return desenharPalco(g,im,game,film)}
 finally{game.fx=originais}
}
// Só as fontes desenhadas no tick atual alimentam os dois raios de luz.
// A máscara e a soma ficam a 1/4 da resolução de captura por eixo.
const luzDoPalco=new WeakMap()
function camadasDeLuz(tela){
 if(!luzDoPalco.has(tela)){
  function camada(){
   const c=document.createElement('canvas')
   c.width=480;c.height=270
   return c.getContext('2d')
  }
  const fonte=camada(),soma=camada()
  fonte.scale(480/1280,270/720)
  luzDoPalco.set(tela,{fonte,soma})
 }
 return luzDoPalco.get(tela)
}
function desenharPalco(g,im,game,film){
 const {sin,cos,PI,max,min,abs,floor}=Math, sat=x=>limitar(x,0,1),seed=i=>abs(sin(i*27.43+4.11)*2331.424%1)
 const t=game.tick
 const tx=(x,y,a=0)=>{g.save();g.translate(x,y);if(a)g.rotate(a)}
 const restore=()=>g.restore()
 function line(a,b,x,y,col,w){g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.strokeStyle=col;g.lineWidth=w;g.stroke()}
 function ellipse(x,y,w,h,col){g.beginPath();g.ellipse(x,y,w,h,0,0,PI*2);g.fillStyle=col;g.fill()}
 function poly(c,...p){g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.fill()}
 // A arena consome o sinal no próprio render seguinte. O negativo do
 // contra-golpe tem prioridade no primeiro quadro, como na versão 2D.
 const inverso=game.fx.some(f=>f.tipo==='contra'&&f.n===t&&(f.ordem??4)===4)
 const escuro=!inverso&&game.fx.some(f=>t-f.n<5&&(f.ordem??4)===4&&['impacto','contra','quique'].includes(f.tipo)&&['forte','super'].includes(pesoGolpe(f)))
 const fundo3D=escuro&&globalThis.renderArena&&typeof globalThis.escurecerPalco==='function'
 if(fundo3D)globalThis.escurecerPalco?.(.4,'#160d38')
 const {j:p,d:o}=game,three=globalThis.renderArena?.(game)
 const screen=three?three.project:(x,y)=>[640+(x-game.camera)*game.zoom,360+(y-353+game.alt)*game.zoom]
 let emitindo=false,x0=480,y0=270,x1=0,y1=0
 const quadro=floor(t/2),tinta='#100e26',branco='#fffef3'
 const agua=['#073554','#008ca6','#31fbea',branco],ouro=['#301150','#9240ec','#ffb629','#fffac2']
 const rostos=[p,o].map(at=>osso(at,'Head')||screen(at.x+at.dir*23,316-at.y))
 // Mesmas transformações do desenho final, sem ler pixels da cena.
 // A margem inclui três desvios do maior desfoque. Compor somente
 // a área atingida evita ampliar uma tela transparente inteira.
 function incluir(x,y,r){
  const m=g.getTransform(),a=m.a*x+m.c*y+m.e,b=m.b*x+m.d*y+m.f
  const d=25+r*max(Math.hypot(m.a,m.b),Math.hypot(m.c,m.d))
  x0=min(x0,max(0,floor(a-d)));x1=max(x1,min(480,Math.ceil(a+d)))
  y0=min(y0,max(0,floor(b-d)));y1=max(y1,min(270,Math.ceil(b+d)))
 }
 function foco(x,y,r,cor,largura=r){
  // Não ampliar pontas já menores que um pixel da máscara.
  if(r<1.34||largura<1.34)return
  ellipse(x,y,largura,r,cor)
  incluir(x,y,max(r,largura))
 }
 function prepararLuz(){
  if(!three||!globalThis.document||game.clarao)return
  if(!['chuva','cometa','astro','estoca','ascensao','varrida'].includes(o.estado)&&
     !['devolucao','especial'].includes(p.estado)&&
     !game.fx.some(f=>f.acao&&t-f.n<28))return
  const tela=g,{fonte,soma}=camadasDeLuz(g.canvas)
  fonte.clearRect(0,0,1280,720)
  emitindo=true;g=fonte
  magias();contatos()
  emitindo=false;g=tela
  const w=x1-x0,h=y1-y0
  if(w<=0||h<=0)return
  soma.clearRect(0,0,480,270)
  soma.save()
  soma.globalCompositeOperation='lighter'
  for(const [raio,forca] of [[3,.59],[8,.82]]){
   soma.filter='blur('+raio+'px)'
   soma.globalAlpha=forca
   soma.drawImage(fonte.canvas,x0,y0,w,h,x0,y0,w,h)
  }
  soma.restore()
  // Proteger cabeça e silhueta depois do desfoque, inclusive na pausa.
  soma.save()
  soma.scale(480/1280,270/720)
  soma.globalCompositeOperation='destination-out'
  soma.lineCap='round';soma.lineJoin='round'
  for(const [i,at] of [p,o].entries()){
   const [x,y]=rostos[i]
   if((x+400)*.375<x0||(x-400)*.375>x1)continue
   soma.globalAlpha=1
   soma.beginPath();soma.ellipse(x,y,61,68,0,0,2*PI);soma.fill()
   soma.globalAlpha=.84
   for(const [largura,...nomes] of [[130,'Spine2','Hips'],[58,'LeftHand','LeftForeArm','LeftArm','RightArm','RightForeArm','RightHand'],[74,'LeftFoot','LeftLeg','LeftUpLeg','RightUpLeg','RightLeg','RightFoot']]){
    soma.beginPath()
    for(const nome of nomes){
     const pt=osso(at,nome)
     if(pt)soma.lineTo(...pt)
    }
    soma.lineWidth=largura;soma.stroke()
   }
  }
  soma.restore()
  return soma.canvas
 }
 // Mantém cada traço comprido fora dos rostos. Teste em coordenadas de tela.
 function cruzaRosto(x,y,dir,a,de,ate){
  const ux=cos(a)*dir,uy=sin(a)
  return rostos.some(([cx,cy])=>{
   const dx=cx-x,dy=cy-y,u=dx*ux+dy*uy
   return u>de-29&&u<ate+29&&abs(dx*uy-dy*ux)<45
  })
 }
 const cetro=three?.hand||screen(o.x+o.dir*110,285)
 // Quando o traço aponta para um rosto, sua ponta começa depois da silhueta.
 function inicioRaio(x,y,dir,ang,inicio,margem=104){
  const ux=cos(ang)*dir,uy=sin(ang)
  for(const [cx,cy] of rostos){
   const dx=cx-x,dy=cy-y,d=abs(dx*uy-dy*ux)
   if(d<margem)inicio=max(inicio,dx*ux+dy*uy+Math.sqrt(margem**2-d**2))
  }
  return inicio
 }
 function pincel(c,...pts){
  g.beginPath();g.moveTo(pts[0],pts[1])
  for(let i=2;i<pts.length;i+=4)g.quadraticCurveTo(...pts.slice(i,i+4))
  g.fillStyle=c;g.fill()
 }
 function brilho(x,y,r,c=branco){
  poly(c,x-r,y,x-r*.12,y-r*.14,x,y-1.4*r,x+r*.12,y-r*.14,x+r,y,x+r*.14,y+r*.14,x,y+1.4*r,x-r*.14,y+r*.14)
 }
 // Dois lados de cada ponta recebem luz diferente, inclusive durante a rotação.
 function estrela(x,y,r,a=0,volta=false){
  if(r<1)return
  if(emitindo)return foco(x,y,.5*r+min(2,r*.15),volta?'#24faff':'#ffac34')
  const [base,meio,luz]=volta?agua:ouro
  tx(x,y,a);g.scale(r/40,r/40)
  poly(base,0,-48,9,-15,29,-26,16,-7,46,0,14,10,25,29,8,16,0,48,-9,15,-29,26,-16,7,-46,0,-14,-10,-25,-29,-8,-16)
  for(let k=0;k<4;k++){
   g.rotate(PI/2)
   poly(meio,0,0,-19,-20,-7,-12,0,-40,8,-8)
   poly(luz,0,0,0,-40,7,-12,18,-19,10,-4)
  }
  poly(branco,0,-30,5,-6,30,0,6,5,0,30,-5,6,-30,0,-6,-5)
  restore()
 }
 // Gotas de espuma, filete azul e lascas com quina, em vez de uma nuvem difusa.
 function crista(w,h,pal){
  tx(0,0);g.scale(w/100,h/30)
  pincel(pal[0],0,0,39,-19,79,-13,71,-9,67,-6,95,-8,102,-28,102,-4,81,4,61,11,38,4,47,3,49,1,24,-4,0,0)
  pincel(pal[2],1,0,37,-16,72,-12,63,-8,61,-3,89,-5,99,-19,85,8,53,3,68,1,71,-1,48,2,36,-3,22,-4,1,0)
  pincel(branco,0,0,33,-17,77,-13,67,-11,61,-6,62,-9,65,-11,36,-12,0,0)
  ellipse(87,-13,5,3,branco);ellipse(96,-23,2,2,branco)
  restore()
 }
 function areiaDoGiro(x,y,dt,forca){
  if(dt>=26)return
  const u=dt/26,abre=1-(1-u)**2,altura=sin(PI*u)
  const pes=[]
  for(const nome of ['LeftFoot','LeftToeBase','RightFoot','RightToeBase']){
   const ponto=osso(p,nome)
   if(!ponto)continue
   const m=globalThis.renderArena?.atores?.j?.all[nome]?.matrixWorld.elements
   const piso=m?screen(900+170*m[12],609,m[14])[1]:y
   pes.push([ponto[0],piso])
  }
  // Soltar a areia para fora da silhueta, mesmo quando os pés trocam
  // de lado na projeção. O piso acompanha a câmera durante a volta.
  for(const lado of [-1,1]){
   const [borda,piso]=pes.reduce((a,b)=>lado*(b[0]-a[0])>0?b:a,[x,y])
   const limite=(borda-x)*lado+21
   const base=max(limite+abre*10,23+abre*76*forca)
   tx(x+lado*base,piso+3)
   g.scale(lado*forca,forca);g.globalAlpha=.94*(1-curva((u-.48)/.52))
   for(let i=0;i<3;i++){
    const k=seed(13*i+lado),s=(1-.19*i)*(.76+.36*k)
    tx(i*(13+abre*34)+abre*16*k,-altura*(4+i*5+k*7))
    g.scale(s*(.65+.55*abre),s*(.34+altura*.97))
    pincel('#af6144',0,0,15,-2,24,-9,28,-18,39,-14,49,-27,59,-16,75,-15,72,-5,66,0,56,-3,42,5,0,0)
    pincel('#eba86c',3,-1,18,-2,25,-10,29,-18,39,-14,52,-28,60,-16,72,-15,72,-7,64,-12,57,-6,45,-9,38,-4,24,-1,3,-1)
    pincel('#ffe29c',23,-8,30,-20,39,-14,50,-28,60,-16,67,-16,70,-10,62,-15,57,-12,49,-19,40,-11,33,-15,23,-8)
    restore()
   }
   for(let i=0;i<13;i++){
    const a=9+abre*(25+seed(i+lado)*132),b=-altura*(9+seed(i+32)*48)
    const w=(1-u)*(.6+2.1*seed(i+7))
    ellipse(a,b,w*1.6,w,i%3?'#ffeaa9':'#c7784a')
   }
   restore()
  }
 }
 function areia(x,y,dt,escala,dir){
  if(escala<=.55){
   // Passos e avanço curto: a areia escorre rente à sola.
   if(dt>=16)return
   const u=dt/16,f=1-(1-u)**2
   tx(x,y+2);g.scale(dir*escala,escala);g.globalAlpha=.83*(1-u*u)
   for(const lado of [-1,1]){
    tx(lado*(7+f*46),0);g.scale(lado*(.6+f),.36+.58*sin(PI*u))
    pincel('#b76a46',-31,1,-9,-3,6,-10,20,-19,35,-12,43,-16,59,-6,72,1,87,1,30,6,-31,1)
    pincel('#e9ac77',-17,0,5,-3,17,-12,22,-15,37,-9,50,-14,70,0,35,-6,-17,0)
    for(let i=0;i<7;i++){
     const n=i+13*lado,a=7+f*(38+seed(n)*63),b=-4*u*(1-u)*(8+seed(n+8)*16)
     poly(i%2?'#b96b49':'#f1bc86',a-4,b,a,b-2,a+3,b+1)
    }
    restore()
   }
   restore();return
  }
  if(dt>=30)return
  let u=floor(dt/3)/10,f=1-(1-u)**3
  tx(x,y);g.scale(dir*escala,escala)
  for(let i=0;i<6;i++){
   const a=i%2?1:-1
   tx(a*(7+f*(40+seed(i)*120)),-f*(9+seed(i+4)*39))
   const k=(.38+.9*seed(i+22))*(1-u**2)
   g.scale(a*k,k*(.35+f))
   pincel('#a85b43',-71,6,-38,0,-21,-16,-16,-37,4,-31,23,-53,41,-36,55,-36,53,-14,51,-1,37,2,42,-5,38,-7,32,12,-71,6)
   pincel('#edab6c',-66,4,-21,-5,-20,-18,-17,-37,4,-31,20,-54,41,-37,60,-34,49,-14,36,-6,30,-20,32,-7,12,-5,16,-10,15,-13,3,0,-66,4)
   pincel('#ffe3a0',-30,-11,-22,-37,5,-31,19,-55,41,-37,53,-36,53,-22,46,-33,36,-29,23,-42,8,-25,-16,-29,-30,-11)
   restore()
  }
  for(let i=0;i<28;i++){
   let a=(i%2?1:-1)*(28+seed(i)*183)*f,b=-4*u*(.95-u)*(18+81*seed(i+62)),w=(1-u)*(2+6*seed(i+8))
   poly(i%3?'#fff1ba':'#9b5134',a-w,b,a+w*.7,b-w,a+w,b+w)
  }
  restore()
 }
 // A pancada desloca a areia junto ao piso, para além das duas extremidades do corpo.
 function queda(f,x,y,dt){
  if(dt>=13)return
  const corpo=abs(f.x-o.x)<abs(f.x-p.x)?o:p
  const quadril=osso(corpo,'Hips')||[x,y],cabeca=osso(corpo,'Head')
  const u=dt/13,s=1-(1-u)**2,k=1-curva((dt-4)/9)
  const peso=corpo.atingidoPor==='agarrao'?1.26:1
  const forma=(f.n+Math.round(f.x))%4
  const curvas=[
   [0,0,36,-2,49,-13,55,-24,69,-19,75,-29,88,-17,105,-16,96,-4,74,2,0,0],
   [0,0,36,-12,54,-9,62,-18,76,-10,86,-14,103,-6,78,2,0,0],
   [0,0,25,-4,38,-13,49,-24,61,-14,69,-18,81,-7,93,-9,100,-3,67,3,0,0],
   [0,0,43,-5,62,-19,76,-28,87,-18,80,-20,75,-14,94,-12,110,-3,67,1,0,0]
  ]
  g.save()
  if(cabeca)abrirEspaco(...cabeca,48)
  const bordas=[quadril[0],quadril[0]],livre=[Infinity,Infinity]
  if(three&&corpo===o){
   const incluirPonta=x=>{bordas[0]=min(bordas[0],x);bordas[1]=max(bordas[1],x)}
   for(const lado of ['Left','Right'])for(const nome of ['Hand','ForeArm','ToeBase','Foot']){
    const pt=osso(o,lado+nome)
    if(pt)incluirPonta(pt[0])
   }
   for(const lado of ['Left','Right'])for(const nome of ['ToeBase','Foot']){
    const pe=osso(p,lado+nome)
    if(pe&&pe[1]>y-76){
     const i=+(pe[0]>quadril[0])
     livre[i]=min(livre[i],abs(pe[0]-quadril[0])-26)
    }
   }
   const capa=globalThis.renderArena.atores?.d?.actor.parent.getObjectByName('Capa')
   const v=capa?.geometry.attributes.position.array
   if(v)for(let i=0;i<v.length;i+=24)if(v[i+1]<.45)incluirPonta(screen(900+170*v[i],609-170*v[i+1],v[i+2])[0])
  }
  tx(quadril[0],y+3)
  for(const lado of [-1,1]){
   const id=(forma+(lado>0?1:0))%4
   const afastar=lado*(bordas[+(lado>0)]-quadril[0])
   const distancia=afastar?afastar+17+s*22:15+s*(91+id*8)*peso
   const espaco=livre[+(lado>0)]-distancia
   if(espaco<12)continue
   tx(lado*distancia,-4*s)
   g.scale(lado*min(espaco/112,(.48+.56*s)*peso*k),(.22+.76*curva(dt/4))*k*peso)
   pincel('#9c503c',...curvas[id])
   g.translate(1,-2);g.scale(.96,.91)
   pincel('#eda965',...curvas[id])
   g.translate(6,-1);g.scale(.91,.98)
   pincel('#ffe1a5',...curvas[id])
   pincel('#e99857',3,0,32,-1,52,-7,68,-11,80,-4,57,0,3,0)
   restore()
   for(let i=0;i<14;i++){
    const n=i+id*29
    const a=lado*(afastar?afastar+16+s*(9+seed(n)*96):9+s*(55+seed(n)*196)*peso),b=-4*u*(1-u)*(5+seed(n+61)*36)
    const w=(2+seed(n+97)*5)*k
    if(abs(a)+w>=livre[+(lado>0)])continue
    poly(i%3?'#ffedb0':'#ab583b',a-w,b,a+w,b-w*.47,a+w*.55,b+w*.36)
   }
  }
  restore();restore()
 }
 function escudo(x,y,dt,dir){
  if(dt>=16)return
  const v=floor(dt/2)/8,s=1-(1-v)**3
  tx(x,y,.19*dir);g.scale(dir*(.48+s),.6+s*.57)
  for(let i=0;i<3;i++){
   const h=92+i*14+21*s,w=30+14*i
   pincel([agua[0],agua[2],branco][i],15,-h,-w*2,0,12,h,-w*(2+(1-v)*.68),-9,15,-h)
  }
  for(let i=0;i<14;i++){
   const a=(i-7)*.21,dx=-cos(a)*(42+seed(i)*155*s),dy=sin(a)*155*s
   brilho(dx,dy,(1-v)*(3+seed(i+3)*11),i%3?branco:agua[2])
  }
  restore()
 }
 function cortes(x,y,dir,dt,pal,supergolpe){
  const k=floor(dt/2),abertura=k*24
  for(let i=0;i<6;i++){
   const ang=[-.28,.41,1.28,2.84,3.6,4.91][i]+.035*k
   const a=inicioRaio(x,y,dir,ang,(dt?80:42)+abertura*1.8),b=a+148+abertura*.2,c=b+156+seed(i+21)*95,w=(supergolpe?34:19)*max(0,1-dt/15)*(.54+.79*seed(i+5))
   // Encurta cada raio ao longo do eixo, preservando a ponta antes das barras.
   const dx=dir*cos(ang),dy=sin(ang)
   const fim=min(1030,(dx>0?1267-x:13-x)/dx,(dy>0?626-y:118-y)/dy)
   if(fim<a+52)continue
   tx(x,y);g.scale(dir,1);g.rotate(ang)
   const kx=(fim-a)/(1030-a)
   g.translate(a*(1-kx),0);g.scale(kx,min(1,kx*4))
   if(emitindo){
    foco(931,-4,w*.47,pal[2],50)
    restore();continue
   }
   poly(tinta,a,0,b,-w,b-42,-2*w,c,-w,c-35,-2*w,1030,-4,c+4,-w*.6,c+46,6,b-12,-w,b+25,w*.2)
   poly(pal[2],a,0,b,-w*.7,b-26,-1.68*w,c,-.9*w,c-23,-1.7*w,974,-4,c+7,-1.35*w,c+20,-.35*w,b+11,-1.28*w,b+13,-.36*w)
   poly(branco,a,0,b+6,-w*.54,b-18,-1.5*w,c,-.75*w,b-3,-1.13*w,b+10,-.32*w)
   restore()
  }
 }
 function abrirEspaco(x,y,r){
  g.beginPath();g.rect(-400,-400,2080,1520)
  g.moveTo(x+r,y);g.ellipse(x,y,r,r*1.09,0,0,2*PI)
  g.clip('evenodd')
 }
 // Cada puxão joga a espuma para fora do tronco. O quarto solta a rede.
 function puxao(x,y,dir,dt,ordem){
  if(dt>=11)return
  const u=dt/11,v=1-(1-u)**2
  const ombros=['LeftArm','RightArm'].map(k=>osso(o,k)).filter(Boolean)
  const distancia=max(0,...ombros.map(([cx])=>(cx-x)*dir))
  g.save()
  for(const [cx,cy] of rostos)abrirEspaco(cx,cy,65)
  g.translate(x,y);g.scale(dir,1)
  g.translate(distancia+v*28,0)
  g.rotate([0,-.18,.56,-.66][ordem])
  const s=(1-u)*(.61+.14*ordem)
  if(!dt&&!emitindo)brilho(0,0,15+ordem*3)
  for(let i=0;i<ordem+2;i++){
   const a=(i-(ordem+1)/2)*(ordem===3?.28:.37)
   const raio=(9+v*(25+seed(i)*61))
   tx(cos(a)*raio,sin(a)*raio,a)
   const w=(i===1?107:49+seed(i)*38)*s
   if(emitindo){
    foco(w*.82,ordem===3?-7*s:0,7*s,agua[2],w*.25)
   }else if(ordem===1){
    poly(agua[0],0,0,w*.64,-8*s,w,0,w*.42,6*s)
    poly(agua[2],0,0,w*.6,-5*s,w*.89,0,w*.4,4*s)
    poly(branco,0,0,w*.7,-2*s,w*.36,2*s)
   }else if(ordem===2)crista(w,-22*s,agua)
   else{
    pincel(agua[0],0,0,w*.42,-26*s,w,0,w*.61,-12*s,0,0)
    pincel(agua[2],0,0,w*.44,-23*s,w,0,w*.63,-15*s,0,0)
    brilho(w,-5,6*s)
   }
   restore()
  }
  if(emitindo){restore();return}
  for(let i=0;i<11;i++){
   const a=(seed(i+3)-.5)*2.1,d=26+v*(68+81*seed(i))
   tx(d*cos(a),d*sin(a),a)
   poly(i%3?branco:agua[2],0,0,24*s,-2*s,32*s,0,18*s,2*s);restore()
  }
  restore()
 }
 // A pancada abre rente à areia, em leque, sob o quadril de Melchior.
 function batidaNaAreia(x,y,dt){
  if(dt>=12)return
  const u=Math.ceil(dt/2)/6,abre=1-(1-u)**2
  g.save()
  for(const c of rostos)abrirEspaco(...c,59)
  tx(osso(o,'Hips')?.[0]??x,y-3)
  for(const lado of [-1,1]){
   tx(0,0);g.scale(lado,1)
   for(let i=0;i<6;i++){
    const a=.04+i*.23+seed(i+lado)*.12
    const r=abre*(108+seed(37+i+lado)*90)
    const w=(1-u)*(i%2?6:11),h=(1-u)*(i===0?206:64+seed(i+45)*72)
    tx(r*cos(a),-r*sin(a)*.73,-a)
    poly(agua[0],0,0,h*.33,-w,h,-w*.4,h*.53,w*.2)
    poly(agua[2],0,0,h*.35,-w*.73,h*.92,-w*.4,h*.42,w*.08)
    poly(branco,0,0,h*.53,-w*.5,h*.36,0)
    restore()
   }
   restore()
  }
  if(dt<4){
   g.scale(1+abre,1-u)
   poly(agua[2],-81,1,-11,-6,0,-43,11,-6,81,1,12,5,0,10,-12,5)
   poly(branco,-59,0,-7,-4,0,-27,7,-4,59,0,0,6)
  }
  restore();restore()
 }
 // O eixo do Astro desce a partir da gema. As facetas se afilam
 // para longe do contato e terminam antes da última faísca.
 function astro(x,y,dir,dt){
  if(dt>=10)return
  const u=sat(dt/7),abre=1-(1-u)**3
  if(dt<7){
   const comprimento=limitar((622-y)/.94,0,300)*(.58+.42*abre)
   tx(x,y);g.scale(dir,1);g.rotate(1.14)
   g.scale(comprimento/310,.88*(1-.91*u*u))
   poly(ouro[0],0,-27,79,-42,55,-24,196,-31,152,-15,310,-10,139,6,178,20,65,14,97,34,0,25)
   poly(ouro[1],0,-23,68,-37,45,-19,175,-26,121,-10,292,-10,125,4,162,16,53,11,85,30,0,21)
   poly(ouro[2],0,-19,54,-30,38,-15,143,-21,105,-7,256,-9,93,3,145,13,37,7,68,24,0,18)
   poly(branco,0,-14,72,-17,44,-8,191,-8,57,0,83,7,0,10)
   for(let i=0;i<9;i++){
    const lado=i%2?1:-1,r=30+seed(i+5)*71+abre*(76+seed(i)*90)
    tx(r,lado*(22+seed(i+12)*36)*(.5+.5*abre),lado*(.09+.28*seed(i+21)))
    poly(i%3?ouro[2]:branco,0,-3,27+seed(i+14)*31,0,0,3,-8,0);restore()
   }
   restore()
  }
  const r=(40-1.4*dt)*(1-curva((dt-6)/4))
  tx(x,y,.14+dt*.1)
  brilho(0,0,r*1.12,ouro[0]);brilho(0,0,r,ouro[2]);brilho(0,0,r*.78)
  g.rotate(.77);brilho(0,0,r*.62,ouro[2]);brilho(0,0,r*.49,branco);restore()
 }
 function rasteira(x,y,dir,dt){
  if(dt>=11)return
  const pe=osso(p,'RightFoot')||[x-dir*40,y]
  // A articulação do tornozelo fica acima do calcanhar. Prolongar o
  // vetor dos dedos até a sola, sem afastar a origem durante a pausa.
  const a=pe[0]+.16*(pe[0]-x),b=pe[1]+13
  const u=dt/11,abre=1-(1-u)**3
  const l=min(442,max(0,(dir>0?1275-a:a)/.997))
  tx(a,b);g.scale(dir,1);g.rotate(-.08)
  g.scale(l/420*(.64+.36*abre),1-u**1.65)
  pincel(agua[0],0,0,135,21,241,-17,235,-4,190,10,300,-9,330,-58,319,-29,295,-16,383,-46,427,-105,405,-47,362,-22,399,-33,411,-46,298,90,0,0)
  pincel(agua[1],0,0,114,25,225,-12,220,-6,183,16,280,7,324,-46,314,-24,272,-8,365,-35,415,-88,398,-44,342,-12,389,-25,399,-36,281,78,0,0)
  pincel(agua[2],0,0,121,26,212,-6,190,10,144,16,241,24,313,-32,290,-9,245,2,368,-27,405,-74,381,-29,310,1,347,-5,384,-24,264,67,0,0)
  pincel(branco,0,0,157,34,259,0,226,17,197,22,316,5,384,-48,316,28,175,27,230,19,231,16,122,31,0,0)
  for(let i=0;i<9;i++){
   const r=55+seed(i+14)*298,h=(i%2?1:-1)*(32+seed(i+9)*47)
   tx(r,h-r*r*.00027,-.12)
   poly(i%3?agua[2]:branco,-25,0,7,-3,32,0,2,2)
   restore()
  }
  restore()
  if(dt<6){
   const r=dt?26-4*dt:50
   brilho(x,y,r,agua[2]);brilho(x,y,r*.66)
  }
 }
 function contato(f,x,y,dt){
  if(emitindo&&(!f.acao||f.acao==='agarrao'||f.tipo==='guarda'&&f.acao!=='cometa'))return
  if(f.acao==='agarrao')return batidaNaAreia(x,y,dt)
  let dir=f.dir||1
  if(f.acao==='cometa')return guia((f.ordem??4)-1,f.tipo==='guarda',1,dt)
  if(f.tipo==='guarda')return escudo(x,y,dt,dir)
  if(f.tipo==='queda')return queda(f,x,y,dt)
  if(f.tipo==='giro')return areiaDoGiro(x,y,dt,f.forca)
  if(f.tipo==='areia'){
   if(!game.fx.some(e=>e.tipo==='queda'&&e.n===f.n&&abs(e.x-f.x)<2))areia(x,y,dt,f.forca||1,dir)
   return
  }
  const ordem=f.ordem??4
  if(f.acao==='especial'&&ordem<4)return puxao(x,y,dir,dt,ordem)
  const peso=pesoGolpe(f),nivel=['leve','medio','forte','super'].indexOf(peso)
  const forte=nivel>=2,especial=nivel===3,contra=f.tipo==='contra'
  const dur=[10,16,22,28][nivel]
  if(dt>=dur||emitindo&&dt>=dur*.68)return
  const mel=autorGolpe(f.acao)==='d',pal=mel?ouro:agua
  const k=Math.ceil(dt/2),v=k*2/dur,exp=1-(1-v)**3,esp=1-v
  // A máscara mantém as duas silhuetas legíveis inclusive quando os raios
  // passam pelas cabeças na mudança de lente. O centro dura um quadro.
  const miolo=dt?(especial?78:forte?56:33):0
  g.save()
  if(dt||contra)for(const [cx,cy] of rostos){
   // Manter o núcleo da gema visível quando a coroa encosta na testa.
   const r=f.acao==='astro'?min(48,Math.hypot(x-cx,y-cy)-18):dt?65:47
   if(r>0)abrirEspaco(cx,cy,r)
  }
  if(!emitindo&&contra&&dt<4){
   brilho(x,y,34-dt*6,pal[2])
   brilho(x,y,25-dt*5,branco)
  }
  const dirigido=f.acao==='astro'||f.acao==='rasteira'
  if(dt&&!dirigido)abrirEspaco(x,y,miolo)
  if((contra||especial||f.fatal)&&dt<12)cortes(x,y,dir,dt,pal,especial)
  if(dirigido){
   if(emitindo){restore();return}
   if(f.acao==='astro')astro(x,y,dir,dt)
   else rasteira(x,y,dir,dt)
   restore();return
  }
  tx(x,y);g.scale(dir,1)
  const inclinacao=({especial:-.55,salto:-.24,devolucao:.09,ganchoAlto:-1.03,gancho:-.59,ascensao:-1.2,aereo:.5,varrida:.17,cometa:.54})[f.acao]??-.14
  g.rotate(inclinacao)
  const escala=[.52,.73,.91,1.12][nivel]
  g.scale(escala,escala)
  if(!emitindo&&forte&&dt<10){
   const inicio=inicioRaio(x,y,dir,inclinacao-.07,(66+exp*156)*escala)
   tx(inicio/escala,0,-.07)
   poly('#090719',0,4,177,-22,133,-13,617,-34,330,-10,501,-11,91,8)
   poly(pal[2],0,0,128,-9,327,-14,155,-1)
   poly(tinta,34,16,484,0,241,14)
   restore()
  }
  // O miolo se abre já no segundo desenho. As lascas continuam além da pausa do golpe.
  if(!emitindo&&dt===0&&!contra){
   poly(pal[0],-87,21,-36,-10,-66,-48,-14,-30,6,-77,18,-28,78,-63,35,-14,132,-11,50,16,78,53,16,32,12,74,-9,36,-60,53,-34,18)
   poly(pal[2],-84,19,-26,-9,-51,-37,-10,-23,6,-65,17,-18,67,-52,26,-6,124,-10,38,14,65,44,13,24,10,61,-6,26,-52,47,-21,14)
   poly(branco,-74,11,-20,-5,-25,-19,-5,-12,5,-41,15,-7,46,-33,24,0,85,-4,21,8,44,29,5,14,-2,37,-7,10)
  }
  for(let i=0;i<5+nivel*2;i++){
   const a=(i%2?1:-1)*(.18+seed(i+6)*1.21)+(i>5?PI:0)
   // Uma lasca no eixo do cabo prolonga a haste como uma lâmina.
   if(f.acao==='varrida'&&abs(sin(a+inclinacao))<.36)continue
   const r=max(miolo*1.09/escala,20+exp*(90+seed(i)*135)),w=(i%3?79:173)*esp
   if(cruzaRosto(x,y,dir,a+inclinacao,r*escala,(r+w)*escala))continue
   tx(r*cos(a),r*sin(a),a-.06*k)
   if(emitindo){
    foco(w*.86,0,8*esp,pal[2],.14*w)
   }else if(mel){
    poly(pal[0],0,0,w*.59,-13*esp,w,2,w*.51,9*esp)
    poly(pal[2],0,0,w*.6,-10*esp,w*.94,1,w*.49,5*esp)
    poly(branco,0,0,w*.59,-8*esp,w*.71,-5*esp)
   }else crista(w,esp*(i%2?22:39),pal)
   restore()
  }
  for(let i=0;i<16+9*nivel;i++){
   let a=i*2.399+seed(i)*.4,r=(48+exp*(94+seed(i+23)*293))
   tx(cos(a)*r+exp*73,sin(a)*r+v*v*69,a)
   let w=min(r*.45,(12+seed(i+16)*69)*esp),h=(1.4+seed(i+9)*3)*esp
   if(emitindo)foco(0,0,1.8*h,pal[2],min(10,w*.45))
   else if(i%5===0&&mel)brilho(0,0,h*2.4,pal[2])
   else poly(i%3?branco:pal[2],-w,0,0,-h,2*h,0,-h,h*.5)
   restore()
  }
  restore();restore()
 }
 function velocidade(x,y,pal,intensidade){
  if(emitindo||intensidade<=0)return
  tx(x,y)
  for(let i=0;i<56;i++){
   const a=i*2.39996,r=355+seed(i)*165+(quadro*21+i*37)%173
   tx(0,0,a);g.scale(1,.82)
   const h=(i%4?3:11)*intensidade
   poly(i%4?pal[3]+'ab':pal[0]+'bb',r,0,r+590,-h,r+336,h)
   restore()
  }
  restore()
 }
 function osso(personagem,nome){
  const pos=three?.osso?.(personagem.id,nome)
  return Array.isArray(pos)?pos:pos&&[pos.x,pos.y]
 }
 // Nomes de acessórios no motor identificam pontos projetados pela arena.
 function pontaDoGolpe(at,nome){
  if(nome==='Cetro')return cetro
  if(nome==='Malha')return three?.net
  if(nome==='Estrela')return null
  return osso(at,nome)
 }
 // A borda muda de forma em perspectiva. Usa os centros das próprias
 // chumbadas em coordenadas de mundo, sem supor uma elipse nem ligar à mão.
 function bocaDaRede(){
  const cena=globalThis.renderArena?.atores?.j?.actor?.parent
  const pesos=cena?.getObjectByName('Chumbadas')
  if(!pesos?.instanceMatrix||pesos.count<8)return
  const pontos=[],m=pesos.instanceMatrix.array,n=pesos.count
  let cx=0,cy=0
  for(let i=0;i<n;i++){
   const k=i*16+12
   const [x,y]=screen(900+170*m[k],609-170*m[k+1],m[k+2])
   pontos.push([x,y,m[k+2]]);cx+=x/n;cy+=y/n
  }
  return {pontos,cx,cy,n,cena}
 }
 function arcosDaRede(at){
  if(!three||at.toque||game.pausa||at.t<14||at.t>17)return
  const boca=bocaDaRede()
  if(!boca)return
  const {pontos,cx,cy,n}=boca
  g.save()
  for(const face of rostos)abrirEspaco(...face,68)
  const fase=at.t-14
  g.globalAlpha=[.7,1,.94,.53][fase]
  for(const [inicio,passos,folga] of [[-6,7,13],[4,6,11],[12,5,18]]){
   const faixa=[]
   for(let i=0;i<=passos;i++){
    const [x,y]=pontos[(n+inicio+fase+i)%n],r=max(1,Math.hypot(x-cx,y-cy))
    const u=i/passos,w=sin(PI*u),dx=(x-cx)/r,dy=(y-cy)/r
    const d=folga*(1+.42*(1-u))
    faixa.push([x+dx*d,y+dy*d,dx*w,dy*w])
   }
   for(const [cor,l] of [[agua[0],3.2],[agua[2],2.4],[branco,.88]]){
    g.beginPath()
    g.moveTo(faixa[0][0],faixa[0][1])
    for(const sinal of [1,-1]){
     for(let i=1;i<passos;i++){
      const j=sinal>0?i:passos-i
      const [x,y,dx,dy]=faixa[j],[a,b,da,db]=faixa[j+sinal]
      const h=l*sinal
      g.quadraticCurveTo(x+h*dx,y+h*dy,(x+a+h*(dx+da))/2,(y+b+h*(dy+db))/2)
     }
     const fim=faixa[sinal>0?passos:0]
     g.lineTo(fim[0],fim[1])
    }
    g.fillStyle=cor;g.fill()
   }
  }
  restore()
 }
 function rastro(at){
  const k=at.estado,mel=at.id==='d',pal=mel?ouro:agua
  if(k==='tarrafa')return arcosDaRede(at)
  if(at.toque&&(k==='astro'||k==='rasteira'))return
  if(k==='dash'){
   const [x,y]=osso(at,'Hips')||screen(at.x,444)
   g.save()
   for(const face of rostos)abrirEspaco(...face,53)
   tx(x,y);g.scale(Math.sign(at.v)||at.dir,1)
   for(let i=0;i<13;i++){
    const a=(seed(i)-.5)*244,b=-50-seed(i+quadro)*126
    poly(i%3?branco:pal[2],b,a,b-100-145*seed(i),a+5,b-29,a-3)
   }
   restore();restore();return
  }
  const inicio=golpes[k]?.inicio
  if(!inicio||['especial','cometa','chuva','devolucao','agarrao'].includes(k))return
  const v=curva((at.t-inicio+6)/5)*(1-curva((at.t-inicio-1)/7))
  if(v<.01)return
  const contato=game.fx.findLast(f=>f.acao===k&&f.osso&&t-f.n<12&&(f.quem||autorGolpe(k))===at.id)
  if(at.toque&&(!contato||t-contato.n>=2))return
  const membro=k==='ascensao'?'Cetro':contato?.osso||golpes[k].osso
  const pe=/Toe|Foot|Leg/.test(membro),cajado=membro==='Cetro'
  const lado=membro.startsWith('Left')?'Left':'Right'
  const caminho=!mel&&lado==='Right'?three?.rastro||[]:[]
  const ponta=pontaDoGolpe(at,membro)||caminho.at(-1)
  if(!ponta)return
  const [x,y]=ponta
  const antigo=caminho.find(([u,b])=>Math.hypot(x-u,y-b)>35)
  const origem=antigo||osso(at,lado+(cajado||membro==='Malha'?'Hand':pe?'UpLeg':'Arm'))
  if(!origem)return
  const [u,b]=origem,dist=Math.hypot(x-u,y-b)
  if(dist<12)return
  const ang=Math.atan2(y-b,x-u),l=min(dist,247)
  if(cruzaRosto(x,y,1,ang+PI,0,l))return
  g.save()
  for(const face of rostos)abrirEspaco(...face,52)
  tx(x,y,ang);g.scale(l/200,v*(pe||cajado?1.04:.61)*at.dir)
  const curvaY=y<b?1:-1
  g.scale(1,curvaY)
  pincel(pal[0]+'c9',0,0,-82,-46,-219,16,-174,3,-140,3,-178,12,-201,29,-122,-2,-94,14,-107,15,-137,26,-70,9,-38,15,-17,6,-9,-17)
  pincel(pal[2],-12,-12,-62,-43,-195,10,-122,-9,-108,2,-157,4,-184,18,-114,0,-37,11,-18,2,-12,-12)
  pincel(branco,-14,-11,-84,-35,-176,4,-87,-24,-23,-3,-14,-9,-14,-11)
  pincel(branco,-25,8,-72,-4,-126,11,-95,6,-34,15)
  pincel(pal[2],-46,-33,-138,-36,-231,21,-141,-32,-46,-30)
  restore();restore()
 }
 function projetil(x,y,dx,dy,r,volta,ang){
  if(emitindo)return estrela(x,y,r,ang,volta)
  const pal=volta?agua:ouro
  tx(x,y,Math.atan2(dy,dx))
  const h=r*.6,l=Math.hypot(dx,dy)
  poly(pal[0],0,-h,-l*.8,-h*.25,-l*.48,0,-l,6,0,h)
  poly(pal[1],0,-h*.8,-l*1.03,2,-l*.5,3,0,h*.8)
  poly(pal[2],0,-h*.48,-l*.92,1,0,h*.5)
  poly(branco,0,-4,-l*.61,1,0,5)
  brilho(-l*.59,h,6);brilho(-l*.78,-h,4,pal[2])
  restore();estrela(x,y,r,ang,volta)
 }
 // O projétil se solta da gema na saída. A boca continua se movendo,
 // inclusive quando a tarrafa se vira para o alto antes da captura.
 function entrada(boca,delta,dist){
  let inicio=lancamentos.get(game)
  if(!inicio||inicio.tick!==t-delta){
   inicio={tick:t-delta,origem:cetro}
   lancamentos.set(game,inicio)
  }
  const [x,y]=inicio.origem
  // Mesmo alcance da chuva e margem da captura em motor.js.
  const duracao=max(3,3+floor((dist-122-380)/53))
  const u=sat(delta/duracao),s=curva(u)
  const a=x+(boca.cx-x)*s,b=y+(boca.cy-y)*s-104*u*(1-u)
  const r=49-23*s,ang=t*.148
  for(let i=0;i<6;i++){
   const h=i*PI/3+ang
   estrela(a+(80-48*s)*cos(h),b+(47-19*s)*sin(h),11+3*s,h)
  }
  const k=min(.54,135/max(1,Math.hypot(a-x,b-y)))
  if(delta&&u<1)projetil(a,b,(a-x)*k,(b-y)*k,r,false,ang)
  else estrela(a,b,r,ang)
  if(!emitindo&&u===1)cobrirComMalha(boca,a,b)
 }
 // Repor os próprios fios da arena sobre as estrelas. Cada seção do
 // tubo de um fio tem o mesmo número de vértices. A metade da frente
 // é a que está mais perto da câmera que o centro daquele anel.
 function cobrirComMalha({cena,n,pontos},x,y){
  const malha=cena.getObjectByName('Malha')
  if(!malha?.visible)return
  const geo=malha.geometry,v=geo.attributes.position.array
  const lados=geo.index.array[2],aneis=v.length/(3*lados*n)
  const frente=new Float32Array(aneis)
  for(let k=0;k<v.length;k+=3)frente[floor(k/(3*lados))%aneis]+=v[k+2]/(n*lados)
  g.save()
  g.beginPath();g.rect(x-93,y-93,186,186);g.clip()
  g.beginPath()
  function fita(ax,ay,px,py,raio){
   const dx=px-ax,dy=py-ay,w=raio/max(.1,Math.hypot(dx,dy)),mx=-dy*w,my=dx*w
   g.moveTo(ax+mx,ay+my);g.lineTo(px+mx,py+my)
   g.lineTo(px-mx,py-my);g.lineTo(ax-mx,ay-my);g.closePath()
  }
  for(let i=0;i<n;i++){
   const [a,b,z]=pontos[i],[c,d]=pontos[(i+1)%n]
   if(z>frente[aneis-1]){
    fita(a,b,c,d,3.4)
    g.moveTo(a+6,b);g.ellipse(a,b,6,7,0,0,-2*PI,true)
   }
   let anterior
   for(let j=0;j<aneis;j++){
    let a=0,b=0,c=0
    for(let l=0;l<lados;l++){
     const k=3*((i*aneis+j)*lados+l)
     a+=v[k];b+=v[k+1];c+=v[k+2]
    }
    const z=c/lados
    const [px,py]=screen(900+170*a/lados,609-170*b/lados,z)
    if(anterior&&z+anterior[2]>frente[j]+frente[j-1]){
     fita(anterior[0],anterior[1],px,py,1.32)
    }
    anterior=[px,py,z]
   }
  }
  g.clip()
  if(three.image.isConnected)g.clearRect(0,0,1280,720)
  else g.drawImage(three.image,0,0,1280,720)
  restore()
 }
 function estrelas(volta){
  const de=volta?p:o,alvo=volta?o:p,n=de.t,dir=de.dir
  const golpe=golpes[de.estado],delta=n-golpe.inicio+3
  if(de.toque||delta>28)return
  const [x,y]=volta?three?.net||screen(p.x+dir*157,279):cetro
  const dist=abs(de.x-alvo.x)
  g.save()
  for(const rosto of rostos)abrirEspaco(...rosto,52)
  const chegando=!volta&&delta>=0&&p.estado==='tarrafa'&&p.t>=8&&p.t<=28&&(p.x-o.x)*dir>0
  const boca=three&&(chegando||volta&&delta<0)&&bocaDaRede()
  if(chegando&&boca){
   entrada(boca,delta,dist)
   return restore()
  }
  // A pausa congela a pose. A cor e a órbita seguem o relógio do efeito.
  const captura=volta&&game.fx.findLast(f=>f.tipo==='guarda'&&!f.acao)
  const idade=captura?t-captura.n:n+3
  const entradaNoBojo=.66*(1-curva(idade/3))
  const centroX=boca?x+(boca.cx-x)*entradaNoBojo:x
  const centroY=boca?y+(boca.cy-y)*entradaNoBojo:y
  if(volta&&delta<2){
   // Na captura ficam só as estrelas. A velocidade entra com o giro.
   velocidade(640,360,agua,curva((idade-12)/9)*curva((3-delta)/11))
  }else if(!volta&&delta<2){
   const carga=curva(n/21)
   estrela(x,y,49*carga,.14*quadro)
   for(let i=0;i<5;i++){
    const a=i*2*PI/5+quadro*.19
    const xx=x+114*cos(a)*(1.35-.65*carga),yy=y+61*sin(a)*(1.35-.65*carga)
    estrela(xx,yy,11*carga,a);if(!emitindo)brilho(xx+10,yy-15,6*carga)
   }
  }
  for(let i=6;i>=0;i--){
   const atraso=i*.83,u=delta-atraso
   // O núcleo e seis satélites passam do bojo ao voo sem duplicar a estrela.
   const fase=(i-1)*PI/3+(t-max(0,delta-Math.ceil(atraso)))*.148
   const [sx,sy]=volta&&i?(three?.star?.(fase)||[x+38*cos(fase),y+34*sin(fase)]):[x,y]
   if(u<0){
    if(volta){
     const aguaAgora=idade>=1+floor(i/2)
     const ax=sx+centroX-x,ay=sy+centroY-y
     estrela(ax,ay,i?16:24,fase,aguaAgora)
     if(!emitindo&&idade===1+floor(i/2))brilho(ax+9,ay-13,12)
    }
    continue
   }
   const dx=128+u*52
   const principal=volta&&i===0
   if(dx>dist+(principal?104:42))continue
   const a=i*2.4+u*.21,yy=610-de.y-golpe.altura+sin(a)*(volta?84:61)
   const [xx,b]=screen(de.x+dir*dx,yy,.21*cos(i))
   const voo=delta-Math.ceil(atraso),s=curva(voo/4)
   // Na aproximação, a primeira estrela converge para o osso que vai receber
   // o impacto. O evento de contato do motor encerra o desenho do projétil.
   const receptor=principal&&osso(alvo,golpe.alvo)
   const fim=receptor?curva((dx-dist+152)/234):0
   const [ax,ay]=receptor||[xx,b]
   const raio=volta?(i?16:24)+(i?7:15)*s:(i?20:33)
   // A câmera e a rede continuam em movimento. Nunca lançar de volta ao ombro
   // se o alcance projetado ainda estiver atrás da boca da tarrafa.
   const px=sx+dir*max(0,(xx+(ax-dir*raio*1.45-xx)*fim-sx)*dir)*s
   const py=sy+(b+(ay-b)*fim-sy)*s
   const vx=px-sx,vy=py-sy,l=Math.hypot(vx,vy)
   const k=min(.96,186/max(1,l),abs(vx)*1.6/max(1,l))
   if(k*l<raio)estrela(px,py,raio,fase,volta)
   else projetil(px,py,vx*k,vy*k,raio,volta,fase+voo*.23)
  }
  if(!emitindo&&boca)cobrirComMalha(boca,centroX,centroY)
  restore()
 }
 function arrasto(){
  const n=p.t,ini=golpes.especial.inicio
  if(three){
   const batida=golpes.especial.batidas.find(([b])=>n>=b-2&&n<=b+3)
   if(batida){
    const mao=osso(p,'RightHandRing2')||osso(p,'RightHand')
    if(mao&&three.noRede){
     const [mx,my]=mao,[nx,ny]=three.noRede
     const dx=nx-mx,dy=ny-my
     const f=1-abs(n-batida[0]-.5)/3
     g.save()
     for(const [x,y] of rostos)abrirEspaco(x,y,60)
     tx(mx,my,Math.atan2(dy,dx))
     const l=Math.hypot(dx,dy),flecha=.04*dx*(1-f)
     if(emitindo){
      // O cordão fica esticado no hitstop. A luz do puxão se dissipa.
      const golpe=game.fx.findLast(e=>e.acao==='especial'&&e.ordem===golpes.especial.batidas.indexOf(batida)+1)
      const w=9*f*(golpe?1-curva((t-golpe.n)/5):1)
      if(w>0&&l>1){
       pincel(agua[2],0,0,l*.45,flecha*2-w*2,l,0,l*.45,flecha*2+w*2,0,0)
       incluir(0,0,w+abs(flecha));incluir(l,0,w+abs(flecha))
      }
      restore();restore();return
     }
     // O cabo já tem cor e contorno no 3D. Só a centelha é sobreposta.
     brilho(l*.48,flecha,11*f);restore();restore()
    }
   }
  }
  const u=curva(n/ini),soltar=curva((n-ini-2)/19),s=u*(1-soltar)
  if(!s)return
  velocidade(640,360,agua,s)
  if(three)return // Em 3D a rede do golpe vem do rig.
  const [x,y]=screen(p.x+112*p.dir,398)
  const alvo=screen(o.x,426),l=max(126,(alvo[0]-x)*p.dir+87)*s
  tx(x,y);g.scale(p.dir,1)
  const h=131*s,onda=sin(quadro*.32)*18
  // Uma rede em perspectiva, amarrada na mão. Os dois conjuntos de fios cruzam a boca.
  function malha(u,v){
   return [l*u+51*s*u*(1-v*v),u*(h*v+(alvo[1]+42-y)*s)+sin(PI*u)*(onda+62)]
  }
  for(let j=0;j<2;j++){
   g.beginPath()
   for(let i=-8;i<=8;i++){
    const sentido=j?1:-1,primeiro=max(0,1-(1-i/8*sentido)/.82)
    for(let k=0;k<=14;k++){
     const u=primeiro+(1-primeiro)*k/14,v=i/8+sentido*(1-u)*.82
     const pt=malha(u,v)
     if(!k)g.moveTo(...pt)
     else g.lineTo(...pt)
    }
   }
   g.lineWidth=3.7;g.strokeStyle=agua[0]+'bc';g.stroke()
   g.lineWidth=1.7;g.strokeStyle='#fff6c7';g.stroke()
  }
  for(const lado of [-1,1]){
   const [xx,b]=malha(1,lado)
   tx(xx,b,lado*.22+PI);crista(229*s,lado*64*s,agua);restore()
   g.beginPath();g.moveTo(0,0)
   for(let k=1;k<=14;k++)g.lineTo(...malha(k/14,lado))
   g.lineWidth=7;g.strokeStyle=agua[0];g.stroke();g.lineWidth=4;g.strokeStyle=agua[2];g.stroke()
  }
  for(let i=-8;i<=8;i++){
   const [xx,b]=malha(1,i/8)
   ellipse(xx,b,7,8,agua[0]);ellipse(xx-2,b-2,3,4,branco)
   if(i%2===0)brilho(xx+24,b-13,11*s)
  }
  restore()
 }
 // Os tempos das batidas são anteriores ao incremento de p.t do motor.
 // Durante a parada, a explosão continua no relógio da apresentação.
 function cometa(){
  if(o.estado!=='cometa'||game.clarao)return
  const serie=golpes.cometa.batidas
  const i=serie.findIndex(([n])=>o.t>=n-5&&o.t<=n)
  if(i<0)return
  const u=(o.t-serie[i][0]+5)/6
  const defesa=p.estado==='defesa'||p.estado==='bloqueio'
  guia(i,defesa,u,-1)
 }
 function guia(i,defesa,u,dt){
  if(dt>=10||i<0||i>3)return
  const dir=-o.dir,raio=[32,41,51,68][i]
  const [x,y]=cetro
  const fade=1-curva((dt-2)/8),abertura=curva(max(dt,0)/9)
  g.save()
  for(const [j,[a,b]] of rostos.entries()){
   const r=min(j?76:49,Math.hypot(x-a,y-b)*.88-12)
   if(r>0)abrirEspaco(a,b,r)
  }
  // Uma trilha por batida. Repetir a pintura do mesmo tick não a alonga.
  if(!trilhasGuia.has(game))trilhasGuia.set(game,[])
  const serie=trilhasGuia.get(game)
  let trilha=serie[i]
  if(!trilha||t<trilha.tick||t-trilha.tick>3)trilha=serie[i]={pontos:[]}
  const amostras=trilha.pontos
  if(!emitindo){
   if(trilha.tick===t)amostras.pop()
   trilha.tick=t
   amostras.push(cetro)
   if(amostras.length>5)amostras.shift()
  }
  const tamanho=raio*(.32+.68*curva(u*1.9))*(1-curva((dt-1)/5))
  if(emitindo&&dt<4)estrela(x,y,tamanho)
  if(!emitindo&&dt<4){
   // Quando a gema passa diante de um rosto, o recorte não pode deixar
   // um pedaço da faixa solto do outro lado da cabeça.
   const pontos=[cetro]
   for(let j=amostras.length-2;j>=0;j--){
    const [a,b]=amostras[j+1],[c,d]=amostras[j],dx=c-a,dy=d-b
    const visivel=rostos.reduce((fim,[cx,cy],k)=>{
     const h=sat(((cx-a)*dx+(cy-b)*dy)/max(.01,dx*dx+dy*dy))
     return Math.hypot(a+h*dx-cx,b+h*dy-cy)<(k?80:54)?min(fim,h):fim
    },1)
    pontos.unshift([a+dx*visivel,b+dy*visivel])
    if(visivel<1)break
   }
   // A largura cresce com o deslocamento. Na pausa, a faixa se apaga
   // sem desenhar pontas sobre amostras quase coincidentes.
   let comprimento=0
   const lado=pontos.map(([a,b],j)=>{
    const [c,d]=pontos[max(0,j-1)],[e,f]=pontos[min(j+1,pontos.length-1)]
    comprimento+=Math.hypot(a-c,b-d)
    const w=comprimento*tamanho*.46/max(.1,Math.hypot(e-c,f-d))
    return [a,b,(d-f)*w,(e-c)*w]
   })
   if(comprimento>8)for(const [cor,k] of [[ouro[0],1],[ouro[1],.82],[ouro[2],.51],[branco,.23]]){
    g.beginPath()
    g.moveTo(...pontos[0])
    for(const sinal of [1,-1]){
     const l=sinal*k/max(90,comprimento)
     for(let j=0;j<lado.length;j++){
      const h=sinal>0?j:lado.length-1-j
      const [a,b,m,n]=lado[h],[c,d,r,s]=lado[h+sinal]||lado[h]
      g.quadraticCurveTo(a+l*m,b+l*n,(a+c+l*(m+r))/2,(b+d+l*(n+s))/2)
     }
    }
    g.fillStyle=cor;g.fill()
   }
   estrela(x,y,tamanho,.29*i+u*1.55+max(0,dt)*.14)
  }
  if(dt>=0){
   // A faísca se desprende na borda da gema voltada ao corpo ou à guarda.
   if(!trilha.contato){
    const ossos=defesa?['LeftHand','RightHand','LeftForeArm','RightForeArm']:['Spine1','Spine2']
    const distancia=([a,b])=>Math.hypot(a-x,b-y)
    const alvo=ossos.map(k=>osso(p,k)).filter(Boolean).sort((a,b)=>distancia(a)-distancia(b))[0]||cetro
    const k=min(1,10/max(1,distancia(alvo)))
    trilha.contato=[x+(alvo[0]-x)*k,y+(alvo[1]-y)*k]
   }
   tx(...trilha.contato);g.scale(dir,1)
   if(defesa&&!emitindo){
    // O vértice externo do escudo é também a origem dos fragmentos.
    const h=(96+9*i+43*abertura)*fade,w=37+26*abertura
    for(const [c,l] of [[agua[0],19],[agua[2],13],[branco,6]]){
     pincel(c,-w,-h,w,0,-w,h,w-l*fade*2,0,-w,-h)
    }
   }
   const k=(1+i*.18)*fade
   if(!emitindo)brilho(0,0,(defesa?14:10)*k,branco)
   for(let j=0;j<10+2*i;j++){
    const a=(j%2?-1:1)*(.75+seed(j+11)*1.18)
    const l=(raio*.82+abertura*(52+seed(j+6)*99))*(1+i*.11)
    tx(l*cos(a),l*sin(a),a)
    const w=(12+seed(j)*32)*k
    if(emitindo){foco(w,0,4*k,ouro[2],w*.2);restore();continue}
    poly(ouro[0],0,0,w*.7,-4*k,w*1.1,0,w*.68,4*k)
    poly(j%3?ouro[2]:branco,0,0,w*.7,-3*k,w,0,w*.7,2*k)
    if(j%4===0)brilho(w+10,2,6*k)
    restore()
   }
   restore()
  }
  restore()
 }
 function magias(){
  if(game.clarao)return
  if(p.estado==='devolucao')estrelas(true)
  else if(o.estado==='chuva')estrelas(false)
  if(p.estado==='especial')arrasto()
  cometa()
  if(['astro','estoca','ascensao','varrida'].includes(o.estado)){
   if(o.toque)return
   let m=o.t-golpes[o.estado].inicio
   const s=curva((m+15)/14)*(1-curva((m-1)/9))
   const ponta=o.estado==='ascensao'?cetro:pontaDoGolpe(o,golpes[o.estado].osso)
   if(ponta){
    g.save()
    for(const face of rostos)abrirEspaco(...face,52)
    estrela(...ponta,43*s,quadro*.24)
    restore()
   }
  }
 }
 function alternativo(){
 function rede(a,p){
  let n=p.t
  if(n<13||n>38)return
  let time=curva((n-13)/10),back=1-curva((n-25)/13),open=time*back
  let dist=p.preso?abs(p.x-p.preso.x):p.toque?abs(game.d.x-p.x)-82-82*curva((n-19)/13):175+335*time*back
  if(p.toque&&!p.preso)open*=1-.87*curva((n-17)/8)
  let w=22+131*open,h=12+106*open,yp=425+34*time-65*sin(PI*time)+64*(1-back)
  tx(a.x,0);g.scale(p.dir,1)
  let start=137,end=dist
  let apex=yp-124*open,hand=397
  // A linha de mão carrega uma malha em forma de sino. Os chumbos seguem a borda.
  let rim=(u,v)=>[end-(1-v)*114*open+v*(cos(u)*w+sin(u)*19*open),apex+(yp-apex)*v+v*h*sin(u)+6*v*v*sin(u*7+t*.14)]
  function cord(points,color,width){
   g.beginPath();for(let [px,py] of points)g.lineTo(px,py)
   g.strokeStyle=color;g.lineWidth=width;g.stroke()
  }
  for(let k=0;k<=1;k++){
   let color=k?'#fff3c5':'#3b202388'
   g.beginPath();g.moveTo(start,hand);g.quadraticCurveTo((start+end)*.5,hand+46,end-114*open,apex);g.lineWidth=k?3.5:6;g.strokeStyle=color;g.stroke()
   for(let i=0;i<22;i++){
    for(let sign of [-1,1]){
     let pts=[]
     for(let v=0;v<=10;v++)pts.push(rim(i*2*PI/22+v*.103*sign+n*.027,v/10))
     cord(pts,color,k?1.65:3.4)
    }
   }
   cord(Array.from({length:65},(_,i)=>rim(i*PI/32,1)),color,k?3:6)
  }
  for(let i=0;i<22;i++){
   const [xx,yy]=rim(i*2*PI/22+n*.027,1)
   ellipse(xx,yy,6,7,'#20182c');ellipse(xx-1,yy-2,3,3,'#fff8cd')
  }
  restore()
 }
 function sprite(a,ref=false){
  const b=a.box,w=b.w*a.scale,h=b.h*a.scale
  tx(a.x,a.y,a.angle*a.dir)
  g.scale(a.mirror,1)
  let left=-b.cx*a.scale
  g.drawImage(im[b.src],b.x,b.y,b.w,b.h,left,-h,w,h)
  restore()
 }
 const j=poseDe(game.j,t),d=poseDe(game.d,t)
 let pulse=0
 for(let f of game.fx)if(f.tipo==='impacto')pulse=max(pulse,f.forca*(1-sat((t-f.n)/12))**2)
 let z=film?.zoom??game.zoom,cam=film?.x??game.camera,vert=film?.y??(353-game.alt)
 let dx=sin(t*4)*pulse*8,dy=cos(t*2.7)*pulse*5
 g.save()
 g.translate(640+dx,360+dy)
 let wide=1.15+(.21*(z-1))+max(0,abs(900-cam)-508)*.00031,shift=(900-cam)*.143
 g.drawImage(im.natal,-640*wide+shift,-360*wide+(353-vert)*.19,1280*wide,720*wide)
 for(let i=0;i<60;i++){
  let xx=seed(i+12)*885-652+shift,yy=seed(i)*57+18+(353-vert)*.32
  let a=sin(t*.094+6*i)
  if(a>.3)line(xx,yy,xx+8*a,yy,'#fff6daca',1.6)
 }
 g.scale(z,z);g.translate(-cam,-vert)
 for(let a of [j,d]){
   const k=1-sat((609-a.y)/356)*.75
   ellipse(a.x,610,147*k,15*k,'#39182c65');ellipse(a.x,610,99*k,8*k,'#240f2e62')
   g.save();g.globalAlpha=.2;g.translate(0,1218);g.scale(1,-1);sprite(a,true);g.restore()
 }
 const fila=golpes[game.j.estado]?[d,j]:[j,d]
 for(let a of fila){
  let p=game[a.id],hit=golpes[p.estado],rodando=p.estado==='dash'||(hit&&Math.abs(hit.inicio-p.t)<4)
  if(rodando){
   g.save()
   for(let i=2;i>0;i--){g.globalAlpha=.16/i;sprite({...a,x:a.x-(p.estado==='dash'?Math.sign(p.v):p.dir)*i*29})}
   g.restore()
  }
  sprite(a)
 }
 if(game.j.estado==='tarrafa')rede(j,game.j)
 g.restore()
 }
 const halo=prepararLuz()
 if(!three)alternativo()
 else if(three.image.isConnected&&!inverso&&!halo)g.clearRect(0,0,1280,720)
 else g.drawImage(three.image,0,0,1280,720)
 if(inverso){
  g.save();g.globalCompositeOperation='difference';g.fillStyle='#fffdf3';g.fillRect(0,0,1280,720);restore()
 }else if(escuro&&(!fundo3D||!three)){
  g.fillStyle='#160d3866';g.fillRect(0,0,1280,720)
 }
 if(halo){
  g.save();g.globalCompositeOperation='lighter'
  const w=x1-x0,h=y1-y0,k=1280/480
  g.drawImage(halo,x0,y0,w,h,x0*k,y0*k,w*k,h*k);restore()
 }
 rastro(p);rastro(o);magias();contatos()
 return three
 function contatos(){
  for(const f of game.fx){
   const dt=t-f.n
   // O evento super marca a abertura do retrato. A defesa sem golpe é a captura na rede.
   if(dt<0||dt>30||f.tipo==='super'||(f.tipo==='guarda'&&!f.acao))continue
   if(f.tipo==='contra'&&game.fx.some(e=>e.n===f.n&&e.tipo==='impacto'))continue
   const extra=f.tipo==='impacto'&&game.fx.find(e=>e.n===f.n&&e.tipo==='contra')
   const fx=extra?{...extra,...f,tipo:'contra',osso:f.osso||extra.osso,ordem:f.ordem??extra.ordem}:f
   const at=game[fx.quem||autorGolpe(fx.acao)],alvo=at===p?o:p
   const ossoAlvo=at.estado===fx.acao&&at.contato?.alvo||golpes[fx.acao]?.alvo
   let ponto
   if(fx.acao==='ascensao'&&three){
    // Faísca na borda da estrela voltada à superfície de contato.
    const [x,y]=cetro,[u,v]=osso(alvo,ossoAlvo)||cetro
    const peso=min(1,16/max(1,Math.hypot(u-x,v-y)))
    ponto=[x+(u-x)*peso,y+(v-y)*peso]
   }else if(fx.acao==='astro'&&three)ponto=cetro
   else if(fx.osso==='Estrela'||fx.osso==='Malha'){
    ponto=osso(alvo,ossoAlvo)||pontaDoGolpe(at,fx.osso)
   }else if(fx.osso)ponto=pontaDoGolpe(at,fx.osso)
   else if(fx.tipo==='quique')ponto=osso(abs(fx.x-p.x)<abs(fx.x-o.x)?p:o,'Spine1')
   const xy=ponto||(three&&fx.ponto?three.anchor(fx):screen(fx.x,fx.y,.08))
   contato(fx,...xy,dt)
  }
 }
}
