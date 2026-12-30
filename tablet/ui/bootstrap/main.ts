import {createApp} from 'vue'
import '../visual/sea.css'
import '../visual/web.css'
const chinese=location.pathname.replace(/\/$/,'')==='/chinese'||new URLSearchParams(location.search).has('chinese')
if(chinese)document.title='山上还是山下 · 玥玥的汉字乐园'
const entry=import.meta.env.MODE==='m01'?import('../screens/classroom/Classroom.vue'):
 chinese?import('../screens/chinese/Chinese.vue'):import('./App.vue')
entry.then(({default:screen})=>createApp(screen).mount('#app'))
if(import.meta.env.MODE==='web'&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
  .catch(()=>console.warn('本次未启用离线缓存，仍可在线上课。'))
}
