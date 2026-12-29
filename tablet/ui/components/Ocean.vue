<template>
<svg class="ocean" viewBox="0 0 1440 920" preserveAspectRatio="none" aria-hidden="true">
 <defs>
  <linearGradient id="sea" x2="0" y2="1">
   <stop stop-color="#a6efe0"/><stop offset=".4" stop-color="#69dcd8"/><stop offset="1" stop-color="#24b6c6"/>
  </linearGradient>
  <linearGradient id="ray" x2=".3" y2="1">
   <stop stop-color="#ffffe2" stop-opacity=".45"/><stop offset=".9" stop-color="white" stop-opacity="0"/>
  </linearGradient>
  <pattern id="grain" width="150" height="150" patternUnits="userSpaceOnUse">
   <rect width="150" height="150" filter="url(#noise)" opacity=".16"/>
  </pattern>
  <filter id="noise"><feTurbulence type="fractalNoise" baseFrequency=".62" numOctaves="3" stitchTiles="stitch"/></filter>
  <g id="air" fill="none" stroke="white" stroke-width="2.4">
    <circle r="14" fill="#ffffff21" opacity=".8"/><path d="M-9 -2Q-8 -8 -3 -9" stroke-linecap="round"/>
  </g>
  <g id="fish">
    <path d="M0 3Q-15 -15 -25 -14Q-20 1 -25 18L0 9Q19 33 51 3Q30 -22 0 3" fill="#ffac46" stroke="#ed8441" stroke-width="2"/>
    <path d="M10 -2Q16 5 10 13M25 -6Q30 5 24 16" fill="none" stroke="#fff3c4" stroke-width="6"/>
    <circle cx="39" cy="2" r="3" fill="#524044"/>
  </g>
  <g id="coral" stroke="#ff927d" fill="none" stroke-width="16" stroke-linecap="round">
   <path d="M0 0Q14 -39 6 -84T12 -146M8 -68Q-37 -54 -44 -112M7 -102Q41 -101 42 -136M1 -22Q52 -24 54 -71M-34 -76L-60 -81"/>
   <path d="M-3 -33L-2 -45M6 -145L5 -134M40 -119L43 -129M-45 -111L-43 -103" stroke="#ffb8a4" stroke-width="6"/>
  </g>
  <g id="kelp">
   <path fill="#169c9c" d="M0 0C-9 -92 -95 -100 -64 -208Q-42 -128 -22 -116Q-8 -105 0 0M0 0C39 -51 9 -128 63 -179C78 -111 22 -66 0 0"/>
   <path fill="#58c36f" d="M0 0C-47 -83 42 -140 -5 -225C-57 -157 22 -132 0 0"/>
   <path fill="#8bda81" d="M0 0Q-14 -107 -84 -120Q-82 -63 0 0M0 0Q31 -91 82 -95Q69 -33 0 0"/>
  </g>
 </defs>
 <rect width="1440" height="920" fill="url(#sea)"/>
 <path fill="url(#ray)" d="M250 0H520L-40 740H-240ZM660 0H810L330 740H-10ZM1120 0H1200L800 560H550Z"/>
 <path fill="#effff4" opacity=".32" d="M0 51Q92 6 254 32T542 16T832 33T1190 22T1440 21V0H0Z"/>
 <path fill="#0e99af" opacity=".33" d="M0 620Q84 672 128 775T780 850T1250 794Q1380 701 1440 718V920H0Z"/>
 <g opacity=".68"><use href="#fish" transform="translate(1380 280) scale(-.78 .78)"/><use href="#fish" transform="translate(1320 238) scale(-.46 .46)"/><use href="#fish" transform="translate(35 300) scale(.64)"/></g>
 <path fill="#85e2cb" d="M0 843Q84 793 345 856T909 901T1440 814V920H0Z"/>
 <use href="#kelp" transform="translate(35 857) rotate(-7)"/>
 <use href="#kelp" transform="translate(1392 853) scale(-1.1 1.1)"/>
 <use href="#coral" transform="translate(97 875) rotate(9) scale(.83)"/>
 <use href="#coral" transform="translate(1350 887) rotate(-16) scale(-.96 .96)"/>
 <path fill="#ffe8aa" d="M0 862Q110 829 312 890T890 923T1240 892T1440 862V920H0Z"/>
 <g fill="#e2be82"><ellipse cx="67" cy="885" rx="7" ry="4"/><ellipse cx="83" cy="898" rx="4" ry="2"/><ellipse cx="1270" cy="912" rx="7" ry="4"/><ellipse cx="1410" cy="890" rx="5" ry="3"/></g>
 <g transform="translate(1320 885) rotate(-13)"><path fill="#ff9761" stroke="#e87854" stroke-width="2" d="M0 -32Q6 -32 10 -9Q65 -10 16 7Q29 46 0 18Q-35 43 -16 7Q-58 -20 -9 -9Q-5 -32 0 -32Z"/><path d="M0 -19V-11M-16 0H-12M12 0H16" stroke="#ffce94" stroke-linecap="round" stroke-width="5"/></g>
 <use v-for="([x,y,s],i) in bubbles" :key="i" href="#air" :transform="'translate('+x+' '+y+') scale('+s+')'"/>
 <rect width="1440" height="920" fill="url(#grain)"/>
</svg>
</template>
<script setup lang="ts">
const bubbles=[[45,177,.5],[90,204,1],[27,503,1.2],[52,463,.65],[128,66,.55],[410,63,.8],[449,38,.43],[1034,49,1.15],[995,70,.5],[1395,518,1],[1370,552,.5],[1410,140,.5],[1260,822,1.2],[1218,847,.44],[189,857,.6],[307,880,.85]]
</script>
