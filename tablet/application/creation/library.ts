import {shallowRef,ref} from 'vue'
import type {LibraryPort} from '../../ports/library.ts'
import {emptyBook,type Library} from '../../domain/session/model.ts'

// Ink may be optimistic. Scene changes, finishing and restore publish only after transaction completion.
export function useLibrary(port:LibraryPort){
 const book=shallowRef(emptyBook()),error=ref(''),state=ref('读取中'),ready=ref(false),blocking=ref(false)
 let committed=book.value, running:Promise<boolean>|undefined
 const dirty=()=>book.value!==committed
 async function load(){
  try{book.value=committed=await port.load();state.value='已保存';error.value='';ready.value=true}
  catch{error.value='无法读取作品，请检查浏览器存储后重试';state.value='未读取'}
 }
 const fork=():Library=>({...book.value,seq:book.value.seq+1,skills:{...book.value.skills},sessions:JSON.parse(JSON.stringify(book.value.sessions))})
 function fail(e:unknown){
   error.value=e instanceof Error&&e.message.startsWith('另一个')?e.message:'没有存好，请检查剩余空间后重试'
   state.value='未保存'
 }
 function flush():Promise<boolean>{
  if(running)return running
  if(!dirty())return Promise.resolve(true)
  state.value='保存中'
  running=(async()=>{
    try{
     while(dirty()){
      const next=book.value
      await port.commit(committed,next);committed=next
     }
     error.value='';state.value='已保存';return true
    }catch(e){fail(e);return false}
  })().finally(()=>{running=undefined;if(!error.value&&dirty())void flush()})
  return running
 }
 function edit(action:(b:Library)=>void){
  if(!ready.value||blocking.value)return
  const next=fork();action(next);book.value=next;void flush()
 }
 async function transact(action:(b:Library)=>void){
  if(!ready.value||blocking.value)return false
  blocking.value=true
  try{
   while(dirty()||running)if(!await flush())return false
   const next=fork()
   action(next)
   state.value='保存中'
   await port.commit(committed,next)
   committed=book.value=next;state.value='已保存';error.value='';return true
  }catch(e){fail(e);return false}finally{blocking.value=false}
 }
 return {book,state,error,ready,load,edit,transact,blocking,flush,dirty}
}
