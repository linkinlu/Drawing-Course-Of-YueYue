import type {Path} from './paths.ts'
import type {Lesson} from './catalog.ts'
import {adventures,voiceKey} from '../common/adventures.ts'

export type ColorMode='value'|'temperature'|'balance'|'gradient'|'wash'|'glow'|'mood'|'series'|'mix'|'pair'|'mirror'|'accent'|'rhythm'
export type ColorTask={mode:ColorMode;swatches:string[];title:string}
export type Quest={
 lesson:Lesson;key:string;title:string;objective:string;steps:string[]
 layers:Path[][];paints:string[][];color:ColorTask;motion:string
}

export const red='#e74f50',yellow='#ffd03c',blue='#3083dc',rose='#ff93ae',mint='#59c9a4',sky='#9fdffa',
 grape='#8063cb',lilac='#cdb7f7',cream='#fff1c4',orange='#ff942d',ink='#443158',white='#ffffff'
export const tau=2*Math.PI
export const curve=(fn:(t:number)=>number[],n=48):Path=>Array.from({length:n+1},(_,i)=>fn(i/n).map(Math.round))
export const oval=(x:number,y:number,w:number,h=w)=>curve(t=>[x+w*Math.sin(t*tau),y-h*Math.cos(t*tau)])
export const arch=(x:number,y:number,w:number,h:number)=>curve(t=>[x-w*Math.cos(t*Math.PI),y-h*Math.sin(t*Math.PI)])
export const line=(x:number,y:number,u:number,v:number):Path=>[[x,y],[(x+u)/2,(y+v)/2],[u,v]]
export const poly=(...xy:number[]):Path=>Array.from({length:xy.length/2},(_,i)=>[xy[i*2],xy[i*2+1]])
export const mirror=(p:Path,x=500)=>p.map(([u,v])=>[2*x-u,v])
export const both=(p:Path,x=500)=>[p,mirror(p,x)]
export const box=(x:number,y:number,w:number,h:number)=>poly(x,y,x+w,y,x+w,y+h,x,y+h,x,y)
export const star=(x:number,y:number,r:number)=>Array.from({length:11},(_,i)=>{
 const a=tau*i/10,d=i%2?r*.45:r
 return [Math.round(x+d*Math.sin(a)),Math.round(y-d*Math.cos(a))]
})
export const smile=(x:number,y:number,w:number,h:number)=>curve(t=>[x-w+2*w*t,y+h*Math.sin(t*Math.PI)])
export const task=(title:string,mode:ColorMode,...swatches:string[]):ColorTask=>({title,mode,swatches})
const cloud=(x:number,y:number)=>poly(-101,0,-115,-24,-109,-49,-86,-68,-60,-66,-45,-97,-16,-111,20,-110,52,-86,60,-61,88,-67,115,-48,121,-20,104,0,-101,0).map(([u,v])=>[x+u,y+v])
const wing=poly(471,332,412,226,318,138,241,117,183,143,169,200,198,281,259,339,358,383,467,388)
const petal=poly(500,202,414,199,344,158,326,93,404,100,465,144,500,202)
const wheel=(x:number)=>[oval(x,556,82),oval(x,556,33)]
const front=poly(625,432,738,442,820,393,835,418,751,481,595,474)
const back=poly(366,431,280,485,154,482,151,453,272,448,318,392)
function quest(lesson:Lesson,motion:string,objective:string,steps:string[],layers:Path[][],paints:string[][],color:ColorTask):Quest{
 return {lesson,motion,key:voiceKey(lesson),title:adventures[lesson-13][0],objective,steps,layers,paints,color}
}
export const quests:Quest[]=[
 quest(13,'rainbow','弧线的间距和红黄调橙',['彩虹桥','两道弧光','云朵','我的彩虹森林'],[
  [arch(500,515,345,352)],[arch(500,515,284,292),arch(500,515,221,231)],[cloud(214,580),cloud(786,580)]
 ],[[red],[orange,yellow],[white,white]],task('红和黄变橙色','mix',red,yellow,orange)),
 quest(14,'wings','左右对称和成对配色',['身体和触角','上翅膀','下翅膀','翅膀的秘密'],[
  [oval(500,389,35,180),...both(poly(488,224,455,159,416,118,385,120))],
  both(wing),both(poly(469,390,357,384,252,430,229,504,255,573,322,610,384,589,459,500,469,390))
 ],[[ink],[rose,rose],[lilac,lilac]],task('同色的两扇翅膀','mirror',grape,yellow,mint)),
 quest(15,'house','组合房子，给颜色加白',['蘑菇帽','胖房子','门和窗','门前住着谁'],[
  [[...arch(500,349,328,248),[172,349]]],
  [poly(351,349,314,512,327,592,399,633,601,633,673,592,686,512,649,349,351,349)],
  [[[441,633],...arch(500,542,59,73),[559,633]],oval(393,438,39),oval(607,438,39)]
 ],[[red],[cream],[orange,sky,sky]],task('天蓝色窗户','mix',blue,white,sky)),
 quest(16,'dress','重复排列两种颜色',['小上衣','大裙摆','蝴蝶结','花瓣舞裙'],[
  [poly(409,123,450,113,472,144,500,152,528,144,550,113,591,123,627,213,578,229,554,303,446,303,422,229,373,213,409,123)],
  [[[446,303],...smile(500,545,301,98),[554,303],[446,303]]],
  both(poly(500,302,412,257,383,288,391,330,418,347,500,302))
 ],[[rose],[lilac],[yellow,yellow]],task('一红一黄排好队','rhythm',red,yellow)),
 quest(17,'fairy','五官的位置和柔和的粉色',['精灵的脸','眼睛和微笑','尖耳朵和叶子','精灵的表情'],[
  [oval(500,395,219,200),...both(line(455,594,455,656))],
  [...both(oval(410,367,22,32)),smile(500,445,57,34)],
  [...both(poly(285,360,179,285,218,403,297,457)),...both(petal)]
 ],[[cream],[ink,ink],[cream,cream,mint,mint]],task('红色加白变粉红','mix',red,white,rose)),
 quest(18,'coach','套圆和冷暖对比',['南瓜车厢','弧线车门','车轮套圆','谁来拉车'],[
  [oval(500,338,321,213)],
  [curve(t=>[450-81*Math.sin(Math.PI*t),131+413*t]),curve(t=>[550+81*Math.sin(Math.PI*t),131+413*t]),[[446,544],...arch(500,339,54,80),[554,544]]],
  [...wheel(302),...wheel(698)]
 ],[[orange],['none','none',blue],[grape,yellow,grape,yellow]],task('冷暖搭配','pair',orange,blue)),
 quest(19,'run','前后伸展的跑步姿势',['身体和头','耳朵和尾巴','四条腿','速度和表情'],[
  [oval(482,380,197,102),oval(700,291,114,102)],
  [poly(596,251,603,136,673,192),poly(728,193,802,138,804,252),poly(289,351,201,341,119,284,96,202,145,262,218,281,318,314)],
  [front,back,poly(574,470,601,562,673,585),poly(392,472,444,533,414,594)]
 ],[[orange,cream],[rose,rose,orange],[orange,orange]],task('亮眼的围巾','accent',red,yellow,blue)),
 quest(20,'dance','倾斜和重心，深浅配色',['圆头水滴身','一双长耳朵','张开手脚','想象舞伴'],[
  [oval(459,285,113,96),poly(465,382,426,462,430,515,485,548,563,543,611,512,608,448,534,353)],
  [poly(389,210,341,138,343,74,380,62,414,91,440,190),poly(490,190,549,133,626,111,665,127,653,166,602,166,535,215)],
  [poly(450,412,348,421,221,349),poly(577,411,677,327,702,263),poly(483,546,469,650,411,655),poly(578,537,692,565,802,451)]
 ],[[cream,lilac],[rose,rose],[]],task('深紫和浅紫','pair',grape,lilac)),
 quest(21,'team','遮挡关系和画面层次',['前排小猫','后排的脸','两种耳朵','运动会合影'],[
  [oval(500,493,174,145),...both(poly(341,439,325,296,432,362))],
  [curve(t=>[309+146*Math.cos(1.33+t*4.81),320+139*Math.sin(1.33+t*4.81)]),mirror(curve(t=>[309+146*Math.cos(1.33+t*4.81),320+139*Math.sin(1.33+t*4.81)]))],
  [oval(249,133,35,81),oval(340,117,32,78),oval(595,190,55),oval(798,201,55)]
 ],[[orange,orange,orange],[cream,mint],[rose,rose,cream,cream]],task('前后排队服','pair',red,blue)),
 quest(22,'launch','飞船造型和明暗对比',['尖尖船舱','三角翼','窗和火焰','发明舱'],[
  [poly(500,72,429,161,388,271,380,512,620,512,612,271,571,161,500,72)],
  both(poly(383,345,260,460,246,580,381,511,383,345)),
  [oval(500,309,66),poly(424,515,451,609,476,573,500,683,548,586,560,623,576,515,424,515)]
 ],[[cream],[red,red],[blue,yellow]],task('太空里的光','pair',yellow,'#273572')),
 quest(23,'alien','自由轮廓和黄蓝调绿',['果冻身体','大小眼睛','挥手问好','外星人的脚'],[
  [curve(t=>[500+(214+27*Math.sin(5*t*tau))*Math.sin(t*tau),358-(214+33*Math.sin(5*t*tau))*Math.cos(t*tau)])],
  [oval(399,329,41),oval(500,265,53),oval(609,345,32)],
  both(poly(291,409,226,424,177,389,147,309,151,231,123,211,100,248,103,345,155,444,223,475,304,453))
 ],[[mint],[cream,cream,cream],[mint,mint]],task('调出新朋友的绿色','mix',yellow,blue,mint)),
 quest(24,'planet','远近大小和主色点缀',['大星球','绕行光环','远处的小星球','我的梦想星球'],[
  [oval(467,371,214)],
  [curve(t=>[467+356*Math.cos(-.95+5.04*t),371+86*Math.sin(-.95+5.04*t)-106*Math.cos(-.95+5.04*t)])],
  [oval(812,130,69),oval(201,607,43)]
 ],[[lilac],[],[yellow,mint]],task('主色与点缀','pair',grape,yellow,sky))
]
