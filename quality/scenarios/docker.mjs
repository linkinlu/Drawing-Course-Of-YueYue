import {spawnSync} from 'node:child_process'
import {resolve,join} from 'node:path'
import {readFileSync,writeFileSync,mkdirSync,mkdtempSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createServer} from 'node:net'
import assert from 'node:assert/strict'
import {launch} from './browser.mjs'

const archive=resolve('release/Duoduo-V1.0-linux-amd64.zip')
const tmp=resolve('quality/.tmp')
mkdirSync(tmp,{recursive:true})
const folder=mkdtempSync(join(tmp,'docker-check-'))
const project='duoduo-test-'+process.pid
function run(app,...args){
 const r=spawnSync(app,args,{cwd:folder,encoding:'utf8',windowsHide:true,timeout:155000})
 const text=(r.stdout||'').trim()
 if(text)console.log(text)
 if(r.stderr)console.error(r.stderr)
 if(r.status!==0)throw r.error||Error(app+' exited '+r.status)
 return text
}
const ps=(...args)=>run('powershell.exe','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass',...args)
const safe=s=>"'"+s.replaceAll("'","''")+"'"
const act=action=>ps('-File','classroom.ps1','-Action',action,'-Project',project)
const compose=(...args)=>run('docker','compose','-p',project,...args)
const sha=buf=>createHash('sha256').update(buf).digest('hex')
assert.equal(sha(readFileSync(archive)),readFileSync(archive+'.sha256','utf8').split(' ')[0])
ps('-Command',"$ErrorActionPreference='Stop';Add-Type -AssemblyName System.IO.Compression.FileSystem;[IO.Compression.ZipFile]::ExtractToDirectory("+safe(archive)+","+safe(folder)+")")
console.log(readdirSync(folder))
assert.equal(readdirSync(folder).length,10)
for(const file of ['一键部署.cmd','查看状态.cmd','停止课堂.cmd','部署说明.md'])assert.ok(readFileSync(join(folder,file)).length)
const meta=JSON.parse(readFileSync(join(folder,'release.json')))
assert.equal(sha(readFileSync(join(folder,'classroom.tar'))),meta.archiveSHA256)
const pageHash=sha(readFileSync('dist/index.html'))
assert.equal(pageHash,meta.pageSHA256)
assert.equal(sha(readFileSync(join(folder,'打开课堂.html'))),pageHash)
const s=createServer()
await new Promise(r=>s.listen(0,'127.0.0.1',r))
const port=s.address().port
await new Promise(r=>s.close(r))
writeFileSync(join(folder,'settings.ini'),'CLASSROOM_IP=127.0.0.1\nCLASSROOM_PORT='+port+'\n')
run('docker','image','load','--input','classroom.tar')
let browser
try{
 act('Start')
 act('Status')
 const url='http://127.0.0.1:'+port
 for(const pathname of ['/','/index.html']){
   const response=await fetch(url+pathname)
   assert.equal(response.status,200)
   assert.ok(response.headers.get('content-security-policy')?.includes("frame-ancestors 'none'"))
   assert.equal(sha(new Uint8Array(await response.arrayBuffer())),pageHash)
 }
 assert.equal((await fetch(url,{method:'HEAD'})).status,200)
 assert.equal((await fetch(url,{method:'POST'})).status,405)
 for(const path of ['/compose.yaml','/release.json','/index.html.gz','/classroom.tar','/tablet/'])assert.equal((await fetch(url+path)).status,404)
 console.log('PASS GET, HEAD, page SHA256, CSP, POST and non-classroom URLs')
 browser=await launch()
 const page=await browser.newPage({viewport:{width:1280,height:800}})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 page.setDefaultTimeout(9000)
 await page.goto(url)
 await page.getByRole('button',{name:'开始第一课'}).click()
 await page.getByRole('button',{name:'平板上画'}).click()
 await page.locator('.theatre').waitFor()
 await page.getByRole('button',{name:'暂停故事'}).click()
 assert.deepEqual(errors,[])
 console.log('PASS Chrome: home, mode, story, pause')
 await browser.close();browser=undefined
 act('Stop')
 assert.equal(compose('ps','--status','running','--quiet'),'')
 console.log('PASS stopped')
} catch(e) {
 compose('ps','-a')
 compose('logs','--tail','20')
 throw e
} finally {
 await browser?.close()
 compose('down','--timeout','6')
}
