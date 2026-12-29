import {createApp} from 'vue'
import Classroom from '../screens/classroom/Classroom.vue'
import App from './App.vue'
import '../visual/sea.css'
import '../visual/web.css'
createApp(location.hash.startsWith('#m01')?Classroom:App).mount('#app')
