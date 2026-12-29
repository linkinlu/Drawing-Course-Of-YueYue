import {test} from 'node:test'
import assert from 'node:assert/strict'
import {fresh,parseSample} from '../../tablet/application/transfer/sample.ts'
import {initial,inverse,zoom,append,type Stroke} from '../../tablet/domain/drawing/paper.ts'
import {step} from '../../content/lessons/L01/step.ts'

const stroke:Stroke={kind:'draw',color:'#283549',width:11,segments:[[...step.path]]}
test('H1 轨迹和语音时间点',()=>{
  assert.deepEqual(step.path,[{x:686,y:374},{x:842,y:374}])
  const pts=Object.values(step.anchors)
  assert.ok(pts.every((n,i)=>n>0&&n<1&&(!i||n>pts[i-1])))
  assert.equal(step.modes.paper.activity,'paperConfirm')
})
test('双指中心对应纸面不变，缩放边界可恢复',()=>{
  const p=step.path[0],v=zoom(initial(),p,p,2)
  assert.deepEqual(inverse(p,v),p)
  assert.equal(zoom(initial(),p,p,100).k,4)
  assert.deepEqual(zoom(v,p,p,.2),initial())
})
test('撤销后写入清除重做分支，旧快照仍在',()=>{
  const ops=[stroke,stroke]
  const next=append(ops,1,{...stroke,kind:'erase'})
  assert.equal(next.length,2);assert.equal(next[1].kind,'erase');assert.equal(ops[1].kind,'draw')
})
test('保留分段、历史和游标，拒绝坏文件',()=>{
  const sample={...fresh(),operations:[stroke],cursor:1}
  assert.deepEqual(parseSample(JSON.stringify(sample)),sample)
  for(const patch of [{format:0},{cursor:2},{mode:'unknown'},{photo:'https://example.org'},{sceneId:'2-04'},
    {operations:[{...stroke,segments:[[{x:-1,y:4}]]}]},{operations:[{...stroke,width:0}]}]){
    assert.throws(()=>parseSample(JSON.stringify({...sample,...patch})))
  }
  assert.throws(()=>parseSample('{'))
})
