const requestedTest = new URLSearchParams(location.search).get("test");
const guide = Object.hasOwn(Bench.B.suites, requestedTest)
  ? requestedTest
  : null;
const guides = {
  "math-500": {
    title: "Competition math",
    intro:
      "How many seatings count as different if you can rotate the table? A model has to turn the rules into a calculation, then give the exact number.",
    selection:
      "MATH-500 contains 500 competition problems from the MATH dataset. We randomly sampled 40 level 3–5 problems with integer answers. This sample leaves out problems that require a formula or a proof as the final answer.",
    scoring:
      "The grader compares the extracted number with the answer key. A correct method with the wrong final number earns no credit.",
    source: "HuggingFaceH4 / MATH-500",
    link: "https://huggingface.co/datasets/HuggingFaceH4/MATH-500",
    paper: "https://arxiv.org/abs/2305.20050",
    credit:
      "Hendrycks et al. created MATH. Lightman et al. selected the subset for Let’s Verify Step by Step. MIT license.",
    first: "math500-counting_and_probability-525",
  },
  "mmlu-pro": {
    title: "Knowledge and reasoning",
    intro:
      "Can a model apply a rule it knows? A business question might ask it to work out what one share is worth from a company’s assets, debts and share count.",
    selection:
      "We used a fixed random sample of 60 questions from the MMLU-Pro test split. They span 14 subjects, from philosophy to engineering. With ten choices per question, a uniform random guess has a 1 in 10 chance.",
    scoring:
      "The grader checks the final option letter against the key. A plausible explanation cannot rescue an incorrect choice.",
    source: "TIGER-Lab / MMLU-Pro",
    link: "https://huggingface.co/datasets/TIGER-Lab/MMLU-Pro",
    paper: "https://arxiv.org/abs/2406.01574",
    credit: "Wang et al., MMLU-Pro (2024). MIT license.",
  },
  "humaneval-plus": {
    title: "Finishing a function",
    intro:
      "Can a model write a function that works? It gets the name, a description and a few examples. Then hidden tests run the code.",
    selection:
      "HumanEval+ takes OpenAI’s HumanEval tasks and adds many more hidden tests. We used a random sample of 40 tasks. Ten builds took it, with thinking off.",
    scoring:
      "The code has to pass every hidden test. AssertionError means it ran and gave a wrong result. Other errors mean it crashed or wasn’t valid Python.",
    source: "evalplus / humanevalplus",
    link: "https://huggingface.co/datasets/evalplus/humanevalplus",
    paper: "https://arxiv.org/abs/2305.01210",
    credit:
      "Chen et al. created HumanEval. Liu et al. added the extra tests for EvalPlus. Apache 2.0 license.",
  },
  "mbpp-plus": {
    title: "Short programs",
    intro:
      "Can a model turn one sentence into working code? Each task has a short description and one example of the right result. Hidden tests check the rest.",
    selection:
      "MBPP+ takes Google’s Mostly Basic Python Problems and adds many more hidden tests. We used a random sample of 40 tasks. Ten builds took it, with thinking off. None of them solved nine of the tasks.",
    scoring:
      "The code has to pass every hidden test. AssertionError means it ran and gave a wrong result. Other errors mean it crashed or wasn’t valid Python.",
    source: "evalplus / mbppplus",
    link: "https://huggingface.co/datasets/evalplus/mbppplus",
    paper: "https://arxiv.org/abs/2305.01210",
    credit:
      "Austin et al. created MBPP. Liu et al. added the extra tests for EvalPlus. Apache 2.0 license.",
  },
  letters: {
    title: "Letter counting",
    intro:
      "A word can be familiar and still be hard to count. Language models read chunks of text called tokens. One token can contain several letters.",
    selection:
      "These prompts were written for this repository. Each asks for the number of occurrences of a specific letter in a word. The models had no tools and thinking was switched off.",
    scoring:
      "The final integer must match the count. Only three builds took this test, so it stays separate from the tier grades.",
    source: "Original questions in this repository",
    link: "https://github.com/0-shubham-0/rtx-5070-multimodal-benchmarks/blob/main/letters/cases.csv",
    credit: "The benchmark authors wrote the prompts and answer keys.",
    first: "letters-i-indivisibility",
  },
};
const isCode = (key) => key === "humaneval-plus" || key === "mbpp-plus";
// The function each coding task asks for: the last one defined, or the first one its example calls.
function functionName(prompt) {
  const defined = [...prompt.matchAll(/^def (\w+)/gm)].pop();
  if (defined) return defined[1];
  const calls = prompt.slice(prompt.indexOf("assert ")).matchAll(/(\w+)\(/g);
  return [...calls].map((c) => c[1]).find((name) => !/^(set|sorted|list|tuple|round|len|isclose|str)$/.test(name));
}
function testTabs(current) {
  const order = ["math-500", "mmlu-pro", "humaneval-plus", "mbpp-plus", "letters"];
  const link = (href, id, name) =>
    `<a href="${href}" aria-current="${id === current ? "page" : "false"}">${Bench.esc(name)}</a>`;
  return `<div class="tasks">${[
    ...[...order, ...Bench.suites.filter((s) => !order.includes(s))].map((s) => link("?test=" + s, s, Bench.B.suites[s].title)),
    ...Object.entries(studies).map(([k, [name]]) => link("?study=" + k, k, name)),
  ].join("")}</div>`;
}
function questionText(prompt) {
  return prompt
    .replace(/^Complete the following Python function\. Reply with .*? Do not include tests or example usage\.\s*/, "")
    .replace(/\s*Reply with the complete code, including imports, in a single ```python code block\. Do not include tests\.\s*$/, "")
    .replace(/^.*?Answer: <(?:letter|integer)>'\.\s*\n\s*/, "")
    .replace(/ At the end, write the final answer as an integer in the form 'Answer: <integer>'\.\s*$/, "")
    .replace(/\s+Think briefly, then end with 'Answer: <answer>'\.\s*$/, "")
    .trim();
}

function cleanPrompt(c, key) {
  return formatPrompt(questionText(c.prompt), key);
}

function originalPrompt(prompt) {
  if (questionText(prompt) === prompt.trim()) return "";
  return `<details class="originalPrompt"><summary>Exact prompt sent to the model</summary><pre>${Bench.esc(prompt)}</pre></details>`;
}

function renderFormula(s) {
  const display = s.startsWith("$$") || s.startsWith("\\[");
  const edge = display || s.startsWith("\\(") ? 2 : 1;
  const source = s.slice(edge, -edge);
  // Preserve literal percentages and blanks in model-written equations.
  const tex = source.replace(/(?<!\\)%/g, "\\%")
    .replace(/\\text\{([ _]+)\}/g, (_, blanks) => "\\text{" + blanks.replaceAll("_", "\\_") + "}")
    .replace(/\\quad\s*&\s*\((\d+)\)/g, "\\quad ($1)");
  const rendered = katex.renderToString(tex, {
    output: "mathml",
    displayMode: display,
    throwOnError: false,
    strict: false,
    trust: false,
    maxSize: 10,
  });
  // Never invent missing operands in an incomplete recorded formula.
  return rendered.includes("katex-error")
    ? '<code class="formulaSource">' + Bench.esc(source) + '</code>'
    : rendered;
}

function formatPrompt(prompt, key) {
  if (isCode(key))
    return prompt
      .replace(/(must pass this test:)\s*([\s\S]+)$/, "$1\n```python\n$2\n```")
      .split(/```python\n([\s\S]*?)\n?```/)
      .map((s, i) => i % 2 ? `<code class="codeBlock" tabindex="0" role="region" aria-label="Code">${Bench.esc(s)}</code>` : Bench.esc(s.trim()))
      .join("");
  if (key !== "math-500") return Bench.esc(prompt);
  return prompt
    .split(
      /(\[asy\][\s\S]*?\[\/asy\]|\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\$[^$]*?\$)/g,
    )
    .map((s, i) => {
      if (i % 2 === 0) return Bench.esc(s);
      if (s.startsWith("[asy]")) return figure(s);
      return renderFormula(s);
    })
    .join("");
}
function launchGuide() {
  document.title = B.suites[guide].title + " test · The Local Index";
  const k = guide,
    info = guides[k] || {
      title: B.suites[k].title,
      intro: "Explore the published test cases.",
      selection: "",
      scoring: "",
      source: "Questions",
      link: k + "/cases.csv",
      credit: "",
    },
    suite = B.suites[k];
  $("header").innerHTML =
    brand +
    `<div class="links">${examplesLink}<a href="./">← Benchmarks</a></div>`;
  const cases = suite.cases;
  const question = url.searchParams.get("question") || info.first;
  let index = Math.max(
    0,
    cases.findIndex((c) => c.id === question),
  );
  const topic = (c) => c.topic.replace(/ level\d+$/, "") || "Letters";
  const attempts = new Map(cases.map((c) => [c.id, []]));
  for (const row of suite.results) attempts.get(row[1])?.push(row);
  $("main").innerHTML =
    `<div class="examples guide"><h1>${esc(info.title)}</h1>
  ${testTabs(k)}
  <p class="lead">${info.intro}</p>
  <div class="lesson"><section id="challenge"></section><section class="source"><h2 class="sub">Inside the sample</h2><p>${info.selection}</p><h2 class="sub">Source</h2><a href="${info.link}" target="_blank" rel="noopener">${info.source} ↗</a><p>${info.credit}</p>
  ${info.paper ? `<a href="${info.paper}" target="_blank" rel="noopener">Research paper ↗</a>` : ""}</section></div>
  <h2>Where models struggled</h2>${isCode(k) ? `<p>The ten hardest tasks. Each bar shows how many of the ${attempts.get(cases[0].id).length} builds passed.</p>
  <div class="subjects codeTasks">${cases
    .map((c) => ({ c, n: attempts.get(c.id).filter((r) => r[3]).length }))
    .sort((a, b) => a.n - b.n)
    .slice(0, 10)
    .map(({ c, n }) => `<div><a href="?test=${k}&amp;question=${encodeURIComponent(c.id)}">${esc(functionName(c.prompt))}</a><meter max="${attempts.get(c.id).length}" value="${n}"></meter>${n} / ${attempts.get(c.id).length}</div>`)
    .join("")}</div>` : `<p>Each bar shows the share of correct answers across all tested builds in that subject. A small sample can make a subject look easier or harder.</p>
  <div class="subjects">${[...new Set(cases.map(topic))]
    .map((name) => {
      const group = cases.filter((c) => topic(c) === name),
        rows = group.flatMap((c) => attempts.get(c.id));
      return {
        name,
        n: group.length,
        score: rows.filter((r) => r[3]).length / rows.length,
      };
    })
    .sort((a, b) => a.score - b.score)
    .map(
      ({ name, n, score }) =>
        `<div><span>${esc(name)} (${n})</span><meter max="1" value="${score}"></meter>${pct(score)}</div>`,
    )
    .join("")}</div>`}
  <h2>How the test runs</h2><p>${info.scoring} Each prompt gets one attempt with an 8,192-token ${term("context","context")} and an output limit of 4,096 ${term("tokens","token")}. Missing answers count as wrong. Timing includes any reasoning before the final answer.</p>
  <div class="tasks"><a href="${repo}/raw/main/${k}/cases.csv" download>Questions CSV ↓</a><a href="${repo}/raw/main/${k}/results.csv" download>Results CSV ↓</a><button data-guide-method>Test setup</button></div></div>`;
  $("[data-guide-method]").onclick = methodology;
  function show() {
    const c = cases[index],
      rows = attempts.get(c.id),
      passed = rows.filter((r) => r[3]);
    $("#challenge").innerHTML =
      `<small>Try a question · ${esc(c.topic.replace("level", "Level ") || suite.title)}</small>
    <div class="prompt">${cleanPrompt(c, k)}</div>
    <details><summary>${isCode(k) ? "See which builds passed" : "Reveal answer and results"}</summary>${isCode(k) ? "" : `<h2 class="sub">Answer &nbsp; ${esc(c.expected)}</h2>`}<p>${passed.length} of ${rows.length} builds got it right.</p>
    <div class="attempts">${rows.map(([key, , answer, pass, sec]) => {
      const model = models.find(m => m.key === key);
      const name = model
        ? `<button data-id="${model.id}" aria-haspopup="dialog">${esc(model.label)} ↗</button>`
        : `<span>${esc(key)}</span>`;
      return `<div>${name}<b class="pass${pass}">${esc(answer || "Missing")} ${pass ? "✓" : "×"}</b><span>${sec.toFixed(2)}s</span></div>`;
    }).join("")}</div></details>
    <div class="pages"><button id="prev" ${index ? "" : "disabled"}>← Previous</button>${index + 1} / ${cases.length}<button id="next" ${index + 1 === cases.length ? "disabled" : ""}>Next →</button></div>`;
    function go(step) {
      index += step;
      url.searchParams.set("question", cases[index].id);
      history.replaceState(null, "", url);
      show();
    }
    $("#prev").onclick = () => go(-1);
    $("#next").onclick = () => go(1);
  }
  show();
}

// Render the three published Asymptote figures with native SVG. Keep the CSVs verbatim.
function figure(src) {
  let lines = "",
    labels = [],
    alt = "";
  if (src.includes("upperparab")) {
    alt =
      "Circle and parabola with their two common tangents and four points of contact";
    lines = `<circle cx="132" cy="115" r="29.7"/><path d="M195 12.1Q69 115 195 217.9 M98.4 106.6L186.6 18.4 M98.4 123.4L186.6 211.6 M111 94V136 M174 31V199"/>${[
      [111, 94],
      [111, 136],
      [174, 31],
      [174, 199],
    ]
      .map(
        ([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="currentColor"/>`,
      )
      .join("")}`;
  } else if (src.includes("MidArrow")) {
    alt =
      "Trapezoid P T R Q with parallel horizontal sides and an exterior angle at R";
    lines =
      '<path d="M99 165L22 55H176L209 165H319M100 50l7 5-7 5M148 160l7 5-7 5"/>';
    labels = [
      ["P", 17, 45],
      ["T", 170, 45],
      ["R", 205, 185],
      ["Q", 94, 185],
      ["x°", 51, 77],
      ["2x°", 138, 77],
      ["128°", 225, 155],
    ];
  } else if (src.includes("O=(0,0)")) {
    alt = "Balloon H above O with four ropes to points A, B, C and D";
    lines =
      '<path d="M320 77L140 41 20 161 200 197Z M206 83L134 155 M116 108L224 130 M170 119V29"/><path stroke-dasharray="5 4" d="M206 83L170 29 116 108 M134 155L170 29 224 130"/>';
    labels = [
      ["A", 210, 81],
      ["B", 101, 123],
      ["C", 136, 172],
      ["D", 231, 128],
      ["O", 172, 137],
      ["H", 155, 23],
    ];
  } else return `<span class="diagram">${esc(src)}</span>`;
  return `<svg class="figure" viewBox="0 0 340 230" role="img" aria-label="${alt}"><g stroke="currentColor" stroke-width="1.6" fill="none">${lines}</g>${labels.map(([l, x, y]) => `<text x="${x}" y="${y}" fill="currentColor" font-size="16">${l}</text>`).join("")}</svg>`;
}
