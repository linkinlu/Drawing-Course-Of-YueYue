import {lines} from './lines.ts'
import {catalog} from '../lessons/catalog.ts'
import {paths,type Path} from '../lessons/paths.ts'

export function strokePrompt(one:number,stroke:Path){
 return '第'+(one+1)+'笔。'+movementFor(stroke)
}
function movementFor(pathsHere:Path){
 const a=pathsHere[0],b=pathsHere.at(-1)!
 if(pathsHere.length>2)return '跟着笔尖，慢慢画。'
 const x=b[0]-a[0],y=b[1]-a[1]
 if(Math.hypot(x,y)<9)return '轻轻点一下，抬起来。'
 return '点住，向'+(Math.abs(x)>8?x>0?'右':'左':'')+(Math.abs(y)>8?y>0?'下':'上':'')+'画，抬起来。'
}

export function turnPrompt(goal:string){return '轮到你啦。'+goal+'。画好了，点黄色的对勾。'}

// Keep IDs stable so a change to one prompt never reassigns another recording.
const prompts:Record<string,string>={
 UI00:'小画家，你好呀！我是朵朵老师。一起去参加小猫的海底派对吧！',
 GT1:'点点米粒的帽子，船票藏在哪儿？',
 GT2:'点蛋糕，听听糖糖的心愿。',
 GT3:'点点空椅子，谁会坐在这里？',
 GT4:'点伙伴听猜想，点贝壳门再敲一次。',
 GT5:'点小纸片再看两笔，也可以试一笔。',
 GT6:'点小纸片，看看两根线藏在哪儿。',
 GT7:'点小卡片，讲讲你的故事吧。',
 GT8:'猜一猜，再点看看',
 GT9:'故事完成啦！',
 GT10:'讲一讲，也可以想一想',
 GT11:'点盘子，再听一次',
 GT12:'想好了就点黄色按钮',
 GT13:'想好了点“我来画”',
 GT14:'画在纸上，画好再继续',
 GT15:'给另一边添胡须吧',
 GT16:'给船票画个小记号吧',
 GT17:'在右边试一种方向',
 GT18:'糖针要挨着还是分开？',
 GT19:'想好了就点“我来画”',
 GT20:'选个颜色，画你的海浪',
 GT21:'试一笔，也可以直接去画',
 GT22:'画出你想邀请的朋友',
 GT23:'给朋友添两根小短线吧',
 GT24:'想加什么，都由你决定',
 GT25:'看清了吗？也可以再看这一笔',
 GT26:'你觉得画好了吗？可以自己确认。',
 GT27:'轮到你啦，照着亮起来的地方试试。',
 GT28:'接着画，或点“先往下看”。',
 GT29:'看看示范，也可以自己确认',
 GT30:'你觉得画好了吗？可以自己确认，也可以再画。',
 GT31:'纸上有底图了吗？没有就点从白纸开始。',
 GT32:'喜欢这幅画吗？点收藏作品，或接着画。',
 GT33:'想添一笔吗？也可以直接看结尾。',
 GT34:'照片打不开，请换一张，或先不拍。',
}
for(const lesson of catalog)for(const scene of lesson.scenes){
 if(!scene.goal)continue
 const id=scene.id.replace('-','')
 prompts['GG'+id]=scene.goal
 prompts['GR'+id]=turnPrompt(scene.goal)
}
const actions=['跟着笔尖，慢慢画。','轻轻点一下，抬起来。','向右画','向左画','向上画','向下画','向右上画','向右下画','向左上画','向左下画']
for(const strokes of Object.values(paths)){
 if(strokes.length<2)continue
 strokes.forEach((stroke,i)=>{
   const index=actions.findIndex(a=>movementFor(stroke).includes(a))
   if(index<0)throw Error('缺少方向配音 '+movementFor(stroke))
   prompts['GS'+(i+1)+index]=strokePrompt(i,stroke)
 })
}
export const dialogue:typeof lines={...lines}
for(const [id,text] of Object.entries(prompts))dialogue[id]={speaker:'朵朵',text}
