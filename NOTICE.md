# Third-party data

`mmlu-pro/cases.csv` contains 60 questions from **MMLU-Pro** by TIGER-Lab
(https://huggingface.co/datasets/TIGER-Lab/MMLU-Pro), released under the MIT licence.
Wang et al., "MMLU-Pro: A More Robust and Challenging Multi-Task Language Understanding Benchmark", 2024.

`math-500/cases.csv` contains 40 problems from **MATH-500**
(https://huggingface.co/datasets/HuggingFaceH4/MATH-500), a subset of the MATH dataset by
Hendrycks et al. selected for "Let's Verify Step by Step" (Lightman et al., 2023), released under the MIT licence.

The prompts wrap each question in a short instruction. Answer keys are unchanged from the source.
The letter-counting questions were written for this repository.

`docs/replies.js` includes a 42-question sample of BIG-Bench Hard from
[lukaemon/bbh](https://huggingface.co/datasets/lukaemon/bbh), covering six tasks,
and 15 original Hearth hard letter-counting questions.

Model names belong to their publishers. Results describe specific builds, identified by digest in `models.csv`.
