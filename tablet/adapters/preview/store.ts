import type {Draft,StoragePort} from '../../ports/draft.ts'
import {parseSample} from '../../application/transfer/sample.ts'

// 浏览器验证端口。事务完成才确认保存，旧标签页不能覆写新稿。
export function storage(slot:'practice'|'restore'):StoragePort {
  let conn: Promise<IDBDatabase>|undefined
  function open() {
    return conn??=new Promise<IDBDatabase>((resolve,reject)=>{
      const req=indexedDB.open('duoduo-m01',1)
      req.onupgradeneeded=()=>req.result.createObjectStore('draft')
      req.onerror=()=>reject(req.error)
      req.onblocked=()=>reject(Error('请关闭其他课堂窗口'))
      req.onsuccess=()=>resolve(req.result)
    }).catch(err=>{conn=undefined;throw err})
  }
  return {
    async read(){
      const db=await open()
      const row=await new Promise<{raw:string;revision:number}|undefined>((res,rej)=>{
        const req=db.transaction('draft').objectStore('draft').get(slot)
        req.onsuccess=()=>res(req.result)
        req.onerror=()=>rej(req.error)
      })
      return row?{draft:parseSample(row.raw),revision:row.revision}:null
    },
    async write(d:Draft,expected:number){
      const raw=JSON.stringify(d)
      parseSample(raw)
      const db=await open()
      return new Promise<number>((res,rej)=>{
        const tx=db.transaction('draft','readwrite'), store=tx.objectStore('draft')
        const read=store.get(slot)
        read.onsuccess=()=>{
          if ((read.result?.revision??0)!==expected){rej(Error('另一个窗口已更新，请先导出当前画稿')); tx.abort();return}
          store.put({revision:expected+1,raw},slot)
        }
        tx.oncomplete=()=>res(expected+1)
        tx.onabort=()=>rej(tx.error??Error('本次未保存'))
      })
    }
  }
}
