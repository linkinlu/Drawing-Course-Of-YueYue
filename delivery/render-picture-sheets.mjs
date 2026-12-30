// Print companions use the same pen paths and narration as the interactive cards.
import {mkdir,writeFile} from 'node:fs/promises'
import {faces} from '../content/pictures/faces.ts'
import {pictureSpeech} from '../content/pictures/narration.ts'

const folder=new URL('../看图学画/萌友头像/',import.meta.url)
await mkdir(folder,{recursive:true})
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const points=path=>path.map(p=>p.map(Math.round).join(',')).join(' ')
const font='Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif'
function sample(face,x,y,w,mode,index){
 const finished=mode==='paint',trace=mode==='trace'
 const parts=finished?face.steps.slice().sort((a,b)=>Number(!!b.behind)-Number(!!a.behind)):face.steps.slice(0,index+1)
 const base=face.underpaint
 let svg='<g transform="translate('+x+' '+y+') scale('+w/1000+')" stroke-linejoin="round" stroke-linecap="round" fill="none">'
 if(finished&&base)svg+='<polygon fill="'+base.fill+'" points="'+points(base.shape)+'"/>'
 parts.forEach((item,k)=>{
   const stroke=finished?item.stroke||'#392c34':trace?'#a8babd':k===index?'#e45439':'#344558'
   item.strokes.forEach((path,j)=>{
    svg+='<polyline points="'+points(path)+'" stroke="'+stroke+'" stroke-width="'+(trace?6:finished?18:k===index?17:11)+'" fill="'+(finished?item.fills[j]||'none':'none')+'" '+(trace?'stroke-dasharray="10 13"':'')+'/>'
   })
 })
 return svg+'</g>'
}
function caption(text,x,y){
 const chunks=[]
 let rest=text.replace(/[。！]$/,'')
 while(rest.length>15){
   const comma=rest.slice(0,15).lastIndexOf('，')
   const split=comma>3?comma+1:14
   chunks.push(rest.slice(0,split))
   rest=rest.slice(split)
 }
 chunks.push(rest)
 return chunks.map((line,i)=>'<text x="'+x+'" y="'+(y+17*i)+'" font-size="14.5" text-anchor="middle">'+escape(line)+'</text>').join('')
}
function sheet(face,n){
 const count=face.steps.length,rows=Math.ceil(count/3),height=rows===4?197:rows===3?234:275
 const start=110
 let svg='<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="297mm" viewBox="0 0 840 1188" font-family="'+font+'" fill="#233f4b">'
 svg+='<title>'+escape(face.title)+' · 看图学画</title><rect width="840" height="1188" fill="white"/>'
 svg+='<rect x="32" y="28" width="776" height="65" rx="18" fill="'+face.tint+'"/>'
 svg+='<text x="53" y="68" font-size="18" font-weight="bold">萌友头像　'+n+'</text><text x="412" y="71" text-anchor="middle" font-size="28" font-weight="bold">'+escape(face.title)+'</text>'
 svg+='<circle cx="612" cy="61" r="6" fill="#e45439"/><text x="628" y="66" font-size="15">跟着橙色的线画</text>'
 const slots=rows*3
 for(let i=0;i<slots;i++){
   const x=32+(i%3)*262,y=start+Math.floor(i/3)*height,w=Math.min((height-58)*4/3,228)
   if(i>=count){
     if(i===count){
       const span=262*(slots-count)-10
       svg+='<rect x="'+x+'" y="'+y+'" width="'+span+'" height="'+(height-10)+'" rx="15" fill="white" stroke="#b4caca" stroke-dasharray="5 6"/><text x="'+(x+14)+'" y="'+(y+26)+'" font-size="15" fill="#517071">给它画一个新表情吧</text>'
     }
     continue
   }
   const last=i===count-1
   svg+='<rect x="'+x+'" y="'+y+'" width="252" height="'+(height-10)+'" rx="15" fill="'+(last?face.tint:'#fff')+'" stroke="#d4e3e0"/>'
   svg+=sample(face,x+(252-w)/2,y+5,w,last?'paint':'line',i)
   svg+='<circle cx="'+(x+21)+'" cy="'+(y+21)+'" r="14" fill="#126e68"/><text x="'+(x+21)+'" y="'+(y+26)+'" text-anchor="middle" font-size="14" fill="white">'+(i+1)+'</text>'
   svg+=caption(last?'挑喜欢的颜色，涂一涂。':pictureSpeech[face.steps[i].cue],x+126,y+height-38)
 }
 const top=start+rows*height+9,h=1152-top,tw=Math.min(366,(h-35)*4/3)
 for(const [x,title] of [[32,'描一描'],[425,'我自己画']]){
   svg+='<rect x="'+x+'" y="'+top+'" width="383" height="'+h+'" rx="18" fill="white" stroke="#bdcfce"/>'
   svg+='<text x="'+(x+16)+'" y="'+(top+27)+'" font-size="16" font-weight="bold" fill="#116c66">'+title+'</text>'
 }
 svg+=sample(face,32+(383-tw)/2,top+(h-tw*.75+25)/2,tw,'trace',count-1)
 return svg+'</svg>'
}
let links=''
for(const [i,face] of faces.entries()){
 const n=String(i+1).padStart(2,'0'),file=n+'-'+face.title+'.svg'
 await writeFile(new URL(file,folder),sheet(face,n))
 links+='<a href="'+file+'"><svg style="background:'+face.tint+'" viewBox="0 0 1000 750">'+sample(face,0,0,1000,'paint')+'</svg><b>'+face.title+'</b>　'+face.steps.length+' 步</a>'
}
await writeFile(new URL('index.html',folder),`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>萌友头像 · 看图学画</title>
<style>
body{background:#fff9ef;color:#214653;max-width:900px;margin:3vh auto;padding:0 4vw 3vh;font:16px/1.6 ${font}}h1{margin:0;color:#0a746d;font-size:clamp(22px,4vw,32px)}p{margin:.4em 0 1.3em}main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2vw}
a{color:inherit;text-decoration:none;background:white;border-radius:18px;box-shadow:0 4px #dfcdae66;text-align:center;padding:8px 8px 14px;font-size:clamp(12px,1.8vw,17px)}a:hover,a:focus{outline:3px solid #0b9286}svg{display:block;width:100%;border-radius:13px;margin-bottom:.4em}b{font-size:1.12em} @media(max-width:560px){b{display:block}a{padding:5px}}
</style><h1>看图学画 · 萌友头像</h1><p>点一张喜欢的脸，打开它的分步练习纸。每张可以单独打印在一页 A4 纸上。</p><main>${links}</main></html>`)
