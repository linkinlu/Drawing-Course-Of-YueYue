import {test} from 'node:test'
import assert from 'node:assert/strict'
import {pencil,trace} from '../../tablet/domain/course/pencil.ts'
import {paths} from '../../content/lessons/paths.ts'
import {sequence} from '../../tablet/runtime/playback/lesson.ts'
import {dialogue,strokePrompt} from '../../content/common/dialogue.ts'
import {visible,judge,submit} from '../../tablet/domain/practice/evaluate.ts'
import {atScene,begin,newArt,emptyBook,pos,uid} from '../../tablet/domain/session/model.ts'
import type {Stroke} from '../../tablet/domain/drawing/paper.ts'
const line=(x:number,x2:number,y=374,y2=y):Stroke=>({id:uid(),kind:'draw',width:11,color:'#283549',step:'1-04',segments:[[{x,y},{x:x2,y:y2}]]})
test('课堂分笔演示按弧长前进，抬笔时不连线',()=>{
 assert.deepEqual(trace([[0,0],[1,0],[1,9]],.5).at(-1),[1,4])
 const p=paths.sprinkles
 const first=pencil(p,.96/3),next=pencil(p,1/3)
 assert.ok(first.rise>.5)
 assert.equal(next.rise,1);assert.equal(next.index,1)
 assert.deepEqual(next.lines[0],p[0]);assert.deepEqual(next.lines[1][0],p[1][0])
 assert.deepEqual(pencil(p,1).lines,p)
 const demo=sequence(['B12','B14','B15'],'sprinkles')
 assert.deepEqual(demo.map(x=>x.to),[0,1,1])
 const second=sequence(['B14'],'sprinkles',1)
 assert.equal(second[0].from,1/3);assert.equal(second[0].to,2/3)
})
test('三课逐笔提示和欢迎语都有独立的配音编号',()=>{
 const voiced=new Set(Object.values(dialogue).map(entry=>entry.text))
 assert.equal(voiced.size,Object.keys(dialogue).length)
 assert.equal(dialogue.UI00.speaker,'朵朵')
 for(const steps of Object.values(paths))if(steps.length>1){
   steps.forEach((step,i)=>assert.ok(voiced.has(strokePrompt(i,step))))
 }
})
test('三段反向小短线可接起来，间隙不增加覆盖长度，过长划线不算通过',()=>{
 const h1=(...ops:Stroke[])=>judge('H1',visible(ops,'1-04'))
 assert.equal(h1(line(726,686),line(772,730),line(818,774)),'pass')
 assert.notEqual(h1(line(686,714),line(726,752),line(762,789)),'pass')
 assert.notEqual(h1(line(686,995)),'pass')
 assert.notEqual(judge('H2',visible([line(680,815,338,12)],'1-04')),'pass')
})
test('自确认只对同一份可见笔迹有效，空白、修改、撤销不会沿用旧结论',()=>{
 const s=begin(1,'tablet'),b=emptyBook(),a=newArt(1,'票',s.id)
 s.positions.tablet=atScene('1-04');b.works.push(a);s.draft=a.id
 a.ops=[line(686,768)];a.cursor=1
 assert.equal(submit(b,s,'submit'),'unsure')
 a.cursor=0;assert.equal(submit(b,s,'self'),'G07')
 a.ops.push(line(686,686));a.cursor=2
 assert.equal(submit(b,s,'self'),'AH2')
 assert.equal(pos(s).scene,'1-04');assert.equal(s.attempts.H1?.count,1)
})
