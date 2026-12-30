import type {Path} from '../../../content/lessons/paths.ts'
import {lengthOf} from '../course/pencil.ts'

// The caller supplies just the selected rectangle. The array border stays
// empty so a photo edge or the margin of the paper never becomes a stroke.
export type TraceInput={data:Uint8ClampedArray;width:number;height:number;style:'auto'|'ink'|'edge';detail:number}
const dist=(a:number[],b:number[])=>Math.hypot(a[0]-b[0],a[1]-b[1])

function threshold({data,width:w,height:h,style,detail}:TraceInput){
 const size=w*h,lum=new Uint8Array(size),hist=new Uint32Array(256)
 for(let i=0;i<size;i++){
  const j=i*4
  lum[i]=(data[j]*3+data[j+1]*6+data[j+2])/10
  hist[lum[i]]++
 }
 function quantile(f:number){
  let count=0
  for(let i=0;i<256;i++)if((count+=hist[i])>=size*f)return i
  return 255
 }
 const light=quantile(.91),dark=quantile(.015)
 // A coloured print has a much darker midtone than line art. Keep the
 // dark costume together while preserving the light face and ribbons.
 const solid=quantile(.21)<dark+.46*(light-dark)
 const factor=style==='auto'&&solid?[.55,.615,.65]:[.3,.46,.59]
 const cutoff=Math.min(light-18,dark+Math.max(36,light-dark)*factor[detail])
 const mask=new Uint8Array(size)
 let ink=0
 for(let y=1;y<h-1;y++)for(let i=y*w+1;i<(y+1)*w-1;i++){
  if(lum[i]<cutoff){mask[i]=1;ink++}
 }
 if(style==='ink'||(style==='auto'&&ink>size*.003&&ink<size*.5&&light-quantile(.003)>58)){
  // A colour photo may have a dark foreground and a tinted background.
  // Fill pinholes in the mask without joining neighbouring pen strokes.
  const copy=mask.slice()
  for(let i=w+1;i<size-w-1;i++){
   if(i%w===0||i%w===w-1)continue
   const sum=copy[i-w-1]+copy[i-w]+copy[i-w+1]+copy[i-1]+copy[i+1]+copy[i+w-1]+copy[i+w]+copy[i+w+1]
   if(sum>=6)mask[i]=1
   if(sum===0)mask[i]=0
  }
  // Ignore peripheral shadow patches without dark ink or a connection
  // to the centre. A bright face may contain much fainter details.
  if(solid&&style==='auto'&&detail<2){
   components(mask,w,pixels=>{
    if(pixels.some(p=>{
     const x=p%w,y=Math.floor(p/w)
     return lum[p]<dark+.32*(light-dark)||(x>w*.2&&x<w*.8&&y>h*.2&&y<h*.8)
    }))return
    for(const p of pixels)mask[p]=0
   })
  }
  hollow(mask,w,h,solid)
  return mask
 }

 // For flat colours, find local peaks across the strongest RGB gradient.
 // A single channel is enough to detect boundaries with equal luminance.
 mask.fill(0)
 const strength=new Float32Array(size),direction=new Int32Array(size)
 for(let y=2;y<h-2;y++)for(let i=y*w+2;i<(y+1)*w-2;i++){
  for(let c=0;c<3;c++){
   const j=4*i+c,row=4*w
   const x=(data[j+4-row]+2*data[j+4]+data[j+4+row]-data[j-4-row]-2*data[j-4]-data[j-4+row])/4
   const y=(data[j+row-4]+2*data[j+row]+data[j+row+4]-data[j-row-4]-2*data[j-row]-data[j-row+4])/4
   const mag=x*x+y*y
   if(mag>strength[i]){
    strength[i]=mag
    direction[i]=Math.abs(y)<.414*Math.abs(x)?1:Math.abs(x)<.414*Math.abs(y)?w:x*y>0?w+1:w-1
   }
  }
 }
 const min=[45,25,13][detail]**2
 for(let i=0;i<size;i++){
  const d=direction[i],s=strength[i]
  if(s>=min&&s>strength[i-d]&&s>=strength[i+d])mask[i]=1
 }
 // Close one-pixel gaps between non-maxima in sloping edges.
 const edges=mask.slice()
 for(let i=2*w+2;i<size-2*w-2;i++){
  if(!edges[i]&&strength[i]>=min*.3&&
    (edges[i-1]&&edges[i+1]||edges[i-w]&&edges[i+w]||
     edges[i-w-1]&&edges[i+w+1]||edges[i-w+1]&&edges[i+w-1]))mask[i]=1
 }
 return mask
}

