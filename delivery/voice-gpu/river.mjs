// node --experimental-strip-types delivery/voice-gpu/river.mjs
import {lines} from '../../content/chinese/river.ts'
import {mkdirSync,writeFileSync} from 'node:fs'
const speakers = {朵朵:'serena', 米粒:'vivian', 糖糖:'sohee'}
const style = {
  朵朵:'像坐在孩子身边讲绘本的温柔姐姐，声音清澈，带着笑意，语气有起伏，逗号处自然停顿，轻柔亲切。',
  米粒:'活泼的小猫女孩，声音清亮，好奇又惊喜，语气灵动有趣，像发现了一个小秘密。',
  糖糖:'标准普通话，甜甜软软的小女孩，声音明亮，像在和好朋友悄悄分享新发现，活泼又自然。'
}
const manifest=Object.entries(lines).map(([id,[role,text]],i)=>({
  id,role,text,speaker:speakers[role],seed:2117+i,
  instruct:text.length<=2?'标准普通话，小学语文女老师示范发音，清晰舒缓，完整读出这一个汉字，声调准确。':
    style[role]+(i>=19&&i<32?'这是儿童写字示范，稍慢一点，抑扬顿挫，语气耐心。':'')
}))
mkdirSync('quality/.tmp/a100/hanzi01',{recursive:true})
writeFileSync('quality/.tmp/a100/hanzi01.json',JSON.stringify(manifest,null,2))
