import {packFor,lookup,type Lesson,type Mode,type Rule,type Pack} from '../../../content/lessons/catalog.ts'
import type {Stroke} from '../drawing/paper.ts'
import {palette} from '../../../content/lessons/L01/step.ts'
export type Outcome='drawing'|'photo'|'paper_only'|'no_art'|'oral'
export type Attempt={count:number;seen:string[];help:boolean;allow:boolean;unsure:boolean;feedback:string;focus?:'start'|'short'|'direction'|'unsure';outcome?:'skip'|'pass'|'self'}
export type Position={scene:string;part:number;back?:string;helpCount:number}
export type Session={
 id:string;lesson:Lesson;version:string;mode:Mode;entry:'direct'|'next'|'alternate';updated:number;
 positions:Partial<Record<Mode,Position>>; attempts:Partial<Record<Rule,Attempt>>;
 draft?:string;result?:{kind:Outcome;art?:string;at:number};finished?:number
}
export type Art={
 id:string;rev:number;title:string;updated:number;created:number;kind:'class'|'free'|'photo';
 source?:string;session?:string;base:0|Lesson;finished:boolean;ops:Stroke[];cursor:number;photo?:string
}
export type Library={format:1;seq:number;sessions:Session[];works:Art[];skills:{short?:boolean;slant?:boolean};imported?:string}
export const emptyBook=():Library=>({format:1,seq:0,sessions:[],works:[],skills:{}})
// LAN HTTP may not expose randomUUID.
export function uid(){return Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(16).padStart(8,'0')).join('')}
export function newArt(base:Art['base'],title:string,session?:string):Art{
 const now=Date.now()
 return {id:uid(),title,created:now,updated:now,kind:session?'class':'free',base,session,ops:[],cursor:0,finished:false,rev:0}
}
export function putArt(lib:Library,a:Art){
 const old=lib.works.find(x=>x.id===a.id)
 if(old?.finished&&old.kind!=='free')throw Error('课堂原作不能修改')
 lib.works=[{...a,rev:(old?.rev??0)+1,updated:Date.now()},...lib.works.filter(w=>w.id!==a.id)]
}
export const atScene=(scene:string,back?:string):Position=>({scene,part:0,helpCount:0,back})
export const pos=(s:Session)=>s.positions[s.mode]!
export const current=(s:Session)=>lookup(packFor(s.lesson),pos(s).scene)!
export const findArt=(b:Library,id?:string)=>b.works.find(a=>a.id===id)
export function begin(n:Lesson,mode:Mode,entry:Session['entry']='direct'):Session{
 const p=packFor(n)
 const id=entry==='alternate'?(mode==='tablet'?'3-04':'3-P1'):p.scenes[0].id
 return {id:uid(),lesson:n,version:p.version,mode,entry,positions:{[mode]:atScene(id)},attempts:{},updated:0}
}
export function touch(lib:Library,s:Session){
 s.updated=lib.seq+1
 lib.sessions=[s,...lib.sessions.filter(x=>x.id!==s.id)]
}
export function attempt(s:Session,r:Rule){
 return s.attempts[r]??={count:0,seen:[],help:false,allow:false,unsure:false,feedback:''}
}
export function positionIn(p:Pack,id:string){return p.scenes.findIndex(t=>t.id===id)}
export function switchMode(s:Session,prep=false){
 if(s.result)return
 const p=packFor(s.lesson),prev=pos(s),mode=s.mode==='tablet'?'paper':'tablet'
 const to=positionIn(p,prev.scene)<0?(prev.back||p.scenes[3].id):prev.scene
 s.mode=mode
 s.positions[mode]??=mode==='paper'&&prep&&positionIn(p,to)>=3?atScene(p.prep[0].id,to):atScene(to)
}
export function advance(s:Session,warm=false){
 if(s.finished)return
 const p=packFor(s.lesson),here=pos(s),t=current(s)
 if(t.checkpoint&&!here.part){here.part=1;return}
 const prep=p.prep.findIndex(x=>x.id===here.scene)
 const n=positionIn(p,here.scene)
 let next:string
 if(prep>=0){
   const more=p.prep[prep+1]
   s.positions[s.mode]=more?atScene(more.id,here.back):atScene(here.back||p.scenes[3].id)
   return
 }
 if(t.layout==='warmup')next='3-04'
 else if(warm&&t.id==='3-03'&&s.mode==='tablet')next='3-X'
 else if(n===2&&s.mode==='paper')next=p.prep[0].id
 else {
   if(t.finalWork&&!s.result)throw Error('请先确认作品')
   if(!p.scenes[n+1])return
   next=p.scenes[n+1].id
 }
 s.positions[s.mode]=atScene(next)
}
export function result(lib:Library,s:Session,kind:Outcome,photo?:string){
 if(s.result)return
 if(!current(s).finalWork||((kind==='photo'||kind==='paper_only')!==(s.mode==='paper'))||
   (kind==='oral'&&s.lesson!==3)||(kind==='no_art'&&s.lesson===3))throw Error('结局和步骤不匹配')
 let art:Art|undefined
 if(kind==='drawing'){
   const work=findArt(lib,s.draft)
   if(!work||work.session!==s.id||!work.cursor)throw Error('还没有画稿')
   art={...work,finished:true}
 }else if(kind==='photo'){
   if(!photo)throw Error('需要确认照片')
   art={...newArt(s.lesson,packFor(s.lesson).artwork,s.id),kind:'photo',finished:true,photo}
 }else if(s.mode==='tablet'&&s.draft){
   lib.works=lib.works.filter(x=>x.id!==s.draft)
   delete s.draft
 }
 if(art)putArt(lib,art)
 s.result={kind,art:art?.id,at:Date.now()}
 advance(s)
}
export function finish(s:Session){
 if(!s.result||current(s)!==packFor(s.lesson).scenes.at(-1))throw Error('请先走完故事')
 s.finished??=Date.now()
}
export function detach(lib:Library,id:string){
 const a=findArt(lib,id),s=lib.sessions.find(x=>x.draft===id)
 if(!a||a.finished||!s?.finished||s.mode!=='paper')throw Error('无法转为自由画')
 delete s.draft
 putArt(lib,{...a,kind:'free',session:undefined})
}
export const defaults={color:palette[0],size:11}
