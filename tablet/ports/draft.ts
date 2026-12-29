import type { Stroke } from '../domain/drawing/paper.ts'
export type Draft = {
  format:1; lessonId:'L01'; contentVersion:'m01.1'; sceneId:'1-04'; mode:'tablet'|'paper';
  operations:Stroke[]; cursor:number; color:string; photo:string|null
}
export interface StoragePort {
  read():Promise<{draft:Draft;revision:number}|null>
  write(draft:Draft,expected:number):Promise<number>
}
