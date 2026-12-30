"""Run the preview's INT4 weights on one A100 with limited CUDA arenas."""
import hashlib
import json
import subprocess
from pathlib import Path

import numpy as np
import onnxruntime as ort

ROOT = Path(__file__).resolve().parent
# Pinned onnx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice inference helpers.
expected = "70d3911f6923000d776cd16d575bf6518f6a638ee0adf8c1b60d0e1d34fdeb75"
if hashlib.sha256((ROOT / "inference.py").read_bytes()).hexdigest() != expected:
    raise RuntimeError("Expected the reviewed inference.py revision")
from inference import Pipeline


def free_memory():
    data = subprocess.check_output(["nvidia-smi", "-i", "0", "--query-gpu=name,memory.free",
                                    "--format=csv,noheader,nounits"], text=True)
    name, free = data.strip().split(",")
    if "A100" not in name:
        raise RuntimeError("This preview is configured for A100 only")
    return int(free)


class Narrator(Pipeline):
    def __init__(self, batch=False, multi=False):
        if "CUDAExecutionProvider" not in ort.get_available_providers() or free_memory() < 4900:
            raise RuntimeError("A100 and at least 4900 MiB free required. No CPU fallback.")
        self._cfg = json.loads((ROOT / "config.json").read_text())
        self._tok = None
        self.talker = None
        options = ort.SessionOptions()
        options.intra_op_num_threads = 2
        options.inter_op_num_threads = 1
        options.log_severity_level = 3
        options.add_session_config_entry("session.intra_op.allow_spinning", "0")
        limits = {"text_embed": 340, "codec_embed": 24, "residual_embed": 96,
                  "code_predictor": 300, "talker_cache": 2450, "tok_decoder": 1050}
        if batch:
            limits.update(talker_cache=12288, code_predictor=4096, tok_decoder=1536)
        for name, mib in limits.items():
            gpu = {"arena_extend_strategy": "kSameAsRequested", "gpu_mem_limit": mib * 1024**2,
                   "cudnn_conv_algo_search": "HEURISTIC", "cudnn_conv_use_max_workspace": "0",
                   "use_tf32": "0", "device_id": 0}
            if batch:
                gpu["arena_extend_strategy"] = "kNextPowerOfTwo"
                if name in ("text_embed","codec_embed","residual_embed"):
                    gpu["gpu_mem_limit"] = 1024**3
            path = ROOT / "cpu_int4" / (name + ".onnx")
            if multi and name=="talker_cache":
                path = ROOT / "talker_multi.onnx"
            session = ort.InferenceSession(str(path), options, providers=[("CUDAExecutionProvider", gpu)])
            session.disable_fallback()
            if session.get_providers()[0] != "CUDAExecutionProvider":
                raise RuntimeError("CUDA provider failed to initialize")
            setattr(self, name, session)
            print(name, "CUDA, free MiB:", free_memory(), flush=True)
        self._past_names = [i.name for i in self.talker_cache.get_inputs()][3:]

    def _ids(self, text):
        if self._tok is None:
            import tokenizers as tk
            self._tok = tk.Tokenizer(tk.models.BPE.from_file(str(ROOT/"vocab.json"), str(ROOT/"merges.txt")))
            pattern = tk.Regex(r"""(?i:'s|'t|'re|'ve|'m|'ll|'d)|[^\r\n\p{L}\p{N}]?\p{L}+|\p{N}| ?[^\s\p{L}\p{N}]+[\r\n]*|\s*[\r\n]+|\s+(?!\S)|\s+""")
            self._tok.pre_tokenizer = tk.pre_tokenizers.Sequence([
                tk.pre_tokenizers.Split(pattern, behavior="isolated"),
                tk.pre_tokenizers.ByteLevel(add_prefix_space=False, use_regex=False)])
            conf = json.loads((ROOT/"tokenizer_config.json").read_text())
            tokens = sorted(conf["added_tokens_decoder"].items(), key=lambda pair: int(pair[0]))
            self._tok.add_special_tokens([item["content"] for _, item in tokens])
            assert self._tok.token_to_id("<|im_start|>") == 151644
        return np.array([self._tok.encode(text).ids], dtype=np.int64)

    def speak(self, line, seed):
        if free_memory() < 1100:
            raise RuntimeError("Insufficient free GPU memory to continue")
        limit = 45 + len(line["text"]) * 5
        codes = self.generate(line["text"], speaker=line["speaker"], language="chinese",
                              instruct=line["instruct"], temperature=.81, top_k=40,
                              sub_temperature=.82, seed=seed, max_new_tokens=limit, verbose=False)
        if not 5 < len(codes) < limit:
            raise RuntimeError("Unexpected duration for " + line["id"])
        return self.decode_audio(codes)

    def decode_audio(self, codes):
        # Overlap windows to preserve pronunciation across the 25-frame decoder boundary.
        count = len(codes)
        if count < 25:
            codes = np.pad(codes, ((0, 25-count), (0, 0)), mode="edge")
        y = np.empty(len(codes)*1920, dtype=np.float32)
        y[:48000] = self.decode(codes[None,:25]).ravel()
        end = 25
        curve = .5 - .5*np.cos(np.linspace(0, np.pi, 1152))
        while end < len(codes):
            next_end = min(end+12, len(codes))
            block = self.decode(codes[None,next_end-25:next_end]).ravel()
            start = (next_end-25)*1920
            join = end*1920
            y[join-1152:join] = y[join-1152:join]*(1-curve) + block[join-1152-start:join-start]*curve
            y[join:next_end*1920] = block[join-start:]
            end = next_end
        return y[:count*1920]
