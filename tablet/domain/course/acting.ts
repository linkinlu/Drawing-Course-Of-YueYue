export type Role='朵朵'|'米粒'|'糖糖'
export type Pose='rest'|'wave'|'point'|'special'|'glad'|'listen'
export const poses:Pose[]=['rest','wave','point','special','glad','listen']
type Beat=[number,Pose]
const scenes:Record<string,Partial<Record<Role,Beat[]>>>={
 A01:{朵朵:[[0,'wave'],[.38,'listen'],[.7,'point']],米粒:[[0,'rest'],[.34,'wave'],[.78,'point']]},
 A02:{米粒:[[0,'listen'],[.22,'special'],[.7,'glad']]},
 A03:{米粒:[[0,'rest'],[.2,'point'],[.8,'listen']]},
 A04:{朵朵:[[0,'special'],[.46,'point']],米粒:[[0,'point'],[.63,'listen']]},
 A05:{糖糖:[[0,'listen'],[.2,'glad'],[.77,'point']],米粒:[[0,'listen'],[.29,'glad']]},
 A15:{米粒:[[0,'glad'],[.49,'point']]},A18:{糖糖:[[0,'listen'],[.4,'point']]},
 A21:{米粒:[[0,'glad'],[.44,'wave']]},A22:{糖糖:[[0,'listen'],[.64,'special']],米粒:[[0,'wave'],[.35,'listen']]},
 B01:{糖糖:[[0,'wave'],[.48,'special']]},B02:{朵朵:[[0,'wave'],[.5,'point']],糖糖:[[0,'rest'],[.32,'wave']]},
 B03:{糖糖:[[0,'point'],[.4,'listen'],[.76,'glad']]},
 B04:{米粒:[[0,'listen'],[.51,'point'],[.76,'glad']],糖糖:[[0,'rest'],[.54,'listen'],[.87,'glad']]},
 B05:{糖糖:[[0,'wave'],[.14,'point'],[.87,'glad']],米粒:[[0,'rest'],[.25,'listen'],[.62,'point'],[.85,'glad']]},
 B06:{米粒:[[0,'point'],[.6,'rest']],糖糖:[[0,'glad'],[.45,'point']]},
 B16:{米粒:[[0,'wave'],[.41,'point']]},B17:{糖糖:[[0,'point'],[.36,'listen']]},
 B26:{糖糖:[[0,'special'],[.62,'wave']]},B27:{米粒:[[0,'point'],[.58,'listen']]},
 C01:{糖糖:[[0,'special'],[.56,'point']],米粒:[[0,'rest'],[.6,'wave']]},
 C02:{朵朵:[[0,'wave'],[.6,'special']],米粒:[[0,'wave'],[.72,'listen']],糖糖:[[0,'rest'],[.5,'point']]},
 C03:{米粒:[[0,'point'],[.58,'glad']],糖糖:[[0,'point'],[.7,'wave']]},
 C04:{糖糖:[[0,'listen'],[.55,'point']],米粒:[[0,'rest'],[.13,'listen'],[.72,'point']]},
 C05:{米粒:[[0,'point'],[.38,'wave'],[.78,'glad']],糖糖:[[0,'listen'],[.68,'glad']]},
 C06:{朵朵:[[0,'listen'],[.34,'special']],米粒:[[0,'glad'],[.32,'point']],糖糖:[[0,'glad'],[.5,'listen']]},
 C17:{米粒:[[0,'wave'],[.56,'point']]},C18:{糖糖:[[0,'listen'],[.72,'point']]},
 C20:{朵朵:[[0,'listen'],[.42,'glad']]},C23:{朵朵:[[0,'wave'],[.29,'special'],[.87,'rest']]},
 C24:{米粒:[[0,'wave'],[.44,'glad']]},C25:{糖糖:[[0,'special'],[.5,'glad']]},
 C26:{朵朵:[[0,'special'],[.62,'wave']],糖糖:[[0,'glad'],[.6,'wave']],米粒:[[0,'glad'],[.6,'wave']]}
}
const celebrate=new Set(['AH7','AH8','BH7','A20','B25','C21','G12','G14'])
export function poseAt(role:Role,cue:string,time:number):Pose{
 const beats=scenes[cue]?.[role]
 if(beats){
   for(let i=beats.length-1;i>=0;i--)if(time>=beats[i][0])return beats[i][1]
 }
 if(celebrate.has(cue))return 'glad'
 if(role==='朵朵'){
   if(/^(A1[047]|B0[89]|B1[1-5]|C0[89]|[ABC]P|[ABC]H|CX|G02)/.test(cue))return 'point'
   if(/^(C1[23456]|A19|B2[14]|C22|G07)/.test(cue))return 'special'
 }
 return time>.86?'rest':'wave'
}
