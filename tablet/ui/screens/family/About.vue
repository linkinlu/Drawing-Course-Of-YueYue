<script setup lang="ts">
import {onMounted,ref} from 'vue'
import {ArrowLeft,Coffee,ExternalLink,Github,X} from 'lucide-vue-next'

const emit=defineEmits<{back:[];close:[]}>()
const title=ref<HTMLHeadingElement>()
onMounted(()=>title.value?.focus())

// Optional at build time. Never request a payment image from a remote server.
const images=import.meta.glob<string>('/content/support/coffee.png',{
 eager:true,query:'?url',import:'default'
})
const coffee=images['/content/support/coffee.png']
const showCode=ref(false)
</script>

<template>
 <section class="about" role="dialog" aria-labelledby="about-title" @keydown.esc="emit('back')">
  <button class="dismiss" aria-label="关闭" @click="emit('close')"><X/></button>
  <h2 ref="title" id="about-title" tabindex="-1">关于朵朵美术</h2>
  <p>最初，我只想给女儿做一个能边听故事、边学画画的小画室。现在，也想把它免费分享给更多家庭。</p>
  <p>愿每个孩子都敢画下第一笔，也敢画得和老师不一样。</p>
  <a class="repo" href="https://github.com/linkinlu/Drawing-Course-Of-YueYue" target="_blank" rel="noopener noreferrer">
   <Github :size="21"/>在 GitHub 看项目<ExternalLink :size="16"/>
  </a>
  <div class="coffee">
   <h3><Coffee :size="22"/>请作者喝杯咖啡</h3>
   <p>如果孩子喜欢这间画室，家长可以自愿请我喝杯咖啡。无论是否支持，所有课程都能免费使用。</p>
   <template v-if="coffee">
    <button :aria-expanded="showCode" aria-controls="coffee-code" @click="showCode=!showCode">
     {{showCode?'收起赞赏码':'我是家长，查看赞赏码'}}
    </button>
    <div id="coffee-code" v-show="showCode">
     <img v-if="showCode" :src="coffee" alt="作者的咖啡赞赏码，仅供家长自愿扫码支持"/>
    </div>
   </template>
   <p v-else>也欢迎在 GitHub 上留言，告诉我孩子最想画什么。</p>
  </div>
  <button class="back" @click="emit('back')"><ArrowLeft/>返回家长工具</button>
 </section>
</template>

<style scoped>
.about{padding:26px clamp(18px,5vw,32px) 18px}
h2{padding:0 32px;font-size:clamp(20px,5vw,25px);outline:none}
p{text-align:left}
.repo,h3{display:flex;align-items:center;justify-content:center;gap:9px}
.repo{min-height:48px;border-radius:16px;background:#145868;color:white;text-decoration:none;margin:16px 0}
.coffee{background:#fff0d6;padding:16px 18px;border-radius:20px}
h3{color:#834520;font-size:18px;margin:0}
.coffee p{margin:8px 0 0;color:#67462e}
.coffee button{background:#834520;color:white;font-size:16px;margin:12px 0 0}
.coffee img{display:block;width:min(100%,240px);max-height:none;border-radius:0;margin:12px auto 0;background:white;padding:10px}
.back{font-size:16px;margin:14px 0 0;min-height:46px}
</style>
