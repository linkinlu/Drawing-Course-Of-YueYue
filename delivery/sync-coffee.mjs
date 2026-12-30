import {existsSync,readFileSync,writeFileSync} from 'node:fs'

// Keep the public README usable before a code is supplied or after it is removed.
const readme=new URL('../README.md',import.meta.url)
const image='./content/support/coffee.png'
const before=readFileSync(readme,'utf8')
const start='<!-- coffee:start -->'
const end='<!-- coffee:end -->'
const from=before.indexOf(start)
const to=before.indexOf(end)
if(from<0||to<from||before.lastIndexOf(start)!==from||before.lastIndexOf(end)!==to){
 throw new Error('README.md 中的赞赏码标记缺失或重复，未修改文件')
}
const newline=before.includes('\r\n')?'\r\n':'\n'
const lines=existsSync(new URL(image,readme))?[
 '<details>',
 '<summary>家长点这里查看赞赏码</summary>',
 '',
 `<img src="${image}" width="240" alt="请作者喝杯咖啡的赞赏码">`,
 '',
 '</details>'
]:[]
const after=before.slice(0,from)+[start,...lines,end].join(newline)+before.slice(to+end.length)
if(before!==after)writeFileSync(readme,after)
