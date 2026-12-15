"""Bundle the repository CSVs into docs/data.js so the pages open from disk."""
import csv
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SUITES = {"letters": "Letter counting", "mmlu-pro": "MMLU-Pro", "math-500": "MATH-500"}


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
data["media"] = json.loads(Path(__file__).with_name("media.json").read_text(encoding="utf-8"))
out = ROOT / "docs" / "data.js"
out.write_text("window.BENCH = " + json.dumps(data, separators=(",", ":")) + ";\n", encoding="utf-8")
print(out, out.stat().st_size // 1024, "KB")
