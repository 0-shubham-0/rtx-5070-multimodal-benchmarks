"""Check the published tables, or rerun a question suite against a local Ollama server.

    python benchmark.py                      # rescore every results.csv and print the tables
    python benchmark.py --markdown           # print the README tables
    python benchmark.py --suite letters --model gemma4:e4b --output mine.csv [--limit 5]

Standard library only. Python 3.10 or newer.
"""

import argparse
import csv
import json
import re
import statistics
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
FIELDS = ["model", "id", "answer", "passed", "seconds", "output_tokens", "note"]

# Request settings per suite, as recorded. Thinking was off. gpt-oss always reasons a little,
# and builds without a thinking switch ignore the setting.
# "tests" suites are rescored only: running them would execute model-written code.
SUITES = {
    "letters": {"title": "Letter counting", "grader": "number", "think": False, "cases": 42},
    "mmlu-pro": {"title": "MMLU-Pro sample", "grader": "choice", "think": False, "cases": 60},
    "math-500": {"title": "MATH-500 sample", "grader": "number", "think": False, "cases": 40},
    "humaneval-plus": {"title": "HumanEval+ sample", "grader": "tests", "think": False, "cases": 40},
    "mbpp-plus": {"title": "MBPP+ sample", "grader": "tests", "think": False, "cases": 40},
}

NUMBER = re.compile(r"-?\d[\d,]*(?:\.\d+)?|-?\.\d+")
ANSWER_LINE = re.compile(r"answer\s*[:=]\s*(.+)", re.IGNORECASE)
CHOICE_ANSWER = re.compile(
    r"\b(?:answer(?:\s+is)?|final)\b\s*[:=]?\s*(?:option\s+)?"
    r"(?:<(?:answer|i|b)>\s*)?\*{0,2}(?:<(?=[A-J]>[ \t]*(?:\n|$))|\(?)([A-J])"
    r"(?=[)>*.,:;<]|[ \t]*(?:\n|$))",
    re.IGNORECASE,
)
CHOICE_ONLY = re.compile(r"\*{0,2}\(?([A-J])\)?\*{0,2}[.]?", re.IGNORECASE)


def read_rows(path):
    with path.open(encoding="utf-8", newline="") as file:
        return list(csv.DictReader(file))


def read_models():
    return {row["model"]: row for row in read_rows(ROOT / "models.csv")}


def extract(grader, text):
    """Return the answer as text, or "" when none is found."""
    text = re.sub(r"<think>.*?</think>", "", text, flags=re.DOTALL).strip()
    if grader == "choice":
        found = CHOICE_ANSWER.findall(text)
        if found:
            return found[-1].upper()
        last = CHOICE_ONLY.fullmatch(text.rstrip().rsplit("\n", 1)[-1].strip())
        return last[1].upper() if last else ""
    labels = ANSWER_LINE.findall(text)
    values = NUMBER.findall(labels[-1] if labels else text)
    return f"{float(values[-1].replace(',', '')):g}" if values else ""


def correct(grader, answer, expected):
    if not answer:
        return False
    if grader == "choice":
        return answer == expected.upper()
    if grader == "tests":
        return answer == expected
    return abs(float(answer) - float(expected)) <= 1e-6


# ---------------------------------------------------------------- local runs


def api(host, route, body=None, timeout=900):
    data = json.dumps(body).encode() if body else None
    request = urllib.request.Request(
        f"http://{host}/api/{route}", data, {"Content-Type": "application/json"}
    )
    return urllib.request.urlopen(request, timeout=timeout)


def ask(host, model, prompt, think, warm=False):
    options = {"num_ctx": 8192, "num_predict": 256 if warm else 4096}
    if not warm:
        options["seed"] = 42
    body = {
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "stream": True,
        "keep_alive": "10m",
        "options": options,
    }
    if think is not None:
        body["think"] = think
    start = time.perf_counter()
    parts = []
    with api(host, "chat", body) as response:
        for line in response:
            chunk = json.loads(line)
            if "error" in chunk:
                raise RuntimeError(chunk["error"])
            parts.append(chunk["message"].get("content", ""))
            if chunk["done"]:
                elapsed = round(time.perf_counter() - start, 6)
                return "".join(parts), elapsed, chunk.get("eval_count", "")
    raise RuntimeError("Incomplete response. Check Ollama and retry.")


