import type {Path} from '../../../content/lessons/paths.ts'

export const clamp=(v:number)=>Math.max(0,Math.min(v,1))
export const ease=(v:number)=>clamp(v)**2*(3-2*clamp(v))
const dist=(a:number[],b:number[])=>Math.hypot(a[0]-b[0],a[1]-b[1])
const mix=(a:number[],b:number[],f:number)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
export const lengthOf=(path:Path)=>path.reduce((sum,p,i)=>sum+(i?dist(path[i-1],p):0),0)
export function trace(path:Path,ratio:number){
 let remaining=lengthOf(path)*clamp(ratio)
 const out=[path[0]]
 for(let i=1;i<path.length;i++){
  const d=dist(path[i-1],path[i])
  if(d>remaining){out.push(mix(path[i-1],path[i],remaining/d));break}
  out.push(path[i]);remaining-=d
 }
 return out
}
// The end of a stroke and the start of the next share a raised pen position.
export function pencil(strokes:Path[],fraction:number){
 const clock=clamp(fraction)*strokes.length
 const index=Math.min(strokes.length-1,Math.floor(clock)),t=clock-index
 const path=strokes[index],start=path[0],end=path.at(-1)!
 const previous=strokes[index-1]?.at(-1)||start
 const portion=clamp((t-.26)/.52)
 const line=trace(path,portion)
 const tip=t<.17?mix(previous,start,ease(t/.17)):[...line.at(-1)!]
 const rise=t<.17?1-ease(t/.17):ease((t-.84)/.16)
 tip[1]-=rise*48+(t<.17&&index?Math.sin(Math.PI*t/.17)*25:0)
 return {index,tip,lines:[...strokes.slice(0,index),line],rise,start,end,
   phase:t<.17?'找起点':t<.26?'点住':t<.78?'走':t<.84?'停':'抬起来'}
}
