"""Prepare verified, cue-sized MP3 files separately from the active website."""
import argparse
import hashlib
import json
from pathlib import Path
import shutil
import time

import numpy as np
import soundfile as sf

PROJECT = Path(__file__).resolve().parents[2]
DIR = PROJECT / 'quality/.tmp/a100'
DEST = PROJECT / 'content/voices'
PREVIEW = PROJECT / '配音试听/第一课/千问故事版/02-小猫出发啦-A100.wav'
# Silence boundaries in the approved WAV, not estimated from character counts.
CUTS = [
    ("A01",0),("A02",5.52),("A03",10.37),("A04",16.28),("A05",24.16),
    ("A06",26.38),("A07",30.66),("G02",34.19),("A08",42.90),("A10",45.12),
    ("A11",51.77),("AH7",54.17),("A12",57.56),("A13",62.86),("AH8",67.28),
    ("A15",71.13),("A16",77.45),("A17",83.1),("A18",87.44),("A19",93.33),
    ("A20",100.82),("A21",106.13),("A22",110.13),
]
SR = 24000


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def cut_preview():
    if sha(PREVIEW) != 'd6201b3d7f9e31917a8950112a8964192610730e747fcd4dd593cdef6e4e345b':
        raise ValueError("First lesson recording changed. Recheck cue boundaries.")
    y, rate = sf.read(PREVIEW)
    if rate != SR:
        raise ValueError(rate)
    clips = {}
    for i,(key,start) in enumerate(CUTS):
        end = CUTS[i+1][1] if i+1<len(CUTS) else len(y)/SR
        clips[key] = y[round(start*SR):round(end*SR)].copy()
    return clips


def master(y, approved):
    if y.ndim != 1 or len(y)<SR*.35 or not np.isfinite(y).all():
        raise ValueError('Invalid source')
    y = y-y.mean()
    rms = y[:len(y)//240*240].reshape(-1,240).std(axis=1)
    level = np.percentile(rms,90)
    if level<.0001:
        raise ValueError('Silent source')
    speech = np.flatnonzero(rms>level*.018)
    y = y[max(0,speech[0]-8)*240:(speech[-1]+14)*240].copy()
    if not approved:
        y *= .142/level
        loud = np.abs(y)>.74
        y[loud] = np.sign(y[loud])*(.74+.22*np.tanh((np.abs(y[loud])-.74)/.22))
    y[:120] *= np.linspace(0,1,120)
    y[-240:] *= np.linspace(1,0,240)
    return np.pad(y,(480,1200))


def install(records):
    stage = DIR / 'staged'
    backup = DIR / 'previous'
    backup.mkdir(exist_ok=True)
    pending = []
    for key, info in records.items():
        name = key+'.mp3'
        if not key.isalnum():
            raise ValueError(key)
        if sha(DEST/name) == info['sha256']:
            continue
        if sha(stage/name) != info['sha256']:
            raise ValueError('Invalid staged file '+name)
        if not (backup/name).exists():
            shutil.copy2(DEST/name,backup/name)
        pending.append(name)
    for name in pending:
        for delay in (0,.1,.4,1):
            time.sleep(delay)
            try:
                shutil.copyfile(stage/name,DEST/name)
                break
            except PermissionError:
                if delay == 1:
                    raise
    for key,info in records.items():
        if sha(DEST/(key+'.mp3')) != info['sha256']:
            raise ValueError('Update failed: '+key)
    print('Installed',len(records),'audio files. Original files kept under',backup)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--apply',action='store_true')
    args = parser.parse_args()
    rows = json.loads((DIR/'index.json').read_text(encoding='utf8'))
    selection = json.loads((DIR/'selected.json').read_text(encoding='utf8'))
    approved = cut_preview()
    if set(selection) & set(approved) or set(selection)|set(approved) != {x['id'] for x in rows}:
        raise ValueError('Incomplete or overlapping takes')
    stage = DIR / 'staged'
    stage.mkdir(exist_ok=True)
    records = {}
    for row in rows:
        key = row['id']
        if not key.isalnum():
            raise ValueError(key)
        if key in approved:
            y = approved[key]
            source = 'preview'
        else:
            source = selection[key]
            if not source.isalnum():
                raise ValueError(source)
            y, rate = sf.read(DIR/source/(key+'.wav'))
            if rate!=SR:
                raise ValueError((key,rate))
        audio = master(y,key in approved)
        mp3 = stage/(key+'.mp3')
        sf.write(mp3,audio,SR,compression_level=.3,bitrate_mode='CONSTANT')
        check,rate = sf.read(mp3)
        # Check peaks after lossy encoding as well. Preserve headroom at sharp consonants.
        peak = np.max(abs(check))
        if peak>.97:
            sf.write(mp3,audio*(.91/peak),SR,compression_level=.3,bitrate_mode='CONSTANT')
            check,rate = sf.read(mp3)
        if rate!=SR or len(check)!=len(audio) or check.ndim!=1 or not np.isfinite(check).all():
            raise ValueError('Bad MP3 '+key)
        if np.std(check)<.006 or np.max(abs(check))>1 or len(check)/SR/.83>=max(14,len(row['text'])*.8+4):
            raise ValueError('Check level or player timeout: '+key)
        records[key] = dict(source=source,seconds=round(len(audio)/SR,3),sha256=sha(mp3))
    (DIR/'report.json').write_text(json.dumps(records,indent=2),encoding='utf8')
    print('Verified',len(records),'MP3s,',round(sum(x['seconds'] for x in records.values()),1),'s')
    if args.apply:
        install(records)


if __name__ == '__main__':
    main()
