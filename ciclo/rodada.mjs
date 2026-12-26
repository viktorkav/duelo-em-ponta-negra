// Injeção só nos programas de verificação. A simulação e o HTML ficam intactos.
// ROUND=1 node --import ./ciclo/rodada.mjs membros.mjs pasta
import {registerHooks} from 'node:module'
import {readFileSync} from 'node:fs'
const n=Number(process.env.ROUND)
if(![1,2].includes(n))throw Error('Escolha o round 1 ou 2')
const roteiro=readFileSync(new URL('../confronto.mjs',import.meta.url),'utf8').split('export function confronto')[1]
const sim=new URL('../sim.mjs',import.meta.url).href
registerHooks({load(url,ctx,next){
 const mod=next(url,ctx)
 if(url!==sim)return mod
 const a=String(mod.source).replace('export function partida(','function automatica(')
 return {...mod,source:a+'\nexport function partida(seed,som){return (function confronto'+roteiro+')('+n+',som)}\n'}
}})
