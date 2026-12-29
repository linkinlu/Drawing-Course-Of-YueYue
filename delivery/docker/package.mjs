// Run from Windows after npm run build. Only the isolated context is sent to Docker.
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
import {resolve,join} from 'node:path'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync,copyFileSync,statSync} from 'node:fs'
import {gzipSync} from 'node:zlib'

const here=fileURLToPath(new URL('.',import.meta.url))
const root=resolve(here,'../..')
const base='nginx:stable-alpine'
const digest='sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce'
const name='Duoduo-V1.0-linux-amd64'
const release=join(root,'release'), output=join(release,name)
const work=join(root,'quality','.tmp')
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const hashFile=file=>sha(readFileSync(file))
function run(cmd,args,capture=false) {
  const r=spawnSync(cmd,args,{encoding:'utf8',windowsHide:true,stdio:capture?'pipe':'inherit'})
  if(r.error||r.status!==0)throw r.error||Error(cmd+' '+(r.stderr||r.status))
  return r.stdout?.trim()
}
function docker(...args){return run('docker',args)}
const html=readFileSync(join(root,'dist/index.html'))
if(html.length<1000000||!html.includes('朵朵'))throw Error('请先运行 npm run build')
const source=run('docker',['image','inspect',base,'--format','{{json .RepoDigests}}'],true)
if(!JSON.parse(source).some(tag=>tag.endsWith('@'+digest)))throw Error('请核对本地 nginx:stable-alpine 与 package.mjs 选定的基础镜像摘要')
const id=sha(Buffer.concat([html,readFileSync(join(here,'Dockerfile')),readFileSync(join(here,'nginx.conf')),Buffer.from(digest)])).slice(0,12)
const tag='duoduo-classroom:v1.0-'+id
const tar='classroom.tar'
mkdirSync(work,{recursive:true})
const ctx=mkdtempSync(join(work,'classroom-'))
const stage=mkdtempSync(join(work,'bundle-'))
for(const file of ['Dockerfile','nginx.conf'])copyFileSync(join(here,file),join(ctx,file))
writeFileSync(join(ctx,'index.html'),html)
writeFileSync(join(ctx,'index.html.gz'),gzipSync(html,{level:9}))
docker('build','--network=none','--pull=false','--platform=linux/amd64','-t',tag,ctx)
docker('run','--rm','--network=none','--read-only','--tmpfs','/tmp:mode=1777','--cap-drop=ALL',tag,'-t')
docker('image','save','-o',join(stage,tar),tag)
writeFileSync(join(stage,'compose.yaml'),readFileSync(join(here,'compose.yaml'),'utf8').replace('duoduo-classroom:v1.0',tag))
const imageId=run('docker',['image','inspect',tag,'--format','{{.Id}}'],true)
writeFileSync(join(stage,'release.json'),JSON.stringify({tag,imageId,base,digest,archiveSHA256:hashFile(join(stage,tar)),pageSHA256:sha(html)},null,2)+'\n')
// The standalone preview and the Docker image must use the exact same build.
const preview='打开课堂.html'
writeFileSync(join(stage,preview),html)
const extras=['settings.ini','classroom.ps1','一键部署.cmd','查看状态.cmd','停止课堂.cmd','部署说明.md']
const files=['compose.yaml','release.json',tar,preview,...extras]
for(const f of extras)copyFileSync(join(here,f),join(stage,f))
run('docker',['compose','-f',join(stage,'compose.yaml'),'config','--quiet'])
mkdirSync(output,{recursive:true})
for(const f of files)copyFileSync(join(stage,f),join(output,f))
const archive=name+'.zip'
const zip=join(release,archive)
const safe=x=>"'"+x.replaceAll("'","''")+"'"
const cmd="$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.IO.Compression.FileSystem; "+
 "[IO.Compression.ZipFile]::CreateFromDirectory("+safe(stage)+","+safe(join(ctx,archive))+",[IO.Compression.CompressionLevel]::Optimal,$false,[Text.Encoding]::UTF8)"
run('powershell.exe',['-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(cmd,'utf16le').toString('base64')])
copyFileSync(join(ctx,archive),zip)
writeFileSync(zip+'.sha256',hashFile(zip)+'  '+archive+'\n')
console.log(zip,statSync(zip).size,'bytes',tag)
