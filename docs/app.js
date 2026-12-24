const { B, summary, suites, esc } = Bench;
const $ = (s) => document.querySelector(s);
const repo = "https://github.com/0-shubham-0/rtx-5070-multimodal-benchmarks";
const tests = Object.fromEntries(
  suites.map((k) => [k, new Map(summary(k).map((d) => [d.model, d]))]),
);
const pct = (n) => (n == null ? "—" : (100 * n).toFixed(1) + "%");
const grades = ["A", "B", "C", "D"];
const thresholds = [0.83, 0.75, 0.65, 0];
const models = B.models.map((info, id) => {
  const key = info.model;
  const [family, version, size, type, by] = LINEAGE[key] || [
    info.family || key.split(":")[0],
    info.version || key,
    info.parameters,
    info.variant || "Other",
    info.author || "Unknown",
  ];
  const k = tests["mmlu-pro"].get(key),
    m = tests["math-500"].get(key);
  const score = k && m ? (k.acc + m.acc) / 2 : null;
  const variant =
    type === "official"
      ? "Original"
      : /abliterated/i.test(key)
        ? "Abliterated"
        : type === "uncensored"
          ? "Uncensored"
          : type;
  const name = version + " " + size;
  const label = name + (type === "official" ? "" : " · " + by);
  return {
    id,
    key,
    family,
    version,
    size,
    by,
    variant,
    name,
    label,
    quant: info.quantization,
    file: +info.file_gb,
    vram: +info.vram_taken_gb,
    source: info.source,
    load: +info.load_seconds,
    score,
    speed: k && m ? (k.med + m.med) / 2 : null,
    grade:
      score == null ? "—" : grades[thresholds.findIndex((t) => score >= t)],
  };
});
for (const group of groupBy(models, "label").map(([, items]) => items))
  if (group.length > 1) for (const m of group) m.label += " · " + m.quant;
const families = [...new Set(models.map((d) => d.family))].sort(
  (a, b) =>
    models.filter((d) => d.family === b).length -
    models.filter((d) => d.family === a).length,
);
const colors = ["#a389ff", "#55b5ff", "#31d6ad", "#ffae55", "#fb729a"];
const color = (f) => colors[families.indexOf(f) % colors.length];
const logo = (f) =>
  `<svg class="logo" viewBox="0 0 24 24" aria-hidden="true" style="color:${color(f)}" fill="currentColor">${
    {
      Qwen: repeat(
        3,
        (i) =>
          `<path transform="rotate(${120 * i} 12 12)" d="M12 0l6 10h-4l-2-4-4 7H0l2-3h4z"/>`,
      ),
      Gemma: '<path d="M12 0Q13 10 24 12Q14 13 12 24Q10 14 0 12Q10 10 12 0"/>',
      "gpt-oss": repeat(
        6,
        (i) =>
          `<ellipse transform="rotate(${i * 60} 12 12)" cx="12" cy="7.5" rx="5" ry="6" stroke="currentColor" stroke-width="2" fill="none"/>`,
      ),
      Nemotron:
        '<path d="M1 3h22v18H1z"/><path d="M4 12q8-10 16 0-8 10-16 0" fill="#222"/><circle cx="12" cy="12" r="3"/>',
    }[f] || '<circle cx="12" cy="12" r="9"/>'
  }</svg>`;
const paths = {
  tiers: "M3 5h18M3 12h13M3 19h8",
  family: "M6 3v18M6 8h12V4M6 16h12v4",
  rank: "M4 20v-7m8 7V4m8 16V9",
  plot: "M3 3v18h18M8 15h1m4-6h1m4 4h1m0-8h1",
  compare: "M3 7h17l-4-4M21 17H4l4 4",
  search: "M17 17l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
  chip: "M5 5h14v14H5zM9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3",
};
const icon = (k) =>
  `<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`;
const views = {
  tiers: "Tier list",
  family: "Families",
  remixes: "Remixes",
  rank: "Results",
  plot: "Speed map",
  compare: "Compare",
};
const pair = [
  models.find((d) => d.key === "qwen3.6:35b-a3b") || models[0],
  models.find((d) => d.key === "gemma4:26b") || models[1],
];
let view = chapters[0],
  query = "",
  exactModel = null,
  family = "",
  suite = "",
  sort = "acc",
  descending = true,
  activeFamily = families[0],
  page = 0,
  selected = null;
const method = '<a href="?test=math-500">Tests</a>';
const links = `<div class="links">${examplesLink}${method}<a href="${repo}" target="_blank" rel="noopener">GitHub ↗</a></div>`;
const brand = `<a class="brand" href="./">The Local Index</a>`;
$("header").innerHTML =
  brand + "<small>Independent hardware tests</small>" + links;
