import {studies,type Skill} from '../../../content/lessons/studies.ts'
import type {Session,Library} from '../session/model.ts'
import type {Scene} from '../../../content/lessons/catalog.ts'
import type {Point,Stroke} from '../drawing/paper.ts'
import {visible} from './evaluate.ts'

export type Observation={skill:Skill;level:number;hint:boolean;result:'observed'|'self'|'later';at:number}
export function ability(n:number,s:Scene):Skill{
 if(s.color)return '色彩'
 if(s.finalWork)return '想象'
 if(n===60)return ({构思:'构图',动态:'动态',服装:'造型',道具:'观察',远方:'空间',近景:'空间',光影:'色彩'} as Record<string,Skill>)[s.title]||'想象'
 if(['投影','远景','近景','距离','中景','前后','后排','厚度'].includes(s.title))return '空间'
 if(['姿态','奔跑','跳跃','加油','迈步','飘动','方向','动作','蹲下','蓄力'].includes(s.title))return '动态'
 if(['五官','身体','头身','头形','脸形','车身'].includes(s.title))return '造型'
 return studies[n-1].skill
}
export function history(book:Library,skill:Skill,except?:string){
 return book.sessions.filter(s=>s.id!==except).flatMap(s=>Object.values(s.observations||{}).filter(o=>o.skill===skill).map(o=>({...o,lesson:s.lesson}))).sort((a,b)=>b.at-a.at)
}
export function support(book:Library,session:Session,s:Scene){
 const n=session.lesson
 if(n<=6)return 1
 if(n>=51)return 5
 const prior=history(book,ability(n,s),session.id)
 const base=n<=10?2:n<=20?3:n<=30?3:4
 const last=prior[0]
 const stronger=last&&(last.hint||last.result==='later')
 const fluent=prior.length>=2&&prior.slice(0,2).every(v=>!v.hint&&v.result==='observed')
 return Math.max(n>20?2:1,Math.min(5,base+(stronger?-1:fluent?1:0)))
}
function box(points:Point[]){
 let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity
 for(const p of points){l=Math.min(l,p.x);r=Math.max(r,p.x);t=Math.min(t,p.y);b=Math.max(b,p.y)}
 return {l,r,t,b,w:r-l,h:b-t,x:(l+r)/2,y:(b+t)/2}
}
// Hints are hypotheses about visible marks, never grades. Check only geometry
// appropriate for this task. A freely invented composition can always be kept.
export function reflection(s:Scene,ops:Stroke[]){
 const n=Number(s.id.split('-')[0])
 const ink=visible(ops,s.id).filter(p=>p.points.length>4)
 if(!ink.length)return
 const points=ink.flatMap(p=>p.points),area=box(points)
 if(s.finalWork)return 'ZA9021'
 const first=ink[0].points,a=first[0],b=first.at(-1)!
 if(['4-02','10-02','11-02','17-02','24-02','25-02','31-02','38-02'].includes(s.id)&&ink.length===1&&first.length>65&&Math.hypot(a.x-b.x,a.y-b.y)>Math.max(36,area.w*.26))return 'ZA9009'
 if(['11-04','17-03','25-03'].includes(s.id)){
  const head=visible(ops,n+'-02').flatMap(i=>i.points)
  if(head.length){
   const face=box(head)
   if(area.l<face.l-25||area.r>face.r+25||area.t<face.t-face.h*.55||area.b>face.b+25)return 'ZA9024'
  }
 }
 if(['8-04','14-03','14-04','18-04','42-03'].includes(s.id)&&ink.length>=2&&area.w<138)return 'ZA9010'
 if(['24-04','46-02'].includes(s.id)&&ink.length>=2){
   const widths=ink.map(p=>box(p.points).w)
   if(Math.min(...widths)>.82*Math.max(...widths))return 'ZA9011'
 }
 if(n===21&&s.id==='21-03'){
   const front=visible(ops,'21-02').flatMap(i=>i.points)
   if(front.length){const f=box(front);if(points.some(p=>Math.hypot((p.x-f.x)/(f.w||1),(p.y-f.y)/(f.h||1))<.32))return 'ZA9025'}
 }
 if(n%10===0&&s.id===n+'-02'&&area.w<100&&area.h<100)return 'ZA9026'
 if(ability(n,s)==='动态'&&area.w>100&&area.h<22)return 'ZA9018'
 if(ability(n,s)==='空间'&&['近景','中景'].includes(s.title)&&area.b<260)return 'ZA9012'
}
export const methods=['','描着画','找起点','看后画','看结构','自己想']