// Solid black ears and hats should become outlines, not short spines.
// Find regions wider than a normal pen line, then expand their cores
// back out, leaving a narrow rim attached to neighbouring thin lines.
function hollow(mask:Uint8Array,w:number,h:number,solid:boolean){
 const distance=new Uint16Array(mask.length)
 function sweep(){
  for(const step of [1,-1]){
   const row=step*w
   for(let i=step===1?w+1:mask.length-w-2;i>=w+1&&i<mask.length-w-1;i+=step){
    if(!distance[i])continue
    distance[i]=Math.min(distance[i],distance[i-step]+3,distance[i-row]+3,distance[i-row-1]+4,distance[i-row+1]+4)
   }
  }
 }
 const radius=Math.max(21,Math.round(Math.min(w,h)*(solid?.069:.126)))
 for(let i=0;i<mask.length;i++)if(mask[i])distance[i]=1000
 sweep()
 for(let i=0;i<mask.length;i++)distance[i]=distance[i]>=radius?0:1000
 sweep()
 for(let i=0;i<mask.length;i++)if(distance[i]<=radius*.52)mask[i]=0
}

function components(mask:Uint8Array,w:number,visit:(pixels:Int32Array)=>void){
 const seen=new Uint8Array(mask.length)
 const queue=new Int32Array(mask.length)
 for(let i=0;i<mask.length;i++){
  if(!mask[i]||seen[i])continue
  let count=1
  queue[0]=i;seen[i]=1
  for(let q=0;q<count;q++){
   const p=queue[q]
   for(let j=p-w;j<=p+w;j+=w)for(let k=j-1;k<=j+1;k++){
    if(mask[k]&&!seen[k]){seen[k]=1;queue[count++]=k}
   }
  }
  visit(queue.subarray(0,count))
 }
}

// Replace small solid marks (eyes, buttons) by a loop before thinning:
// otherwise the centreline of a disc shrinks to a single unplayable dot.
function dots(mask:Uint8Array,w:number,min:number){
 const marks:Path[]=[]
 components(mask,w,pixels=>{
  let l=w,r=0,t=mask.length,b=0
  for(const p of pixels){
   const x=p%w,y=Math.floor(p/w)
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
  }
  const dx=r-l+1,dy=b-t+1,count=pixels.length
  if(Math.min(dx,dy)>=min&&Math.max(dx,dy)<=53&&count>=dx*dy*.67&&Math.min(dx,dy)>.4*Math.max(dx,dy)){
   marks.push(Array.from({length:21},(_,j)=>[(l+r+dx*Math.sin(j*Math.PI/10))/2,(t+b-dy*Math.cos(j*Math.PI/10))/2]))
  }else if(count>=min)return
  for(const p of pixels)mask[p]=0
 })
 return marks
}

// Zhang–Suen thinning, alternating two passes to preserve connected curves.
function thin(mask:Uint8Array,dirs:number[]){
 const remove=new Int32Array(mask.length)
 for(let round=0;round<48;round++){
  let changed=false
  for(let pass=0;pass<2;pass++){
   let count=0
   for(let i=0;i<mask.length;i++){
    if(!mask[i])continue
    const n=mask[i+dirs[0]],e=mask[i+1],s=mask[i+dirs[4]],w=mask[i-1]
    if(pass?(n*w*(e+s)):(e*s*(n+w)))continue
    let previous=mask[i+dirs[7]],edges=0,neighbors=0
    for(const d of dirs){
     const bit=mask[i+d]
     if(bit&&!previous)edges++
     neighbors+=bit;previous=bit
    }
    if(edges===1&&neighbors>=2&&neighbors<=6)remove[count++]=i
   }
   if(count)changed=true
   while(count)mask[remove[--count]]=0
  }
  if(!changed)break
 }
}

