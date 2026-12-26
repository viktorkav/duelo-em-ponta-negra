// Uma ação pode começar no fim da anterior. As poses intermediárias são específicas do movimento.
const poses={
 chuva:[0,16,5,45,11,7,16,46,24,25,30,4,33,44,38,13,53,5,61,6,72,16],
 devolucao:[0,31,6,10,11,6,16,9,23,29,29,4,33,9,40,29,46,30,52,10,60,31,67,11,73,38,81,24],
 direto:[0,24,2,25,5,26,7,27,8,5,12,27,14,26,17,6,21,24],
 ganchoAlto:[0,26,2,6,5,2,7,1,9,7,14,7,17,4,20,25,23,24],
 tarrafa:[0,24,2,6,4,28,7,8,9,9,12,29,14,30,16,10,20,31,25,10,29,31,32,30,35,9,38,28,42,6,45,24],
 salto:[0,10,2,6,4,8,6,11,8,42,10,44,12,45,13,46,14,47,17,13,19,46,21,45,23,43,25,40,27,41,31,38,35,24],
 aereo:[0,42,2,44,4,45,6,46,7,47,11,13,14,46,16,45,18,43,20,40,22,41,25,24],
 gancho:[0,16,3,18,6,29,10,4,13,30,14,5,18,30,21,29,24,6,28,31,31,16],
 estoca:[0,16,3,18,7,6,10,29,14,4,18,2,20,30,22,5,26,30,30,5,34,6,38,29,43,31,47,16],
 astro:[0,16,4,18,8,19,12,44,15,45,18,7,22,9,26,25,28,46,30,47,31,26,32,10,35,27,39,11,43,24,47,3,51,19,56,18,61,16]
}
function poseDe(p,tick){
 const j=p.id==='j',s=p.estado,t=p.t,seq=poses[s]
 let frame=0,up=p.y,slide=0,angle=0
 const at=arr=>{let n=arr[1];for(let i=0;i<arr.length;i+=2)if(t>=arr[i])n=arr[i+1];return n}
 if(seq){
  frame=at(seq)
  if(s==='tarrafa'&&t<4&&p.anterior==='ganchoAlto')frame=t<2?7:4
  if(s==='direto'&&p.anterior==='defesa'&&t<3)frame=6
  const a=golpes[s],e=curva((t-a.inicio+7)/8)*(1-curva((t-a.inicio-1)/10))
  slide=e*16
  if(s==='salto')up+=112*Math.sin(Math.PI*limitar((t-6)/19,0,1))
  if(s==='astro')up+=42*Math.sin(Math.PI*limitar((t-15)/17,0,1))
 }else if(s==='defesa'||s==='bloqueio'){
  frame=s==='defesa'&&t<2?(j?6:19):3
  if(s==='bloqueio')angle=-.085*(1-curva(t/p.dur))
 }else if(s==='dano'||s==='quebra'||s==='nocaute'){
  if(s==='nocaute'){
   frame=at([0,33,3,34,8,14,12,35,32,15]);angle=t<32?-.31*curva(t/31):0
   if(t>=32)up=0
  }else{
   frame=[32,33,34,p.y>8?35:14,34,36,37,38,39][Math.min(8,Math.floor(9*t/p.dur))]
   angle=-.14*Math.sin(Math.PI*limitar(t/(p.dur*.53),0,1))
   if(frame===14&&j)up+=21
  }
 }else if(s==='pulo')frame=p.vy>10?41:p.vy>0?42:p.vy>-9?12:43
 else if(s==='pouso')frame=t<3?40:41
 else if(s==='dash'){frame=t<3?6:t<11?2:20;up+=22*Math.sin(t/15*Math.PI)}
 else if(Math.abs(p.v)>1.3){
  let n=Math.floor(tick/4)%4;if(p.v*p.dir<0)n=3-n
  frame=20+n;up+=Math.max(0,Math.sin((tick%8)/8*Math.PI))*11
 }else{
  let i=(tick+(j?0:17))%52
  frame=j?[17,19,18,19,24,17][Math.floor(i/9)]:[16,17,16,18,19,18][Math.floor(i/9)]
 }
 const box=atlas[p.id][frame],scale=j?1.19:1.31
 return {id:p.id,x:p.x+p.dir*slide,y:609-up,angle,frame,box,scale,dir:p.dir,mirror:p.dir*(j?1:-1)}
}


