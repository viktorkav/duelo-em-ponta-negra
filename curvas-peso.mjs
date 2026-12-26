import * as T from 'three'
export const V=(...v)=>new T.Vector3(...v),Q=()=>new T.Quaternion()
export const sat=x=>Math.min(1,Math.max(0,x)),ease=x=>sat(x)**2*(3-2*sat(x))
export const fase=(t,a,b)=>ease((t-a)/(b-a)),rad=Math.PI/180
export const rot=(x,y=0,z=0)=>Q().setFromEuler(new T.Euler(x*rad,y*rad,z*rad))
export function curva(t,marcas){
 let i=1
 while(i<marcas.length-1&&t>marcas[i][0])i++
 const a=marcas[i-1],b=marcas[i],u=sat((t-a[0])/(b[0]-a[0]))
 const l=marcas[i-2]||a,r=marcas[i+1]||b
 // Tangentes limitadas. Uma chave de apoio constante não deriva.
 return a.map((x,k)=>{
  const d=b[k]-x
  const m=(v,w)=>v*w>0?2*v*w/(v+w):0
  const ini=m(d,(x-l[k])*(b[0]-a[0])/(a[0]-l[0]||1))
  const fim=m(d,(r[k]-b[k])*(b[0]-a[0])/(r[0]-b[0]||1))
  return x+d*u*u*(3-2*u)+u*(1-u)*(ini*(1-u)-fim*u)
 }).slice(1)
}
