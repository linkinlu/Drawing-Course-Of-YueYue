<script setup lang="ts">
import {computed,ref} from 'vue'
import {Eraser,Undo2,Redo2,Check,Pencil,PaintBucket,PenTool,Highlighter,Brush as BrushIcon,PenLine,X} from 'lucide-vue-next'
import {palette} from '../../../content/lessons/L01/step.ts'
import {brushes,type Brush} from '../../domain/drawing/paper.ts'
defineProps<{cursor:number;total:number;locked:boolean;canFill:boolean}>()
const emit=defineEmits<{move:[number];tip:[string];interact:[]}>()
const color=defineModel<string>('color',{required:true}),erase=defineModel<boolean>('erase',{required:true})
const brush=defineModel<Brush>('brush',{required:true}),size=defineModel<number>('size',{required:true}),fill=defineModel<boolean>('fill',{required:true})
const icons={ink:PenLine,pencil:Pencil,crayon:PenTool,water:BrushIcon,marker:Highlighter}
const names={ink:'圆头笔',pencil:'铅笔',crayon:'蜡笔',water:'水彩笔',marker:'马克笔'}
const panel=ref(''),recent=ref<string[]>([])
const colors=[...palette,'#fffdf6','#92dbe9','#ffbdcb','#fee192','#8e573b','#77c541','#7854ac','#ff7654']
const quick=computed(()=>[...palette.slice(0,5),palette.includes(color.value)&&palette.indexOf(color.value)<5?palette[5]:color.value])
const hue=ref(198),light=ref(53),sat=ref(86)
const mixed=computed(()=>{
 const l=light.value/100,a=Math.min(l,1-l)*sat.value/100
 return '#'+[0,8,4].map(n=>{
  const k=(n+hue.value/30)%12
  return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')
 }).join('')
})
function open(page:string){
 panel.value=page
 if(page==='pens'){erase.value=false;fill.value=false}
 emit('tip',page==='pens'?'UV1':'UV8')
}
function choose(c:string){
 color.value=c;erase.value=false;panel.value=''
 if(!colors.includes(c))recent.value=[c,...recent.value.filter(v=>v!==c)].slice(0,6)
}
function pick(b:Brush){
 brush.value=b
 emit('tip',['UV23','UV2','UV3','UV4','UV5'][brushes.indexOf(b)])
}
function bucket(){
 erase.value=false;fill.value=!fill.value
 if(fill.value)emit('tip','UV6')
}
function rub(){
 fill.value=false;erase.value=!erase.value
 if(erase.value)emit('tip','UV16')
}
</script>
<template>
<div class="toolbox" @pointerdown.capture="emit('interact')" @click.capture="emit('interact')">
 <slot/>
 <button aria-label="画笔" class="tool" :disabled="locked" :aria-pressed="!erase&&!fill" @click="open('pens')"><component :is="icons[brush]" :fill="color"/></button>
 <button class="tool rainbow" aria-label="调色盘" :disabled="locked" @click="open('mix')"><span :style="{background:color}"/></button>
 <div class="paints">
  <button v-for="c in quick" :key="c" :aria-label="(['墨黑','珊瑚红','橙色','柠檬黄','海草绿','海蓝','葡萄紫','桃粉'][palette.indexOf(c)]||'调好的颜色')+'画笔'" :disabled="locked" :aria-pressed="!erase&&color===c" :style="{'--ink':c}" @click="choose(c)"><Check v-if="!erase&&color===c"/></button>
 </div>
 <button v-if="canFill" aria-label="填色桶" :aria-pressed="fill" class="tool" :disabled="locked" @click="bucket"><PaintBucket :fill="fill?color:'none'"/></button>
 <button aria-label="橡皮擦" :aria-pressed="erase" class="tool" :disabled="locked" @click="rub"><Eraser/></button>
 <button aria-label="撤销" class="tool" :disabled="locked||!cursor" @click="emit('move',-1)"><Undo2/></button>
 <button aria-label="恢复" class="tool" :disabled="locked||total===cursor" @click="emit('move',1)"><Redo2/></button>
