// The URL identifies the exact Ollama build, independent of CSV ordering.
function profileUrl(d, layout = "profile") {
  return "?build=" + encodeURIComponent(d.key) + "&layout=" + layout;
}

function launchProfile() {
  const d = models.find(m => m.key === url.searchParams.get("build"));
  $("#intro").remove();
  const root = $("#explorer");
  root.className = "profile";
  if (!d) {
    root.innerHTML = '<h1>Build not found</h1><a href="./#rank">Browse tested models →</a>';
    return;
  }
  document.title = d.label + " · " + d.quant + " · The Local Index";
  const archive = document.createElement("script");
  archive.src = "replies.js";
  archive.onload = () => showProfile(root, d, window.PROFILE_DATA);
  archive.onerror = () => showProfile(root, d, { replies: {}, extra: {} });
  root.innerHTML = '<p role="status">Loading test records…</p>';
  document.head.append(archive);
}

function profileTests(d, archive) {
  const records = suites.map(key => {
    const run = tests[key].get(d.key);
    const suite = B.suites[key];
    return {
      key, title: suite.title, ...run,
      rows: run?.rows.map(r => ({
        ...r, ...suite.cases.find(c => c.id === r.id),
        output: archive.replies[key]?.[d.key]?.[r.id],
      })) || [],
    };
  });
  for (const [key, suite] of Object.entries(archive.extra)) {
    const rows = (suite.runs[d.key] || []).map(([id, passed, sec, tok, note, output, date]) =>
      ({ id, passed, sec, tok, note, output, date, ...suite.cases[id] }));
    const hits = rows.filter(r => r.passed).length;
    records.push({ key, title: suite.title, rows, hits, extra: true, n: rows.length,
      acc: rows.length ? hits / rows.length : null, med: Bench.median(rows.map(r => r.sec)) });
  }
  return records;
}

function weightFigure(d, catalog) {
  const full = catalog?.baseline / 1e9;
  if (!full) return "";
  const saved = Math.round(100 * (1 - d.file / full));
  const max = Math.max(full, d.file);
  return `<div class="weightCompare">
    <small>File size comparison</small>
    <div class="sizeLabel"><b>This build · ${esc(d.quant)}</b><b>${gb(d.file)}</b></div>
    <div class="sizeRule" style="width:${100*d.file/max}%"></div>
    <a class="sizeLabel" href="${esc(catalog.source)}"><span>Full weights · BF16 ↗</span><span>${gb(full)}</span></a>
    <div class="sizeRule fullSize" style="width:${100*full/max}%"></div>
    <p>This download is ${Math.abs(saved)}% ${saved >= 0 ? "smaller" : "larger"} than the full-weight reference.</p>
  </div>`;
}

