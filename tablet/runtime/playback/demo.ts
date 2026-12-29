import {ref,computed,onUnmounted} from 'vue'
import {step} from '../../../content/lessons/L01/step.ts'

import {recordingFor} from './reader.ts'
export const bundled=recordingFor(step.spokenText)
export function useDemo(useTestClip=true){
  const progress=ref(0), status=ref<'idle'|'playing'|'paused'>('idle'), muted=ref(false)
  const error=ref(''), external=ref(false)
  let frame=0, generation=0, startTime=0, duration=step.durationMs as number, speed=1
  let audio:HTMLAudioElement|undefined, url:string|undefined, ctx:AudioContext|undefined
  const active=computed(()=>status.value!=='idle')
  const phases=[step.anchors.down,step.anchors.move,step.anchors.stop,step.anchors.up]
  const phase=computed(()=>phases.filter(t=>progress.value>=t).length)
  let lastPhase=-1
  function cue(){
    if(!ctx||muted.value||!phase.value||audio) return
    const osc=ctx.createOscillator(), vol=ctx.createGain(), t=ctx.currentTime
    osc.frequency.value=500; vol.gain.setValueAtTime(0.075,t);vol.gain.exponentialRampToValueAtTime(0.0001,t+0.09)
    osc.connect(vol);vol.connect(ctx.destination);osc.start();osc.stop(t+0.1)
  }
  function stop() {
    generation++; cancelAnimationFrame(frame)
    audio?.pause(); audio=undefined;status.value='idle'; progress.value=0;lastPhase=-1
  }
  function pause(){
    if(status.value!=='playing')return
    generation++;cancelAnimationFrame(frame);audio?.pause();status.value='paused'
  }
  function resume(){
    const run=++generation
    status.value='playing'
    const tick=()=>{
      if(run!==generation)return
      const p=audio? (audio.duration?audio.currentTime/audio.duration:0) : (performance.now()-startTime)/duration
      if(audio?.ended||p>=1){stop();return}
      progress.value=p
      if(phase.value!==lastPhase){lastPhase=phase.value;cue()}
      frame=requestAnimationFrame(tick)
    }
    if(audio){
      audio.playbackRate=speed
      audio.play().then(()=>{if(run===generation)tick()}).catch(()=>{
        if(run===generation){stop();error.value='录音无法播放，请检查音频文件'}
      })
    }else{
      if(!muted.value && window.AudioContext){
        try{ctx??=new AudioContext();void ctx.resume()}catch{error.value='当前设备只能看动画'}
      }
      startTime=performance.now()-progress.value*duration; tick()
    }
  }
  function play(slow=false,ms:number=step.durationMs){
    stop();error.value='';speed=slow?0.7:1;duration=ms/speed
    if(url||(useTestClip&&bundled)){audio=new Audio(url||bundled); audio.muted=muted.value}
    resume()
  }
  function replace(file:File) {
    if (!/^audio\//.test(file.type)||file.size>6_000_000)throw Error('请选择 6 MB 内的音频')
    stop();if(url)URL.revokeObjectURL(url)
    url=URL.createObjectURL(file);external.value=true
  }
  function mute(){muted.value=!muted.value;if(audio)audio.muted=muted.value}
  onUnmounted(()=>{stop();if(url)URL.revokeObjectURL(url);void ctx?.close()})
  return {active,phase,status,progress,play,pause,resume,stop,muted,mute,error,external,replace}
}