</div>
<Teleport to="body">
 <div class="shade" v-if="panel" @click.self="panel=''" @keydown.esc="panel=''">
  <div class="tray" role="dialog" aria-modal="true" aria-label="我的画具">
   <div class="row">
    <button :aria-pressed="panel==='pens'" @click="open('pens')"><Pencil/>画笔</button>
    <button :aria-pressed="panel==='mix'" @click="open('mix')"><span class="rainbow"/>调色盘</button>
    <button aria-label="收起" @click="panel=''"><X/></button>
   </div>
   <template v-if="panel==='pens'">
    <div class="pens">
     <button v-for="b in brushes" :key="b" :aria-pressed="brush===b" @click="pick(b)">
      <component :is="icons[b]" :fill="color"/>{{names[b]}}
      <svg viewBox="0 0 80 30"><path d="M10 20 Q22 4 39 15 T70 10" fill="none" :stroke="color" :stroke-width="({ink:6,pencil:3,crayon:10,water:16,marker:12})[b]" :stroke-opacity="b==='water'?.4:.9" :stroke-linecap="b==='marker'?'square':'round'" :stroke-dasharray="b==='crayon'?'1 2':'none'"/></svg>
     </button>
    </div>
    <div class="row">
     <button v-for="n in [6,11,24]" :key="n" :aria-label="'笔尖 '+n" :aria-pressed="size===n" @click="size=n"><span class="dot" :style="{background:color,width:n+'px'}"/></button>
     <button class="primary" @click="panel=''"><Check/>去画吧</button>
    </div>
   </template>
   <template v-else>
    <div class="swatches">
     <button v-for="c in [...colors,...recent]" :key="c" :aria-label="'选色 '+c" :style="{background:c}" @click="choose(c)"><Check v-if="color===c"/></button>
    </div>
    <div class="mix">
     <input type="range" min="0" max="360" aria-label="色相" v-model.number="hue"/>
     <input type="range" min="0" max="100" aria-label="浓淡" v-model.number="sat" :style="{background:'linear-gradient(90deg,#aaa,hsl('+hue+' 100% 50%))'}"/>
     <input type="range" min="0" max="100" aria-label="明暗" v-model.number="light" :style="{background:'linear-gradient(90deg,#000,hsl('+hue+' '+sat+'% 50%),white)'}"/>
     <button :style="{background:mixed}" aria-label="用这个颜色" @click="choose(mixed)"><Check/></button>
    </div>
   </template>
  </div>
 </div>
</Teleport>
</template>
<style scoped>
.rainbow{border-radius:50%;background:conic-gradient(#ff5656,#ffe030,#77db67,#3bc3e8,#ac74e1,#ff5656);width:auto;aspect-ratio:1}
.rainbow span{width:58%;aspect-ratio:1;border-radius:50%;border:2px solid #fff}
.tray{width:min(92vw,600px);padding:clamp(12px,3vw,26px);border-radius:28px;background:#fffbee;max-height:94dvh;overflow:auto;box-sizing:border-box;display:grid;gap:2.5vh;font-size:clamp(14px,2.1vw,21px);color:#224664}
.row,.pens,.mix,.swatches{display:grid;gap:clamp(5px,1.2vw,12px);grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}
.row:last-child{grid-template-columns:repeat(3,minmax(0,1fr)) auto}
.row:first-child{grid-template-columns:1fr 1fr auto}
.row .rainbow{width:1.5em}
.tray button{min-width:0;min-height:48px;padding:5px;border-radius:16px;display:flex;gap:.3em;background-color:#fff;border:2px solid #efe2c9;justify-content:center;align-items:center;font:inherit;font-weight:700}
.tray .primary{background:#ffda75;color:#754114;white-space:nowrap}
.tray button[aria-pressed=true]{background:#ddf8ed;border-color:#129c88;color:#086c66}
.pens button{flex-direction:column;padding:12px 0;font-size:.9em}
.pens svg:first-child{height:2.1em;width:2.1em}
.pens svg:last-child{width:100%;max-width:80px;height:30px}
.dot{aspect-ratio:1;border-radius:50%;box-shadow:0 0 0 1px #0003}
.swatches{grid-auto-flow:row;grid-template-columns:repeat(8,1fr)}
.swatches button{border-radius:50%;min-height:0;aspect-ratio:1}
.swatches svg,.mix svg,.paints svg{color:white;filter:drop-shadow(0 1px 2px #1239)}
.mix{grid-template-columns:1fr 22%;grid-template-rows:repeat(3,1fr);align-items:center}
.mix button{grid-area:1/2/4/3;height:100%}
.mix input{width:100%;min-width:0;border-radius:20px;accent-color:#fff;height:32px;margin:0;appearance:none;background:linear-gradient(90deg,red,yellow,lime,cyan,blue,magenta,red);border:1px solid #0002}
.mix input::-webkit-slider-thumb{appearance:none;background:#ffffffbf;width:30px;height:30px;border-radius:50%;border:3px solid white;box-shadow:0 1px 5px #0006}
</style>
