import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog,scenesOf} from '../../content/lessons/catalog.ts'
import {readdirSync} from 'node:fs'
import {inspect} from '../../tablet/domain/course/validate.ts'
import {advance,attempt,atScene,begin,detach,emptyBook,finish,newArt,pos,putArt,result,resumeTablet,completed,touch,uid} from '../../tablet/domain/session/model.ts'
import {judge,visible,submit} from '../../tablet/domain/practice/evaluate.ts'
import {archive,inspectArchive,validateBook} from '../../tablet/application/transfer/archive.ts'
import type {Stroke} from '../../tablet/domain/drawing/paper.ts'
import {useLibrary} from '../../tablet/application/creation/library.ts'
function line(x:number,y:number,x2=x,y2=y,step='1-04'):Stroke{
 return {id:uid(),kind:'draw',step,color:'#283549',width:11,segments:[[{x,y},{x:x2,y:y2}]]}
}
test('M02 每课分别校验，字幕版可运行，完整录音另验',()=>{
 assert.equal(catalog.length,60)
 assert.equal(catalog.slice(0,3).flatMap(scenesOf).length,35)
 assert.equal(catalog.flatMap(scenesOf).length,425)
 const audio=readdirSync(new URL('../../content/voices/',import.meta.url)).filter(n=>n.endsWith('.mp3')).map(n=>n.slice(0,-4))
 for(const p of catalog){
  assert.equal(inspect(p,audio).voiced,true)
  const v=inspect(p)
  assert.deepEqual(v.errors,[])
  assert.equal(v.voiced,false)
  assert.equal(inspect(p,[],{}).playable,false)
  assert.equal(inspect({...p,scenes:[...p.scenes,p.scenes[0]]}).playable,false)
 }
})
test('X11 H1 按覆盖并集，支持反向与断笔，不把擦去的部分还原',()=>{
 const result=(...ops:Stroke[])=>judge('H1',visible(ops,'1-04'))
 assert.equal(result(line(842,374,686,374)),'pass')
 assert.equal(result(line(686,374,772,374)),'pass')
 assert.equal(result(line(686,374,755,374),line(760,374,842,374)),'pass')
 assert.notEqual(result(line(686,374,842,374),{...line(761,320,761,430),kind:'erase',width:42}),'pass')
 const a=line(686,374,712,374)
 a.segments[0]=Array(4).fill(a.segments[0]).flat()
 assert.notEqual(result(a),'pass')
 assert.equal(visible([line(686,374,842,374)],'1-05').length,0)
 assert.equal(judge('H2',visible([line(820,271,680,338)],'1-04')),'pass')
 assert.equal(judge('S1',visible([line(500,340,455,255)],'1-04')),'pass')
 assert.equal(judge('S1',visible([line(500,581,556,567)],'1-04')),'start')
})
test('R03 X02 X06 重复、空白、点与跳过不混算，巩固只能独立清除',()=>{
 const b=emptyBook(),s=begin(1,'tablet')
 s.positions.tablet=atScene('1-04')
 const art=newArt(1,'票',s.id)
 b.works.push(art);s.draft=art.id
 assert.equal(submit(b,s,'submit'),'G07')
 for(const [i,cue]of ['AH2','AH5','AH6'].entries()){
   art.ops.push(line(686+i,374));art.cursor++
   assert.equal(submit(b,s,'submit'),cue)
   assert.equal(submit(b,s,'submit'),'G19')
 }
 art.cursor=1
 assert.equal(submit(b,s,'submit'),'G19')
 assert.equal(s.attempts.H1?.count,3)
 submit(b,s,'skip');assert.equal(b.skills.short,true)
 b.skills.slant=true;attempt(s,'H2').help=true
 art.ops.push(line(680,338,820,271,'1-05'));art.cursor=4
 submit(b,s,'submit');assert.equal(b.skills.slant,true);assert.equal(b.skills.short,true)
 const t=begin(2,'tablet')
 t.positions.tablet=atScene('2-04')
 const cake=newArt(2,'蛋糕',t.id);t.draft=cake.id;cake.ops=[line(445,340,535,340,'2-04')];cake.cursor=1
 b.works.push(cake);assert.equal(submit(b,t,'submit'),'BH7')
 assert.equal(b.skills.short,false)
})
test('旧进度仅在继续时切到平板，保留原位置和已画笔迹',()=>{
 const book=emptyBook(),s=begin(1,'tablet')
 touch(book,s);s.positions.tablet=atScene('1-06')
 const a=newArt(1,'小猫',s.id);a.ops.push(line(50,80));a.cursor=1;s.draft=a.id;putArt(book,a)
 s.mode='paper';s.positions.paper=atScene('1-P1','1-05')
 validateBook(book)
 const paper=structuredClone(s)
 advance(paper)
 assert.equal(pos(paper).scene,'1-P2')
 assert.equal(paper.positions.tablet?.scene,'1-06')
 resumeTablet(s)
 assert.equal(s.mode,'tablet');assert.equal(pos(s).scene,'1-06')
 assert.equal(s.positions.paper.scene,'1-P1')
 assert.equal(s.draft,a.id);validateBook(book)
 advance(s);result(book,s,'drawing');finish(s);validateBook(book)
})
test('旧版准备步骤跳到对应画布，保留故事进度，结课后仍能取回旧草稿',()=>{
 const b=emptyBook(),s=begin(2,'tablet')
 s.mode='paper';s.positions={paper:atScene('2-P2')}
 resumeTablet(s);assert.equal(pos(s).scene,'2-04')
 s.mode='paper';s.positions={paper:atScene('2-P2','2-06')}
 resumeTablet(s);assert.equal(pos(s).scene,'2-06')
 s.mode='paper';s.positions={paper:atScene('2-02')}
 resumeTablet(s);assert.equal(pos(s).scene,'2-02')
 touch(b,s)
 const a=newArt(2,'蛋糕',s.id);s.draft=a.id;putArt(b,a)
 s.mode='paper';s.positions.paper=atScene('2-09');s.result={kind:'paper_only',at:1}
 assert.ok(completed(s));assert.throws(()=>resumeTablet(s))
 detach(b,a.id);assert.equal(b.works[0].kind,'free');validateBook(b)
})
test('M15 备份含可编辑副本、历史、课程版本和素材，损坏与失联拒绝',()=>{
 const b=emptyBook(),s=begin(1,'tablet')
 touch(b,s);s.positions.tablet=atScene('1-07')
 const a=newArt(1,'船票',s.id);a.ops=[line(686,374,842,374)];a.cursor=1;s.draft=a.id;putArt(b,a)
 result(b,s,'drawing');finish(s)
 const derived={...newArt(1,'海浪'),source:a.id,ops:[...a.ops,line(45,46)],cursor:2}
 putArt(b,derived)
 const raw=archive(b,['kitten'])
 const back=inspectArchive(raw,['kitten']).book
 assert.equal(back.works.length,2);assert.equal(back.works[0].ops.length,2)
 assert.equal(back.works[1].ops.length,1)
 assert.throws(()=>inspectArchive(raw.replace('船票','损坏'),['kitten']))
 assert.throws(()=>inspectArchive(raw,['changed']))
 back.works[0].source='none';assert.throws(()=>validateBook(back))
})
test('R06 写入失败保留旧记录，重试不产生副本，切镜失败不跳步',async()=>{
 let storage=emptyBook(),fail=true
 const lib=useLibrary({load:async()=>storage,commit:async(_,next)=>{if(fail)throw Error();storage=next}})
 await lib.load()
 lib.edit(b=>putArt(b,newArt(0,'新画')))
 assert.equal(await lib.flush(),false);assert.equal(storage.works.length,0)
 fail=false;assert.equal(await lib.flush(),true);assert.equal(storage.works.length,1)
 fail=true;assert.equal(await lib.transact(b=>touch(b,begin(1,'tablet'))),false)
 assert.equal(lib.book.value.sessions.length,0)
})
test('A～F 快照恰有五件作品，课中状态可恢复且导出后修改隔离',()=>{
 const b=emptyBook()
 const first=begin(1,'tablet')
 first.positions.tablet=atScene('1-04');touch(b,first)
 const a=newArt(1,'船票',first.id)
 first.draft=a.id
 for(let i=0;i<3;i++){
  a.ops.push(line(686,374));a.cursor++
  putArt(b,a);submit(b,first,'submit')
 }
 submit(b,first,'skip')
 first.positions.tablet=atScene('1-07')
 result(b,first,'drawing');finish(first)
 const copy={...newArt(1,'小猫和海浪'),source:a.id,ops:[...a.ops,line(300,545,450,617)],cursor:4,finished:true}
 putArt(b,copy)
 const second=begin(2,'tablet')
 second.mode='paper';second.positions={paper:atScene('2-09')}
 const oldPhoto=newArt(2,'旧收藏',second.id)
 putArt(b,{...oldPhoto,kind:'photo',finished:true,photo:'data:image/jpeg;base64,/9j/2Q=='})
 second.result={kind:'photo',art:oldPhoto.id,at:1};second.finished=2;touch(b,second)
 const third=begin(3,'tablet')
 touch(b,third);third.positions.tablet={...atScene('3-05'),helpCount:1}
 const d=newArt(3,'海草',third.id);third.draft=d.id;d.ops=[line(748,589,706,426,'3-05')];d.cursor=1
 putArt(b,d)
 const e=newArt(0,'两色');e.ops=[line(1,2,3,4),{...line(4,3,2,1),color:'#ff942d'}];e.cursor=2;putArt(b,e)
 const packageText=archive(b,['1','2','3'])
 e.ops.push(line(99,99))
 const saved=inspectArchive(packageText,['1','2','3']).book
 assert.equal(saved.works.length,5)
 assert.equal(saved.works.find(w=>w.id===e.id)?.ops.length,2)
 assert.equal(saved.works.find(w=>w.id===a.id)?.ops.length,3)
 assert.equal(saved.works.find(w=>w.id===copy.id)?.source,a.id)
 assert.equal(saved.sessions[0].positions.tablet?.helpCount,1)
 assert.equal(saved.skills.short,true)
 assert.equal(saved.sessions[2].attempts.H1?.count,3)
})
