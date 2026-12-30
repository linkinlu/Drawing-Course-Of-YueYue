<script setup lang="ts">
import {computed} from 'vue'
import {voyage} from '../../../content/lessons/voyage.ts'
import {ease} from '../../domain/course/pencil.ts'
const props=withDefaults(defineProps<{lesson:number;time?:number;backdrop?:boolean}>(),{time:1})
const art=computed(()=>voyage.find(t=>t.lesson===props.lesson))
const sea=computed(()=>props.lesson<7||props.lesson===10),night=computed(()=>props.lesson===12||[22,23,24,46,47,48,50,60].includes(props.lesson))
const garden=computed(()=>props.lesson>=13&&props.lesson<=21)
const chapter=computed(()=>Math.floor((props.lesson-1)/3))
const lateSkies=['#b9eeea','#b6e6fb','#b8eafa','#ffe4af','#fff2d1','#c4e4f7','#fbe1c4','#364673','#e4ddff','#bedfe8','#fbdfbb','#ffe8b3']
const sky=computed(()=>night.value?'#364673':lateSkies[chapter.value-8]||(garden.value?props.lesson<=15?'#cef0c9':props.lesson<=18?'#ffe3f0':'#b9e3f9':sea.value?'#beefec':props.lesson<10?'#ffe1d3':'#e0f2c1'))
const pond=computed(()=>[8,10,15].includes(chapter.value))
const bob=computed(()=>Math.round(Math.sin(props.time*4*Math.PI)*(sea.value?21:8)))
const angle=computed(()=>Math.sin(props.time*4*Math.PI)*(props.lesson===10?9:3))
// Use the shared narration clock, including for the moving joints. Seeking
// or pausing a sentence also seeks or pauses the scenery.
const pose=computed(()=>{
 const n=props.lesson,t=props.time
 const beat=Math.sin(t*Math.PI*4),arc=Math.sin(t*Math.PI)
 let x=0,y=bob.value,r=angle.value,k=1,h=1
 if(n%10===0||n===57)return undefined
 switch(n){
  case 13:case 15:r=0;y=0;break
  case 14:x=120*beat;y=-65*arc;r=beat*9;break
  case 16:r=beat*12;k=1-.39*Math.sin(t*3*Math.PI)**2;break
  case 17:y=-32*Math.sin(Math.PI*ease((t-.15)*5));r=beat*8;break
  case 18:x=-310*(1-ease(t*1.45));r=beat*2;break
  case 19:x=-270*(1-ease(t*1.25));y=-53*Math.abs(beat);r=-4*beat;break
  case 20:r=14*beat;y=-37*Math.abs(beat);break
  case 21:r=0;y=0;break
  case 22:y=220*(1-ease(t*2))-60*arc;r=10*arc;break
  case 23:k=1+.1*beat;h=1-.1*beat;y=-60*Math.abs(beat);break
  case 24:k=h=.12+.88*ease(t*1.55);r=36*arc;break
 }
 return 'translate('+(500+x)+' '+(375+y)+') rotate('+r+') scale('+k+' '+h+') translate(-500 -375)'
})
function joint(layer:number,j:number){
 const t=props.time,n=props.lesson,beat=Math.sin(8*Math.PI*t)
 const pivot=(x:number,y:number,r:number)=>'rotate('+r+' '+x+' '+y+')'
 if(n===14&&layer>0)return 'translate(500 0) scale('+(1-.55*beat**2)+' 1) translate(-500 0)'
 if(n===17&&layer===2&&j>=2)return pivot(500,202,(j===2?1:-1)*beat*8)
 if(n===18&&layer===2)return 'translate(0 '+(260*(1-ease((t-.36)*3)))+')'
 if(n===19&&layer===2)return pivot(j<2?605:355,420,(j%2?1:-1)*22*beat)
 if(n===10&&layer===1)return pivot(750,280,beat*4)
 if(n===30&&layer===2)return "translate(0 "+(-32*Math.abs(beat))+")"
 if(n===60&&layer===4)return pivot(129,147,beat*8)
 if(n===21&&layer>0)return 'translate(0 '+Math.round(140*(1-ease((t-.35)*3)))+')'
 if(n===22&&layer===2&&j===1)return 'translate(0 515) scale(1 '+(.83+.17*beat)+') translate(0 -515)'
 if(n===23&&layer===2)return pivot(j===0?290:710,430,(j===0?1:-1)*12*beat)
 if(n===24&&layer===2)return pivot(467,371,-64*Math.sin(Math.PI*t))
}
const twinkle='M0 -22Q3 -3 18 0Q3 3 0 22Q-3 3 -18 0Q-3 -3 0 -22'
</script>
<template>
<svg v-if="art" class="trip-card" viewBox="0 0 1000 750" :aria-label="art.title" :style="{background:sky}">
 <g v-if="lesson===60">
  <circle v-for="j in 42" :key="j" :cx="(j*491)%990" :cy="(j*169)%690" :r="2+j%4" fill="#fff9c6"/>
 </g>
 <circle cx="500" cy="370" r="353" fill="#fff" :opacity="night?.08:.32"/>
 <template v-if="sea">
  <path d="M0 603Q218 515 455 633T1000 553V750H0" fill="#7bdbd1"/>
  <path d="M0 661Q230 615 523 683T1000 620V750H0" fill="#fff0c6"/>
  <path d="M78 710Q144 590 73 518M103 622Q194 591 182 551M926 728Q860 626 949 522M898 641Q833 621 842 561" fill="none" stroke-linecap="round" stroke="#32b0a2" stroke-width="34"/>
  <g v-for="i in 7" :key="i" :transform="'translate('+(i%2?100+i*15:951-i*19)+' '+(585-i*47-time*176)+')'">
   <circle :r="13+i*2" fill="#ebffff" fill-opacity=".55" stroke="#fff" stroke-width="5"/>
   <circle cx="-6" cy="-6" r="5" fill="white"/>
  </g>
 </template>
 <template v-else-if="lesson!==60">
  <path d="M0 557Q180 468 499 627T1000 496V750H0" :fill="night?'#5364a5':lesson<10?'#ffbdbe':'#87d4a4'"/>
  <path d="M0 697Q370 572 600 663T1000 598V750H0" :fill="night?'#38798a':lesson<10?'#fff2bc':'#cbe796'"/>
  <path v-if="!night" d="M-30 187Q-8 98 52 118C76 13 170 53 161 117Q231 109 232 187ZM816 262Q807 190 882 193C899 107 977 132 982 199Q1040 207 1040 262Z" fill="white" opacity=".8" :transform="'translate('+bob+' 0)'"/>
 </template>
 <g v-if="pond">
  <path d="M0 567 Q142 538 320 584 T740 555 T1000 533 V750 H0Z" :fill="night?'#285577':'#62c7cf'"/>
  <g v-for="i of 10" :key="i" :transform="'translate('+((i*199)%950+2*bob)+' '+(605+137*(i%4)/4)+')'">
   <path d="M-40 0Q0 13 40 0" stroke="#ccffff" stroke-linecap="round" stroke-width="5" fill="none"/>
  </g>
  <path v-if="chapter===10" d="M0 702 Q207 617 506 686 T1000 681V750H0Z" fill="#ffe6a6"/>
  <g v-if="chapter===8" :transform="'translate('+bob+' 0)'">
   <path v-for="x of [102,862]" :key="x" :transform="'translate('+x+' 632)'" d="M0 0L75 -20A83 31 0 1 0 82 4Z" fill="#60ae62" stroke="#378550" stroke-width="4"/>
  </g>
 </g>
 <g v-if="chapter===12||lesson===40">
  <path d="M0 559H1000V750H0Z" fill="#ffedcf"/>
  <path v-for="i of 15" :key="i" :d="'M'+(i*75-60)+' 559v191'" stroke="#f1a684" stroke-width="30" opacity=".4"/>
  <path d="M0 600H1000M0 680H1000" stroke="#eeaa95" stroke-width="30" opacity=".48"/>
 </g>
 <g v-if="chapter===13&&lesson!==40">
  <path d="M0 600H1000V750H0Z" fill="#b1b9c0"/>
  <path :d="'M'+(time*165-165)+' 686H1200'" stroke="#fff6ce" stroke-width="12" stroke-dasharray="99 66"/>
 </g>
 <g v-if="chapter===14">
  <path v-for="i in 12" :key="i" d="M0 0 Q-35 -26 0 -48 Q28 -24 0 0" :fill="lesson===45?'#ffc073':lesson===43?'#ffabd2':'#6fb976'" :opacity=".76"
   :transform="'translate('+((i%2?0:800)+i*379%183+bob)+' '+((i*221+time*410)%823)+') rotate('+(time*240+70*i)+')'"/>
 </g>
 <g v-if="chapter===19&&lesson===58">
  <path d="M0 0H1000Q492 180 0 0" fill="#fcc073"/>
  <path v-for="i in 9" :key="i" :d="'M'+(105*i-29)+' 13l32 63 32 -63z'" :fill="['#66bfae','#f68572','#927dcd'][i%3]" :transform="'translate(0 '+(8*Math.sin(i+time*8))+')'"/>
  <g v-if="chapter===19" fill="#c45157">
   <path d="M0 0H217Q189 237 52 386L110 750H0Z" :transform="'translate('+(-135*ease(time*2))+' 0)'"/>
   <path d="M1000 0H783Q811 237 948 386L890 750H1000Z" :transform="'translate('+(135*ease(time*2))+' 0)'"/>
  </g>
 </g>
 <ellipse v-if="!night&&!backdrop&&lesson%10!==0" cx="500" cy="676" rx="227" ry="28" fill="#583f6021"/>
 <g v-if="!backdrop" :transform="pose" stroke-linecap="round" stroke-linejoin="round">
  <path v-if="lesson===12" :d="'M'+[...art.layers[1][0],...art.layers[1][1].slice().reverse()].join('L')+'Z'" fill="#ebc790"/>
  <g v-for="(layer,i) in art.layers" :key="i" :opacity="ease((time-i*.55/art.layers.length)*4+.45)">
   <polyline v-for="(path,j) in layer" :key="j" :transform="joint(i,j)" :points="path.map(p=>p.join(',')).join(' ')" :fill="art.paints[i]?.[j]||'none'" :stroke="lesson===60&&i!==4?'#362f53':night?(art.paints[i]?.[j]&&art.paints[i]?.[j]!=='none'?'#362f53':'#fff2c9'):'#523951'" :stroke-width="lesson===30&&i>0&&j>0&&!art.paints[i]?.[j]?19:lesson%10===0||lesson>=51?9:15"/>
  </g>
  <g v-if="lesson===57" stroke="#493147" fill="#493147" stroke-width="7">
   <circle cx="690" cy="202" r="6"/>
   <g v-for="x of [644,693,805,836]" :key="x"><path :d="'M'+(x-9)+' '+(x<700?510:552)+'q9 -13 18 0'" fill="none"/></g>
   <path d="M651 531q18 18 34 0M275 405l18 28m37-39 1 22M880 582l35 -9m-40 24 28 13" fill="none"/>
  </g>
  <g v-if="lesson===30" fill="#472e44">
   <g v-for="([x,y],i) in [[351,309],[660,194],[151,149]]" :key="x" :transform="joint(i+1,0)">
    <g :transform="'translate('+x+' '+y+')'">
     <ellipse v-for="cx of [-16,16]" :key="cx" :cx="cx" r="6" rx="5" :ry="Math.abs(time-.45)<.04?2:8"/>
     <path d="M-8 14Q0 24 8 14" fill="none" stroke="#472e44" stroke-width="5"/>
    </g>
   </g>
   <path d="M311 366L269 472" stroke="#db5348" stroke-width="30"/>
   <path :transform="joint(2,3)" d="M641 259L600 330" stroke="#3279b0" stroke-width="30"/>
  </g>
  <g v-if="lesson===42" fill="#493147">
    <g v-for="x of [282,498,714]" :key="x" :transform="'translate('+x+' 305)'">
      <circle v-for="k of [-12,12]" :key="k" :cx="k" r="5"/>
      <path d="M-8 12Q0 23 10 12" stroke="#493147" stroke-width="6" fill="none"/>
    </g>
  </g>
  <g v-if="lesson===21" fill="#493147">
    <g v-for="[x,y] of [[306,295],[694,295],[500,496]]" :key="x" :transform="'translate('+x+' '+y+')'">
     <circle cx="-37" r="11"/><circle cx="37" r="11"/>
     <path d="M-17 23Q0 42 17 23" stroke="#493147" stroke-width="9" fill="none"/>
    </g>
  </g>
  <g v-if="lesson===5||lesson===7" fill="#523951">
   <ellipse v-for="x in [440,560]" :key="x" :cx="x" cy="249" rx="12" :ry="Math.abs(time-.59)<.025?2:17"/>
   <path d="M477 268Q500 298 523 268" stroke="#523951" stroke-width="9" fill="none"/>
  </g>
  <g v-if="lesson===15" fill="#ffdd68" :opacity="ease((time-.38)*3)">
   <circle v-for="x of [393,607]" :key="x" :cx="x" cy="438" r="31"/>
  </g>
  <path v-if="lesson===13" d="M240 485A260 243 0 0 1 760 485" stroke="#d77a43" stroke-width="25" fill="none"/>
  <ellipse v-if="[19,28,29,32,34,35].includes(lesson)" :cx="({19:729,20:460,28:713,29:512,32:772,34:470,35:423,52:527,55:593} as Record<number,number>)[lesson]" :cy="({19:288,20:287,28:275,29:322,32:330,34:311,35:278,52:150,55:284} as Record<number,number>)[lesson]" rx="12" ry="16" fill="#493147"/>
  <g v-if="lesson===18" stroke="#fff8d2" stroke-width="9">
   <path v-for="x of [302,698]" :key="x" d="M-52 0H52M0 -52V52" :transform="'translate('+x+' '+(556+260*(1-ease((time-.36)*3)))+') rotate('+time*720+')'"/>
  </g>
  <circle v-if="lesson===4" cx="302" cy="336" r="7" fill="white"/>
 </g>
 <g v-if="!backdrop&&lesson===13" :opacity="1-ease((time-.48)*2)">
  <ellipse v-for="i in 8" :key="i" :cx="35+124*i+56*bob/8" :cy="345+105*Math.cos(i*3)" rx="243" ry="136" fill="#fff" opacity=".61"/>
 </g>
 <g v-if="!backdrop&&lesson===17" fill="#ffd543" stroke="white" stroke-width="4">
  <circle v-for="i in 9" :key="i" :cx="500+Math.cos(4*i)*time*493" :cy="387+Math.sin(4*i)*time*402" r="12" :opacity="1-time"/>
 </g>
 <g v-if="lesson===21" fill="none" stroke="white" stroke-linecap="round" stroke-width="10">
  <path d="M117 195v-65h65M883 195v-65h-65M117 535v65h65M883 535v65h-65"/>
  <rect width="1000" height="750" fill="white" :opacity=".72*Math.exp(-(((time-.78)*22)**2))"/>
 </g>
 <g v-if="garden">
  <g v-for="x in [52,139,855,944]" :key="x" :transform="'translate('+x+' '+(657+x%52)+') rotate('+bob+')'">
   <path d="M0 67Q-15 43 0 0M-6 47Q-45 50 -39 26Q-20 20 -6 47" stroke="#32835b" stroke-width="8" fill="#6ecf88"/>
   <ellipse v-for="n of 5" :key="n" :transform="'rotate('+72*n+')'" cy="-17" rx="12" ry="19" :fill="x%2?'#ff96b4':'#ffffff'"/>
   <circle r="11" fill="#ffb744"/>
  </g>
 </g>
 <g v-if="night&&lesson!==60">
  <circle v-for="n of 30" :key="n" :cx="(n*137)%963+13" :cy="(n*211)%484+21" :r="n%3+1" fill="#fffada" :opacity=".62+.36*Math.sin(time*14+n)"/>
 </g>
 <path v-if="lesson<51" v-for="(point,i) in [[127,307],[812,97],[872,452],[205,430],[279,95],[769,585]]" :key="i" :d="twinkle" :transform="'translate('+point+') scale('+(1+.45*Math.cos(i+time*13))+')'" fill="#fffcc2" stroke="#ffb24c" stroke-width="3"/>
</svg>
</template>
<style scoped>.trip-card{display:block;width:100%;height:100%;border-radius:inherit}</style>
