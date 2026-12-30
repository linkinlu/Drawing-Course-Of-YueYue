import type {Path} from '../../../content/lessons/paths.ts'
import type {PictureGuide} from '../../../content/pictures/catalog.ts'
import {lengthOf} from '../course/pencil.ts'

export type LocalPicture={id:string;title:string;image:string;paths:Path[];grouped?:boolean}
export const localGroup='我的图库'
export function localGuide({id,title,image,paths,grouped}:LocalPicture):PictureGuide{
 // Keep each lift in the animation. Group short details instead of dropping
 // them to meet a fixed step count. Older cards retain their saved indices.
 const groups:Path[][]=[]
 for(const path of paths){
  const last=groups.at(-1)
  if(grouped&&paths.length>16&&last&&last.length<3&&last.reduce((n,p)=>n+lengthOf(p),lengthOf(path))<540)last.push(path)
  else groups.push([path])
 }
 return {id,title,image,category:localGroup,tint:'#cfefe8',level:paths.length<=7?1:paths.length<=14?2:3,
  steps:[...groups.map(strokes=>({strokes,fills:[],cue:'PIC02'})),{cue:'PIC05',strokes:[],fills:[]}]}
}

// Reconstruct all playback metadata in the app. A restore must never
// supply external image URLs, arbitrary cues or markup for the preview.
export function validatePictures(items:LocalPicture[]){
 if(!Array.isArray(items))throw Error('图库格式不正确')
 const ids=new Set<string>()
 for(const p of items){
  if(!p||typeof p.id!=='string'||!/^local-[a-f0-9]{32}$/.test(p.id)||ids.has(p.id)||
    typeof p.title!=='string'||!p.title.trim()||p.title.length>12||
    typeof p.image!=='string'||p.image.length>1500000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(p.image)||
    (p.grouped!==undefined&&typeof p.grouped!=='boolean')||
    !Array.isArray(p.paths)||!p.paths.length||p.paths.length>96)throw Error('导入图片记录损坏')
  ids.add(p.id)
  for(const path of p.paths){
   if(!Array.isArray(path)||path.length<2||path.length>720||!path.some(pt=>pt[0]!==path[0][0]||pt[1]!==path[0][1]))throw Error('临摹笔画损坏')
   for(const point of path){
    if(!Array.isArray(point)||point.length!==2||!Number.isInteger(point[0])||!Number.isInteger(point[1])||
      point[0]<0||point[0]>1000||point[1]<0||point[1]>750)throw Error('临摹坐标错误')
   }
  }
 }
}
