"""Keep the CUDA sessions loaded. Each utterance has independent context and sampling."""
import argparse
import hashlib
import json
import time
import wave
from pathlib import Path
import numpy as np
from engine import Narrator, ROOT
from inference import _apply_repetition_penalty, _sample


class Course(Narrator):
    def _ar_loop(self, talker_in, trailing, vocab, codec_eos, *args):
        # Use the same prompt, speaker and language embeddings as the audition.
        return talker_in, trailing, vocab, codec_eos

    def begin(self, line):
        x, pad, vocab, eos = self.generate(line["text"], language="chinese",
                                          speaker=line["speaker"], instruct=line["instruct"])
        return dict(line=line, x=x, pad=pad, eos=eos, vocab=vocab, n=0, past=None,
                    rng=np.random.default_rng(line["seed"]), frames=[], history=[])

    def next_token(self, state):
        # The talker has a fixed, single-item KV cache. Leave the 56 cache tensors
        # on the device across frames and copy only the two small outputs.
        session = self.talker_cache
        io = session.io_binding()
        n, x = state["n"], state["x"]
        end = n + x.shape[1]
        io.bind_cpu_input("inputs_embeds", np.ascontiguousarray(x))
        io.bind_cpu_input("position_ids", np.broadcast_to(np.arange(n, end, dtype=np.int64),
                                                         (3,1,end-n)).copy())
        io.bind_cpu_input("attention_mask", np.ones((1,end), np.int64))
        if n == 0:
            for name in self._past_names:
                io.bind_cpu_input(name, np.zeros((1,8,0,128),np.float32))
        else:
            for name, value in zip(self._past_names, state["past"]):
                io.bind_ortvalue_input(name, value)
        for i, meta in enumerate(session.get_outputs()):
            io.bind_output(meta.name, 'cpu' if i<2 else 'cuda')
        session.run_with_iobinding(io)
        logits, hidden, *state["past"] = io.get_outputs()
        state["n"] = end
        scores = logits.numpy()[0,-1].astype(np.float64)
        eos = state["eos"]
        stop = scores[eos]
        scores[state["vocab"]-1024:] = -np.inf
        scores[eos] = stop
        _apply_repetition_penalty(scores, state["history"], 1.05)
        code = _sample(scores, True, 40, 1., .81, state["rng"])
        if code == eos:
            return None
        state["history"].append(code)
        return hidden.numpy()[0,-1].copy()

    def advance(self, active, hidden):
        batch = len(active)
        th = np.array(hidden, dtype=np.float32)
        codes = np.zeros((batch,16),np.int64)
        codes[:,0] = [s['history'][-1] for s in active]
        for j in range(1,16):
            scores = self.predict_residual(th, codes)[:,j-1,:].astype(np.float64)
            # Same top-k distribution as the audition. Use one RNG per utterance.
            indexes = np.argpartition(scores,-50,axis=1)[:,-50:]
            indexes.sort(axis=1)
            values = np.take_along_axis(scores,indexes,axis=1)
            probs = np.exp((values-values.max(axis=1,keepdims=True))/.82).cumsum(axis=1)
            draws = np.array([s["rng"].random() for s in active])*probs[:,-1]
            codes[:,j] = indexes[np.arange(batch),(probs < draws[:,None]).sum(axis=1)]
        embedded = self.step_embed(codes)
        for i, s in enumerate(active):
            s['frames'].append(codes[i].copy())
            s['x'] = (embedded[i:i+1]+s['pad'])[:,None]

    def stream(self, lines, size):
        active = []
        queue = iter(lines)
        while True:
            while len(active)<size:
                line = next(queue,None)
                if not line:
                    break
                active.append(self.begin(line))
            if not active:
                break
            pending, hidden = [], []
            for s in active:
                features = self.next_token(s)
                limit = 50 + 5*len(s['line']['text'])
                if features is None or len(s['frames']) >= limit:
                    s['past'] = None
                    frames = s["frames"]
                    if 5 < len(frames) < limit:
                        yield s['line'], self.decode_audio(np.array(frames))
                    else:
                        print('RETRY',s['line']['id'],len(frames),flush=True)
                else:
                    pending.append(s)
                    hidden.append(features)
            active = pending
            if active:
                self.advance(active,hidden)


