"""Build the optional local profile archive. Pass Hearth's suite folder and evaluation DB (PyYAML)."""
import csv
import json
import sqlite3
import sys
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parents[1]
suites, database = map(Path, sys.argv[1:])
db = sqlite3.connect(database.resolve().as_uri() + "?mode=ro", uri=True)
db.row_factory = sqlite3.Row


def csv_rows(file):
    with (ROOT / file).open(encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def records(suite, model):
    # Pin the default GPU, F16 cache, seed 42, no-tool cohort. BBH uses a distinct settings hash.
    settings = "c2ef6d8fda3e" if suite == "bbh" else "4ab18f262522"
    rows = db.execute("""
        SELECT case_id, output, passed, latency_s, completion_tokens, error, created_at
        FROM results WHERE model_ref=? AND model_digest=? AND suite=? AND params_hash=?
        """, (model["model"], model["sha256"], "bench-" + suite, settings))
    return {r["case_id"]: r for r in rows}


models = csv_rows("models.csv")
archive = {"replies": {}, "extra": {}}
for name, suite in [("letters", "letters"), ("math-500", "math500"), ("mmlu-pro", "mmlu-pro"),
                    ("humaneval-plus", "humanevalplus"), ("mbpp-plus", "mbppplus")]:
    runs = {m["model"]: records(suite, m) for m in models}
    replies = archive["replies"][name] = {}
    for row in csv_rows(name + "/results.csv"):
        r = runs[row["model"]][row["id"]]
        assert r["passed"] == int(row["passed"]) and abs(r["latency_s"] - float(row["seconds"])) < 0.00001
        replies.setdefault(row["model"], {})[row["id"]] = r["output"] or ""
    print(name, sum(map(len, replies.values())))

for suite, title in [("bbh", "BIG-Bench Hard"), ("letters-hard", "Hard letter counting")]:
    data = yaml.safe_load((suites / f"bench-{suite}.yaml").read_text(encoding="utf-8"))
    cases = {}
    for c in data["cases"]:
        expected = str(c["check"]["value"])
        if c["check"]["type"] == "regex":
            expected = expected.removeprefix(r"answer\W*").removesuffix(r"\b")
        cases[c["id"]] = dict(prompt=c["prompt"], expected=expected, topic=c["tags"][0])
    runs = {}
    for m in models:
        rows = records(suite, m)
        if rows.keys() != cases.keys():
            continue
        runs[m["model"]] = [
            [key, r["passed"], round(r["latency_s"], 6), r["completion_tokens"],
             (r["error"] or "").split(":")[0], r["output"] or "", r["created_at"][:10]]
            for key in cases for r in [rows[key]]
        ]
    archive["extra"][suite] = dict(title=title, cases=cases, runs=runs)
    print(suite, len(runs), len(cases))

out = ROOT / "docs" / "replies.js"
out.write_text("window.PROFILE_DATA = " + json.dumps(archive, separators=(",", ":")) + ";\n", encoding="utf-8")
