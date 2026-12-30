<script setup lang="ts">
import {computed} from 'vue'
import {BookOpen,ChevronLeft,ChevronRight,Compass,Feather,Gift,House,Lock,Map,Pause,Play,RotateCcw,Settings,Volume2} from 'lucide-vue-next'
import Actor from '../../components/Actor.vue'
import RiverScene from './RiverScene.vue'
import Mountain from './Mountain.vue'
import {useEpisode} from './useEpisode'
import type {Role,Pose} from '../../../domain/course/acting'
const {saved,page,stage,preview,position,clip,paused,playing,progress,blocked,wrong,locked,waiting,failedSave,extra,
 lines,readings,start,leave,say,read,replay,pause,choose,step,complete,advance}=useEpisode()
import {ref,watchEffect} from 'vue'
import Chapter from './Chapter.vue'
import StageArt from './StageArt.vue'
import {journey,titles,clues,groups} from './journey'
import {season,wordLine,sampleWords} from '../../../../content/chinese/season'
import {useSpeech} from './speech'
const {book,unlocked,finished,failed}=journey(saved)
const chosen=ref(0),parent=ref(false),session=ref(0)
const dictionary=useSpeech()
function openLesson(n:number,adult=false){
 if(!adult&&n>unlocked.value)return
 dictionary.stop();leave()
 if(n===1){start(adult);return}
 session.value++;chosen.value=n;parent.value=adult
}
function home(){chosen.value=0;parent.value=false;dictionary.stop();leave()}
function hear(w:string){
 dictionary.stop();leave('book')
 if(readings[w])say(readings[w])
 else dictionary.say(wordLine(w))
}
watchEffect(()=>{document.title=titles[(chosen.value||unlocked.value)-1]+' · 玥玥的汉字乐园'})
const playingStory=computed(()=>page.value==='play')
const writing=computed(()=>stage.value==='trace'||stage.value==='memory')
const locating=computed(()=>stage.value==='find')
const sign=computed(()=>stage.value==='down'||stage.value==='up')
const roles:Role[]=['米粒','朵朵','糖糖']
const role=computed(()=>lines[clip.value][0])
function pose(who:Role):Pose{
 if(!playingStory.value)return who==='朵朵'?'wave':'glad'
 if(who!==role.value)return 'listen'
 if(!playing.value)return 'point'
 if(progress.value<.26)return 'special'
 if(progress.value<.7)return ['hello','sound','good','found','finish','right'].includes(clip.value)?'glad':'point'
 return 'rest'
}
const parcel=computed(()=>page.value==='clues'&&saved.value.done||playingStory.value&&
 (stage.value==='parcel'||stage.value==='discovery'&&clip.value!=='found'||sign.value||stage.value==='done'))
