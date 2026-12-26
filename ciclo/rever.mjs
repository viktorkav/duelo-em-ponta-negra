// Captura todos os ticks, inclusive pausa de impacto. Não há interpolação.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import {confronto} from '../confronto.mjs'
import {partida} from '../sim.mjs'
const dir=process.argv[2]||'ciclo/provas/confronto',rodadas=(process.env.RODADAS||'1 2').split(' ').map(Number)
fs.mkdirSync(dir,{recursive:true})
const nav=await chromium.launch({headless:true,args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})
const erros=[]
try{
 for(const r of rodadas){
 const p=await nav.newPage({viewport:{width:1920,height:1080}})
 p.on('pageerror',e=>erros.push(e.message.slice(0,300)))
 await p.addInitScript(()=>window.captura=true)
 await p.goto(pathToFileURL(process.cwd()+'/Duelo-em-Ponta-Negra.html').href)
 await p.waitForFunction('window.arenaPronta',null,{timeout:60000})
 await p.evaluate('film.pause();cinema=true')
 await p.addScriptTag({content:'window.L=('+ (r?confronto:partida).toString()+')('+(r||32992)+',()=>{})'})
 const amostra=!!process.env.FOTOS,selecionados=process.env.FOTOS?.split(',').map(Number)
 const ff=amostra?null:spawn('ffmpeg',['-v','error','-y','-framerate','15','-f','mjpeg','-i','pipe:0','-vf','scale=1920:1080:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-threads','6','-preset','veryfast','-crf','14','-g','30','-movflags','faststart',dir+'/round-'+r+'.mp4'],{stdio:['pipe','inherit','inherit']})
 const dados=[]
 do{
 const lote=await p.evaluate(async({r,selecionados})=>{
  const out=[],G=L.game
  for(let i=0;i<12&&G.fase!=='fim';i++){
   L.jogar()
   const n=G.tick-1,ver=!selecionados||selecionados.includes(n)
   // A tarrafa depende do histórico de desenho desde o início da luta.
   // Ao pedir fotos isoladas, pular só a codificação das demais.
   pintar(g,im,G,true)
   const {j,d}=G
   if(ver&&r){
    // Referência discreta para citar um quadro sem encobrir os pés ou as mãos.
    g.save();g.setTransform(1,0,0,1,0,0)
    g.fillStyle='rgba(11,10,36,.82)';g.fillRect(30,1007,254,46)
    g.fillStyle='#ffca3d';g.fillRect(30,1007,5,46)
    g.font='25px Barra';g.textBaseline='middle';g.textAlign='left'
    g.fillText('ROUND '+r,49,1030)
    g.fillStyle='#fff8e4';g.fillText('QUADRO '+String(n+1).padStart(4,'0'),144,1030)
    g.restore()
   }
   const img=ver?await new Promise(ok=>g.canvas.toBlob(b=>{const f=new FileReader;f.onload=()=>ok(f.result.split(',')[1]);f.readAsDataURL(b)},'image/jpeg',.974)):null
   out.push({img,e:[n,j.estado,j.t,d.estado,d.t,G.fase]})
  }
  return out
 },{r,selecionados})
 if(!lote.length)break
 for(const {img,e} of lote){
  dados.push(e)
  if(img){
   const b=Buffer.from(img,'base64')
   if(amostra)fs.writeFileSync(dir+'/r'+r+'-'+e[0]+'.jpg',b)
   else if(!ff.stdin.write(b))await once(ff.stdin,'drain')
  }
 }
 if(amostra&&dados.length>Math.max(...selecionados))break
 if(dados.length%300===0)console.log(r,dados.length)
 }while(dados.length<2400)
 if(ff){
  ff.stdin.end();if((await once(ff,'close'))[0])throw Error('ffmpeg')
  if(dados.at(-1).at(-1)!=='fim')throw Error('Confronto incompleto')
  fs.writeFileSync(dir+'/round-'+r+'.json',JSON.stringify(dados))
 }
 console.log('Round',r,dados.length)
 await p.close()
 }
 if(erros.length)throw Error(erros.join('\n'))
}finally{await nav.close()}
