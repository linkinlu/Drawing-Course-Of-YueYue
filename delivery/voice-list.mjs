import {dialogue as lines} from '../content/common/dialogue.ts'
import {mkdir,readdir,readFile,writeFile} from 'node:fs/promises'
const dir=new URL('../content/voices/',import.meta.url)
const note={
  朵朵:'温暖自然的成年女老师，普通话，像在孩子身边。说动作时分开短句，给她跟上的时间。',
  米粒:'好奇活泼的小猫，声音明亮，略快。问句带点疑惑，发现秘密时笑出来，不尖叫。',
  糖糖:'柔软清亮的小兔，喜欢观察和倾听。轻声说秘密，节奏词有停顿，不拖长尾音。'
}
const acting={
 A01:'开头的“听”轻一点，停一下，再带着笑意邀请。',A02:'先困惑地找票，发现时恍然大悟。',A05:'被胡须挠到，忍着笑轻轻说。',A10:'点住后稍停。拉，停，抬起，每个动作都要留白。',
 B04:'侧耳听，最后不好意思地笑。',B05:'招呼大家安静看盘子。',B06:'一慢两快，尾句等孩子观察。',
 C04:'压低声音，像在分享秘密。',C05:'小小的惊喜，给想象留空间。',C23:'“原来是”后留出一拍，停下来听孩子说。'
}
await mkdir(dir,{recursive:true})
export async function inspectClips(){
 const present=new Map()
 for(const file of await readdir(dir)){
  if(!/\.(mp3|wav)$/i.test(file))continue
  const match=/^([A-Z]+\d+)\.(mp3|wav)$/.exec(file)
  if(!match||!lines[match[1]])throw Error('台词文件名不匹配 '+file)
  const [,id,format]=match
  if(present.has(id))throw Error(id+' 有两个音频，请保留一个')
  const bytes=await readFile(new URL(file,dir))
  const ok=format==='wav'?bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WAVE':
    bytes.toString('ascii',0,3)==='ID3'||(bytes[0]===255&&(bytes[1]&224)===224)
  if(!ok||bytes.length<=44||bytes.length>6000000)throw Error('请检查 '+file+' 的格式与大小，每句不超过 6 MB')
  present.set(id,file)
 }
 return present
}
const present=await inspectClips()
if(process.argv.includes('--check')){
 const missing=Object.keys(lines).filter(id=>!present.has(id))
 if(missing.length)throw Error('缺少内置配音 '+missing.join(', '))
}
const rows=[['编号','角色','课程','原文（只读本列）','表演提示（不朗读）','音色提示（不朗读）','建议文件名','已提供']]
const lessons={A:'小猫出发啦',B:'带上小蛋糕',C:'海底来了谁？',U:'首页',G:'通用'}
for(const [id,{speaker,text}] of Object.entries(lines)){
 const direction=acting[id]||(/^[ABC]H/.test(id)?'像坐在身旁轻声提醒，不批评。':/^[ABC]P/.test(id)?'慢慢讲，给纸上跟画留时间。':'自然说话，不念编号和角色名。')
 rows.push([id,speaker,lessons[id[0]],text,direction,note[speaker],id+'.mp3',present.get(id)||''])
}
if(!process.argv.includes('--check')){
 const csv=rows.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(',')).join('\r\n')
 await writeFile(new URL('配音清单.csv',dir),'\ufeff'+csv+'\r\n')
}
console.log('已提供 '+present.size+' / '+(rows.length-1)+' 条内置配音。')