$("#intro").innerHTML =
  `<div><small>Field guide &nbsp; / &nbsp; Local AI</small><h1>One graphics card.<br><em>Many minds.</em></h1><p>I tested local AI models on an RTX 5070. Explore how different versions of the same model perform on a home PC.</p></div>${engraving()}`;
network();
$("footer").innerHTML =
  `<button data-method>How we test</button><span>${models.length} builds · ${families.length} families · ${suites.length} tests</span>${method}<a href="${repo}/tree/main/reproduce">Reproduce the tests ↗</a>`;
const option = (v, label, current) =>
  `<option value="${esc(v)}" ${v === current ? "selected" : ""}>${esc(label)}</option>`;
function filtered() {
  return models.filter(
    (d) =>
      (!family || family === d.family) &&
      (exactModel === null || d.id === exactModel) &&
      query
        .toLowerCase()
        .trim()
        .split(/\s+/)
        .every((q) =>
          [d.label, d.key, d.quant, d.by, d.variant]
            .join(" ")
            .toLowerCase()
            .includes(q),
        ),
  );
}
const legend = () =>
  `<div class="legend">${["", ...families].map((f) => `<button data-filter="${esc(f)}" aria-pressed="${family === f}">${f ? logo(f) : ""}${esc(f || "All families")}</button>`).join("")}</div>`;
const heading = (title, sub, extra = "") =>
  `<div class="heading"><div><h2>${title}</h2><p>${sub}</p></div>${extra}</div>`;
const empty =
  '<div class="empty">No matching builds. <button data-reset>Clear filters</button></div>';
