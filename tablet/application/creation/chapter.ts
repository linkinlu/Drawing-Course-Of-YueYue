import {catalog,chapterURLs,scenesOf,type Lesson,type Pack} from '../../../content/lessons/catalog.ts'
import {inspect} from '../../domain/course/validate.ts'

const loaded=new Set<number>()
export function hasChapter(lesson:Lesson){
 return !chapterURLs.length||loaded.has(Math.floor((lesson-1)/3))
}

// Keep archive/album metadata available even for chapters never downloaded.
// Publish all three lessons together, after checking their identity and content.
export async function loadChapter(lesson:Lesson,signal:AbortSignal){
 const index=Math.floor((lesson-1)/3)
 if(hasChapter(lesson))return
 const res=await fetch(chapterURLs[index],{signal})
 if(!res.ok)throw Error('下载失败')
 const packs:Pack[]=await res.json()
 if(!Array.isArray(packs)||packs.length!==3)throw Error('章节不完整')
 for(const [i,p] of packs.entries()){
  const entry=catalog[index*3+i]
  if(p.lesson!==entry.lesson||p.version!==entry.version||p.lessonId!==entry.lessonId||
     scenesOf(p).map(s=>s.id).join()!==scenesOf(entry).map(s=>s.id).join()||!inspect(p).playable)
   throw Error('课包版本不匹配')
 }
 if(signal.aborted)throw Error('取消下载')
 catalog.splice(index*3,3,...packs)
 loaded.add(index)
}
