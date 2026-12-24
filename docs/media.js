// Picture and video comparisons. Entries come from site/media.json through data.js.
const imageSets = {
  "image-scenes": "Scenes",
  "image-general": "General",
  "image-text": "Short text",
  "image-text-hard": "Harder text",
};
const seconds = (n) => (n < 10 ? n.toFixed(1) : Math.round(n)) + " s";

function launchMedia(root) {
  root.className = "mediaView";
  const all = B.media?.[task] || [];
  if (!all.length) {
    root.innerHTML =
      heading(tasks[task][0], tasks[task][1]) + mediaWaiting() + mediaQueue();
    return;
  }
  const video = task === "video";
  const params = url.searchParams;
  let set = "";
  let entry = all.find((e) => e.id === params.get("prompt")) || all[0];
  let mode = ["grid", "slide"].includes(params.get("view"))
    ? params.get("view")
    : task === "edit"
      ? "slide"
      : "grid";
  // Remember setups by name so a pair survives moving to the next prompt.
  let sides = [params.get("a"), params.get("b")];
  let player = null;

  const pool = () => all.filter((e) => !set || e.set === set);
  const choices = () => [
    ...(task === "edit" && entry.input
      ? [{ model: "Original", src: entry.input }]
      : []),
    ...entry.outputs,
  ];
  const sidePair = () => {
    const list = choices();
    const first = list.find((o) => o.model === sides[0]) || list[0];
    const second =
      list.find((o) => o.model === sides[1] && o.model !== first.model) ||
      list.findLast((o) => o.model !== first.model);
    return [first, second];
  };
  const alt = (o) => o.alt || `${o.model}: ${entry.prompt}`;
  const picture = (o, extra = "") =>
    video
      ? `<video src="${esc(o.src)}" aria-label="${esc(alt(o))}" muted playsinline preload="auto" ${extra}></video>`
      : `<img src="${esc(o.src)}" alt="${esc(alt(o))}" ${extra}>`;
  function facts(o) {
    const list = [];
    if (o.seconds != null)
      list.push(
        `<b>${seconds(o.seconds)}</b>${o.warm === 0 ? " with loading" : video ? " to make" : ""}`,
      );
    if (o.checks) list.push(`${o.passed}/${o.checks} checks`);
    if (o.width) list.push(`${o.width}×${o.height}`);
    if (o.fps) list.push(`${o.fps} fps`);
    return list.join("<span>·</span>");
  }

  root.innerHTML = `${heading(tasks[task][0], tasks[task][1])}
    <div class="mediaBar">
      <div class="legend" id="sets"></div>
      <div class="segments" role="group" aria-label="View">
        <button data-view="grid">Side by side</button>
        <button data-view="slide">Slider</button>
      </div>
    </div>
    <div class="strip" id="strip" role="group" aria-label="Prompts"></div>
    <section class="mediaStage" id="stage" ></section>
    ${task === "generate" ? imageScores() : ""}
    ${mediaQueue()}`;
  const stage = root.querySelector("#stage");
  const strip = root.querySelector("#strip");

  function drawStrip() {
    const sets = [...new Set(all.map((e) => e.set).filter(Boolean))];
    root.querySelector("#sets").innerHTML =
      sets.length < 2
        ? ""
        : ["", ...sets]
            .map(
              (k) =>
                `<button data-set="${esc(k)}" aria-pressed="${k === set}">${esc(k ? imageSets[k] || k : "All")} <span>${k ? all.filter((e) => e.set === k).length : all.length}</span></button>`,
            )
            .join("");
    strip.innerHTML = pool()
      .map((e) => {
        const thumb = e.input || e.outputs[0].poster || e.outputs[0].src;
        return `<button data-prompt="${esc(e.id)}" title="${esc(e.prompt)}" aria-label="${esc(e.prompt)}">${
          /\.(mp4|webm)$/.test(thumb)
            ? `<video src="${esc(thumb)}#t=0.1" muted preload="metadata" tabindex="-1"></video>`
            : `<img src="${esc(thumb)}" alt="" loading="lazy">`
        }</button>`;
      })
      .join("");
  }

  function drawStage() {
    player?.stop();
    player = null;
    const list = pool();
    const at = list.indexOf(entry);
    const [left, right] = sidePair();
    const select = (o, side) =>
      `<select data-side="${side}" aria-label="${side ? "Right" : "Left"} side">${choices()
        .filter((c) => c.model !== (side ? left : right).model)
        .map((c) => option(c.model, c.model, o.model))
        .join("")}</select>`;
    const shown = mode === "grid" ? choices() : [left, right];
    stage.innerHTML = `<div class="promptLine">
        <div><small>Prompt ${at + 1} of ${list.length}</small><p>${esc(entry.prompt)}</p></div>
        <div class="pages"><button data-move="-1" aria-label="Previous prompt" ${at ? "" : "disabled"}>←</button><button data-move="1" aria-label="Next prompt" ${at + 1 < list.length ? "" : "disabled"}>→</button></div>
      </div>
      ${
        mode === "grid"
          ? `<div class="shots" style="--shots:${Math.min(shown.length, video ? 2 : 4)}">${shown
              .map(
                (o, i) => `<figure>
                  ${video ? picture(o) : `<button class="zoom" data-zoom="${i}" aria-label="Enlarge ${esc(o.model)}">${picture(o)}</button>`}
                  <figcaption><strong>${esc(o.model)}</strong><span class="facts">${facts(o)}</span>${o.note ? `<p>${esc(o.note)}</p>` : ""}</figcaption>
                </figure>`,
              )
              .join("")}</div>`
          : `<div class="wipe">
              ${picture(left)}${picture(right, 'class="over"')}
              <span class="edge" aria-hidden="true"></span>
              <input type="range" min="0" max="100" value="50" aria-label="Reveal ${esc(left.model)} or ${esc(right.model)}">
            </div>
            <div class="wipeSides"><div>${select(left, 0)}<span class="facts">${facts(left)}</span></div><div>${select(right, 1)}<span class="facts">${facts(right)}</span></div></div>`
      }
      ${video ? videoControls() : ""}`;
    if (mode === "slide") mountWipe(stage.querySelector(".wipe"));
    if (video) player = mountPlayer(stage, shown);
    root
      .querySelectorAll("[data-view]")
      .forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.view === mode)),
      );
    strip.querySelectorAll("button").forEach((b) => {
      const current = b.dataset.prompt === entry.id;
      b.setAttribute("aria-pressed", String(current));
      // Scroll the strip alone, never the page.
      if (current)
        strip.scrollTo({
          left: b.offsetLeft - (strip.clientWidth - b.clientWidth) / 2,
        });
    });
    params.set("prompt", entry.id);
    params.set("view", mode);
    for (const [k, o] of [["a", left], ["b", right]])
      if (mode === "slide") params.set(k, o.model);
      else params.delete(k);
    history.replaceState(null, "", url);
  }

  function move(step) {
    const list = pool();
    const next = list[list.indexOf(entry) + step];
    if (!next) return;
    entry = next;
    drawStage();
  }
  root.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if ("set" in d) {
      set = d.set;
      if (!pool().includes(entry)) entry = pool()[0];
      drawStrip();
      drawStage();
    } else if (d.view) {
      mode = d.view;
      drawStage();
    } else if (d.prompt) {
      entry = all.find((x) => x.id === d.prompt);
      drawStage();
    } else if (d.move) move(+d.move);
    else if (d.zoom) lightbox(choices(), +d.zoom, entry.prompt, facts, alt);
  });
  root.addEventListener("change", (e) => {
    if (!e.target.dataset.side) return;
    sides = sidePair().map((o) => o.model);
    sides[e.target.dataset.side] = e.target.value;
    drawStage();
  });
  drawStrip();
  drawStage();
}

