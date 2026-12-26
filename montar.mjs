import fs from 'node:fs'
import {build} from 'esbuild'
await build({entryPoints:['arena.mjs'],outfile:'jogo/arena.js',bundle:true,format:'iife',minify:true,legalComments:'inline'})
for(const nome of ['pescador','melchior','morro'])fs.copyFileSync('modelos/'+nome+'.glb','jogo/'+nome+'.glb')
const read=f=>fs.readFileSync('jogo/'+f,'utf8')
let assets={}
for(let f of fs.readdirSync('jogo')){
 const type={ttf:'font/ttf',glb:'model/gltf-binary',json:'application/json',png:'image/png',jpg:'image/jpeg',webp:'image/webp',mp4:'video/mp4',wav:'audio/wav'}[f.split('.').pop()]
 if(type)assets[f]='data:'+type+';base64,'+fs.readFileSync('jogo/'+f).toString('base64')
}
const html=read('index.html').replace('<link rel="stylesheet" href="duelo.css">',()=>'<style>'+read('duelo.css')+'</style>').replace('</html>',()=>'<script type="text/plain" id="licencas">'+fs.readdirSync('fontes').map(f=>fs.readFileSync('fontes/'+f,'utf8')).join('\n')+'</script></html>').replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,name)=>(name==='motor.js'?'<script>window.bundle='+JSON.stringify(assets)+'</script>':'')+'<script>'+read(name)+'</script>')
fs.writeFileSync('Duelo-em-Ponta-Negra.html',html)



