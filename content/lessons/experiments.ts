import {studies} from './studies.ts'
import type {ColorTask,ColorMode} from './quests.ts'
const choices:Record<string,[ColorMode,string,string[]]>={
 观察:['pair','鱼尾和鱼身',['#f47a53','#438cca','#ffce48']],
 节奏:['rhythm','轮流排队',['#e74f50','#ffd03c','#22847a']],
 亮点:['accent','一小块亮色',['#ff654e','#ffd44c','#ff99a6']],
 对称:['mirror','镜子两边',['#824bbb','#f68f30','#319eb0']],
 冷暖:['temperature','冷与暖',['#3083dc','#396996','#ff942d','#ee5748']],
 明暗:['value','向光和背光',['#293974','#9fcaf1','#ffdf69']],
 主次:['balance','大色块和小点缀',['#7765b5','#59c9a4','#ffbc40']],
 混橙:['mix','红和黄调橙',['#e74f50','#ffd03c','#ff942d']],
 混蓝:['mix','蓝加白',['#3083dc','#ffffff','#9fdffa']],
 混粉:['mix','红加白',['#e74f50','#ffffff','#ff93ae']],
 混绿:['mix','蓝和黄调绿',['#ffd03c','#3083dc','#59c9a4']],
 渐变:['gradient','从浓到淡',['#25327a','#3f85c6','#a9d9f6']],
 透明:['wash','轻轻叠色',['#92dbe9','#ffe192','#cdccff']],
 虚实:['value','清楚和柔和',['#314475','#a4c7f5','#e5ddfe']],
 发光:['glow','灯心 · 光晕 · 夜空',['#fff5a8','#ff9839','#282962']],
 气氛:['mood','主色 · 明暗 · 亮点',['#26467e','#5c90b9','#b2dfef','#ffd664']],
 连续:['series','四格同一记号',['#237d85','#e76d50','#735bc0']]
}
const preferred:Record<number,string[]>={
 10:['#397bd4','#77d9e0','#ff922d','#ffd15d'],18:['#ff942d','#3083dc','#e74f50'],
 20:['#358666','#74d9a6','#e74f50','#ff9d38'],25:['#bcdf82','#397f4c','#124951'],
 26:['#145f63','#4ba176','#c6ed92'],33:['#175295','#7dbcea','#c3ecff'],
 35:['#87acd0','#f66742','#fcb847'],36:['#ffec65','#c05b26','#8e3321'],
 37:['#ffdb87','#915137','#eb8952'],38:['#def9fc','#7ec2e7','#305699'],
 44:['#105753','#509f75','#b9ddad'],45:['#ff932d','#3282c9','#afe9ed']
}
export function experiment(n:number):ColorTask {
 const [mode,title,colors]=choices[studies[n-1].paint!.label]
 return {mode,title,swatches:preferred[n]||colors}
}
