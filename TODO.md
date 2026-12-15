# To do

Planned additions, roughly in order. Contributions and reruns on other GPUs are welcome.

## Website

- [ ] Build a clean, fast website from the CSVs in this repository, with no hand-copied numbers. It should include:
  - accuracy against median time per answer, one chart per test, so models that are both accurate and fast stand out;
  - VRAM and system-RAM use per build, next to the 12 GB line;
  - filters for test, model family, quantization, size and thinking mode;
  - per-question drill-down showing the prompt, the answer key and each model's answer;
  - a sortable, keyboard-accessible table and a mobile layout;
  - download links for every CSV and a "run it yourself" panel with the exact command.
- [ ] Rebuild the site automatically when the CSVs change, and check every chart against `python benchmark.py`.

## Data

- [ ] Rerun one published build from a clean clone with `benchmark.py`, and document any differences from the published answers and timings.
- [ ] Add HumanEval+ and MBPP+ samples (40 tasks each, 10 builds). The runner needs a sandbox, because scoring executes model-written code.
- [ ] Add a BIG-Bench Hard sample (42 questions, up to 19 builds), and harder variants of the counting and arithmetic tests.
- [ ] Add a speed test: prompt and generation tokens per second, cold and warm load, at 8K and 32K context.
- [ ] Repeat each question at least three times to show run-to-run variation, and report intervals next to accuracy.
- [ ] Test newer builds (Qwen 3.8, Qwen 4, Gemma 4 variants) and different quantizations of the same model, side by side.
- [ ] Record driver version, power mode and the CPU/GPU split for every new run.

## Repository

- [ ] Tag dated snapshots, so links to a result keep working after updates.
- [ ] Add CI that runs `python benchmark.py` on every push.
