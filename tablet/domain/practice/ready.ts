import type {Path} from '../../../content/lessons/paths.ts'
import type {Scene} from '../../../content/lessons/catalog.ts'
import {colorProgress} from './color.ts'
import {gap,type Point,type Stroke} from '../drawing/paper.ts'
import {lengthOf,trace} from '../course/pencil.ts'
import {judge,visible} from './evaluate.ts'

// Narration only. None of these delays may finish or submit a drawing.
export function narrationDelay(scene:Scene,part:number){
 if(scene.layout==='reference')return 650
 if(scene.layout!=='story')return
 if(scene.checkpoint&&!part)return 6000
 return scene.id==='3-03'?2600:550
}

function bounds(points:Point[]){
 let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
 for(const {x,y} of points){
   l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y)
 }
 return {x:(l+r)/2,y:(t+b)/2,w:r-l,h:b-t,size:Math.max(r-l,b-t)}
}

function probes(path:Path){
 const length=lengthOf(path)
 const radius=Math.min(78,Math.max(24,length*.17))
 const samples=Array.from({length:17},(_,i)=>trace(path,i/16).at(-1)!)
 return {length,radius,samples}
}
function covered(target:ReturnType<typeof probes>,points:Point[]){
 let hits=0
 for(const [x,y] of target.samples){
   if(points.some(p=>(p.x-x)**2+(p.y-y)**2<=target.radius**2))hits++
 }
 return hits>=13
}

type Progress={ready:boolean;guide:number;prompt?:string}
const wait:Progress={ready:false,guide:0}
const done:Progress={ready:true,guide:-1}

// Use only the visible ink from this step. Distance, unlike the number of
// pointer events, is independent of the refresh rate of a finger or stylus.
export function practiceProgress(scene:Pick<Scene,'id'|'layout'|'rule'|'color'|'finalWork'>,ops:Stroke[],paths:Path[]):Progress{
 if(scene.color)return colorProgress(scene.color,ops,scene.id)
 if(scene.finalWork||!paths.length||['story','reference','finale'].includes(scene.layout))return wait
 const ink=visible(ops,scene.id)
 if(!ink.length)return wait
 if(scene.rule){
   const verdict=judge(scene.rule,ink)
   if(verdict==='pass')return done
   if(verdict==='unsure')return wait
   const prompts=scene.rule==='S1'?{start:'BH1',short:'BH2',direction:'BH3'}:
     {start:'AH1',short:'AH2',direction:scene.rule==='H1'?'AH3':'AH4'}
   return {...wait,prompt:prompts[verdict]}
 }
 const marks=ink.map(p=>{
   let length=0
   for(let i=1;i<p.points.length;i++)length+=gap(p.points[i-1],p.points[i])
   return {...p,length}
 }).filter(m=>m.length>=12)
 if(!marks.length)return wait
 const count=new Set(marks.map(m=>m.id)).size
 if(scene.id==='2-05'||scene.id==='3-X')return marks.some(m=>m.length>=27)?done:wait
 if(scene.id==='2-06'||scene.id==='3-06')return count>=(scene.id==='2-06'?3:2)?done:wait
 const points=marks.flatMap(m=>m.points)
 const box=bounds(points)
 const travelled=marks.reduce((n,m)=>n+m.length,0)
 if(scene.id==='3-05'){
   // The guest may be round, elongated, or only peeking out. A child can
   // build it in several strokes, in either direction.
   return box.size>=54&&Math.min(box.w,box.h)>=28&&travelled>=box.size*1.75?done:wait
 }
 if(scene.id==='1-06'){
   const whiskers=marks.filter(m=>m.length>=35&&m.points.some(p=>p.x<390))
   return new Set(whiskers.map(m=>m.id)).size>=2?done:wait
 }
 if(scene.layout!=='split')return wait

 // Match an entire group at one scale. A tiny dot cannot complete a circle,
 // and three strokes in one spot cannot replace three separated features.
 const goals=paths.map(probes)
 const expected=goals.reduce((n,g)=>n+g.length,0)
 const reference=bounds(paths.flat().map(([x,y])=>({x,y})))
 const scale=box.size/reference.size
 // In the final twelve creative prompts the example is optional. A child
 // may invent a different silhouette or arrangement.
 if(Number(scene.id.split('-')[0])>=49&&box.size>=42&&travelled>=Math.min(expected*.38,230)&&count>=Math.min(2,paths.length))return done
 const guide=goals.findIndex(g=>!covered(g,points))
 // A half-finished scalloped edge or fan can look exactly like a smaller
 // version. Compare its span with the child's own dome or shell first.
 if((scene.id==='5-03'||scene.id==='6-03')&&scale<.6){
   const base=visible(ops,scene.id==='5-03'?'5-02':'6-02').flatMap(m=>m.points)
   const baseScale=base.length?bounds(base).size/(scene.id==='5-03'?492:540):1
   if(scale<.6*baseScale)return {ready:false,guide:Math.max(0,guide)}
 }
 // A single line can form connected peaks. Separate details such as the
 // moon and the two stars must not disappear into the same enlarged mark.
 if(count<paths.length){
   const touching=paths.slice(1).every((path,i)=>{
     const end=paths[i].at(-1)!
     return Math.hypot(path[0][0]-end[0],path[0][1]-end[1])<=50
   })
   if(!touching)return {ready:false,guide:guide<0?count:guide}
 }
 if(travelled>=expected*.65&&guide===-1)return done
 if(scale>=.36&&scale<=1.8&&travelled>=expected*scale*.65){
   const normalized=points.map(p=>({x:reference.x+(p.x-box.x)/scale,y:reference.y+(p.y-box.y)/scale}))
   if(goals.every(g=>covered(g,normalized)))return done
 }
 // A short accidental tap or lifting the pen halfway must not consume a guide.
 return {ready:false,guide:guide<0?paths.length-1:guide}
}
