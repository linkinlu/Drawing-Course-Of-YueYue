import type {Art} from './model.ts'
import {chapters,stamps} from '../../../content/lessons/voyage.ts'

export function originals(works:Art[]){
 const pages=new Map<number,Art>()
 for(const a of works){
   if(!a.finished||a.kind!=='class'||!a.base||a.photo)continue
   const old=pages.get(a.base)
   if(!old||a.created>old.created)pages.set(a.base,a)
 }
 return pages
}
export function albums(works:Art[]){
 const latest=originals(works)
 return chapters.map((title,id)=>({
   id,title,stamp:stamps[id],
   pages:[1,2,3].map(n=>latest.get(id*3+n)).filter((a):a is Art=>!!a)
 })).filter(album=>album.pages.length)
}
