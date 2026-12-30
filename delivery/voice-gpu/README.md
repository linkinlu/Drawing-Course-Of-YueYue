# 课程配音与第一课试听

## 全系列

网页只读取 `content/voices` 中的 MP3。已有 60 节课的全部成品，运行网页不需要 GPU、Python 或模型。以下流程仅用于重制录音。

1. 在项目根目录运行 `node delivery/voice-gpu/course.mjs`。从网页实际对白生成 `quality/.tmp/a100/index.json` 和 `course.json`。前者是 598 条课程及共用提示，后者排除了第一课已确认的 23 个片段。另生成 `extras.json`，包含首页、画室和看图学画的 103 条独立录音。
2. 把 `course.json`、`batch.py`、`engine.py` 放到下文的远端配音目录。单条上下文模式用 `python batch.py --batch 14`。多句模式另需 ONNX 1.20.1，在远端用 `python prepare_multi.py` 为固定版本的模型生成支持多句输入的副本，再运行 `python batch.py --multi --batch 24`。本次在空闲的 80 GB A100 上使用 24 至 32 条一批。批量任务要给模型缓存留出额外空间，不能按单句阈值规划显存。
3. 完整片段写入 `course/`。中断后使用相同参数继续，已保存且参数相同的片段会跳过。用 `--start` 和 `--limit` 限定范围。日志里的 RETRY 条目需检查。抽出需要重录的行写入另一份 JSON，调整表演提示或种子，以 `--input retakes.json --out retakes` 单独保存备选。
4. 将 WAV 目录取回本地 `quality/.tmp/a100/`。按台词核对语音、语速和断句后，在该目录的 `selected.json` 中为每个编号指定所选 WAV 所在的子目录名，如 `{"B02":"course","B03":"retakes"}`。文件名须为对应编号加 .wav。试听原件的文件校验和及分段时间在 `stage.py` 中。
5. 在本地使用 NumPy 和 soundfile 0.14 执行 `python delivery/voice-gpu/stage.py`，检查每段的格式、解码、峰值和慢速播放时限。加 `--apply` 才写入网页素材目录，并将首次替换前的文件保留在 `quality/.tmp/a100/previous/`。运行 `npm run voices` 更新清单。以上步骤不会打包或发布网页。

## 首页、画室和看图学画

1. 按全系列相同的环境配置上传 `extras.json`，执行 `python batch.py --multi --batch 28 --input extras.json --out voice103`。使用独立目录保存每轮补录，不要覆盖课程录音。
2. 将 WAV 取回至 `quality/.tmp/a100/voice103/`。按编号检查缺漏、读音和异常停顿，在 `quality/.tmp/a100/extras-selected.json` 记录每条选中的目录名，如 `{"UI00":"voice103", ...}`。
3. 用 `python delivery/voice-gpu/stage.py --extras` 校验录音。核对 `extras-report.json` 后再加 `--apply` 安装，最后运行 `npm run voices`。该模式不需要第一课试听文件，也不改动 598 条课程音频。

## 第一课试听

保留已试听的朵朵、米粒和糖糖开场，补录从 A06 到 A22 的主线。试听稿会把相邻口令连起来说，不能直接覆盖网页按互动步骤播放的音频。

## 远端生成

配音目录包含 `render.py`、`engine.py` 和 `lesson01.json`。本次 A100 使用 Python 3.12、NumPy、tokenizers、CUDA 13、cuDNN 9 和独立安装的 onnxruntime-gpu 1.27.0。运行目录的 `lib/` 如采用 pip --target 安装，需要把它加入 PYTHONPATH，动态库路径须包含对应 CUDA 和 cuDNN 的 lib。模型和依赖留在服务器，不随网页或源码发布。

- 从 [Qwen3-TTS 1.7B CustomVoice](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice) 取 config.json、tokenizer_config.json、merges.txt、vocab.json 放在脚本旁。
- 从 [ONNX 社区版固定版本](https://huggingface.co/onnx-community/Qwen3-TTS-12Hz-1.7B-CustomVoice/tree/b7c9117ef8ef762236b304723fd1980ee4369cf8) 取 inference.py 及 cpu_int4 目录里的六个模型，保留目录结构，省略 tok_encoder.onnx。该目录名沿用权重来源，程序显式选择 CUDA 执行，并核验推理脚本 SHA256。
- 本次单卡机器上使用物理 GPU 0。模型加载前检查至少 4900 MiB 可用显存，加载后每段开始前检查至少 1100 MiB 余量。该值为本次任务的保护阈值。CUDA 不可用时退出。脚本本身不管理其他服务。

```sh
python render.py --check --continue-intro
python render.py --continue-intro
```

生成结果放在脚本旁的 `takes/`。再次运行可跳过已完成的片段。需要重录时可用 `python render.py --only A18 --seed 688`，试听通过后再合并。并行任务用 `--only` 指定互不重叠的片段。变更随机种子或台词会触发对应片段重录。

## 本地合并

把生成的 WAV 文件取回到项目下的 `quality/.tmp/a100/takes/`。本机仅用 NumPy、soundfile 和 FFmpeg 调整音量和停顿。已确认的开场 WAV 原样拼接到新主线 WAV 前面。

```sh
python delivery/voice-gpu/assemble.py quality/.tmp/a100/takes
```

输入为 `配音试听/第一课/千问故事版/01-三人开场.wav`。输出为同目录的 `02-小猫出发啦-A100.wav` 和 MP3。网页、原始开场和原配音均保持不变。
