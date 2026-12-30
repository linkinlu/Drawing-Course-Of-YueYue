import type {Path} from '../lessons/paths.ts'
import {oval,poly,arch,smile,box,curve,line,mirror,both,tau} from '../lessons/quests.ts'
import {faces} from './faces.ts'
import {pictureSpeech} from './narration.ts'

export type PictureStep={cue:string;strokes:Path[];fills:string[];stroke?:string;behind?:boolean}
export type PictureGuide={
 id:string;title:string;category:string;level:1|2|3;tint:string
 // An optional local source image replaces only the preview, never the drawing surface.
 image?:string;steps:PictureStep[]
 photoBox?:[number,number,number,number]
 underpaint?:{shape:Path;fill:string}
}
const ink='#423854',gold='#ffbf4b',rose='#ff92a1',red='#f45b63',cream='#fff1ce',
 green='#63c896',sky='#98d8f5',lilac='#bfacf4',white='#fffafa'
function step(cue:string,strokes:Path[],...fills:string[]):PictureStep{
 if(!pictureSpeech[cue])throw Error('缺少看图学画口令 '+cue)
 return {cue,strokes,fills}
}
const color=step('PIC05',[])
const cloud=curve(t=>[210+580*t,350-136*Math.sin(t*Math.PI)-46*Math.abs(Math.sin(5*t*Math.PI))],90)
const egg=curve(t=>[500+(221-34*Math.cos(t*tau))*Math.sin(t*tau),370-290*Math.cos(t*tau)],80)
const petals=(angle:number)=>oval(500,150,87,78).map(([x,y])=>[
 500+(x-500)*Math.cos(angle)-(y-285)*Math.sin(angle),
 285+(x-500)*Math.sin(angle)+(y-285)*Math.cos(angle)
])
export const pictures:PictureGuide[]=[
 ...faces,
 {id:'peach-cat',title:'蜜桃小猫',category:'可爱动物',level:1,tint:'#ffdfcc',steps:[
  step('PIC11',[oval(500,398,273,207)],cream),
  step('PIC12',both(poly(249,319,261,112,399,207)),rose,rose),
  step('PIC13',[...both(oval(399,363,22,30)),poly(479,404,521,404,500,427,479,404)],ink,ink,rose),
  step('PIC14',both(curve(t=>[500-65*t,427+33*Math.sin(t*2.45)]))),
  step('PIC15',[...both(line(290,422,124,383)),...both(line(287,467,133,504))]),color
 ]},
 {id:'jewel-crown',title:'公主的宝石皇冠',category:'公主女孩',level:2,tint:'#ffe1f1',steps:[
  step('PIC21',[line(270,590,730,590)]),
  step('PIC22',both(line(270,590,174,212))),
  step('PIC23',[poly(174,212,351,351,500,131,649,351,826,212)]),
  step('PIC24',[oval(174,195,37),oval(500,112,40),oval(826,195,37)],rose,rose,rose),
  step('PIC25',[poly(500,313,585,421,500,529,415,421,500,313)],sky),color
 ]},
 {id:'cherry-cake',title:'樱桃纸杯蛋糕',category:'美味甜品',level:2,tint:'#ffedc2',steps:[
  step('PIC31',[line(210,350,790,350)]),
  step('PIC32',[poly(210,350,305,639,695,639,790,350)],rose),
  step('PIC33',[cloud],white),
  step('PIC34',[oval(500,132,44),curve(t=>[500+49*t*t,92-46*t])],red),
  step('PIC35',[line(364,394,403,590),line(500,394,500,590),line(636,394,597,590)]),color
 ]},
 {id:'sun-flower',title:'会跳舞的小花',category:'花草植物',level:1,tint:'#dbf1d4',steps:[
  step('PIC41',[oval(500,285,72)],gold),
  step('PIC42',[petals(0),petals(Math.PI)],rose,rose),
  step('PIC43',[petals(Math.PI/2),petals(-Math.PI/2)],rose,rose),
  step('PIC44',[line(500,498,500,689)]),
  step('PIC45',both(oval(410,574,108,43).map(([x,y])=>[410+(x-410)*.85-(y-574)*.53,574+(x-410)*.53+(y-574)*.85])),green,green),color
 ]},
 {id:'dino-egg',title:'恐龙蛋笑了',category:'恐龙世界',level:2,tint:'#d7ebff',steps:[
  step('PIC51',[egg],green),
  step('PIC52',[poly(279,362,363,299,451,370,542,301,639,368,720,330)]),
  step('PIC53',[oval(437,200,42),oval(573,246,24)],cream,cream),
  step('PIC54',both(oval(414,454,17,22)),ink,ink),
  step('PIC55',[smile(500,490,51,38),...both(oval(367,512,31,16))],'none',rose,rose),color
 ]},
 {id:'forest-home',title:'蓝窗小屋',category:'房子风景',level:3,tint:'#e8defd',steps:[
  step('PIC61',[poly(165,327,500,82,835,327,165,327)],red),
  step('PIC62',[poly(225,327,225,637,775,637,775,327)],cream),
  step('PIC63',[[[427,637],...arch(500,493,73,79),[573,637]]],lilac),
  step('PIC64',both(box(274,402,104,110)),sky,sky),
  step('PIC65',[...both(line(326,402,326,512)),...both(line(274,457,378,457))]),color
 ]}
]
export const pictureById=(id:string)=>pictures.find(p=>p.id===id)
