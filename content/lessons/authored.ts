import {studies,studioLines} from './studies.ts'
import {experiment} from './experiments.ts'
import {layerKey,voyage} from './voyage.ts'
import type {Layout,Scene,Pack} from './catalog.ts'
function scene(id:string,title:string,layout:Layout,cues:string,path?:string,help?:string,extra:Partial<Scene>={}):Scene{
 const [tablet,paper=tablet]=cues.split('|')
 return {id,title,layout,cues:tablet.split(' '),paperCues:paper.split(' '),path,help,...extra}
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
// Keep V1 scene identities for drafts, backups and gallery playback. New studies
// use a separate suffix space, leaving the old colour, free and ending IDs intact.
for(const p of catalog){
 const first=p.scenes[0],cue=studies[p.lesson-1].intro
 first.cues=[...first.cues,cue];first.paperCues=[...first.paperCues,cue]
}
for(const {lesson,key,title} of voyage){
 const plan=studies[lesson-1]
 const id=lesson+'-0',short=lesson<13
 // Only keep story beats that still fit the new subject and drawing goal.
 const bridge=[4,5,6,7,8,9,12,14,15,16,17,18,19,21,22,23,26,27,28,29,32,33,35,36,38,39,42,43,44,46,48,49,53,54,56,59,60]
 const lead=bridge.includes(lesson)?key+'01 ':lesson===13?'V1301 V1302 ':''
 const story=lead+plan.intro+(({16:' V1602',40:' ZA9022',41:' W4101',55:' W5501',60:' ZA9000'} as Record<number,string>)[lesson]||'')
 const objective=plan.skill+' · '+studioLines[plan.free].text
 catalog.push({lesson,lessonId:'L'+String(lesson).padStart(2,'0'),version:'1.0-web.1',title,objective,artwork:title,prep:[],
  scenes:[
   scene(id+1,title,'story',story),
   ...plan.steps.map(({label,line},i)=>scene(i<3?id+(2+i):lesson+'-study'+i,label,'split',line,layerKey(key,i),line)),
   scene(short?lesson+'-palette':id+5,experiment(lesson).title,'color',plan.paint!.line,undefined,plan.paint!.line,{color:experiment(lesson)}),
   scene(id+(short?5:6),lesson%10?'换个画法':'我的创作','free',plan.free,undefined,'ZA9021',{finalWork:true}),
   scene(id+(short?6:7),lesson%10?'看一看，讲一讲':'我的小画展','finale',plan.end+(lesson===60?' ZA9023':''))
  ]})
}
export const chapterURLs:string[]=[]
