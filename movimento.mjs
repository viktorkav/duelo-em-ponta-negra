// node movimento.mjs. A lupa troca o enquadramento, mantendo modelos,
// materiais, adereços, poses e o relógio da simulação de 60 Hz.
import fs from 'node:fs'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {createCanvas} from '@napi-rs/canvas'
import {golpes} from './sim.mjs'
const piloto=process.argv.includes('tarrafa')?'tarrafa-'+(process.env.TARRAFA||'a'):null
const pasta=piloto?'provas/r04-piloto':'ciclo/provas/'+(process.env.RODADA||'r04'),temp=piloto?pasta:'provas/r03-b'
for(const d of [pasta,temp])fs.mkdirSync(d,{recursive:true})
const rotulos={direto:'Direto',ganchoAlto:'Gancho alto',baixo:'Soco baixo',rasteira:'Rasteira',tarrafa:'Tarrafa',salto:'Chute saltado',aereo:'Chute aéreo',agarrao:'Agarrão',especial:'Rede de Arrasto',devolucao:'Devolução',estoca:'Estocada',gancho:'Gancho',varrida:'Varrida',astro:'Astro',ascensao:'Ascensão',cometa:'Estrela-Guia',chuva:'Chuva de estrelas'}
function sequencia(id,maos){
 const j=id==='j',nome=j?'Pescador':'Melchior'
 const lista=[]
 const trecho=(estado,n,rotulo,extra={})=>lista.push({id,estado,n,rotulo:nome+' · '+rotulo,...extra})
 if(!maos)trecho('entrada',90,'Entrada')
 trecho('base',maos?35:88,'Guarda')
 if(!maos){
  trecho('base',63,'Avanço',{vel:5.4});trecho('base',15,'Freio')
  trecho('base',63,'Recuo',{vel:-5.4});trecho('dash',15,'Corrida',{vel:18})
  trecho('pulo',36,'Pulo');trecho('pouso',5,'Pouso');trecho('agachado',26,'Agachado',{abaixado:true})
 }
 trecho('defesa',27,'Defesa')
 for(let ordem=1;ordem<=4;ordem++)trecho('bloqueio',12,'Bloqueio '+ordem,{golpe:j?'cometa':'especial',ordem})
 if(!maos)trecho('quebra',47,'Quebra de guarda')
 for(const [k,a] of Object.entries(golpes))if(a.dono===id){
  if(maos&&!['direto','tarrafa','rasteira','agarrao','especial','estoca','varrida','cometa'].includes(k))continue
  trecho('base',10,'Guarda');trecho(k,a.total,rotulos[k])
 }
 if(!j)trecho('agarrado',20,'Agarrado')
 if(!maos){
  trecho('surpresa',38,'Surpresa')
  for(const [k,a] of Object.entries(golpes))if(a.dono!==id){
   trecho('base',10,'Guarda')
   const vezes=a.batidas?.length||1
   for(let ordem=1;ordem<=vezes;ordem++){
    const voo=ordem===vezes&&a.eleva?Math.round(2*Math.sqrt(1.88*a.eleva)/.94):0
    trecho('dano',voo||(ordem===vezes?a.stun:10),'Reação · '+rotulos[k]+(vezes>1?' '+ordem:''),{golpe:k,ordem,voo})
    if(voo){trecho('caido',15,'Queda');trecho('levantar',14,'Levantar')}
   }
  }
  trecho('dano',34,'Contra-golpe',{golpe:j?'estoca':'direto',contra:true})
  trecho('quique',22,'Choque no canto',{voo:22,golpe:j?'astro':'devolucao'})
 }
 trecho('caido',15,'Caído');trecho('levantar',14,'Levantar')
 trecho('base',14,'Guarda')
 trecho('nocaute',maos?25:76,'Nocaute',{voo:33,golpe:j?'cometa':'especial',ordem:4})
 trecho('base',18,'Guarda');trecho('vitoria',maos?35:63,'Vitória')
 return lista
}
const codigo=fs.readFileSync('arena.mjs','utf8').replace('const some=so',`lente.left=-.64;lente.right=.64;lente.zoom=.36/window.raio;lente.updateProjectionMatrix()
 const some=so`).replace('const some=so===',`const some=so==='dupla'?{}:so===`).replace('lente.position.copy(ponto).addScaledVector(V(...dir).normalize(),1.2)','lente.position.copy(ponto).addScaledVector(V(...dir).normalize(),3.1)')
