import {createApp} from 'vue'
import Classroom from '../screens/classroom/Classroom.vue'
import App from './App.vue'
import '../visual/sea.css'
import '../visual/web.css'
createApp(location.hash.startsWith('#m01')?Classroom:App).mount('#app')
if(import.meta.env.MODE==='web'&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
  .catch(()=>console.warn('本次未启用离线缓存，仍可在线上课。'))
}
