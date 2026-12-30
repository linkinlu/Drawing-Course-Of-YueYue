import {emptyBook,type Library,type Art} from '../../domain/session/model.ts'
import type {LibraryPort} from '../../ports/library.ts'
export function libraryPort(area:string):LibraryPort {
 let open:Promise<IDBDatabase>|undefined
 function connect(){
   return open??=new Promise<IDBDatabase>((resolve,reject)=>{
    const q=indexedDB.open('mili-web-'+area,1)
    q.onupgradeneeded=()=>{q.result.createObjectStore('meta');q.result.createObjectStore('art',{keyPath:'id'})}
    q.onerror=()=>reject(q.error);q.onblocked=()=>reject(Error('请关闭其他画室窗口'))
    q.onsuccess=()=>resolve(q.result)
   }).catch(e=>{open=undefined;throw e})
 }
 return {
   async load(){
    const db=await connect()
    return new Promise<Library>((resolve,reject)=>{
     const t=db.transaction(['meta','art'])
     const m=t.objectStore('meta').get('index'),all=t.objectStore('art').getAll()
     const pictures=t.objectStore('meta').get('pictures')
     t.onabort=()=>reject(t.error)
     t.oncomplete=()=>{
       const rows=all.result as Art[]
       if(!m.result&&rows.length){reject(Error('作品索引缺失'));return}
       resolve({...m.result||emptyBook(),pictures:pictures.result,works:rows.sort((a,b)=>b.updated-a.updated)})
     }
    })
   },
   async commit(before,after){
    const db=await connect()
    await new Promise<void>((resolve,reject)=>{
     const t=db.transaction(['meta','art'],'readwrite')
     const meta=t.objectStore('meta'),art=t.objectStore('art'),read=meta.get('index')
     read.onsuccess=()=>{
       if((read.result?.seq??0)!==before.seq){
        reject(Error('另一个窗口已更新。请先导出当前画稿，再重新打开。'));t.abort();return
       }
       try{
        // Avoid cloning every reference photo when the child lifts the pen.
        const {works,pictures,...index}=after
        if(pictures!==before.pictures)meta.put(pictures||[],'pictures')
        const old=new Map(before.works.map(a=>[a.id,a]))
        for(const a of works){
         if(old.get(a.id)!==a)art.put(a)
         old.delete(a.id)
        }
        for(const id of old.keys())art.delete(id)
        meta.put(index,'index')
       }catch(e){t.abort();reject(e)}
     }
     t.onabort=()=>reject(t.error);t.oncomplete=()=>resolve()
    })
   }
 }
}
