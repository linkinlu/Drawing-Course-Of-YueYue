import {season,tips,prompts,dictate,strokeNames,strokeLine,wordLine,sampleWords,voiceKey,textOf} from '../../content/chinese/season.ts'
import {writeFileSync,mkdirSync} from 'node:fs'
const rows=new Map()
const speaker={朵朵:'serena',米粒:'vivian',糖糖:'sohee'}
const direction={朵朵:'像坐在孩子身边讲绘本的温柔姐姐，声音清澈，带着笑意，语气有起伏，停顿自然。',米粒:'活泼的小猫女孩，声音清亮，好奇又惊喜，语气灵动，像发现了小秘密。',糖糖:'标准普通话，甜甜软软的小女孩，像和好朋友悄悄分享新发现，活泼自然。'}
function add(s,role='朵朵',lesson=0,kind='guide'){
 const text=textOf(s),id=voiceKey(text)
 if(rows.has(id)){if(rows.get(id).text!==text)throw Error(text);return}
 const instruct=kind==='word'?'小学语文女老师，示范普通话，声调准确，发音清楚自然。':direction[role]
 rows.set(id,{id,text,role,speaker:speaker[role],kind,lesson,instruct,seed:16000+rows.size})
}
for(const e of season)for(const s of e.scenes){
 if(s.kind==='story')for(const [role,t] of s.cast)add(t,role,e.n,'story')
 else{
  for(const t of [s.question,s.hint,s.explain])add(t,'朵朵',e.n)
  for(const t of s.text)add(t,'朵朵',e.n,'read')
 }
}
for(const w of Object.keys(sampleWords))add(wordLine(w),'朵朵',0,'word')
for(const w in tips){add(tips[w]);add(dictate(w),'朵朵',0,'word')}
for(const t of Object.values(prompts))add(t)
for(const s of strokeNames)add(strokeLine(s),'朵朵',0,'word')
const folder='quality/.tmp/a100'
mkdirSync(folder,{recursive:true})
const all=[...rows.values()]
writeFileSync(folder+'/yueSeason.json',JSON.stringify(all))
console.log('Recordings:',all.length)
// Extra listening is always child-initiated. Keep the quiz itself silent until a choice is made.
for(const e of season)for(const s of e.scenes){
 if(s.kind!=='read')continue
 const parts=s.text.flatMap(t=>t.match(/[一-龥]+/g)||[])
 for(const w of [...parts,...(s.evidence?[]:s.options)])if(w.length>1)add(w+'。','朵朵',e.n,'word')
}
const words=[...rows.values()].slice(all.length)
writeFileSync(folder+'/yueWords.json',JSON.stringify(words))
writeFileSync(folder+'/yueAll.json',JSON.stringify([...all,...words]))
console.log('Optional reading:',words.length)
