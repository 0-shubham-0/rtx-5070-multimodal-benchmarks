# Roadmap

Planned additions, roughly in order. Contributions and reruns on other GPUs are welcome.

## Models and new tests

- [ ] Add newer Qwen and Gemma releases, more Nemotron and gpt-oss builds, community variants, and matched quantizations as Hearth evaluations become available.
- [ ] Finish Nemotron Labs Dory 2.0 4B at 1, 2, 3 and 4 loops. [lineup.csv](lineup.csv) has the full list of models and LoRAs.
- [ ] Compare more text-to-image models with Qwen-Image-2.1 using the same 28 prompts and seeds, starting with Krea 2 Turbo.
- [ ] Find out why test edits come out over-sharpened, then compare image-to-image edits on instruction following and preservation of the original subject, with before-and-after examples.
- [ ] Add audio samples for pronunciation, pacing and artifacts, and video clips for motion and frame consistency.
- [ ] Publish prompts, settings, runtimes, memory measurements and representative failures alongside each modality. Keep scores separate by task.

## Website

- [x] Build [The Local Index](https://0-shubham-0.github.io/rtx-5070-multimodal-benchmarks/) from the benchmark CSVs with rankings, families, remix comparisons, interactive charts and scored answers.
- [x] Compare pictures side by side, with a slider and full screen, and list the models being tested.
- [ ] Publish the first video clips in the synced player.
- [x] Add the coding, thinking, text-reading and Qwen 3.8 results.
- [ ] Show system RAM use alongside VRAM, add filters for size and thinking mode, and include a command for rerunning each build.
- [ ] Rebuild the site automatically when the CSVs change, and check every chart against `python benchmark.py`.

## Data

- [ ] Rerun one published build from a clean clone with `benchmark.py`, and document any differences from the published answers and timings.
- [x] Add HumanEval+ and MBPP+ samples (40 tasks each, 10 builds).
- [ ] Give the runner a sandbox, so the coding suites can be rerun and not only rescored.
- [ ] Add a BIG-Bench Hard sample (42 questions, up to 19 builds), and harder variants of the counting and arithmetic tests.
- [ ] Add a speed test: prompt and generation tokens per second, cold and warm load, at 8K and 32K context.
- [ ] Repeat each question at least three times to show run-to-run variation, and report intervals next to accuracy.
- [ ] Test newer builds (Qwen 3.8, Qwen 4, Gemma 4 variants) and different quantizations of the same model, side by side.
- [ ] Record driver version, power mode and the CPU/GPU split for every new run.

## Repository

- [ ] Tag dated snapshots, so links to a result keep working after updates.
- [ ] Add CI that runs `python benchmark.py` on every push.
