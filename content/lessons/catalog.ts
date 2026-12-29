import {closingKey} from '../common/workshops.ts'
import {studioArt} from './studioArt.ts'
import {quests,type ColorTask} from './quests.ts'
import {layerKey,islands} from './voyage.ts'
export type Mode='tablet'|'paper'
export type Lesson=1|2|3|4|5|6|7|8|9|10|11|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33|34|35|36|37|38|39|40|41|42|43|44|45|46|47|48|49|50|51|52|53|54|55|56|57|58|59|60
export type Layout='story'|'color'|'large'|'split'|'reference'|'free'|'prep'|'warmup'|'finale'
export type Rule='H1'|'H2'|'S1'
export type Scene={
 id:string; title:string; layout:Layout; cues:string[]; paperCues:string[]; path?:string;
 color?:ColorTask; rule?:Rule; help?:string; checkpoint?:string; goal?:string; finalWork?:boolean
}
function scene(id:string,title:string,layout:Layout,cues:string,path?:string,help?:string,extra:Partial<Scene>={}):Scene{
 const [tablet,paper=tablet]=cues.split('|')
 return {id,title,layout,cues:tablet.split(' '),paperCues:paper.split(' '),path,help,...extra}
}
export type Pack={
 lesson:Lesson;lessonId:string;version:string;title:string;objective:string;artwork:string;scenes:Scene[];prep:Scene[];warm?:Scene
}
export const catalog:Pack[]=[
 {lesson:1,lessonId:'L01',version:'1.0-web.1',title:'小猫出发啦',objective:'从点拉出短线，再让胡须向上翘',artwork:'米粒的出海票',
  scenes:[
   scene('1-01','邀请函','story','A01 A02'),
   scene('1-02','找不同','story','A03 A04 A05',undefined,undefined,{checkpoint:'A05'}),
   scene('1-03','准备画像','story','A06 A07|A06'),
   scene('1-04','给小猫画胡须','large','A08 A10 A11|A09 A10 A11','H1','AH5',{rule:'H1',goal:'从绿点向右画一笔'}),
   scene('1-05','胡须翘起来','large','A12 A13|A12 A14','H2','AH5',{rule:'H2',goal:'从绿点向右上方画'}),
   scene('1-06','另一边的胡须','free','A15 A16 A17','left','AH9'),
   scene('1-07','我的记号','free','A18 A19','star','AH10',{finalWork:true}),
   scene('1-08','船开啦','finale','A20 A21 A22')
  ],prep:[
   scene('1-P1','画一张圆脸','prep','AP1','face'),
   scene('1-P2','添两只尖耳朵','prep','AP2','ears'),
   scene('1-P3','画出笑脸','prep','AP3 AP4','eyes',undefined,{checkpoint:'AP4'})
  ]},
 {lesson:2,lessonId:'L02',version:'1.0-web.1',title:'带上小蛋糕',objective:'让短线转个方向，试试疏密和颜色',artwork:'会跳舞的蛋糕',
  scenes:[
   scene('2-01','甜点码头','story','B02 B03'),
   scene('2-02','听听看','story','B04 B05 B06','sprinkles'),
   scene('2-03','铺开蛋糕','story','B07 B08|B07'),
   scene('2-04','第一根糖针','large','B09 B11|B10 B11','S1','BH4',{rule:'S1',goal:'在奶油上画一根短线'}),
   scene('2-05','转个方向','split','B12 B14 B15|B13 B14 B15','sprinkles','BH8'),
   scene('2-06','排一排糖针','split','B16 B17 B18','groups','BH9'),
   scene('2-07','声音变花纹','reference','B19 B20 B21','waves','BH10'),
   scene('2-08','我的海浪','free','B22 B24|B23 B24','waves','BH10',{finalWork:true}),
   scene('2-09','送蛋糕','finale','B25 B26 B27')
  ],prep:[
   scene('2-P1','纸杯的两边','prep','BP1 BP2','rim',undefined,{checkpoint:'BP2'}),
   scene('2-P2','连起杯底','prep','BP3','bottom'),
   scene('2-P3','奶油小山包','prep','BP4 BP5','icing')
  ]},
 {lesson:3,lessonId:'L03',version:'1.0-web.1',title:'海底来了谁？',objective:'让线条变成自己故事里的细节',artwork:'我请来的朋友',
  scenes:[
   scene('3-01','谁还没到','story','C02 C03'),
   scene('3-02','三下敲门','story','C04 C05 C06'),
   scene('3-03','同一根线','story','C07 C08 C09','twins'),
   scene('3-04','留个位置','reference','C10 C12|C11 C12','twins'),
   scene('3-05','客人露面','free','C13 C14','friend','CH3'),
   scene('3-06','短线变成什么','free','C15 C16','fins','CH5'),
   scene('3-07','发生了什么','free','C17 C18 C19','bubbles','CH6',{finalWork:true}),
   scene('3-08','贝壳门开啦','finale','C20 C23'),
   scene('3-09','派对尾声','finale','C24 C25 C26')
  ],prep:[
   scene('3-P1','画张小桌','prep','CP1 CP2','desk'),
   scene('3-P2','摆上蛋糕','prep','CP3 CP4','gift')
  ],warm:scene('3-X','试一笔','warmup','CX1 CX2','warm','CX3')}
]
for(const {lesson,key,title,objective,steps} of islands){
 const id=lesson+'-0'
 catalog.push({lesson,lessonId:'L'+String(lesson).padStart(2,'0'),version:'1.0-web.1',title,objective,artwork:title,prep:[],
  scenes:[
   scene(id+1,title,'story',key+'01'),
   ...steps.slice(0,3).map((name,i)=>scene(id+(i+2),name,'split',key+'0'+(i+2),layerKey(key,i),key+'0'+(i+2))),
   scene(id+5,steps[3],'free',key+'05',undefined,undefined,{finalWork:true}),
   scene(id+6,'旅行画册','finale',key+'06')
  ]})
}
for(const q of [...quests,...studioArt]){
 const workshop=q.lesson>=25
 const {lesson,key,title,objective,steps,color}=q
 const id=lesson+'-0'
 catalog.push({lesson,lessonId:'L'+lesson,version:'1.0-web.1',title,objective,artwork:title,prep:[],scenes:[
  scene(id+1,title,'story',workshop?key+'01':key+'01 '+key+'02'),
  ...steps.slice(0,3).map((name,i)=>scene(id+(i+2),name,'split',key+'0'+(i+(workshop?2:3)),layerKey(key,i),key+'0'+(i+(workshop?2:3)))),
  scene(id+5,color.title,'color',workshop?(color.mode==='pair'?'VB06':'VB02'):key+'06',undefined,'VB03',{color}),
  scene(id+6,steps[3],'free',key+(workshop?'05':'07'),undefined,undefined,{finalWork:true}),
  scene(id+7,'画里的故事','finale',workshop?closingKey(lesson):key+'08 '+key+'09')
 ]})
}
export const packFor=(n:Lesson)=>catalog[n-1]
export const scenesOf=(p:Pack)=>[...p.scenes,...p.prep,...p.warm?[p.warm]:[]]
export const lookup=(p:Pack,id:string)=>scenesOf(p).find(s=>s.id===id)
