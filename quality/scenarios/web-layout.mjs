import {launch,entry} from './browser.mjs'
const browser=await launch()
try{
 const p=await browser.newPage({offline:true})
 p.on('pageerror',e=>console.log('ERROR',e.message))
 p.setDefaultTimeout(4500)
 const click=name=>p.getByRole('button',{name,exact:true}).click()
 for(const [width,height] of [[1280,800],[1024,600],[390,844],[768,1024],[844,390]]){
  await p.setViewportSize({width,height})
  await p.goto(entry);await p.reload()
  const shot=async label=>{
    await p.waitForTimeout(600)
    const issues=await p.locator('button:visible').evaluateAll(bs=>bs.filter(b=>{const r=b.getBoundingClientRect();return r.x< -2||r.y< -2||r.right>innerWidth+2||r.bottom>innerHeight+2}).map(b=>b.getAttribute('aria-label')||b.textContent))
    console.log(label,width,issues);if(issues.length)throw Error("按钮超出可见区域")
    await p.screenshot({path:'quality/.tmp/'+label+width+'.png'})
  }
  await p.waitForSelector('nav')
  await shot('home')
  await click('全部课程');await shot('map');await click('回首页');await click('自由画室');await shot('studio')
 }
}finally{await browser.close()}
