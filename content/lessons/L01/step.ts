// M01 最小素材。开场、其他镜头和正式评测不在这个夹具里。
export const step = {
  lessonId: 'L01', contentVersion: 'm01.1', sceneId: '1-04', exerciseId: 'H1',
  title: '给小猫画胡须', paper: {width: 1000, height: 750, baseRef: 'mili'},
  voiceId: 'A10', spokenText: '手指轻轻点住，往外拉一小段。停，抬起来。',
  path: [{x:686,y:374},{x:842,y:374}],
  anchors: {down:0.09, move:0.24, stop:0.63, up:0.78}, durationMs:4800,
  modes: { tablet: { activity:'guided', waitFor:'submit' }, paper: {activity:'paperConfirm',waitFor:'tap'} }
} as const
export const palette = ['#283549','#e74f50','#ff942d','#f4c128','#21ac85','#3083dc','#9661da','#ed73a9']
