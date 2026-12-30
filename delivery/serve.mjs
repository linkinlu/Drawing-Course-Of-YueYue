// Only the compiled lesson can be fetched. No project tree, file uploads or LAN writes.
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import { readFileSync } from 'node:fs'
const testOnly=process.argv.includes('--test-m01')&&!process.argv.includes('--lan')
const html=readFileSync(new URL(testOnly?'../quality/.tmp/m01/index.html':'../dist/index.html',import.meta.url))
const port=Number(process.env.PORT||4173)
const lan=process.argv.includes('--lan')
const privateIP=ip=>/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
const addresses=['127.0.0.1']
if(lan) for(const [name,group] of Object.entries(networkInterfaces())){
 if(/vEthernet|WSL|virtualbox|VMware|docker|loopback|Mihomo|Tailscale|ZeroTier/i.test(name))continue
 for(const net of group||[])if(net.family==='IPv4'&&!net.internal&&privateIP(net.address))addresses.push(net.address)
}
if(lan&&addresses.length===1) console.warn('未发现家庭局域网地址。当前仅电脑可用，请将电脑和平板接入同一家庭网络后重启此窗口。')
for(const address of new Set(addresses)){
 const server=createServer((req,res)=>{
    if(!['GET','HEAD'].includes(req.method)||!['/','/index.html','/chinese','/?chinese','/index.html?chinese'].includes(req.url))return res.writeHead(404).end()
   res.writeHead(200,{
     'Content-Type':'text/html; charset=utf-8','Content-Length':html.length,
     'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer',
     'Cache-Control':'no-cache','Permissions-Policy':'microphone=(), geolocation=()',
     'Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src blob: data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
   })
   res.end(req.method==='HEAD'?undefined:html)
 })
 server.on('error',e=>{console.error(address,e.message);process.exitCode=1})
 server.listen(port,address,()=>console.log((address==='127.0.0.1'?'电脑':'平板')+'  http://'+address+':'+server.address().port+'/'))
}
