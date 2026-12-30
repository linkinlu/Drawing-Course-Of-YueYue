<script setup lang="ts">
import {computed,ref} from 'vue'
import {Sprout,ChevronRight,ChevronLeft,Star,Palette} from 'lucide-vue-next'
import {skillNames,stages,grades,studies} from '../../../content/lessons/studies.ts'
import {originals} from '../../domain/session/albums.ts'
import type {Art,Library} from '../../domain/session/model.ts'
import {history} from '../../domain/practice/growth.ts'
import Picture from './Picture.vue'
import VoyageCard from './VoyageCard.vue'
const props=defineProps<{book:Library}>()
defineEmits<{view:[art:Art]}>()
const latest=computed(()=>{
 const fresh=new Set(props.book.sessions.filter(s=>s.studioVersion===2).map(s=>s.id))
 return originals(props.book.works.filter(a=>a.base===1||a.session&&fresh.has(a.session)))
})
const pages=computed(()=>stages.map((title,i)=>({title,n:10*(i+1),art:latest.value.get(10*(i+1))})))
const page=ref(0)
const spread=computed(()=>pages.value.slice(page.value*2,page.value*2+2))
const report=computed(()=>skillNames.map(skill=>{
 const rows=history(props.book,skill)
 const practice=rows.filter(r=>r.result!=='later')
 const lessons=new Set<number>(practice.map(r=>r.lesson))
 const suggested=studies.find(s=>s.skill===skill&&!lessons.has(s.n))
 return {skill,lessons:lessons.size,own:practice.filter(row=>!row.hint&&row.level>=3&&row.result==='observed').length,
  helped:practice.filter(row=>row.hint).length,next:rows[0]?.hint||rows[0]?.result==='later'?rows[0].lesson:suggested?.n}
}))
</script>
<template>
<div class="growth">
 <h2><Sprout/>玥玥的小画家成长记</h2>
 <div class="page-nav"><button aria-label="前一页" :disabled="!page" @click="page--"><ChevronLeft/></button>
  已收藏 {{pages.filter(p=>p.art).length}} 幅 · 第 {{page+1}} / 3 页
  <button aria-label="后一页" :disabled="page===2" @click="page++"><ChevronRight/></button></div>
 <div class="spread">
  <button v-for="p in spread" :key="p.n" :disabled="!p.art" @click="p.art&&$emit('view',p.art)">
   <strong><Star fill="#ffca42"/>第 {{p.n}} 课 · {{p.art?.title||p.title}}</strong>
   <div class="frame">
    <Picture v-if="p.art" :art="p.art" small/>
    <VoyageCard v-else :lesson="p.n"/>
   </div>
   <span>{{grades[p.n/10-1]}} · {{p.art?'欣赏原作':'示例，等你来画'}}</span>
  </button>
 </div>
 <template v-if="latest.get(1)&&latest.get(60)">
  <h2>从第一根胡须到未来的我</h2>
  <div class="spread"><button v-for="n in [1,60]" :key="n" @click="$emit('view',latest.get(n)!)"><div class="frame"><Picture :art="latest.get(n)" small/></div>第 {{n}} 课</button></div>
 </template>
 <h2><Palette/>练习足迹</h2>
 <div class="entries">
  <article v-for="r of report" :key="r.skill">
   <strong>{{r.skill}} · {{r.lessons}} 课</strong>
   <span>独立完成 {{r.own}} 步 · 借助提示 {{r.helped}} 步</span>
   <small v-if="r.next">可以试试第 {{r.next}} 课 · {{studies[r.next-1].title}}</small>
  </article>
 </div>
 <p>六次小画展收录新版课堂作品，之前的画仍保留在「全部」。足迹只记录新版平板练习。独立完成指看后画或更高阶段，未借助提示且能确认已完成的步骤。自由创作由孩子自己决定何时完成。</p>
</div>
</template>
<style scoped>
.growth{flex:1;background:#fffaf0e6;border-radius:22px;text-align:center;overflow:auto;padding:0 4vw 4vh;color:#23495b;min-height:0}
h2,.page-nav,.spread strong{display:flex;align-items:center;justify-content:center;gap:10px}
h2{font-family:KaiTi,serif;margin:1.6vh 0;font-size:clamp(20px,2.2vw,34px)}
.page-nav{font-size:.88em;margin-bottom:1.4vh}
.page-nav button{background:#fff8e4;border-radius:50%;min-height:42px;min-width:42px;display:grid;place-items:center;color:#145f62}
.page-nav button:disabled{opacity:.48}
.spread{max-width:1000px;margin:auto;border-radius:22px;display:grid;grid-template-columns:1fr 1fr;background:#1d8075;padding:6px;gap:2px;box-shadow:0 7px #23586355}
.spread button{display:flex;flex-direction:column;color:#244655;background:linear-gradient(to left,#ecdcbf,#fff9e7 7%);border-radius:17px 6px 6px 17px;padding:1.6vw;min-width:0;opacity:1}
.spread button+button{background:linear-gradient(to right,#ecdcbf,#fff9e7 7%);border-radius:6px 17px 17px 6px}
.frame{aspect-ratio:4/3;border-radius:10px;overflow:hidden;margin:1vh auto;width:100%;max-width:48vh}
.spread button:disabled .frame{opacity:.65}
.entries{max-width:1080px;display:grid;grid-template-columns:repeat(auto-fit,minmax(212px,1fr));gap:12px;margin:auto}
.entries article{display:grid;gap:8px;background:#fffbed;padding:16px;border-radius:15px;font-size:16px}
.entries small{color:#146761}
p{font-size:14px;max-width:1000px;margin:15px auto}
@media(max-width:650px){.spread button,.page-nav{font-size:13px}.spread strong svg{display:none}.entries{grid-template-columns:1fr 1fr}.entries article{font-size:13px}}
</style>
