import {chromium} from 'playwright-core'
import {existsSync} from 'node:fs'
import {mkdir} from 'node:fs/promises'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
export const m01Entry=pathToFileURL(resolve('quality/.tmp/m01/index.html')).href
export const entry=pathToFileURL(resolve('dist/index.html')).href
export async function launch(){
 const executablePath=[process.env.CHROME_PATH,'C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium'].find(p=>p&&existsSync(p))
 await mkdir('quality/.tmp',{recursive:true})
 return chromium.launch({executablePath,headless:true,args:['--no-first-run','--disable-background-networking']})
}