function chains(mask:Uint8Array,w:number){
 const dirs=[-w,1-w,1,w+1,w,w-1,-1,-w-1]
 thin(mask,dirs)
 const links=new Uint8Array(mask.length)
 for(let i=0;i<mask.length;i++)if(mask[i]){
  for(let d=0;d<8;d++){
   if(!mask[i+dirs[d]])continue
   // Avoid a diagonal shortcut across a right-angle corner.
   if(d%2&&(mask[i+dirs[d-1]]||mask[i+dirs[(d+1)%8]]))continue
   links[i]|=1<<d
  }
 }
 const paths:Path[]=[]
 // Start with open ends, then closed loops. At a fork continue straight
 // when possible. Consume both directions of each edge exactly once.
 for(const ends of [true,false])for(let i=0;i<links.length;i++){
  while(links[i]&&(!ends||!(links[i]&(links[i]-1)))){
   const path:Path=[[i%w,Math.floor(i/w)]]
   let at=i,dir=2
   do{
    for(const turn of [0,1,-1,2,-2,3,-3,4]){
     const d=(dir+turn+8)%8
     if(links[at]&(1<<d)){dir=d;break}
    }
    links[at]&=~(1<<dir)
    at+=dirs[dir]
    links[at]&=~(1<<((dir+4)%8))
    path.push([at%w,Math.floor(at/w)])
   }while(links[at]&&at!==i)
   if(path.length>=4)paths.push(path)
  }
 }
 return paths
}

// Iterative Douglas–Peucker keeps corners without replaying pixel stairs.
function simplify(path:Path,tolerance:number){
 const last=path.length-1,keep=new Uint8Array(path.length),stack=[0,last]
 keep[0]=keep[last]=1
 while(stack.length){
  const end=stack.pop()!,start=stack.pop()!
  const [x,y]=path[start],dx=path[end][0]-x,dy=path[end][1]-y
  let best=tolerance*tolerance,split=0
  for(let i=start+1;i<end;i++){
   const a=path[i][0]-x,b=path[i][1]-y
   const t=Math.max(0,Math.min(1,(a*dx+b*dy)/(dx*dx+dy*dy||1)))
   const d=(a-t*dx)**2+(b-t*dy)**2
   if(d>best){best=d;split=i}
  }
  if(split){keep[split]=1;stack.push(start,split,split,end)}
 }
 return path.filter((_,i)=>keep[i])
}

// Round the pixel-scale bends of a cheek or an ear. Preserve sharp tips
// and both endpoints where the next stroke may need to meet this one.
function smooth(path:Path){
 const result=[path[0]]
 for(let i=1;i<path.length-1;i++){
  const prev=path[i-1],p=path[i],next=path[i+1]
  const a=dist(prev,p),b=dist(p,next)
  const dot=(p[0]-prev[0])*(next[0]-p[0])+(p[1]-prev[1])*(next[1]-p[1])
  if(!a||!b||dot<.15*a*b){result.push(p);continue}
  const t=Math.min(8,a*.35,b*.35)
  const left=p.map((v,k)=>v+(prev[k]-v)*t/a)
  const right=p.map((v,k)=>v+(next[k]-v)*t/b)
  result.push(left,p.map((v,k)=>(2*v+left[k]+right[k])/4),right)
 }
 result.push(path.at(-1)!)
 return result
}

export function vectorize(input:TraceInput){
 const {width:w,height:h,detail}=input
 const mask=threshold(input)
 const paths=dots(mask,w,[7,5,4][detail]).concat(chains(mask,w))
 const candidates=paths.map(path=>({path,length:lengthOf(path)}))
  .filter(p=>p.length>=[38,19,11][detail])
  .filter(({path,length})=>detail===2||length<40||
    ![w,h].some((size,axis)=>path.every(p=>p[axis]<size*.035)||path.every(p=>p[axis]>size*.965)))
  .sort((a,b)=>b.length-a.length)
 const limit=[24,72,96][detail],strokes:Path[]=[]
 let clipped=false
 for(const {path,length} of candidates){
  if(strokes.length>=limit){clipped=true;break}
  // Reject tangles, and divide a long contour at shared endpoints so the
  // child can lift a finger and the next demo starts in the same place.
  if(length>4000){clipped=true;continue}
  const pieces=Math.ceil(length/680)
  if(strokes.length+pieces>limit){clipped=true;continue}
  const cut=(j:number)=>Math.round(j*(path.length-1)/pieces)
  for(let j=0;j<pieces;j++){
   const part=simplify(path.slice(cut(j),cut(j+1)+1),[2.5,1.85,1.1][detail])
   if(part.length<3&&dist(part[0],part[1])<4)continue
   const line=part.length<170?smooth(part):part
   strokes.push(line.map(([x,y])=>[Math.round(500+(x+.5-w/2)*1.25),Math.round(375+(y+.5-h/2)*1.25)]))
  }
 }
 return {strokes,clipped}
}
