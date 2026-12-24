// Smaller side tests that don't count toward the tiers: thinking on or off, one head to head, and reading text.
const studies = {
  thinking: ["Thinking on or off", "Does thinking help?"],
  qwen: ["Qwen 3.8 vs 3.6", "Qwen 3.8 against Qwen 3.6"],
  ocr: ["Reading text", "Reading text in pictures"],
};
const study = Object.hasOwn(studies, url.searchParams.get("study"))
  ? url.searchParams.get("study")
  : null;
const studyNames = {
  "gemma4:12b-it-qat": "Gemma 4 12B QAT",
  "hearth/gemma4-12b-heretic:q4_0": "Gemma 4 12B Heretic",
  "qwen3.6:35b-a3b": "Qwen 3.6 35B",
  "unsloth/Qwen3.8-27B-GGUF:UD-IQ3_XXS": "Qwen 3.8 27B",
  "qwen3.5:4b": "Qwen 3.5 4B",
};
const studyName = (key) => esc(studyNames[key] || key);
const verdict = (passed) =>
  `<b class="pass${passed}">${passed ? "✓" : "×"}<span class="srOnly">${passed ? " correct" : " wrong"}</span></b>`;
const studyBar = (label, n, total, extra) =>
  `<div class="studyBar"><span>${label}</span><i style="--part:${(100 * n) / total}%"></i><b>${n}/${total}</b><span>${extra}</span></div>`;
const studyFiles = (folder, names) =>
  `<div class="tasks">${names.map((n) => `<a href="${repo}/raw/main/${folder}/${n}.csv" download>${n === "cases" ? "Questions" : "Results"} CSV ↓</a>`).join("")}</div>`;

function thinkingStudy() {
  const rows = B.studies.thinking.map(([model, id, on, answer, passed, sec, tok, cut]) =>
    ({ model, id, on, answer, passed, sec, tok, cut }));
  const names = [...new Set(rows.map((r) => r.model))];
  const questions = new Map(B.suites["mmlu-pro"].cases.map((c) => [c.id, c]));
  const change = (model, from) => {
    const [off, on] = [0, 1].map((k) => new Map(rows.filter((r) => r.model === model && r.on === k).map((r) => [r.id, r])));
    return [...off.values()].filter((r) => r.passed === from && on.get(r.id).passed !== from)
      .map((r) => ({ off: r, on: on.get(r.id), c: questions.get(r.id) }));
  };
  const list = (title, items) => items.length
    ? `<h3>${title}</h3>${items.map(({ off, on, c }) => `<details><summary>${esc(c.topic)}<span>${esc(off.answer || "none")} ${verdict(off.passed)} → ${esc(on.answer || "none")} ${verdict(on.passed)}</span></summary>
      <div class="prompt">${cleanPrompt(c, "mmlu-pro")}</div><p>Right answer <b>${esc(c.expected)}</b>. ${off.sec.toFixed(1)}s without thinking, ${on.sec.toFixed(1)}s with it.${on.cut ? " Thinking used up the whole output limit." : ""}</p></details>`).join("")}`
    : "";
  return `<p class="lead">Barely, on these questions. Thinking changed the score by two answers at most, and answers took 6 to 14 times longer.</p>
  <div class="studyGroups">${names.map((model) => {
    const [off, on] = [0, 1].map((k) => {
      const mine = rows.filter((r) => r.model === model && r.on === k);
      return { n: mine.length, hits: mine.filter((r) => r.passed).length, sec: Bench.median(mine.map((r) => r.sec)), cut: mine.filter((r) => r.cut).length };
    });
    const fixed = change(model, 0), broken = change(model, 1);
    return `<section><h2 class="sub">${studyName(model)}</h2>
      ${studyBar("Off", off.hits, off.n, off.sec.toFixed(1) + "s")}${studyBar("On", on.hits, on.n, on.sec.toFixed(1) + "s")}
      <p>${on.cut} answers were cut off while still thinking.</p>
      ${list("Fixed by thinking", fixed)}${list("Broken by thinking", broken)}</section>`;
  }).join("")}</div>
  <h2>How it was tested</h2><p>57 of our 60 MMLU-Pro questions, once with thinking off and once with it on. We left out three questions with a missing table or a disputed answer. Seconds are medians, up to the end of the answer. The output limit was 12,288 ${term("tokens", "token")}. Differences this small can be chance.</p>
  ${studyFiles("thinking", ["results"])}`;
}

