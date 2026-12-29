import {inside} from '../../domain/drawing/paper.ts'
import type {Draft} from '../../ports/draft.ts'
import {step,palette} from '../../../content/lessons/L01/step.ts'
export function fresh():Draft {
  return {format:1, lessonId:step.lessonId,contentVersion:step.contentVersion,sceneId:step.sceneId,
    mode:'tablet',operations:[],cursor:0,color:palette[0],photo:null}
}
export function parseSample(raw:string):Draft {
  function reject():never {throw Error('这不是完整的第一课测试文件，原画已保留')}
  if (raw.length>16_000_000) reject()
  let d:Draft
  try {d=JSON.parse(raw)} catch {return reject()}
  if (!d || d.format!==1 || d.lessonId!==step.lessonId || d.sceneId!==step.sceneId ||
    d.contentVersion!==step.contentVersion || !['tablet','paper'].includes(d.mode) ||
    !palette.includes(d.color) || !Array.isArray(d.operations) || d.operations.length>5000 ||
    !Number.isInteger(d.cursor) || d.cursor<0 || d.cursor>d.operations.length) reject()
  if(d.photo!==null && (typeof d.photo!=='string' || d.photo.length>5_000_000 ||
    !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(d.photo))) reject()
  let n=0
  for(const s of d.operations) {
    if (!s || !['draw','erase'].includes(s.kind) || !palette.includes(s.color) ||
       !Number.isFinite(s.width) || s.width<1 || s.width>100 || !Array.isArray(s.segments)|| !s.segments.length) reject()
    for (const seg of s.segments) {
      if (!Array.isArray(seg)||!seg.length) reject()
      for (const p of seg) if (++n>500000||!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!inside(p)) reject()
    }
  }
  return d
}