function imageScores() {
  const totals = B.imageTotals || [];
  if (!totals.length) return "";
  const slowest = Math.max(...totals.map((t) => t.seconds));
  return `<div class="heading"><div><h2>Speed and checks</h2></div></div><div class="scores" role="table" aria-label="Setups compared">
    <div role="row"><span role="columnheader">Qwen-Image-2.1</span><span role="columnheader">Time per picture</span><span role="columnheader">Checks passed</span><span role="columnheader">Text spelled right</span></div>
    ${totals
      .map(
        (t) =>
          `<div role="row"><strong role="cell">${esc(t.model)}</strong><span role="cell" class="time"><i style="--part:${(100 * t.seconds) / slowest}%"></i><b>${seconds(t.seconds)}</b></span><span role="cell">${t.passed}/${t.checks}</span><span role="cell">${t.exact}/${t.texts}</span></div>`,
      )
      .join("")}
  </div>
  <p class="scoreNote">Median time once the model is loaded, for a picture of about one megapixel. Each setup made ${totals[0].pictures} pictures and used up to ${Math.max(...totals.map((t) => t.vram)).toFixed(1)} GB of VRAM. A local vision model did the checks and it makes mistakes, so scores this close don't pick a winner. Look at the pictures.</p>`;
}

function mountWipe(box) {
  const input = box.querySelector("input");
  const set = (v) => {
    input.value = v;
    box.style.setProperty("--x", v + "%");
  };
  const follow = (e) => {
    const r = box.getBoundingClientRect();
    set(Math.max(0, Math.min(100, (100 * (e.clientX - r.left)) / r.width)));
  };
  box.addEventListener("pointerdown", (e) => {
    box.setPointerCapture(e.pointerId);
    follow(e);
  });
  box.addEventListener("pointermove", (e) => {
    if (box.hasPointerCapture(e.pointerId)) follow(e);
  });
  input.addEventListener("input", () => set(input.value));
  set(50);
}

