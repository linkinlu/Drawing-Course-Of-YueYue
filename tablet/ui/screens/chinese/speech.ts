import {onUnmounted,ref} from 'vue'
import {type Line,type Speaker,voiceKey,textOf} from '../../../../content/chinese/season'
const urls=import.meta.glob('../../../../content/chinese/season-audio/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>
export const guide=(text:string):Line=>['朵朵',text]
export function useSpeech(){
 const speaker=ref<Speaker>('朵朵'),caption=ref(''),progress=ref(0),playing=ref(false),paused=ref(false),blocked=ref(false)
 const voice=new Audio()
 let run=0,delay:number|undefined,done:undefined|(()=>void),sequence:Line[]=[]
 function stop(){
  ++run;clearTimeout(delay);voice.onerror=null;voice.onended=null;voice.ontimeupdate=null;voice.pause()
  playing.value=false;paused.value=false;blocked.value=false;progress.value=0
  done=undefined;sequence=[]
 }
 function speak(lines:Line[],end?:()=>void){
  stop();sequence=lines;done=end
  const token=run
  function next(){
   if(token!==run||paused.value)return
   if(!sequence.length){playing.value=false;const cb=done;done=undefined;cb?.();return}
   const [role,t]=sequence[0]
   speaker.value=role;caption.value=textOf(t);progress.value=0;playing.value=true
   const filename=voiceKey(t)+'.mp3'
   const fail=()=>{if(token===run){playing.value=false;blocked.value=true}}
   voice.onerror=fail
   voice.ontimeupdate=()=>{progress.value=voice.currentTime/(voice.duration||1)}
   voice.onended=()=>{if(token!==run)return;sequence=sequence.slice(1);delay=window.setTimeout(next,250)}
   voice.src=urls['../../../../content/chinese/season-audio/'+filename]
   voice.play().catch(fail)
  }
  next()
 }
 const say=(s:string,cb?:()=>void)=>speak([guide(s)],cb)
 function repeat(){
  if(playing.value||blocked.value)speak(sequence,done)
  else speak([[speaker.value,caption.value]])
 }
 function pause(){
  paused.value=!paused.value
  if(paused.value)voice.pause()
  else if(voice.ended||!sequence.length)speak(sequence,done)
  else voice.play().catch(()=>{blocked.value=true;playing.value=false;paused.value=false})
 }
 onUnmounted(stop)
 return {speaker,caption,progress,playing,paused,blocked,speak,say,pause,repeat,stop}
}