const label=computed(()=>finished.value===12?'重温结局':unlocked.value===1&&saved.value.stage==='intro'?'开始冒险':'继续冒险')
const chapter=computed(()=>position.value<2?'寻找小鸭':position.value<5?'给伙伴指路':position.value<9?'线索练习':'神秘的包裹')
const showFriends=computed(()=>page.value==='home'||playingStory.value&&['intro','discovery','mountain','parcel'].includes(stage.value))
const goArt=()=>{if(location.protocol==='file:')location.search='';else location.href='/'}
</script>
<template>
 <Chapter v-if="chosen" :key="session" :chapter="season[chosen-2]" :preview="parent" :record="book" @leave="home" @open="openLesson($event,parent)" @save="book=$event"/>
 <div v-else class="hanzi" :class="{halt:paused}">
  <StageArt v-if="!playingStory&&unlocked>1" :episode="unlocked"/>
  <RiverScene v-else :pause="paused" :duck="playingStory&&[2,3,4,9,10].includes(position)" :gift="parcel"
   :bird="playingStory&&(locating&&wrong>0||stage==='mountain'||stage==='up')"
   :running="stage==='up'" :closeup="playingStory&&position>=9||page==='clues'"/>
  <div class="skybar">
   <button v-if="page==='home'" @click="goArt"><Feather/>朵朵美术</button>
   <button v-else @click="home"><House/>{{preview?'退出预览':'首页'}}</button>
   <div v-if="playingStory" class="stepbar">{{preview?'家长预览 · 不保存':'第 1 集'}} · {{chapter}}
    <div><i v-for="n in 4" :key="n" :class="{lit:position>=[0,2,5,9][n-1]}"/></div>
   </div>
   <button v-if="page==='home'" @click="leave('preview')"><Settings/>家长预览</button>
   <div v-else-if="playingStory" class="soundbar">
    <button aria-label="再听一次" @click="replay"><Volume2/></button>
    <button v-if="playing" :aria-label="paused?'继续':'暂停'" @click="pause"><Play v-if="paused"/><Pause v-else/></button>
    <button v-if="waiting" aria-label="跳过这段" @click="advance"><ChevronRight/></button>
   </div>
  </div>
  <div v-if="showFriends" class="trio" :class="{small:playingStory,ending:stage==='parcel'&&playingStory}">
   <Actor v-for="friend of roles" :key="friend" :role="friend" :pose="pose(friend)" :paused="paused"
    :class="{talking:playingStory&&role===friend}"/>
  </div>
  <template v-if="page==='home'">
   <div class="coverleaf">
    <div class="eyebrow">玥玥的汉字乐园</div>
    <h1>谁在等这份<span>礼物？</span></h1>
    <div class="episode">第 {{unlocked}} 集　{{titles[unlocked-1]}}</div>
    <button class="go big" @click="openLesson(unlocked)"><Play fill="currentColor"/>{{label}}</button>
   </div>
   <div class="dock">
    <button @click="leave('map')"><Map/>故事地图</button>
    <button @click="leave('clues')"><Compass/>线索手册</button>
    <button @click="leave('book')"><BookOpen/>汉字书</button>
   </div>
  </template>
  <div v-else-if="!playingStory" class="paperpopup directory">
   <template v-if="page==='map'||page==='preview'">
    <h2>{{page==='map'?'故事地图':'家长预览 · 进度不保存'}}</h2>
    <div class="paths">
     <button v-for="(title,i) in titles" :key="title" :class="{go:i+1===unlocked&&page==='map'}"
      :disabled="page==='map'&&i>=unlocked" @click="openLesson(i+1,page==='preview')">
      <b>{{i+1}}</b><Lock v-if="page==='map'&&i>=unlocked"/>
      <template v-else>{{title}}<span v-if="i<finished&&page==='map'">✓</span></template>
     </button>
    </div>
    <p>{{page==='map'?'跟着故事走，读过的章节随时可以回看。':'任选一集体验，练习和线索都不会写入学习记录。'}}</p>
   </template>
   <template v-if="page==='book'">
    <h2>会说话的汉字书</h2>
    <div class="dictionary"><button v-for="w in groups.slice(0,unlocked).join('')" :key="w" @click="hear(w)">{{w}}<small>{{sampleWords[w]}}</small></button></div>
   </template>
   <template v-if="page==='clues'">
    <h2><Gift/> 线索手册 · {{finished}} / 12</h2>
    <div v-if="finished" class="clue-list"><button v-for="(clue,i) in clues.slice(0,finished)" :key="clue" @click="openLesson(i+1)"><b>{{i+1}}</b>{{clue}}<RotateCcw/></button></div>
    <button v-else class="go" @click="start()">{{label}}</button>
   </template>
   <button class="back" @click="home"><ChevronLeft/>回到绘本</button>
  </div>
  <template v-else>
   <div v-if="locating" class="hunt">
    <div class="letter">
     <div class="eyebrow">小鸭在哪里？</div>
     <div v-for="(s,n) in ['小鸟在山上','小鸭在山下']" :key="s" class="phrase" :class="{focus:n===1&&wrong}">
      <button v-for="(w,i) of s" :key="i" :class="{heard:clip===readings[w]&&playing}" @click="read(readings[w])">{{w}}</button>。
      <button class="tell" :aria-label="'听第'+(n+1)+'句'" @click="read(n?'second':'first')"><Volume2/></button>
     </div>
    </div>
    <button v-for="w in ['上','下']" :key="w" class="spot" :class="{low:w==='下',glow:w==='下'&&wrong>1}" @click="choose(w)">山{{w}}</button>
   </div>
   <div v-else-if="sign&&!waiting" class="letter direction" :key="stage">
    <div class="eyebrow">{{extra?'再试一试':stage==='down'?'帮小鸭补路牌':'帮小鸟指路'}}</div>
    <h2 v-if="extra">小鱼在桥 <span>？</span></h2>
    <h2 v-else-if="stage==='down'">往 <span>？</span> 游</h2><h2 v-else>飞 <span>？</span> 山顶</h2>
    <div class="tiles"><button v-for="w in (extra?'下上':'上下')" :key="w" :class="{glow:wrong>1&&w===(stage==='down'||extra?'下':'上')}" @click="choose(w)">{{w}}</button></div>
   </div>
   <div v-else-if="writing" class="writearea">
    <Mountain :key="stage" :memory="stage==='memory'" :locked="locked||paused" @step="step" @say="say" @complete="complete" @skip="advance"/>
   </div>
   <div v-if="clip==='note'&&stage==='intro'" class="leafletter"><Feather/>一封树叶信</div>
   <div v-if="stage==='mountain'&&clip==='shape'" class="mount">山</div>
   <div v-if="stage==='done'" class="paperpopup">
    <div class="eyebrow">{{preview?'预览结束 · 未保存':'第一条线索已收藏'}}</div>
    <h2>半个白白的印子</h2><p>下集 · 天上的白记号</p>
    <button class="go" @click="openLesson(2,preview)">下一集 · 天上的白记号<ChevronRight/></button>
    <button class="back" @click="home"><House/>回到绘本</button>
    <button class="back" @click="start(preview)"><RotateCcw/>再看一次</button>
   </div>
   <div v-else class="speech" :class="{short:writing||locating||sign,quiet:!playing&&!waiting}">
    <Actor v-if="!showFriends" :role="role" :pose="pose(role)" :paused="paused"/>
    <strong>{{role}}</strong>
    <span aria-live="polite">{{stage==='memory'&&!locked&&['recall','hint1','hint2'].includes(clip)?'听一听，试着自己写。需要帮忙就点小灯泡。':lines[clip][1]}}</span>
   </div>
   <button v-if="paused" class="curtain" @click="pause"><Play/>继续故事</button>
  </template>
  <button v-if="blocked" class="blocked" @click="replay"><Volume2/>点我继续听</button>
  <div v-if="failedSave||failed" class="error">浏览器未能保存进度</div>
 </div>
</template>
<style scoped src="./chinese.css"></style>
<style scoped>
.directory{width:min(90vw,950px)}
.paths,.dictionary,.clue-list{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.paths button,.dictionary button,.clue-list button{border-radius:16px;background:#e1f1e1;justify-content:flex-start;padding:.68em;font-size:clamp(14px,1.52vw,22px);text-align:left}
.paths button:disabled{opacity:.72;background:#eae6d9}
.paths b,.clue-list b{color:#fff9d6;background:#137c77;display:inline-grid;place-items:center;min-width:1.9em;height:1.9em;border-radius:50%}
.dictionary{grid-template-columns:repeat(6,1fr)}
.dictionary button{flex-direction:column;font:700 clamp(24px,4vmin,50px) KaiTi,serif;padding:.3em;gap:4px}
.dictionary small{font-size:.5em}
.clue-list{grid-template-columns:1fr 1fr}
.clue-list svg{margin-left:auto;width:1em}
@media(max-width:790px){.paths{grid-template-columns:repeat(2,1fr)}.dictionary{grid-template-columns:repeat(4,1fr)}.clue-list{grid-template-columns:1fr}}
@media(max-width:480px){.paths{grid-template-columns:1fr}}
</style>
