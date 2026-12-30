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
 // Map fills to actual area and lines to painted length. Repeated taps
 // do not count as a wash, an area contrast, or a range of values.
 const last=dots.at(-1)
 const other=last&&dots.slice(0,-1).some(d=>!similar(d.color,last.color))
 const where=(op:Stroke)=>op.segments[0][0].x
 const area=(op:Stroke)=>op.kind==='fill'?(op.runs||[]).reduce((a,v,i)=>i%3===2?a+v:a,0):
    ink.filter(i=>i.id===op.id).reduce((a,p)=>a+p.points.length*op.width*2,0)
 const patches=dots.filter(d=>area(d)>280)
 const rgb=(op:Stroke)=>[1,3,5].map(i=>parseInt(op.color.slice(i,i+2),16))
 const light=(op:Stroke)=>{const [r,g,b]=rgb(op);return .3*r+.59*g+.11*b}
 const levels=patches.map(light)
 const range=Math.max(...levels)-Math.min(...levels)
 const temperature=(op:Stroke)=>{const [r,g,b]=rgb(op);return r-Math.max(g,b)}
 let prompt='ZA9013'
 let ready=false
 if(last){
   if(mode==='accent')ready=!similar(last.color,'#283549')
   if(mode==='value')ready=range>47
   if(mode==='wash')ready=patches.some(p=>p.brush==='water'&&p.kind==='draw')
   if(mode==='temperature'){
    prompt='ZA9014'
    ready=patches.some(p=>temperature(p)>25)&&patches.some(p=>temperature(p)<-25)
   }
   if(mode==='balance'){
    prompt='ZA9026'
    const totals=new Map<string,number>()
    for(const p of patches)totals.set(p.color,(totals.get(p.color)||0)+area(p))
    ready=[...totals].some(([a,x])=>[...totals].some(([b,y])=>!similar(a,b)&&x>=y*2))
   }
   if(mode==='series'){
    const panels=new Map<string,Set<number>>()
    for(const d of dots){
     const k=d.color
     if(!panels.has(k))panels.set(k,new Set())
     const p=d.segments[0][0]
     panels.get(k)!.add(Number(p.x>500)+2*Number(p.y>375))
    }
    prompt='ZA9015';ready=[...panels.values()].some(set=>set.size===4)
   }
   if(mode==='mood'||mode==='gradient'||mode==='glow'){
     const sorted=[...levels].sort((x,y)=>x-y)
     const low=sorted[0],high=sorted.at(-1)??0
     const sequence=levels.filter((v,i)=>!i||Math.abs(v-levels[i-1])>21)
     ready=range>=65&&levels.some(x=>x>low+20&&x<high-20)
     if(mode==='gradient')ready=ready&&sequence.some((v,i)=>i>=2&&(v-sequence[i-1])*(sequence[i-1]-sequence[i-2])>0)
     if(mode==='glow')ready=ready&&low<105&&high>180
     prompt='ZA9017'
   }
   if(mode==='mix')ready=dots.some(d=>similar(d.color,swatches[2])&&!swatches.slice(0,2).includes(d.color))
   if(mode==='mirror')ready=dots.some(d=>similar(last.color,d.color)&&Math.abs(where(d)-where(last))>105)
   if(mode==='pair')ready=!!other
   if(mode==='rhythm'){
     const sequence:string[]=[]
     for(const d of dots)if(!sequence.length||!similar(sequence.at(-1)!,d.color))sequence.push(d.color)
     ready=sequence.length>=3&&similar(sequence.at(-3)!,sequence.at(-1)!)
   }
 }
 return {ready,guide:-1,prompt:!last||ready||mode==='wash'?undefined:!['accent','pair','mix','mirror','rhythm'].includes(mode)?prompt:!last?undefined:mode==='mirror'?'VB08':mode==='mix'?'VB09':mode==='rhythm'&&other?'VB07':mode==='pair'||mode==='rhythm'?'VB04':'VB02'}
}