function qwenStudy() {
  const { cases, results } = B.studies.qwen;
  const names = [...new Set(results.map((r) => r[0]))].sort((a, b) => b.localeCompare(a));
  const by = new Map(results.map((r) => [r[0] + r[1], r]));
  const topics = { logic: "Logic puzzles", knowledge: "Applied knowledge", format: "Exact answers" };
  const remarks = {
    exhibit: "Qwen 3.6 found the right order but added words around it. The task asked for the letters alone, so it counts as wrong.",
    sortwords: "Qwen 3.8 put cherry before banana.",
  };
  return `<p class="lead">They tied at 39 out of 40, and Qwen 3.8 answered three times faster.</p>
  <div class="studyGroups two">${names.map((model) => {
    const mine = cases.map((c) => by.get(model + c.id));
    return `<section><h2 class="sub">${studyName(model)}</h2>
      ${Object.entries(topics).map(([k, name]) => {
        const some = cases.filter((c) => c.topic === k).map((c) => by.get(model + c.id));
        return studyBar(name, some.filter((r) => r[3]).length, some.length, Bench.median(some.map((r) => r[4])).toFixed(1) + "s");
      }).join("")}
      <p>Median ${Bench.median(mine.map((r) => r[4])).toFixed(1)} seconds and ${Math.round(Bench.median(mine.map((r) => r[5]))).toLocaleString("en-US")} ${term("tokens", "token")} per answer.</p></section>`;
  }).join("")}</div>
  <h2>All 40 questions</h2>
  <div class="versusRow captions"><span>Question</span>${names.map((m) => `<span>${studyName(m)}</span>`).join("")}</div>
  ${cases.map((c) => {
    const pair = names.map((m) => by.get(m + c.id));
    return `<details><summary class="versusRow"><span>${esc(c.prompt.split("\n")[0])}</span>${pair.map((r) => `<span>${verdict(r[3])} ${r[4].toFixed(1)}s</span>`).join("")}</summary>
    <div class="prompt">${esc(c.prompt)}</div><p>Right answer <b>${esc(c.expected)}</b></p>${pair.map((r, i) => `<p>${studyName(names[i])} <b>${esc(r[2])}</b></p>`).join("")}${remarks[c.id] ? `<p>${remarks[c.id]}</p>` : ""}</details>`;
  }).join("")}
  <h2>How it was tested</h2><p>40 new questions, written before either model saw them. Thinking was on, with 16,384 tokens of ${term("context", "context")} and an output limit of 12,288. The model was loaded fresh for every question, so the times include loading. Qwen 3.8 ran as UD-IQ3_XXS and Qwen 3.6 as Q4_K_M. Neither has been compared on long calculations.</p>
  ${studyFiles("qwen-3.8-vs-3.6", ["cases", "results"])}`;
}

function readingStudy() {
  const models = B.studies.ocr;
  const kinds = {
    "indic-word": ["Indian-language words", "Single words cut out of photos"],
    "indic-scan": ["Indian-language scans", "Blocks of printed text"],
    "world-word": ["Other scripts, words", "Japanese, Korean, Chinese and Arabic script"],
    page: ["Full pages", "EU documents in nine languages"],
  };
  const world = ["Japanese", "Korean", "Han", "Arabic-script"];
  const languages = [...new Set(models.flatMap((m) => Object.keys(m.languages)))]
    .sort((a, b) => world.includes(a) - world.includes(b) || a.localeCompare(b));
  const cell = (hit, n) => `<td style="--part:${Math.round((100 * hit) / n)}%">${hit}</td>`;
  return `<p class="lead">No model reads everything well. The best one changes with the job.</p>
  <div class="studyGroups two">${Object.entries(kinds).map(([k, [name, help]]) => {
    const ranked = models.filter((m) => m.tasks[k]).map((m) => ({ name: m.model, ...m.tasks[k] }))
      .sort((a, b) => b.passed - a.passed || a.seconds - b.seconds);
    return `<section><h2 class="sub">${name}</h2><p>${help}</p>
      ${ranked.map((m) => studyBar(studyName(m.name), m.passed, m.n, m.seconds.toFixed(m.seconds < 10 ? 2 : 1) + "s")).join("")}
      ${ranked.filter((m) => m.cut === m.n).map((m) => `<p>${studyName(m.name)} hit the output limit on every page.</p>`).join("")}</section>`;
  }).join("")}</div>
  <h2>By language</h2><p>Words and scans read correctly, out of 31 for each Indian language and 53 for each other script. Stronger color means more were right.</p>
  <div class="tableWrap" tabindex="0" role="region" aria-label="Scores by language"><table><thead><tr><th>Language</th>${models.filter((m) => Object.keys(m.languages).length).map((m) => `<th>${studyName(m.model)}</th>`).join("")}</tr></thead>
  <tbody>${languages.map((l) => `<tr><th>${esc({ Han: "Chinese characters", "Arabic-script": "Arabic script" }[l] || l)}</th>${models.filter((m) => Object.keys(m.languages).length).map((m) => m.languages[l] ? cell(...m.languages[l]) : '<td class="none">–</td>').join("")}</tr>`).join("")}</tbody></table></div>
  <h2>How it was tested</h2><p>Up to 602 pictures per model, one try each. A word must match exactly. A scan or page passes when at most 10% of its characters are wrong. Answers stopped at 1,024 ${term("tokens", "token")} count as wrong, which hurts models that write extra page markup. Qwen ran in Ollama and the others in Transformers, so compare times with care.</p>
  <p>The pictures come from <a href="https://huggingface.co/datasets/darknight054/indicstr12-crops">IndicSTR12</a>, <a href="https://huggingface.co/datasets/sarvamai/indic-ocr-bench">Sarvam Indic OCR Bench</a>, <a href="https://huggingface.co/datasets/sai-santhosh/mlt19-train-ocr-data">MLT19</a> and <a href="https://huggingface.co/datasets/hltcoe/OJ4OCRMT">OJ4OCRMT</a>. They aren’t copied here.</p>
  ${studyFiles("ocr", ["results"])}`;
}

function launchStudy() {
  document.title = studies[study][0] + " · The Local Index";
  $("header").innerHTML =
    brand + `<div class="links">${examplesLink}<a href="./">← Benchmarks</a></div>`;
  $("main").innerHTML = `<div class="examples study"><h1>${studies[study][1]}</h1>
    ${testTabs(study)}${{ thinking: thinkingStudy, qwen: qwenStudy, ocr: readingStudy }[study]()}</div>`;
}
