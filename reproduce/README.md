# Rerun a test

[Results](../README.md) · [Runner](../benchmark.py) · [Models](../models.csv)

## 1. Set up

Install [Ollama](https://ollama.com) and Python 3.10 or newer. The runner uses only the standard library. The published runs used Ollama 0.40.19 (MMLU-Pro, MATH-500) and 0.40.21 (letters), with an f16 key/value cache. Record your own GPU, driver and Ollama version alongside your CSV.

If Ollama is already running on the default port, skip ahead. To match the original server settings, start a dedicated server in its own window:

```powershell
$env:OLLAMA_HOST = "127.0.0.1:11439"
$env:OLLAMA_KV_CACHE_TYPE = "f16"
ollama serve
```

Then pass `--host 127.0.0.1:11439` to the runner, and set the same `OLLAMA_HOST` in any shell where you run `ollama pull` or `ollama ps`.

## 2. Run

```
ollama pull qwen3.5:4b
python benchmark.py --suite mmlu-pro --model qwen3.5:4b --output qwen-4b-mmlu.csv
```

- `--limit 5` runs only the first five questions, a quick check that everything works.
- The runner compares the installed digest with [models.csv](../models.csv) and warns when the tag now points to a newer build.
- Output files are never overwritten. Choose a new name for each run. A stopped run leaves a partial CSV.
- Run `ollama ps` during the test to see how much of the model sits in VRAM.

### The two `hearth/` builds

These use the original weights with the official Gemma 4 template added, because the downloaded packages ignore the thinking switch. Create them from the files in this folder:

```
ollama create hearth/gemma4-12b-heretic:q4_0 -f reproduce/gemma4-12b-heretic.Modelfile
ollama create hearth/gemma4-26b-heretic:q4km -f reproduce/gemma4-26b-heretic.Modelfile
```

## 3. What the runner sends

It loads the model with a one-word warm-up outside the timer. Then it sends each prompt from `cases.csv`, in order, as a fresh single user message to `/api/chat`. There is no system message, history or tools. Requests stream with seed 42, an 8,192-token context, a 4,096-token output limit, ten-minute keep-alive and the model's own sampling defaults. Every suite sets `think: false`. The `gpt-oss` builds still reason a little.

## 4. How answers are scored

- **Code** (HumanEval+, MBPP+): correct when the code passes every hidden test. The runner only rescores these suites, because running them would execute model-written code outside a sandbox.
- **Numbers** (letters, MATH-500): the last number after the last `Answer:` or `Answer=` label, ignoring case. If no label is present, the last number in the reply. Grouping commas are removed. Correct when within 0.000001 of the key.
- **Letters A–J** (MMLU-Pro): the last labelled answer such as `Answer: H`, `answer is (H)` or `Final: **H**`. If none is present, a lone letter on the final line.
- Text inside `<think>…</think>` is ignored. A missing answer counts as wrong. Every question carries equal weight.
- **seconds** is the client-side time from sending the request until the final streamed chunk. **output_tokens** is Ollama's `eval_count`, which includes any reasoning tokens.

## 5. Provenance of the published rows

The published rows come from the original evaluation harness. This runner reproduces its requests and scoring. The original harness loaded each model before timing rather than sending a warm-up prompt, and its answer extraction ran on the full reply. Some stored replies were truncated, so the published `answer` column holds the harness's extracted answer. `python benchmark.py` confirms that every pass/fail follows from that answer and the key.

The MMLU-Pro and MATH-500 questions are fixed random samples: 60 from the MMLU-Pro test split, and 40 from the MATH-500 problems at levels 3–5 whose answers are integers. `id` keeps the upstream question id (`mmlupro-<question_id>`, `math500-<subject>-<number>`).
