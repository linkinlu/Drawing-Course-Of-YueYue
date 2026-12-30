// Fast first pass over the entire camera frame. Work with the connected
// dark shapes of the artwork before spending resolution on the chosen crop.
export type Region={x:number;y:number;w:number;h:number}
export const whole:Region={x:0,y:0,w:1,h:1}

export function locate({width:w,height:h,data}:Pick<ImageData,'width'|'height'|'data'>):Region[]{
 const size=w*h,lum=new Uint8Array(size),hist=new Uint32Array(256)
 for(let i=0;i<size;i++){
  const j=i*4
  lum[i]=(3*data[j]+6*data[j+1]+data[j+2])/10
  hist[lum[i]]++
 }
 function quantile(f:number){
  let n=0
  for(let i=0;i<256;i++)if((n+=hist[i])>=size*f)return i
  return 255
 }
 const light=quantile(.86),mid=quantile(.54),dark=quantile(.03)
 if(light-dark<35)return []
 const cutoff=Math.min(mid-24,dark+(light-dark)*.49)
 const mask=new Uint8Array(size)
 // Bridge tiny breaks for detection only. Don't copy the dilation into
 // the tracing mask, which needs to preserve fine gaps between fingers.
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const i=y*w+x
  if(lum[i]>cutoff)continue
  for(let j=i-w;j<=i+w;j+=w)mask[j-1]=mask[j]=mask[j+1]=1
 }
 const regions:{box:Region;score:number;area:number}[]=[]
 const queue=new Int32Array(size)
 for(let i=0;i<size;i++){
  if(!mask[i])continue
  let count=1,l=w,r=0,t=h,b=0
  queue[0]=i;mask[i]=0
  for(let q=0;q<count;q++){
   const p=queue[q],x=p%w,y=Math.floor(p/w)
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
   for(let j=p-w;j<=p+w;j+=w)for(let k=j-1;k<=j+1;k++){
    if(mask[k]){mask[k]=0;queue[count++]=k}
   }
  }
  const dx=r-l+1,dy=b-t+1,area=dx*dy
  if(area<size*.009||area>size*.86||Math.min(dx,dy)<14||count<area*.04)continue
  const cx=(l+r+1)/(2*w),cy=(t+b+1)/(2*h)
  const offset=Math.hypot(cx-.5,cy-.5)
  if(offset>.56||Math.max(dx,dy)>Math.min(dx,dy)*3)continue
  const border=Number(l<3)+Number(r>w-4)+Number(t<3)+Number(b>h-4)
  const score=area*(1-Math.min(.88,offset*1.6))*(border>1?.12:border?.68:1)
  const pad=Math.max(dx,dy)*.07+2
  const x=Math.max(0,l-pad),y=Math.max(0,t-pad)
  const box={x:x/w,y:y/h,w:(Math.min(w,r+pad+1)-x)/w,h:(Math.min(h,b+pad+1)-y)/h}
  regions.push({box,area,score})
 }
 regions.sort((a,b)=>b.score-a.score)
 const main=regions[0]
 if(!main||main.score<size*.02)return []
 const selected:Region[]=[]
 for(const {box,area} of regions){
  if(area<main.area*.4||area>main.area*2.5)continue
  const cx=box.x+box.w/2,cy=box.y+box.h/2
  if(!selected.some(p=>cx>p.x&&cx<p.x+p.w&&cy>p.y&&cy<p.y+p.h))selected.push(box)
 }
 return selected.slice(0,16)
}