class Parallel(Course):
    def stream(self, lines, size):
        # Left-pad only the text prompt. A mask and per-row position offsets
        # keep other prompts and padding out of each sentence's attention.
        lines = sorted(lines, key=lambda line: len(line['text']))
        for offset in range(0,len(lines),size):
            states = [self.begin(line) for line in lines[offset:offset+size]]
            b = len(states)
            length = max(s['x'].shape[1] for s in states)
            shift = np.array([length-s['x'].shape[1] for s in states],np.int64)[:,None]
            x = np.zeros((b,length,2048),np.float32)
            for i,s in enumerate(states):
                x[i,shift[i,0]:] = s['x'][0]
            past = None
            n = 0
            done = set()
            while len(done)<b:
                end = n+x.shape[1]
                io = self.talker_cache.io_binding()
                pos = np.maximum(np.arange(n,end,dtype=np.int64)-shift,0)
                mask = (np.arange(end)>=shift).astype(np.int64)
                io.bind_cpu_input('inputs_embeds',x)
                io.bind_cpu_input('position_ids',np.stack([pos]*3))
                io.bind_cpu_input('attention_mask',mask)
                if past is None:
                    for name in self._past_names:
                        io.bind_cpu_input(name,np.empty((b,8,0,128),np.float32))
                else:
                    for name,value in zip(self._past_names,past):
                        io.bind_ortvalue_input(name,value)
                for i,meta in enumerate(self.talker_cache.get_outputs()):
                    io.bind_output(meta.name,'cpu' if i<2 else 'cuda')
                self.talker_cache.run_with_iobinding(io)
                logits, hidden, *past = io.get_outputs()
                n=end
                scores = logits.numpy()[:,-1].astype(np.float64)
                features = hidden.numpy()[:,-1].copy()
                active = []
                for i,s in enumerate(states):
                    if i in done:
                        continue
                    eos = s['eos']
                    stop = scores[i,eos]
                    scores[i,s['vocab']-1024:] = -np.inf
                    scores[i,eos] = stop
                    _apply_repetition_penalty(scores[i],s['history'],1.05)
                    code = _sample(scores[i],True,40,1.,.81,s['rng'])
                    limit = 50+5*len(s['line']['text'])
                    if code == eos or len(s['frames'])>=limit:
                        done.add(i)
                        if 5 < len(s['frames']) < limit:
                            yield s['line'], self.decode_audio(np.array(s['frames']))
                        else:
                            print('RETRY',s['line']['id'],len(s['frames']),flush=True)
                    else:
                        active.append(i)
                        s['history'].append(code)
                if active:
                    self.advance([states[i] for i in active],features[active])
                    x = np.zeros((b,1,2048),np.float32)
                    for i in active:
                        x[i] = states[i]['x'][0]
            del io, past


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--batch',type=int,default=12)
    parser.add_argument('--multi',action='store_true')
    parser.add_argument('--input',default='course.json')
    parser.add_argument('--out',default='course')
    parser.add_argument('--start',type=int,default=0)
    parser.add_argument('--limit',type=int,default=0)
    parser.add_argument('--seed',type=int,default=437)
    args = parser.parse_args()
    out = ROOT / args.out
    out.mkdir(parents=True,exist_ok=True)
    queue = []
    rows = json.loads((ROOT/args.input).read_text())
    for i, row in enumerate(rows):
        if i<args.start or args.limit and i>=args.start+args.limit:
            continue
        key = row['id']
        assert key.isalnum()
        row.setdefault('seed',args.seed+i)
        stamp = hashlib.sha256(json.dumps(row,sort_keys=True).encode()).hexdigest()
        dest = out/(key+'.wav')
        done = dest.with_suffix('.sha256')
        if dest.is_file() and dest.stat().st_size>44 and done.exists() and done.read_text()==stamp:
            continue
        row['stamp'] = stamp
        queue.append(row)
    print('Planned', len(queue), 'batch',args.batch,flush=True)
    if not queue:
        return
    start = time.monotonic()
    voice = Parallel(batch=True,multi=True) if args.multi else Course(batch=True)
    seconds = 0.
    for ordinal, (line,audio) in enumerate(voice.stream(queue,args.batch),1):
        key = line['id']
        if not np.isfinite(audio).all() or audio.std()<.0001:
            print('RETRY',key,'silent',flush=True)
            continue
        dest = out/(key+'.wav')
        tmp = dest.with_suffix('.part')
        with wave.open(str(tmp),'wb') as f:
            f.setparams((1,2,24000,0,'NONE',''))
            f.writeframes(np.rint(np.clip(audio,-1,1)*32767).astype('<i2').tobytes())
        tmp.replace(dest)
        dest.with_suffix('.sha256').write_text(line['stamp'])
        seconds += len(audio)/24000
        print(ordinal,key,round(len(audio)/24000,2),'sec; total',round(seconds,1),
              'elapsed',round(time.monotonic()-start,1),flush=True)


if __name__=='__main__':
    main()
