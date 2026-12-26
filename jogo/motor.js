// Relógio fixo de 60 Hz. Alcance, avanço e empurrão em pixels do palco.
// A ligação só abre em contato. Nos especiais cada batida tem o próprio dano.
const golpes={
 direto:{osso:'RightHandMiddle1',alvo:'Neck',dono:'j',peso:'leve',inicio:8,fim:12,total:24,alc:307,altura:267,dano:9,passo:45,emp:42,stun:21,liga:13,light:'ganchoAlto',heavy:'tarrafa'},
 ganchoAlto:{osso:'RightHandMiddle1',alvo:'Head',dono:'j',peso:'medio',inicio:9,fim:13,total:25,alc:287,altura:278,dano:11,passo:64,emp:55,stun:27,liga:14,light:'tarrafa',heavy:'tarrafa'},
 tarrafa:{osso:'Malha',alvo:'Spine1',dono:'j',peso:'medio',inicio:16,fim:25,total:48,alc:579,altura:185,dano:14,passo:43,emp:-158,stun:30,liga:26,heavy:'salto'},
 salto:{osso:'RightToeBase',alvo:'Spine2',dono:'j',peso:'forte',nivel:'alto',inicio:14,fim:19,total:38,alc:317,altura:238,dano:19,passo:104,emp:241,stun:37,eleva:88},
 aereo:{osso:'RightToeBase',alvo:'LeftLeg',dono:'j',peso:'medio',nivel:'alto',inicio:7,fim:13,total:28,alc:291,altura:117,dano:15,passo:52,emp:106,stun:25},
 baixo:{osso:'RightHandMiddle1',alvo:'LeftLeg',dono:'j',peso:'leve',nivel:'baixo',inicio:7,fim:10,total:22,alc:276,altura:98,dano:6,passo:31,emp:37,stun:20,liga:11,heavy:'rasteira',light:'ganchoAlto'},
 rasteira:{osso:'RightToeBase',alvo:'LeftLeg',dono:'j',peso:'forte',nivel:'baixo',inicio:13,fim:18,total:39,alc:318,altura:55,dano:12,passo:49,emp:142,stun:28,eleva:48},
 agarrao:{osso:'RightHandMiddle1',alvo:'Spine1',dono:'j',peso:'forte',inicio:6,fim:8,total:45,alc:248,altura:200,dano:14,passo:12,emp:258,stun:33,eleva:103},
 devolucao:{osso:'Estrela',alvo:'Spine2',dono:'j',peso:'forte',inicio:53,fim:72,total:91,alc:930,altura:208,dano:26,passo:65,emp:215,stun:40,eleva:97},
 especial:{osso:'Malha',alvo:'Spine1',dono:'j',nome:'Rede de Arrasto',peso:'super',inicio:16,fim:54,total:78,alc:706,altura:204,dano:32,passo:88,emp:351,stun:41,eleva:155,batidas:[[16,5],[27,5],[38,6],[54,16]]},
 chuva:{osso:'Estrela',alvo:'Spine2',dono:'d',peso:'medio',inicio:34,fim:50,total:77,alc:900,altura:198,dano:16,passo:0,emp:145,stun:20},
 estoca:{osso:'Cetro',alvo:'Head',dono:'d',peso:'medio',inicio:21,fim:27,total:51,alc:465,altura:218,dano:13,passo:100,emp:127,stun:25},
 astro:{osso:'Cetro',alvo:'Head',dono:'d',peso:'forte',nivel:'alto',inicio:32,fim:38,total:66,alc:395,altura:175,dano:22,passo:164,emp:224,stun:35,eleva:67},
 gancho:{osso:'Cetro',alvo:'Neck',dono:'d',peso:'leve',inicio:14,fim:18,total:35,alc:286,altura:255,dano:9,passo:60,emp:87,stun:19},
 varrida:{osso:'Cetro',alvo:'LeftToeBase',dono:'d',peso:'medio',nivel:'baixo',inicio:18,fim:23,total:46,alc:397,altura:68,dano:11,passo:74,emp:161,stun:29,eleva:47},
 ascensao:{osso:'RightHandMiddle1',alvo:'Spine2',dono:'d',peso:'forte',inicio:10,fim:17,total:42,alc:317,altura:311,dano:15,passo:44,emp:171,stun:33,eleva:121},
 cometa:{osso:'Estrela',alvo:'Spine2',dono:'d',nome:'Estrela-Guia',peso:'super',inicio:23,fim:49,total:82,alc:772,altura:239,dano:28,passo:107,emp:312,stun:38,eleva:119,batidas:[[23,5],[32,6],[40,5],[49,12]]}
}
const limitar=(v,a,b)=>Math.min(b,Math.max(a,v))
function curva(t){let u=limitar(t,0,1);return u*u*(3-2*u)}
function faixa(t,v){
 for(let i=2;i<v.length;i+=2)if(t<=v[i])return v[i-1]+(v[i+1]-v[i-1])*limitar((t-v[i-2])/(v[i]-v[i-2]),0,1)
 return v.at(-1)
}
class Luta{
 constructor(som=()=>{},rand=Math.random,ia=true){
  this.som=som;this.rand=rand;this.ia=ia;this.iniciar();this.fase='menu'
 }
 iniciar(entrada=false){
  this.teclas=new Set;this.fila=[];this.tick=0;this.tempo=0;this.pausa=0;this.fx=[];this.registro=[]
  this.fase='luta';this.recarga=0;this.decisao=14;this.ordem=1;this.acabar=0;this.camera=900;this.zoom=1;this.alt=0;this.ultimo={}
  this.entrada=entrada?90:0;this.clarao=null;this.lento=0;this.vencedor=''
  let criar=(id,x,dir)=>({id,x,dir,y:0,vy:0,v:0,vida:100,resto:100,guarda:100,energia:0,estado:entrada?'entrada':'base',t:0,dur:this.entrada,combo:0,passos:0,passada:0,
    ultima:0,ritmo:0,emp:0,toque:false,brilho:0,inv:0,acertos:0,bloqueios:0,abaixado:false,reacao:null})
  this.j=criar('j',563,1);this.d=criar('d',1237,-1)
 }
 comando(k,on=true){
  if(!on){this.teclas.delete(k);return}
  if(this.fase!=='luta'||this.teclas.has(k))return
  if(this.entrada){this.entrada=0;this.mudar(this.j,'base');this.mudar(this.d,'base')}
  this.teclas.add(k)
  if(k==='left'||k==='right'){
    if(this.tempo-this.ultimo[k]<=13)this.fila.push({k:'dash',lado:k==='right'?1:-1,ate:this.tempo+7})
    this.ultimo[k]=this.tempo
  }else if(!['guard','down'].includes(k)){
   this.fila.push({k,baixo:this.teclas.has('down'),lado:this.teclas.has('right')||this.teclas.has('left'),ate:this.tempo+(k==='jump'?9:k==='heavy'?22:16)})
  }
 }
 evento(tipo,p,outro,extra={}){
  this.registro.push({t:this.tick,tipo,quem:p.id,acao:p.estado,dist:Math.round(Math.abs(p.x-outro.x)),...extra})
 }
 efeito(tipo,x,y,forca=1,dir=1,acao='',fatal=false){
  const a=golpes[acao],f={tipo,x,y,forca,dir,n:this.tick,acao,fatal}
  if(a&&tipo!=='super'){
   f.quem=a.dono;f.osso=a.osso
   if(a.batidas)f.ordem=this[a.dono].ordem
  }
  this.fx.push(f)
 }
 mudar(p,k,dur=0){
  p.antT=p.t;p.anterior=p.estado;p.estado=k;p.t=0;p.dur=dur;p.toque=false;p.acertou=false;p.preso=null;p.distContato=0;p.contato=null
  if(!['dano','quique','nocaute','agarrado'].includes(k))p.reacao=null
  if(k!=='bloqueio')p.abaixado=k==='agachado'
 }
 carregar(p,n){p.energia=limitar(p.energia+n,0,100)}
 atacar(p,k,o){
  const a=golpes[k];this.mudar(p,k,a.total);p.v*=.27;p.dir=Math.sign(o.x-p.x)||p.dir
  if(a.batidas){
   p.alvo=o.x;p.especiais=(p.especiais||0)+1;p.energia=0;this.clarao={quem:p.id,t:0};this.efeito('super',p.x,346,1.5,p.dir,k);this.som('metal',.59)
  }else this.carregar(p,a.peso==='leve'?4:7)
  this.evento('ataque',p,o)
 }
 pular(p){
  this.mudar(p,'pulo');p.vy=17;p.y=1;this.som('ar',1.43);this.efeito('areia',p.x,605,.52)
 }
 moverJogador(){
  const p=this.j,o=this.d,at=golpes[p.estado],k=this.teclas
  const dir=Number(k.has('right'))-Number(k.has('left'))
  this.fila=this.fila.filter(b=>b.ate>=this.tempo)
  if(at){
   if(p.estado==='tarrafa'&&p.t>=17&&p.t<27&&o.estado==='chuva'&&o.t<=o.dur-7&&!o.toque){p.t=18;return}
   if(p.toque&&!at.batidas&&p.estado!=='agarrao'&&!p.y&&p.t>=at.inicio+1&&p.t<=at.fim+10&&p.energia===100){
    const i=this.fila.findIndex(b=>b.k==='especial')
    if(i>=0){this.fila.splice(i,1);this.atacar(p,'especial',o);return}
   }
   if(p.toque&&at.liga&&p.t>=at.liga&&p.t<=at.liga+8){
    let i=this.fila.findIndex(b=>at[b.k])
    if(i>=0)this.atacar(p,at[this.fila.splice(i,1)[0].k],o)
   }
   return
  }
  if(p.estado==='pouso'&&this.fila.length)this.mudar(p,'base')
  if(p.dur)return
  let b=this.fila.shift()
  if(b?.k==='especial'&&p.energia===100&&!p.y){this.atacar(p,'especial',o);return}
  if(b&&['light','heavy'].includes(b.k)){
    const leve=b.k==='light',pega=leve&&b.lado&&Math.abs(o.x-p.x)<=248&&!o.y
    const acao=p.y>0?'aereo':b.baixo?(leve?'baixo':'rasteira'):pega?'agarrao':leve?'direto':'tarrafa'
    this.atacar(p,acao,o);return
  }
  if(b?.k==='jump'&&!p.y){this.pular(p);p.v=dir*12.9}
  if(p.y>0){p.v+=(dir*12.6-p.v)*.063;return}
  if(b?.k==='dash'){
   this.mudar(p,'dash',15);p.v=b.lado*19;p.inv=b.lado!==p.dir?8:0
   this.som('ar',1.72);this.efeito('areia',p.x,605,.64);return
  }
  if(k.has('guard')||k.has('down')){
   const estado=k.has('guard')?'defesa':'agachado'
   if(p.estado!==estado)this.mudar(p,estado)
   p.abaixado=k.has('down');p.v*=.37;return
  }
  if(p.estado!=='base')this.mudar(p,'base')
  p.v+=(dir*(dir===p.dir?7.8:6.1)-p.v)*.34
 }
 pensar(){
  const p=this.d,o=this.j
  if(p.dur||!this.ia)return
  const dist=Math.abs(p.x-o.x),a=golpes[o.estado]
  if(this.tempo>=this.decisao){
   const r=this.rand()
   this.decisao=this.tempo+10+Math.floor(this.rand()*13)
   if(o.y>38&&dist<370&&r<.73){this.atacar(p,'ascensao',o);return}
   if(a&&!o.toque&&o.t>a.fim&&dist<498&&r<.84){this.atacar(p,dist<333?'gancho':'estoca',o);return}
   if(p.energia===100&&dist<686&&r<.53){this.atacar(p,'cometa',o);return}
   if(a&&o.t<a.inicio&&dist<486&&r<.38&&p.guarda>24){
    this.mudar(p,'defesa',22);p.abaixado=a.nivel==='baixo'&&r<.23;p.v=0;return
   }
   if(dist>461&&this.tempo>=this.recarga&&r<.8){
    this.atacar(p,'chuva',o);this.recarga=this.tempo+299
    this.som('metal',1.77);return
   }
   if(dist<491&&r<.69){
    const golpe=dist>412?'estoca':dist<323&&r<.21?'gancho':r<.36?'varrida':r>.5?'astro':'estoca'
    this.atacar(p,golpe,o);return
   }
   if(dist<334&&r>.87&&p.guarda>18){this.mudar(p,'defesa',27);p.v=0;return}
   this.ordem=dist>494||r<.52?1:dist<365?-1:0
  }
  p.v+=((dist>532?1:this.ordem)*p.dir*(dist>575?6:4.4)-p.v)*.22
 }
 passo(p,o){
  const k=p.estado,a=golpes[k],antes=p.x
  if(!p.dur&&p.y===0)p.dir=Math.sign(o.x-p.x)||p.dir
  if(p.inv>0)p.inv--
  if(p.brilho>0)p.brilho--
  if(k!=='defesa'&&k!=='bloqueio'&&k!=='quebra')p.guarda=Math.min(100,p.guarda+.38)
  if(a){
   const av=t=>curva((t-a.inicio*.35)/(a.inicio*.65))
   p.x+=p.dir*a.passo*(av(p.t+1)-av(p.t))
   if(k==='devolucao'&&p.t===20){this.som('ar',.71);this.efeito('areia',p.x,609,1.17)}
   if(k==='chuva'&&p.t===33)this.som('ar',1.38)
   if(p.t===a.inicio-6)this.som('ar',a.dano>15?1.03:1.53)
   if(p.t===a.inicio-4&&a.passo>80)this.efeito('areia',p.x-p.dir*70,609,.51)
   if(k!=='aereo')p.v*=.62
   if(k==='aereo'&&p.t>3&&p.y>0)p.vy=Math.min(-12,p.vy)
  }else if(k==='dash')p.v*=p.t<9?.992:.79
  else if(p.dur)p.v*=.73
  if(p.y>0||p.vy!==0){
   p.y+=p.vy;p.vy-=.94
   if(p.y<=0){p.y=0;p.vy=0;this.efeito('areia',p.x,608,.67)
    if(k==='pulo'){p.dir=Math.sign(o.x-p.x)||p.dir;this.mudar(p,'pouso',5)}
    if(['dano','quique','nocaute'].includes(k)){
     p.pousou=p.t+1;this.efeito('queda',p.x,609,1.3,p.dir);this.som('queda',1.4)
     if(k!=='nocaute')this.mudar(p,'caido',15)
    }
   }
  }
  p.x+=p.v+p.emp;p.emp*=.84
  if((p.x<120||p.x>1680)&&k==='dano'&&p.reacao==='forte'&&Math.abs(p.emp)>3){
   this.mudar(p,'quique',34);p.emp=p.dir*19;p.vy=10;p.y=Math.max(4,p.y)
   this.evento('quique',p,o);p.voo=this.voo(p);this.efeito('quique',p.x,390-p.y,1.4,p.dir);this.pausa=5;this.som('metal',.67)
  }
  p.x=limitar(p.x,120,1680)
  // A fase vem da distância percorrida, inclusive no freio e na marcha à ré.
  if((k==='base'||k==='dash')&&Math.abs(p.v)>1){
   p.passada+=(p.x-antes)*p.dir
   const n=Math.floor(p.passada/(k==='dash'?158:107))
   if(n!==p.passos)this.efeito('areia',p.x-49*Math.sign(p.v),609,.31)
   p.passos=n
  }else p.passada=p.passos=0
 }
 voo(p){return (p.vy+.47+Math.sqrt((p.vy+.47)**2+1.88*p.y))/.94}
 resolver(p,o){
  const k=p.estado,a=golpes[k]
  if(!a||p.t<a.inicio||p.t>a.fim||o.inv>0||['caido','levantar'].includes(o.estado))return
  const batida=a.batidas?.find(([t])=>t===p.t),final=p.t===a.fim,pega=k==='agarrao'
  if(a.batidas ? !batida : p.toque)return
  if(pega&&o.y)return
  const dx=(o.x-p.x)*p.dir,y=p.y+a.altura
  let alcance=k==='tarrafa'?242+337*curva((p.t-15)/8):k==='estoca'?331+134*curva((p.t-20)/6):a.alc
  if(k==='chuva'){
   alcance=(p.t-33)*53+122
   if(o.estado==='tarrafa'&&o.t>=8&&o.t<=28&&dx>0&&dx<alcance+380){
    p.toque=true;this.evento('captura',o,p)
    this.mudar(o,'devolucao',golpes.devolucao.total);o.v=0;o.emp=0
    this.mudar(p,'surpresa',79);p.v=0
    this.efeito('guarda',o.x+o.dir*230,385,1.13,o.dir)
    this.efeito('areia',o.x,608,.9);this.som('metal',1.24);this.pausa=3;return
   }
  }
  if(k==='devolucao')alcance=(p.t-52)*52+182
  if(k==='tarrafa'&&o.estado==='chuva'&&o.t>=14&&!o.toque)return
  if(dx<0||dx>alcance+1e-8||y<o.y+20||y>o.y+359)return
  const imp=p.dir,x=o.x-imp*Math.min(78,dx*.26),forte=a.peso==='forte'||a.peso==='super'
  const guarda=!pega&&['defesa','bloqueio'].includes(o.estado)&&(!a.nivel||o.abaixado===(a.nivel==='baixo'))
  const contra=!!golpes[o.estado]&&o.t<golpes[o.estado].inicio
  p.toque=true;p.distContato=dx
  p.ordem=a.batidas?a.batidas.indexOf(batida)+1:1
  const aparo={direto:'LeftHand',ganchoAlto:'LeftHand',estoca:'LeftHand',gancho:'LeftHand',ascensao:'LeftHand',salto:'LeftHand',astro:'LeftForeArm'}
  p.contato={osso:a.osso,alvo:guarda&&aparo[k]||a.alvo,t:p.t+1,defesa:guarda,noAr:o.y>0}
  o.atingidoPor=k;o.ordem=p.ordem;o.contra=false
  const base=batida?.[1]??a.dano
  if(guarda)o.guarda=Math.max(0,o.guarda-base*1.94)
  if(guarda&&o.guarda>0){
   this.evento('defesa',p,o);o.bloqueios++;this.carregar(o,5)
   this.mudar(o,'bloqueio',forte?14:9);o.emp=imp*(batida?4:forte?17:9);p.emp=-imp*4
   this.efeito('guarda',x,610-y,.7,imp,k);this.pausa=forte?5:3;this.som('metal',1.52);return
  }
  if(pega){
   p.preso=o;p.contraPega=contra;this.mudar(o,'agarrado',28);o.emp=o.v=0;o.dir=-imp
   this.pausa=4;this.som('ar',.9);return
  }
  this.acertar(p,o,base,contra,guarda,batida&&!final)
 }
 acertar(p,o,base,contra,quebra,parcial){
  const k=p.estado,a=golpes[k],imp=p.dir,dx=Math.abs(o.x-p.x),x=o.x-imp*Math.min(78,dx*.26)
  const forte=a.peso==='forte'||a.peso==='super',rede=k==='tarrafa'||k==='especial'&&parcial
  const ligou=['dano','agarrado','quebra','quique'].includes(o.estado)&&p.acertos>0&&this.tempo-p.ultima<46
  p.combo=ligou?p.combo+1:1;p.ultima=this.tempo;p.acertou=true;p.acertos++
  const dano=Math.round(base*(ligou&&!a.batidas ? .88 : 1)*(contra?1.32:1))
  o.vida=Math.max(0,o.vida-dano);o.brilho=10
  this.carregar(o,dano+4);if(!a.batidas)this.carregar(p,12+Math.floor(dano/2))
  this.evento(quebra?'quebra':'acerto',p,o,{dano,vida:o.vida,combo:p.combo,contra,super:!!a.batidas})
  o.atingidoPor=k;o.ordem=p.ordem;o.contra=contra;o.pousou=null
  const ar=o.y>0
  this.mudar(o,quebra?'quebra':'dano',quebra?47:a.stun+(contra?12:0))
  o.reacao=ar?'ar':a.nivel==='baixo'?'baixo':forte&&!parcial?'forte':parcial&&p.t%2?'baixo':'alto'
  if(quebra)o.guarda=49
  o.v=0;o.dir=-imp;o.emp=imp*(rede?-Math.max(0,dx-247)/5.9:parcial?2:a.emp/6)
  if(rede){p.preso=o;this.som('agua',1.35)}else p.preso=null
  if(parcial||quebra){o.vy=o.y=0}
  else if(a.eleva||ar)o.vy=Math.max(o.vy,Math.sqrt(1.88*(a.eleva||32)))
  this.pausa=parcial?4:({leve:4,medio:6,forte:9,super:12})[a.peso]
  if(contra){this.pausa+=3;this.lento=22;this.efeito('contra',x,610-p.y-a.altura,1.45,imp,k,!o.vida)}
  this.efeito('impacto',x,610-p.y-a.altura,parcial?.86:forte?1.35:.92,imp,k,!o.vida)
  if(k==='devolucao')this.som('queda',1.72)
  this.som('metal',forte?.78:1.14+this.rand()*.14)
  if(!o.vida){
   this.fase='ko';this.acabar=100;this.pausa=13;this.vencedor=p.id
   this.mudar(o,'nocaute',150);o.emp=imp*39;o.vy=15;p.preso=null
  }
  o.voo=o.vy>0?this.voo(o):0
 }
 avancar(){
  this.tick++
  this.fx=this.fx.filter(f=>this.tick-f.n<48)
  if(this.fase==='menu'||this.fase==='fim')return
  const j=this.j,d=this.d,ambos=[j,d]
  if(j.estado==='especial')j.alvo=d.x
  if(this.entrada){this.entrada--;for(const p of ambos){p.t++;if(!this.entrada)this.mudar(p,'base')}return}
  if(this.clarao){if(++this.clarao.t>=39)this.clarao=null;return}
  if(this.pausa){this.pausa--;return}
  if(this.lento&&--this.lento%2)return
  if(this.fase==='luta'){
   this.tempo++
   this.moverJogador();if(!this.clarao)this.pensar()
   if(this.clarao)return
  }else if(--this.acabar<=0){this.fase='fim';return}
  this.passo(j,d);this.passo(d,j)
  if(this.fase==='luta'){
    let dx=d.x-j.x,dir=Math.sign(dx)||j.dir
    const espaco=223*(1-curva(Math.max(j.y,d.y)/128))
    if(Math.abs(dx)<espaco&&d.estado!=='agarrado'){
     let meio=limitar((d.x+j.x)/2,232,1568)
     j.x=meio-dir*espaco/2;d.x=meio+dir*espaco/2
    }else if(Math.abs(dx)>897){
     let meio=(j.x+d.x)/2;j.x=meio-dir*448.5;d.x=meio+dir*448.5
    }
    if(j.estado==='agarrao'&&j.preso===d&&d.estado==='agarrado'){
     d.x=j.x+j.dir*(224-190*curva((j.t-12)/4)+171*curva((j.t-20)/4))
     if(j.t===24){
      d.y=186;j.contato.t=j.t+1;j.contato.alvo='LeftUpLeg'
      this.acertar(j,d,golpes.agarrao.dano,j.contraPega,false,false)
     }
    }
    this.resolver(j,d)
    if(this.fase==='luta')this.resolver(d,j)
    if(this.tempo>=3600){this.fase='ko';this.vencedor=j.vida===d.vida?'':j.vida>d.vida?'j':'d';this.acabar=45}
  }
  for(let p of ambos){
    p.t++
    if(p.vida<p.resto&&p.brilho<=0)p.resto=Math.max(p.vida,p.resto-.75)
    if(p.dur&&p.t>=p.dur){
     if(golpes[p.estado]&&!p.toque)this.evento('errou',p,p===j?d:j)
     if(p.id==='d')this.decisao=this.tempo+6+Math.floor(this.rand()*16)
     if(p.estado==='caido')this.mudar(p,'levantar',14)
     else if(p.estado==='dano'&&p.y)p.dur++
     else this.mudar(p,p.y?'pulo':'base')
    }
    if(this.fase==='ko'){
     p.v*=.72
     if(this.acabar<=46&&p.id===this.vencedor&&p.estado!=='vitoria'&&!p.y)this.mudar(p,'vitoria')
    }
  }
  const dist=Math.abs(j.x-d.x)
  this.camera+=((j.x+d.x)/2-this.camera)*.16
  let zoom=1.11-.14*curva((dist-305)/565)-.13*curva(Math.max(j.y,d.y)/150)
  this.zoom+=(zoom-this.zoom)*.15
  this.alt+=(Math.max(j.y,d.y)*.36-this.alt)*.21
 }
}
