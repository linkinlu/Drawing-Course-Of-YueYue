<script setup lang="ts">
import Kitten from './Kitten.vue'
import {cream} from '../../../content/lessons/paths.ts'
defineProps<{base:number}>()
</script>
<template>
<Kitten v-if="base===1"/>
<svg v-else-if="base===2" viewBox="0 0 1000 750" aria-label="纸杯蛋糕">
 <ellipse cx="500" cy="638" rx="336" ry="49" fill="#f0dab8"/>
 <ellipse cx="500" cy="620" rx="348" ry="50" fill="#c0eff2" stroke="#377e90" stroke-width="7"/>
 <g stroke="#643f39" stroke-width="10" stroke-linejoin="round">
  <path d="M224 432H776L700 652H300Z" fill="#ffad97"/>
  <path v-for="x in [300,380,460,540,620,700]" :key="x" :d="'M'+x+' 446L'+(500+(x-500)*.72)+' 642'" stroke="#f48e7e" stroke-width="26"/>
  <polygon :points="cream.map(p=>p.join(',')).join(' ')" fill="#fff6e2"/>
  <path d="M216 413Q255 461 302 425Q363 473 422 428Q486 478 547 428Q610 477 666 425Q730 467 787 420" stroke-linecap="round" fill="#fff6e2"/>
 </g>
 <g stroke="#ffcf8f" stroke-width="13" stroke-linecap="round" fill="none"><path d="M373 256Q434 178 524 232M660 303Q719 289 752 346"/></g>
 <g fill="#683f38"><ellipse cx="425" cy="536" rx="14" ry="19"/><ellipse cx="575" cy="536" rx="14" ry="19"/>
 <path d="M469 553Q500 600 531 553" fill="none" stroke="#683f38" stroke-width="10" stroke-linecap="round"/></g>
 <g fill="#eb646b"><ellipse cx="385" cy="560" rx="24" ry="12"/><ellipse cx="615" cy="560" rx="24" ry="12"/></g>
</svg>
<svg v-else-if="base===3" viewBox="0 0 1000 750" aria-label="海底派对的空椅子">
 <rect width="1000" height="750" fill="#dcf7fa"/>
 <path d="M0 80Q132 247 363 100" stroke="#327a8c" stroke-width="6" fill="none"/>
 <path d="M52 128L51 208L122 157M230 154L285 218L305 133" fill="#ff926d"/>
 <path d="M132 160L172 233L203 161" fill="#ffcc4e"/>
 <path d="M0 640Q210 605 486 673T1000 628V750H0" fill="#ffe6b5"/>
 <g fill="#74ceb0"><path d="M955 680Q878 618 888 528Q949 560 955 646Q935 489 984 456L970 681Z"/></g>
 <g fill="none" stroke="#fff" stroke-width="7"><circle cx="76" cy="323" r="21"/><circle cx="110" cy="256" r="12"/><circle cx="862" cy="98" r="32"/><circle cx="911" cy="42" r="12"/></g>
 <g stroke="#5e4848" stroke-linejoin="round" stroke-linecap="round" stroke-width="8">
  <path d="M319 647V530H408V458Q438 428 451 458V546H344V647M433 550V647" fill="#ffb865"/>
  <path d="M106 665V526H330V666" fill="none" stroke-width="18"/>
  <rect x="70" y="513" width="298" height="41" rx="20" fill="#ffa98c"/>
  <path d="M130 537Q162 602 201 537Q233 598 278 537Q317 598 356 537" fill="#ffdd87"/>
  <path d="M143 453H280L259 512H164Z" fill="#fc9485"/>
  <path d="M135 453Q127 421 169 423Q199 344 243 411Q279 409 284 453Z" fill="#fffae7"/>
  <circle cx="211" cy="381" r="15" fill="#ef6265"/>
 </g>
</svg>
<svg v-else viewBox="0 0 1000 750" aria-label="空白画纸"/>
</template>
