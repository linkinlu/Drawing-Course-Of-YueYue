/** 只检查 M01 样例引用。完整课包的入口、出口、资源摘要另由 M02 处理。 */
type SampleIndex={lessonId:string; scenes:readonly {sceneId:string;voiceId:string;exerciseId:string}[];voices:string[];paths:string[]}
export function checkSample(data:SampleIndex){
 const seen=new Set<string>(), problems:string[]=[]
 for(const scene of data.scenes){
   const id=data.lessonId+'/'+scene.sceneId
   if(seen.has(scene.sceneId)){problems.push(id+' 重复镜号');continue}
   seen.add(scene.sceneId)
   if(!data.voices.includes(scene.voiceId))problems.push(id+' 缺少音频 '+scene.voiceId)
   if(!data.paths.includes(scene.exerciseId))problems.push(id+' 缺少轨迹 '+scene.exerciseId)
 }
 return problems
}