function tierList(list) {
  return (
    heading(
      "Model tier list",
      `Average ${term("accuracy","overall")} on the knowledge and math tests. Select a ${term("build","build")} for its report.`,
    ) +
    legend() +
    (list.length
      ? `<div class="tiers">${[...grades, "—"]
          .map((g, i) => {
            const group = list
              .filter((d) => d.grade === g)
              .sort((a, b) => b.score - a.score);
            if (!group.length) return "";
            return `<div class="tier ${group.length > 8 ? "many" : ""}" style="--grade:${["#66e6b2", "#80bdff", "#ffce72", "#ff8a93", "#a9a8bb"][i]}"><strong>${g}<small>${["≥ 83%", "≥ 75%", "≥ 65%", "< 65%", "Partial"][i]}</small></strong><div>${group.map((d) => `<button class="build" data-id="${d.id}">${logo(d.family)}${esc(d.label)} <b>${pct(d.score)}</b></button>`).join("")}</div></div>`;
          })
          .join("")}</div>`
      : empty)
  );
}
function groupBy(list, k) {
  return [...new Set(list.map((d) => d[k]))].map((key) => [
    key,
    list.filter((d) => d[k] === key),
  ]);
}
const testPicker = () =>
  `<select aria-label="Test" id="${view === "plot" ? "plotSuite" : "suite"}">${option("", "Knowledge + math", suite)}${suites.map((k) => option(k, B.suites[k].title, suite)).join("")}</select>`;
function measured(list) {
  return list
    .map((d) => {
      const r = tests[suite]?.get(d.key);
      return {
        ...d,
        acc: suite ? r?.acc : d.score,
        time: suite ? r?.med : d.speed,
      };
    })
    .filter((d) => d.acc != null);
}
function table(list) {
  const rows = measured(list).sort((a, b) =>
      descending ? b[sort] - a[sort] : a[sort] - b[sort],
    ),
    n = 8;
  const headingCell = (k, t) =>
    `<button data-sort="${k}" aria-label="${t}${sort === k ? (descending ? ", descending" : ", ascending") : ""}" ${helpAttributes({acc:suite?"accuracy":"overall",time:suite?"median":"time",vram:"vram",file:"file"}[k])}>${t} ${sort === k ? (descending ? "↓" : "↑") : "↕"}</button>`;
  return (
    heading(
      "Benchmark results",
      suite
        ? `${term("Accuracy","accuracy")} and ${term("median","median")} time per answer.`
        : `Average ${term("accuracy","overall")} and average of the two ${term("median","median")} answer times.`,
      testPicker(),
    ) +
    legend() +
    (!rows.length
      ? empty
      : `<div class="grid"><div class="row labels"><span>#</span><span>Model</span>${headingCell("acc", "Accuracy")}${headingCell("time", "Time")}${headingCell("vram", "VRAM")}${headingCell("file", "File")}</div>
  ${rows
    .slice(page * n, page * n + n)
    .map(
      (d, i) =>
        `<button class="row" data-id="${d.id}"><span>${page * n + i + 1}</span><span>${logo(d.family)}<span>${esc(d.label)}<i>${esc(d.quant)} · ${esc(d.variant)}</i></span></span><span><meter value="${d.acc}" max="1"></meter>${pct(d.acc)}</span><span>${d.time.toFixed(2)}s</span><span>${d.vram} GB</span><span>${d.file} GB</span></button>`,
    )
    .join("")}</div>
  <div class="pages"><button data-page="-1" ${page ? "" : "disabled"}>← Previous</button> ${page + 1} / ${Math.ceil(rows.length / n)} <button data-page="1" ${(page + 1) * n >= rows.length ? "disabled" : ""}>Next →</button></div>`)
  );
}
function plot(list) {
  const rows = measured(list).sort((a, b) => b.acc - a.acc);
  const d = rows.find((x) => x.id === selected) || rows[0];
  const top =
    heading(
      `Speed vs. ${term("accuracy",suite?"accuracy":"overall")}`,
      "Look toward the upper left for fast, accurate models.",
      testPicker(),
    ) + legend();
  if (!d) return top + empty;
  const min = Math.max(
    0,
    Math.floor(Math.min(...rows.map((x) => x.acc)) * 10 - 1) * 10,
  );
  const max = Math.max(50, ...rows.map((x) => x.time));
  const x = (t) => (100 * Math.log1p(t)) / Math.log1p(max);
  const y = (a) => ((100 - a * 100) / (100 - min)) * 100;
  return (
    top +
    `<div class="plot"><div class="chart">
  ${repeat(6, (i) => `<div class="horizontal" style="top:${i * 20}%"><span>${100 - ((100 - min) * i) / 5}%</span></div>`)}
  ${[0, 1, 2, 5, 10, 20, max].map((t) => `<div class="vertical" style="left:${x(t)}%"><span>${Math.round(t)}s</span></div>`).join("")}
  ${rows.map((m) => `<button class="point" data-point="${m.id}" aria-pressed="${d.id === m.id}" aria-label="${esc(m.label)}" title="${esc(m.label)} · ${pct(m.acc)} · ${m.time.toFixed(2)}s" style="left:${x(m.time)}%;top:${y(m.acc)}%;--dot:${color(m.family)}"></button>`).join("")}
  <small>Seconds per answer →</small></div>
  <aside><small>Selected build</small><select aria-label="Selected build" id="point">${rows.map((m) => option(m.id, m.label, d.id)).join("")}</select>
  ${[
    ["Accuracy", pct(d.acc)],
    ["Answer time", d.time.toFixed(2) + "s"],
    ["VRAM used", d.vram + " GB"],
    ["Quant", d.quant],
  ]
    .map(([k, v]) => `<div>${metricTerm(k,!!suite)}<b>${esc(v)}</b></div>`)
    .join("")}
  <button class="action" data-id="${d.id}">View report ↗</button></aside></div>
  <p>Time uses a ${term("logarithmic scale","log")}. ${suite ? "Each point shows the median time for one test." : "Each point averages accuracy and median time across knowledge and math."}</p>`
  );
}
const metrics = [
  ["Average accuracy", (d) => pct(d.score)],
  [
    "Time per answer",
    (d) => (d.speed == null ? "—" : d.speed.toFixed(2) + "s"),
  ],
  ["VRAM used", (d) => d.vram + " GB"],
  ["File size", (d) => d.file + " GB"],
  ["Load time", (d) => d.load + "s"],
  ["Quant", (d) => d.quant],
  ["Creator", (d) => d.by],
  ["Variant", (d) => d.variant],
];
function compare() {
  return (
    heading(
      "Head to head",
      "Choose two builds. The overall scores average knowledge and math equally.",
      '<button class="action" data-random>Shuffle pair</button>',
    ) +
    `<a class="compareLink" href="?examples=text&amp;model=${encodeURIComponent(pair[0].key)}&amp;model=${encodeURIComponent(pair[1].key)}">See where these builds disagree →</a><div class="duel"><div>${pair
      .map(
        (d, i) =>
          `<div class="modelPicker">${logo(d.family)}<select aria-label="Model ${i + 1}" data-slot="${i}">${families
            .map(
              (f) =>
                `<optgroup label="${esc(f)}">${models
                  .filter((m) => m.family === f && m !== pair[1 - i])
                  .map((m) => `<option value="${m.id}" ${m === d ? "selected" : ""}>${logo(f)}${esc(m.label + " / " + m.quant)}</option>`)
                  .join("")}</optgroup>`,
            )
            .join("")}</select></div>`,
      )
      .join("<b>vs</b>")}</div>
  ${[metrics[0], ...suites.map((k) => [B.suites[k].title, (d) => pct(tests[k].get(d.key)?.acc)]), ...metrics.slice(1)].map(([key, fn]) => `<div>${pair.map((m) => `<b>${esc(fn(m))}</b>`).join(`<span>${metricTerm(key)}</span>`)}</div>`).join("")}
  <div>${pair.map((m) => `<button class="action" data-id="${m.id}">Report ↗</button>`).join("<span></span>")}</div></div>`
  );
}
function render() {
  const box = $("#" + view + " .chapterBody");
  box.innerHTML = {
    remixes,
    tiers: tierList,
    family: tree,
    rank: table,
    plot,
    compare,
  }[view](filtered());
}
function switchView(k) {
  activateChapter(k);
  query = family = "";
  exactModel = null;
  page = 0;
  const section = $("#" + k);
  const input = section.querySelector("input");
  if (input) input.value = "";
  render();
  section.scrollIntoView();
}
const dialog = $("dialog");
function modal(html) {
  $("article").innerHTML = html;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function methodology() {
  modal(`<small>The Local Index</small><h2>How we test</h2>
  <p>We ran Ollama on Windows 11 Pro with an RTX 5070 (12 GB), Ryzen 7 9700X and 32 GB of RAM. Larger models can use system RAM. Measured ${term("VRAM","vram")} alone doesn’t tell you whether a model fits entirely on the GPU.</p>
  ${suites.map((k) => `<h3>${esc(B.suites[k].title)} · ${B.suites[k].cases.length} questions</h3><p>${{ letters: "Counting letters in words without tools. Only a subset of builds took this test.", "mmlu-pro": "Multiple-choice knowledge questions across 14 subjects.", "math-500": "Competition math problems with integer answers.", "humaneval-plus": "Python functions to finish, checked by running hidden tests. Ten builds took this test.", "mbpp-plus": "Short Python programs, checked by running hidden tests. Ten builds took this test." }[k] || "See the published question set."}</p>`).join("")}
  <h3>How to read the scores</h3><p>We average MMLU-Pro and MATH-500 ${term("accuracy","accuracy")} equally before rounding. A starts at 83%, B at 75%, C at 65% and D is below 65%. Builds missing either test have no tier. Small differences can reflect chance on these samples.</p>
  <p>Time includes reasoning and ends at the last ${term("token","token")}. Overall time averages the two test medians. Answers cut off at the output limit count as wrong.</p>
  <a href="?test=math-500">Explore the tests and sources →</a><br><a href="${repo}" target="_blank" rel="noopener">View the data and scoring code ↗</a>`);
}
function report(d) {
  modal(`<small>${esc(d.family)} / Tier ${d.grade}</small><h2>${esc(d.name)}</h2><p>${esc(d.key)}</p>
  <a class="action profileLink" href="${profileUrl(d)}">Open model profile →</a>
  <div class="stats">${metrics.map(([k, fn]) => `<div>${metricTerm(k)}<b>${esc(fn(d))}</b></div>`).join("")}</div>
  <h3>Test results</h3><div class="reportTests">
  ${suites
    .map((k) => {
      const r = tests[k].get(d.key);
      return `<button class="test" data-test="${esc(k)}" data-model="${d.id}" ${r ? "" : "disabled"}>
        <span>${esc(B.suites[k].title)}</span>
        ${r ? `<b>${r.hits}/${r.n}</b><b>${pct(r.acc)}</b><span>${r.med.toFixed(2)}s ↗</span>` : '<span class="untested">Not tested</span>'}
      </button>`;
    })
    .join("")}</div><p>Select a test to inspect individual answers and timing.</p>
  <div class="links"><button class="action" data-versus="${d.id}">Compare build</button><a href="${esc(d.source)}" target="_blank" rel="noopener">Model source ↗</a></div>`);
}
function answers(d, k, i = 0) {
  const rows = tests[k].get(d.key).rows;
  const row = rows[i],
    c = B.suites[k].cases.find((q) => q.id === row.id);
  modal(`<button data-id="${d.id}">← ${esc(d.label)}</button><h2>${esc(B.suites[k].title)}</h2>
  <div class="pages">${[-1, 1].map((step) => `<button data-test="${esc(k)}" data-model="${d.id}" data-index="${i + step}" ${rows[i + step] ? "" : "disabled"}>${step < 0 ? "← Previous" : "Next →"}</button>`).join(`${i + 1} of ${rows.length}`)}</div>
  <p class="prompt">${cleanPrompt(c, k)}</p>${originalPrompt(c.prompt)}<h3>${row.passed ? "Correct" : "Incorrect"} · ${row.sec.toFixed(2)}s</h3><p>Expected <b>${esc(c.expected)}</b></p><p>Model answer <b>${esc(row.answer || "No answer")}</b> ${esc(row.note || "")}</p>`);
}
document.addEventListener("click", (e) => {
  if (e.target === dialog) return dialog.close();
  const b = e.target.closest("button");
  if (
    !b ||
    !b.isConnected ||
    (b.closest(".guide") && !b.hasAttribute("data-id")) ||
    b.closest(".palette,.modeSwitch,.term,.mediaView,.lineup,.study,.lightbox") ||
    b.hasAttribute("data-step")
  )
    return;
  const a = b.dataset;
  if (b.closest("form")) return;
  if ("tile" in a) caseIndex = +a.tile;
  if (b.matches(".close")) return dialog.close();
  if ("method" in a) return methodology();
  if ("id" in a) return report(models[a.id]);
  if ("test" in a)
    return answers(models[a.model], a.test, Number(a.index || 0));
  if ("versus" in a) {
    dialog.close();
    if (!$("#compare")) {
      location.href = "./?compare=" + a.versus;
      return;
    }
    if (pair[1] === models[a.versus]) pair.reverse();
    pair[0] = models[a.versus];
    return switchView("compare");
  }
  if ("reset" in a) return switchView(view);
  if ("filter" in a) {
    family = a.filter;
    page = 0;
  }
  if ("root" in a) {
    if (b.getAttribute("aria-pressed") === "true") return;
    activeFamily = a.root;
    return transitionFamily();
  }
  if ("sort" in a) {
    descending = sort === a.sort ? !descending : a.sort === "acc";
    sort = a.sort;
    page = 0;
  }
  if ("page" in a) page += Number(a.page);
  if ("point" in a) selected = Number(a.point);
  if ("random" in a) {
    pair[0] = models[Math.floor(Math.random() * models.length)];
    pair[1] = models.filter((d) => d !== pair[0])[
      Math.floor(Math.random() * (models.length - 1))
    ];
  }
  render();
  if ("sort" in a) {
    $(`[data-sort="${sort}"]`).focus({ preventScroll: true });
  }
  if ("page" in a) {
    const grid = $("#rank .grid");
    const next = $(`#rank [data-page="${a.page}"]:enabled`);
    (next || $("#rank [data-page]:enabled")).focus({ preventScroll: true });
    if (!reduced) {
      grid.querySelectorAll("button.row").forEach((row) =>
        row.animate(
          [{ opacity: 0, transform: `translateX(${Number(a.page) * 12}px)` },
           { opacity: 1, transform: "none" }],
          { duration: 250, easing: "ease-out" },
        ),
      );
    }
    if (grid.getBoundingClientRect().top < $("#tools").offsetHeight)
      grid.scrollIntoView({ behavior: reduced ? "instant" : "smooth" });
  }
  if ("point" in a) {
    $(`[data-point="${selected}"]`).focus({ preventScroll: true });
    report(models[selected]);
  }
});
document.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "references") {
    includeReferences = t.checked;
    return;
  }
  if (t.hasAttribute("data-remix")) {
    remixIndex = +t.value;
    caseIndex = 0;
    render();
    animatePaper($("#remixes"));
    return;
  }
  if (t.id === "suite" || t.id === "plotSuite") {
    suite = t.value;
    page = 0;
  } else if (t.id === "point") selected = Number(t.value);
  else if ("slot" in t.dataset) pair[t.dataset.slot] = models[t.value];
  else return;
  render();
});
if (guide) launchGuide();
else if (task) launchExamples();
else if (url.searchParams.has("lineup")) launchLineup();
else if (study) launchStudy();
else if (url.searchParams.has("build")) launchProfile();
else {
  const target = url.searchParams.get("compare");
  if (target !== null && models[target]) {
    if (pair[1] === models[target]) pair.reverse();
    pair[0] = models[target];
    view = "compare";
  }
  mountIndex();
  $("footer").insertAdjacentHTML(
    "beforebegin",
    '<section class="future"><small>What’s next</small><p>' +
      B.lineup.filter((r) => r.status !== "published").length +
      ' more models and LoRAs are being tested or planned, for text, images and video.</p><a href="?lineup">See the lineup →</a></section>',
  );
}
