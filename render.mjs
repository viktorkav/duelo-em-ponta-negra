import {arte,partida,pintar,Luta} from './sim.mjs'
import fs from 'node:fs'
import {once} from 'node:events'
const teste=process.argv[2]==='teste'
const {c,g,im}=await arte(teste?640:1280)
const evt=[]
let {game,jogar}=partida(1850,(id,r)=>evt.push([game.tick*1000/60,id,r]))
if(teste){pintar(g,im,new Luta());fs.writeFileSync('provas/menu.jpg',c.toBuffer('image/jpeg',93))}
let i=0,over=0
for(;i<1650;i++){
 jogar()
 if(!teste||i%10===0){
  pintar(g,im,game)
  let img=c.toBuffer('image/jpeg',95)
  if(teste)fs.writeFileSync('provas/f'+String(i).padStart(4,'0')+'.jpg',img)
  else if(!process.stdout.write(img))await once(process.stdout,'drain')
 }
 if(game.fase==='fim'&&++over>62)break
}
fs.writeFileSync('provas/partida.json',JSON.stringify({i,evt,registro:game.registro},null,2))
