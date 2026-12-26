// node mixar.mjs sintetizar   · gera os dezesseis sons de jogo, PCM mono.
// node mixar.mjs [pasta]      · junta o vídeo da prova e os eventos registrados no motor.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const hz=44100,tau=2*Math.PI
function sintetizar(){
 let estado=271828
 const ruído=()=>2*(estado=estado*16807%2147483647)/2147483647-1
 function som(nome,dur,pico,desenho){
  const n=Math.round(dur*hz),a=new Float32Array(n)
  // Oscilador com queda exponencial, ataque rápido e cauda independente.
  function pulso(inicio,volume,f0,f1,cauda,queda=.024){
   let fase=0
   for(let i=Math.round(inicio*hz),j=0;i<n;i++,j++){
    const t=j/hz
    fase+=tau/hz*(f1+(f0-f1)*Math.exp(-t/queda))
    a[i]+=volume*Math.sin(fase)*Math.exp(-t/cauda)*Math.min(1,j/31)
   }
  }
  // Duas frequências de corte separam o baque grave, a areia e o ruído de ar.
  function vento(inicio,volume,baixo,alto,ataque,cauda){
   let x=0,y=0
   const l=1-Math.exp(-tau*baixo/hz),h=1-Math.exp(-tau*alto/hz)
   for(let i=Math.round(inicio*hz),j=0;i<n;i++,j++){
    let t=j/hz,z=ruído()
    x+=l*(z-x);y+=h*(z-y)
    a[i]+=volume*(y-x)*Math.min(1,t/ataque)*Math.exp(-Math.max(0,t-ataque)/cauda)
   }
  }
  desenho(pulso,vento,a)
  const b=Buffer.alloc(44+n*2)
  b.write('RIFF');b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16)
  b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(hz,24);b.writeUInt32LE(hz*2,28)
  b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40)
  let max=0
  for(let i=0;i<n;i++){a[i]=Math.tanh(a[i])*Math.min(1,(n-i)/530,i/25);max=Math.max(max,Math.abs(a[i]))}
  for(let i=0;i<n;i++)b.writeInt16LE(Math.round(32766*pico*a[i]/max),44+2*i)
  fs.writeFileSync('jogo/'+nome+'.wav',b)
 }
 for(const [i,k] of ['leve','medio','forte'].entries()){
  som(k,.21+i*.15,.36+.07*i,(p,v)=>{
   v(0,1.2,950,11700,.001,.009+i*.003)
   p(.002,.8,369-i*55,94-i*22,.043+.024*i)
   v(.009,2.1,123,1470,.004,.018+.022*i)
   if(i)p(.024,.33,151,57,.055*i,.01)
   if(i===2)v(.056,1.8,33,273,.012,.098)
  })
 }
 som('guarda',.49,.41,(p,v)=>{
  v(0,1.3,1330,15600,.001,.019)
  for(let i of [687,1128,2046,3417])p(0,.22,i*1.03,i,.08)
 })
 som('contra',.74,.46,(p,v)=>{
  p(.002,.88,743,78,.119,.015);v(.012,1.2,55,1450,.022,.114)
  p(.09,.42,110,43,.169);v(.085,.6,2900,9000,.003,.055)
 })
 som('rede',.6,.36,(p,v)=>{
  v(0,1.2,101,1605,.102,.062);v(.04,.48,2330,8300,.072,.085)
  for(let i=0;i<8;i++)p(.08+.018*i,.26,520+120*ruído(),134,.02,.013)
 })
 som('estrela',.77,.29,(p,v)=>{
  v(0,.26,2543,15000,.009,.063)
  for(let f of [1254,2011,3371,4216])p(.013,.14,f*1.13,f,.147,.005)
 })
 for(const passo of [true,false])som(passo?'passos':'areia',passo?.19:.4,passo?.18:.24,(p,v)=>{
  v(0,.75,140,3800,.016,passo?.025:.072)
  v(.04,.5,1280,10240,.015,passo?.022:.09)
  if(passo)p(.003,.13,112,63,.034)
 })
 som('especial',1.03,.44,(p,v)=>{
  v(0,1.2,75,640,.27,.086);p(0,.16,68,423,.245,.33)
  v(.274,.52,1560,10900,.007,.076);p(.28,.69,239,44,.16)
 })
 som('nocaute',1.31,.47,(p,v)=>{
  p(0,.9,160,39,.217);v(.01,1.58,30,820,.022,.14)
  v(.17,1.17,42,613,.07,.2);p(.21,.38,80,49,.21)
 })
 som('mar',12,.28,(p,v,a)=>{
  v(0,1.2,86,1470,.25,1000);v(0,.25,3900,9300,.22,1000)
  for(let i=0;i<a.length;i++){
   const ang=tau*i/a.length
   a[i]*=(.54+.31*Math.sin(2*ang)+.14*Math.sin(5*ang))*Math.min(1,(a.length-i)/11025)
  }
 })
 // Respingo: a lâmina d'água abre, estala e devolve gotas.
 som('agua',.84,.39,(p,v)=>{
  v(0,.7,60,900,.004,.03);v(.045,1.9,850,2300,.022,.036)
  v(.09,.42,2600,10500,.02,.075);v(.2,.12,1900,8200,.05,.17)
  for(let i=0;i<7;i++)p(.13+.052*i,.075*(1-i*.1),900+430*ruído(),1650+520*ruído(),.017,.009)
 })
 // Deslocamento de ar de um braço ou de um salto.
 som('ar',.65,.52,(p,v)=>{
  v(0,1.5,130,760,.068,.021);v(.008,.62,1900,5200,.052,.027);p(.02,.2,236,138,.036,.05)
 })
 // Batida no cetro: parciais sem relação harmônica, com as mais altas curtas.
 som('metal',.82,.35,(p,v)=>{
  v(0,.8,5200,15500,.001,.02)
  for(const [f,k,c] of [[2870,.1,.19],[4130,.24,.085],[5390,.22,.062],[6820,.26,.055],[8170,.2,.042],[10350,.16,.03]])p(0,k,f*1.012,f,c,.004)
  p(.003,.022,3410,3392,.42,.01)
 })
 // Corpo na beira da praia: baque, água que sobe e areia que assenta.
 som('queda',2.7,.4,(p,v)=>{
  p(0,.3,330,118,.07);v(0,1.9,260,2300,.004,.08)
  v(.3,1.5,190,1700,.16,.12);v(.42,.42,1500,8800,.05,.14);p(.46,.24,290,126,.07)
  v(.88,.72,560,2600,.05,.14);v(1.08,.42,1500,9000,.07,.17);v(1.3,.2,240,1200,.2,.55)
  for(let i=0;i<9;i++)p(.72+.13*i,.045,980+360*ruído(),1500+450*ruído(),.02,.01)
 })
}
function mixar(dir){
 const {i,evt:originais,semente}=JSON.parse(fs.readFileSync(dir+'/partida.json'))
 const trilha=process.argv[3]?JSON.parse(fs.readFileSync(process.argv[3])):null
 if(trilha&&trilha.semente!==semente)throw Error('A semente da trilha difere da partida.')
 const evt=trilha?.evt||originais
 const eventos=[[0,'mar',1,.22],...evt],dur=String(i/60)
 const entradas=['-i',dir+'/luta.mp4'],grafo=[],nomes=[]
 for(const [k,[t,n,r=1,v=1]] of eventos.entries()){
  if(n==='mar')entradas.push('-stream_loop','-1')
  entradas.push('-i','jogo/'+n+'.wav')
  const tag='[s'+k+']'
  grafo.push('['+(k+1)+':a]aresample=44100,asetrate='+Math.round(44100*r)+',aresample=48000,volume='+v+',adelay='+Math.round(t)+':all=1,atrim=0:'+dur+tag)
  nomes.push(tag)
 }
 // A descarga final de loudnorm pode deslocar o PTS do último bloco.
 // Conte as amostras já reamostradas para que o AAC avance sem saltos.
 grafo.push(nomes.join('')+'amix=inputs='+nomes.length+':normalize=0,loudnorm=I=-16:TP=-3:LRA=8,aresample=48000,asetpts=N/SR/TB,apad[a]')
 execFileSync('ffmpeg',['-loglevel','error','-y',...entradas,'-filter_complex',grafo.join(';'),'-map','0:v','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-t',dur,dir+'/partida.mp4'])
}
if(process.argv[2]==='sintetizar')sintetizar()
else if(process.argv[2]==='intro')throw Error('A abertura aprovada não é uma saída da mixagem de partida.')
else mixar(process.argv[2]||'provas')
