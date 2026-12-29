export type Point = { x:number; y:number }
export const brushes=['ink','pencil','crayon','water','marker'] as const
export type Brush=typeof brushes[number]
export type Stroke = { id?:string; step?:string; kind:'draw'|'erase'|'fill'; brush?:Brush; runs?:number[]; color:string; width:number; segments:Point[][] }
export type View = { k:number; x:number; y:number }
export const initial = ():View => ({k:1,x:0,y:0})
export const inverse = (p:Point,v:View):Point => ({x:(p.x-v.x)/v.k, y:(p.y-v.y)/v.k})
export const inside = (p:Point) => p.x>=0 && p.x<=1000 && p.y>=0 && p.y<=750
export const gap = (a:Point,b:Point) => Math.hypot(a.x-b.x,a.y-b.y)
export function zoom(view:View,anchor:Point,center:Point,ratio:number):View {
  const k=Math.max(1,Math.min(4,view.k*ratio)), p=inverse(anchor,view)
  const bound=(v:number,size:number)=>Math.max(size*(1-k),Math.min(0,v))
  return {k,x:bound(center.x-p.x*k,1000),y:bound(center.y-p.y*k,750)}
}
export const middle = (a:Point,b:Point) => ({x:(a.x+b.x)/2,y:(a.y+b.y)/2})
export function append(operations:Stroke[], cursor:number, op:Stroke) {
  return [...operations.slice(0,cursor),op]
}
