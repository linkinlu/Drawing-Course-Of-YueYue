from pathlib import Path
import os, sys, csv, re, subprocess, time
import numpy as np
import sherpa_onnx as sh
d='quality/.tmp/kokoro-int8-multi-lang-v1_1/'
kok=sh.OfflineTtsKokoroModelConfig(model=d+'model.int8.onnx', voices=d+'voices.bin', tokens=d+'tokens.txt',lexicon=d+'lexicon-zh.txt',data_dir=d+'espeak-ng-data',dict_dir=d+'dict',lang='zh')
tts=sh.OfflineTts(sh.OfflineTtsConfig(model=sh.OfflineTtsModelConfig(kokoro=kok,num_threads=int(os.environ.get('TTS_THREADS','3'))),max_num_sentences=1))
def render(txt,sid,speed):
    raw=tts.generate(txt,sid=sid,speed=speed)
    assert raw.sample_rate==24000
    return np.array(raw.samples,dtype='float32')

# These are stock Mandarin speakers. Only the rendered MP3s ship to the tablet.
settings={'朵朵':(5,.90,1.0),'米粒':(3,.87,1.105),'糖糖':(12,.96,1.055)}
def produce(row):
    key,role,_,text=row[:4]
    out=Path('content/voices',key+'.mp3')
    if out.exists():return
    start=time.time()
    text=re.sub('[“”]','',text).replace('……','，').replace('划水','华水').replace('翘','俏').replace('长长','常常')
    text=re.sub('[1-7]',lambda m:'零一二三四五六七'[int(m[0])],text)
    sid,speed,pitch=settings[role]
    if key in ['A10','B14','A12','B09','B10','CX2']:speed=.80
    if key=='A10':text='点住。往外拉一小段。停。抬起来。'
    if key=='B14':text='一根躺下来。一根斜着靠。还有一根站起来。'
    data=render(text,sid,speed)
    live=np.flatnonzero(np.abs(data)>.005)
    if not len(live) or not np.isfinite(data).all():raise ValueError(key)
    data=data[max(0,live[0]-1800):live[-1]+4300]
    assert len(data)>12000 and len(data)<420000,(key,len(data))
    data=data*min(.88/np.max(np.abs(data)),.087/np.std(data))
    target=Path('quality/.tmp',key+'.mp3')
    subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-f','f32le','-ar',str(round(pitch*24000)),'-ac','1','-i','pipe:0','-ar','24000','-b:a','80k',str(target)],input=data.astype('<f4').tobytes(),check=True)
    target.replace(out)
    print(key,round(len(data)/24000/pitch,2),round(time.time()-start,2),flush=True)

with open('content/voices/配音清单.csv',encoding='utf-8-sig',newline='') as f:
    rows=list(csv.reader(f))[1:]
priority=['A01','A02','A05','B05','A10','B14','C04','G01']
rows.sort(key=lambda row: priority.index(row[0]) if row[0] in priority else 100)
for row in rows:
    if not sys.argv[1:] or re.fullmatch(sys.argv[1],row[0]): produce(row)
