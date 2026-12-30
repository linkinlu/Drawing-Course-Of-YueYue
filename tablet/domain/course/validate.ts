import {type Pack} from '../../../content/lessons/catalog.ts'
import {lines} from '../../../content/common/lines.ts'
import {paths} from '../../../content/lessons/paths.ts'

export function inspect(p:Pack, audio:string[]=[],tracks=paths){
 const errors:string[]=[],missingAudio:string[]=[],ids=new Set<string>()
 const body=[...p.scenes,...p.prep,...(p.warm?[p.warm]:[])]
 for(const s of body){
   const key=p.lessonId+'/'+s.id
   if(ids.has(s.id)||!s.id.startsWith(p.lesson+'-'))errors.push(key+' 镜号重复或不匹配')
   ids.add(s.id)
   if(s.rule&&({'1-04':'H1','1-05':'H2','2-04':'S1'} as Record<string,string>)[s.id]!==s.rule)errors.push(key+' 禁止判定')
   if(s.layout==='color'&&(!s.color||s.color.swatches.length<2||s.color.swatches.some(c=>!/^#[0-9a-f]{6}$/i.test(c))))errors.push(key+' 色彩示范缺失')
   if(s.layout==='large'&&!s.rule)errors.push(key+' 缺练习规则')
   if(s.rule&&!s.path)errors.push(key+' 缺示范')
   if(s.path){
     const trail=tracks[s.path]
     if(!trail?.length||trail.some(row=>row.length<2||row.some(([x,y])=>!(x>=0&&x<=1000&&y>=0&&y<=750))))errors.push(key+' 缺失或无效轨迹 '+s.path)
   }
   if(!s.cues.length||s.checkpoint&&!s.cues.includes(s.checkpoint))errors.push(key+' 等待点或台词无效')
   for(const id of new Set([...s.cues,...s.paperCues,...s.help?[s.help]:[]])){
     if(!lines[id]?.text)errors.push(key+' 缺字幕 '+id)
     if(!audio.includes(id))missingAudio.push(key+' 缺录音 '+id)
   }
 }
 if(!p.version||p.scenes.filter(s=>s.finalWork).length!==1||p.scenes.at(-1)?.layout!=='finale')errors.push(p.lessonId+' 结局配置错误')
 return {errors,missingAudio,playable:!errors.length,voiced:!errors.length&&!missingAudio.length}
}
