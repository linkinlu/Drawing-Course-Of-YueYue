// Centre lines on a 300-unit practice grid. Each row is one pen-down gesture.
// Stroke order reference: https://www.moe.gov.cn/jyb_sjzl/ziliao/A19/202103/W020210318300204215237.pdf
export type Point={x:number;y:number}
type Stroke=[string,...number[]]
const strokes:Record<string,Stroke[]>={
 山:[['竖',150,45,150,244],['竖折',52,106,52,244,248,244],['竖',248,104,248,260]],
 云:[['横',74,63,225,60],['横',35,131,268,126],['撇折',136,131,111,172,62,235,233,215],['点',192,178,225,211,251,249]],
 水:[['竖钩',151,36,151,246,146,263,114,245],['横撇',37,111,109,104,95,145,70,187,32,224],['撇',246,77,219,109,180,141],['捺',153,89,172,139,211,192,247,223,273,232]],
 雨:[['横',35,45,266,41],['竖',53,99,53,258],['横折钩',53,99,246,92,246,248,239,262,212,251],['竖',150,47,150,252],['点',85,131,112,151],['点',83,189,115,213],['点',181,127,211,150],['点',181,188,212,212]],
 木:[['横',44,105,256,99],['竖',150,36,150,266],['撇',145,106,117,157,82,203,32,236],['捺',158,104,193,156,240,206,272,226]],
 日:[['竖',78,49,78,257],['横折',78,49,225,44,225,256],['横',81,145,215,140],['横',80,243,221,240]],
 月:[['撇',93,46,93,142,88,189,73,229,42,263],['横折钩',93,46,230,43,230,246,223,262,190,248],['横',95,111,220,108],['横',93,180,219,176]],
 门:[['点',68,38,98,72],['竖',55,92,55,264],['横折钩',124,59,244,54,244,242,237,260,205,245]],
 左:[['横',46,91,257,85],['撇',143,32,130,88,110,142,76,193,28,228],['横',116,152,236,148],['竖',174,152,174,242],['横',75,247,271,241]],
 鸟:[['撇',154,29,143,48,123,68],['横折钩',83,73,222,66,214,136,207,145,183,135],['点',128,96,158,119],['竖折折钩',83,73,77,171,250,165,243,227,233,254,219,264,194,253],['横',37,225,201,218]],
 手:[['撇',225,35,178,49,115,59,65,64],['横',66,117,236,112],['横',31,177,269,171],['弯钩',142,58,154,118,158,181,154,241,143,262,113,243]],
 耳:[['横',44,53,254,46],['竖',87,54,87,223],['竖',210,50,210,268],['横',88,108,200,105],['横',87,166,199,162],['横',30,229,272,212]]
}
export function character(word:string){
 const rows=strokes[word]
 const targets=rows.map(([, ...v])=>Array.from({length:v.length/2},(_,i)=>({x:v[2*i],y:v[2*i+1]})))
 return {targets,labels:rows.map(r=>r[0]),model:targets.map(row=>row.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' '))}
}
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y)
function interpolate(line:Point[],count:number){
 const ends=[0]
 for(let i=1;i<line.length;i++)ends.push(ends[i-1]+dist(line[i-1],line[i]))
 const total=ends.at(-1)!
 let segment=1
 return {total,points:Array.from({length:count},(_,i)=>{
  const offset=i*total/(count-1)
  while(segment<ends.length-1&&ends[segment]<offset)segment++
  const a=line[segment-1],b=line[segment],t=(offset-ends[segment-1])/(ends[segment]-ends[segment-1]||1)
  return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t}
 })}
}
// Ordered resampling preserves turns and direction even when finger sampling is uneven.
export function follows(points:Point[],target:Point[]){
 if(!target||points.length<2)return false
 const a=interpolate(points,21),b=interpolate(target,21)
 const limits=Math.min(52,24+b.total*.17)
 const errors=a.points.map((p,i)=>dist(p,b.points[i]))
 const start=points[0],end=points.at(-1)!,first=target[0],last=target.at(-1)!
 return (end.x-start.x)*(last.x-first.x)+(end.y-start.y)*(last.y-first.y)>0
  && a.total>b.total*.52 && a.total<b.total*1.95
  && Math.max(...errors)<limits*1.3 && errors.reduce((a,b)=>a+b,0)/errors.length<limits*.74
}
