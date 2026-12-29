import type {Point,Stroke} from './paper.ts'

// The texture is anchored to the paper. Saved drawings, thumbnails and PNGs
// use the same deterministic grain, regardless of the device pixel ratio.
const textures=new Map<string,HTMLCanvasElement>()
function grain(ctx:CanvasRenderingContext2D,op:Stroke){
 const key=(op.brush||'ink')+op.color
 let tile=textures.get(key)
 if(!tile){
   tile=document.createElement('canvas');tile.width=tile.height=96
   const g=tile.getContext('2d')!
   g.fillStyle=op.color;g.fillRect(0,0,96,96)
   const pixels=g.getImageData(0,0,96,96)
   let seed=2019
   for(let i=3;i<pixels.data.length;i+=4){
     seed=Math.imul(1664525,seed)+1013904223|0
     const u=(seed>>>0)/4294967296
     pixels.data[i]=op.brush==='crayon'?(u<.17?45:135+120*u):100+u*135
   }
   g.putImageData(pixels,0,0)
   if(textures.size>=24)textures.delete(textures.keys().next().value!)
   textures.set(key,tile)
 }
 return ctx.createPattern(tile,'repeat')||op.color
}
export function drawMark(ctx:CanvasRenderingContext2D,op:Stroke){
 ctx.save()
 ctx.fillStyle=ctx.strokeStyle=op.color
 if(op.kind==='fill'){
   const runs=op.runs||[]
   // One path avoids hairlines between rows when the preview is scaled.
   ctx.beginPath()
   for(let i=0;i<runs.length;i+=3)ctx.rect(runs[i],runs[i+1],runs[i+2],1)
   ctx.fill();ctx.restore();return
 }
 const type=op.kind==='erase'?'ink':op.brush||'ink'
 if(op.kind==='erase')ctx.globalCompositeOperation='destination-out'
 if(type==='pencil'||type==='crayon')ctx.fillStyle=ctx.strokeStyle=grain(ctx,op)
 ctx.lineCap=type==='marker'?'square':'round'
 ctx.lineJoin='round'
 function pass(width:number,opacity:number){
   ctx.globalAlpha=opacity
   ctx.lineWidth=width
   for(const pts of op.segments){
     const p=pts[0]
     ctx.beginPath()
     if(pts.length===1){
       ctx.arc(p.x,p.y,width/2,0,2*Math.PI);ctx.fill();continue
     }
     ctx.moveTo(p.x,p.y)
     for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i].x,pts[i].y)
     ctx.stroke()
   }
 }
 switch(type){
   case 'pencil':pass(op.width*.66,.48);pass(op.width*.38,.94);break
   case 'crayon':pass(op.width*1.56,1);break
   case 'water':pass(op.width*2.64,.08);pass(op.width*2.34,.12);pass(op.width*2,.23);break
   case 'marker':pass(op.width*1.85,.84);break
   default:pass(op.width,1)
 }
 ctx.restore()
}

export function drawInk(canvas:HTMLCanvasElement,ops:Stroke[],cursor:number){
 const ctx=canvas.getContext('2d')!
 ctx.save()
 ctx.scale(canvas.width/1000,canvas.height/750)
 for(let i=0;i<cursor;i++)drawMark(ctx,ops[i])
 ctx.restore()
}

// Compose only the base illustration and the child's ink. Never include guides,
// the current zoom, the teacher's pencil or classroom controls.
export async function composite(svg:SVGSVGElement|undefined,ink:HTMLCanvasElement,width=2000){
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=width*.75
 const ctx=canvas.getContext('2d')!
 ctx.fillStyle='#fffdf6';ctx.fillRect(0,0,width,canvas.height)
 if(svg){
   const clone=svg.cloneNode(true) as SVGSVGElement
   clone.setAttribute('width',String(width));clone.setAttribute('height',String(canvas.height))
   const image=new Image()
   const data=new XMLSerializer().serializeToString(clone)
   image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(data)
   await image.decode()
   ctx.drawImage(image,0,0,width,canvas.height)
 }
 ctx.drawImage(ink,0,0,width,canvas.height)
 return canvas
}

// Store the filled area as horizontal spans in paper coordinates. Replaying it
// never depends on which version of the drawing is underneath it.
export function enclosed(canvas:HTMLCanvasElement,p:Point,color:string):number[]|'UV7'|'UV20'|'UV22'{
 const w=1000,h=750
 const data=canvas.getContext('2d')!.getImageData(0,0,w,h).data
 const seed=Math.min(h-1,Math.floor(p.y))*w+Math.min(w-1,Math.floor(p.x))
 const i=4*seed,r=data[i],g=data[i+1],b=data[i+2]
 if(parseInt(color.slice(1),16)===(r<<16|g<<8|b))return 'UV20'
 const visited=new Uint8Array(w*h),queue=new Int32Array(w*h)
 let last=1
 visited[seed]=1;queue[0]=seed
 function add(n:number){
   if(visited[n])return
   const j=4*n
   if(Math.max(Math.abs(data[j]-r),Math.abs(data[j+1]-g),Math.abs(data[j+2]-b))>28)return
   visited[n]=1;queue[last++]=n
 }
 for(let k=0;k<last;k++){
   const n=queue[k],x=n%w
   if(!x||x===999||n<w||n>=w*(h-1))return 'UV7'
   add(n-1);add(n+1);add(n-w);add(n+w)
 }
 const runs:number[]=[]
 for(let n=0;n<visited.length;n++){
   if(!visited[n])continue
   const start=n
   while(visited[n+1])n++
   runs.push(start%w,Math.floor(start/w),n-start+1)
   if(runs.length>90000)return 'UV22'
 }
 return runs
}
