import {studies} from './studies.ts'
import {boards} from './boards.ts'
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
export const chapters=['海底派对','珊瑚湾','甜甜岛','海底到山谷','彩虹魔法森林','公主的秘密花园','动物运动会','星空奇遇记',...studios.map(s=>s[0])]
chapters[9]='飞鸟与赛场';chapters[13]='早餐与街角';chapters[16]='未来工坊'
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
export const voyage=[...islands,...quests,...studioArt].map(v=>{
 const {title}=studies[v.lesson-1]
 const board=boards[v.lesson]||v
 const layers=board.layers.map(group=>[...group]),paints=board.paints.map(group=>[...group])
 const add=(i:number,path:Path,color='none')=>{
   while(paints[i].length<layers[i].length)paints[i].push('none')
   layers[i].push(path);paints[i].push(color)
 }
 switch(v.lesson){
   case 19:add(0,oval(736,278,10),ink);break
   case 25:add(2,line(570,491,691,450));break
   case 27:layers[0]=[oval(500,164,61),oval(500,428,35,203)];break
   case 31:layers[1][1]=layers[1][1].map(([x,y])=>[x,y+(350-y)*.32]);break
   case 33:layers[0][0]=[[710,488],[614,360],[504,267],[330,205],[216,240],[149,345],[164,433],[234,476],[382,556],[558,575],[710,488]];layers[1][0][0]=[710,488];layers[1][0][6]=[710,488];add(2,oval(357,94,12,21),sky);add(2,oval(529,141,12,19),sky);break
   case 34:add(2,oval(372,116,20),gold);add(2,oval(614,116,20),gold);break
   case 35:add(2,oval(575,286,14,22),ink);break
   case 36:add(0,oval(125,103,51),gold);add(2,arch(523,453,23,-24));add(2,arch(477,453,23,-24));break
   case 37:layers[1]=[[[291,600],[329,649],[744,649],[751,303],[709,288]],layers[1][0]];paints[1]=['#c0804f',pink];break
   case 39:layers[1]=[[...arch(500,400,157,-139),[343,400]]];layers[2]=[arch(455,400,85,89),arch(601,400,61,73),oval(694,303,48)];break
   case 41:add(2,oval(590,466,49,24),pink);add(2,oval(587,427,14),gold);add(2,oval(424,504,9),gold);break
   case 42:for(const [x,y] of [[282,311],[498,308],[714,315]])add(2,oval(x,y,41,46),cream);break
   case 44:add(1,[[90,459],[144,323],[191,459],[90,459]],'#a1d4c8');add(1,line(144,460,144,501));add(2,[[494,437],[494,342],[563,342],[563,437]],sky);add(2,line(481,441,303,646));add(2,line(575,441,397,646));break
   case 46:layers[1]=[curve(t=>[96+790*t,83+68*Math.sin(Math.PI*t)]),line(329,137,329,182),line(716,125,716,281)];layers[2]=layers[2].map(path=>path.map(([x,y])=>[x+(y-538)*.42,y]));break
   case 47:layers[1]=[...Array.from({length:4},(_,j)=>curve(t=>{const k=(j+t*.85)/4;return [140+720*k,411+165*Math.sin(k*Math.PI)]}))];paints[1]=[];break
   case 49:add(2,[[651,459],[651,343],[712,343],[712,422]],gold);break
   case 48:layers[1]=layers[1].map((path,i)=>i<3?path:path.map(([x,y])=>[703+(x-703)*.65,388+(y-388)*.65]));break
 }
 if(layers.length!==studies[v.lesson-1].steps.length)throw Error('示范数量 '+v.lesson)
 return {...v,title,layers,paints}
})
export type Trip=typeof voyage[number]