def run(host, suite, model, output, limit):
    spec = SUITES[suite]
    if spec["grader"] == "tests":
        raise SystemExit(
            f"{suite} can only be rescored. Running it would execute model-written code, "
            "which needs a sandbox this script doesn't have."
        )
    cases = read_rows(ROOT / suite / "cases.csv")[:limit]
    known = read_models()
    with api(host, "tags") as response:
        tags = {
            m["name"]: m["digest"].removeprefix("sha256:")
            for m in json.load(response)["models"]
        }
    if model not in tags:
        raise SystemExit(f"{model} is not installed. Run: ollama pull {model}")
    if model in known and tags[model] != known[model]["sha256"]:
        print(f"Warning: {model} differs from the tested build in models.csv (the tag moved).")
    with api(host, "version") as response:
        version = json.load(response)["version"]
    print(f"Ollama {version}. The published runs used 0.40.19 and 0.40.21.")
    with output.open("x", newline="", encoding="utf-8") as file:
        writer = csv.writer(file, lineterminator="\n")
        writer.writerow(FIELDS)
        ask(host, model, "Reply with one word: ready", False, warm=True)
        for n, case in enumerate(cases, 1):
            text, seconds, tokens = ask(host, model, case["prompt"], spec["think"])
            answer = extract(spec["grader"], text)
            ok = correct(spec["grader"], answer, case["expected"])
            writer.writerow([model, case["id"], answer, int(ok), seconds, tokens, ""])
            file.flush()
            mark = "ok  " if ok else "miss"
            print(f"{n:3}/{len(cases)} {case['id']:32} {mark} {seconds:7.2f} s")
    rows = read_rows(output)
    hits = sum(int(r["passed"]) for r in rows)
    print(f"{model}: {hits}/{len(rows)} correct, median {median(rows):.2f} s")


# ---------------------------------------------------------------- checking


def median(rows):
    return statistics.median(float(r["seconds"]) for r in rows)


def check(suite):
    """Rescore one suite's results.csv against its answer key. Return rows per model."""
    spec = SUITES[suite]
    cases = {c["id"]: c for c in read_rows(ROOT / suite / "cases.csv")}
    if len(cases) != spec["cases"]:
        raise ValueError(f"{suite}: expected {spec['cases']} cases, found {len(cases)}")
    groups = {}
    for row in read_rows(ROOT / suite / "results.csv"):
        case = cases[row["id"]]
        if int(row["passed"]) != correct(spec["grader"], row["answer"], case["expected"]):
            raise ValueError(f"{suite}: score mismatch for {row['model']} {row['id']}")
        if not float(row["seconds"]) > 0:
            raise ValueError(f"{suite}: bad duration for {row['model']} {row['id']}")
        rows = groups.setdefault(row["model"], {})
        if row["id"] in rows:
            raise ValueError(f"{suite}: duplicate row {row['model']} {row['id']}")
        rows[row["id"]] = row
    for model, rows in groups.items():
        if set(rows) != set(cases):
            raise ValueError(f"{suite}: {model} does not cover every case")
    return {m: list(r.values()) for m, r in groups.items()}


def summary(groups):
    out = []
    for model, rows in groups.items():
        hits = sum(int(r["passed"]) for r in rows)
        tokens = [int(r["output_tokens"]) for r in rows if r["output_tokens"]]
        missing = sum(1 for r in rows if r["note"])
        tok = statistics.median(tokens) if tokens else None
        out.append((model, hits, len(rows), median(rows), tok, missing))
    return sorted(out, key=lambda s: (-s[1], s[3]))


def markdown(groups):
    lines = [
        "| Model | Correct | Accuracy | Median seconds | Median output tokens | Cut off |",
        "|---|---:|---:|---:|---:|---:|",
    ]
    for model, hits, n, med, tok, missing in summary(groups):
        tok_text = "" if tok is None else f"{tok:.0f}"
        lines.append(
            f"| `{model}` | {hits}/{n} | {hits / n:.1%} | {med:.2f} | {tok_text} "
            f"| {missing or ''} |"
        )
    return "\n".join(lines)


def main():
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--suite", choices=SUITES)
    parser.add_argument("--model")
    parser.add_argument("--output", type=Path, help="new CSV file for your run")
    parser.add_argument("--limit", type=int, help="run only the first N cases")
    parser.add_argument(
        "--host", default="127.0.0.1:11434", help="Ollama address (default %(default)s)"
    )
    parser.add_argument("--markdown", action="store_true", help="print the README tables")
    args = parser.parse_args()
    if args.model or args.output or args.suite:
        if not (args.suite and args.model and args.output):
            parser.error("A run needs --suite, --model and --output (a new file name).")
        run(args.host, args.suite, args.model, args.output, args.limit)
        return
    for suite, spec in SUITES.items():
        groups = check(suite)
        if args.markdown:
            print(f"### {spec['title']}\n\n{markdown(groups)}\n")
            continue
        print(f"{spec['title']}, {spec['cases']} questions")
        for model, hits, n, med, _, _ in summary(groups):
            print(f"  {model[:62]:62} {hits:3}/{n}  {hits / n:6.1%}  median {med:6.2f} s")
    if not args.markdown:
        print("Every published score matches the answer key.")


if __name__ == "__main__":
    main()