// Flip between setups in one fixed frame, so only the differences move.
function lightbox(list, index, prompt, facts, alt) {
  const box = document.createElement("dialog");
  box.className = "lightbox";
  box.innerHTML = `<button class="close" aria-label="Close">×</button><div class="frame">${list
    .map((o) => `<img src="${esc(o.src)}" alt="${esc(alt(o))}">`)
    .join("")}</div>
    <div class="flip" role="group" aria-label="Setup">${list.map((o, i) => `<button data-i="${i}">${esc(o.model)}</button>`).join("")}</div>
    <div class="facts"></div><p>${esc(prompt)}</p>`;
  const show = (i) => {
    index = (i + list.length) % list.length;
    box
      .querySelectorAll("img")
      .forEach((img, k) => (img.hidden = k !== index));
    box
      .querySelectorAll("[data-i]")
      .forEach((b, k) => b.setAttribute("aria-pressed", String(k === index)));
    box.querySelector(".facts").innerHTML = facts(list[index]);
  };
  box.addEventListener("click", (e) => {
    const b = e.target.closest("[data-i]");
    if (b) show(+b.dataset.i);
    else if (e.target.closest(".frame")) show(index + 1);
    else if (e.target === box || e.target.closest(".close")) box.close();
  });
  box.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") show(index + 1);
    if (e.key === "ArrowLeft") show(index - 1);
  });
  box.addEventListener("close", () => box.remove());
  document.body.append(box);
  show(index);
  box.showModal();
}

const videoControls = () => `<div class="transport">
    <button class="action" data-play>Play</button>
    <button data-frame="-1" aria-label="Back one frame">‹ Frame</button><button data-frame="1" aria-label="Forward one frame">Frame ›</button>
    <input type="range" data-seek min="0" max="1" step="0.001" value="0" aria-label="Position">
    <output>0.00 s</output>
    <div class="segments" role="group" aria-label="Speed">${[0.25, 0.5, 1].map((s) => `<button data-speed="${s}" aria-pressed="${s === 1}">${s}×</button>`).join("")}</div>
  </div>
  <div class="reel" aria-label="Frames"></div>`;

