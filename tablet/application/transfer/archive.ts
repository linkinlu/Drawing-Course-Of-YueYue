import {skillNames} from '../../../content/lessons/studies.ts'
import {catalog,lookup,packFor} from '../../../content/lessons/catalog.ts'
import {inside,brushes} from '../../domain/drawing/paper.ts'
import {uid,type Library} from '../../domain/session/model.ts'
import {validatePictures} from '../../domain/practice/imported.ts'

// Corruption detection for an offline family file, including on HTTP without SubtleCrypto.
export function checksum(text:string){
 let c=0xffffffff
 for(const b of new TextEncoder().encode(text)){
  c^=b
  for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)
 }
 return ((c^0xffffffff)>>>0).toString(16).padStart(8,'0')
}
export const empty=(b:Library)=>!b.works.length&&!b.sessions.length&&!b.pictures?.length&&!Object.keys(b.sketches||{}).length&&!b.imported
export function validateBook(b:Library){
 function check(ok:unknown,msg='备份记录不完整'){if(!ok)throw Error(msg)}
 const key=(id:string)=>typeof id==='string'&&/^[0-9a-f]{32}$/.test(id)
 const n=(x:number)=>Number.isSafeInteger(x)&&x>=0
 check(b.format===1&&Array.isArray(b.sessions)&&Array.isArray(b.works)&&n(b.seq)&&b.skills&&typeof b.skills==='object','数据格式不兼容')
 const guideId=(k:string)=>/^[a-z][a-z0-9-]{0,63}$/.test(k)
 if(b.pictures!==undefined)validatePictures(b.pictures)
 if(b.sketches!==undefined){
   check(b.sketches&&typeof b.sketches==='object'&&!Array.isArray(b.sketches))
   for(const [key,item] of Object.entries(b.sketches)){
     const [surface,id,...rest]=key.split('/')
     check(!rest.length&&['tablet','paper'].includes(surface)&&!!id&&guideId(id)&&item&&n(item.step)&&typeof item.done==='boolean','看图学画进度损坏')
   }
 }
 const works=new Map(b.works.map(a=>[a.id,a])),sessions=new Map(b.sessions.map(s=>[s.id,s]))
 check(works.size===b.works.length&&sessions.size===b.sessions.length,'存在重复编号')
 for(const s of b.sessions){
  const p=packFor(s.lesson)
  check(key(s.id)&&p&&p.version===s.version&&['tablet','paper'].includes(s.mode)&&s.positions[s.mode]&&s.attempts,'课次或课程版本不兼容')
  if(s.studioVersion!==undefined)check(s.studioVersion===2)
  if(s.dream!==undefined)check(s.lesson===60&&n(s.dream)&&s.dream<6)
  if(s.observations!==undefined){
   check(s.observations&&typeof s.observations==='object'&&!Array.isArray(s.observations))
   for(const [id,row] of Object.entries(s.observations)){
    check(lookup(p,id)&&row&&skillNames.includes(row.skill)&&n(row.at)&&n(row.level)&&row.level>=1&&row.level<=5&&
     typeof row.hint==='boolean'&&['observed','self','later'].includes(row.result),'成长记录不完整')
   }
  }
  for(const [mode,pos]of Object.entries(s.positions)){
   const t=lookup(p,pos.scene)
   check(t&&['tablet','paper'].includes(mode)&&n(pos.part)&&n(pos.helpCount)&&pos.part<=(t.checkpoint?1:0)&&
    !(mode==='tablet'&&t.layout==='prep')&&!(mode==='paper'&&t.layout==='warmup')&&
    (!pos.back||p.scenes.some(sc=>sc.id===pos.back)),'步骤无效')
  }
  for(const [rule,a]of Object.entries(s.attempts)){
   check(p.scenes.some(t=>t.rule===rule)&&n(a.count)&&Array.isArray(a.seen)&&a.seen.every(i=>typeof i==='string')&&
    a.count<=a.seen.length&&typeof a.feedback==='string'&&typeof a.allow==='boolean'&&typeof a.help==='boolean'&&typeof a.unsure==='boolean','练习记录损坏')
  }
  if(s.draft)check(works.get(s.draft)?.session===s.id&&works.get(s.draft)?.kind==='class','缺课堂画稿')
  const scene=lookup(p,s.positions[s.mode]!.scene)!
  check(!!s.result===(scene.layout==='finale')&&(!s.finished||scene===p.scenes.at(-1)),'尾声位置错误')
  if(s.result){
   const {kind,art}=s.result
   check(['drawing','photo','paper_only','oral','no_art'].includes(kind)&&
    (s.mode==='paper')===(kind==='photo'||kind==='paper_only')&&
    (kind!=='oral'||s.lesson===3)&&(kind!=='no_art'||s.lesson!==3),'结局不匹配')
   if(kind==='drawing'||kind==='photo'){
    const a=works.get(art!)
    check(a&&a.finished&&a.session===s.id&&a.kind===(kind==='drawing'?'class':'photo'),'缺少作品')
   }else check(!art)
  }
 }
 let points=0
 for(const a of b.works){
  check(key(a.id)&&n(a.rev)&&a.rev>0&&n(a.created)&&n(a.updated)&&typeof a.title==='string'&&typeof a.finished==='boolean'&&
   ['free','class','photo'].includes(a.kind)&&(a.base===0||catalog.some(p=>p.lesson===a.base))&&Array.isArray(a.ops)&&n(a.cursor)&&a.cursor<=a.ops.length)
  if(a.picture!==undefined){
   check(typeof a.picture==='string'&&guideId(a.picture)&&!a.session&&!a.source&&a.base===0&&a.kind!=='class','看图学画作品信息错误')
  }else if(a.kind!=='free'){
   const s=sessions.get(a.session!)
   // Paper sessions can have multiple snapshots, including before completion.
   check(s&&s.lesson===a.base&&(a.kind==='photo'?s.mode==='paper':a.finished?s.result?.art===a.id:s.draft===a.id),'作品归属错误')
  }else check(!a.session)
  if(a.source){
   const src=works.get(a.source)
   check(a.kind==='free'&&src?.kind==='class'&&src.finished&&a.base===src.base,'缺少副本来源')
  }
  if(a.kind==='photo')check(a.finished&&a.photo&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(a.photo)&&a.ops.length===0,'照片损坏')
  else check(!a.photo)
  const ids=new Set()
  for(const op of a.ops){
   check(key(op.id!)&&!ids.has(op.id)&&typeof op.color==='string'&&/^#[0-9a-f]{6}$/i.test(op.color)&&(op.brush===undefined||brushes.includes(op.brush))&&['draw','erase','fill'].includes(op.kind)&&[6,11,24,42].includes(op.width)&&Array.isArray(op.segments)&&op.segments.length,'画笔数据错误')
   if(op.kind==='fill'){
    const spans=op.runs||[]
    check(op.segments.length===1&&op.segments[0].length===1&&Array.isArray(spans)&&spans.length>0&&spans.length<=90000&&spans.length%3===0,'填色数据错误')
    let end=0
    for(let i=0;i<spans.length;i+=3){
     const x=spans[i],y=spans[i+1],w=spans[i+2],start=y*1000+x
     check(n(x)&&n(y)&&n(w)&&w>0&&x+w<=1000&&y<750&&start>=end&&++points<=3000000,'填色范围错误或备份过大')
     end=start+w
    }
   }else check(op.runs===undefined)
   ids.add(op.id)
   for(const seg of op.segments){
    check(Array.isArray(seg)&&seg.length)
    for(const v of seg)check(++points<=3000000&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&inside(v),'画纸坐标错误或备份过大')
   }
  }
 }
}
const versions=()=>catalog.map(p=>p.lessonId+'@'+p.version)
export function archive(book:Library,bases:string[]){
 validateBook(book)
 const data={format:'mili.web.1',id:uid(),time:Date.now(),versions:versions(),bases,book}
 const file=JSON.stringify({data,crc:checksum(JSON.stringify(data))})
 if(new Blob([file]).size>96000000)throw Error('文件超过本版 96 MB 上限')
 return file
}
export function inspectArchive(raw:string,bases:string[]){
 const {data,crc}=JSON.parse(raw)
 const size=Array.isArray(data?.versions)?data.versions.length:0
 if(!data||data.format!=='mili.web.1'||![3,12,24,catalog.length].includes(size)||size>catalog.length||JSON.stringify(data.versions)!==JSON.stringify(versions().slice(0,size)))throw Error('备份格式或课程版本不兼容')
 if(crc!==checksum(JSON.stringify(data)))throw Error('文件校验失败，内容可能受损')
 if(JSON.stringify(data.bases)!==JSON.stringify(bases))throw Error('底图不同，无法恢复')
 validateBook(data.book)
 if(data.book.sessions.some((s:{lesson:number})=>s.lesson>size)||data.book.works.some((a:{base:number})=>a.base>size))throw Error('备份缺少课程版本')
 return {key:data.id+'-'+crc,time:data.time as number,book:data.book as Library}
}
