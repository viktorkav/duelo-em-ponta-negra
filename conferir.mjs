// Limiares do ciclo sobre a pasta de provas. Uso: node conferir.mjs <pasta>
import fs from 'node:fs'
const dir=process.argv[2],ler=n=>JSON.parse(fs.readFileSync(dir+'/'+n+'.json','utf8')),falhas=[]
const exige=(ok,msg)=>{if(!ok)falhas.push(msg)}
const p=ler('partida'),d=ler('desempenho'),m=ler('maos'),r=p.registro
exige(p.tam.every((v,i)=>v>=(i%2?1080:1920)),'Tela e WebGL em 1920x1080 ou mais. Veio '+p.tam)
exige(p.vencedor==='j'&&r.some(e=>e.quem==='j'&&e.tipo==='acerto'&&e.vida===0),'O pescador vence por nocaute na demo')
exige(p.i>=720&&p.i<=2100,'Demo entre 12 e 35 s. Veio '+(p.i/60).toFixed(1))
for(const [n,f] of Object.entries({
 'Captura da magia na tarrafa':e=>e.tipo==='captura','Devolução das estrelas acerta':e=>e.tipo==='acerto'&&e.acao==='devolucao',
 'Defesa':e=>e.tipo==='defesa','Sequência de quatro ou mais do pescador':e=>e.quem==='j'&&e.combo>=4,
 'Contra-golpe (campo contra:true)':e=>e.contra===true,'Especial de barra (campo super:true)':e=>e.super===true&&e.tipo==='acerto'
}))exige(r.some(f),n+' não aparece na demo')
exige(d.p95<=8,'p95 do quadro até 8 ms. Veio '+d.p95);exige(d.p99<=16.7,'p99 até 16,7 ms. Veio '+d.p99);exige(d.maximo<=50,'Pior quadro até 50 ms (compile os shaders antes da luta). Veio '+d.maximo)
exige(m.desvio[1]<=45,'Punho desvia até 45° do antebraço. Veio '+m.desvio);exige(m.giro[1]<90,'Palma gira menos de 90° por quadro. Veio '+m.giro)
for(const n of ['luta','galeria','maos','desempenho'])exige(ler('erros-'+n).length===0,'Erro de página em '+n+': '+ler('erros-'+n)[0])
if(falhas.length){console.error('RÉGUA FALHOU\n- '+falhas.join('\n- '));process.exit(1)}
console.log('Limiares OK')
