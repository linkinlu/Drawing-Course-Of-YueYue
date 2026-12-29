<script setup lang="ts">
import {useId} from 'vue'
const face=useId()
defineProps<{lift?:number}>()
</script>
<template>
<svg viewBox="0 0 1000 750" xmlns="http://www.w3.org/2000/svg" aria-label="米粒的船票画像">
 <defs>
   <clipPath :id="face"><path d="M279 375C277 250 374 169 498 168C643 166 722 267 722 380C722 498 625 555 501 555C373 556 280 500 279 375Z"/></clipPath>
 </defs>
 <g stroke="#3e302e" stroke-linecap="round" stroke-linejoin="round" stroke-width="10">
  <!-- sailor scarf -->
  <path fill="#fa7058" d="M392 519Q496 565 610 512Q604 566 531 590L473 587Q397 568 392 519"/>
  <path fill="#f66050" d="M513 579Q567 559 614 618L581 615L573 640Q531 627 513 579Z"/>
  <path fill="#ff8962" d="M492 576Q442 578 422 631L457 624L466 649Q501 627 502 584Z"/>
  <path fill="#ff9a67" d="M476 565Q497 556 525 566Q540 583 519 604L484 603Q466 585 476 565Z"/>
  <path fill="#ffaf55" d="M298 311Q250 175 284 128Q310 93 433 198"/>
  <path fill="#58474a" d="M556 207Q664 106 699 130Q735 161 701 326"/>
  <path fill="#ffad9c" stroke-width="6" d="M310 259Q291 184 305 167Q313 158 379 213 M621 205Q670 155 685 168Q699 189 682 263"/>
  <g :clip-path="'url(#'+face+')'" stroke="none">
    <path fill="#fffaf0" d="M210 130H750V580H210Z"/>
    <path fill="#ffd880" d="M236 378Q424 341 490 151L276 106Z"/>
    <path fill="#ffa448" d="M248 366Q432 313 485 138L257 127Z"/>
    <path fill="#615254" d="M509 135Q569 301 767 335V117"/>
    <path fill="#ffebcf" d="M256 351Q312 537 502 530Q716 526 733 350L750 591H224Z"/>
    <path fill="#ef8845" d="M341 180Q374 244 374 277Q343 270 316 211 M386 188Q420 205 420 243L357 175"/>
    <path fill="#473c42" d="M599 173Q575 213 583 245Q614 224 632 190M659 191Q626 234 633 263Q655 245 681 212"/>
    <g fill="#ffb09e"><ellipse cx="367" cy="404" rx="35" ry="20"/><ellipse cx="632" cy="404" rx="35" ry="20"/></g>
    <path stroke="#fc8778" stroke-width="5" d="M357 397l-6 12m23-12-6 12m254-12-6 12m23-12-6 12"/>
  </g>
  <path fill="none" d="M279 375C277 250 374 169 498 168C643 166 722 267 722 380C722 498 625 555 501 555C373 556 280 500 279 375Z"/>
  <g fill="#362b30" stroke="none">
    <ellipse cx="410" cy="350" rx="23" ry="30"/><ellipse cx="586" cy="350" rx="23" ry="30"/>
    <g fill="white"><circle cx="403" cy="339" r="8"/><circle cx="579" cy="339" r="8"/></g>
  </g>
  <path d="M470 423Q501 511 531 422" fill="#ff8787" stroke-width="8"/>
  <path fill="none" d="M450 409Q474 441 500 403Q525 438 550 408" stroke-width="9"/>
  <path fill="#704338" d="M483 384Q485 378 500 378T517 384Q517 393 500 404Q484 393 483 384Z" stroke-width="7"/>
  <g :transform="'translate(0 '+(-58*(lift||0))+') rotate('+(-12-10*(lift||0))+' 458 161)'">
   <path stroke-width="9" fill="#2dada9" d="M332 159Q305 132 345 105Q403 65 488 97Q534 107 551 151L517 174Z"/>
   <path fill="none" stroke="#9ae5cf" stroke-width="9" d="M354 125Q371 109 404 107"/>
   <path stroke-width="8" fill="#208282" d="M337 153Q436 122 545 157L536 187Q433 157 349 181Z"/>
   <path stroke-width="7" fill="#2dada9" d="M423 90Q410 65 427 64Q439 61 438 90Z"/>
   <path stroke-width="5" fill="#ffda52" d="M466 118l9 16 18 3-13 14 3 18-17-8-17 8 3-18-13-14 18-3Z"/>
  </g>
 </g>
</svg>
</template>
