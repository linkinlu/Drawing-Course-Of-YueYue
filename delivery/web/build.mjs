import {build,normalizePath} from 'vite'
import {createHash} from 'node:crypto'
import {readFileSync,writeFileSync,readdirSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {resolve} from 'node:path'
import {catalog,scenesOf} from '../../content/lessons/catalog.ts'
import {dreamLines} from '../../content/lessons/dreamScripts.ts'
import {dialogue} from '../../content/common/dialogue.ts'
import {inspect} from '../../tablet/domain/course/validate.ts'

const hash=data=>createHash('sha256').update(data).digest('hex').slice(0,16)
const out='dist-web/'
const files=new Map()
function asset(name,value){
 const data=JSON.stringify(value)
 const path='assets/'+name+'-'+hash(data)+'.json'
 files.set(path,data)
 return path
}

// Gallery playback needs finale cues. Restore checks scene IDs, modes and
// checkpoints even when an old drawing belongs to an uncached chapter.
function summary({id,title,layout,checkpoint,rule,goal,cues}){
 return {id,title,layout,checkpoint,rule,goal,cues:layout==='finale'?cues:undefined}
}
const index=catalog.map(({lesson,lessonId,version,title,scenes,prep,warm})=>({
 lesson,lessonId,version,title,scenes:scenes.map(summary),prep:prep.map(summary),warm:warm&&summary(warm)
}))
const chapters=[]
for(let i=0;i<catalog.length;i+=3){
 const packs=catalog.slice(i,i+3)
 for(const p of packs){
  const {errors}=inspect(p)
  if(errors.length)throw Error(errors.join(', '))
 }
 chapters.push(asset('chapter-'+String(i/3+1).padStart(2,'0'),packs))
}
const source=normalizePath(resolve('content/lessons/authored.ts'))
await build({mode:'web',logLevel:'warn',plugins:[{
 name:'chapter-index',enforce:'pre',
 load(id){
  if(normalizePath(id)===source)return 'export const catalog='+JSON.stringify(index)+
   ';export const chapterURLs='+JSON.stringify(chapters)
 }
}]})
for(const [path,data] of files)writeFileSync(out+path,data)

// Match by content too: Vite may emit one file for identical recordings.
const assets=readdirSync(out+'assets').sort().map(file=>'assets/'+file)
const media=new Map(assets.filter(p=>/\.(mp3|wav)$/.test(p)).map(p=>[hash(readFileSync(out+p)),p]))
const clips=new Map()
const byText=new Map()
for(const file of readdirSync('content/voices').filter(f=>/\.(mp3|wav)$/.test(f))){
 const id=file.split('.')[0],url=media.get(hash(readFileSync('content/voices/'+file)))
 if(!url||!dialogue[id])throw Error('Missing audio: '+file)
 clips.set(id,url)
 const text=dialogue[id].text
 if(!byText.has(text))byText.set(text,new Set())
 byText.get(text).add(url)
}
const assigned=new Set()
const groups=chapters.map((file,i)=>{
 const urls=new Set([file])
 for(const p of catalog.slice(i*3,i*3+3))for(const s of scenesOf(p)){
  for(const key of [...s.cues,...s.paperCues,s.help].filter(Boolean)){
   if(!clips.has(key))throw Error('Missing cue: '+key)
   assigned.add(key)
   for(const url of byText.get(dialogue[key].text))urls.add(url)
  }
 }
 // Branch-specific narration is resolved from the session at playback.
 if(catalog.slice(i*3,i*3+3).some(p=>p.lesson===60)){
   for(const [id,line] of Object.entries(dreamLines)){
     if(!clips.has(id))throw Error('Missing dream narration: '+id)
     assigned.add(id)
     for(const url of byText.get(line.text))urls.add(url)
   }
 }
 return [...urls]
})
const shell=assets.filter(p=>/\.(js|css)$/.test(p)||p.startsWith('assets/home-')||p===clips.get('UI00'))
const common=new Set(assets.filter(p=>/\.webp$/.test(p)&&!shell.includes(p)))
for(const [id] of clips){
 // UI, step-by-step guidance and feedback are used outside scene.cues.
 if((!assigned.has(id)&&!id.startsWith('PIC'))||/^(G|UV|UI|VB|SC)/.test(id)){
  for(const url of byText.get(dialogue[id].text))common.add(url)
 }
}
const manifest=asset('offline',{common:[...common],groups,all:assets})
writeFileSync(out+manifest,files.get(manifest))
shell.push(manifest)
const html=readFileSync(out+'index.html','utf8').replace('</head>',
 '<meta name="duoduo-offline" content="'+manifest+'"></head>')
if(!html.includes(manifest)||html.length>50000)throw Error('Invalid web shell')
writeFileSync(out+'index.html',html)
const config={version:hash(html),shell,assets}
writeFileSync(out+'sw.js','const release='+JSON.stringify(config)+';\n'+readFileSync('delivery/web/worker.js','utf8'))
for(const path of ['index.html','sw.js',...assets,manifest]){
 if(/\.(js|css|html|json)$/.test(path))writeFileSync(out+path+'.gz',gzipSync(readFileSync(out+path),{level:9}))
}
console.log('dist-web:',chapters.length,'chapters,',clips.size,'voice clips, shell',shell)