function formatReply(text, key) {
  // Hold code and typeset math outside the escaped Markdown pass. Dollar
  // delimiters may have inner spaces but cannot close on the next price.
  const tokens = /```[\s\S]*?(?:```|$)|`[^`\n]+`|\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\\begin\{align\*\}[\s\S]*?\\end\{align\*\}|(?<!\\)\$(?![\d,.]+[ \t]+[a-zA-Z][^$\n]*\$[\w\\])(?:\\\$|[^$\n])+?(?<!\\)\$(?!\d)/g;
  const parts = [];
  const prose = text.replaceAll("\0", "�").replace(tokens, token => {
    let html;
    if (token.startsWith("`")) {
      const code = token.replace(/^```[^\n]*\n|```$|^`|`$/g, "");
      html = "<code>" + esc(code) + "</code>";
    } else {
      const formula = token.startsWith("\\begin") ? "\\[" + token + "\\]" : token;
      html = '<span class="replyMath">' + renderFormula(formula) + '</span>';
    }
    return "\0" + (parts.push(html) - 1) + "\0";
  });
  const lines = esc(prose)
    .replace(/\\\$/g, "$")
    .replace(/\\([_%])/g, "$1")
    .replace(/\\ge(?=\d)/g, "≥")
    .replace(/^\\(?:begin|end)\{itemize\}\s*$/gm, "")
    .replace(/^([ \t]*)(?:[-*]|\\item)[ \t]+/gm, "$1• ")
    .replace(/^(?:---+|\*{3,})$/gm, "<hr>")
    .replace(/^#{1,6}\s+(.+)$/gm, "<strong>$1</strong>")
    .replace(/\*\*(?!\s)(.+?)(?<!\s)\*\*(?!\*)/g, "<strong>$1</strong>")
    .replace(/(?<![\d*])\*\*(?![\d*])/g, "")
    .replace(/(?<![\w*])\*(?![\s*])([^*\n]+?)(?<!\s)\*(?![\w*])/g, "<em>$1</em>")
    .split("\n");

  // Only treat pipe-delimited lines as a table after a Markdown divider.
  const cells = line => line.trim().slice(1, -1).split("|").map(s => s.trim());
  const row = (line, tag) => "<tr>" + cells(line).map(c =>
    "<" + tag + ">" + c + "</" + tag + ">"
  ).join("") + "</tr>";
  const blocks = [];
  for (let i = 0; i < lines.length; i++) {
    if (/^\|.*\|\s*$/.test(lines[i]) && /^\|(?:\s*:?-+:?\s*\|)+\s*$/.test(lines[i+1])) {
      let table = "<table><thead>" + row(lines[i], "th") + "</thead><tbody>";
      i++;
      while (/^\|.*\|\s*$/.test(lines[i+1])) table += row(lines[++i], "td");
      blocks.push(table + "</tbody></table>");
    } else blocks.push(lines[i]);
  }
  // A stopped generation may end halfway through a formula or code span.
  // Keep that fragment literal instead of guessing its missing terms.
  const fragment = key === "math-500" || key === "letters-hard"
    ? /\$([^$\n\0]*)$/gm
    : /\$([^$\n\0]*\\[a-zA-Z]+[^$\n\0]*)$/gm;
  return blocks.join("\n")
    .replace(fragment, (_, source) => source ? '<code class="formulaSource">' + source + '</code>' : "")
    .replace(/``/g, "<code></code>")
    .replace(/`([^`\n\0]*)$/gm, "<code>$1</code>")
    .replace(/\0(\d+)\0/g, (_, i) => parts[i]);
}

