// Every model being tested or planned, from lineup.csv.
const lineupKinds = {
  text: "Text",
  image: "Images",
  video: "Video",
  lora: "LoRAs",
  reading: "Reading text in pictures",
};
const lineupStatus = {
  running: ["In progress", "Testing has started and isn’t finished."],
  partial: ["Partly tested", "Some results exist, not enough to publish."],
  queued: ["Queued", "Downloaded to the test PC."],
  considering: ["Considering", "Not downloaded yet."],
  published: ["Published", "Results are on this site."],
};
const lineupChip = (status) =>
  `<span class="status ${esc(status)}">${esc(lineupStatus[status][0])}</span>`;

function lineupRow(r) {
  const name = r.source
    ? `<a href="${esc(r.source)}" target="_blank" rel="noopener">${esc(r.name)}</a>`
    : esc(r.name);
  return `<div class="lineupRow"><div><strong>${name}</strong> <span>${esc([r.by, r.build, r.uncensored ? "uncensored" : ""].filter(Boolean).join(" · "))}</span>${r.note || r.results ? `<p>${esc(r.note)}${r.results ? ` <a href="${esc(r.results)}">See results →</a>` : ""}</p>` : ""}</div>
    <span class="weight">${r.size_gb ? esc(r.size_gb) + " GB" : ""}</span>${lineupChip(r.status)}</div>`;
}

function launchLineup() {
  document.title = "Lineup · The Local Index";
  $("header").innerHTML =
    brand +
    '<div class="links">' +
    examplesLink +
    '<a href="./">← Benchmarks</a></div>';
  let kind = Object.hasOwn(lineupKinds, url.searchParams.get("lineup"))
    ? url.searchParams.get("lineup")
    : "";
  let status = "";
  const running = B.lineup.filter((r) => r.status === "running");
  const area = $("main");
  area.innerHTML = `<div class="examples lineup"><small>Local AI &nbsp; / &nbsp; Lineup</small><h1>What’s being tested</h1>
    ${running
      .map(
        (r) => `<section class="nowTesting"><div>${lineupChip(r.status)}<h2>${esc(r.name)}</h2><p>${esc(r.note)}</p><a href="${esc(r.source)}" target="_blank" rel="noopener">Model page ↗</a></div>
      <div class="loops">${r.progress
        .split(";")
        .map((part) => {
          const [, label, done, total] = /^(.+) (\d+)\/(\d+)$/.exec(part);
          return `<label><span>${esc(label)}</span><meter min="0" max="${total}" value="${done}"></meter><b>${done}/${total}</b></label>`;
        })
        .join("")}<p>Questions answered in the first round. Scores come when all four are done.</p></div></section>`,
      )
      .join("")}
    <div class="legend" id="kinds"></div><div class="legend" id="states"></div><div id="lineupList"></div></div>`;
  const count = (k, s) =>
    B.lineup.filter((r) => (!k || r.kind === k) && (!s || r.status === s)).length;
  function draw() {
    $("#kinds").innerHTML = ["", ...Object.keys(lineupKinds)]
      .map(
        (k) =>
          `<button data-kind="${k}" aria-pressed="${k === kind}">${k ? lineupKinds[k] : "Everything"} <span>${count(k, "")}</span></button>`,
      )
      .join("");
    $("#states").innerHTML = Object.entries(lineupStatus)
      .map(
        ([k, [name, help]]) =>
          `<button class="stateFilter" data-status="${k}" title="${help}" aria-pressed="${k === status}" ${count(kind, k) ? "" : "disabled"}>${name} <span>${count(kind, k)}</span></button>`,
      )
      .join("");
    const order = Object.keys(lineupStatus);
    $("#lineupList").innerHTML = Object.keys(lineupKinds)
      .filter((k) => (!kind || k === kind) && count(k, status))
      .map(
        (k) => `<section><h2>${lineupKinds[k]}</h2>${
          k === "text"
            ? `<p>${models.length} more builds already have results. <a href="./#rank">See them →</a></p>`
            : ""
        }<div class="lineupRows">${B.lineup
          .filter((r) => r.kind === k && (!status || r.status === status))
          .sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status))
          .map(lineupRow)
          .join("")}</div></section>`,
      )
      .join("");
  }
  area.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if ("kind" in b.dataset) {
      kind = b.dataset.kind;
      if (!count(kind, status)) status = "";
      url.searchParams.set("lineup", kind);
      history.replaceState(null, "", url);
    } else if (b.dataset.status)
      status = status === b.dataset.status ? "" : b.dataset.status;
    else return;
    draw();
  };
  draw();
}
