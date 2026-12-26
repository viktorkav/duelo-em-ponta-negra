// Provas do ciclo. Uso: node provas.mjs <luta|galeria|maos|desempenho> <pasta> [html]
// luta: partida do robô inteira em 1080p60 (luta.mp4), partida.json, rajadas de 12 quadros por golpe que acertou e quadros cheios.
// galeria: cada golpe de cada lutador isolado, oito instantes por linha.
// maos: giro da palma e desvio do punho por quadro (maos.json) e folha de closes das quatro mãos (maos-N.jpg).
// desempenho: custo real de cada quadro na GPU, com leitura síncrona.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import path from 'node:path'
import {partida} from './sim.mjs'
const [modo,dir,html='Duelo-em-Ponta-Negra.html']=process.argv.slice(2)
const semente=Number(process.env.SEMENTE||JSON.parse(fs.existsSync('demo.json')?fs.readFileSync('demo.json','utf8'):'{"semente":6438}').semente)
fs.mkdirSync(dir,{recursive:true})
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const erros=[],FONTE='/System/Library/Fonts/Supplemental/Arial.ttf'
try{
 const p=await nav.newPage({viewport:{width:1920,height:1080}})
 p.on('pageerror',e=>erros.push(e.message.slice(0,300)))
 p.on('console',e=>{if(e.type()==='error')erros.push(e.text().slice(0,300))})
 await p.addInitScript(()=>window.captura=true)
 await p.goto(pathToFileURL(path.resolve(html)).href)
 await p.waitForFunction('window.arenaPronta',null,{timeout:60000})
 if(!await p.evaluate('film.pause();cinema=true;typeof window.renderArena==="function"'))throw Error('Sem WebGL')
 await p.addScriptTag({content:'window.partida='+partida.toString()+`
 window.quadro=(q=.93)=>new Promise(r=>g.canvas.toBlob(b=>{const f=new FileReader;f.onload=()=>r(f.result.split(',')[1]);f.readAsDataURL(b)},'image/jpeg',q))`})
 const tam=await p.evaluate('[g.canvas.width,g.canvas.height,renderArena.fundo.width,renderArena.fundo.height]')
 if(modo==='luta'){
  await p.evaluate(s=>{window.evt=[];window.L=partida(s,(id,r,...x)=>evt.push([L.game.tick*1000/60,id,r,...x]));window.n=0;window.resto=0},semente)
  const ff=spawn('ffmpeg',['-v','error','-y','-framerate','60','-f','mjpeg','-i','pipe:0','-vf','scale=1920:1080:flags=lanczos:out_range=tv,format=yuv420p','-c:v','h264_videotoolbox','-b:v','28M','-movflags','faststart',dir+'/luta.mp4'],{stdio:['pipe','inherit','inherit']})
  const estados=[]
  for(let fim=false;!fim&&estados.length<2400;){
   const lote=await p.evaluate(async()=>{
    const out=[]
    for(let k=0;k<12;k++){
     if(L.game.fase==='fim'&&++resto>60)return {out,fim:true}
     L.jogar();pintar(g,im,L.game)
     const {j,d,fase,tick,pausa}=L.game
     out.push({img:await quadro(),e:[tick,fase,j.estado,j.t,d.estado,d.t,pausa]})
    }
    return {out,fim:false}
   })
   for(const q of lote.out){estados.push(q.e);if(!ff.stdin.write(Buffer.from(q.img,'base64')))await once(ff.stdin,'drain')}
   fim=lote.fim
  }
  ff.stdin.end();await once(ff,'close')
  const info=await p.evaluate('({registro:L.game.registro,vencedor:L.game.vencedor,evt})')
  fs.writeFileSync(dir+'/partida.json',JSON.stringify({semente,tam,i:estados.length,estados,...info},null,1))
  // Rajadas: 12 quadros seguidos em volta do primeiro acerto de cada golpe.
  const vistos=new Set,trechos=[]
  for(const r of info.registro)if(['acerto','quebra','captura','defesa'].includes(r.tipo)){
   const nome=r.tipo==='acerto'?r.quem+'-'+r.acao:r.tipo
   if(vistos.has(nome))continue
   vistos.add(nome);const i=estados.findIndex(e=>e[0]===r.t);if(i>=0)trechos.push([nome,Math.max(0,i-5)])
  }
  const ko=estados.findIndex(e=>e[1]==='ko');if(ko>=0)trechos.push(['nocaute',ko+8])
  const tirar=(args)=>new Promise((ok,no)=>spawn('ffmpeg',['-v','error','-y',...args],{stdio:'inherit'}).on('close',c=>c?no(Error('ffmpeg '+c)):ok()))
  const v=dir+'/luta.mp4'
  const tarefas=trechos.map(([n,i])=>['-ss',String(i/60),'-i',v,'-vf',(n==='nocaute'?'fps=15,':'')+'scale=640:-1,tile=4x3','-frames:v','1','-q:v','3',dir+'/rajada-'+n+'.jpg'])
  tarefas.push(['-i',v,'-vf','fps=2,scale=480:-1,tile=5x8','-frames:v','1','-q:v','3',dir+'/geral.jpg'])
  for(const [n,i] of [['parado',12],...trechos.map(([n,i])=>[n,i+7])])tarefas.push(['-ss',String(i/60),'-i',v,'-frames:v','1','-q:v','2',dir+'/cheio-'+n+'.jpg'])
  while(tarefas.length)await Promise.all(tarefas.splice(0,6).map(tirar))
  console.log('luta',estados.length,'quadros',tam.join('x'),'vencedor',info.vencedor,[...vistos].join(' '))
 }else if(modo==='galeria'){
  const donos={chuva:'d',estoca:'d',astro:'d',gancho:'d'}
  const lista=await p.evaluate(d=>Object.entries(golpes).map(([k,a])=>[k,a.dono||d[k]||'j',a.inicio,a.fim,a.total,a.alc]),donos)
  const linhas={j:[],d:[]}
  for(const [k,dono,ini,fim,total,alc] of lista){
   const ts=[Math.round(ini*.35),Math.max(1,ini-4),ini-1,ini+1,ini+3,fim+2,Math.round((fim+total)/2),total-3]
   const qs=await p.evaluate(async([k,dono,ts,alc])=>{
    const G=new Luta(()=>{},()=>.5,false);G.iniciar();const p=G[dono],o=G[dono==='j'?'d':'j']
    const dist=Math.min(alc-25,430),m=900,s=dono==='j'?1:-1
    p.x=m-s*dist/2;o.x=m+s*dist/2
    if(k.startsWith('aereo')){p.y=90;p.vy=3}
    for(let i=0;i<24;i++){if(k.startsWith('aereo')){p.y=90;p.vy=3}G.avancar();pintar(g,im,G)}
    G.atacar(p,k,o)
    const fora=[];let guarda=0
    for(const t of ts){while(p.estado===k&&p.t<t&&guarda++<400){G.avancar();pintar(g,im,G)}pintar(g,im,G);fora.push(await quadro(.9))}
    return fora
   },[k,dono,ts,alc])
   const fs8=qs.map((b,i)=>{const f=`${dir}/.g-${k}-${i}.jpg`;fs.writeFileSync(f,Buffer.from(b,'base64'));return f})
   const linha=`${dir}/.linha-${k}.jpg`
   execFileSync('magick',['montage',...fs8,'-font',FONTE,'-tile','4x2','-geometry','640x360+2+2','-background','#111',linha])
   execFileSync('magick',[linha,'-font',FONTE,'-background','#111','-fill','white','-pointsize','30','-gravity','north','-splice','0x44','-annotate','+0+6',k+' · quadros '+ts.join(', '),linha])
   fs8.forEach(f=>fs.unlinkSync(f));linhas[dono].push(linha)
  }
  for(const d of ['j','d'])for(let i=0;i<linhas[d].length;i+=3){
   execFileSync('magick',[...linhas[d].slice(i,i+3),'-append','-quality','88',`${dir}/galeria-${d==='j'?'pescador':'melchior'}-${i/3+1}.jpg`])
  }
  Object.values(linhas).flat().forEach(f=>fs.unlinkSync(f))
  console.log('galeria',lista.length,'golpes')
 }else if(modo==='maos'){
  const r=await p.evaluate(async s=>{
   const L=partida(s,()=>{}),ult={},med=[],vistos=new Set,fotos=[]
   const lado=300,c=document.createElement('canvas');c.width=8*lado;c.height=lado+26
   const x=c.getContext('2d')
   for(let n=0;L.game.fase!=='fim'&&n<2400;n++){
    L.jogar();pintar(g,im,L.game)
    const item={tick:L.game.tick},A=renderArena.atores
    const pts=[]
    for(const id of ['j','d'])for(const side of ['Right','Left']){
     const all=A[id].all,pos=k=>all[k].getWorldPosition(all.Hips.position.clone())
     const w=pos(side+'Hand'),m=pos(side+'HandMiddle1'),f=m.clone().sub(w).normalize(),arm=w.clone().sub(pos(side+'ForeArm')).normalize()
     const pal=pos(side+'HandIndex1').sub(pos(side+'HandPinky1')).normalize().cross(f).normalize().applyQuaternion(A[id].actor.quaternion.clone().invert())
     const k=id+side[0];item[k]=[arm.angleTo(f),ult[k]?pal.angleTo(ult[k]):0].map(v=>Math.round(v*1800/Math.PI)/10);ult[k]=pal
     pts.push([id,m.lerp(w,.32),side])
    }
    med.push(item)
    const {j,d}=L.game,ch=(golpes[j.estado]?'j-'+j.estado+(j.t===golpes[j.estado].inicio?'':'?'):golpes[d.estado]?'d-'+d.estado+(d.t===golpes[d.estado].inicio?'':'?'):['defesa','base','nocaute'].includes(j.estado)&&j.t>6?'j-'+j.estado:'?')
    if(!ch.includes('?')&&!vistos.has(ch)){
     vistos.add(ch);x.fillStyle='#111';x.fillRect(0,0,c.width,c.height)
     pts.forEach(([id,pt,side],i)=>{
      const s=side==='Right'?-1:1
      for(const [q,dir] of [[0,[0,.08,1]],[1,[s,.25,.35]]]){
       const tela=renderArena.lupa(pt,dir,id),mn=Math.min(tela.width,tela.height)
       x.drawImage(tela,(tela.width-mn)/2,(tela.height-mn)/2,mn,mn,(i*2+q)*lado,26,lado,lado)
      }
      x.fillStyle='#fff';x.font='bold 19px Arial';x.fillText(ch+' · '+(id==='j'?'Pescador':'Melchior')+' '+(side==='Right'?'direita':'esquerda'),i*2*lado+6,20)
     })
     fotos.push(c.toDataURL('image/jpeg',.9).split(',')[1])
    }
   }
   return {med,fotos}
  },semente)
  const max=i=>['jR','jL','dR','dL'].map(k=>r.med.reduce((a,m)=>m[k][i]>a[1]?[k,m[k][i],m.tick]:a,[k,0,0])).sort((a,b)=>b[1]-a[1])[0]
  fs.writeFileSync(dir+'/maos.json',JSON.stringify({desvio:max(0),giro:max(1)}))
  const fx=r.fotos.map((b,i)=>{const f=`${dir}/.m-${i}.jpg`;fs.writeFileSync(f,Buffer.from(b,'base64'));return f})
  for(let i=0;i<fx.length;i+=6)execFileSync('magick',[...fx.slice(i,i+6),'-append','-quality','88',`${dir}/maos-${i/6+1}.jpg`])
  fx.forEach(f=>fs.unlinkSync(f))
  console.log('maos',JSON.stringify({desvio:max(0),giro:max(1)}),fx.length,'poses')
 }else{
  const r=await p.evaluate(async s=>{
   const gl=renderArena.fundo.getContext('webgl2'),px=new Uint8Array(4),ms=[]
   const L=partida(s,()=>{});let n=0
   while(L.game.fase!=='fim'&&n<2400){
    const a=performance.now();L.jogar();pintar(g,im,L.game)
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);g.getImageData(0,0,1,1)
    ms.push(performance.now()-a);if(++n%30===0)await new Promise(requestAnimationFrame)
   }
   const o=ms.slice(5).sort((a,b)=>a-b),q=v=>+o[Math.floor(v*(o.length-1))].toFixed(2)
   return {quadros:n,mediana:q(.5),p95:q(.95),p99:q(.99),maximo:q(1),acima16:o.filter(v=>v>16.7).length}
  },semente)
  fs.writeFileSync(dir+'/desempenho.json',JSON.stringify({...r,tam},null,1))
  console.log('desempenho',JSON.stringify(r),tam.join('x'))
 }
 fs.writeFileSync(dir+'/erros-'+modo+'.json',JSON.stringify(erros))
 if(erros.length){console.error(modo,'erros:',erros.slice(0,4));process.exitCode=1}
}finally{await nav.close()}
