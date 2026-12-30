"""Mix downloaded takes with the approved opening. No model or GPU needed."""
import argparse
import json
import subprocess
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT.parents[1] / "配音试听/第一课/千问故事版"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("takes", type=Path)
    args = parser.parse_args()
    lines = json.loads((ROOT / "lesson01.json").read_text(encoding="utf-8"))[4:]
    missing = [line["id"] for line in lines if not (args.takes / (line["id"]+".wav")).is_file()]
    if missing:
        parser.error("Missing audio: " + ", ".join(missing))

    import numpy as np
    import soundfile as sf
    intro = OUT / "01-三人开场.wav"
    with wave.open(str(intro), "rb") as first:
        sr = first.getframerate()
        if first.getnchannels() != 1 or first.getsampwidth() != 2:
            raise ValueError("Expected mono PCM16 opening")
        chunks = [first.readframes(first.getnframes())]
    for line in lines:
        samples, rate = sf.read(args.takes / (line["id"] + ".wav"))
        if rate != sr or samples.ndim != 1 or not np.all(np.isfinite(samples)):
            raise ValueError(line["id"])
        samples -= samples.mean()
        width = sr // 100
        energy = np.sqrt(np.mean(samples[:len(samples)//width*width].reshape(-1,width)**2, axis=1))
        level = np.percentile(energy, 90)
        if level < .0001:
            raise ValueError("Silent take " + line["id"])
        speech = np.flatnonzero(energy > level * .022)
        audio = samples[max(0, speech[0]-7)*width:(speech[-1]+13)*width].copy()
        audio *= .142 / level
        audio[:192] *= np.linspace(0, 1, 192)
        audio[-768:] *= np.linspace(1, 0, 768)
        loud = np.abs(audio) > .74
        audio[loud] = np.sign(audio[loud]) * (.74 + .22 * np.tanh((np.abs(audio[loud])-.74)/.22))
        chunks.append(np.rint(audio * 32767).astype("<i2").tobytes())
        chunks.append(bytes(2 * round(sr * line["pause"])))
    final = OUT / "02-小猫出发啦-A100.wav"
    with wave.open(str(final), "wb") as target:
        target.setparams((1, 2, sr, 0, "NONE", "not compressed"))
        target.writeframes(b"".join(chunks))
    subprocess.run(["ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-i", str(final),
                    "-threads", "1", "-b:a", "112k", str(final.with_suffix(".mp3"))], check=True)
    print(final)


if __name__ == "__main__":
    main()
