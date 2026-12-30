"""First lesson audition. Run on the remote A100 only. Never modify classroom assets."""
import argparse
import hashlib
import json
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MODEL = "Qwen3-TTS-12Hz-1.7B-CustomVoice-int4"


def read_lines():
    lines = json.loads((ROOT / "lesson01.json").read_text(encoding="utf-8"))
    if len({line["id"] for line in lines}) != len(lines):
        raise ValueError("Duplicate line IDs")
    for line in lines:
        if not line["id"].isalnum() or not line["text"].strip() or not line["instruct"].strip():
            raise ValueError(line["id"])
    return lines


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seed", type=int, default=437)
    parser.add_argument("--check", action="store_true", help="Validate the script without GPU or model loading")
    parser.add_argument("--continue-intro", action="store_true", help="Keep the approved local opening, start at A06")
    parser.add_argument("--only", nargs="+", help="Only render the specified line IDs")
    args = parser.parse_args()
    lines = read_lines()
    if args.only and set(args.only) - {line["id"] for line in lines}:
        parser.error("Unknown line ID")
    queue = [(i, line) for i, line in enumerate(lines)
             if (not args.continue_intro or i >= 4) and (not args.only or line["id"] in args.only)]
    if not queue:
        parser.error("No lines selected")
    print("Queue:", " ".join(line["id"] for _, line in queue), flush=True)
    if args.check:
        return

    import wave
    import numpy as np
    from engine import Narrator
    out = ROOT / "takes"
    out.mkdir(exist_ok=True)
    model = None
    for i, line in queue:
        key = line["id"]
        seed = args.seed + i
        signature = json.dumps([MODEL, seed, line], sort_keys=True).encode()
        stamp = hashlib.sha256(signature).hexdigest()
        dest = out / (key + ".wav")
        done = out / (key + ".sha256")
        if dest.exists() and done.exists() and done.read_text() == stamp and dest.stat().st_size > 44:
            print("Cached", key, flush=True)
            continue
        if model is None:
            model = Narrator()
        print("Rendering", key, line["role"], flush=True)
        audio = model.speak(line, seed)
        if not np.isfinite(audio).all() or len(audio) < 10800 or audio.std() < .0001:
            raise ValueError(f"Invalid audio for {key}")
        tmp = dest.with_suffix(".part.wav")
        with wave.open(str(tmp), "wb") as stream:
            stream.setparams((1, 2, 24000, 0, "NONE", "not compressed"))
            stream.writeframes(np.rint(np.clip(audio, -1, 1)*32767).astype("<i2").tobytes())
        os.replace(tmp, dest)
        done.write_text(stamp)
        print(key, round(len(audio)/24000, 2), "s", flush=True)


if __name__ == "__main__":
    main()
