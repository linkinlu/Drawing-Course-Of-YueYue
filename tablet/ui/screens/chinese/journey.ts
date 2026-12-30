import {computed,ref,watch,type Ref} from 'vue'
import {season, type Chapter, type Scene} from '../../../../content/chinese/season'
const key='yue.chinese.season.v1'
export type Writing={kind:'write';word:string;mode:'trace'|'recall'|'review'}
export type Beat=Scene|Writing
type Review={word:string;hint:number;matched:boolean;episode:number;date:number;mode:Writing['mode'];ink:string[]}
type Answer={episode:number;beat:number;choices:number[];mistakes:number;help:string[];skipped:boolean}
export type RecordBook={finished:number;current:number;beat:number;answers:Answer[];ink:Review[];review:string}
const blank=():RecordBook=>({finished:1,current:2,beat:0,answers:[],ink:[],review:''})
function restore(){
 try{
  const data=JSON.parse(localStorage.getItem(key)||'null') as RecordBook
  if(data&&Number.isInteger(data.current)&&data.current>=2&&data.current<=12&&Array.isArray(data.answers)&&Array.isArray(data.ink))return data
 }catch{/* Storage may be disabled. */}
 return blank()
}
export function journey(first:Ref<{done:boolean}>){
 const book=ref(restore()),failed=ref(false)
 const unlocked=computed(()=>first.value.done?book.value.current:1)
 const finished=computed(()=>first.value.done?book.value.finished:0)
 watch(book,b=>{try{localStorage.setItem(key,JSON.stringify(b))}catch{failed.value=true}},{deep:true,flush:'sync'})
 return {book,unlocked,finished,failed}
}
// Keep daily review to one earlier character. Pick an overdue character if it
// needed help on a previous day, otherwise follow the story's spaced callbacks.
export function reviewFor(chapter:Chapter,book:RecordBook){
 if(chapter.n===12||chapter.write.length>1||chapter.n===2)return chapter.review
 if(book.review)return book.review
 const latest=new Map<string,Review>()
 for(const item of book.ink)if(item.mode!=='trace'&&item.episode<chapter.n)latest.set(item.word,item)
 const due=[...latest.values()].filter(w=>(!w.matched||w.hint>0)&&w.episode<chapter.n-1).sort((a,b)=>a.date-b.date)
 return due[0]?.word||chapter.review
}
export function plan(chapter:Chapter,review:string){
 const list:Beat[]=[]
 // Open on the story. Pause at a scene change, without interrupting a chain of clues.
 const interlude=chapter.scenes.findIndex((scene,i)=>i>0&&scene.kind==='story')
 const last=chapter.scenes.map(s=>s.kind).lastIndexOf('read')
 chapter.scenes.forEach((scene,i)=>{
  if(i===interlude&&review)list.push({kind:'write',word:review[0],mode:'review'})
  list.push(scene)
  if(i===last)for(const word of review.slice(1))list.push({kind:'write',word,mode:'review'})
  if(i===last)for(const word of chapter.write){
   list.push({kind:'write',word,mode:'trace'})
   list.push({kind:'write',word,mode:'recall'})
  }
 })
 return list
}
export const titles=['山上还是山下',...season.map(e=>e.title)]
export const clues=['红丝带下面藏着半个白白的印子。',...season.map(e=>e.clue)]
export const groups=['山上下',...season.map(e=>e.words)]
