// Additional Hearth exports can provide per-task samples without changing the text leaderboard.
const tasks = {
  text: ["Text", "Compare answers to the same question."],
  generate: [
    "Text to image",
    "The same prompt and seed for every setup. Pick a prompt, then drag the slider or open a picture to flip between them.",
  ],
  edit: [
    "Image to image",
    "Drag to see what changed and what stayed the same.",
  ],
  audio: [
    "Audio",
    "Listen for pronunciation, pacing and background artifacts.",
  ],
  video: [
    "Video",
    "Play clips in step, slow them down, or compare the same moments frame by frame.",
  ],
};
const url = new URL(location.href);
const task = Object.hasOwn(tasks, url.searchParams.get("examples"))
  ? url.searchParams.get("examples")
  : null;
const examplesLink =
  '<a class="exampleLink" href="?examples=text">Examples ↗</a>';
function launchExamples() {
  const area = $("main");
  document.title = tasks[task][0] + " examples · The Local Index";
  $("header").innerHTML =
    brand +
    '<div class="links">' +
    method +
    '<a href="./">← Benchmarks</a></div>';
  area.innerHTML = `<div class="examples"><h1>Compare outputs</h1>
    <div class="tasks">${Object.entries(tasks)
      .map(
        ([k, [name]]) =>
          `<a href="?examples=${k}" aria-current="${k === task ? "page" : "false"}">${name}</a>`,
      )
      .join("")}</div>
    <section id="samples"></section></div>`;
  const samples = $("#samples");
  if (["generate", "edit", "video"].includes(task)) return launchMedia(samples);
  let index = 0,
    mode = "different",
    test = "mmlu-pro";
  const requested = url.searchParams
    .getAll("model")
    .map((key) => models.find((m) => m.key === key));
  if (
    requested.length === 2 &&
    requested.every(Boolean) &&
    requested[0] !== requested[1]
  )
    pair.splice(0, 2, ...requested);
  function pager(count) {
    return `<div class="pages"><button data-step="-1" ${index === 0 ? "disabled" : ""}>← Previous</button>${index + 1} / ${count}<button data-step="1" ${index + 1 >= count ? "disabled" : ""}>Next →</button></div>`;
  }
  function textSample() {
    const pool = models.filter((d) => tests[test].has(d.key));
    pair.forEach((d, i) => {
      if (!pool.includes(d)) pair[i] = pool.find((m) => m !== pair[1 - i]);
    });
    const selectors = pair.map(
      (d, i) =>
        `<select aria-label="Build ${i + 1}" data-build="${i}">${pool
          .filter((m) => m !== pair[1 - i])
          .map((m) => option(m.id, m.label + " / " + m.quant, d.id))
          .join("")}</select>`,
    );
    const sets = pair.map(
      (d) => new Map(tests[test].get(d.key).rows.map((r) => [r.id, r])),
    );
    const cases = B.suites[test].cases.filter((c) =>
      sets.every((s) => s.has(c.id)),
    );
    const matches = cases.filter((c) => {
      const [a, b] = sets.map((s) => s.get(c.id).passed);
      return (
        mode === "all" ||
        (mode === "different" ? a !== b : mode === "miss" ? !a && !b : a && b)
      );
    });
    const c = matches[index];
    samples.innerHTML =
      heading(
        "Same question, two answers",
        "Browse the scored answers. Switch builds or narrow the list to see where one gets it right and the other misses.",
      ) +
      `<div class="pickers"><select id="test" aria-label="Test">${suites
        .filter((k) => tests[k].size >= 2)
        .map((k) => option(k, B.suites[k].title, test))
        .join("")}</select>
    <select id="outcome" aria-label="Outcome">${Object.entries({
      different: "One correct",
      miss: "Both wrong",
      pass: "Both correct",
      all: "All questions",
    })
      .map(([k, v]) => option(k, v, mode))
      .join("")}</select></div>
    <div class="sampleGrid">${selectors.join("")}</div>` +
      (!c
        ? "<p>No shared questions match this outcome. Try another filter.</p>"
        : `<div class="question"><small>${esc(c.topic || B.suites[test].title)}</small><p class="prompt">${cleanPrompt(c, test)}</p><b>${isCode(test) ? "Goal" : "Answer key"} &nbsp; ${esc(c.expected)}</b></div>
    <div class="sampleGrid">${pair
      .map((d, i) => {
        const row = sets[i].get(c.id);
        return `<div class="output"><button data-id="${d.id}">${logo(d.family)}${esc(d.label)} ↗</button><h3>${esc(row.answer || "No answer")} <span class="pass${row.passed}">${row.passed ? "✓ Correct" : "× Incorrect"}</span></h3><p>${row.sec.toFixed(2)} seconds ${row.tok != null ? " · " + row.tok + " " + term("tokens","token") : ""} ${esc(row.note || "")}</p></div>`;
      })
      .join("")}</div>${pager(matches.length)}`);
  }
  function mediaSample() {
    const entries = B.media?.[task] || [];
    const entry = entries[index];
    const output = (src, label) => {
      const path = esc(src);
      if (task === "audio")
        return `<audio aria-label="${esc(label)}" src="${path}" controls preload="metadata"></audio>`;
      if (task === "video")
        return `<video aria-label="${esc(label)}" src="${path}" controls playsinline preload="metadata"></video>`;
      return `<img src="${path}" alt="${esc(label)}">`;
    };
    samples.innerHTML = heading(tasks[task][0], tasks[task][1]);
    if (!entry) {
      const preview =
        task === "audio"
          ? `<svg viewBox="0 0 400 100">${repeat(98, (i) => `<path d="M${i * 4 + 4} 50v${Math.sin(i * 64) * Math.sin(i / 12) * 42}M${i * 4 + 4} 50v${-Math.sin(i * 64) * Math.sin(i / 12) * 42}" stroke="currentColor" stroke-width="2"/>`)}</svg>`
          : `<svg viewBox="0 0 400 150" fill="none" stroke="currentColor" stroke-width="2"><rect x="60" y="10" width="280" height="130" rx="8"/><circle cx="264" cy="45" r="20"/><path d="M60 115l94-77 100 102m-40-40 48-32 78 60"/>${task === "video" ? '<circle cx="200" cy="78" r="30" fill="var(--panel)"/><path d="M193 66v24l20-12z" fill="currentColor"/>' : task === "edit" ? '<path d="M200 0v150" stroke-width="5"/>' : ""}</svg>`;
      samples.innerHTML += `<div class="pending">${preview}<h3>Awaiting ${tasks[task][0].toLowerCase()} evaluations</h3><p>There are no published samples for this task yet.</p><a class="action" href="?examples=text">Explore text examples →</a></div>`;
      return;
    }
    samples.innerHTML += `<div class="question"><small>Prompt</small><p>${esc(entry.prompt)}</p>${entry.input ? output(entry.input, "Source image") : ""}</div>
    <div class="sampleGrid">${entry.outputs.map((o) => `<div class="output"><h3>${esc(o.model)}</h3>${output(o.src, o.alt || o.model)}<p>${esc(o.note || "")}</p></div>`).join("")}</div>${pager(entries.length)}`;
  }
  const draw = task === "text" ? textSample : mediaSample;
  area.onchange = (e) => {
    const t = e.target;
    if (t.id === "test") test = t.value;
    if (t.id === "outcome") mode = t.value;
    if ("build" in t.dataset) pair[t.dataset.build] = models[t.value];
    index = 0;
    draw();
  };
  area.onclick = (e) => {
    const b = e.target.closest("[data-step]");
    if (b) {
      index += Number(b.dataset.step);
      draw();
    }
  };
  draw();
}
