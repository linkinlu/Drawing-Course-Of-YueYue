import {computed,ref,onUnmounted} from 'vue'

import {dialogue as lines} from '../../../content/common/dialogue.ts'

// Browser builds embed verified local files. Node contract tests inject their own clips.
const files=import.meta.env?.MODE?import.meta.glob<string>('../../../content/voices/*.{wav,mp3}',{
 query:'?url',eager:true,import:'default'
}):{}
export function voiceBank(sources:Record<string,string>){
 const bank=new Map<string,string>()
 for(const [path,url] of Object.entries(sources)){
   const id=path.split('/').at(-1)!.split('.')[0]
   if(lines[id]?.text)bank.set(lines[id].text,url)
 }
 return bank
}
const recordings=voiceBank(files)
export const recordingFor=(text:string)=>recordings.get(text)

const muted=ref(false)
try{muted.value=localStorage.getItem('mili.quiet')==='1'}catch{/* session only */}

// Reuse the player unlocked by the child's first gesture across screen changes.
// A late callback from a cancelled play() must never stop the next speaker.
let player:HTMLAudioElement|undefined
let stopCurrent:(()=>void)|undefined
export function useReader(bank=recordings){
 const reading=ref(false),failed=ref(false)
 const available=computed(()=>bank.size>0&&!failed.value)
 let timer=0,generation=0
 function silence(){
   ++generation
   clearTimeout(timer)
   if(stopCurrent===silence){
     stopCurrent=undefined
     if(player){player.onended=player.onerror=null;player.pause()}
   }
   reading.value=false
 }
 function say(text:string,slow=false,offset=0){
   stopCurrent?.()
   if(!text||muted.value||document.hidden)return
   const url=bank.get(text)
   failed.value=!url
   if(!url)return
   const request=++generation
   function finish(error:boolean){
     if(request!==generation)return
     silence()
     failed.value=error
   }
   try{
     const audio=player??=new Audio()
     stopCurrent=silence
     audio.src=url
     audio.playbackRate=slow?.83:1
     if(offset>0)audio.currentTime=offset
     reading.value=true
     audio.onended=()=>finish(false)
     audio.onerror=()=>finish(true)
     timer=window.setTimeout(()=>finish(true),Math.max(14000,text.length*800+4000))
     void audio.play().catch(()=>finish(true))
   }catch{finish(true)}
 }
 function position(){return stopCurrent===silence?player?.currentTime||0:0}
 function clock(){
   if(stopCurrent!==silence||!player||!Number.isFinite(player.duration)||player.duration<=0)return
   return {position:player.currentTime*1000,duration:player.duration*1000}
 }
 function mute(){
   muted.value=!muted.value
   if(muted.value)stopCurrent?.()
   try{localStorage.setItem('mili.quiet',muted.value?'1':'0')}catch{/* optional */}
 }
 function hidden(){if(document.hidden)silence()}
 // Lesson screens capture the playback position before this generic handler.
 document.addEventListener('visibilitychange',hidden)
 onUnmounted(()=>{silence();document.removeEventListener('visibilitychange',hidden)})
 return {muted,mute,say,silence,reading,position,clock,available}
}