const fonte=await build({stdin:{contents:codigo,resolveDir:process.cwd()},bundle:true,write:false,minify:true})
if(!process.argv.includes('comprimir')){
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
try{
 const pg=await nav.newPage({viewport:{width:1280,height:720}})
 await pg.addInitScript(()=>window.captura=true)
 await pg.goto(pathToFileURL(process.cwd()+'/Duelo-em-Ponta-Negra.html').href)
 await pg.waitForFunction('window.arenaPronta',null,{timeout:60000})
 await pg.addScriptTag({content:fonte.outputFiles[0].text})
 await pg.evaluate(async()=>{
  film.pause();cinema=true
  const R=await iniciarArena(file)
  const cv=document.createElement('canvas');cv.width=1280;cv.height=720
  const ctx=cv.getContext('2d')
  const G=new Luta(()=>{},()=>.5,false);G.iniciar()
  window.seq=({id,estado:k,n,rotulo,vel=0,voo=0,ordem=1,golpe,abaixado=false,contra=false},i,maos)=>{
   const p=G[id],o=id==='j'?G.d:G.j
   const dupla=k==='agarrado'||k==='agarrao'
   if(!i){
    G.mudar(p,k,n);G.mudar(o,'base')
    Object.assign(o,{v:0,vy:0,y:0,passada:0})
    p.x=id==='j'?450:1350;o.x=p.x+p.dir*2450;p.passada=0
    Object.assign(p,{atingidoPor:golpe,ordem,voo,contra,abaixado,pousou:null,v:vel*p.dir})
   }
   p.x+=p.v;p.passada+=vel
   p.t=k==='piloto'?i-1:k==='levantar'?i:i+1
   p.y=voo?Math.max(0,.47*i*(voo-i)):k==='pulo'?.47*i*(36-i):k==='aereo'?Math.max(0,96-i*7):k==='agarrado'?184*Math.min(1,Math.max(0,(i-3)/6)):0
   if(k==='nocaute'&&i>=voo)p.pousou=voo
   p.vy=k==='pulo'?17-i*.94:0
   if(dupla){
    const {j,d}=G,t=k==='agarrado'?i+7:i+1
    j.x=710;d.x=933
    j.estado='agarrao';j.t=t;j.dur=45
    d.y=0
    if(t>=7&&t<=25){
     j.preso=d;j.contato={t:7,osso:'RightHandMiddle1',alvo:'Spine1'}
     d.estado='agarrado';d.t=t-6;d.dur=28
    }else if(t>25){
     j.preso=null;j.contato=null;j.acertou=true
     d.estado='dano';d.t=t-24;d.atingidoPor='agarrao';d.voo=36;d.dur=36
     d.y=Math.max(0,186+9*d.t-.47*d.t*d.t);d.x=927+14*d.t
    }
   }
   if(k==='piloto'){
    if(i===0){
     G.mudar(p,'base');p.x=800;o.x=3000
     for(let j=0;j<12;j++){G.tick++;R(G)}
     G.atacar(p,'tarrafa',o)
    }else{
     G.passo(p,o);p.t=i
     if(i===48)G.mudar(p,'base')
    }
    rotulo+=' · '+String(i).padStart(2,'0')
   }
   G.tick++;R(G)
   const a=R.atores[id],pos=k=>a.all[k].getWorldPosition(a.all.Hips.position.clone())
   const h=pos('Hips')
   if(maos){
    window.raio=.29
    for(const [m,lado] of ['Right','Left'].entries()){
     const ponto=pos(lado+'Hand').lerp(pos(lado+'HandMiddle1'),.81)
     const img=R.lupa(ponto,[p.dir*.5,k==='agarrado'?-1.5:.18,(m?-1:1)*p.dir],id)
     ctx.drawImage(img,480,0,960,1080,m*640,0,640,720)
     ctx.fillStyle='#151525';ctx.fillRect(m*640,666,156,54);ctx.fillStyle='white';ctx.font='26px Arial'
     ctx.fillText(m?'Esquerda':'Direita',m*640+18,700)
    }
   }else{
    const alto=['cometa','especial','devolucao','ascensao','vitoria','entrada','salto'].includes(k)
    const altura=Math.max(pos('Head').y+.47,pos('RightHand').y+(id==='d'?.89:.32),pos('LeftHand').y+.32)
    const piso=Math.min(0,...['RightToeBase','LeftToeBase','RightHand','LeftHand','Head'].map(n=>pos(n).y-.21))
    const raio=alto?1.56:id==='d'?1.4:1.29
    const ideal=Math.max(raio,(altura-piso)/2+.04)
    window.raio=i?Math.max(ideal,window.raio-.014):ideal
    h.x=(p.x-900)/170
    h.y=piso+window.raio-.04
    if(k==='piloto'){window.raio=1.88;h.set((800-900)/170+1.49,1.44,0)}
    if(dupla){
     window.raio=1.66;h.x=-.61;h.y=1.49
    }
    const img=R.lupa(h,[0,.055,1],dupla?'dupla':id)
    ctx.drawImage(img,0,0,1280,720)
   }
   ctx.font='bold 25px Arial';ctx.fillStyle='#151525';ctx.fillRect(0,0,ctx.measureText(rotulo).width+49,53)
   ctx.fillStyle='white';ctx.fillText(rotulo,22,35)
   return cv.toDataURL('image/jpeg',.91).split(',')[1]
  }
 })
 const gravar=async(nome,lista)=>{
  const proc=spawn('ffmpeg',['-v','error','-y','-f','mjpeg','-framerate','60','-i','pipe:0','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-crf','17',nome],{stdio:['pipe','ignore','inherit']})
  for(const trecho of lista)for(let i=0;i<trecho.n;i++){
   const foto=await pg.evaluate(a=>window.seq(...a),[trecho,i,nome.endsWith('-maos.mp4')])
   if(!proc.stdin.write(Buffer.from(foto,'base64')))await once(proc.stdin,'drain')
  }
  proc.stdin.end();if(await once(proc,'close').then(([c])=>c))throw Error(nome)
 }
 if(piloto)await gravar(temp+'/original-'+piloto+'.mp4',[{id:'j',estado:'piloto',n:49,rotulo:'Pescador · Tarrafa'}])
 else for(const [nome,ids] of [['pescador',['j']],['melchior',['d']],['maos',['j','d']]]){
  const lista=ids.flatMap(id=>sequencia(id,nome==='maos')),bruto=temp+'/original-'+nome+'.mp4'
  fs.writeFileSync(temp+'/tempos-'+nome+'.json',JSON.stringify(lista,null,1))
  console.log(nome,lista.reduce((n,x)=>x.n+n,0),'quadros')
  await gravar(bruto,lista)
 }
}finally{await nav.close()}
}
const plate=createCanvas(135,53),ctx=plate.getContext('2d')
for(const v of [100,25]){
 ctx.fillStyle='#151525';ctx.fillRect(0,0,135,53);ctx.fillStyle='#ffd063';ctx.font='bold 26px Arial'
 ctx.fillText(v+'%',35,35);fs.writeFileSync(temp+'/'+v+'.png',plate.toBuffer('image/png'))
}
for(const nome of piloto?[piloto]:['pescador','melchior','maos'])for(const w of piloto?[1280]:[1280,960]){
 const saida=pasta+(piloto?'/':'/movimento-')+nome+(w===960?'-960':'')+'.mp4'
 let crf=piloto?16:w===960?(nome==='pescador'?34:nome==='melchior'?36:43):(nome==='pescador'?26:nome==='melchior'?29:31)
 for(;crf<=47;){
  const graph='[0:v]split=2[a][b];[a][1:v]overlay=W-w:0[normal];[b][2:v]overlay=W-w:0,setpts=4*PTS[lento];[normal][lento]concat=n=2:v=1:a=0,scale='+w+':-2,format=yuv420p[v]'
  execFileSync('ffmpeg',['-v','error','-y','-i',temp+'/original-'+nome+'.mp4','-i',temp+'/100.png','-i',temp+'/25.png','-filter_complex',graph,'-map','[v]','-c:v','libx264','-crf',String(crf),'-preset','fast','-fps_mode','vfr','-movflags','+faststart',saida])
  const tam=fs.statSync(saida).size
  console.log(saida,crf,tam)
  const teto=w===960?4620000:17990000
  if(tam<teto)break
  crf+=Math.max(1,Math.ceil(Math.log(tam/teto)*8.3))
 }
}

if(piloto){
 const quadros=[0,3,7,10,12,14,16,20,26,32,40,48]
 const escolha=quadros.map(n=>'eq(n,'+n+')').join('+')
 execFileSync('ffmpeg',['-y','-v','error','-i',temp+'/original-'+piloto+'.mp4','-vf',"select='"+escolha+"',scale=768:432,tile=3x4",'-frames:v','1','-q:v','2',pasta+'/'+piloto+'.jpg'])
}