// One transport drives every clip. The longest clip sets the timeline.
function mountPlayer(stage, clips) {
  const videos = [...stage.querySelectorAll(".shots video, .wipe video")];
  const seek = stage.querySelector("[data-seek]");
  const play = stage.querySelector("[data-play]");
  const readout = stage.querySelector("output");
  const reel = stage.querySelector(".reel");
  const fps = Math.max(...clips.map((c) => c.fps || 24));
  let length = 0,
    lead = videos[0],
    frame = 0,
    stopped = false;
  const paint = () => {
    seek.value = length ? lead.currentTime / length : 0;
    readout.textContent = lead.currentTime.toFixed(2) + " s";
  };
  const jump = (t) => {
    const time = Math.max(0, Math.min(length, t));
    for (const v of videos)
      v.currentTime = Math.min(time, Math.max(0, v.duration - 0.001));
    seek.value = length ? time / length : 0;
    readout.textContent = time.toFixed(2) + " s";
  };
  const pause = () => {
    cancelAnimationFrame(frame);
    videos.forEach((v) => v.pause());
    play.textContent = "Play";
  };
  const start = () => {
    if (lead.currentTime >= length - 0.05) jump(0);
    videos.forEach((v) => v.play().catch(pause));
    play.textContent = "Pause";
    frame = requestAnimationFrame(tick);
  };
  function tick() {
    if (lead.ended) {
      jump(0);
      videos.forEach((v) => v.play().catch(pause));
    }
    // Decoders drift apart, so pull stragglers back to the lead clip.
    for (const v of videos)
      if (v !== lead && !v.ended && Math.abs(v.currentTime - lead.currentTime) > 0.08)
        v.currentTime = Math.min(lead.currentTime, v.duration);
    paint();
    frame = requestAnimationFrame(tick);
  }
  play.onclick = () => (play.textContent === "Play" ? start() : pause());
  seek.oninput = () => {
    pause();
    jump(seek.value * length);
  };
  stage.querySelectorAll("[data-frame]").forEach(
    (b) =>
      (b.onclick = () => {
        pause();
        jump(lead.currentTime + b.dataset.frame / fps);
      }),
  );
  stage.querySelectorAll("[data-speed]").forEach(
    (b) =>
      (b.onclick = () => {
        videos.forEach((v) => (v.playbackRate = +b.dataset.speed));
        stage
          .querySelectorAll("[data-speed]")
          .forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      }),
  );
  reel.onclick = (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    pause();
    jump(+b.dataset.time);
  };
  const once = (el, name) =>
    new Promise((done, fail) => {
      el.addEventListener(name, done, { once: true });
      el.addEventListener("error", fail, { once: true });
    });
  // The same moments from every clip, one row each.
  async function drawReel() {
    const count = 8;
    reel.innerHTML = clips
      .map(
        (c) =>
          `<div><small>${esc(c.model)}</small><div>${repeat(count, (i) => {
            const t = (length * i) / (count - 1);
            return `<button data-time="${t}" aria-label="${esc(c.model)} at ${t.toFixed(1)} seconds"><canvas></canvas></button>`;
          })}</div></div>`,
      )
      .join("");
    await Promise.all(
      clips.map(async (c, row) => {
        const v = document.createElement("video");
        v.muted = true;
        v.preload = "auto";
        v.src = c.src;
        await once(v, "loadeddata");
        for (const b of reel.children[row].querySelectorAll("button")) {
          if (stopped) return;
          const target = Math.min(+b.dataset.time, v.duration - 0.05);
          if (Math.abs(v.currentTime - target) > 0.001) {
            v.currentTime = target;
            await once(v, "seeked");
          }
          const canvas = b.firstChild;
          canvas.width = 240;
          canvas.height = Math.round((240 * v.videoHeight) / v.videoWidth);
          canvas.getContext("2d").drawImage(v, 0, 0, canvas.width, canvas.height);
        }
      }),
    );
  }
  Promise.all(
    videos.map((v) => (v.readyState ? null : once(v, "loadedmetadata"))),
  )
    .then(() => {
      if (stopped) return;
      length = Math.max(...videos.map((v) => v.duration));
      lead = videos.find((v) => v.duration === length);
      return drawReel();
    })
    .catch(() => {
      readout.textContent = "A clip didn't load";
    });
  return {
    stop() {
      stopped = true;
      pause();
    },
  };
}

function mediaWaiting() {
  const text = {
    edit: "Test edits come out harsh and over-sharpened, with both the int8 and bf16 files. That points to a fault in the setup, so the pictures stay out until it's fixed.",
    video: "The video models are downloaded. No clips have been made yet.",
  }[task];
  return `<div class="waiting"><h3>No results yet</h3><p>${text || ""}</p></div>`;
}

// The models lined up for this task, with the LoRAs that go on them.
function mediaQueue() {
  const kind = task === "video" ? "video" : "image";
  const list = B.lineup.filter(
    (r) =>
      r.kind === kind && r.status !== "published" && r.status !== "considering",
  );
  if (!list.length) return "";
  return `<section class="queue"><div class="heading"><div><h2>Next to be tested</h2></div><a href="?lineup=${kind}">Full lineup →</a></div>
    <div class="lineupRows">${list.map(lineupRow).join("")}</div></section>`;
}
