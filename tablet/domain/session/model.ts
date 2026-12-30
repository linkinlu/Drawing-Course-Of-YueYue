import type {Observation} from '../practice/growth.ts'
import {packFor,lookup,type Lesson,type Mode,type Rule,type Pack} from '../../../content/lessons/catalog.ts'
import type {Stroke} from '../drawing/paper.ts'
import type {LocalPicture} from '../practice/imported.ts'
import {palette} from '../../../content/lessons/L01/step.ts'
export type Outcome='drawing'|'photo'|'paper_only'|'no_art'|'oral'
export type Attempt={count:number;seen:string[];help:boolean;allow:boolean;unsure:boolean;feedback:string;focus?:'start'|'short'|'direction'|'unsure';outcome?:'skip'|'pass'|'self'}
export type Position={scene:string;part:number;back?:string;helpCount:number}
export type Session={
 studioVersion?:2;observations?:Record<string,Observation>;dream?:number;
 id:string;lesson:Lesson;version:string;mode:Mode;entry:'direct'|'next'|'alternate';updated:number;
 positions:Partial<Record<Mode,Position>>; attempts:Partial<Record<Rule,Attempt>>;
 draft?:string;result?:{kind:Outcome;art?:string;at:number};finished?:number
}
export type Art={
 id:string;rev:number;title:string;updated:number;created:number;kind:'class'|'free'|'photo';
 picture?:string;source?:string;session?:string;base:0|Lesson;finished:boolean;ops:Stroke[];cursor:number;photo?:string
}
export type SketchProgress={step:number;done:boolean}
export type Library={format:1;sketches?:Record<string,SketchProgress>;pictures?:LocalPicture[];seq:number;sessions:Session[];works:Art[];skills:{short?:boolean;slant?:boolean};imported?:string}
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
 const id=entry==='alternate'?(mode==='paper'&&p.prep.length?p.prep[0].id:'3-04'):p.scenes[0].id
 return {id:uid(),lesson:n,studioVersion:2,version:p.version,mode,entry,positions:{[mode]:atScene(id)},attempts:{},updated:0}
}
// Keep a separate session per surface so finishing a paper drawing never
// consumes a tablet draft. Switching after the intro starts at the first
// drawing demonstration if the other surface has no prior work yet.
export function changeSurface(s:Session,mode:Mode){
 const next=begin(s.lesson,mode,s.entry)
 if(s.dream!==undefined)next.dream=s.dream
 const p=packFor(s.lesson)
 if(current(s).layout==='story')next.positions[mode]={...pos(s)}
 else next.positions[mode]=atScene(mode==='paper'&&p.prep.length?p.prep[0].id:p.scenes.find(t=>t.layout!=='story')!.id)
 return next
}
export function touch(lib:Library,s:Session){
 s.updated=lib.seq+1
 lib.sessions=[s,...lib.sessions.filter(x=>x.id!==s.id)]
}
export function attempt(s:Session,r:Rule){
 return s.attempts[r]??={count:0,seen:[],help:false,allow:false,unsure:false,feedback:''}
}
export function paperScenes(p:Pack){
 const first=p.scenes.findIndex(t=>t.layout!=='story')
 return [...p.scenes.slice(0,first),...p.prep,...p.scenes.slice(first)]
}
export function positionIn(p:Pack,id:string){return p.scenes.findIndex(t=>t.id===id)}
// Legacy archives may have a second position or an already collected photo.
// Read them without rewriting old results or discarding the original position.
export const completed=(s:Session)=>!!s.finished||(s.mode==='paper'&&!!s.result)
export function tabletPosition(s:Session):Position{
 if(s.positions.tablet)return s.positions.tablet
 const p=packFor(s.lesson),old=pos(s)
 if(current(s).layout==='prep')return atScene(old.back||p.scenes[3].id)
 return {...old}
}
export function resumeTablet(s:Session){
 if(completed(s))throw Error('已完成的课程不能续画')
 s.positions.tablet=tabletPosition(s)
 s.mode='tablet'
}
export function advance(s:Session,warm=false){
 if(s.finished)return
 const p=packFor(s.lesson),here=pos(s),t=current(s)
 if(t.checkpoint&&!here.part){here.part=1;return}
 if(t.finalWork&&!s.result)throw Error('请先确认作品')
 if(s.mode==='paper'){
   if(t.layout==='prep'){
     const next=p.prep[p.prep.indexOf(t)+1]
     s.positions.paper=next?atScene(next.id,here.back):atScene(here.back||p.scenes[3].id)
     return
   }
   const next=p.scenes[positionIn(p,t.id)+1]
   if(next)s.positions.paper=t.layout==='story'&&next.layout!=='story'&&p.prep.length?atScene(p.prep[0].id,next.id):atScene(next.id)
   return
 }
 const next=t.layout==='warmup'?'3-04':warm&&t.id==='3-03'?'3-X':p.scenes[positionIn(p,t.id)+1]?.id
 if(next)s.positions.tablet=atScene(next)
}
// A photo is a gallery snapshot. It must not complete the current step.
export function savePaperPhoto(lib:Library,s:Session,photo:string){
 if(s.mode!=='paper'||s.finished||!/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(photo))throw Error('无法收藏纸上画')
 const art=newArt(s.lesson,packFor(s.lesson).artwork,s.id)
 putArt(lib,{...art,photo,kind:'photo',finished:true})
 if(s.result)s.result={...s.result,kind:'photo',art:art.id}
}
export function collectPaper(lib:Library,s:Session){
 if(s.result)return
 if(s.mode!=='paper'||!current(s).finalWork)throw Error('请先完成纸上练习')
 const art=lib.works.filter(a=>a.session===s.id&&a.kind==='photo').sort((a,b)=>b.created-a.created)[0]
 s.result={kind:art?'photo':'paper_only',art:art?.id,at:Date.now()}
 advance(s)
}
export function result(lib:Library,s:Session,kind:Exclude<Outcome,'photo'|'paper_only'>){
 if(s.result)return
 if(s.mode!=='tablet'||!current(s).finalWork||!['drawing','oral','no_art'].includes(kind)||
   (kind==='oral'&&s.lesson!==3)||(kind==='no_art'&&s.lesson===3))throw Error('结局和步骤不匹配')
 let art:Art|undefined
 if(kind==='drawing'){
   const work=findArt(lib,s.draft)
   if(!work||work.session!==s.id||!work.cursor)throw Error('还没有画稿')
   art={...work,finished:true}
 }else if(s.draft){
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
 if(!a||a.finished||!s||!completed(s)||s.mode!=='paper')throw Error('无法转为自由画')
 delete s.draft
 putArt(lib,{...a,kind:'free',session:undefined})
}
export const defaults={color:palette[0],size:11}
