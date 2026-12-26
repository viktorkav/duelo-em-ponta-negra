// Reações com os pés na areia. O relógio de dano para em t=1
// no contato e recomeça a cada acerto de uma série.
import {V,ease} from './gesto.mjs'
export function estrela(p,g,c){
 const n=p.ordem,solta=ease((p.t-2)/7),volta=ease((p.t-9)/10)
 const dobra=n===3?1:n===1?.96:0
 const peso=dobra*(1-(n===3?.22:.48)*solta)*(1-volta)
 const abre=n===2?(1-.7*solta)*(1-volta):0
 const z=-.06-.188*peso+.084*abre,h=.918-.173*peso+.018*abre
 g.tronco(z,h,17+67*peso-55*abre,-14-7*peso,-24-18*peso+54*abre,
  4+11*peso-18*abre,8+88*peso-52*abre,-12+18*abre)
 // O cotovelo de trás se abre. A outra mão protege a barriga.
 g.braco(15,-65-72*peso-54*abre,42-85*peso-48*abre,.49+.61*peso+1.15*abre,.18+.36*abre)
 g.braco(7,-36-40*peso+41*abre,47-56*peso+4*abre-(n===3?40*peso:0),.46+.27*peso+.54*abre,-.12)
 g.perna(10,V(.265,.144,.372-.09*peso),V(.64,.12,1),0,14)
 g.perna(18,V(-.295,.144,-.402-.01*peso),V(-1.1,.1,1),0,-31)
 // A mão acompanha a costela já na pausa do terceiro acerto.
 if(n===3&&p.t===1)c.impacto=true
 c.apoio=true
}
export function afastarCetro(p,g,c){
 const golpe=p.atingidoPor,rede=golpe==='especial'
 const alto=golpe==='ganchoAlto',chute=golpe==='aereo'
 const solta=ease((p.t-(p.contra?10:3))/(rede?10:p.contra?18:14))
 const u=1-solta
 const baixa=rede&&p.ordem===3||golpe==='baixo'||golpe==='tarrafa'
 // O punho sai por fora da silhueta. O antebraço dobra no plano
 // do cabo e a ponta longa fica do lado externo da manga.
 if(alto||chute){
  const abre=alto?1:-1,contra=p.contra?14:0
  g.tronco(-.12-.07*u,1.02,9-((alto?68:62)+contra)*u,13,18+27*abre*u,20*abre*u,7-(68+contra)*u,8,8)
  // O gancho abre a guarda pelo queixo. O chute desloca o
  // joelho e o braço livre tenta recuperar o equilíbrio.
  g.braco(7,alto?38:-146,alto?81:-113,.69,.37,u)
 }
 if(rede&&p.ordem===1)g.tronco(-.1,.91,48+(p.contra?14:0),13,27,13,39,5,0)
 const h=c.centro.y+.22+(alto?.24:chute?.1:baixa?-.06:.08)*u
 g.pega(15,V(-.45-.21*u,h,.57-.19*u),V(-.76,-1,-.7))
 c.cetro={eixo:V(-.3-.25*u,1,.08+.23*u).normalize(),pega:0,abre:.7*u}
 // A malha dobra o cotovelo. A mão vem para dentro na primeira fisgada.
 if(rede&&p.ordem===1)g.pega(7,V(.33,c.centro.y+.39,.22),V(1,-.96,-.95))
 else if(rede||baixa)g.braco(7,-75+24*u,30-13*u,.48+.75*u,.13)
 if(!p.contra){
  const vacila=(chute?.35:alto?.47:0)*u
  g.perna(10,V(.27,.142+vacila,.34-(chute?.39:alto?.52:.08)*u),V(.67,.13,1),0,11)
  g.perna(18,V(-.30,.142,-.315),V(-1.17,.13,1),0,-29)
  c.apoio=true
 }
}
