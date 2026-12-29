import type {ColorTask} from '../../../content/lessons/quests.ts'
import type {Stroke} from '../drawing/paper.ts'
import {visible} from './evaluate.ts'

// Work with the surviving strokes, not toolbar selections. A fully erased
// dot must not count. A fill starts at the point that the child tapped.
function similar(a:string,b:string){
 const x=parseInt(a.slice(1),16),y=parseInt(b.slice(1),16)
 return [16,8,0].reduce((d,n)=>d+(((x>>n)&255)-((y>>n)&255))**2,0)<80**2
}
export function colorProgress(task:ColorTask,ops:Stroke[],id:string){
 const strokes=ops.filter(o=>o.step===id)
 const ink=visible(strokes.map(o=>o.kind==='fill'?{...o,kind:'draw' as const}:o),id)
 const dots=strokes.filter(o=>o.kind!=='erase'&&ink.some(p=>p.id===o.id))
 const {mode,swatches}=task
 const last=dots.at(-1)
 const other=last&&dots.slice(0,-1).some(d=>!similar(d.color,last.color))
 const where=(op:Stroke)=>op.segments[0][0].x
 let ready=false
 if(last){
   if(mode==='accent')ready=!similar(last.color,'#283549')
   if(mode==='mix')ready=dots.some(d=>similar(d.color,swatches[2])&&!swatches.slice(0,2).includes(d.color))
   if(mode==='mirror')ready=dots.some(d=>similar(last.color,d.color)&&Math.abs(where(d)-where(last))>105)
   if(mode==='pair')ready=!!other
   if(mode==='rhythm'){
     const sequence:string[]=[]
     for(const d of dots)if(!sequence.length||!similar(sequence.at(-1)!,d.color))sequence.push(d.color)
     ready=sequence.length>=3&&similar(sequence.at(-3)!,sequence.at(-1)!)
   }
 }
 return {ready,guide:-1,prompt:!last?undefined:mode==='mirror'?'VB08':mode==='mix'?'VB09':mode==='rhythm'&&other?'VB07':mode==='pair'||mode==='rhythm'?'VB04':'VB02'}
}
