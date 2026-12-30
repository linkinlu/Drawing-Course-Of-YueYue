import type {ColorTask} from './quests.ts'
import {catalog} from './authored.ts'
export {catalog,chapterURLs} from './authored.ts'
export type Mode='tablet'|'paper'
export type Lesson=1|2|3|4|5|6|7|8|9|10|11|12|13|14|15|16|17|18|19|20|21|22|23|24|25|26|27|28|29|30|31|32|33|34|35|36|37|38|39|40|41|42|43|44|45|46|47|48|49|50|51|52|53|54|55|56|57|58|59|60
export type Layout='story'|'color'|'large'|'split'|'reference'|'free'|'prep'|'warmup'|'finale'
export type Rule='H1'|'H2'|'S1'
export type Scene={
 id:string; title:string; layout:Layout; cues:string[]; paperCues:string[]; path?:string;
 color?:ColorTask; rule?:Rule; help?:string; checkpoint?:string; goal?:string; finalWork?:boolean
}
export type Pack={
 lesson:Lesson;lessonId:string;version:string;title:string;objective:string;artwork:string;scenes:Scene[];prep:Scene[];warm?:Scene
}
export const packFor=(n:Lesson)=>catalog[n-1]
export const scenesOf=(p:Pack)=>[...p.scenes,...p.prep,...p.warm?[p.warm]:[]]
export const lookup=(p:Pack,id:string)=>scenesOf(p).find(s=>s.id===id)
