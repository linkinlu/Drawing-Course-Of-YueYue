import {studios} from '../common/workshops.ts'
import {studioArt} from './studioArt.ts'
import {quests} from './quests.ts'
import type {Path} from './paths.ts'
import type {Lesson} from './catalog.ts'

function curve(fn:(t:number)=>number[]):Path{
 return Array.from({length:61},(_,i)=>fn(i/60).map(Math.round))
}
const pi=Math.PI
const oval=(x:number,y:number,w:number,h=w)=>curve(t=>[x+w*Math.sin(2*pi*t),y-h*Math.cos(2*pi*t)])
const arch=(x:number,y:number,w:number,h:number)=>curve(t=>[x-w*Math.cos(pi*t),y-h*Math.sin(pi*t)])
const line=(a:number,b:number,c:number,d:number)=>[[a,b],[(a+c)/2,(b+d)/2],[c,d]]
const peak=(x:number,y:number,w:number,h:number)=>[[x-w,y],[x,y-h],[x+w,y]]
const star=(x:number,y:number,r:number)=>Array.from({length:11},(_,i)=>{
 const a=pi*i/5,b=i%2?r*.46:r
 return [Math.round(x+b*Math.sin(a)),Math.round(y-b*Math.cos(a))]
})
function trip(lesson:Lesson,key:string,title:string,objective:string,steps:string[],layers:Path[][],paints:string[][]){
 return {lesson,key,title,objective,steps,layers,paints}
}
const pink='#ff97ac',gold='#ffd061',mint='#7dddd1',lilac='#baaff5',ink='#463551',cream='#fff7cc',sky='#71c4ed'
export const chapters=['海底派对','珊瑚湾','甜甜岛','恐龙谷','彩虹魔法森林','公主的秘密花园','动物运动会','星空奇遇记',...studios.map(s=>s[0])]
export const stamps=['🎂','🐠','🏰','🦕','🌈','🌷','🏅','🚀',...studios.map(s=>s[1])]
// Keep illustration keys distinct from the original H1/H2/S1 exercises.
export const layerKey=(key:string,i:number)=>'voyage-'+key+'-'+(i+2)
export const islands=[
 trip(4,'D','泡泡向导鱼','把椭圆和三角形变成小鱼',['胖胖的身体','三角尾巴','眼睛和花纹','彩色泡泡'],[
  [oval(435,377,246,168)],
  [[[681,377],[836,248],[836,506],[681,377]]],
  [oval(311,346,25),...[450,530].map(x=>curve(t=>[x+54*Math.sin(pi*t),220+315*t]))]
 ],[[gold],[pink],[ink]]),
 trip(5,'E','跳舞的小水母','把大弧线和小波浪连起来',['彩虹伞','波浪边','长触手','水母的裙子'],[
  [arch(500,340,246,225)],
  [curve(t=>[254+492*t,340+32*Math.abs(Math.sin(4*pi*t))])],
  [336,500,664].map(x=>curve(t=>[x+28*Math.sin(3*pi*t),366+248*t]))
 ],[[lilac],[pink],[]]),
 trip(6,'F','贝壳里的信','从一个点向不同方向画线',['大扇面','放射花纹','圆珍珠','珍珠的光'],[
  [[[500,483],...arch(500,288,270,185),[500,483]]],
  [line(500,483,329,187),line(500,483,500,145),line(500,483,671,187)],
  [oval(500,565,63)]
 ],[[pink],[],[cream]]),
 trip(7,'SC','彩虹冰淇淋','让两组斜线交叉变成花纹',['蛋筒','冰淇淋球','交叉斜线','我的配料'],[
  [[[330,341],[500,650],[670,341],[330,341]]],
  [[...arch(500,341,188,212),[312,341]]],
  [line(358,392,528,341),line(412,490,622,427),line(472,341,642,392),line(378,427,588,490)]
 ],[[gold],[pink],[]]),
 trip(8,'H','公主的皇冠','用高低不同的折线排出节奏',['宽带子','三个尖角','圆宝石','魔法花纹'],[
  [[[274,472],[726,472],[726,572],[274,572],[274,472]]],
  [[[274,472],[175,222],[375,343],[500,144],[625,343],[825,222],[726,472]]],
  [oval(175,222,37),oval(500,144,41),oval(825,222,37)]
 ],[[gold],[gold],[mint,pink,mint]]),
 trip(9,'I','舞会城堡','左右对照画高塔，搭出城堡',['方城墙','尖顶高塔','门和窗','公主的房间'],[
  [[[350,295],[650,295],[650,607],[350,607],[350,295]]],
  [260,740].map(x=>[[x-90,607],[x-90,256],[x,111],[x+90,256],[x+90,607],[x-90,607]]),
  [[[427,607],...arch(500,501,73,80),[573,607]],oval(260,337,42,55),oval(740,337,42,55)]
 ],[[lilac],[pink,pink],[sky,gold,gold]]),
 trip(10,'J','神秘的恐龙蛋','比较宽窄，用折线画裂缝',['花花蛋','裂缝','大小圆斑','舒服的窝'],[
  [curve(t=>[500+(177+61*t*(1-t)*4)*Math.sin(2*pi*t),375-265*Math.cos(2*pi*t)])],
  [[[277,375],[360,321],[437,402],[530,334],[621,398],[722,375]]],
  [oval(475,222,61),oval(391,491,34),oval(580,526,37)]
 ],[[mint],[],[gold,cream,pink]]),
 trip(11,'K','恐龙笑一笑','用弧线表现角色的表情',['宽圆脸','头冠','笑脸','送给朋友'],[
  [oval(500,425,291,188)],
  [peak(337,288,60,121),peak(500,241,67,139),peak(663,288,60,121)],
  [oval(362,377,29,36),oval(638,377,29,36),curve(t=>[391+218*t,467+56*Math.sin(pi*t)])]
 ],[[mint],[gold,pink,gold],[ink,ink]]),
 trip(12,'L','星夜恐龙谷','用近宽远窄的小路画出远近',['两座山','弯弯的小路','月亮和星星','旅行日记'],[
  [peak(296,447,229,249),peak(704,447,179,155)],
  [-1,1].map(side=>curve(t=>[525+72*Math.sin(2*pi*t)+side*(12+160*t*t),447+249*t])),
  [oval(617,162,89),star(808,198,52),star(420,102,41)]
 ],[[mint,lilac],[],[cream,gold,gold]])
]
export const voyage=[...islands,...quests,...studioArt]
export type Trip=typeof voyage[number]
