import {computed,onUnmounted,ref} from 'vue'
import {type Clip,lines,readings} from '../../../../content/chinese/river'
const clips=import.meta.glob('../../../../content/chinese/audio/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>
const sources=Object.fromEntries(Object.entries(clips).map(([key,url])=>[key.split('/').pop()!.slice(0,-4),url]))
const key='yue.chinese.river.v1'
const scenes=['intro','find','discovery','down','up','mountain','trace','hide','memory','parcel','done'] as const
type Stage=typeof scenes[number]
type Page='home'|'map'|'preview'|'clues'|'book'|'play'
const dialogue:Record<Stage,Clip[]>={
 intro:['hello','sound','listen','note'],find:['find'],discovery:['found','chase','lost'],
 down:['arrow'],up:['right','up'],mountain:['peak','shape'],trace:['trace','one'],
 hide:['hide'],memory:['recall'],parcel:['reveal','mark','secret','end'],done:['finish']
}
const auto:Partial<Record<Stage,Stage>>={intro:'find',discovery:'down',mountain:'trace',hide:'memory',parcel:'done'}
const blank=()=>({stage:'intro' as Stage,done:false,attempts:[] as {task:string;choice:string;guided:boolean}[],
 words:[] as Clip[],writes:[] as {ink:string[];hint:number;match:boolean}[],traced:false})
function load(){
 try{
  const record=JSON.parse(localStorage.getItem(key)||'null') as ReturnType<typeof blank>
  if(record&&scenes.includes(record.stage)&&Array.isArray(record.words)&&Array.isArray(record.writes)&&Array.isArray(record.attempts))return record
 }catch{/* Start in memory if storage is unavailable. */}
 return blank()
}
export function useEpisode(){
 const saved=ref(load()),book=ref(saved.value),page=ref<Page>('home'),preview=ref(false),failedSave=ref(false)
 const stage=computed(()=>book.value.stage)
 const position=computed(()=>scenes.indexOf(stage.value))
 const voice=new Audio(),clip=ref<Clip>('hello'),paused=ref(false),playing=ref(false),progress=ref(0),blocked=ref(false)
 const wrong=ref(0),locked=ref(false),assisted=ref(false),waiting=ref(false),extra=ref(false)
 let needsReview=false
 let token=0,timer:number|undefined,run:Clip[]=[],after:(()=>void)|undefined
 function save(){
  if(preview.value)return
  try{localStorage.setItem(key,JSON.stringify(saved.value))}catch{failedSave.value=true}
 }
 function silence(){
  token++;clearTimeout(timer);voice.onended=null;voice.onerror=null;voice.ontimeupdate=null;voice.pause()
  playing.value=false;progress.value=0;blocked.value=false;paused.value=false
 }
 function queue(ids:Clip[],complete?:()=>void){
  silence();run=ids;after=complete
  const id=token
  function next(){
   if(id!==token||paused.value)return
   if(!run.length){playing.value=false;progress.value=0;const cb=after;after=undefined;cb?.();return}
   clip.value=run[0]
   voice.src=sources[clip.value]||''
   playing.value=true;progress.value=0
   voice.ontimeupdate=()=>{progress.value=voice.currentTime/(voice.duration||1)}
   const fail=()=>{if(id===token){playing.value=false;blocked.value=true}}
   voice.onerror=fail
   voice.onended=()=>{if(id===token){run=run.slice(1);timer=window.setTimeout(next,290)}}
   voice.play().catch(fail)
  }
  next()
 }
 function say(id:Clip){queue([id])}
 function replay(){
  if(locked.value||blocked.value||playing.value)queue(run.length?run:[clip.value],after)
  else say(clip.value)
 }
 function pause(){
  if(paused.value){
   paused.value=false
   if(voice.ended||!run.length)queue(run,after)
   else voice.play().catch(()=>{blocked.value=true;playing.value=false})
  }else{paused.value=true;voice.pause()}
 }
 function enter(s:Stage){
  wrong.value=0;assisted.value=false;locked.value=false;waiting.value=false;extra.value=false
  book.value.stage=s
  if(s==='done')book.value.done=true
  save()
  const last=book.value.writes.at(-1)
  const to=s==='mountain'&&last?.match&&last.hint===0?'memory':auto[s]
  waiting.value=!!to||s==='up'
  queue(dialogue[s],()=>{waiting.value=false;if(to)enter(to)})
 }
 function start(adult=false){
  preview.value=adult;page.value='play'
  book.value=adult?blank():saved.value
  needsReview=false
  enter(book.value.stage==='done'?'intro':stage.value)
 }
 function leave(to:Page='home'){
  silence();book.value=saved.value;preview.value=false;page.value=to
 }
 function read(id:Clip){
  if(page.value==='play'){
   assisted.value=true;book.value.words.push(id);save()
  }
  say(id)
 }
 function choose(answer:string){
  const s=stage.value
  if(waiting.value||paused.value||!['find','down','up'].includes(s))return
  book.value.attempts.push({task:extra.value?'bridge':s,choice:answer,guided:assisted.value||wrong.value>0})
  save()
  if(answer===(s==='up'&&!extra.value?'上':'下')){
   if(s==='up'&&needsReview&&!extra.value){
    extra.value=true;wrong.value=0;assisted.value=false;say('another');return
   }
   enter(s==='find'?'discovery':s==='down'?'up':'mountain')
   return
  }
  needsReview=true;wrong.value++
  say(extra.value?'help':s==='find'?wrong.value===1?'bird':'help':s==='down'?'direction':'higher')
 }
 function step(n:number){say((['one','two','three'] as const)[n])}
 function complete(match:boolean,hint:number,ink:string[]){
  if(stage.value==='trace'){
   book.value.traced=true;save();enter('hide')
  }else{
   book.value.writes.push({ink,hint,match});save()
   if(match){locked.value=true;queue(['good'],()=>enter('parcel'))}
   else say('compare')
  }
 }
 function advance(){
  if(locked.value){enter('parcel');return}
  if(stage.value==='up'&&waiting.value){waiting.value=false;say('up');return}
  const to=auto[stage.value]
  if(to)enter(to)
  else if(stage.value==='trace')enter('hide')
  else if(stage.value==='memory')enter('parcel')
 }
 onUnmounted(silence)
 return {saved,page,stage,preview,position,clip,paused,playing,progress,blocked,wrong,locked,waiting,failedSave,extra,
  lines,readings,start,enter,leave,say,read,replay,pause,choose,step,complete,advance}
}
