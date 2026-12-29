import {shallowRef,ref} from 'vue'
import {fresh} from '../transfer/sample.ts'
import type {StoragePort,Draft} from '../../ports/draft.ts'

export function useDraft(port:StoragePort){
  const draft=shallowRef(fresh()), ready=ref(false), state=ref('正在打开'),problem=ref('')
  let revision=0, sequence=0, acknowledged=0, writing=false
  async function load(){
    try {
      const stored=await port.read()
      if(stored){draft.value={...stored.draft,mode:'tablet'}; revision=stored.revision}
      state.value=stored?'已保存':'新画纸'
    }catch{
      state.value='读取失败';problem.value='未能打开存档，暂时无法保存。请先导出测试文件。'
    }finally{ready.value=true}
  }
  async function flush(){
    if(writing||acknowledged===sequence)return
    writing=true;problem.value='';state.value='保存中'
    try{
      while(acknowledged!==sequence){
        const n=sequence
        revision=await port.write(draft.value,revision)
        acknowledged=n
      }
      state.value='已保存'
    }catch(error){
      problem.value=error instanceof Error && error.message.startsWith('另一个')? error.message:'还没存好，请重试，或先导出到文件。'
      state.value='未保存'
    }finally{writing=false}
  }
  function change(fields:Partial<Draft>){
    if(!ready.value)return
    draft.value={...draft.value,...fields};sequence++;void flush()
  }
  const dirty=()=>sequence!==acknowledged
  return {draft,ready,state,problem,load,flush,dirty,change}
}
