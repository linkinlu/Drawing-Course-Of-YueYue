import {launch,m01Entry as entry} from './browser.mjs'
const browser=await launch()
try{
 const page=await browser.newPage({offline:true})
 page.on('pageerror',e=>console.log(e.message))
 for (const [width,height] of [[1280,800],[1024,600],[390,844],[768,1024],[844,390]]){
   await page.setViewportSize({width,height});await page.goto(entry+"#m01");await page.waitForSelector('canvas',{timeout:4000})
   await page.waitForTimeout(250)
   const box=await page.locator('.work canvas').boundingBox()
   if(!box || Math.abs(box.width/box.height-4/3)>.004)throw Error('画纸比例错误 '+width)
   for(const button of await page.getByRole('button').all()){
     const r=await button.boundingBox()
     if(r&&(r.x<0||r.y<0||r.x+r.width>width+1||r.y+r.height>height+1))throw Error('按钮越界 '+width)
   }
   console.log(width,box)
   await page.screenshot({path:'quality/.tmp/view-'+width+'.png'})
 }
}finally{await browser.close()}
