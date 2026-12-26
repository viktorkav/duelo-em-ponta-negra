// Na luta a câmera fica de lado e quase parada: segue o meio dos dois com folga
// e só abre quando alguém sai do quadro. Gira na devolução e nos especiais.
import * as T from 'three'
const V=(...a)=>new T.Vector3(...a),{max,min,abs,cos,sin}=Math
const sat=x=>min(1,max(0,x)),ease=x=>sat(x)**2*(3-2*sat(x))
const memoria=new WeakMap()
const pontos=['Head','LeftToeBase','RightToeBase','LeftToe_End','RightToe_End','LeftFoot','RightFoot','LeftHand','RightHand','Hips']
export function filmar(game,cam,a,b){
 const {j,d,tick,fx,clarao,entrada,vencedor,acabar,fase}=game
 const lens=(p,from,hold,end)=>ease(p.t/from)*ease((end-p.t)/(end-hold))
 const meio=(j.x+d.x-1800)/340
 let angle=0,pan=0,altura=0,perto=0,baixo=0,dx=0,dy=0
 if(entrada){
  const u=(90-entrada)/90,r=ease(u/.16)*ease((1-u)/.28)
  angle=.62*cos(u*3.4)*r;baixo=.74*r;pan=-.47*cos(u*3.4)*r;perto=.68*r
 }else if(j.estado==='devolucao'){
  const s=lens(j,13,39,58)
  angle=s*(-.56+1.12*ease((j.t-9)/35))*j.dir
  baixo=.5*s;altura=.1*s;perto=.5*s
 }else if(j.estado==='especial'||d.estado==='cometa'){
  const p=j.estado==='especial'?j:d
  const r=clarao?ease(clarao.t/15):ease((p.dur-p.t)/22)
  const u=ease(p.t/(p===j?53:47))
  angle=p.dir*r*(.3-.46*u);baixo=r*(.6-.3*u);perto=r*.6
  pan=-p.dir*r*(.15-.17*u);altura=.08*r
 }else if(j.estado==='agarrao'){
  const r=lens(j,7,23,41)
  baixo=.2*r;perto=.35*r
 }
 // Só golpe forte sacode, uma vez e pouco.
 for(const f of fx){
  const t=tick-f.n
  if(f.tipo==='contra')perto+=.3*ease(t/8)*ease((46-t)/29)
  if(['impacto','guarda','quique'].includes(f.tipo)&&f.forca>.9){
   const k=(1-sat(t/11))**2*min(1.6,f.forca)
   dx+=f.dir*.022*cos(t*2.28)*k;dy+=.014*sin(t*1.92)*k
  }
 }
 const final=vencedor&&(fase==='ko'||fase==='fim')
 if(final){
  const r=ease((100-acabar)/13)*ease(acabar/56),v=ease((57-acabar)/41)
  const p=game[vencedor]
  angle=angle*(1-r)+p.dir*(.28*r+.14*v)
  baixo=.51*r+.35*v;perto=.54*r+.15*v
  pan=0
 }
 const retrato=!game.revisao&&final&&game[vencedor].estado==='vitoria'?ease((46-acabar)/31):0
 const pts=[]
 let topo=2.13
 for(const ator of [a,b])for(const nome of pontos){
  const v=V().setFromMatrixPosition(ator.all[nome].matrixWorld)
  v.y+=nome==='Head'?.39:nome.includes('Toe')?-.1:nome.endsWith('Foot')?-.17:nome==='Hips'?-.18:.09
  topo=max(topo,v.y);pts.push(v)
  if(final){
   const margem=nome==='Head'?.41:nome==='Hips'?.29:.18
   const base=V().setFromMatrixPosition(ator.all[nome].matrixWorld)
   for(const lado of [-1,1])pts.push(base.clone().add(V(lado*margem,-margem,.16)))
  }
 }
 const xs=pts.map(v=>v.x)
 const cx=final?(min(...xs)+max(...xs))*.5:meio+pan,cy=topo*(final?.49:.56)+altura
 let m=memoria.get(game)
 const novo=!m||tick<m.tick||tick-m.tick>6
 if(novo){m={x:cx,y:cy,angle,baixo,dist:6.1,alvo:6.1,tick};memoria.set(game,m)}
 const dt=novo?1:tick-m.tick
 if(!novo&&!dt){cam.position.copy(m.pos);cam.quaternion.copy(m.q);cam.updateMatrixWorld();return}
 m.tick=tick
 const livre=final||entrada,passo=k=>1-(1-k)**dt,base=6.26/(livre?game.zoom:1+(game.zoom-1)*.45)-perto
 if(livre){
  m.x+=(cx-m.x)*passo(.32);m.y+=(cy-m.y)*passo(.36)
  m.angle+=(angle-m.angle)*passo(abs(m.angle)>abs(angle)?.135:.26);m.baixo+=(baixo-m.baixo)*passo(.31)
  m.dist+=(base-m.dist)*passo(.19);m.alvo=m.dist
 }else{
  // Folga de 16 cm: trocar de pé ou recuar no golpe não arrasta o palco.
  const falta=cx-m.x
  m.x+=(falta-max(-.16,min(.16,falta)))*passo(.14)
  m.y+=(cy-m.y)*passo(cy>m.y?.16:.05)
  m.angle+=(angle-m.angle)*passo(.17);m.baixo+=(baixo-m.baixo)*passo(.12)
  m.dist+=(m.alvo-m.dist)*passo(m.alvo>m.dist?.09:.07)
 }
 let ang=min(.92,max(-.92,m.angle)),x=m.x+dx,y=m.y+dy
 let dist=m.dist
 if(retrato){
  const ator=vencedor==='j'?a:b
  const centro=V().setFromMatrixPosition(ator.all.Head.matrixWorld)
  x+=(centro.x-.8-x)*retrato;y+=(centro.y-.12-y)*retrato
  ang+=(game[vencedor].dir*.24-ang)*retrato
  dist+=(3.48-dist)*retrato
 }
 cam.position.set(x+sin(ang)*dist,y+.44-m.baixo,cos(ang)*dist)
 cam.lookAt(x,y,0);cam.updateMatrixWorld()
 const tang=Math.tan(cam.fov*Math.PI/360)
 let abrir=0
 let quer=-99
 for(const v of pts){
  v.applyMatrix4(cam.matrixWorldInverse)
  const caber=(x,y)=>max(v.z+abs(v.x)/(tang*cam.aspect*x),v.z+abs(v.y)/(tang*y))
  // Na cópia de revisão, manter mãos e pés dos dois lutadores
  // em quadro inclusive depois do nocaute.
  if(game.revisao)abrir=max(abrir,caber(.84,.795))
  if(livre)abrir=max(abrir,caber(.88,final?.85:v.y>0?.725:.75))
  else{quer=max(quer,caber(.84,v.y>0?.715:.74));abrir=max(abrir,caber(.97,v.y>0?.8:.8))}
 }
 if(!livre){
  // Abre logo que falta quadro e só fecha devagar, com sobra de verdade.
  const alvo=max(base,dist+quer)
  m.alvo=alvo>m.alvo?alvo:alvo<m.alvo-.22?m.alvo+(alvo+.22-m.alvo)*passo(perto?.12:.03):m.alvo
 }
 abrir*=1-retrato
 if(abrir>0){
  cam.position.addScaledVector(cam.getWorldDirection(V()),-abrir)
  cam.updateMatrixWorld();if(!retrato)m.dist+=abrir
 }
 m.pos=cam.position.clone();m.q=cam.quaternion.clone()
}