function showProfile(root, d, archive) {
  const layouts = { profile: "Overview", outputs: "Outputs" };
  const requested = url.searchParams.get("layout");
  const layout = ["answers", "outputs"].includes(requested) || /-\d+$/.test(location.hash)
    ? "outputs" : "profile";
  root.dataset.layout = layout;
  const info = B.models[d.id];
  const catalog = weights[d.name];
  const records = profileTests(d, archive);
  const tested = records.filter(t => t.rows.length);
  const total = tested.reduce((n, t) => n + t.n, 0);
  const peers = models.filter(m => m.family === d.family).sort((a,b) => b.score-a.score);
  const toolbar = `<div class="profileBar"><a href="./#rank">← All models</a>
    <div>${Object.entries(layouts).map(([k, label]) =>
      `<a href="${profileUrl(d,k)}" ${layout === k ? 'aria-current="page"' : ""}>${label}</a>`).join("")}</div>
    <select aria-label="Preview another build" id="profileBuild">${models.map(m => option(m.id,m.label+" / "+m.quant,d.id)).join("")}</select></div>`;
  const title = `<div class="identity"><small>${logo(d.family)} ${esc(d.by)} · ${esc(d.variant)}</small>
    <h1>${esc(d.version)} <em>${esc(d.size)}</em>
      <span class="buildFormat"><code>${esc(d.quant)}</code> ${d.quant === "F16" ? "Ollama format" : "quantization"} · ${gb(d.file)}</span></h1>
    <div class="profileActions"><a href="${esc(d.source)}">Model source ↗</a>
    <a href="?compare=${d.id}">Head to head →</a><a href="${profileUrl(d)}#record">Build details ↓</a></div></div>`;
  const figures = [[pct(d.score),"Avg. accuracy"],[d.speed == null ? "—" : d.speed.toFixed(2)+"s","Answer time"],
    [gb(d.vram),"VRAM used"],[gb(d.file),"File size"],[d.load.toFixed(2)+"s","Load time"]];
  const stats = `<dl class="profileStats">${figures.map(([v,k]) =>
    `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl>`;
  const footprint = weightFigure(d, catalog);
  const results = `<section class="testBreakdown"><h2>Test results</h2><p class="headNote">${tested.length} tests · ${total} questions</p>
    ${records.map(t => t.rows.length ? `<a class="testLine" href="${profileUrl(d, "outputs")}#${t.key}-1">
      <span>${esc(t.title)}</span><span class="scoreBar"><i style="width:${100*t.acc}%"></i></span>
      <span>${t.hits}/${t.n}</span><strong>${pct(t.acc)}</strong><span>${t.med.toFixed(2)}s ↘</span></a>` :
      `<div class="testLine missing"><span>${esc(t.title)}</span><span>No complete run</span></div>`).join("")}
    <p>Times are medians. Overall accuracy and time give equal weight to MMLU-Pro and MATH-500 only.</p></section>`;
  const familyTable = `<section class="profilePeers"><h2>Family comparison</h2><p class="headNote">${peers.length} tested ${esc(d.family)} ${peers.length === 1 ? "build" : "builds"}</p>
    <div class="peerRow captions"><span>Build</span><span>File</span><span>Accuracy</span><span>Time</span></div>
    ${peers.map(m => `<button class="peerRow" data-id="${m.id}" aria-haspopup="dialog" ${m===d?'aria-current="true"':""}>
      <span>${esc(m.label)}<code>${esc(m.quant)}</code></span><span>${gb(m.file)}</span>
      <strong>${pct(m.score)}</strong><span>${m.speed == null?"—":m.speed.toFixed(2)+"s"}</span></button>`).join("")}
    <p>Builds vary in size, training and quantization. Differences cannot be attributed to quantization alone.</p></section>`;
  const files = catalog ? `<details class="quantFiles"><summary>${Object.keys(catalog.quants).length} other file sizes · Unsloth ↗</summary>
    <p>Reference files only. No scores are inferred for these downloads.</p>
    ${Object.entries(catalog.quants).sort((a,b)=>b[1]-a[1]).map(([q,bytes]) =>
      `<a href="${esc(catalog.source)}"><code>${esc(q)}</code><span>${gb(bytes/1e9)} ↗</span></a>`).join("")}</details>` : "";
  const outputs = `<section class="answerExplorer"><div><h2>Question by question</h2><p>${total} recorded answers. Choose a square to inspect the answer. <b class="passKey">■ Correct</b> · <b class="failKey">× Missed</b></p>
    ${tested.map(t=>`<div class="answerSet"><div><b>${esc(t.title)}</b><span>${t.hits}/${t.n} · ${pct(t.acc)}</span></div>
      <div class="answerMap">${t.rows.map((r,i)=>`<a href="#${t.key}-${i+1}" class="${r.passed?"hit":"miss"}"
       aria-label="${esc(t.title)} question ${i+1}, ${r.passed?"correct":"missed"}">${r.passed?"":"×"}</a>`).join("")}</div></div>`).join("")}</div>
    <div id="response"></div></section>`;
  const details = `<section id="record"><h2>Build details</h2><p class="headNote">RTX 5070 · 12 GB · Ollama</p>
    <p><code>${esc(d.key)}</code> · ${esc(info.parameters)} parameters · ${esc(d.quant)}</p>
    <p>SHA-256 <code>${esc(info.sha256)}</code></p>
    ${info.ollama_gpu_gb && info.ollama_total_gb ? `<p>Ollama reported ${info.ollama_gpu_gb} GB on the GPU out of ${info.ollama_total_gb} GB total.</p>` : ""}
    <p>VRAM used is the measured drop in free GPU memory. File sizes are decimal GB. Full-weight comparisons use the matching model’s BF16 reference file, which can differ in packaging or tuning.</p>
    <p>Additional local tests use complete no-tool runs with seed 42 and an F16 cache. Missing or stopped answers count as misses. Only the recorded output is shown, without separate reasoning logs.</p>
    <div class="profileActions"><a id="profileDownload" download="model-results.json">Download this build’s results ↓</a>
    <a href="${repo}/blob/main/models.csv">Model data ↗</a><a href="${repo}/tree/main/reproduce">Reproduce tests ↗</a>
    <a href="${repo}/blob/main/benchmark.py">Scoring code ↗</a><a href="${esc(d.source)}">Model source ↗</a>
    ${catalog ? `<a href="${esc(catalog.source)}">Weight files ↗</a>` : ""}</div>${files}</section>`;
  const hero = `<div class="profileHero">${title}${footprint}</div>`;
  const overview = stats + `<div class="profilePair">${results}${familyTable}</div>` + details;
  root.innerHTML = toolbar + hero + (layout === "outputs" ? outputs : overview);
  $("#profileBuild").onchange = e => {
    const model = models[e.target.value];
    e.target.value = d.id;
    report(model);
  };
  if (layout === "profile") {
    const download = $("#profileDownload");
    download.download = d.label.replace(/[^a-z0-9]+/gi, "-") + "-results.json";
    download.href = URL.createObjectURL(new Blob([JSON.stringify({
      model: info, tests: tested.map(({key, title, rows}) => ({key, title, rows})),
    }, null, 2)], {type: "application/json"}));
    if (location.hash === "#record") $("#record").scrollIntoView();
    return;
  }
  function displayQuestion() {
    const hash = location.hash.slice(1);
    const test = tested.find(t => hash.startsWith(t.key+"-") && t.rows[Number(hash.slice(t.key.length+1))-1]);
    const t = test || tested[0];
    if (!t) return;
    const i = test ? Number(hash.slice(t.key.length+1))-1 : 0;
    const r = t.rows[i];
    const link = `#${t.key}-${i+1}`;
    const response = $("#response");
    const answer = r.answer || (r.output ? "" : "No answer");
    const sources = t.extra ? (t.key === "bbh" ? '<a href="https://huggingface.co/datasets/lukaemon/bbh">Dataset ↗</a>' : "Hearth · original questions") :
      `<a href="?test=${t.key}&amp;question=${encodeURIComponent(r.id)}">Question &amp; source ↗</a>
       <a href="${repo}/blob/main/${t.key}/results.csv">Results CSV ↗</a>`;
    response.innerHTML = `<div class="answerTop"><small>${esc(t.title)} · ${i+1} / ${t.n}</small>
      <strong class="${r.passed?"passKey":"failKey"}">${r.passed?"✓ Correct":"× Missed"}</strong></div>
      <div class="questionText">${cleanPrompt(r,t.key)}</div>
      ${originalPrompt(r.prompt)}
      <div class="answerValues">${answer?`<span>Model <b>${esc(answer)}</b></span>`:""}<span>Expected <b>${esc(r.expected)}</b></span>
      <span>${r.sec.toFixed(2)}s${r.tok == null?"":" · "+r.tok+" tokens"}</span></div>
      ${r.note?`<p>${esc(r.note)}</p>`:""}
      ${r.output?`<details ${t.extra?"open":""}><summary>Recorded model reply</summary>
        <div class="recordedReply">${formatReply(r.output,t.key)}</div>
        <details class="originalPrompt"><summary>Original text</summary><pre>${esc(r.output)}</pre></details>
      </details>`:""}
      <div class="profileActions">${sources}<a href="${link}">Permalink</a></div>
      <div class="answerNav">${i?`<a href="#${t.key}-${i}">← Previous</a>`:"<span></span>"}
      ${i+1<t.n?`<a href="#${t.key}-${i+2}">Next →</a>`:""}</div>`;
    $(".answerMap [aria-current]")?.removeAttribute("aria-current");
    $(`.answerMap a[href="${link}"]`)?.setAttribute("aria-current","true");
    if (test) {
      const bounds = response.getBoundingClientRect();
      if (bounds.top < 0 || bounds.top > innerHeight / 2)
        response.scrollIntoView({block: "start"});
    }
  }
  displayQuestion();
  addEventListener("hashchange", displayQuestion);
  root.addEventListener("click", e => {
    const a = e.target.closest("a");
    if (a && a.hash === location.hash && a.hash && a.pathname === location.pathname && a.search === location.search)
      displayQuestion();
  });
}
