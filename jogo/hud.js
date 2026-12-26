// A câmera reenquadra os dois no nocaute. Reserva o arco da vítima e
// considera o recuo aparente do vencedor sem refazer a escolha na entrada.
const posicoesKO=new WeakMap()
function posicaoKO(game,arena,fatal){
 if(!fatal)return 640
 if(!posicoesKO.has(fatal)){
  const dir=game.fx.find(f=>f.fatal&&f.n===fatal.t)?.dir||game[fatal.quem].dir
  const lado=dir>0?216:1064
  const alto=['Head','RightHand','LeftHand'].some(nome=>{
   const ponto=arena?.osso?.(fatal.quem,nome)
   return ponto&&ponto[1]<186&&Math.abs(ponto[0]-dir*90-lado)<230
  })
  posicoesKO.set(fatal,alto?1280-lado:lado)
 }
 return posicoesKO.get(fatal)
}
function pintar(g,im,game,limpo=false){
 const {j,d,fase,tempo}=game
 const sol='#ffca3d',mar='#43f4df',marfim='#fff8e4',tinta='#0b0a24'
 function forma(c,...p){
  g.beginPath();g.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1])
  g.closePath();g.fillStyle=c;g.fill()
 }
 function frase(msg,x,y,tam,cor=marfim,align='center',fonte='Impacto',contorno=0){
  g.save();g.font=tam+'px '+fonte;g.textAlign=align;g.lineJoin='round'
  if(contorno){g.strokeStyle=tinta;g.lineWidth=contorno;g.strokeText(msg,x,y)}
  g.fillStyle=cor;g.fillText(msg,x,y);g.restore()
 }
 function fundo(x,y,w,h,a,b){
  const v=g.createLinearGradient(x,y,x+w,y+h)
  v.addColorStop(0,a);v.addColorStop(1,b);return v
 }
 function estrela(x,y,r,c){
  forma(c,x,y-r,x+r*.25,y-r*.23,x+r,y,x+r*.25,y+r*.23,x,y+r,x-r*.25,y+r*.23,x-r,y,x-r*.25,y-r*.23)
 }
 function pincel(w,h,c){
  forma(c,-w*.99,-h*.45,-w*.74,-h*.76,-w*.83,-h*.75,w*.89,-h,w*.7,-h*.82,w,-h*.8,w*.75,-h*.19,w*.91,-h*.22,w*.71,h*.3,w*.85,h*.24,w*.53,h*.68,w*.75,h*.66,-w*.87,h,-w*.56,h*.69,-w,h*.77,-w*.72,h*.28,-w*.85,h*.31,-w*.6,-h*.29)
 }
 g.save();const arena=palco(g,im,game)
 if(limpo||fase==='menu'){g.restore();return}
 if(fase==='fim'){
  const v=game.vencedor,semPainel=globalThis.captura&&!globalThis.ready
  const cx=v&&(arena?.osso?.(v,'Head')?.[0]??640+(game[v].x-game.camera)*game.zoom)
  const direita=v&&cx<640
  if(!semPainel){
   const painel=globalThis.document?.getElementById('painel')
   if(painel)painel.dataset.lado=!v?'centro':direita?'direita':'esquerda'
  }else{
   g.translate(!v?493:direita?894:57,337);g.rotate(-.068)
   if(!v)g.scale(.77,.77)
   forma(tinta,-92,-111,426,-118,385,-100,479,-104,403,30,442,29,360,75,-95,86)
   forma(mar,-80,71,382,60,295,70,322,73,-80,82)
   const ornamento=direita?333:393
   estrela(ornamento,-83,18,sol);estrela(ornamento+21,-96,7,marfim)
   frase(v==='j'?'VITÓRIA':v?'DERROTA':'EMPATE',0,7,114,'#b63723','left','Impacto',8)
   frase(v==='j'?'VITÓRIA':v?'DERROTA':'EMPATE',0,0,114,sol,'left','Impacto',4)
   frase(v==='j'?'PESCADOR VENCE':v?'MELCHIOR VENCE':'TEMPO ESGOTADO',2,51,46,marfim,'left','Impacto',5)
  }
  g.restore();return
 }
 if(fase==='ko'){
  // A pausa do golpe congela o relógio e o contador de fim, mas não o tick.
  const fatal=game.registro.findLast(r=>r.vida===0)
  const idade=fatal?game.tick-fatal.t:45-game.acabar
  const inicio=fatal?14:0,x=posicaoKO(game,arena,fatal)
  if(idade>=inicio&&idade<44&&j.estado!=='vitoria'&&d.estado!=='vitoria'){
   const entra=1-curva((idade-inicio)/5),sai=curva((idade-36)/8)
   const s=1+.17*entra-.19*sai
   g.translate(x,84);g.rotate(-.084);g.scale(s,s);g.globalAlpha=1-sai
   pincel(171,48,sol);pincel(165,44,tinta)
   forma(mar,-136,52,128,30,68,44)
   for(const k of [-1,1])estrela(k*114,-5,16,sol)
   const msg=fatal?'K.O.':'Tempo',tam=fatal?111:80
   frase(msg,0,tam*.39,tam,'#de4627','center','Impacto',11)
   frase(msg,0,tam*.33,tam,fundo(0,-24,0,33,marfim,sol),'center','Impacto',4)
  }
  g.restore();return
 }
 g.fillStyle=fundo(0,0,0,131,'#060520df','#07092200');g.fillRect(0,0,1280,131)
 const celular=typeof matchMedia==='function'&&matchMedia('(any-pointer:coarse)').matches
 const toque=celular&&matchMedia('(min-aspect-ratio:6/5)').matches
 const estreita=typeof matchMedia==='function'&&matchMedia('(max-width: 600px), (max-height: 340px)').matches
 for(const lado of [0,1]){
  const p=lado?d:j,cor=lado?'#ae97ff':sol,vida=p.vida<=20?'#ff3946':cor
  g.save()
  if(lado){g.translate(1280,0);g.scale(-1,1)}
  forma(tinta,39,13,155,13,140,35,610,35,602,74,276,74,257,89,97,89,84,105,15,105)
  forma(cor,20,101,44,16,146,16,115,33,53,33,37,94,92,97)
  forma(tinta,106,15,352,15,338,23,369,22,344,39,99,39)
  forma(cor,108,40,610,40,606,68,103,68)
  forma('#301535',103,42,607,42,601,66,100,66)
  g.save()
  // O zero fica além da borda oblíqua do retrato, inclusive com 1 de vida.
  const base=129,largura=(594-base)/100
  forma('#281530',base,43,594,43,587,65,base-7,65);g.clip()
  const atual=base+largura*p.vida,anterior=base+largura*p.resto
  if(anterior>atual){
   // A hachura distingue a perda mesmo vista sem cor.
   forma(marfim,atual,43,anterior,43,anterior-7,65,atual-7,65)
   for(let x=atual+7;x+3<anterior;x+=10)forma('#94506666',x,43,x+3,43,x-4,65,x-7,65)
   forma(tinta,atual,43,atual+2.5,43,atual-4.5,65,atual-7,65)
  }
  forma(vida,base,43,atual,43,atual-7,65,base-7,65)
  forma('#fffbe3bb',base,43,atual,43,atual-1.3,47,base-1.3,47)
  g.fillStyle='#15063428';g.fillRect(base-7,55,502,10)
  for(let i=1;i<10;i++){
   const x=base+largura*i*10-6
   forma('#17152a78',x,60,x+2,60,x,66,x-2,66)
  }
  g.restore()
  if(estreita){g.save();g.translate(0,68);g.scale(1,1.85);g.translate(0,-68)}
  forma(tinta,85,68,322,68,304,85,103,85)
  forma('#473b58',107,73,302,73,297,80,102,80)
  const escudo=107+1.95*p.guarda
  forma(p.guarda<25?'#ff5b36':mar,107,73,escudo,73,escudo-5,80,102,80)
  for(let x=154;x<295;x+=49)forma(tinta,x,73,x+2,73,x-3,80,x-5,80)
  for(let x=318;x<355;x+=9)forma(cor,x,73,x+5,73,x-8,82,x-13,82)
  if(estreita)g.restore()
  g.save()
  forma(marfim,51,20,133,20,105,96,25,96);g.clip()
  if(lado){g.translate(158,0);g.scale(-1,1)}
  g.drawImage(im.confronto,lado?1180:820,lado?65:137,340,313,23,17,112,87)
  g.restore()
  forma(cor,24,97,111,91,90,100,11,104,38,99)
  g.restore()
  frase(lado?'MELCHIOR':'PESCADOR',lado?1140:140,35,estreita?39:28,marfim,lado?'right':'left','Impacto',3)
  frase(lado?'CPU':'1P',lado?(estreita?959:1007):(estreita?321:267),33,estreita?35:19,cor,lado?'right':'left','Barra',3)
  energia(p,lado)
 }
 const secs=Math.max(0,60-Math.floor(tempo/60))
 forma(tinta,568,22,607,22,640,6,673,22,712,22,684,59,679,80,640,98,601,80,596,59)
 forma(sol,578,23,607,23,640,11,673,23,702,23,678,47,675,77,640,91,605,77,602,47)
 forma(tinta,586,25,610,25,640,14,670,25,694,25,674,44,672,75,640,87,608,75,606,44)
 frase(String(secs).padStart(2,'0'),640,70,61,secs<=10?'#ff5737':marfim)
 estrela(640,89,9,mar);estrela(591,31,6,sol);estrela(689,31,6,sol)
 function energia(at,lado){
  const nivel=limitar(at.energia||0,0,100),pronto=nivel>=100
  const cor=lado?'#c5a6ff':mar
  g.save()
  if(lado){g.translate(1280,0);g.scale(-1,1)}
  if(toque){
   // A estrela e a reserva de especial dividem a segunda linha com a guarda.
   forma(tinta,351,68,597,68,584,96,344,96,337,89)
   forma('#4a395f',371,75,582,75,575,89,364,89)
   const x=371+2.11*nivel
   if(nivel){
    forma(pronto?sol:cor,371,75,x,75,x-7,89,364,89)
    forma('#fffad8aa',371,75,x,75,x-2,79,369,79)
   }
   for(let n=1;n<4;n++)forma(tinta,371+n*53,75,374+n*53,75,367+n*53,89,364+n*53,89)
   estrela(354,82,pronto?16:12,pronto?sol:cor)
   g.restore();return
  }
  g.translate(43,684)
  forma(tinta,-32,14,-8,-13,18,-13,22,-19,341,-19,333,-13,360,-13,338,12,21,12,9,17)
  forma(cor,-12,11,-3,-8,21,-11,335,-11,326,8,6,8)
  forma('#29213f',1,-9,332,-9,324,6,-7,6)
  const w=3.3*nivel
  if(nivel){
   forma(pronto?sol:cor,1,-9,w,-9,w-8,6,-7,6)
   forma('#fffad8b0',1,-9,w,-9,w-2,-5,-1,-5)
   estrela(w-4,-2,pronto?13+3*Math.sin(game.tick*.28):7,marfim)
  }
  for(let i=1;i<4;i++)forma(tinta,83*i,-9,83*i+4,-9,83*i-4,6,83*i-8,6)
  forma(tinta,-24,3,-4,-22,20,-22,30,-5,3,19)
  estrela(0,-3,15,pronto?sol:cor)
  g.restore()
  const rotulo=pronto?(lado?'Especial pronto':celular?'Especial!':'D   Especial pronto'):'Energia'
  frase(rotulo,lado?932:348,670,22,pronto?sol:marfim,lado?'left':'right','Impacto',5)
 }
 function nome(k){
  return ({direto:'Direto',ganchoAlto:'Gancho alto',salto:'Chute',aereo:'Voadora',tarrafa:'Tarrafa',baixo:'Soco baixo',rasteira:'Rasteira',agarrao:'Agarrão',especial:'Rede de Arrasto',cometa:'Estrela-Guia',devolucao:'Maré de Estrelas',chuva:'Chuva de Estrelas',estoca:'Estocada',gancho:'Gancho',astro:'Astro',varrida:'Varrida',ascensao:'Ascensão'})[k]||k
 }
 function recado(msg,x,y,tamanho,cor,idade,duracao){
  const fim=curva((idade-duracao+8)/8),entra=1-curva(idade/6)
  const s=1+.23*entra
  g.save();g.translate(x,y-19*fim);g.rotate(-.07);g.scale(s,s);g.globalAlpha=1-fim
  g.font=tamanho+'px Impacto'
  const w=g.measureText(msg).width*.55
  forma(tinta,-w-8,7,-w+18,-8,w+14,-6,w-12,6,-w+38,9)
  frase(msg,0,4,tamanho,tinta,'center','Impacto',7)
  frase(msg,0,0,tamanho,cor,'center','Impacto',3)
  g.restore()
 }
 // Só os avisos avulsos podem ocupar a lateral livre.
 const cabecas=[j,d].map(p=>arena?.osso?.(p.id,'Head')||arena?.project(p.x,318-p.y)||[640+(p.x-game.camera)*game.zoom,318-p.y])
 const livre=(lado,y)=>!cabecas.some(c=>Math.abs((c[1]??c.y)-y)<109&&Math.abs((c[0]??c.x)-(lado?1140:140))<209)
 const ladoLivre=(lado,y)=>livre(lado,y)?lado:livre(!lado,y)?!lado:null
 const lista=game.registro||[],acerto=r=>r.tipo==='acerto'||r.tipo==='quebra'
 const primeiro=lista.find(acerto)
 const recente=lista.findLast(r=>acerto(r)&&game.tick-r.t<50)
 const contra=game.fx.findLast(f=>f.tipo==='contra')
 const canto=game.fx.findLast(f=>f.tipo==='quique')
 const aviso=contra||recente?.contra?'Contra-golpe':canto?'No canto':recente?.tipo==='quebra'?'Quebra de guarda':primeiro&&recente===primeiro?'Primeiro acerto':''
 const magia=j.estado==='devolucao'&&j.t<48?j:d.estado==='chuva'&&d.t<33?d:null
 if(magia&&!cabecas.some(c=>Math.abs((c[0]??c.x)-640)<209&&(c[1]??c.y)<201)){
  g.save();g.translate(640,121);pincel(172,22,tinta)
  frase(nome(magia.estado),0,9,26,magia===j?mar:sol);g.restore()
 }
 if(aviso&&fase==='luta'){
  const lado=ladoLivre((recente?.quem||autorGolpe(contra?.acao))==='d',144)
  const idade=game.tick-(contra?.n??canto?.n??recente.t)
  if(lado!==null)recado(aviso,lado?1108:172,156,aviso==='Contra-golpe'?47:38,sol,idade,contra||canto?39:50)
 }
 for(const p of [j,d]){
  const idade=tempo-p.ultima
  if(p.combo<2||idade>=46||fase!=='luta')continue
  // A sequência fica sob o retrato do dono, com espaço fixo para os avisos.
  const x=p===d?1139:141,y=212
  let opacidade=1
  for(const c of cabecas){
   const dx=Math.abs((c[0]??c.x)-x),dy=Math.abs((c[1]??c.y)-y)
   const distancia=Math.hypot(Math.max(0,dx-118),Math.max(0,dy-43))
   opacidade=Math.min(opacidade,.32+.68*curva((distancia-29)/94))
  }
  const ultimo=lista.findLast(r=>r.quem===p.id&&acerto(r))
  const escala=1+.19*(1-curva(idade/8))
  g.save();g.translate(x,y);g.rotate(-.09);g.scale(escala,escala)
  g.globalAlpha=opacidade*(1-curva((idade-38)/8))
  pincel(114,27,tinta)
  frase(p.combo,-58,33,104,p===j?sol:'#c8aaff','center','Impacto',8)
  frase('Acertos',32,5,34,marfim,'center','Impacto',4)
  frase(nome(ultimo?.acao||p.estado),33,29,22,mar,'center','Impacto',5)
  g.restore()
 }
 function chamada(msg,idade,dur,cor){
  const e=1-curva(idade/7),f=curva((idade-dur+9)/9)
  const s=1+e*.62-f*.33
  g.save();g.translate(640+f*771-144*e,321);g.rotate(-.084);g.scale(s,s)
  g.globalAlpha=1-f
  const w=337
  forma(tinta,-795,31,-w,-39,w,-57,800,-22,w,21,-w,62)
  pincel(w,76,cor);pincel(w-9,71,tinta)
  for(let i=0;i<2;i++){
   const a=i?1:-1
   estrela(a*(w-81),-3,28,cor);estrela(a*(w-38),-28,11,marfim)
   forma(mar,a*(w-156),65,a*(w+201),21,a*w,59)
  }
  const tam=137
  frase(msg,0,tam*.4,tam,'#c33d29','center','Impacto',16)
  frase(msg,0,tam*.34,tam,cor,'center','Impacto',5)
  g.save();g.beginPath();g.rect(-w,-180,2*w,178);g.clip()
  frase(msg,0,tam*.34,tam,marfim);g.restore()
  g.restore()
 }
 if(game.entrada>0){
  if(game.entrada>36)chamada('Duelo',game.tick,game.tick+game.entrada-36,sol)
  else chamada('Lutem!',36-game.entrada,36,mar)
 }
 if(game.clarao){
  const {quem,t}=game.clarao,mel=quem==='d'||quem?.id==='d',cor=mel?sol:mar,base=mel?'#45196d':'#05435c'
  const entra=1-curva(t/7),sai=curva((t-31)/9)
  g.save();g.fillStyle='#07021abb';g.globalAlpha=(1-entra)*(1-sai);g.fillRect(0,0,1280,720)
  g.translate(640+(mel?-1:1)*(sai*1320-entra*960),355);g.rotate(-.082)
  if(mel)g.scale(-1,1)
  forma(cor,-780,-168,407,-150,341,-132,864,-122,758,162,-432,151,-764,173)
  forma(tinta,-800,-157,611,-135,781,-139,800,153,-516,141,-800,161)
  forma(base,-660,-134,816,-126,748,131,-701,138)
  for(let i=0;i<33;i++){
   const x=((i*323+t*32)%1170)-551,y=(i*71)%251-125
   forma(i%2?'#ffffff3f':'#08041c88',x,y,x-375,y+1,x-294,y+3+i%4)
  }
  g.save()
  forma(cor,-754,-148,-57,-146,-99,-100,-51,-113,-141,110,-102,97,-159,150,-790,151);g.clip()
  if(mel)g.scale(-1,1)
  const pan=limitar(t,0,40)*.52
  if(mel)g.drawImage(im.confronto,1168,48,502,420,48-pan,-338,757,641)
  else{
   // A borda inclinada acompanha o recorte da testa sem cruzar a pupila.
   g.transform(1,0,-.28,1,0,0)
   g.drawImage(im.confronto,473,66,704,441,-875+pan,-223,776,494)
  }
  g.restore()
  forma(cor,-61,-148,-174,152,-191,149,-107,-36,-131,-7)
  g.translate(253,0);if(mel)g.scale(-1,1)
  frase(mel?'Melchior':'Pescador',0,-46,35,cor,'center','Tinta',6)
  const nomeGolpe=nome(mel?'cometa':'especial')
  frase(nomeGolpe,0,61,mel?106:92,base,'center','Impacto',13)
  frase(nomeGolpe,0,53,mel?106:92,marfim,'center','Impacto',6)
  forma(cor,-233,81,232,68,158,77,244,78,-169,92,-136,85)
  estrela(238,77,19,marfim);g.restore()
 }
 g.restore()
}
