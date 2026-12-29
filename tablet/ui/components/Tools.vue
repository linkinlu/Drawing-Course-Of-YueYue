<script setup lang="ts">
import {Eraser,Undo2,Redo2,Check,Pencil} from 'lucide-vue-next'
import {palette} from '../../../content/lessons/L01/step.ts'
defineProps<{cursor:number;total:number;locked:boolean}>()
defineEmits<{move:[number]}>()
const color=defineModel<string>('color',{required:true}),erase=defineModel<boolean>('erase',{required:true})
const names=['墨黑','珊瑚红','橙色','柠檬黄','海草绿','海蓝','葡萄紫','桃粉']
</script>
<template>
<div class="toolbox">
<slot/>
<button aria-label="画笔" class="tool" :disabled="locked" @click="erase=false"><Pencil :fill="color"/></button>
<div class="paints">
 <button v-for="(c,i) in palette" :key="c" :aria-label="names[i]+'画笔'" :disabled="locked" :aria-pressed="!erase&&color===c" :style="{'--ink':c}" @click="erase=false;color=c"><Check v-if="!erase&&color===c"/></button>
</div><i/>
<button aria-label="橡皮擦" :aria-pressed="erase" class="tool" :disabled="locked" @click="erase=!erase"><Eraser/></button>
<button aria-label="撤销" class="tool" :disabled="locked||!cursor" @click="$emit('move',-1)"><Undo2/></button>
<button aria-label="恢复" class="tool" :disabled="locked||total===cursor" @click="$emit('move',1)"><Redo2/></button>
</div>
</template>
