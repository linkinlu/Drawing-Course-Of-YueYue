import {test} from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {step} from '../../content/lessons/L01/step.ts'
import {checkSample} from '../../tablet/domain/course/checkSample.ts'
const pack={lessonId:step.lessonId,scenes:[step],voices:['A10'],paths:['H1']}
test('1-04 文案与课程原文一致，A10 使用同一份配音',()=>{
  const source=readFileSync('V1.0原创课程/01-小猫出发啦.md','utf8')
  assert.ok(source.includes('| A10 | 朵朵 | '+step.spokenText+' |'))
  const voices=['mp3','wav'].some(ext=>existsSync('content/voices/A10.'+ext))?['A10']:[]
  const report=checkSample({...pack,voices})
  assert.deepEqual(report,[])
})
test('第一课夹具预检拒绝缺音频、缺轨迹和重复镜号，正常清单不受影响',()=>{
 assert.deepEqual(checkSample({...pack,voices:[],paths:[],scenes:[step,step]}),
  ['L01/1-04 缺少音频 A10','L01/1-04 缺少轨迹 H1','L01/1-04 重复镜号'])
 assert.deepEqual(checkSample(pack),[])
})
