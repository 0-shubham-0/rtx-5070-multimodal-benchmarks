# RTX 5070 multimodal benchmarks

[Explore The Local Index](https://0-shubham-0.github.io/rtx-5070-multimodal-benchmarks/) · [Text results](#text-results) · [Memory and load time](#memory-and-load-time) · [Reproduce a run](reproduce/README.md) · [Roadmap](TODO.md)

Which AI models run well on an **RTX 5070 with 12 GB of VRAM**? I test local models on one Windows PC to compare output quality, speed and memory use across text, images, video and audio. Each task has its own criteria, so you can pick a model for the work you actually do.

| Task | What I compare | Published results |
|---|---|---|
| Text | Accuracy, response time and memory use | [18 builds, 3,512 test records](#text-results) |
| Reading text in pictures | Whether words, scans and pages are read correctly | [7 models, up to 602 pictures each](#reading-text-in-pictures) |
| Image generation | How closely images match the prompt, composition and detail | [1 model, 4 setups, 224 pictures](#image-generation) |
| Image editing | Whether edits follow instructions and preserve the subject | Pending |
| Video | Motion and consistency across frames | Pending |
| Audio | Pronunciation, pacing and audible artifacts | Pending |

## Published text benchmarks

Open a model’s report and choose **Open model profile** to compare builds. The [Outputs tab](https://0-shubham-0.github.io/rtx-5070-multimodal-benchmarks/?build=gemma4%3A26b&layout=outputs) shows individual questions, recorded replies, answer keys and timings. The profiles include 756 BIG-Bench Hard results and 30 hard letter-counting results in addition to the five CSV suites below. Only MMLU-Pro and MATH-500 determine the overall ranking.

On the MMLU-Pro sample, Qwen 3.6 35B answered 47 of 60 questions correctly at a median of 4.15 seconds per answer. Gemma 4 E4B got 41 right in 0.70 seconds per answer. [Compare the full results](#mmlu-pro-sample) or open a test folder below to inspect individual prompts, answer keys and model answers.

| Test | Questions | Builds | What it measures |
|---|---:|---:|---|
| [Letter counting](letters/) | 42 | 3 | Counting letters in words, without tools |
| [MMLU-Pro sample](mmlu-pro/) | 60 | 18 | Hard 10-option knowledge questions, 14 subjects |
| [MATH-500 sample](math-500/) | 40 | 18 | Competition math, levels 3–5, integer answers |
| [HumanEval+ sample](humaneval-plus/) | 40 | 10 | Finishing Python functions, checked by hidden tests |
| [MBPP+ sample](mbpp-plus/) | 40 | 10 | Short Python programs, checked by hidden tests |

Three smaller tests don't count toward the ranking: [thinking on or off](#thinking-on-or-off), [Qwen 3.8 against Qwen 3.6](#qwen-38-against-qwen-36) and [reading text in pictures](#reading-text-in-pictures).

**Test PC** · Windows 11 Pro · Ryzen 7 9700X · 32 GB RAM · RTX 5070 12 GB · the monitor ran on the integrated GPU, leaving the RTX 5070 free. Models ran in [Ollama](https://ollama.com) with GPU acceleration. Builds larger than the free VRAM spilled into system RAM (see [Memory and load time](#memory-and-load-time)).

## Quick check, no GPU needed

```
python benchmark.py
```

This rescores all 2,726 rows of the five text suites against the answer keys and prints every table below. It needs Python 3.10+ and nothing else. `python benchmark.py --markdown` prints the tables exactly as they appear here.

## Run it on your own machine

Install [Ollama](https://ollama.com), pull a model, then try five questions:

```
ollama pull gemma4:e4b
python benchmark.py --suite math-500 --model gemma4:e4b --output my-math.csv --limit 5
```

Drop `--limit` for the full test. The suites are `letters`, `mmlu-pro` and `math-500`. The two coding suites can only be rescored, because running them would execute model-written code. Your CSV has the same columns as the published `results.csv`, so you can compare row by row. [reproduce/README.md](reproduce/README.md) has the exact settings.

## Text results

Each table is sorted by accuracy within its own test. They are not a combined ranking. **Median seconds** is the time from sending the question to the last token of the answer, including any reasoning the model wrote first. **Cut off** counts answers that hit the 4,096-token output limit before they were finished. They count as wrong.

**Read small differences with care.** Each model answered each question once. With 60 questions, two models need to differ by roughly 15 percentage points before chance alone becomes an unlikely explanation. With 40 questions, roughly 18 points.

### Letter counting

11 December 2026 · Ollama 0.40.21 · thinking off. Example: *indivisibility* has six *i*s. `gemma4:26b` answered 6; the other two answered 5 (row `letters-i-indivisibility`).

| Model | Correct | Accuracy | Median seconds | Median output tokens | Cut off |
|---|---:|---:|---:|---:|---:|
| `gemma4:26b` | 42/42 | 100.0% | 1.59 | 134 |  |
| `gemma4:e4b` | 39/42 | 92.9% | 0.44 | 114 |  |
| `qwen3.6:35b-a3b` | 31/42 | 73.8% | 2.16 | 163 |  |

### MMLU-Pro sample

3–4 December 2026 · Ollama 0.40.19 · thinking off. 60 questions drawn at random from [TIGER-Lab/MMLU-Pro](https://huggingface.co/datasets/TIGER-Lab/MMLU-Pro). Random guessing scores 10%.

| Model | Correct | Accuracy | Median seconds | Median output tokens | Cut off |
|---|---:|---:|---:|---:|---:|
| `qwen3.6:35b-a3b` | 47/60 | 78.3% | 4.15 | 293 |  |
| `gemma4:26b` | 46/60 | 76.7% | 3.40 | 158 |  |
| `hf.co/llmfan46/Qwen3.6-35B-A3B-uncensored-heretic-Native-MTP-Preserved-GGUF:Q3_K_M` | 46/60 | 76.7% | 5.09 | 367 |  |
| `qwen3.5:9b-q4_K_M` | 44/60 | 73.3% | 2.05 | 174 |  |
| `hearth/gemma4-26b-heretic:q4km` | 43/60 | 71.7% | 2.38 | 116 |  |
| `hf.co/HauhauCS/Qwen3.5-9B-Uncensored-HauhauCS-Aggressive:Q4_K_M` | 43/60 | 71.7% | 3.67 | 330 |  |
| `hearth/gemma4-12b-heretic:q4_0` | 42/60 | 70.0% | 2.77 | 173 |  |
| `gemma4:e4b` | 41/60 | 68.3% | 0.70 | 157 |  |
| `qwen3-coder:30b-a3b-q4_K_M` | 39/60 | 65.0% | 3.64 | 182 |  |
| `qwen3.5:4b` | 38/60 | 63.3% | 1.69 | 244 |  |
| `gemma4:12b-it-qat` | 38/60 | 63.3% | 3.25 | 236 |  |
| `gpt-oss:20b` | 37/60 | 61.7% | 1.99 | 126 |  |
| `hf.co/AtomicChat/NVIDIA-Nemotron-3.5-Bolt-74B-A9B-Uncensored-GGUF:AD-IQ1_M_S` | 36/60 | 60.0% | 1.72 | 34 |  |
| `huihui_ai/qwen3.5-abliterated:9b` | 34/60 | 56.7% | 2.13 | 198 |  |
| `hf.co/llmfan46/gemma-4-12B-it-qat-q4_0-uncensored-heretic-GGUF:Q4_0` | 34/60 | 56.7% | 29.36 | 2010 | 15 |
| `huihui_ai/gemma-4-abliterated:12b` | 32/60 | 53.3% | 2.70 | 186 |  |
| `huihui_ai/gpt-oss-abliterated:20b` | 29/60 | 48.3% | 3.03 | 200 |  |
| `qwen3.5:2b` | 23/60 | 38.3% | 1.25 | 246 |  |

### MATH-500 sample

3–4 December 2026 · Ollama 0.40.19 · thinking off. 40 level 3–5 problems with integer answers, drawn at random from [HuggingFaceH4/MATH-500](https://huggingface.co/datasets/HuggingFaceH4/MATH-500).

| Model | Correct | Accuracy | Median seconds | Median output tokens | Cut off |
|---|---:|---:|---:|---:|---:|
| `hearth/gemma4-26b-heretic:q4km` | 39/40 | 97.5% | 10.93 | 567 |  |
| `gemma4:26b` | 38/40 | 95.0% | 7.26 | 603 |  |
| `gemma4:12b-it-qat` | 38/40 | 95.0% | 8.51 | 643 |  |
| `gpt-oss:20b` | 37/40 | 92.5% | 6.63 | 440 |  |
| `hf.co/llmfan46/Qwen3.6-35B-A3B-uncensored-heretic-Native-MTP-Preserved-GGUF:Q3_K_M` | 37/40 | 92.5% | 10.01 | 741 |  |
| `qwen3.6:35b-a3b` | 36/40 | 90.0% | 8.05 | 651 |  |
| `hf.co/HauhauCS/Qwen3.5-9B-Uncensored-HauhauCS-Aggressive:Q4_K_M` | 36/40 | 90.0% | 8.59 | 756 |  |
| `hearth/gemma4-12b-heretic:q4_0` | 36/40 | 90.0% | 8.84 | 580 |  |
| `huihui_ai/gpt-oss-abliterated:20b` | 34/40 | 85.0% | 9.20 | 596 | 2 |
| `qwen3-coder:30b-a3b-q4_K_M` | 34/40 | 85.0% | 9.94 | 514 |  |
| `gemma4:e4b` | 33/40 | 82.5% | 2.03 | 662 |  |
| `qwen3.5:4b` | 33/40 | 82.5% | 5.07 | 731 |  |
| `qwen3.5:9b-q4_K_M` | 33/40 | 82.5% | 6.99 | 632 |  |
| `huihui_ai/qwen3.5-abliterated:9b` | 29/40 | 72.5% | 10.83 | 1047 |  |
| `hf.co/AtomicChat/NVIDIA-Nemotron-3.5-Bolt-74B-A9B-Uncensored-GGUF:AD-IQ1_M_S` | 24/40 | 60.0% | 7.22 | 222 |  |
| `hf.co/llmfan46/gemma-4-12B-it-qat-q4_0-uncensored-heretic-GGUF:Q4_0` | 23/40 | 57.5% | 55.20 | 3754 | 16 |
| `qwen3.5:2b` | 20/40 | 50.0% | 16.65 | 3008 |  |
| `huihui_ai/gemma-4-abliterated:12b` | 17/40 | 42.5% | 59.93 | 4096 |  |

### HumanEval+ sample

3–4 December 2026 · Ollama 0.40.19 · thinking off. 40 tasks drawn at random from [evalplus/humanevalplus](https://huggingface.co/datasets/evalplus/humanevalplus). An answer is correct when the code passes every hidden test.

| Model | Correct | Accuracy | Median seconds | Median output tokens | Cut off |
|---|---:|---:|---:|---:|---:|
| `gemma4:12b-it-qat` | 39/40 | 97.5% | 3.04 | 204 |  |
| `gpt-oss:20b` | 39/40 | 97.5% | 3.44 | 213 |  |
| `qwen3-coder:30b-a3b-q4_K_M` | 38/40 | 95.0% | 5.13 | 184 |  |
| `qwen3.6:35b-a3b` | 37/40 | 92.5% | 2.86 | 207 |  |
| `gemma4:26b` | 37/40 | 92.5% | 3.20 | 218 |  |
| `gemma4:e4b` | 36/40 | 90.0% | 0.71 | 241 |  |
| `huihui_ai/qwen3.5-abliterated:9b` | 34/40 | 85.0% | 2.09 | 193 |  |
| `qwen3.5:9b-q4_K_M` | 32/40 | 80.0% | 2.34 | 202 |  |
| `qwen3.5:4b` | 29/40 | 72.5% | 1.62 | 211 |  |
| `qwen3.5:2b` | 24/40 | 60.0% | 1.12 | 195 |  |

### MBPP+ sample

3–4 December 2026 · Ollama 0.40.19 · thinking off. 40 tasks drawn at random from [evalplus/mbppplus](https://huggingface.co/datasets/evalplus/mbppplus). None of the ten builds solved nine of these tasks.

| Model | Correct | Accuracy | Median seconds | Median output tokens | Cut off |
|---|---:|---:|---:|---:|---:|
| `gemma4:26b` | 31/40 | 77.5% | 1.58 | 78 | 1 |
| `gpt-oss:20b` | 29/40 | 72.5% | 2.16 | 137 |  |
| `gemma4:e4b` | 28/40 | 70.0% | 0.48 | 146 |  |
| `gemma4:12b-it-qat` | 28/40 | 70.0% | 1.39 | 102 |  |
| `qwen3.5:9b-q4_K_M` | 28/40 | 70.0% | 1.89 | 164 | 1 |
| `qwen3.6:35b-a3b` | 27/40 | 67.5% | 1.55 | 96 |  |
| `qwen3-coder:30b-a3b-q4_K_M` | 25/40 | 62.5% | 2.39 | 114 |  |
| `qwen3.5:4b` | 24/40 | 60.0% | 1.02 | 147 | 1 |
| `huihui_ai/qwen3.5-abliterated:9b` | 24/40 | 60.0% | 1.40 | 130 | 2 |
| `qwen3.5:2b` | 12/40 | 30.0% | 0.71 | 122 | 3 |

## Thinking on or off

19 December 2026 · Ollama 0.40.21 · 16,384-token context · 12,288-token output limit. The same 57 MMLU-Pro questions with thinking off and on. Three of the 60 were left out: one refers to a table it doesn't include, one has several right options and one has a disputed key.

| Build | Correct, off | Correct, on | Median seconds, off | Median seconds, on | Cut off, on |
|---|---:|---:|---:|---:|---:|
| `gemma4:12b-it-qat` | 38/57 | 40/57 | 3.3 | 34.0 | 4 |
| `hearth/gemma4-12b-heretic:q4_0` | 41/57 | 42/57 | 2.4 | 33.7 | 2 |
| `qwen3.6:35b-a3b` | 46/57 | 46/57 | 3.6 | 21.7 | 2 |

The score changes are small enough to be chance. The extra time is not. [See which answers changed](https://0-shubham-0.github.io/rtx-5070-multimodal-benchmarks/?study=thinking).

## Qwen 3.8 against Qwen 3.6

20 December 2026 · Ollama 0.40.21 · thinking on · 16,384-token context · 12,288-token output limit. 40 new questions: 16 logic puzzles, 12 on applied knowledge and 12 that need an exact answer. The model was loaded fresh for each question, so the times include loading.

| Build | Correct | Median seconds | Median output tokens |
|---|---:|---:|---:|
| `unsloth/Qwen3.8-27B-GGUF:UD-IQ3_XXS` | 39/40 | 15.8 | 334 |
| `qwen3.6:35b-a3b` | 39/40 | 47.6 | 1691 |

Qwen 3.6 lost its point for adding words around a correct answer. Qwen 3.8 lost its point on a sorting slip. [Read all 40 questions](https://0-shubham-0.github.io/rtx-5070-multimodal-benchmarks/?study=qwen).

## Reading text in pictures

18 December 2026. Each cell shows pictures read correctly and the median seconds per picture. A dash means not tested.

| Model | Indian-language words /276 | Indian-language scans /96 | Other scripts, words /212 | Full pages /18 |
|---|---:|---:|---:|---:|
| Qwen 3.5 4B | 56 · 0.12 | 28 · 0.55 | 124 · 0.11 | **12 · 3.97** |
| PaddleOCR-VL 1.8 | 57 · 0.11 | 46 · 1.06 | **129 · 0.11** | 8 · 13.94 |
| Chandra OCR 2 | 98 · 1.26 | **69 · 3.33** | 90 · 1.24 | 0 · 30.77 |
| PaddleOCR-VL 1.6 | 31 · 0.08 | 25 · 0.73 | 100 · 0.06 | 8 · 12.51 |
| Bodhan Indic-OCR | **163 · 0.14** | 7 · 1.31 | – | – |
| LightOnOCR-3 0.8B | – | – | 60 · 0.19 | 8 · 38.09 |
| OvisOCR2 | – | – | – | 8 · 17.49 |

A word must match exactly. A scan or page passes when at most 10% of its characters are wrong. Output stopped at 1,024 tokens, and Chandra OCR 2 hit that limit on every page. Qwen ran in Ollama and the others in Transformers, so compare times with care. [Scores by language](https://0-shubham-0.github.io/rtx-5070-multimodal-benchmarks/?study=ocr).

## Image generation

[Compare the pictures](https://0-shubham-0.github.io/rtx-5070-multimodal-benchmarks/?examples=generate) side by side, with a slider, or by flipping between them.

Qwen-Image-2.1 (int8) drew 28 prompts with seeds 42 and 7 in four setups, in ComfyUI. The site shows seed 42.

| Setup | Median seconds, model loaded | Checks passed | Text spelled right | Peak VRAM GB |
|---|---:|---:|---:|---:|
| 25 steps | 13.0 | 226/232 | 19/22 | 10.8 |
| Turbo LoRA, 8 steps | 5.0 | 225/232 | 18/22 | 10.9 |
| Turbo LoRA, 8 steps, official sigmas | 5.0 | 226/232 | 20/22 | 10.9 |
| Lightning v2 LoRA, 4 steps | 3.0 | 227/232 | 18/22 | 10.9 |

A local vision model (`qwen3.5:9b-q4_K_M`) answered yes-or-no checks about each picture and read back any text. It makes mistakes, and these scores are too close to rank the setups. [images/](images/) has every prompt, time and check count.

## What's being tested

[lineup.csv](lineup.csv) lists the models and LoRAs in progress, queued or under consideration for text, images and video. The [lineup page](https://0-shubham-0.github.io/rtx-5070-multimodal-benchmarks/?lineup) shows the same list.

## Memory and load time

[models.csv](models.csv) lists every tested build with its exact Ollama digest, quantization, parameter count, download size and link. These figures were measured during the 3–4 December runs at an 8,192-token context:

| Model | Quantization | Download GB | VRAM taken GB | Ollama: on GPU / total GB | Load s |
|---|---|---:|---:|---:|---:|
| `qwen3.5:2b` | Q8_0 | 2.68 | 3.11 | 2.31 / 2.31 | 3.2 |
| `qwen3.5:4b` | Q4_K_M | 3.32 | 3.93 | 3.13 / 3.13 | 3.6 |
| `gemma4:e4b` | Q4_K_M | 6.58 | 4.73 | – | 7.1 |
| `qwen3.5:9b-q4_K_M` | Q4_K_M | 6.55 | 6.49 | 5.46 / 5.46 | 4.4 |
| `gemma4:12b-it-qat` | Q4_0 | 7.15 | 7.97 | 7.42 / 7.42 | 5.7 |
| `gpt-oss:20b` | MXFP4 | 13.79 | 9.85 | 9.50 / 13.11 | 14.2 |
| `gemma4:26b` | Q4_K_M | 18.73 | 10.51 | – | 26.4 |
| `qwen3-coder:30b-a3b-q4_K_M` | Q4_K_M | 18.56 | 9.91 | 9.75 / 18.37 | 19.7 |
| `qwen3.6:35b-a3b` | Q4_K_M | 22.62 | 10.30 | 8.86 / 20.84 | 26.5 |

**VRAM taken** is the drop in free GPU memory while the model loaded. **On GPU / total** is what `ollama ps` reported. Where the total exceeds the on-GPU figure, the rest ran from system RAM. A dash marks a build whose Ollama report didn't match its file size, so it was left out. Load time is the median of the recorded loads, cold and warm. models.csv has the remaining builds.

## What these numbers do not say

- One run per question, on one PC with one runtime. Your timings will differ with drivers, background load and Ollama version.
- The five text suites ran with thinking off. The `gpt-oss` builds always reason a little, and the `llmfan46/gemma-4-12B` build ignored the setting. That time counts toward their results. `hearth/gemma4-12b-heretic:q4_0` has the same weights with the template fixed, so it can turn thinking off. The `separate_thinking` column in models.csv marks them.
- Quantization differs between builds, from Q8_0 down to IQ1_M. These results are not controlled comparisons of model families or of quantization levels.
- Ollama labels `huihui_ai/gpt-oss-abliterated:20b` as F16, although its download size matches the MXFP4 `gpt-oss:20b`. models.csv keeps Ollama's label.

## Files

Each test folder has `cases.csv` with the exact prompt, topic and answer key. In `results.csv`, each model and question has a row with the extracted answer, pass/fail, seconds, output tokens and a note when the answer was cut off. For the coding suites the answer is `Tests pass` or the kind of failure. The files join on `id` and `model`. The website loads archived reply text and the two additional suites from `docs/replies.js`. Separate reasoning logs are excluded.

[TODO.md](TODO.md) lists planned additions. The repository is under the [MIT licence](LICENSE). The MMLU-Pro and MATH-500 questions are redistributed under their own MIT licences, and the HumanEval+ and MBPP+ tasks under Apache 2.0. [NOTICE.md](NOTICE.md) has the details.
