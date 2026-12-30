import {oval,mirror,both,poly,line} from '../lessons/quests.ts'
import type {Path} from '../lessons/paths.ts'
import type {PictureGuide,PictureStep} from './catalog.ts'
import {faceSpeech} from './faceSpeech.ts'

// Each call to pen is a single uninterrupted gesture. Sample the curves in
// paper coordinates, so the moving pencil, hint dots and matching use one path.
type Segment=[number,number]|[number,number,number,number,number,number]
function pen(x:number,y:number,...segments:Segment[]):Path{
 const path=[[x,y]]
 for(const s of segments){
   if(s.length===2){[x,y]=s;path.push([x,y]);continue}
   const [a,b,c,d,u,v]=s
   for(let i=1;i<=24;i++){
     const t=i/24,q=1-t
     path.push([q*q*q*x+3*q*q*t*a+3*q*t*t*c+t*t*t*u,q*q*q*y+3*q*q*t*b+3*q*t*t*d+t*t*t*v])
   }
   x=u;y=v
 }
 return path
}
const ink='#392c34',white='#fffaf3',pink='#f8a1ae',red='#ef6961',blush='#f79a9c',
 blue='#74b6d4',butter='#ffcf75',lemon='#ece382',wool='#ed8fa6'
function part(n:number,strokes:Path[],fill='none',stroke?:string):PictureStep{
 const cue='PIC'+n
 if(!faceSpeech[cue])throw Error('缺少头像口令 '+cue)
 return {cue,strokes,fills:strokes.map(()=>fill),stroke}
}
function portrait(id:string,title:string,level:1|2|3,tint:string,photoBox:[number,number,number,number],...parts:PictureStep[]):PictureGuide{
 return {id,title,category:'萌友头像',level,tint,photoBox,underpaint:foundation[id],steps:[...parts,{cue:'PIC05',strokes:[],fills:[]}]}
}
const eyes=(dx:number,y:number,shade=ink)=>part(shade===blue?126:113,both(oval(500-dx,y,21,36)),shade,shade)
const lashes=(dx:number,y:number)=>part(107,[
 ...both(oval(500-dx,y,20,32)),...both(line(492-dx,y-19,469-dx,y-34))
],ink)
const smile=(y:number)=>part(108,[pen(476,y,[489,y+21,510,y+21,524,y])])
const cheeks=(dx:number,y:number,r=49)=>part(109,both(oval(500-dx,y,r,r*.87)),blush,blush)
const whiskers=(x:number,y:number)=>part(122,[
 ...both(line(x,y,x-98,y-4)),...both(line(x+6,y+55,x-81,y+76))
])
function bow(x:number,y:number,scale:number,angle:number,shade:string){
 const a=angle*Math.PI/180
 const move=(p:Path)=>p.map(([u,v])=>[
   x+scale*(u*Math.cos(a)-v*Math.sin(a)),y+scale*(u*Math.sin(a)+v*Math.cos(a))
 ])
 const side=pen(-28,-21,[-63,-111,-138,-69,-121,12],[-113,69,-66,94,-25,22])
 return [part(118,[move(oval(0,0,34,31))],shade),part(119,[move(side),move(mirror(side,0))],shade)]
}
// Spread the ear and cheek outlines over separate strokes. In the coloured
// model the ear strokes meet the face without a second line across the head.
const catBowl=part(120,[pen(190,335,[146,409,152,523,216,574],[300,668,699,668,784,574],[848,523,854,409,810,335])],white)
const leftEar=pen(190,335,[130,148,245,83,369,193])
const dogChin=part(123,[pen(284,330,[187,452,243,541,363,552],[428,560,572,560,637,552],[757,541,813,452,716,330])],white)
const dogEars=part(124,both(pen(245,456,[121,522,39,440,80,366],[103,325,183,345,235,297])),white)
// A few contours are intentionally left open across multiple steps (e.g.
// between the ears). Finish those colour regions behind the visible lines.
const catTop={fill:white,shape:pen(190,335,[245,226,370,183,500,183],[630,183,755,226,810,335],[770,383],[230,383])}
const foundation:Record<string,PictureGuide['underpaint']>={
 'friends-kitty':catTop,
 'friends-whiskers':catTop,
 'friends-melody':{fill:pink,shape:pen(318,329,[376,250,530,229,684,331],[790,402,758,540,667,626],[333,626],[223,538,230,381,318,329])},
 'friends-pudding':{fill:butter,shape:pen(152,373,[258,306],[353,211],[610,210],[741,302],[846,374],[624,493],[334,493])},
 'friends-cinnamon':{fill:white,shape:pen(152,373,[250,283],[353,210],[627,210],[747,293],[846,374],[624,493],[334,493])},
 'friends-wool':{fill:wool,shape:pen(134,370,[234,234],[500,98],[766,234],[866,370],[801,484],[730,602],[270,602],[199,484])}
}
export const faces:PictureGuide[]=[
 // Row one
 portrait('friends-kuromi','库洛米',3,'#eee0fa',[10,808,664,612],
  part(101,[pen(500,197,[302,197,174,289,174,466],[174,613,293,653,500,653],[707,653,826,613,826,466],[826,289,698,197,500,197])],ink),
  part(102,both(pen(201,340,[144,316],[144,143],[342,217])),ink),
  part(103,both(oval(144,143,52)),ink),
  part(104,[pen(500,447,[426,406,364,385,306,447],[237,522,304,626,403,632],[470,639,530,639,597,632],[696,626,763,522,694,447],[636,385,574,406,500,447])],white),
  part(105,[pen(452,348,[408,259,592,259,548,348],[542,370],[515,370],[500,354],[485,370],[458,370],[452,348])],pink,pink),
  part(106,both(oval(474,321,10)),ink),
  lashes(108,495),smile(529),cheeks(152,557,39)
 ),
 portrait('friends-pochacco','帕恰狗',1,'#d5eff7',[825,790,654,634],
  part(110,[pen(500,238,[329,238,251,339,264,483],[161,605,301,658,500,658],[699,658,839,605,736,483],[749,339,671,238,500,238])],white),
  part(111,[
   pen(322,302,[237,259,167,119,271,82],[358,48,422,134,393,254]),
   pen(613,256,[719,160,891,198,866,287],[852,345,758,345,687,326])
  ],ink),
  part(112,[line(469,241,454,204),line(500,238,500,183),line(531,241,546,204)]),
  eyes(108,479),smile(515),cheeks(152,549)
 ),
 portrait('friends-melody','美乐蒂',3,'#ffdfed',[1516,775,631,658],
  part(114,[pen(500,424,[327,424,279,476,292,558],[305,644,382,666,500,666],[618,666,695,644,708,558],[721,476,673,424,500,424])],white),
  part(115,[pen(318,329,[194,391,229,578,333,626]),pen(667,626,[776,578,836,380,684,331])],pink),
  part(116,[pen(518,264,[550,158,594,51,697,81],[819,116,744,239,684,331])],pink),
  part(117,[pen(317,333,[269,91,521,84,525,260],[528,344,440,354,387,282],[386,316,359,333,317,333])],pink),
  ...bow(311,355,1.08,-13,'#ffc188'),eyes(102,520),smile(553),cheeks(144,594,42)
 ),
 // Row two
 portrait('friends-kitty','凯蒂猫',2,'#ffead7',[12,1590,644,574],
  catBowl,
  part(121,[leftEar,mirror(leftEar),pen(369,193,[430,177,490,177,556,190])],white),
  ...bow(657,256,1.34,27,red),lashes(117,454),smile(491),whiskers(219,462),cheeks(161,543,46)
 ),
 portrait('friends-cinnamon','大耳狗',2,'#deebff',[730,1590,769,579],
  dogChin,dogEars,
  part(125,[line(235,297,268,274),pen(449,213,[580,197,647,208,765,297])],white),
  ...bow(353,235,1.12,-10,blue),eyes(99,402,blue),smile(438),cheeks(139,467,42)
 ),
 portrait('friends-frog','大眼蛙',1,'#f4efc1',[1538,1595,612,568],
  part(127,both(oval(355,245,145,139)),white),
  part(128,both(oval(428,246,18,37)),ink),
  {...part(129,[pen(213,272,[118,387,172,617,397,626],[455,630,545,630,603,626],[828,617,882,387,787,272])],lemon),behind:true},
  smile(432),cheeks(153,485,57)
 ),
 // Row three
 portrait('friends-pudding','布丁狗',2,'#ffe7bb',[0,2370,716,647],
  {...dogChin,fills:[butter]},{...dogEars,fills:[butter,butter]},
  part(130,both(pen(235,297,[288,270,320,224,391,216])),butter),
  part(131,[pen(390,216,[390,151,451,147,477,138],[473,93,526,92,525,138],[562,144,610,162,610,210],[605,263,391,264,390,216])],'#a77351'),
  eyes(102,400),smile(436),cheeks(146,470,43)
 ),
 portrait('friends-wool','小绵羊',3,'#fbe1e9',[750,2365,730,626],
  part(132,[
   pen(273,409,[280,461,233,469,248,533],[272,638,407,645,500,645],[593,645,728,638,752,533],[767,469,720,461,727,409]),
   pen(273,409,[304,421,329,398,346,390],[383,410,401,403,428,388],[482,408,518,408,572,388],[598,403,622,410,654,390],[671,398,696,421,727,409])
  ],white),
  part(133,[
   pen(134,370,[116,286,151,205,218,209],[220,135,271,103,332,125],[363,66,438,55,500,96]),
   pen(500,96,[562,55,637,66,668,125],[729,103,780,135,782,209],[849,205,884,286,866,370])
  ],wool),
  part(134,[
   ...both(pen(134,370,[77,421,48,559,121,556],[195,553,208,478,208,423])),
   ...both(pen(199,484,[202,546,209,596,297,612]))
  ],wool),
  ...bow(501,240,1.26,0,red),eyes(117,496),smile(536),cheeks(171,561,44)
 ),
 portrait('friends-whiskers','小毛猫',1,'#d9f2ec',[1556,2370,604,607],
  catBowl,part(121,[leftEar,mirror(leftEar),pen(369,193,[427,177,573,177,631,193])],white),
  part(135,[line(433,184,412,133),line(478,182,471,116),line(525,182,527,118),line(570,184,578,134)]),
  eyes(116,433),smile(474),whiskers(226,446),cheeks(160,524)
 )
]
