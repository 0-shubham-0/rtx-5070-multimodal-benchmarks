"""Bundle the repository CSVs into docs/data.js so the pages open from disk."""
import csv
import json
import statistics
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SUITES = {"letters": "Letter counting", "mmlu-pro": "MMLU-Pro", "math-500": "MATH-500",
          "humaneval-plus": "HumanEval+", "mbpp-plus": "MBPP+"}


def rows(path):
    with path.open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


data = {"models": rows(ROOT / "models.csv"), "suites": {}}
for key, title in SUITES.items():
    cases = rows(ROOT / key / "cases.csv")
    data["suites"][key] = {
        "title": title,
        "cases": [{"id": c["id"], "topic": c.get("topic", ""), "prompt": c["prompt"],
                   "expected": c["expected"]} for c in cases],
        "results": [[r["model"], r["id"], r["answer"], int(r["passed"]), float(r["seconds"]),
                     int(r["output_tokens"]) if r["output_tokens"] else None, r["note"]]
                    for r in rows(ROOT / key / "results.csv")],
    }
data["lineup"] = rows(ROOT / "lineup.csv")


def add_image_scores(entries):
    """Attach the recorded timings and checks to each picture, and total them per setup."""
    prompts = {p["id"]: p for p in rows(ROOT / "images" / "prompts.csv")}
    runs = rows(ROOT / "images" / "results.csv")
    shown = {(r["configuration"], r["prompt_id"]): r for r in runs if r["seed"] == "42"}
    for entry in entries:
        prompt = prompts[entry["id"]]
        assert prompt["prompt"] == entry["prompt"], entry["id"]
        entry.update(set=prompt["set"], text=prompt["text"])
        for output in entry["outputs"]:
            r = shown[output["model"], entry["id"]]
            output.update(seconds=float(r["seconds"]), warm=int(r["warm"]),
                          passed=int(r["checks_passed"]), checks=int(r["checks"]))
            assert (ROOT / "docs" / output["src"]).is_file(), output["src"]
    totals = []
    for name in dict.fromkeys(r["configuration"] for r in runs):
        mine = [r for r in runs if r["configuration"] == name]
        read = [float(r["text_similarity"]) for r in mine if r["text_similarity"]]
        totals.append({
            "model": name, "pictures": len(mine),
            "seconds": statistics.median(float(r["seconds"]) for r in mine if r["warm"] == "1"),
            "passed": sum(int(r["checks_passed"]) for r in mine), "checks": sum(int(r["checks"]) for r in mine),
            "exact": sum(x == 1 for x in read), "texts": len(read),
            "vram": max(int(r["peak_vram_mib"]) for r in mine) / 1024,
        })
    return totals


def reading_scores():
    """Total the text-reading rows per model and task, and per model and language."""
    models = {}
    for r in rows(ROOT / "ocr" / "results.csv"):
        m = models.setdefault(r["model"], {"model": r["model"], "tasks": {}, "languages": {}})
        task = m["tasks"].setdefault(r["task"], {"passed": 0, "n": 0, "cut": 0, "seconds": []})
        task["passed"] += int(r["passed"])
        task["n"] += 1
        task["cut"] += r["finish"] == "length"
        task["seconds"].append(float(r["seconds"]))
        if r["task"] != "page":
            language = m["languages"].setdefault(r["language"].capitalize(), [0, 0])
            language[0] += int(r["passed"])
            language[1] += 1
    for m in models.values():
        for task in m["tasks"].values():
            task["seconds"] = round(statistics.median(task["seconds"]), 2)
    return list(models.values())


data["studies"] = {
    "thinking": [[r["model"], r["id"], int(r["thinking"] == "on"), r["answer"], int(r["passed"]),
                  float(r["seconds"]), int(r["output_tokens"]), int(bool(r["note"]))]
                 for r in rows(ROOT / "thinking" / "results.csv")],
    "qwen": {
        "cases": rows(ROOT / "qwen-3.8-vs-3.6" / "cases.csv"),
        "results": [[r["model"], r["id"], r["answer"], int(r["passed"]), float(r["seconds"]),
                     int(r["output_tokens"])] for r in rows(ROOT / "qwen-3.8-vs-3.6" / "results.csv")],
    },
    "ocr": reading_scores(),
}
data["media"] = json.loads(Path(__file__).with_name("media.json").read_text(encoding="utf-8"))
data["imageTotals"] = add_image_scores(data["media"]["generate"])
out = ROOT / "docs" / "data.js"
out.write_text("window.BENCH = " + json.dumps(data, separators=(",", ":")) + ";\n", encoding="utf-8")
print(out, out.stat().st_size // 1024, "KB")
