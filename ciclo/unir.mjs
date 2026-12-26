// Une os dois rounds sem recodificar. O índice aponta para o primeiro
// quadro da ação. Conferir cada pacote impede que a junção duplique,
// omita ou mude a duração de um quadro do vídeo.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,rmSync} from 'node:fs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
const cwd=resolve(process.argv[2]||'ciclo/provas/confronto/revisao')
const {fps,quadros,tabela,pontos}=JSON.parse(readFileSync(cwd+'/cobertura.json'))
const partes=tabela.map(t=>'round-'+t.r+'.mp4')
const saida='confronto-25.mp4'
const meta=[';FFMETADATA1','title=Duelo em Ponta Negra · Revisão a 25%',...pontos.flatMap(({r,video,txt},i)=>[
 '[CHAPTER]','TIMEBASE=1/'+fps,'START='+video,'END='+(pontos[i+1]?.video??quadros),'title=R'+r+' · '+txt
])].join('\n')+'\n'
const lista=partes.map((f,i)=>"file '"+f+"'\nduration "+(tabela[i].frames/fps).toFixed(6)).join('\n')+'\n'
writeFileSync(cwd+'/unir.ffconcat',lista)
try{
 execFileSync('ffmpeg',['-v','error','-y','-f','concat','-auto_convert','0','-i','unir.ffconcat','-f','ffmetadata','-i','pipe:0','-map','0:v:0','-map_metadata','1','-map_chapters','1','-c','copy','-video_track_timescale','15360','-movflags','+faststart',saida],{cwd,input:meta})
}finally{rmSync(cwd+'/unir.ffconcat')}
function ler(f){
 const v=JSON.parse(execFileSync('ffprobe',['-v','error','-show_chapters','-select_streams','v:0','-show_entries','stream=width,height,r_frame_rate,time_base,nb_frames:packet=pts,duration,data_hash','-show_data_hash','sha256','-of','json',f],{cwd,maxBuffer:4*1024*1024}))
 const s=v.streams[0],passo=15360/fps
 assert.deepEqual([s.width,s.height,s.r_frame_rate,s.time_base,+s.nb_frames],[1920,1080,fps+'/1','1/15360',v.packets.length])
 const ordem=v.packets.sort((a,b)=>a.pts-b.pts).map(({pts,duration,data_hash},i)=>{
  assert.equal(pts,i*passo);assert.equal(duration,passo);assert(data_hash)
  return data_hash
 })
 return {ordem,capitulos:v.chapters}
}
const {ordem,capitulos}=ler(saida)
assert.equal(ordem.length,quadros)
assert.deepEqual(ordem,partes.flatMap(f=>ler(f).ordem))
assert.equal(capitulos.length,pontos.length)
capitulos.forEach((c,i)=>assert(Math.abs(c.start_time-pontos[i].video/fps)<.001))
execFileSync('ffmpeg',['-v','error','-xerror','-i',saida,'-map','0:v:0','-f','null','-'],{cwd})
console.log(quadros,'quadros idênticos,',fps,'fps,',capitulos.length,'capítulos, decodificação completa')
