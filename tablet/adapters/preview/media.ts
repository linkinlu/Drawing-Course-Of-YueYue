export async function decodePhoto(src:string) {
  const img=new Image()
  img.src=src
  await img.decode()
  if(!img.naturalWidth || img.naturalWidth*img.naturalHeight>48_000_000) throw Error('照片尺寸不支持')
  return img
}
export async function previewPhoto(file:File,turn=0) {
  if(file.size>20_000_000||!/^image\/(png|jpeg|webp)$/.test(file.type)) throw Error('请选一张 20 MB 内的照片')
  const src=URL.createObjectURL(file)
  try{
    const img=await decodePhoto(src)
    const k=Math.min(1,1600/Math.max(img.naturalWidth,img.naturalHeight))
    const w=Math.round(img.naturalWidth*k), h=Math.round(img.naturalHeight*k)
    const c=document.createElement('canvas')
    c.width=turn%2?h:w; c.height=turn%2?w:h
    const ctx=c.getContext('2d')!
    ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height)
    ctx.translate(c.width/2,c.height/2);ctx.rotate(turn*Math.PI/2)
    ctx.drawImage(img,-w/2,-h/2,w,h)
    return c.toDataURL('image/jpeg',0.88)
  }finally{URL.revokeObjectURL(src)}
}
export function download(name:string,body:string) {
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([body],{type:'application/json'}))
  link.download=name; document.body.append(link); link.click(); link.remove()
  setTimeout(()=>URL.revokeObjectURL(link.href),60000)
}
