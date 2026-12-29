import {cream} from '../../../content/lessons/paths.ts'
import type {Rule} from '../../../content/lessons/catalog.ts'
import {gap,type Point,type Stroke} from '../drawing/paper.ts'
import {advance,attempt,current,type Library,type Session} from '../session/model.ts'

function samples(points:Point[]){
 const out=[points[0]]
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],steps=Math.ceil(gap(a,b)/2)
  for(let j=1;j<=steps;j++)out.push({x:a.x+(b.x-a.x)*j/steps,y:a.y+(b.y-a.y)*j/steps})
 }
 return out
}
type Part={points:Point[];id:string;cut:boolean}
export function visible(ops:Stroke[],step:string){
 const visible:Part[]=[]
 // Only look at erasers made after the stroke. Spatial buckets limit distance checks.
 const mask=new Map<number,(Point&{radius:number})[]>()
 for(let i=ops.length-1;i>=0;i--){
  const op=ops[i]
  if(op.kind==='erase'){
   const radius=op.width/2
   for(const seg of op.segments)for(const p of samples(seg)){
    for(let x=Math.floor((p.x-radius)/40);x<=Math.floor((p.x+radius)/40);x++)
     for(let y=Math.floor((p.y-radius)/40);y<=Math.floor((p.y+radius)/40);y++){
      const k=x*100+y
      if(!mask.has(k))mask.set(k,[])
      mask.get(k)!.push({...p,radius})
     }
   }
  }else if(op.kind==='draw'&&op.step===step){
   for(const seg of op.segments){
    const chunks:Point[][]=[[]]
    let cut=false
    for(const p of samples(seg)){
     if(mask.get(Math.floor(p.x/40)*100+Math.floor(p.y/40))?.some(q=>gap(p,q)<=q.radius)){
      cut=true;if(chunks.at(-1)!.length)chunks.push([])
     }else chunks.at(-1)!.push(p)
    }
    for(const points of chunks)if(points.length)visible.push({points,id:op.id||String(i),cut})
   }
  }
 }
 return visible.reverse()
}
function onCream(p:Point){
 let inside=false
 for(let i=0,j=cream.length-1;i<cream.length;j=i++){
  const [x,y]=cream[j],[u,v]=cream[i],dx=u-x,dy=v-y
  const t=Math.min(1,Math.max(0,((p.x-x)*dx+(p.y-y)*dy)/(dx*dx+dy*dy)))
  if(Math.hypot(p.x-x-dx*t,p.y-y-dy*t)<=30)return true
  if((y>p.y)!==(v>p.y)&&p.x<x+(p.y-y)*dx/dy)inside=!inside
 }
 return inside
}
type Verdict='pass'|'start'|'short'|'direction'|'unsure'
function assess(rule:Rule,pts:Point[]):Verdict{
 let a=pts[0],b=pts.at(-1)!
 if(rule==='S1'){
   let total=0,good=0
   for(let i=1;i<pts.length;i++){
    const d=gap(pts[i],pts[i-1]);if(d>2.01)continue;total+=d;if(onCream(pts[i]))good+=d
   }
   const ratio=total?good/total:Number(onCream(a))
   if(ratio<.6)return ratio>.46?'unsure':'start'
   if(total>Math.max(26,gap(a,b)*1.8))return 'unsure'
   return gap(a,b)<35?'short':gap(a,b)>165?'direction':'pass'
 }
 const origin=rule==='H1'?{x:686,y:374}:{x:680,y:338}
 if(gap(a,origin)>gap(b,origin))[a,b]=[b,a]
 if(gap(a,origin)>(rule==='H1'?55:60))return 'start'
 const span=gap(a,b)
 if(span<35)return 'short'
 let travelled=0
 for(let i=1;i<pts.length;i++)travelled+=gap(pts[i-1],pts[i])
 if(travelled>span*2.3)return 'unsure'
 if(rule==='H2'){
   if(a.y-b.y>190||pts.some(p=>gap(p,origin)>310))return 'unsure'
   if(b.x-a.x>=65&&b.x-a.x<=240&&a.y-b.y>=15)return 'pass'
   return b.x-a.x>55&&a.y-b.y>=8?'unsure':'direction'
 }
 if(pts.some(p=>p.x>940||p.x<610||Math.abs(p.y-374)>115))return 'direction'
 if(b.x<a.x||b.x>930||Math.abs(b.y-374)>100)return 'direction'
 // Union of projections, never total travelled length.
 const ranges:number[][]=[]
 for(let i=1;i<pts.length;i++){
  const p=pts[i-1],q=pts[i]
  if(gap(p,q)<=2.01&&Math.abs(p.y-374)<=45&&Math.abs(q.y-374)<=45)
    ranges.push([Math.max(686,Math.min(p.x,q.x)),Math.min(842,Math.max(p.x,q.x))])
 }
 let length=0,right=686
 for(const [l,r]of ranges.sort((a,b)=>a[0]-b[0])){
   length+=Math.max(0,r-Math.max(right,l));right=Math.max(right,r)
 }
 if(length>=156*.55&&b.x>=766)return 'pass'
 if(length>=80)return 'unsure'
 return b.x<765&&Math.abs(b.y-374)<55?'short':'direction'
}
// Join up to five small pen lifts. A lift must not bridge a cut or add
// imaginary coverage. Sample spacing is at most two units.
function connect(parts:Part[],end:number){
 const last=parts[end]
 if(last.cut||last.points.length<3)return
 let path=last.points
 const ids=new Set([last.id])
 for(let i=end-1;i>=0&&i>=end-8&&ids.size<5;i--){
   const part=parts[i]
   if(part.cut||ids.has(part.id)||part.points.length<3)continue
   const a=part.points,b=path
   let joined=false
   for(const flipA of [false,true]){
     for(const flipB of [false,true]){
       const p=a[flipA?0:a.length-1],q=b[flipB?b.length-1:0]
       const r=a[flipA?a.length-1:0],t=b[flipB?0:b.length-1]
       if(gap(p,q)>14||gap(r,p)<=5||gap(q,t)<=5||gap(r,t)<=.87*(gap(r,p)+gap(q,t)))continue
       path=[...(flipA?a.slice().reverse():a),...(flipB?b.slice().reverse():b)]
       ids.add(part.id);joined=true;break
     }
     if(joined)break
   }
 }
 if(ids.size>1)return path
}
export function judge(rule:Rule,parts:Part[]){
 let latest:Verdict='unsure'
 for(let i=0;i<parts.length;i++){
   const vote=assess(rule,parts[i].points)
   if(vote==='pass')return vote
   const joined=connect(parts,i)
   const combined=joined?assess(rule,joined):vote
   if(combined==='pass')return combined
   latest=parts[i].cut?'unsure':combined
 }
 return latest
}
function key(parts:Part[]){
 // Geometry is immutable per operation. Include all remaining sections after an erase.
 return parts.map(({points,id})=>[id,points.length,points[0].x,points[0].y,points.at(-1)!.x,points.at(-1)!.y].join(':')).join('|')
}
export function submit(b:Library,s:Session,action:'submit'|'skip'|'self'){
 const scene=current(s),r=scene.rule
 if(!r||s.mode!=='tablet'||s.result)throw Error('非指定练习')
 const a=attempt(s,r),skill=r==='H2'?'slant':'short'
 if(action==='skip'&&a.allow){a.outcome='skip';b.skills[skill]=true;advance(s);return ''}
 const art=b.works.find(w=>w.id===s.draft)
 const parts=visible(art?.ops.slice(0,art.cursor)||[],scene.id)
 if(!parts.length)return 'G07'
 const sample=key(parts)
 if(action==='self'&&a.unsure&&a.seen.at(-1)===sample){a.outcome='self';advance(s);return ''}
 if(a.seen.includes(sample))return 'G19'
 const verdict=judge(r,parts)
 a.seen.push(sample)
 if(verdict==='pass'){
  if(!a.help)b.skills[skill]=false
  a.outcome='pass';advance(s)
  return r==='S1'?'BH7':r==='H1'?'AH7':'AH8'
 }
 a.focus=verdict;a.help=true;a.unsure=verdict==='unsure'
 if(verdict==='unsure')return a.feedback='unsure'
 a.count++
 if(a.count>=3)a.allow=true
 const first=r==='S1'?{start:'BH1',short:'BH2',direction:'BH3'}:{start:'AH1',short:'AH2',direction:r==='H1'?'AH3':'AH4'}
 return a.feedback=a.count===1?first[verdict]:a.count===2?(r==='S1'?'BH4':'AH5'):(r==='S1'?'BH6':'AH6')
}
