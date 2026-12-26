// Compara o vídeo captado com as decisões do motor e a escolha efetiva
// dos clipes, inclusive as tomadas de queda que substituem reações.
import {confronto} from '../confronto.mjs'
import {golpes} from '../sim.mjs'
import {tomada} from '../peso.mjs'
import {escolher,trilhas} from '../captura.mjs'
import * as fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
const dir=process.argv[2]||'ciclo/provas/confronto/revisao'
const fps=15
const tempo=q=>[Math.floor(q/(60*fps)),Math.floor(q/fps)%60,Math.floor(q%fps*1000/fps)].map((x,i)=>String(x).padStart(i===2?3:2,'0')).join(':').replace(/:(\d{3})$/,'.$1')
const ativos=new Set(),acoes=new Set(),eventos=new Set(),primeiro={},ids=['j','d'],estados={j:new Set(),d:new Set()}
const rotulos={direto:'Direto',ganchoAlto:'Gancho alto',tarrafa:'Tarrafa',salto:'Chute saltando',aereo:'Chute aéreo',baixo:'Soco baixo',rasteira:'Rasteira',agarrao:'Agarrão',devolucao:'Devolução',especial:'Rede de Arrasto',chuva:'Chuva de estrelas',estoca:'Estocada',astro:'Astro',gancho:'Gancho do cetro',varrida:'Varrida',ascensao:'Ascensão',cometa:'Estrela-Guia'}
const quem={j:'Pescador',d:'Melchior'}
const pontos=[],tabela=[],quadros=[]
let offset=0
for(const r of [1,2]){
 const {game:g,jogar}=confronto(r)
 const linha=[],marcar=(n,txt)=>pontos.push({r,n:n+1,video:offset+n,txt})
 marcar(0,r===1?'Entrada dos lutadores':'Segundo round')
 let ultimo=0
 while(g.fase!=='fim'&&linha.length<2400){
  jogar()
  const {j,d,tick}=g,n=tick-1
  linha.push([n,j.estado,j.t,d.estado,d.t,g.fase])
  const row=[r,tick,tempo(offset+n)]
  for(const id of ids){
   const p=g[id],a=tomada(p)||escolher(p,tick)
   ativos.add(a.nome);estados[id].add(p.estado)
   row.push(p.estado,p.t,a.nome)
   if(golpes[p.estado]&&p.t>=golpes[p.estado].inicio&&p.t<=golpes[p.estado].fim+1){
    assert.equal(golpes[p.estado].dono,id)
    acoes.add(p.estado)
   }
   primeiro[id+':'+a.nome]??={r,tick,tempo:tempo(offset+n)}
   if(p.estado==='devolucao'&&p.t===1&&g.registro.at(-1)?.t===tick)marcar(n,'Captura e devolução')
   if(p.estado==='vitoria'&&p.t===0)marcar(n,'Vitória de '+quem[id])
  }
  quadros.push(row)
  for(const e of g.registro.slice(ultimo)){
   eventos.add(e.tipo);if(e.contra)eventos.add('contra')
   if(e.tipo==='ataque')marcar(n,rotulos[e.acao]+' · '+quem[e.quem])
   if(e.tipo==='quique')marcar(n,'Choque no canto · '+quem[e.quem])
   if(e.tipo==='quebra')marcar(n,'Quebra de guarda')
   if(e.vida===0)marcar(n,'Nocaute')
  }
  ultimo=g.registro.length
 }
 assert.equal(g.fase,'fim');assert.equal(g.vencedor,r===1?'d':'j')
 if(!process.env.SIMULAR){
  assert.deepEqual(JSON.parse(fs.readFileSync(dir+'/round-'+r+'.json')),linha)
  // Cruzar os dois registros independentes. Cada quadro codificado
  // precisa de medidas dos dois lados dos dois corpos no mesmo estado.
  const medidas=JSON.parse(fs.readFileSync('ciclo/provas/confronto/corpo-'+r+'.json'))
  assert.equal(medidas.length,4*linha.length)
  const lados=['jR','jL','dR','dL']
  for(const frame of linha)for(const [i,id] of lados.entries()){
   const [n]=frame,c=i<2?1:3,m=medidas[4*n+i]
   assert.deepEqual([m.n,m.id,m.k,m.t],[n,id,frame[c],frame[c+1]])
  }
  const v=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','v:0','-show_streams','-of','json',dir+'/round-'+r+'.mp4'])).streams[0]
  assert.deepEqual([v.width,v.height,v.r_frame_rate,+v.nb_frames],[1920,1080,'15/1',linha.length])
 }
 tabela.push({r,inicio:offset,frames:linha.length,vencedor:g.vencedor,registro:g.registro})
 offset+=linha.length
}
assert.deepEqual(Object.keys(golpes).sort(),Object.keys(trilhas).sort())
assert.deepEqual([...acoes].sort(),Object.keys(golpes).sort())
for(const e of ['quique','contra','captura','defesa','quebra'])assert(eventos.has(e),e)
const comuns='entrada base defesa bloqueio quebra dano quique caido levantar nocaute vitoria'.split(' ')
for(const id of ids)for(const e of comuns.concat(id==='j'?['agachado','dash','pulo','pouso']:['agarrado','surpresa']))assert(estados[id].has(e),id+' '+e)
const banco=Object.keys(JSON.parse(fs.readFileSync('jogo/movimentos.json')).capturas.j)
const reservas=banco.filter(n=>!ativos.has(n))
assert.deepEqual(reservas.sort(),['levanta','reiCorrida'])
const resultado={fps,quadros:offset,duracao:tempo(offset),golpes:[...acoes],estados:Object.fromEntries(ids.map(id=>[id,[...estados[id]]])),clipes:[...ativos],reservas,primeiro,tabela,pontos}
console.log(offset,tempo(offset),acoes.size,ativos.size,ids.map(id=>estados[id].size))
if(!process.env.SIMULAR){
 fs.writeFileSync(dir+'/cobertura.json',JSON.stringify(resultado,null,2))
 fs.writeFileSync(dir+'/quadros.csv','round,quadro,tempo,pescador,fasePescador,clipePescador,melchior,faseMelchior,clipeMelchior\n'+quadros.map(row=>row.join(',')).join('\n')+'\n')
 fs.writeFileSync(dir+'/guia.md',[
 '# Duelo em Ponta Negra · revisão das articulações','',
 'Vídeo em 1920 × 1080. Cada quadro do jogo a 60 Hz ocupa 1/15 de segundo. O contador começa em 1 a cada round. Para indicar uma pose, basta citar o round e o quadro.','',
 'O confronto foi dirigido com barras de treino. O motor do jogo resolve os contatos, as reações e os nocautes. Certos golpes aparecem novamente para mostrar acerto, bloqueio, captura ou quebra de guarda. Os dois rounds permitem ver as duas vitórias e as duas derrotas.','',
 '## Índice do vídeo','', '| Tempo | Round | Quadro | Ação |','|---|---:|---:|---|',
 ...pontos.map(p=>'| '+tempo(p.video)+' | '+p.r+' | '+p.n+' | '+p.txt+' |'),'',
 '## Cobertura','',
 'Os 17 golpes alcançaram a fase ativa. A seleção de movimento usou 47 clipes distintos. O banco também contém reiCorrida, que a IA nunca aciona, e levanta, que nenhum estado seleciona. O Pescador levanta com subir e Melchior com joelho.','',
 ...ids.flatMap(id=>['**'+quem[id]+'** · '+[...estados[id]].join(', '),'']),
 '## Primeiro uso de cada clipe','',
 '| Tempo | Round | Quadro | Lutador | Clipe |','|---|---:|---:|---|---|',
 ...Object.entries(primeiro).map(([k,p])=>'| '+p.tempo+' | '+p.r+' | '+p.tick+' | '+quem[k[0]]+' | '+k.slice(2)+' |'),'',
 'O CSV associa cada quadro do vídeo aos estados e clipes dos dois personagens. A abertura cinematográfica e os menus ficam fora da luta.',''
 ].join('\n'))
}
