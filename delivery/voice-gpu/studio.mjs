import {dreamLines} from '../../content/lessons/dreamScripts.ts'
import {studioLines} from '../../content/lessons/studies.ts'
import {mkdirSync,writeFileSync} from 'node:fs'
const speakers={朵朵:'serena',米粒:'vivian',糖糖:'vivian'}
const direction={朵朵:'像坐在七岁孩子身边的温柔美术老师，清晰自然的普通话，声音明亮，有笑意。动作之间短暂停顿，亲切耐心。',米粒:'好奇活泼的小猫女孩，标准普通话，声音清亮，像在和小朋友分享新发现，语调有起伏。',糖糖:'标准普通话小女孩童声，音调高，声音甜软清亮，语气活泼可爱，带着笑意和惊喜，语速适中，吐字清楚，讲得连贯。'}
const folder='quality/.tmp/a100'
mkdirSync(folder,{recursive:true})
const rows=Object.entries({...studioLines,...dreamLines}).map(([id,{speaker:role,text}])=>({
 id,text:text.replace('玥玥','月月'),role,speaker:speakers[role],instruct:direction[role],
 seed:(role==='糖糖'?731000:31000)+Number(id.slice(2))
}))
for(const [name,part] of [['artStudio',rows],['artFirst',rows.filter(r=>Number(r.id.slice(2))<2100)],['artRest',rows.filter(r=>Number(r.id.slice(2))>=2100)]]){
 writeFileSync(folder+'/'+name+'.json',JSON.stringify(part))
 console.log(name,part.length)
}
