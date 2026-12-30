// Generate from the runtime dialogue, including paper, hint and shared step cues.
import { dialogue } from '../../content/common/dialogue.ts'
import { catalog, scenesOf } from '../../content/lessons/catalog.ts'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const out = new URL('../../quality/.tmp/a100/', import.meta.url)
const preview = JSON.parse(await readFile(new URL('./lesson01.json', import.meta.url),'utf8'))
const directions = Object.fromEntries(preview.map(row=>[row.id,row.instruct]))
const actors = {朵朵:'serena',米粒:'vivian',糖糖:'sohee'}
const special = {
  B02:directions.A01, B04:'活泼的小猫女孩，清亮的普通话。先安静听，发现自己肚子叫，忍不住笑起来。',
  B05:'标准普通话，甜甜软软的小女孩，兴奋地招呼大家仔细听。', B06:'温柔的绘本老师，轻快地模仿糖针落下的声音，笑着问孩子。',
  C02:'温柔的绘本老师微笑着讲故事，提到神秘客人时声音轻一点，充满期待。',
  C04:'用标准普通话说，甜甜软软的小女孩，压低声音，像悄悄告诉好朋友一个秘密。', C05:directions.A15,
}
function direction(key,role,words) {
  if (special[key]) return special[key]
  if (role==='朵朵') {
    if (/^[ABC]H|^GT|^G\d/.test(key)) return directions.G02
    if (/^(GS|[ABC]P)/.test(key) || /抬起|点住|起笔|慢慢画/.test(words))
      return '温柔的绘本老师在孩子身边示范画画。动作清楚，分句之间稍微停顿，语速自然舒缓。'
    if (words.includes('？')) return '温柔的绘本老师，带着好奇和微笑问身边的小朋友，亲切自然。'
    if (words.includes('！')) return directions.A20
    if (/色|调一调|点亮|颜料/.test(words)) return '温柔的绘本老师，和小朋友一起发现颜色的秘密，说话清楚，语气轻快自然。'
    if (/你|试一试|试试|自己|吧/.test(words)) return directions.A16
    return '温柔的绘本老师坐在小朋友身旁，微笑着示范画画，亲切自然，分句之间稍作停顿。'
  }
  if (role==='米粒') {
    if (words.includes('？')) return '活泼的小猫女孩，清亮的普通话，带着好奇和期待向小朋友提问。'
    if (/秘密|悄悄|听|藏/.test(words)) return '活泼的小猫女孩，声音清亮，轻声和小朋友分享刚发现的秘密。'
    return '活泼的小猫女孩，清亮的普通话。像在和好朋友分享有趣的发现，开心又俏皮。'
  }
  if (words.includes('？')) return directions.A18
  if (/悄悄|听|秘密|想|希望/.test(words)) return '标准普通话，甜甜软软的小女孩，带着笑意，轻声对朋友说心里话，吐字清楚。'
  return '用标准普通话说，甜甜软软的小女孩，和小伙伴分享新发现，眼睛里有笑意，吐字清晰。'
}
const lessons = new Map()
for(const lesson of catalog) {
  for (const scene of scenesOf(lesson)) {
    for(const key of [...scene.cues,...scene.paperCues,scene.help,scene.checkpoint].filter(Boolean)) {
      if(!dialogue[key]) throw Error('No dialogue for '+key)
      if(!lessons.has(key)) lessons.set(key,lesson.lesson)
    }
  }
}
const all = Object.entries(dialogue).filter(([id])=>! /^(PIC|UI|UV)/.test(id)).map(([id,{speaker:role,text}])=>{
  const raw=text.replace(/[“”]/g,'').replace(/[1-9]/g, digit=>'零一二三四五六七八九'[digit])
  return {id,role,speaker:actors[role],text:raw+(/[。！？，…]$/.test(raw)?'':'。'),instruct:direction(id,role,text),lesson:lessons.get(id)??0}
})
if(catalog.length!==60 || all.some(row=>!row.speaker)) throw Error('Course list changed')
const reused = new Set([...Array.from({length:22},(_,i)=>'A'+String(i+1).padStart(2,'0')).filter(k=>!['A09','A14'].includes(k)),'AH7','AH8','G02'])
const queue = all.filter(row=>!reused.has(row.id)).sort((a,b)=>(a.lesson||61)-(b.lesson||61))
await mkdir(out,{recursive:true})
for (const [file, rows] of [['course.json',queue],['index.json',all]]) {
  await writeFile(new URL(file,out),JSON.stringify(rows,null,2)+'\n')
  console.log(fileURLToPath(new URL(file,out)),rows.length)
}
