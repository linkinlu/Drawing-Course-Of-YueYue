<template>
 <g>
    <ellipse cx="95" cy="147" rx="94" ry="11" fill="none" stroke="#effffb" stroke-width="5" opacity=".83"/>
    <g class="bob">
     <path d="M76 90C48 96 33 83 21 79Q26 92 17 96C17 149 86 156 126 142Q163 129 144 96C195 59 152 12 117 20Q106 6 93 8L101 24Q79 31 79 58Q79 78 91 82Z" fill="#ffdb56" stroke="#aa5b27" stroke-width="4" stroke-linejoin="round"/>
     <path d="M38 115Q71 156 137 131Q130 100 84 108Z" fill="#ffed98"/>
     <path d="M105 111Q78 99 49 100Q60 139 105 119" fill="#ffbd31" stroke="#d08a2c" stroke-width="3"/>
     <path d="M153 61Q161 53 180 63Q197 73 168 79Q158 78 151 70" fill="#ff8c36" stroke="#a25629" stroke-width="3"/>
     <circle cx="134" cy="51" r="8" fill="#462f2c"/><circle cx="137" cy="48" r="3" fill="white"/>
     <ellipse cx="116" cy="70" rx="12" ry="7" fill="#ff9676"/>
    </g>
 </g>
</template>
<style scoped>
.bob{animation:duckBob 1.7s ease-in-out infinite alternate;animation-play-state:inherit}
@keyframes duckBob{from{transform:translateY(-4px)}to{transform:translateY(4px)}}
@media(prefers-reduced-motion:reduce){.bob{animation:none}}
</style>
